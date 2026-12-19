import "server-only";
import { z } from "zod";
import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { occurrenceDates, REPEAT_EVERY, REPEAT_KINDS } from "@/lib/recurrence";

// Server-side half of recurring posts (supabase/migrations/*_recurrences.sql). Runs with the
// signed-in user's client, so RLS decides who may create or stop a rule (owners and editors).
// Not a "use server" module on purpose: these helpers are called by server actions, never by the browser.

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Language = Database["public"]["Enums"]["content_language"];

export const repeatSchema = z
  .object({
    /** Omitted: weekly, as before repeat kinds existed. */
    every: z.enum(REPEAT_EVERY).default("week"),
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .transform((days) => [...new Set(days)].sort()),
    weeks: z.number().int(),
  })
  .superRefine((v, ctx) => {
    const kind = REPEAT_KINDS[v.every];
    if (kind.usesWeekdays && v.weekdays.length === 0) {
      ctx.addIssue({ code: "custom", path: ["weekdays"], message: "Pick at least one day of the week." });
    }
    if (!kind.horizons.some((h) => h.weeks === v.weeks)) {
      ctx.addIssue({ code: "custom", path: ["weeks"], message: `Pick ${kind.horizons.map((h) => h.label).join(", ")}.` });
    }
  })
  // Daily and 30-day rules have no weekdays (stored as null, DB check recurrences_weekdays_by_every).
  .transform((v) => ({ ...v, weekdays: REPEAT_KINDS[v.every].usesWeekdays ? v.weekdays : [] }));
export type RepeatInput = z.input<typeof repeatSchema>;

export type RepeatSeed = {
  title: string;
  raw_input: string | null;
  rubric_id: string | null;
  channel_id: string | null;
  language?: Language;
  /** Extra channels of a write-once post: each copy gets an idea version (child) per channel. */
  extraChannels?: { id: string; language: Language }[];
};

/**
 * Creates the rule and one idea post per date. With `existing`, that post joins the rule (and takes the
 * first date if it has none); copies are made for every other date. Returns the post to open.
 */
export async function createRecurringPosts(
  supabase: Supabase,
  args: {
    projectId: string;
    userId: string;
    seed: RepeatSeed;
    rule: z.output<typeof repeatSchema>;
    startsOn: string;
    existing?: { id: string; planned_for: string | null };
  },
): Promise<{ id?: string; count?: number; error?: string }> {
  const { projectId, userId, seed, rule, startsOn, existing } = args;
  const dates = occurrenceDates(startsOn, rule);
  if (dates.length === 0) return { error: "No days match. Pick another day of the week." };

  const { data: recurrence, error } = await supabase
    .from("recurrences")
    .insert({
      project_id: projectId,
      every: rule.every,
      weekdays: REPEAT_KINDS[rule.every].usesWeekdays ? rule.weekdays : null,
      weeks: rule.weeks,
      starts_on: startsOn,
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) return { error: error.code === "42501" ? "Only owners and editors can repeat posts." : "Couldn't save the repeat rule. Try again." };

  let copyDates = dates;
  if (existing) {
    const planned = existing.planned_for ?? dates[0];
    const { error: linkError } = await supabase
      .from("content_items")
      .update({ recurrence_id: recurrence.id, planned_for: planned })
      .eq("id", existing.id)
      .eq("project_id", projectId);
    if (linkError) {
      await supabase.from("recurrences").delete().eq("id", recurrence.id);
      return { error: "Couldn't link this post to the repeat rule. Try again." };
    }
    // Its channel versions (children) join the rule and the day too.
    const { error: childrenError } = await supabase
      .from("content_items")
      .update({ recurrence_id: recurrence.id, planned_for: planned })
      .eq("project_id", projectId)
      .eq("parent_id", existing.id)
      .is("recurrence_id", null);
    if (childrenError) {
      await supabase.from("recurrences").delete().eq("id", recurrence.id);
      return { error: "Couldn't link this post's channel versions to the repeat rule. Try again." };
    }
    copyDates = dates.filter((d) => d !== planned);
  }

  const rows = copyDates.map((planned_for) => ({
    project_id: projectId,
    title: seed.title,
    raw_input: seed.raw_input,
    rubric_id: seed.rubric_id,
    channel_id: seed.channel_id,
    ...(seed.language ? { language: seed.language } : {}),
    planned_for,
    status: "idea" as const,
    source: "team" as const,
    recurrence_id: recurrence.id,
    created_by: userId,
  }));
  if (rows.length === 0) return { id: existing?.id, count: existing ? 1 : 0 };

  const { data: inserted, error: insertError } = await supabase
    .from("content_items")
    .insert(rows)
    .select("id, planned_for")
    .order("planned_for", { ascending: true });
  if (insertError) {
    // Undo the rule; the FK clears recurrence_id on the existing post.
    await supabase.from("recurrences").delete().eq("id", recurrence.id);
    return { error: "Couldn't create the repeating posts. Try again." };
  }

  const children = (seed.extraChannels ?? []).flatMap((channel) =>
    inserted.map((copy) => ({
      project_id: projectId,
      parent_id: copy.id,
      title: seed.title,
      raw_input: seed.raw_input,
      rubric_id: seed.rubric_id,
      channel_id: channel.id,
      language: channel.language,
      planned_for: copy.planned_for,
      status: "idea" as const,
      source: "team" as const,
      recurrence_id: recurrence.id,
      created_by: userId,
    })),
  );
  if (children.length > 0) {
    const { error: childError } = await supabase.from("content_items").insert(children);
    if (childError) {
      await supabase.from("content_items").delete().eq("project_id", projectId).in("id", inserted.map((c) => c.id));
      await supabase.from("recurrences").delete().eq("id", recurrence.id);
      return { error: "Couldn't create the repeating channel versions. Try again." };
    }
  }
  return { id: existing?.id ?? inserted[0]?.id, count: inserted.length + (existing ? 1 : 0) };
}

/**
 * Stop repeating: deletes the rule's future ideas nobody has touched (still an idea, no text, no drafts,
 * never edited), then the rule itself. Everything else stays and simply stops being marked as repeating.
 */
export async function stopRecurrence(
  supabase: Supabase,
  args: { projectId: string; recurrenceId: string; today: string; keepItemId?: string },
): Promise<{ removed?: number; error?: string }> {
  const { projectId, recurrenceId, today, keepItemId } = args;
  const { data: candidates, error } = await supabase
    .from("content_items")
    .select("id, body, created_at, updated_at, draft_options(id)")
    .eq("project_id", projectId)
    .eq("recurrence_id", recurrenceId)
    .eq("status", "idea")
    .eq("is_suggestion", false)
    .gt("planned_for", today);
  if (error) return { error: "Couldn't read the repeating posts. Try again." };

  const untouched = candidates
    .filter(
      (c) =>
        c.id !== keepItemId &&
        !c.body?.trim() &&
        c.draft_options.length === 0 &&
        new Date(c.updated_at).getTime() === new Date(c.created_at).getTime(),
    )
    .map((c) => c.id);

  if (untouched.length > 0) {
    const { error: deleteError } = await supabase.from("content_items").delete().eq("project_id", projectId).in("id", untouched);
    if (deleteError) return { error: deleteError.code === "42501" ? "Only owners and editors can stop a repeat." : "Couldn't remove the future posts. Try again." };
  }
  const { data: gone, error: ruleError } = await supabase
    .from("recurrences")
    .delete()
    .eq("id", recurrenceId)
    .eq("project_id", projectId)
    .select("id");
  if (ruleError) return { error: "Couldn't stop the repeat. Try again." };
  if (!gone?.length) return { error: "Only owners and editors can stop a repeat." };
  return { removed: untouched.length };
}
