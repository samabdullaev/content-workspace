"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { FIRST_IDEAS_SYSTEM, firstIdeasSchema } from "@/lib/onboarding/prompts";
import { TelegramPreviewError, fetchChannelPreview, parseChannelHandle, type ChannelPreview } from "@/lib/onboarding/telegram-preview";
import { createClient } from "@/lib/supabase/server";
import { draftOptions, learnFromEdit, publishNow, schedulePost } from "../items/[itemId]/actions";
import { parseWebsite } from "@/lib/history/accounts";
import { summariseWebsite, websiteSummaryText } from "@/lib/history/website";
import { importChannelHistory } from "./history-actions";

// Thin wrappers for the guided setup. Brand onboarding, rules, channels, rubrics, drafts, learning
// and status moves all go through the existing page actions; only what they lack lives here.

type Result = { error?: string };

const uuid = z.uuid();

function startPath(projectId: string) {
  return `/projects/${projectId}/start`;
}

// Owners and editors only. Checked before any network or AI call costs anything; RLS still guards writes.
async function requireEditor(projectId: string) {
  if (!uuid.safeParse(projectId).success) throw new AiError("Brand not found.");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new AiError("Your session expired. Sign in again.");
  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || membership.role === "reviewer") throw new AiError("Only owners and editors can set up this brand.");
  return { supabase, userId };
}

async function guarded<T extends Result>(fn: () => Promise<T>): Promise<T | Result> {
  try {
    const result = await fn();
    if (!result.error) return result;
    const t = await getT();
    return { ...result, error: t(result.error) };
  } catch (error) {
    if (error instanceof AiError || error instanceof TelegramPreviewError) return { error: (await getT())(error.message) };
    throw error;
  }
}

// ---------- 1. About your brand: read a public Telegram channel ----------

const handleInput = z.string().trim().min(1, "Enter the channel's @username or t.me link.").max(200);

export async function readTelegramChannel(projectId: string, input: string): Promise<Result & { preview?: ChannelPreview }> {
  const t = await getT();
  const parsed = handleInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0] ? t(parsed.error.issues[0].message) : undefined };
  const handle = parseChannelHandle(parsed.data);
  if (!handle) return { error: t("Use a public channel's @username or t.me link, for example @durov.") };
  return guarded(async () => {
    await requireEditor(projectId);
    const preview = await fetchChannelPreview(handle);
    if (preview.posts.length === 0) {
      return { error: t("@{handle} has no text posts in its public preview. Paste a few posts instead.", { handle }) };
    }
    return { preview };
  });
}

// ---------- 1a. About your brand: read a website (home and About pages) ----------

/** "It already posts" → website: Claude reads the site (its own fetch, limited to that domain) and the summary becomes the brand's "about". */
export async function readWebsite(projectId: string, input: string): Promise<Result & { about?: string }> {
  return guarded(async () => {
    const { userId } = await requireEditor(projectId);
    const url = parseWebsite(input);
    if (!url) return { error: "Enter the website address, for example yourbrand.uz." };
    const summary = await summariseWebsite(url, userId, projectId);
    return { about: websiteSummaryText(summary) };
  });
}

// ---------- 1b. After "Looks right": the brand's first channel, made for you ----------

/**
 * Setup no longer has a Channels step: a brand with no channels gets its Telegram channel here, named after the
 * brand, in its main language, with the handle read in step 1 if there was one. Reading that channel's past posts
 * (history import) then starts in the background, so drafts learn from it while the founder picks pillars.
 */
export async function ensureFirstChannel(projectId: string, handleInput?: string): Promise<Result> {
  return guarded(async () => {
    const { supabase } = await requireEditor(projectId);
    const [project, profile, channels] = await Promise.all([
      supabase.from("projects").select("name").eq("id", projectId).single(),
      supabase.from("brand_profiles").select("languages").eq("project_id", projectId).single(),
      supabase.from("channels").select("id", { count: "exact", head: true }).eq("project_id", projectId),
    ]);
    for (const res of [project, profile, channels]) if (res.error) return { error: res.error.message };
    if ((channels.count ?? 0) > 0) return {};

    const handle = handleInput ? parseChannelHandle(handleInput) : null;
    const { data: channel, error } = await supabase
      .from("channels")
      .insert({
        project_id: projectId,
        platform: "telegram",
        name: project.data!.name.slice(0, 80),
        handle: handle ? `@${handle}` : null,
        language: profile.data!.languages[0] ?? "en",
      })
      .select("id")
      .single();
    if (error) return { error: error.message };

    if (handle) {
      // Best effort: a failed import never blocks setup; Channels shows "Import history" to retry.
      const imported = await importChannelHistory(projectId, channel.id);
      if (imported.error) console.error("start: history import didn't start", imported.error);
    }
    revalidatePath(startPath(projectId));
    return {};
  });
}

// ---------- 5. First post: three ideas for this week, then drafts ----------

export type StartIdea = { title: string; angle: string; rubricId: string | null };

export async function suggestFirstIdeas(projectId: string): Promise<Result & { ideas?: StartIdea[] }> {
  return guarded(async () => {
    const { userId } = await requireEditor(projectId);
    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: "Build the brand brain first." };
    const result = await generate({
      action: "first_post_ideas",
      userId,
      projectId,
      system: FIRST_IDEAS_SYSTEM,
      context: context.text,
      prompt: `Today is ${brandToday()}. Suggest three first posts for this week.`,
      schema: firstIdeasSchema,
      effort: "low",
      maxTokens: 4000,
    });
    const byName = new Map(context.rubrics.filter((r) => r.active).map((r) => [r.name.toLowerCase(), r.id]));
    const ideas = result.ideas
      .map((i) => ({
        title: i.title.trim().slice(0, 200),
        angle: i.angle.trim().slice(0, 500),
        rubricId: byName.get(i.rubric_name.trim().toLowerCase()) ?? null,
      }))
      .filter((i) => i.title)
      .slice(0, 3);
    if (ideas.length === 0) return { error: "The AI returned no ideas. Try again." };
    return { ideas };
  });
}

const firstPostSchema = z.object({
  title: z.string().trim().min(1, "Pick an idea or write your own.").max(200, "Keep the idea under 200 characters."),
  angle: z.string().trim().max(500),
  notes: z.string().trim().max(2000, "Keep the notes short: a line or two is enough."),
  rubricId: uuid.nullable(),
  channelId: uuid.nullable(),
  fromAi: z.boolean(),
});

/** Creates the post for today (with its rubric and channel), then writes the three drafts (existing action). */
export async function startFirstPost(projectId: string, input: z.input<typeof firstPostSchema>): Promise<Result & { itemId?: string }> {
  const parsed = firstPostSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0] ? (await getT())(parsed.error.issues[0].message) : undefined };
  return guarded(async () => {
    const { supabase, userId } = await requireEditor(projectId);
    const { title, angle, notes, rubricId, fromAi } = parsed.data;

    let channelId = parsed.data.channelId;
    if (channelId) {
      const { data } = await supabase.from("channels").select("id").eq("id", channelId).eq("project_id", projectId).maybeSingle();
      if (!data) return { error: "That channel isn't in this brand any more. Pick another." };
    }
    if (rubricId) {
      const { data } = await supabase
        .from("rubrics")
        .select("channel_id")
        .eq("id", rubricId)
        .eq("project_id", projectId)
        .eq("active", true)
        .maybeSingle();
      if (!data) return { error: "That pillar isn't available any more. Pick another idea." };
      channelId ??= data.channel_id;
    }

    // The founder's line of real detail is the notes; the AI idea's angle is kept apart (content_items.angle).
    const rawInput = notes;
    const { data: item, error } = await supabase
      .from("content_items")
      .insert({
        project_id: projectId,
        title,
        raw_input: rawInput || null,
        angle: angle || null,
        rubric_id: rubricId,
        channel_id: channelId,
        planned_for: brandToday(),
        status: "idea",
        source: fromAi ? "ai_plan" : "team",
        created_by: userId,
      })
      .select("id")
      .single();
    if (error) return { error: error.message };

    revalidatePath(startPath(projectId));
    const drafted = await draftOptions(projectId, item.id, rawInput);
    // The post exists either way; the client opens it and can retry the drafts.
    return { itemId: item.id, error: drafted.error };
  });
}

// ---------- 5b. Learn from the first edit, without making the founder wait ----------

/**
 * Comparing the edit with the draft takes ~25 s of AI time. It runs after the response (the founder moves on to
 * approve right away); the setup screens refresh until the proposed rules appear. Same learnFromEdit as the editor.
 */
export async function learnFromFirstEditLater(projectId: string, itemId: string): Promise<Result> {
  return guarded(async () => {
    await requireEditor(projectId);
    if (!uuid.safeParse(itemId).success) return { error: "Post not found." };
    after(async () => {
      try {
        const result = await learnFromEdit(projectId, itemId);
        if (result.error) console.error("start: learning from the first edit failed", result.error);
        // Done either way (rules or "nothing to learn"): the approve screen stops waiting when it sees this.
        const supabase = await createClient();
        const { error } = await supabase.from("content_items").update({ learned_at: new Date().toISOString() }).eq("id", itemId).eq("project_id", projectId);
        if (error) console.error("start: saving learned_at failed", error.message);
      } catch (error) {
        console.error("start: learning from the first edit failed", error);
      }
    });
    return {};
  });
}

// ---------- 6. Publish: pick the Telegram channel, then publish now or schedule ----------

const publishSchema = z.object({
  itemId: uuid,
  channelId: uuid,
  when: z.iso.datetime().nullable(),
});

/**
 * The post may have no channel yet (or a non-Telegram one) when Telegram was connected during setup.
 * Points it at the chosen connected Telegram channel, then hands over to the editor's publish/schedule
 * actions, which re-check approval, slots and the channel binding.
 */
export async function publishFirstPost(
  projectId: string,
  input: z.input<typeof publishSchema>,
): Promise<Result & { url?: string }> {
  const parsed = publishSchema.safeParse(input);
  if (!parsed.success) return { error: (await getT())("Pick a channel and a time.") };
  const { itemId, channelId, when } = parsed.data;
  return guarded(async () => {
    const { supabase } = await requireEditor(projectId);
    const [channel, item] = await Promise.all([
      supabase.from("channels").select("platform, external_id").eq("id", channelId).eq("project_id", projectId).maybeSingle(),
      supabase.from("content_items").select("channel_id, status").eq("id", itemId).eq("project_id", projectId).maybeSingle(),
    ]);
    if (!channel.data || channel.data.platform !== "telegram" || !channel.data.external_id) {
      return { error: "Connect that Telegram channel first." };
    }
    if (!item.data) return { error: "Post not found." };
    if (item.data.status !== "approved") return { error: "Approve the post first." };

    if (item.data.channel_id !== channelId) {
      const { error } = await supabase
        .from("content_items")
        .update({ channel_id: channelId })
        .eq("id", itemId)
        .eq("project_id", projectId)
        .eq("status", "approved");
      if (error) return { error: error.message };
    }

    const result = when ? await schedulePost(projectId, itemId, when) : await publishNow(projectId, itemId);
    revalidatePath(startPath(projectId));
    return result;
  });
}
