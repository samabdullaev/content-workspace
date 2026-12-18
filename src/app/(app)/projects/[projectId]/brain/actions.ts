"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { BRAND_SYSTEM, brandDraftSchema, brandPrompt } from "@/lib/ai/prompts/brand";
import { SCRATCH_QUESTIONS } from "@/lib/onboarding-questions";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: boolean };

const MAX_INPUT = 30_000;

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError("Your session expired. Sign in again.");
  return { supabase, userId };
}

function brainPath(projectId: string) {
  return `/projects/${projectId}/brain`;
}

const onboardSchema = z.discriminatedUnion("path", [
  z.object({
    path: z.literal("import"),
    about: z.string().max(MAX_INPUT),
    posts: z.string().max(MAX_INPUT),
  }),
  z.object({ path: z.literal("scratch") }),
]);

export async function onboardBrand(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = onboardSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "That's more text than we can read at once. Paste fewer posts." };

  try {
    const { supabase, userId } = await requireUser();
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, name, type")
      .eq("id", projectId)
      .single();
    if (projectError) return { error: "Project not found." };

    const base = { projectName: project.name, projectType: PROJECT_TYPE_LABELS[project.type] };
    let prompt: string;
    if (parsed.data.path === "import") {
      if (parsed.data.about.trim().length + parsed.data.posts.trim().length < 80) {
        return { error: "Add a bit more: a short description and a few past posts." };
      }
      prompt = brandPrompt({ path: "import", ...base, about: parsed.data.about, posts: parsed.data.posts });
    } else {
      const answers = Object.fromEntries(
        SCRATCH_QUESTIONS.map((q, i) => [q, String(formData.get(`q${i}`) ?? "").slice(0, 2000)]),
      );
      if (Object.values(answers).filter((a) => a.trim()).length < 3) {
        return { error: "Answer at least three questions so Postbrain has something to work with." };
      }
      prompt = brandPrompt({ path: "scratch", ...base, answers });
    }

    const draft = await generate({
      action: "brand_onboarding",
      userId,
      projectId,
      system: BRAND_SYSTEM,
      prompt,
      schema: brandDraftSchema,
    });

    const { rules, ...profile } = draft;
    const { error: updateError } = await supabase
      .from("brand_profiles")
      .update({ ...profile, onboarding_path: parsed.data.path })
      .eq("project_id", projectId);
    if (updateError) return { error: updateError.message };

    if (rules.length > 0) {
      const { error: rulesError } = await supabase.from("brand_rules").insert(
        rules.map((rule) => ({ project_id: projectId, kind: rule.kind, text: rule.text.slice(0, 500), source: "onboarding" as const })),
      );
      if (rulesError) return { error: rulesError.message };
    }

    revalidatePath(brainPath(projectId));
    return { ok: true };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}

const TEXT_FIELDS = [
  "message",
  "essence",
  "character",
  "rational_benefits",
  "emotional_benefits",
  "attributes",
  "usp",
  "audience_demographics",
  "audience_psychographics",
  "audience_pains",
  "audience_goals",
  "main_goal",
  "kpi",
  "publishing_rhythm",
] as const;

const profileSchema = z.object({
  ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, z.string().max(4000)])),
  values: z.string().max(2000),
  languages: z.array(z.enum(Constants.public.Enums.content_language)).min(1, "Pick at least one language."),
});

export async function saveBrandProfile(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = profileSchema.safeParse({
    ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, String(formData.get(f) ?? "")])),
    values: String(formData.get("values") ?? ""),
    languages: formData.getAll("languages"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { supabase } = await requireUser();
  const { values, languages, ...text } = parsed.data as z.infer<typeof profileSchema> & Record<(typeof TEXT_FIELDS)[number], string>;
  const { error } = await supabase
    .from("brand_profiles")
    .update({
      ...text,
      values: values.split("\n").map((v) => v.trim()).filter(Boolean),
      languages,
    })
    .eq("project_id", projectId);
  if (error) return { error: error.message };

  revalidatePath(brainPath(projectId));
  return { ok: true };
}

const ruleSchema = z.object({
  kind: z.enum(Constants.public.Enums.rule_kind),
  text: z.string().trim().min(3, "Write the rule.").max(500),
});

export async function addRule(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = ruleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { supabase } = await requireUser();
  const { error } = await supabase.from("brand_rules").insert({ project_id: projectId, ...parsed.data, source: "manual" });
  if (error) return { error: error.message };

  revalidatePath(brainPath(projectId));
  return { ok: true };
}

export async function deleteRule(projectId: string, ruleId: string): Promise<void> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("brand_rules").delete().eq("id", ruleId).eq("project_id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(brainPath(projectId));
}

export async function resolveRule(projectId: string, ruleId: string, accept: boolean): Promise<void> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("brand_rules")
    .update({ status: accept ? "active" : "dismissed" })
    .eq("id", ruleId)
    .eq("project_id", projectId)
    .eq("status", "proposed");
  if (error) throw new Error(error.message);
  revalidatePath(brainPath(projectId));
}
