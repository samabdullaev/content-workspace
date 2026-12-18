"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { RUBRICS_SYSTEM, rubricSuggestionsSchema } from "@/lib/ai/prompts/rubrics";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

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
  color: (typeof E.rubric_color)[number];
};

const rubricSchema = z.object({
  name: z.string().trim().min(1, "Give the rubric a name.").max(80),
  goal: z.enum(E.content_goal),
  format: z.enum(E.content_format),
  channel_id: z.string().uuid().nullable(),
  per_month: z.coerce.number().int().min(0).max(60),
  description: z.string().trim().max(1000),
  color: z.enum(E.rubric_color),
});

function rubricsPath(projectId: string) {
  return `/projects/${projectId}/rubrics`;
}

export async function createRubric(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(formData);
  const parsed = rubricSchema.safeParse({ ...raw, channel_id: raw.channel_id ? raw.channel_id : null });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("rubrics")
    .insert({ project_id: projectId, ...parsed.data, description: parsed.data.description || null });
  if (error) return { error: error.message };

  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

export async function acceptSuggestion(projectId: string, suggestion: RubricSuggestion): Promise<ActionState> {
  const parsed = rubricSchema.safeParse(suggestion);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.from("rubrics").insert({ project_id: projectId, ...parsed.data });
  if (error) return { error: error.message };
  revalidatePath(rubricsPath(projectId));
  return { ok: true };
}

export async function deleteRubric(projectId: string, rubricId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("rubrics").delete().eq("id", rubricId).eq("project_id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(rubricsPath(projectId));
}

export async function suggestRubrics(projectId: string): Promise<{ error?: string; suggestions?: RubricSuggestion[] }> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims.sub;
    if (!userId) return { error: "Your session expired. Sign in again." };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: "Set up the brand brain first, so suggestions fit this brand." };

    const result = await generate({
      action: "suggest_rubrics",
      userId,
      projectId,
      system: RUBRICS_SYSTEM,
      prompt: `${context.text}\n\nSuggest rubrics for this brand.`,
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
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}
