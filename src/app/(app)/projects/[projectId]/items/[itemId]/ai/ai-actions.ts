"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import { AiError, generate, HAIKU } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { CHECK_SYSTEM, checkSchema } from "@/lib/ai/prompts/check";
import { HOOKS_SYSTEM, hooksSchema } from "@/lib/ai/prompts/hooks";
import { REWRITE_COMMANDS, REWRITE_SYSTEM, rewriteInstruction, rewriteSchema } from "@/lib/ai/prompts/rewrite";
import { normaliseApostrophes } from "@/lib/ai/style";
import { LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import { HOOK_TYPES, type EndingType, type HookType } from "@/lib/hook-types";
import { PLATFORM_WRITING_SPECS } from "@/lib/platform-specs";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string };

const uuid = z.string().uuid();
const MAX_BODY = 20_000;
const CONTEXT_CHARS = 300;

function badIds(projectId: string, itemId: string) {
  return !uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success;
}

function itemPath(projectId: string, itemId: string) {
  return `/projects/${projectId}/items/${itemId}`;
}

// Owners and editors only, checked before an AI call costs anything. RLS still guards every write.
async function requireEditor(projectId: string) {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError(t("Your session expired. Sign in again."));
  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || membership.role === "reviewer") throw new AiError(t("Only owners and editors can do this."));
  return { supabase, userId };
}

/** The item plus its brand context, for an AI action on it. */
async function loadForAi(projectId: string, itemId: string) {
  const t = await getT();
  const { supabase, userId } = await requireEditor(projectId);
  const { data: item, error } = await supabase
    .from("content_items")
    .select("id, title, raw_input, language, channel_id")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) throw new AiError(t("Post not found."));
  const context = await loadBrandContext(projectId);
  if (!context.onboarded) throw new AiError(t("Set up the brand brain first."));
  const channel = context.channels.find((c) => c.id === item.channel_id);
  const platform = channel?.platform ?? "telegram";
  const language = channel?.language ?? item.language;
  return { supabase, userId, item, context, platform, language };
}

async function run<R>(fn: () => Promise<R>): Promise<R | { error: string }> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AiError) return { error: (await getT())(error.message) };
    throw error;
  }
}

// ---------- glossary (for the script switch keep-list) ----------

/** Library glossary terms, kept exactly as written when converting scripts. No AI. */
export async function getGlossaryTerms(projectId: string): Promise<Result & { terms?: string[] }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Invalid brand.") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("assets").select("name").eq("project_id", projectId).eq("kind", "glossary");
  if (error) return { error: error.message };
  return { terms: data.map((a) => a.name).filter(Boolean) };
}

// ---------- hook lab ----------

export type HookOption = { type: HookType; text: string; why: string };
export type EndingOption = { type: EndingType; text: string };

export async function generateHooks(
  projectId: string,
  itemId: string,
  body: string,
): Promise<Result & { openings?: HookOption[]; endings?: EndingOption[] }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const text = body.trim().slice(0, MAX_BODY);
  if (!text) return { error: t("Write or pick the post text first.") };
  return run(async () => {
    const { supabase, userId, item, context, platform, language } = await loadForAi(projectId, itemId);
    const { data: recent } = await supabase
      .from("content_items")
      .select("headline_type")
      .eq("project_id", projectId)
      .neq("id", itemId)
      .not("headline_type", "is", null)
      .order("updated_at", { ascending: false })
      .limit(10);
    const recentTypes = (recent ?? []).map((r) => r.headline_type).filter(Boolean);

    const result = await generate({
      action: "hooks",
      userId,
      projectId,
      system: HOOKS_SYSTEM,
      effort: "low",
      maxTokens: 6000,
      context: context.text,
      prompt: `<hook_types>
${HOOK_TYPES.join(", ")}
</hook_types>

<recent_hook_types>
${recentTypes.join(", ") || "(none yet)"}
</recent_hook_types>

<item>
Title: ${item.title}
Platform: ${PLATFORMS[platform].label}
Language: ${LANGUAGE_LABELS[language]}
</item>

<raw_notes>
${item.raw_input?.trim() || "(none)"}
</raw_notes>

<post>
${text}
</post>

Write five openings and three endings.`,
      schema: hooksSchema,
    });

    // One per type, in the order the model ranked them.
    const seen = new Set<string>();
    const openings = result.openings.filter((o) => o.text.trim() && !seen.has(o.type) && seen.add(o.type)).slice(0, 5);
    seen.clear();
    const endings = result.endings.filter((e) => e.text.trim() && !seen.has(e.type) && seen.add(e.type)).slice(0, 3);
    if (openings.length === 0) return { error: t("The AI returned no openings. Try again.") };
    return {
      openings: openings.map((o) => ({ type: o.type, text: o.text.trim(), why: o.why.trim() })),
      endings: endings.map((e) => ({ type: e.type, text: e.text.trim() })),
    };
  });
}

/** Records which kind of opening the post uses, so Results can compare hook types. */
export async function saveHeadlineType(projectId: string, itemId: string, type: HookType): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  if (!z.enum(HOOK_TYPES).safeParse(type).success) return { error: t("Unknown hook type.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .update({ headline_type: type })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("Post not found, or you can't edit it.") };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/results`);
  return {};
}

// ---------- rewrite selection ----------

const rewriteInput = z
  .object({
    before: z.string(),
    selection: z.string().trim().min(1, "Select some text first.").max(2_000, "Select a shorter passage (up to 2,000 characters)."),
    after: z.string(),
    command: z.enum(REWRITE_COMMANDS),
    instruction: z.string().trim().max(300, "Keep the instruction under 300 characters.").optional(),
  })
  .refine((v) => v.command !== "custom" || Boolean(v.instruction), { message: "Write what to change.", path: ["instruction"] });

export type RewriteInput = z.input<typeof rewriteInput>;
export type RewriteAlternative = { text: string; what_changed: string };

/** Rewrites only the selected passage; ±300 characters around it are sent for fit, never rewritten. */
export async function rewriteSelection(
  projectId: string,
  itemId: string,
  input: RewriteInput,
): Promise<Result & { alternatives?: RewriteAlternative[] }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const parsed = rewriteInput.safeParse(input);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { selection, command, instruction } = parsed.data;
  const before = parsed.data.before.slice(-CONTEXT_CHARS);
  const after = parsed.data.after.slice(0, CONTEXT_CHARS);
  return run(async () => {
    const { userId, context, platform, language } = await loadForAi(projectId, itemId);
    const result = await generate({
      action: "rewrite",
      userId,
      projectId,
      system: REWRITE_SYSTEM,
      effort: "low",
      maxTokens: 4000,
      context: context.text,
      prompt: `<item>
Platform: ${PLATFORMS[platform].label}
Post language: ${LANGUAGE_LABELS[language]}
</item>

<instruction>
${rewriteInstruction(command, instruction)}
</instruction>

<before>
${before}
</before>

<selection>
${selection}
</selection>

<after>
${after}
</after>

Rewrite the selection.`,
      schema: rewriteSchema,
    });
    const alternatives = result.alternatives
      .map((a) => ({ text: a.text, what_changed: a.what_changed.trim() }))
      .filter((a) => a.text.trim() && a.text.trim() !== selection.trim())
      .slice(0, 2);
    if (alternatives.length === 0) {
      return { error: t(command === "fix_uzbek" ? "No Uzbek mistakes found in this passage." : "The AI kept the passage as it was. Try another command.") };
    }
    return { alternatives };
  });
}

const normaliseRule = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** "No exclamation marks" reads as a never-rule, "Always …" as an always-rule, the rest as style. */
function ruleKindOf(instruction: string) {
  if (/^(no|never|don'?t|do not|avoid|stop|without)\b/i.test(instruction)) return "never" as const;
  if (/^(always|every)\b/i.test(instruction)) return "always" as const;
  return "style" as const;
}

const ruleInput = z.object({
  instruction: z.string().trim().min(3).max(300),
  before: z.string().trim().min(1).max(2_000),
  after: z.string().trim().max(2_000),
});

/**
 * An accepted custom instruction is direct taste evidence. It becomes a proposed brand rule with the
 * before → after edit as evidence, answered in the editor's rule suggestions like rules from edits. No AI.
 */
export async function proposeRuleFromInstruction(
  projectId: string,
  itemId: string,
  input: z.input<typeof ruleInput>,
): Promise<Result & { proposed?: boolean }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const parsed = ruleInput.safeParse(input);
  if (!parsed.success) return { error: t("Nothing to learn from this rewrite.") };
  const { instruction, before, after } = parsed.data;
  const supabase = await createClient();
  const { data: rules, error } = await supabase.from("brand_rules").select("text").eq("project_id", projectId);
  if (error) return { error: error.message };
  const text = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  if (rules.some((r) => normaliseRule(r.text) === normaliseRule(text))) return { proposed: false };

  const clip = (s: string) => (s.length > 250 ? `${s.slice(0, 247)}…` : s).replace(/\s+/g, " ");
  const { error: insertError } = await supabase.from("brand_rules").insert({
    project_id: projectId,
    item_id: itemId,
    kind: ruleKindOf(instruction),
    text,
    evidence: `"${clip(before)}" → "${clip(after)}"`,
    source: "edit",
    status: "proposed",
  });
  if (insertError) return { error: insertError.message };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/brain`);
  return { proposed: true };
}

// ---------- check with brain ----------

export type BrainFinding = {
  source: "rule" | "glossary" | "platform" | "fact" | "ai_phrase";
  quote: string;
  rule: string;
  suggestion: string;
  /** Where the quote starts in the body that was checked. */
  index: number;
};

/** Finds the quote in the body, tolerating apostrophe variants and case (same normalisation as the AI-phrase check). */
function locate(body: string, quote: string) {
  const exact = body.indexOf(quote);
  if (exact >= 0) return { index: exact, quote };
  const haystack = normaliseApostrophes(body);
  const needle = normaliseApostrophes(quote);
  const index = haystack.length === body.length ? haystack.indexOf(needle) : -1;
  return index >= 0 ? { index, quote: body.slice(index, index + quote.length) } : null;
}

export async function checkWithBrain(projectId: string, itemId: string, body: string): Promise<Result & { findings?: BrainFinding[] }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const text = body.trim() ? body.slice(0, MAX_BODY) : "";
  if (!text) return { error: t("Write or pick the post text first.") };
  return run(async () => {
    const { userId, item, context, platform, language } = await loadForAi(projectId, itemId);
    const result = await generate({
      action: "check",
      userId,
      projectId,
      system: CHECK_SYSTEM,
      // Rule-by-rule check, not writing: Haiku 5.5 (docs/research/ai-costs.md).
      model: HAIKU,
      effort: "medium",
      maxTokens: 8000,
      context: context.text,
      prompt: `<item>
Title: ${item.title}
Platform: ${PLATFORMS[platform].label}
Language: ${LANGUAGE_LABELS[language]}
</item>

<platform_spec>
${PLATFORM_WRITING_SPECS[platform].map((l) => `- ${l}`).join("\n")}
</platform_spec>

<raw_notes>
${item.raw_input?.trim() || "(none)"}
</raw_notes>

<post>
${text}
</post>

List the concrete violations.`,
      schema: checkSchema,
    });
    // Keep only findings whose quote is really in the post: the editor must be able to point at it.
    const findings = result.findings.flatMap((f) => {
      const found = f.quote.trim() ? locate(text, f.quote.trim()) : null;
      return found ? [{ source: f.source, quote: found.quote, rule: f.rule.trim(), suggestion: f.suggestion, index: found.index }] : [];
    });
    return { findings: findings.slice(0, 8) };
  });
}
