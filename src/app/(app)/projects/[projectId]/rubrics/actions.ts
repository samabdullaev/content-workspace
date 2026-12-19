"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { RUBRICS_SYSTEM, rubricSuggestionsSchema } from "@/lib/ai/prompts/rubrics";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { monthBounds, spreadDates } from "./month";

const E = Constants.public.Enums;

export type ActionState = { error?: string; ok?: boolean };

export type RubricSuggestion = {
  name: string;
  goal: (typeof E.content_goal)[number];
  format: (typeof E.content_format)[number];
  channel_id: string | null;
  per_month: number;
  description: string;
  example: string;
  why: string;
  color: (typeof E.rubric_color)[number];
};

const rubricSchema = z.object({
  name: z.string().trim().min(1, "Give the pillar a name.").max(80),
  goal: z.enum(E.content_goal),
  format: z.enum(E.content_format),
  channel_id: z.string().uuid().nullable(),
  per_month: z.coerce.number().int().min(0).max(60),
  description: z.string().trim().max(1000),
  color: z.enum(E.rubric_color),
});

const idSchema = z.string().uuid();

function rubricsPath(projectId: string) {
  return `/projects/${projectId}/rubrics`;
}

// Zod messages are written in English; the first one is shown to the user in their UI language.
function issueMessage(error: z.ZodError, t: T) {
  const message = error.issues[0]?.message;
  return message ? t(message) : undefined;
}

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData);
  return rubricSchema.safeParse({ ...raw, channel_id: raw.channel_id ? raw.channel_id : null });
}

export async function createRubric(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const t = await getT();
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: issueMessage(parsed.error, t) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("rubrics")
    .insert({ project_id: projectId, ...parsed.data, description: parsed.data.description || null });
  if (error) return { error: error.message };

  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

// Edit in place, so the rubric keeps its id and its posts stay linked.
export async function updateRubric(projectId: string, rubricId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(rubricId).success) return { error: t("Pillar not found.") };
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: issueMessage(parsed.error, t) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rubrics")
    .update({ ...parsed.data, description: parsed.data.description || null })
    .eq("id", rubricId)
    .eq("project_id", projectId)
    .select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("You can't edit this pillar.") };

  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

export async function setRubricActive(projectId: string, rubricId: string, active: boolean): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(rubricId).success) return { error: t("Pillar not found.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rubrics")
    .update({ active: z.boolean().parse(active) })
    .eq("id", rubricId)
    .eq("project_id", projectId)
    .select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("You can't change this pillar.") };
  revalidatePath(rubricsPath(projectId));
  revalidatePath(`/projects/${projectId}/plan`);
  return { ok: true };
}

export async function duplicateRubric(projectId: string, rubricId: string): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(rubricId).success) return { error: t("Pillar not found.") };
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("rubrics")
    .select("name, goal, format, per_month, description, channel_id, color, default_framework, reference_urls")
    .eq("id", rubricId)
    .eq("project_id", projectId)
    .single();
  if (error) return { error: t("Pillar not found.") };
  const name = `${r.name} (copy)`.slice(0, 80);
  const insert = await supabase.from("rubrics").insert({ project_id: projectId, ...r, name });
  if (insert.error) return { error: insert.error.message };
  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

// Everything needed to undo a delete: the rubric row and the posts that pointed at it
// (the FK nulls content_items.rubric_id on delete).
const snapshotSchema = z.object({
  rubric: z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    goal: z.enum(E.content_goal),
    format: z.enum(E.content_format),
    per_month: z.number().int().min(0).max(60),
    description: z.string().max(1000).nullable(),
    channel_id: z.string().uuid().nullable(),
    color: z.enum(E.rubric_color),
    active: z.boolean(),
    default_framework: z.string().max(200).nullable(),
    reference_urls: z.array(z.string().max(500)).max(20),
    created_at: z.string().max(40),
  }),
  itemIds: z.array(z.string().uuid()).max(2000),
});
export type RubricSnapshot = z.infer<typeof snapshotSchema>;

export async function deleteRubric(projectId: string, rubricId: string): Promise<{ error?: string; snapshot?: RubricSnapshot }> {
  const t = await getT();
  if (!idSchema.safeParse(rubricId).success) return { error: t("Pillar not found.") };
  const supabase = await createClient();
  const [rubric, items] = await Promise.all([
    supabase
      .from("rubrics")
      .select("id, name, goal, format, per_month, description, channel_id, color, active, default_framework, reference_urls, created_at")
      .eq("id", rubricId)
      .eq("project_id", projectId)
      .single(),
    supabase.from("content_items").select("id").eq("project_id", projectId).eq("rubric_id", rubricId),
  ]);
  if (rubric.error) return { error: t("Pillar not found.") };
  if (items.error) return { error: items.error.message };

  const { data, error } = await supabase.from("rubrics").delete().eq("id", rubricId).eq("project_id", projectId).select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("You can't delete this pillar.") };

  revalidatePath(rubricsPath(projectId));
  return { snapshot: { rubric: rubric.data, itemIds: items.data.map((i) => i.id) } };
}

export async function restoreRubric(projectId: string, snapshot: RubricSnapshot): Promise<ActionState> {
  const parsed = snapshotSchema.safeParse(snapshot);
  if (!parsed.success) return { error: (await getT())("Can't undo this delete.") };
  const { rubric, itemIds } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("rubrics").insert({ project_id: projectId, ...rubric });
  if (error) return { error: error.message };
  if (itemIds.length > 0) {
    // Only re-link posts that still have no rubric, so nothing set since the delete is overwritten.
    const relink = await supabase
      .from("content_items")
      .update({ rubric_id: rubric.id })
      .eq("project_id", projectId)
      .is("rubric_id", null)
      .in("id", itemIds);
    if (relink.error) return { error: relink.error.message };
  }
  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

// "+ Fill": create idea posts for this rubric's unplanned slots this month, spread over the days left.
// No AI call; the gap is recomputed here rather than trusted from the client.
export async function fillRubric(projectId: string, rubricId: string): Promise<{ error?: string; count?: number }> {
  const t = await getT();
  if (!idSchema.safeParse(rubricId).success) return { error: t("Pillar not found.") };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: t("Your session expired. Sign in again.") };

  const today = brandToday();
  const month = monthBounds(today);
  const [rubric, planned] = await Promise.all([
    supabase.from("rubrics").select("id, name, description, per_month, channel_id").eq("id", rubricId).eq("project_id", projectId).single(),
    supabase
      .from("content_items")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId)
      .eq("rubric_id", rubricId)
      .eq("is_suggestion", false)
      .neq("status", "archived")
      .gte("planned_for", month.start)
      .lte("planned_for", month.end),
  ]);
  if (rubric.error) return { error: t("Pillar not found.") };
  if (planned.error) return { error: planned.error.message };

  const gap = Math.min(31, rubric.data.per_month - (planned.count ?? 0));
  if (gap <= 0) return { count: 0 };

  const rows = spreadDates(today, month.end, gap).map((day) => ({
    project_id: projectId,
    rubric_id: rubricId,
    channel_id: rubric.data.channel_id,
    title: rubric.data.name,
    raw_input: rubric.data.description,
    planned_for: day,
    source: "team" as const,
    created_by: userId,
  }));
  const { error } = await supabase.from("content_items").insert(rows);
  if (error) return { error: error.message };

  revalidatePath(rubricsPath(projectId));
  revalidatePath(`/projects/${projectId}/plan`);
  return { count: rows.length };
}

export async function acceptSuggestion(projectId: string, suggestion: RubricSuggestion): Promise<ActionState> {
  const parsed = rubricSchema.safeParse(suggestion);
  if (!parsed.success) return { error: issueMessage(parsed.error, await getT()) };
  const supabase = await createClient();
  const { error } = await supabase.from("rubrics").insert({ project_id: projectId, ...parsed.data });
  if (error) return { error: error.message };
  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

export async function acceptAllSuggestions(projectId: string, suggestions: RubricSuggestion[]): Promise<ActionState> {
  const parsed = z.array(rubricSchema).min(1).max(10).safeParse(suggestions);
  if (!parsed.success) {
    const t = await getT();
    return { error: parsed.error.issues[0] ? t(parsed.error.issues[0].message) : t("Nothing to add.") };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("rubrics").insert(parsed.data.map((r) => ({ project_id: projectId, ...r })));
  if (error) return { error: error.message };
  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

export async function suggestRubrics(projectId: string): Promise<{ error?: string; needsBrain?: boolean; suggestions?: RubricSuggestion[] }> {
  const t = await getT();
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims.sub;
    if (!userId) return { error: t("Your session expired. Sign in again.") };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: t("Set up the brand brain first, so suggestions fit this brand."), needsBrain: true };

    const result = await generate({
      action: "suggest_rubrics",
      userId,
      projectId,
      system: RUBRICS_SYSTEM,
      context: context.text,
      prompt: "Suggest rubrics for this brand.",
      schema: rubricSuggestionsSchema,
    });

    const byName = new Map(context.channels.map((c) => [c.name.toLowerCase(), c.id]));
    return {
      suggestions: result.rubrics.map(({ channel_name, per_month, ...rest }) => ({
        ...rest,
        per_month: Math.min(12, Math.max(1, per_month)),
        channel_id: byName.get(channel_name.toLowerCase()) ?? null,
      })),
    };
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}
