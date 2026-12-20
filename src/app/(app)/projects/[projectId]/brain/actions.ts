"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { languageName } from "@/lib/ai/language";
import {
  BRAND_SYSTEM,
  brandDraftSchema,
  brandPrompt,
  VOICE_TEST_SYSTEM,
  voiceTestPrompt,
  voiceTestSchema,
  type VoiceTest,
} from "@/lib/ai/prompts/brand";
import { SCRATCH_QUESTIONS } from "@/lib/onboarding-questions";
import { LANGUAGE_LABELS, PROJECT_TYPE_LABELS } from "@/lib/constants";
import { Constants } from "@/lib/supabase/database.types";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { TEXT_FIELDS, type Rule } from "./fields";

export type ActionState = { error?: string; ok?: boolean };

const MAX_INPUT = 30_000;

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError("Your session expired. Sign in again.");
  return { supabase, userId };
}

// Plan shows the setup state (Next step), so it refreshes with the brain.
function revalidateBrain(projectId: string) {
  revalidatePath(`/projects/${projectId}/brain`);
  revalidatePath(`/projects/${projectId}/plan`);
}

// Messages shown to the founder, in the UI language (keys: the English text, see src/lib/i18n/uz/brain.ts).
async function fail(message: string | undefined): Promise<ActionState> {
  if (!message) return { error: message };
  const t = await getT();
  return { error: t(message) };
}

async function toState(error: unknown): Promise<ActionState> {
  if (error instanceof AiError) return fail(error.message);
  throw error;
}

// ---------- onboarding ----------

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
  if (!parsed.success) return fail("That's more text than we can read at once. Paste fewer posts.");

  try {
    const { supabase, userId } = await requireUser();
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, name, type")
      .eq("id", projectId)
      .single();
    if (projectError) return fail("Project not found.");

    // The language the founder posts in (setup asks it). It leads brand_profiles.languages, which every draft reads.
    const chosen = z.enum(Constants.public.Enums.content_language).safeParse(formData.get("language"));
    const language = chosen.success ? chosen.data : null;
    const base = { projectName: project.name, projectType: PROJECT_TYPE_LABELS[project.type], language: language ? languageName(language) : undefined };
    let prompt: string;
    if (parsed.data.path === "import") {
      if (parsed.data.about.trim().length + parsed.data.posts.trim().length < 80) {
        return fail("Add a bit more: a short description and a few past posts.");
      }
      prompt = brandPrompt({ path: "import", ...base, about: parsed.data.about, posts: parsed.data.posts });
    } else {
      const answers = Object.fromEntries(
        SCRATCH_QUESTIONS.map((q, i) => [q.question, String(formData.get(`q${i}`) ?? "").slice(0, 2000)]),
      );
      if (Object.values(answers).filter((a) => a.trim()).length < 3) {
        return fail("Answer at least three questions so Postbrain has something to work with.");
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

    const { rules, ...drafted } = draft;
    const profile = language ? { ...drafted, languages: [language, ...drafted.languages.filter((l) => l !== language)] } : drafted;
    const { error: updateError } = await supabase
      .from("brand_profiles")
      .update({ ...profile, onboarding_path: parsed.data.path })
      .eq("project_id", projectId);
    if (updateError) return { error: updateError.message };

    // Rules start as proposals: the founder keeps the ones that sound like them on the next screen.
    if (rules.length > 0) {
      const { error: rulesError } = await supabase.from("brand_rules").insert(
        rules.map((rule) => ({
          project_id: projectId,
          kind: rule.kind,
          text: rule.text.slice(0, 500),
          source: "onboarding" as const,
          status: "proposed" as const,
        })),
      );
      if (rulesError) return { error: rulesError.message };
    }

    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

const reviewSchema = z.array(z.uuid()).max(50);

// Keeps the checked onboarding proposals (active) and dismisses the rest.
export async function reviewOnboardingRules(projectId: string, keepIds: string[]): Promise<ActionState> {
  const parsed = reviewSchema.safeParse(keepIds);
  if (!parsed.success) return fail("Something went wrong. Reload and try again.");
  try {
    const { supabase } = await requireUser();
    if (parsed.data.length > 0) {
      const { error } = await supabase
        .from("brand_rules")
        .update({ status: "active" })
        .eq("project_id", projectId)
        .eq("source", "onboarding")
        .eq("status", "proposed")
        .in("id", parsed.data);
      if (error) return { error: error.message };
    }
    const { error } = await supabase
      .from("brand_rules")
      .update({ status: "dismissed" })
      .eq("project_id", projectId)
      .eq("source", "onboarding")
      .eq("status", "proposed");
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------- profile ----------

const textValue = z
  .string()
  .max(4000, "Keep each field under 4,000 characters.")
  .transform((v) => v.trim() || null);

// Each section card sends only its own fields; anything else is rejected.
const profilePatchSchema = z
  .object({
    ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, textValue.optional()])),
    values: z
      .array(z.string().trim().min(1).max(200, "Keep each value under 200 characters."))
      .max(12, "Up to 12 values.")
      .optional(),
    languages: z.array(z.enum(Constants.public.Enums.content_language)).min(1, "Pick at least one language.").optional(),
    voice_samples: z
      .array(z.string().trim().min(1, "A sample can't be empty.").max(4000, "Keep each sample under 4,000 characters."))
      .max(12, "Up to 12 samples.")
      .optional(),
  })
  .strict();

export async function saveBrandFields(projectId: string, patch: Record<string, unknown>): Promise<ActionState> {
  const parsed = profilePatchSchema.safeParse(patch);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the fields and try again.");
  if (Object.keys(parsed.data).length === 0) return { ok: true };

  try {
    const { supabase } = await requireUser();
    const { error } = await supabase.from("brand_profiles").update(parsed.data).eq("project_id", projectId);
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------- rules ----------

const ruleKind = z.enum(Constants.public.Enums.rule_kind);
const ruleText = z.string().trim().min(3, "Write the rule.").max(500, "Keep a rule under 500 characters.");

export async function addRule(projectId: string, input: { kind: string; text: string }): Promise<ActionState> {
  const parsed = z.object({ kind: ruleKind, text: ruleText }).safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase.from("brand_rules").insert({ project_id: projectId, ...parsed.data, source: "manual" });
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function updateRule(projectId: string, ruleId: string, patch: { kind?: string; text?: string }): Promise<ActionState> {
  const parsed = z.object({ kind: ruleKind.optional(), text: ruleText.optional() }).strict().safeParse(patch);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase.from("brand_rules").update(parsed.data).eq("id", ruleId).eq("project_id", projectId);
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

const RULE_COLUMNS = "id, kind, text, source, status, evidence, item_id, created_at";

// Returns the deleted row so "Undo" can put back exactly what was there.
export async function deleteRule(projectId: string, ruleId: string): Promise<ActionState & { rule?: Rule }> {
  try {
    const { supabase } = await requireUser();
    const { data, error } = await supabase
      .from("brand_rules")
      .delete()
      .eq("id", ruleId)
      .eq("project_id", projectId)
      .select(RULE_COLUMNS)
      .maybeSingle();
    if (error) return { error: error.message };
    if (!data) return fail("That rule was already gone.");
    revalidateBrain(projectId);
    return { ok: true, rule: data };
  } catch (error) {
    return toState(error);
  }
}

const restoreSchema = z.object({
  id: z.uuid(),
  kind: ruleKind,
  text: z.string().min(1).max(500),
  source: z.enum(Constants.public.Enums.rule_source),
  status: z.enum(Constants.public.Enums.rule_status),
  evidence: z.string().max(600).nullable(),
  item_id: z.uuid().nullable(),
  created_at: z.string(),
});

// Undo for a delete: re-inserts the same row (same id and position).
export async function restoreRule(projectId: string, rule: Rule): Promise<ActionState> {
  const parsed = restoreSchema.safeParse(rule);
  if (!parsed.success) return fail("Couldn't restore the rule.");
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase.from("brand_rules").insert({ ...parsed.data, project_id: projectId });
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function resolveRule(projectId: string, ruleId: string, accept: boolean): Promise<ActionState> {
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase
      .from("brand_rules")
      .update({ status: accept ? "active" : "dismissed" })
      .eq("id", ruleId)
      .eq("project_id", projectId)
      .eq("status", "proposed");
    if (error) return { error: error.message };
    revalidateBrain(projectId);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------- test the voice ----------

const voiceTestInput = z.object({
  topic: z.string().trim().min(3, "Write a topic first.").max(500),
  instruction: z.string().trim().max(300),
  language: z.enum(Constants.public.Enums.content_language),
});

export async function testVoice(
  projectId: string,
  input: { topic: string; instruction: string; language: string },
): Promise<ActionState & { result?: VoiceTest }> {
  const parsed = voiceTestInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  try {
    const { userId } = await requireUser();
    const context = await loadBrandContext(projectId);
    const result = await generate({
      action: "voice_test",
      userId,
      projectId,
      system: VOICE_TEST_SYSTEM,
      context: context.text,
      prompt: voiceTestPrompt({
        topic: parsed.data.topic,
        instruction: parsed.data.instruction,
        language: LANGUAGE_LABELS[parsed.data.language],
      }),
      schema: voiceTestSchema,
      effort: "low",
      maxTokens: 4000,
    });
    return { ok: true, result };
  } catch (error) {
    return toState(error);
  }
}
