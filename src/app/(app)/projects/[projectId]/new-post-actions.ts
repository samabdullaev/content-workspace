"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adaptPrompt, cleanAdaptedBody, clampYoutube } from "@/lib/ai/adapt";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { ADAPT_SYSTEM, adaptSchema } from "@/lib/ai/prompts/adapt";
import { createRecurringPosts, repeatSchema } from "@/lib/data/recurrences";
import { brandToday } from "@/lib/dates";
import { youtubeFieldsSchema, type YoutubeFields } from "@/lib/platform-specs";
import type { Signature } from "@/lib/signatures";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { getT } from "@/lib/i18n/server";

// The write-once composer (sidebar New post, ⌘K "C"): its choices, saving one post with a version per
// channel (parent + children, the same model as the editor's Adapt), and "Adapt with AI" before saving.

type Tables = Database["public"]["Tables"];
export type ComposerChannel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform" | "language">;
export type NewPostOptions = {
  rubrics: Pick<Tables["rubrics"]["Row"], "id" | "name" | "color" | "channel_id">[];
  channels: ComposerChannel[];
  /** Starred Library snippets (assets.auto_append), appended to new posts' text per channel. */
  signatures: Signature[];
};

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.");
type Result = { error?: string };

export async function newPostOptions(projectId: string): Promise<NewPostOptions> {
  const pid = uuid.parse(projectId);
  const supabase = await createClient();
  const [rubrics, channels, signatures] = await Promise.all([
    supabase.from("rubrics").select("id, name, color, channel_id").eq("project_id", pid).eq("active", true).order("created_at"),
    supabase.from("channels").select("id, name, platform, language").eq("project_id", pid).order("created_at"),
    supabase
      .from("assets")
      .select("id, name, text_value, channel_id")
      .eq("project_id", pid)
      .eq("kind", "snippet")
      .eq("auto_append", true)
      .not("text_value", "is", null),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (channels.error) throw new Error(channels.error.message);
  if (signatures.error) throw new Error(signatures.error.message);
  return {
    rubrics: rubrics.data,
    channels: channels.data,
    signatures: signatures.data.flatMap((s) => (s.text_value ? [{ ...s, text_value: s.text_value }] : [])),
  };
}

async function requireEditor(projectId: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return { error: (await getT())("Your session expired. Sign in again.") } as const;
  const { data: membership, error } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { error: error.message } as const;
  if (!membership || membership.role === "reviewer") return { error: (await getT())("Only owners and editors can add posts.") } as const;
  return { supabase, userId } as const;
}

// ---------- save ----------

const versionSchema = z.object({
  channel_id: uuid.nullable(),
  /** The final text for this channel, signature included (empty: just an idea). */
  body: z.string().max(20_000, "Keep each text under 20,000 characters."),
  youtube: youtubeFieldsSchema.nullable().optional(),
});

const composeSchema = z
  .object({
    title: z.string().trim().min(1, "Give the post a title.").max(200),
    raw_input: z.string().trim().max(20_000).nullable(),
    rubric_id: uuid.nullable(),
    planned_for: isoDate.nullable(),
    /** First = the original (parent); the rest become its channel versions. */
    versions: z.array(versionSchema).min(1).max(10),
    repeat: repeatSchema.optional(),
  })
  .superRefine((v, ctx) => {
    const ids = v.versions.map((x) => x.channel_id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["versions"], message: "Each channel can only be picked once." });
    if (ids.slice(1).includes(null)) ctx.addIssue({ code: "custom", path: ["versions"], message: "Pick a channel for every version." });
  });
export type ComposeInput = z.input<typeof composeSchema>;

/**
 * Saves a composed post: one post (parent) on the first channel, plus one version (child) per extra channel
 * that inherits pillar, date and repeat, the same parent/child model as the editor's Adapt.
 * With text it starts as a draft; without, as an idea. Repeat plans idea copies (with their channels) after it.
 */
export async function composePost(projectId: string, input: ComposeInput): Promise<Result & { id?: string; count?: number; versions?: number }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Brand not found.") };
  const parsed = composeSchema.safeParse(input);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { supabase, userId } = auth;
  const { title, raw_input, rubric_id, planned_for, versions, repeat } = parsed.data;

  const channelIds = versions.flatMap((v) => (v.channel_id ? [v.channel_id] : []));
  const { data: channels, error: channelError } = channelIds.length
    ? await supabase.from("channels").select("id, platform, language").eq("project_id", projectId).in("id", channelIds)
    : { data: [], error: null };
  if (channelError) return { error: channelError.message };
  if (channels.length !== channelIds.length) return { error: t("A channel you picked no longer exists. Reopen New post.") };
  const channelOf = (id: string | null) => channels.find((c) => c.id === id);

  const row = (v: z.output<typeof versionSchema>) => {
    const channel = channelOf(v.channel_id);
    const body = channel ? cleanAdaptedBody(channel.platform, v.body) : v.body;
    const text = body.trim() ? body : null;
    return {
      project_id: projectId,
      title,
      raw_input: raw_input || null,
      rubric_id,
      planned_for,
      channel_id: v.channel_id,
      body: text,
      status: text ? ("drafting" as const) : ("idea" as const),
      ...(channel ? { language: channel.language } : {}),
      ...(channel?.platform === "youtube" && v.youtube ? { platform_fields: v.youtube } : {}),
      source: "team" as const,
      created_by: userId,
    };
  };

  const [first, ...rest] = versions;
  const { data: parent, error } = await supabase.from("content_items").insert(row(first)).select("id").single();
  if (error) return { error: error.code === "42501" ? t("Only owners and editors can add posts.") : error.message };

  const undo = () => supabase.from("content_items").delete().eq("project_id", projectId).or(`id.eq.${parent.id},parent_id.eq.${parent.id}`);
  if (rest.length > 0) {
    const { error: childError } = await supabase.from("content_items").insert(rest.map((v) => ({ ...row(v), parent_id: parent.id })));
    if (childError) {
      await undo();
      return { error: childError.message };
    }
  }

  let count = 1;
  if (repeat) {
    const result = await createRecurringPosts(supabase, {
      projectId,
      userId,
      seed: {
        title,
        raw_input: raw_input || null,
        rubric_id,
        channel_id: first.channel_id,
        ...(channelOf(first.channel_id) ? { language: channelOf(first.channel_id)!.language } : {}),
        extraChannels: rest.flatMap((v) => {
          const channel = channelOf(v.channel_id);
          return channel ? [{ id: channel.id, language: channel.language }] : [];
        }),
      },
      rule: repeat,
      startsOn: planned_for ?? brandToday(),
      existing: { id: parent.id, planned_for },
    });
    if (result.error) {
      await undo();
      return { error: t(result.error) };
    }
    count = result.count ?? 1;
  }

  revalidatePath(`/projects/${projectId}/plan`);
  return { id: parent.id, count, versions: versions.length };
}

// ---------- Adapt with AI (before saving) ----------

const adaptSchemaInput = z.object({
  title: z.string().trim().min(1, "Give the post a title first.").max(200),
  raw_input: z.string().max(20_000).nullable(),
  rubric_id: uuid.nullable(),
  /** The text written for all channels, without signatures. */
  body: z.string().max(20_000),
  /** The channel the text was written for (the first picked), if any. */
  channel_id: uuid.nullable(),
  targets: z.array(uuid).min(1, "Pick another channel to adapt to.").max(10),
});
export type ComposerAdaptInput = z.input<typeof adaptSchemaInput>;
export type ComposerVersion = { channel_id: string; body: string; youtube: YoutubeFields | null };

/** One AI action: writes a version of the text for each target channel (same prompt as the editor's Adapt). Saves nothing. */
export async function adaptComposerText(projectId: string, input: ComposerAdaptInput): Promise<Result & { versions?: ComposerVersion[] }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Brand not found.") };
  const parsed = adaptSchemaInput.safeParse({ ...input, targets: [...new Set(input.targets)] });
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const body = parsed.data.body.trim();
  if (!body) return { error: t("Write the post text first.") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { supabase, userId } = auth;

  try {
    const { data: targets, error } = await supabase
      .from("channels")
      .select("id, platform, name, handle, language, role, instructions")
      .eq("project_id", projectId)
      .in("id", parsed.data.targets.filter((id) => id !== parsed.data.channel_id));
    if (error) return { error: error.message };
    if (targets.length === 0) return { error: t("Pick another channel to adapt to.") };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: t("Set up the brand brain first.") };

    const result = await generate({
      action: "adapt",
      userId,
      projectId,
      system: ADAPT_SYSTEM,
      effort: "medium",
      context: context.text,
      prompt: adaptPrompt({
        context,
        title: parsed.data.title,
        notes: parsed.data.raw_input,
        body,
        channelId: parsed.data.channel_id,
        rubricId: parsed.data.rubric_id,
        targets,
      }),
      schema: adaptSchema(targets.map((c) => c.id) as [string, ...string[]]),
    });

    const versions = targets.flatMap((channel) => {
      const version = result.versions.find((v) => v.channel_id === channel.id);
      const text = version?.body.trim();
      if (!version || !text) return [];
      return [
        {
          channel_id: channel.id,
          body: cleanAdaptedBody(channel.platform, text),
          youtube: channel.platform === "youtube" && version.youtube ? clampYoutube(version.youtube) : null,
        },
      ];
    });
    if (versions.length === 0) return { error: t("The AI returned no versions. Try again.") };
    return { versions };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}
