"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { PLAN_SYSTEM, planSchema } from "@/lib/ai/prompts/plan";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";


const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function planPath(projectId: string) {
  return `/projects/${projectId}/plan`;
}

// Proposes ideas from today to the end of the given month. Nothing is saved until the user accepts.
export async function proposeMonth(projectId: string, month: string): Promise<{ error?: string; count?: number }> {
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: "Invalid month." };
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims.sub;
    if (!userId) return { error: "Your session expired. Sign in again." };

    const context = await loadBrandContext(projectId);
    const rubrics = context.rubrics.filter((r) => r.active && r.per_month > 0);
    if (!context.onboarded) return { error: "Set up the brand brain first." };
    if (rubrics.length === 0) return { error: "Add at least one rubric first. The plan is built from your rubrics." };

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
      .gte("planned_for", monthStart)
      .lte("planned_for", monthEnd);
    if (error) return { error: error.message };

    const result = await generate({
      action: "plan_month",
      userId,
      projectId,
      system: PLAN_SYSTEM,
      prompt: `${context.text}

<existing_items>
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
            raw_input: i.angle,
            planned_for: i.planned_for,
            source: "ai_plan" as const,
            is_suggestion: true,
            created_by: userId,
          },
        ];
      });
    if (rows.length === 0) return { error: "No ideas fit this month. Try again or add rubrics." };

    // Replace any earlier unreviewed suggestions with the new batch.
    const { error: clearError } = await supabase.from("content_items").delete().eq("project_id", projectId).eq("is_suggestion", true)
    .is("campaign_id", null);
    if (clearError) return { error: clearError.message };
    const { error: insertError } = await supabase.from("content_items").insert(rows);
    if (insertError) return { error: insertError.message };

    revalidatePath(planPath(projectId));
    return { count: rows.length };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}

const idsSchema = z.array(z.string().uuid()).max(100);

export async function acceptSuggestions(projectId: string, ids: string[]): Promise<{ error?: string }> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success || parsed.data.length === 0) return { error: "Nothing selected." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_items")
    .update({ is_suggestion: false })
    .eq("project_id", projectId)
    .eq("is_suggestion", true)
    .is("campaign_id", null)
    .in("id", parsed.data);
  if (error) return { error: error.message };
  // Anything not accepted from this batch is discarded.
  const { error: discardError } = await supabase
    .from("content_items")
    .delete()
    .eq("project_id", projectId)
    .eq("is_suggestion", true)
    .is("campaign_id", null);
  if (discardError) return { error: discardError.message };
  revalidatePath(planPath(projectId));
  return {};
}

export async function discardSuggestions(projectId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("content_items").delete().eq("project_id", projectId).eq("is_suggestion", true)
    .is("campaign_id", null);
  if (error) return { error: error.message };
  revalidatePath(planPath(projectId));
  return {};
}

const newItemSchema = z.object({
  title: z.string().trim().min(1, "Give the post a title.").max(200),
  rubric_id: z.string().uuid().nullable(),
  planned_for: z.string().regex(ISO_DATE).nullable(),
});

export async function createItem(projectId: string, _: { error?: string }, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const raw = Object.fromEntries(formData);
  const parsed = newItemSchema.safeParse({
    title: raw.title,
    rubric_id: raw.rubric_id || null,
    planned_for: raw.planned_for || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  let channelId: string | null = null;
  if (parsed.data.rubric_id) {
    const { data: rubric } = await supabase.from("rubrics").select("channel_id").eq("id", parsed.data.rubric_id).single();
    channelId = rubric?.channel_id ?? null;
  }
  const { error } = await supabase.from("content_items").insert({
    project_id: projectId,
    ...parsed.data,
    channel_id: channelId,
    source: "team",
    created_by: data?.claims.sub,
  });
  if (error) return { error: error.message };
  revalidatePath(planPath(projectId));
  return { ok: true };
}
