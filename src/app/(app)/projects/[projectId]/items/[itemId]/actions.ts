"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import { AiError, generate, HAIKU } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { workingLanguage } from "@/lib/ai/language";
import { adaptPrompt, clampYoutube, cleanAdaptedBody } from "@/lib/ai/adapt";
import { ADAPT_SYSTEM, adaptSchema } from "@/lib/ai/prompts/adapt";
import { writeDraftOptions } from "@/lib/ai/draft-options";
import { RULE_FROM_EDIT_SYSTEM, ruleFromEditSchema } from "@/lib/ai/prompts/draft";
import { applyFixes, fillSlotsFrom, type AppliedFix } from "@/lib/ai/style";
import { PLATFORM_FIELDS_SCHEMAS, publishedChanges, publishedUrlProblem, telegramFieldsSchema } from "@/lib/platform-specs";
import { Constants, type Database } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { postProblem, publishItem, telegramKeyboard } from "@/lib/publish";
import { TelegramError, editMessageReplyMarkup, editMessageText, isNotModified } from "@/lib/telegram";
import { toTelegram } from "@/lib/telegram-format";

type Result = { error?: string };

function itemPath(projectId: string, itemId: string) {
  return `/projects/${projectId}/items/${itemId}`;
}

const uuid = z.string().uuid();
function badIds(projectId: string, itemId: string) {
  return !uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success;
}

// The editor and Plan both show the post's status, so status changes refresh both.
function refreshItem(projectId: string, itemId: string) {
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/plan`);
}

async function session() {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError(t("Your session expired. Sign in again."));
  return { supabase, userId };
}

async function loadItem(projectId: string, itemId: string) {
  const t = await getT();
  const { supabase, userId } = await session();
  const { data: item, error } = await supabase
    .from("content_items")
    .select("id, title, raw_input, angle, body, language, rubric_id, channel_id, status")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) throw new AiError(t("Post not found."));
  return { supabase, userId, item };
}

const fieldsSchema = z.object({
  title: z.string().trim().min(1, "Title can't be empty.").max(200).optional(),
  raw_input: z.string().max(20_000).optional(),
  body: z.string().max(20_000).optional(),
  language: z.enum(Constants.public.Enums.content_language).optional(),
  status: z.enum(Constants.public.Enums.item_status).optional(),
  check_text: z.boolean().optional(),
  check_media: z.boolean().optional(),
  check_design: z.boolean().optional(),
  planned_for: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.")
    .nullable()
    .optional(),
});

export async function updateItem(projectId: string, itemId: string, fields: z.input<typeof fieldsSchema>): Promise<Result> {
  const t = await getT();
  const parsed = fieldsSchema.safeParse(fields);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .update(parsed.data)
    .eq("id", itemId)
    .eq("project_id", projectId)
    .select("updated_at");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("Post not found, or you can't edit it.") };
  refreshItem(projectId, itemId);
  return {};
}

export async function draftOptions(projectId: string, itemId: string, rawInput: string): Promise<Result> {
  const t = await getT();
  try {
    if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
    const { supabase, userId, item } = await loadItem(projectId, itemId);
    const notes = rawInput.slice(0, 20_000);
    // Keep the notes even if drafting fails below.
    if (notes !== (item.raw_input ?? "")) {
      const { error: notesError } = await supabase.from("content_items").update({ raw_input: notes }).eq("id", itemId);
      if (notesError) return { error: notesError.message };
    }
    await writeDraftOptions({ db: supabase, projectId, item, notes, payer: { userId } });

    refreshItem(projectId, itemId);
    return {};
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}

export async function chooseOption(projectId: string, itemId: string, optionId: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId) || !uuid.safeParse(optionId).success) return { error: t("Invalid draft.") };
  const supabase = await createClient();
  const { data: option, error } = await supabase
    .from("draft_options")
    .select("id, body")
    .eq("id", optionId)
    .eq("item_id", itemId)
    .single();
  if (error) return { error: t("Draft not found.") };
  const reset = await supabase.from("draft_options").update({ chosen: false }).eq("item_id", itemId);
  if (reset.error) return { error: reset.error.message };
  const pick = await supabase.from("draft_options").update({ chosen: true }).eq("id", option.id);
  if (pick.error) return { error: pick.error.message };
  const save = await supabase.from("content_items").update({ body: option.body }).eq("id", itemId).eq("project_id", projectId);
  if (save.error) return { error: save.error.message };
  revalidatePath(itemPath(projectId, itemId));
  return {};
}

type Status = Database["public"]["Enums"]["item_status"];

// Editor status moves. Only from the status the user saw, so a stale tab can't skip a step.
// The editor saves the text first, so what gets approved is what's on screen.
const MOVES: Partial<Record<Status, Status[]>> = {
  idea: ["in_review", "approved"],
  drafting: ["in_review", "approved"],
  in_review: ["approved", "drafting"],
  approved: ["drafting", "in_review"],
};

export async function moveStatus(projectId: string, itemId: string, from: Status, to: Status): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  if (!MOVES[from]?.includes(to)) return { error: t("That step isn't available from here.") };
  const supabase = await createClient();
  if (to === "approved") {
    // Approve only what can actually go out: same rules as schedule and send (src/lib/publish.ts).
    const loaded = await loadPostForChecks(supabase, projectId, itemId);
    if ("error" in loaded) return { error: loaded.error };
    const problem = postProblem(loaded.item.body, loaded.platform, loaded.item.platform_fields);
    if (problem) return { error: t(problem) };
  }
  const { data, error } = await supabase
    .from("content_items")
    .update({ status: to })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .eq("status", from)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("This post changed in another tab. Reload to see where it is.") };
  refreshItem(projectId, itemId);
  return {};
}

const normaliseRule = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Ask the AI what the founder's edits say about the brand's voice. Never runs on plain saves:
// the editor calls it once when the post leaves editing, or when the user asks explicitly.
// Uses the saved body, so it learns from exactly what was kept.
const fixSchema = z.object({ from: z.string().min(1).max(2000), to: z.string().max(2000) });

function fixesOf(value: unknown): AppliedFix[] {
  const parsed = z.array(fixSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** Remembers a Check with brain fix the founder applied, so learning from the edit leaves it out (keeps the last 30). */
export async function recordAppliedFix(projectId: string, itemId: string, fix: AppliedFix): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const parsed = fixSchema.safeParse(fix);
  if (!parsed.success) return { error: t("Invalid fix.") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("content_items").select("applied_fixes").eq("id", itemId).eq("project_id", projectId).single();
  if (error) return { error: error.message };
  const next = [...fixesOf(data.applied_fixes), parsed.data].slice(-30);
  const { error: saveError } = await supabase.from("content_items").update({ applied_fixes: next }).eq("id", itemId).eq("project_id", projectId);
  if (saveError) return { error: saveError.message };
  return {};
}

export async function learnFromEdit(projectId: string, itemId: string): Promise<Result & { proposed?: number; skipped?: string }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  try {
    const { supabase, userId, item } = await loadItem(projectId, itemId);
    const text = item.body?.trim() ?? "";
    const { data: chosen } = await supabase
      .from("draft_options")
      .select("body")
      .eq("item_id", itemId)
      .eq("chosen", true)
      .maybeSingle();
    if (!chosen) return { proposed: 0, skipped: t("Pick a draft first, then edit it.") };
    if (!text || chosen.body.trim() === text) return { proposed: 0, skipped: t("No edits to learn from yet.") };
    // Filled [slots] are facts, not voice: compare against the draft with them filled in, so they never become rules.
    // Check with brain fixes the founder applied come from existing rules: apply them to the draft first.
    const { data: fixRow, error: fixError } = await supabase.from("content_items").select("applied_fixes").eq("id", itemId).single();
    if (fixError) return { error: fixError.message };
    const baseline = fillSlotsFrom(applyFixes(chosen.body, fixesOf(fixRow.applied_fixes)), text);
    if (baseline.trim() === text) return { proposed: 0, skipped: t("You only filled in the [slots], so there's nothing about your voice to learn.") };

    const { data: rules, error: rulesError } = await supabase
      .from("brand_rules")
      .select("kind, text, status, item_id")
      .eq("project_id", projectId);
    if (rulesError) return { error: rulesError.message };
    const { data: profile, error: profileError } = await supabase.from("brand_profiles").select("languages").eq("project_id", projectId).single();
    if (profileError) return { error: profileError.message };
    // One open set of suggestions per post: no duplicates while earlier ones wait for an answer.
    if (rules.some((r) => r.item_id === itemId && r.status === "proposed")) {
      return { proposed: 0, skipped: t("Answer the rules below first.") };
    }
    const kept = rules.filter((r) => r.status !== "dismissed");
    const rejected = rules.filter((r) => r.status === "dismissed");

    const result = await generate({
      action: "rule_from_edit",
      userId,
      projectId,
      system: RULE_FROM_EDIT_SYSTEM,
      // Small comparison job: Haiku 5.5 (docs/research/ai-costs.md).
      model: HAIKU,
      effort: "low",
      prompt: `<working_language>${workingLanguage(profile.languages)}</working_language>

<rules>
${kept.map((r) => `- [${r.kind}] ${r.text}`).join("\n") || "(none)"}
</rules>

<rejected_rules>
${rejected.map((r) => `- [${r.kind}] ${r.text}`).join("\n") || "(none)"}
</rejected_rules>

<ai_draft>
${baseline}
</ai_draft>

<founder_version>
${text}
</founder_version>`,
      schema: ruleFromEditSchema,
    });

    const known = new Set(rules.map((r) => normaliseRule(r.text)));
    const fresh = result.rules.filter((r) => {
      const key = normaliseRule(r.text);
      if (!key || known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length > 0) {
      const { error } = await supabase.from("brand_rules").insert(
        fresh.slice(0, 3).map((r) => ({
          project_id: projectId,
          item_id: itemId,
          kind: r.kind,
          text: r.text.slice(0, 500),
          evidence: r.evidence.slice(0, 600),
          source: "edit" as const,
          status: "proposed" as const,
        })),
      );
      if (error) return { error: error.message };
      revalidatePath(itemPath(projectId, itemId));
      revalidatePath(`/projects/${projectId}/brain`);
    }
    return { proposed: Math.min(fresh.length, 3) };
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}

export async function resolveRule(projectId: string, itemId: string, ruleId: string, accept: boolean): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId) || !uuid.safeParse(ruleId).success) return { error: t("Invalid rule.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brand_rules")
    .update({ status: accept ? "active" : "dismissed" })
    .eq("id", ruleId)
    .eq("project_id", projectId)
    .eq("status", "proposed")
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("This rule was already handled.") };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/brain`);
  return {};
}

/** Undo of Add to brain / Not this: the rule goes back to waiting for an answer. */
export async function reopenRule(projectId: string, itemId: string, ruleId: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId) || !uuid.safeParse(ruleId).success) return { error: t("Invalid rule.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brand_rules")
    .update({ status: "proposed" })
    .eq("id", ruleId)
    .eq("project_id", projectId)
    .eq("item_id", itemId)
    .in("status", ["active", "dismissed"])
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("This rule can't be undone any more.") };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/brain`);
  return {};
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** The post and its channel through the user's client, so RLS decides access. */
async function loadPostForChecks(supabase: ServerClient, projectId: string, itemId: string) {
  const t = await getT();
  const { data: item, error } = await supabase
    .from("content_items")
    .select("id, body, status, channel_id, platform_fields, published_body, published_buttons, external_post_id")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) return { error: t("Post not found.") } as const;
  const { data: channel } = item.channel_id
    ? await supabase.from("channels").select("platform, external_id, handle").eq("id", item.channel_id).single()
    : { data: null };
  return { item, channel, platform: channel?.platform ?? null } as const;
}

async function checkPublishable(projectId: string, itemId: string) {
  const t = await getT();
  const supabase = await createClient();
  const loaded = await loadPostForChecks(supabase, projectId, itemId);
  if ("error" in loaded) return { error: loaded.error } as const;
  const { item, channel } = loaded;
  if (item.status !== "approved") return { error: t("Approve the post first.") } as const;
  const problem = postProblem(item.body, loaded.platform, item.platform_fields);
  if (problem) return { error: t(problem) } as const;
  if (!channel || channel.platform !== "telegram" || !channel.external_id) {
    return { error: t("Connect this post's Telegram channel first (Channels page).") } as const;
  }
  return { supabase } as const;
}

// Publish an approved post to its connected Telegram channel, once. The send itself is publishItem(),
// shared with the cron route.
export async function publishNow(projectId: string, itemId: string): Promise<Result & { url?: string; note?: string }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const check = await checkPublishable(projectId, itemId);
  if ("error" in check) return { error: check.error };

  // Claim the post before sending, so a double click can't publish it twice. The user's client makes
  // RLS the access check; from here on only server code writes the publish fields.
  const { data: claimed, error: claimError } = await check.supabase
    .from("content_items")
    .update({ status: "scheduled", scheduled_at: null })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .eq("status", "approved")
    .select("id");
  if (claimError) return { error: claimError.message };
  if (!claimed?.length) return { error: t("This post is already being published.") };

  const result = await publishItem(projectId, itemId);
  refreshItem(projectId, itemId);
  if (!result.ok) return { error: result.error };
  return { url: result.url, note: result.note };
}

export async function schedulePost(projectId: string, itemId: string, when: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const at = new Date(when);
  if (Number.isNaN(at.getTime())) return { error: t("Pick a date and time.") };
  if (at.getTime() < Date.now() + 60_000) return { error: t("Pick a time at least a minute from now.") };
  const check = await checkPublishable(projectId, itemId);
  if ("error" in check) return { error: check.error };
  const { error } = await check.supabase
    .from("content_items")
    .update({ status: "scheduled", scheduled_at: at.toISOString(), publish_error: null })
    .eq("id", itemId)
    .eq("status", "approved");
  if (error) return { error: error.message };
  refreshItem(projectId, itemId);
  return {};
}

export async function cancelSchedule(projectId: string, itemId: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .update({ status: "approved", scheduled_at: null })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .eq("status", "scheduled")
    .not("scheduled_at", "is", null)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("It's already being published.") };
  refreshItem(projectId, itemId);
  return {};
}

// ---------- multi-platform: one idea → a version per channel ----------

// Owners and editors only. RLS enforces writes; this check runs before an AI call costs anything.
async function requireEditor(projectId: string) {
  const t = await getT();
  const { supabase, userId } = await session();
  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || membership.role === "reviewer") throw new AiError(t("Only owners and editors can do this."));
  return { supabase, userId };
}

const adaptInput = z.object({
  channelIds: z.array(uuid).min(1, "Pick at least one channel.").max(10),
});

/**
 * Writes a child item per selected channel from the parent's current text, in one AI call.
 * Children inherit rubric, campaign and planned date, start in drafting with the body set.
 */
export async function adaptItem(projectId: string, itemId: string, channelIds: string[]): Promise<Result & { created?: number }> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const parsed = adaptInput.safeParse({ channelIds: [...new Set(channelIds)] });
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  try {
    const { supabase, userId } = await requireEditor(projectId);
    const { data: parent, error } = await supabase
      .from("content_items")
      .select("id, title, raw_input, angle, body, source, parent_id, channel_id, rubric_id, campaign_id, planned_for")
      .eq("id", itemId)
      .eq("project_id", projectId)
      .single();
    if (error) return { error: t("Post not found.") };
    if (parent.parent_id) return { error: t("This is already a channel version. Adapt from the original post.") };
    const original = parent.body?.trim() ?? "";
    if (!original) return { error: t("Write or pick the post text first.") };

    const [channelsRes, childrenRes] = await Promise.all([
      supabase.from("channels").select("id, platform, name, handle, language, role, instructions").eq("project_id", projectId).in("id", parsed.data.channelIds),
      supabase.from("content_items").select("channel_id").eq("project_id", projectId).eq("parent_id", itemId),
    ]);
    if (channelsRes.error) return { error: channelsRes.error.message };
    if (childrenRes.error) return { error: childrenRes.error.message };
    const taken = new Set(childrenRes.data.map((c) => c.channel_id));
    const targets = channelsRes.data.filter((c) => c.id !== parent.channel_id && !taken.has(c.id));
    if (targets.length === 0) return { error: t("Those channels already have a version.") };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: t("Set up the brand brain first.") };
    const ids = targets.map((c) => c.id) as [string, ...string[]];

    const result = await generate({
      action: "adapt",
      userId,
      projectId,
      system: ADAPT_SYSTEM,
      effort: "medium",
      context: context.text,
      prompt: adaptPrompt({
        context,
        title: parent.title,
        notes: parent.raw_input,
        body: original,
        channelId: parent.channel_id,
        rubricId: parent.rubric_id,
        targets,
      }),
      schema: adaptSchema(ids),
    });

    const rows = targets.flatMap((channel) => {
      const version = result.versions.find((v) => v.channel_id === channel.id);
      const body = version?.body.trim();
      if (!version || !body) return [];
      const youtube = channel.platform === "youtube" && version.youtube ? clampYoutube(version.youtube) : null;
      return [
        {
          project_id: projectId,
          parent_id: itemId,
          channel_id: channel.id,
          rubric_id: parent.rubric_id,
          campaign_id: parent.campaign_id,
          planned_for: parent.planned_for,
          source: parent.source,
          title: parent.title,
          raw_input: parent.raw_input,
          angle: parent.angle,
          body: cleanAdaptedBody(channel.platform, body),
          language: channel.language,
          status: "drafting" as const,
          platform_fields: youtube ?? {},
          created_by: userId,
        },
      ];
    });
    if (rows.length === 0) return { error: t("The AI returned no versions. Try again.") };

    const { error: insertError } = await supabase.from("content_items").insert(rows);
    if (insertError) return { error: insertError.message };
    refreshItem(projectId, itemId);
    return { created: rows.length };
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}

/** Saves the platform extras (e.g. YouTube title, tags, thumbnail brief) after checking them against the item's platform. */
export async function updatePlatformFields(projectId: string, itemId: string, fields: unknown): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const supabase = await createClient();
  const { data: item, error } = await supabase
    .from("content_items")
    .select("channel_id, status")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) return { error: t("Post not found.") };
  const { data: channel } = item.channel_id
    ? await supabase.from("channels").select("platform").eq("id", item.channel_id).single()
    : { data: null };
  if (!channel) return { error: t("Set a channel for this post first.") };
  const parsed = PLATFORM_FIELDS_SCHEMAS[channel.platform].safeParse(fields);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };

  const { data, error: updateError } = await supabase
    .from("content_items")
    .update({ platform_fields: parsed.data })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .select("id");
  if (updateError) return { error: updateError.message };
  if (!data?.length) return { error: t("Post not found, or you can't edit it.") };
  revalidatePath(itemPath(projectId, itemId));
  return {};
}

// ---------- after publishing ----------

const markPostedInput = z.object({ url: z.string().trim().min(1, "Paste the link to the live post.").max(2000) });

/**
 * "Mark as posted" for platforms posted by hand (LinkedIn, YouTube, …): the person pasted the post,
 * then pastes its live link here. Owners and editors only, from approved (or a queued slot).
 * Only server code may mark a post published (DB trigger), so the write uses the admin client after
 * the role, status and platform checks.
 */
export async function markPosted(projectId: string, itemId: string, url: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  const parsed = markPostedInput.safeParse({ url });
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  try {
    const { supabase } = await requireEditor(projectId);
    const loaded = await loadPostForChecks(supabase, projectId, itemId);
    if ("error" in loaded) return { error: loaded.error };
    const { item, platform } = loaded;
    if (!platform) return { error: t("Set a channel for this post first.") };
    if (platform === "telegram") return { error: t("Telegram posts are published by Postbrain. Use Publish now.") };
    if (item.status !== "approved" && item.status !== "scheduled") return { error: t("Approve the post first.") };
    const urlProblem = publishedUrlProblem(platform, parsed.data.url);
    if (urlProblem) return { error: t(urlProblem) };

    const { data, error } = await createAdminClient()
      .from("content_items")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        published_url: parsed.data.url,
        published_body: item.body,
        scheduled_at: null,
        check_text: true,
        publish_error: null,
      })
      .eq("id", itemId)
      .eq("project_id", projectId)
      .eq("status", item.status)
      .select("id");
    if (error) return { error: error.message };
    if (!data?.length) return { error: t("This post changed in another tab. Reload to see where it is.") };
    refreshItem(projectId, itemId);
    revalidatePath(`/projects/${projectId}/results`);
    return {};
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}

/**
 * "Update in Telegram": sends the edited text and/or buttons of a published post. Text changes use
 * editMessageText (which also carries the buttons); button-only changes use editMessageReplyMarkup.
 * Telegram's "message is not modified" counts as success. Deleting is not offered: bots can delete
 * only within 48 hours, so the editor points to Telegram for that.
 */
export async function updatePublished(projectId: string, itemId: string): Promise<Result> {
  const t = await getT();
  if (badIds(projectId, itemId)) return { error: t("Invalid post.") };
  try {
    const { supabase } = await requireEditor(projectId);
    const loaded = await loadPostForChecks(supabase, projectId, itemId);
    if ("error" in loaded) return { error: loaded.error };
    const { item, channel } = loaded;
    if (item.status !== "published") return { error: t("Only published posts can be updated.") };
    if (!channel || channel.platform !== "telegram" || !channel.external_id || !item.external_post_id) {
      return { error: t("This post wasn't published to Telegram by Postbrain.") };
    }
    const problem = postProblem(item.body, "telegram", item.platform_fields);
    if (problem) return { error: t(problem) };
    const changes = publishedChanges(item);
    if (!changes.text && !changes.buttons) return {};

    const fields = telegramFieldsSchema.parse(item.platform_fields ?? {});
    const keyboard = telegramKeyboard(fields.buttons);
    const messageId = Number(item.external_post_id);
    try {
      if (changes.text) {
        const { text, entities } = toTelegram(item.body ?? "");
        await editMessageText(channel.external_id, messageId, text, { entities, inline_keyboard: keyboard, link_preview: fields.link_preview });
      } else {
        await editMessageReplyMarkup(channel.external_id, messageId, keyboard);
      }
    } catch (err) {
      if (!isNotModified(err)) {
        if (err instanceof TelegramError) {
          return {
            error: /not found/i.test(err.message)
              ? t("Telegram can't find this post any more. It may have been deleted in the channel.")
              : t("Telegram said: {message}", { message: err.message }),
          };
        }
        throw err;
      }
    }
    const { error } = await createAdminClient()
      .from("content_items")
      .update({ published_body: item.body, published_buttons: fields.buttons, publish_error: null })
      .eq("id", itemId)
      .eq("project_id", projectId);
    if (error) return { error: error.message };
    refreshItem(projectId, itemId);
    return {};
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}
