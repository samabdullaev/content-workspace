"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { PLAN_SYSTEM, planSchema } from "@/lib/ai/prompts/plan";
import { createRecurringPosts, repeatSchema } from "@/lib/data/recurrences";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { cancelSchedule, schedulePost } from "../items/[itemId]/actions";
import { MOVABLE_STATUSES } from "./plan-rules";

type Result = { error?: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError("Your session expired. Sign in again.");
  return { supabase, userId };
}

function revalidatePlan(projectId: string) {
  revalidatePath(`/projects/${projectId}/plan`);
}

/** An error result in the user's UI language (messages are keyed by their English text). */
async function fail(message: string | undefined): Promise<Result> {
  return { error: message === undefined ? undefined : (await getT())(message) };
}

// Runs an action and turns AiError (session/AI problems) into a normal error result, in the UI language.
async function guarded<T extends Result>(fn: () => Promise<T>): Promise<T | Result> {
  try {
    const result = await fn();
    return result.error ? { ...result, error: (await getT())(result.error) } : result;
  } catch (error) {
    if (error instanceof AiError) return fail(error.message);
    throw error;
  }
}

// Proposes ideas from today to the end of the given month. Nothing is saved to the plan until the user accepts.
// Replaces any earlier unreviewed ideas: the client asks the user before calling this when ideas are waiting.
export async function proposeMonth(projectId: string, month: string): Promise<{ error?: string; count?: number }> {
  if (!/^\d{4}-\d{2}$/.test(month)) return fail("Invalid month.");
  return guarded(async () => {
    const { supabase, userId } = await requireUser();

    const context = await loadBrandContext(projectId);
    const rubrics = context.rubrics.filter((r) => r.active && r.per_month > 0);
    if (!context.onboarded) return { error: "Set up the brand brain first." };
    if (rubrics.length === 0) return { error: "Add at least one pillar first. The plan is built from your pillars." };

    const [y, m] = month.split("-").map(Number);
    const monthStart = `${month}-01`;
    const monthEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const today = brandToday();
    const from = today > monthStart ? today : monthStart;
    if (from > monthEnd) return { error: "This month is already over." };

    const { data: existing, error } = await supabase
      .from("content_items")
      .select("title, planned_for")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .neq("status", "archived")
      .gte("planned_for", monthStart)
      .lte("planned_for", monthEnd);
    if (error) return { error: error.message };

    const result = await generate({
      action: "plan_month",
      userId,
      projectId,
      system: PLAN_SYSTEM,
      context: context.text,
      prompt: `<existing_items>
${existing.map((e) => `- ${e.planned_for}: ${e.title}`).join("\n") || "(none)"}
</existing_items>

Plan posts from ${from} to ${monthEnd} (inclusive).`,
      schema: planSchema,
    });

    const byName = new Map(rubrics.map((r) => [r.name.toLowerCase(), r.id]));
    const channelOf = new Map(rubrics.map((r) => [r.id, r.channel_id]));
    const rows = result.ideas
      .filter((i) => ISO_DATE.test(i.planned_for) && i.planned_for >= from && i.planned_for <= monthEnd)
      .flatMap((i) => {
        const rubricId = byName.get(i.rubric_name.toLowerCase());
        if (!rubricId) return [];
        return [
          {
            project_id: projectId,
            rubric_id: rubricId,
            channel_id: channelOf.get(rubricId) ?? null,
            title: i.title.slice(0, 200),
            angle: i.angle.slice(0, 1000),
            planned_for: i.planned_for,
            source: "ai_plan" as const,
            is_suggestion: true,
            created_by: userId,
          },
        ];
      });
    if (rows.length === 0) return { error: "No ideas fit this month. Try again or add pillars." };

    const { error: clearError } = await supabase
      .from("content_items")
      .delete()
      .eq("project_id", projectId)
      .eq("is_suggestion", true)
      .is("campaign_id", null);
    if (clearError) return { error: clearError.message };
    const { error: insertError } = await supabase.from("content_items").insert(rows);
    if (insertError) return { error: insertError.message };
    // Setup's "month" step reads this, so accepting or skipping the ideas later doesn't undo it.
    const { error: stampError } = await supabase
      .from("projects")
      .update({ month_planned_at: new Date().toISOString() })
      .eq("id", projectId);
    if (stampError) return { error: stampError.message };

    revalidatePlan(projectId);
    return { count: rows.length };
  });
}

const idsSchema = z.array(z.string().uuid()).min(1, "Nothing selected.").max(100);
const isoDate = z.string().regex(ISO_DATE, "Pick a valid date.");

// Accepts the given ideas into the plan. Ideas not in the list stay waiting (never deleted here).
// With plannedFor, the ideas land on that day instead of the proposed one (drag an idea to another day).
export async function acceptSuggestions(projectId: string, ids: string[], plannedFor?: string): Promise<Result> {
  const parsedIds = idsSchema.safeParse(ids);
  if (!parsedIds.success) return fail(parsedIds.error.issues[0]?.message);
  const parsedDate = plannedFor === undefined ? undefined : isoDate.safeParse(plannedFor);
  if (parsedDate && !parsedDate.success) return fail(parsedDate.error.issues[0]?.message);
  return guarded(async () => {
    const { supabase } = await requireUser();
    const { data, error } = await supabase
      .from("content_items")
      .update(parsedDate ? { is_suggestion: false, planned_for: parsedDate.data } : { is_suggestion: false })
      .eq("project_id", projectId)
      .eq("is_suggestion", true)
      .is("campaign_id", null)
      .in("id", parsedIds.data)
      .select("id");
    if (error) return { error: error.message };
    if (!data?.length) return { error: "These ideas are gone. Refresh the page." };
    revalidatePlan(projectId);
    return {};
  });
}

const restorableSchema = z.object({
  title: z.string().trim().min(1).max(200),
  raw_input: z.string().max(20_000).nullable(),
  angle: z.string().max(1000).nullable(),
  planned_for: isoDate.nullable(),
  rubric_id: z.string().uuid().nullable(),
  channel_id: z.string().uuid().nullable(),
});
export type SkippedIdea = z.infer<typeof restorableSchema>;

// Skips one idea. Returns its fields so the client can offer Undo.
export async function skipSuggestion(projectId: string, id: string): Promise<Result & { skipped?: SkippedIdea }> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return fail("Unknown idea.");
  return guarded(async () => {
    const { supabase } = await requireUser();
    const { data, error } = await supabase
      .from("content_items")
      .delete()
      .eq("project_id", projectId)
      .eq("id", parsed.data)
      .eq("is_suggestion", true)
      .is("campaign_id", null)
      .select("title, raw_input, angle, planned_for, rubric_id, channel_id");
    if (error) return { error: error.message };
    if (!data?.length) return { error: "This idea is already gone." };
    revalidatePlan(projectId);
    return { skipped: data[0] };
  });
}

// Undo for skipSuggestion: puts the idea back as a waiting suggestion.
export async function restoreSuggestion(projectId: string, idea: SkippedIdea): Promise<Result> {
  const parsed = restorableSchema.safeParse(idea);
  if (!parsed.success) return fail("Couldn't restore that idea.");
  return guarded(async () => {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase.from("content_items").insert({
      ...parsed.data,
      project_id: projectId,
      source: "ai_plan",
      is_suggestion: true,
      created_by: userId,
    });
    if (error) return { error: error.message };
    revalidatePlan(projectId);
    return {};
  });
}

// Skips every waiting idea. Returns them so the client can offer Undo (restoreSuggestions).
export async function discardSuggestions(projectId: string): Promise<Result & { skipped?: SkippedIdea[] }> {
  return guarded(async () => {
    const { supabase } = await requireUser();
    const { data, error } = await supabase
      .from("content_items")
      .delete()
      .eq("project_id", projectId)
      .eq("is_suggestion", true)
      .is("campaign_id", null)
      .select("title, raw_input, angle, planned_for, rubric_id, channel_id");
    if (error) return { error: error.message };
    revalidatePlan(projectId);
    return { skipped: data };
  });
}

// Undo for "Skip all": puts the ideas back as waiting suggestions.
export async function restoreSuggestions(projectId: string, ideas: SkippedIdea[]): Promise<Result> {
  const parsed = z.array(restorableSchema).min(1).max(200).safeParse(ideas);
  if (!parsed.success) return fail("Couldn't restore those ideas.");
  return guarded(async () => {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase.from("content_items").insert(
      parsed.data.map((idea) => ({ ...idea, project_id: projectId, source: "ai_plan" as const, is_suggestion: true, created_by: userId })),
    );
    if (error) return { error: error.message };
    revalidatePlan(projectId);
    return {};
  });
}

// Undo for "Add all": accepted ideas nobody has touched yet (still an idea, no drafts) go back to waiting.
export async function unacceptSuggestions(projectId: string, ids: string[]): Promise<Result> {
  const parsedIds = idsSchema.safeParse(ids);
  if (!parsedIds.success) return fail(parsedIds.error.issues[0]?.message);
  return guarded(async () => {
    const { supabase } = await requireUser();
    const { error } = await supabase
      .from("content_items")
      .update({ is_suggestion: true })
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .eq("status", "idea")
      .is("body", null)
      .is("campaign_id", null)
      .in("id", parsedIds.data);
    if (error) return { error: error.message };
    revalidatePlan(projectId);
    return {};
  });
}

const newItemSchema = z.object({
  title: z.string().trim().min(1, "Give the post a title.").max(200),
  rubric_id: z.string().uuid().nullable(),
  planned_for: isoDate.nullable(),
  raw_input: z.string().trim().max(20_000).nullable().optional(),
  /** Omitted: the pillar's channel. Given (even null): that channel wins. */
  channel_id: z.string().uuid().nullable().optional(),
  /** Weekly repeat: one idea per chosen weekday for the next N weeks, from planned_for (or today). */
  repeat: repeatSchema.optional(),
});

export async function createItem(
  projectId: string,
  input: z.input<typeof newItemSchema>,
): Promise<Result & { id?: string; count?: number }> {
  const parsed = newItemSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  return guarded(async () => {
    const { supabase, userId } = await requireUser();
    let channelId: string | null = null;
    if (parsed.data.rubric_id) {
      const { data: rubric, error } = await supabase
        .from("rubrics")
        .select("channel_id")
        .eq("id", parsed.data.rubric_id)
        .eq("project_id", projectId)
        .single();
      if (error) return { error: "That pillar no longer exists. Pick another one." };
      channelId = rubric.channel_id;
    }
    const { repeat, channel_id, raw_input, ...fields } = parsed.data;
    if (channel_id !== undefined) channelId = channel_id;
    const notes = raw_input || null;
    if (repeat) {
      const result = await createRecurringPosts(supabase, {
        projectId,
        userId,
        seed: { title: fields.title, raw_input: notes, rubric_id: fields.rubric_id, channel_id: channelId },
        rule: repeat,
        startsOn: fields.planned_for ?? brandToday(),
      });
      if (result.error) return { error: result.error };
      revalidatePlan(projectId);
      return { id: result.id, count: result.count };
    }
    const { data, error } = await supabase
      .from("content_items")
      .insert({ project_id: projectId, ...fields, raw_input: notes, channel_id: channelId, source: "team", created_by: userId })
      .select("id")
      .single();
    if (error) return { error: error.code === "42501" ? "Only owners and editors can add posts." : error.message };
    revalidatePlan(projectId);
    return { id: data.id, count: 1 };
  });
}

// Moves a post on the plan: a new day (or no day) and/or a new working status.
// Scheduled and published posts are fixed by their send time: they never move here.
// Reviewers are limited further by the DB trigger (status only, review states only).
const moveSchema = z
  .object({
    planned_for: isoDate.nullable().optional(),
    status: z.enum(MOVABLE_STATUSES).optional(),
  })
  .refine((v) => v.planned_for !== undefined || v.status !== undefined, "Nothing to change.");

export async function moveItem(projectId: string, itemId: string, changes: z.input<typeof moveSchema>): Promise<Result> {
  const id = z.string().uuid().safeParse(itemId);
  const parsed = moveSchema.safeParse(changes);
  if (!id.success) return fail("Unknown post.");
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  return guarded(async () => {
    const { supabase } = await requireUser();
    const { data, error } = await supabase
      .from("content_items")
      .update(parsed.data)
      .eq("project_id", projectId)
      .eq("id", id.data)
      .eq("is_suggestion", false)
      .in("status", [...MOVABLE_STATUSES])
      .select("id");
    if (error) return { error: error.message };
    if (!data?.length) return { error: "This post changed in the meantime. Refresh the page." };
    revalidatePlan(projectId);
    return {};
  });
}

// Board: Approved → Scheduled goes through the editor's scheduling rules (body, channel, time).
export async function scheduleFromPlan(projectId: string, itemId: string, when: string): Promise<Result> {
  const result = await schedulePost(projectId, itemId, when);
  if (!result.error) revalidatePlan(projectId);
  return result;
}

// Board: Scheduled → Approved cancels the send.
export async function unscheduleFromPlan(projectId: string, itemId: string): Promise<Result> {
  const result = await cancelSchedule(projectId, itemId);
  if (!result.error) revalidatePlan(projectId);
  return result;
}
