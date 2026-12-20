"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { Constants } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  TelegramError,
  getBot,
  getChat,
  getChatMember,
  getChatMemberCount,
  normaliseChannelUsername,
  sendMessage,
  verificationCode,
} from "@/lib/telegram";

export type ActionState = { error?: string; ok?: boolean };
export type AddChannelState = ActionState & { id?: string; code?: string };

const E = Constants.public.Enums;
const idSchema = z.string().uuid();

const channelSchema = z.object({
  platform: z.enum(E.platform),
  name: z.string().trim().min(1, "Give the channel a name.").max(80),
  handle: z.string().trim().max(120),
  language: z.enum(E.content_language),
  role: z.string().trim().max(200),
  instructions: z.string().trim().max(1000, "Keep “How to write here” under 1000 characters.").optional(),
});

const editSchema = channelSchema.omit({ platform: true });

function channelsPath(projectId: string) {
  return `/projects/${projectId}/channels`;
}

// Owners and editors manage channels. RLS enforces this on writes; the Telegram calls below
// don't touch the database, so they check it here first.
async function requireEditor(projectId: string) {
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: t("Your session expired. Sign in again.") } as const;
  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || membership.role === "reviewer") return { error: t("Only owners and editors can manage channels.") } as const;
  return { supabase, userId } as const;
}

function telegramMessage(err: TelegramError, username: string, t: T) {
  if (/not found|invalid/i.test(err.message)) {
    return t("Telegram can't find {username}. Check the spelling and that the channel is public.", { username });
  }
  return t("Telegram said: {message}", { message: err.message });
}

export async function addChannel(projectId: string, _: AddChannelState, formData: FormData): Promise<AddChannelState> {
  const parsed = channelSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0] && (await getT())(parsed.error.issues[0].message) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("channels")
    .insert({
      project_id: projectId,
      ...parsed.data,
      handle: parsed.data.handle || null,
      role: parsed.data.role || null,
      instructions: parsed.data.instructions || null,
    })
    .select("id, platform")
    .single();
  if (error) return { error: error.message };

  revalidatePath(channelsPath(projectId));
  return { ok: true, id: data.id, code: data.platform === "telegram" ? verificationCode(data.id) : undefined };
}

// Edit keeps the row (and its Telegram binding). A connected channel's handle is set by verification.
export async function updateChannel(projectId: string, channelId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(channelId).success) return { error: t("Channel not found.") };
  const parsed = editSchema.safeParse({ handle: "", ...Object.fromEntries(formData) });
  if (!parsed.success) return { error: parsed.error.issues[0] && t(parsed.error.issues[0].message) };

  const supabase = await createClient();
  const { data: channel, error: readError } = await supabase
    .from("channels")
    .select("external_id")
    .eq("id", channelId)
    .eq("project_id", projectId)
    .single();
  if (readError) return { error: t("Channel not found.") };

  const { name, language, role, handle, instructions } = parsed.data;
  const { data, error } = await supabase
    .from("channels")
    .update({
      name,
      language,
      role: role || null,
      ...(instructions === undefined ? {} : { instructions: instructions || null }),
      ...(channel.external_id ? {} : { handle: handle || null }) })
    .eq("id", channelId)
    .eq("project_id", projectId)
    .select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("You can't edit this channel.") };

  revalidatePath(channelsPath(projectId));
  return { ok: true };
}

export async function deleteChannel(projectId: string, channelId: string): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(channelId).success) return { error: t("Channel not found.") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("channels").delete().eq("id", channelId).eq("project_id", projectId).select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("You can't remove this channel.") };
  revalidatePath(channelsPath(projectId));
  return { ok: true };
}

// ---------- Telegram connect wizard: one server check per step ----------

export type ChannelPreview = { title: string; username: string; members: number | null };

/** Step 1: find a public channel by @username or t.me link. Read-only. */
export async function lookupChannel(projectId: string, input: string): Promise<{ error?: string; preview?: ChannelPreview }> {
  const t = await getT();
  const access = await requireEditor(projectId);
  if ("error" in access) return { error: access.error };
  const username = normaliseChannelUsername(String(input ?? "").slice(0, 200));
  if (!username) return { error: t("Enter the channel's public @username or t.me link, for example @kodchilarhub.") };

  try {
    const chat = await getChat(username);
    if (chat.type === "group" || chat.type === "supergroup") return { error: t("That's a group, not a channel. Use a public Telegram channel.") };
    if (chat.type !== "channel") return { error: t("That's not a channel. Use a public Telegram channel.") };
    const members = await getChatMemberCount(chat.id).catch(() => null);
    return { preview: { title: chat.title ?? username, username: `@${chat.username ?? username.slice(1)}`, members } };
  } catch (err) {
    if (err instanceof TelegramError) return { error: telegramMessage(err, username, t) };
    throw err;
  }
}

export type BotStatus = "ok" | "missing" | "cannot_post";

/** Step 2: is the bot an admin of the channel with the right to post? Read-only. */
export async function checkBotAdmin(projectId: string, input: string): Promise<{ error?: string; status?: BotStatus }> {
  const t = await getT();
  const access = await requireEditor(projectId);
  if ("error" in access) return { error: access.error };
  const username = normaliseChannelUsername(String(input ?? "").slice(0, 200));
  if (!username) return { error: t("Find the channel first.") };

  try {
    const [bot, chat] = await Promise.all([getBot(), getChat(username)]);
    // Telegram refuses to show channel members to a bot that isn't an admin there.
    const member = await getChatMember(chat.id, bot.id).catch((err: unknown) => {
      if (err instanceof TelegramError && /inaccessible|not found|not enough rights/i.test(err.message)) return null;
      throw err;
    });
    if (!member || member.status !== "administrator") return { status: "missing" };
    if (member.can_post_messages === false) return { status: "cannot_post" };
    return { status: "ok" };
  } catch (err) {
    if (err instanceof TelegramError) return { error: telegramMessage(err, username, t) };
    throw err;
  }
}

/**
 * Step 3: the bot must be an admin that can post, and the channel description must contain this
 * channel's verification code (proves the user controls the channel). Only then does the server
 * bind external_id. Every check is repeated here; earlier steps are hints for the UI only.
 */
export async function verifyAndConnect(
  projectId: string,
  channelId: string,
  input: string,
): Promise<{ error?: string; step?: 1 | 2 | 3; ok?: boolean; title?: string }> {
  const t = await getT();
  if (!idSchema.safeParse(channelId).success) return { error: t("Channel not found."), step: 1 };
  const username = normaliseChannelUsername(String(input ?? "").slice(0, 200));
  if (!username) return { error: t("Enter the channel's public @username, for example @kodchilarhub."), step: 1 };

  const access = await requireEditor(projectId);
  if ("error" in access) return { error: access.error };
  const { data: channel, error } = await access.supabase
    .from("channels")
    .select("id, platform")
    .eq("id", channelId)
    .eq("project_id", projectId)
    .single();
  if (error || channel.platform !== "telegram") return { error: t("Channel not found."), step: 1 };

  try {
    const [bot, chat] = await Promise.all([getBot(), getChat(username)]);
    if (chat.type !== "channel") return { error: t("That's not a channel. Use a public Telegram channel."), step: 1 };
    const member = await getChatMember(chat.id, bot.id).catch((err: unknown) => {
      if (err instanceof TelegramError && /inaccessible|not found|not enough rights/i.test(err.message)) return null;
      throw err;
    });
    if (!member || member.status !== "administrator") {
      return { error: t("@{bot} isn't an admin of {username} yet.", { bot: bot.username, username }), step: 2 };
    }
    if (member.can_post_messages === false) {
      return { error: t("@{bot} is in the channel but can't post. Turn on Post messages.", { bot: bot.username }), step: 2 };
    }
    const code = verificationCode(channelId);
    if (!chat.description?.includes(code)) {
      return { error: t("The code isn't in the channel description yet. Paste {code}, save, then check again.", { code }), step: 3 };
    }
    // Access was checked above with the user's own client (RLS); the binding itself is written by
    // the server, because signed-in users can't set external_id directly (DB trigger).
    const { error: updateError } = await createAdminClient()
      .from("channels")
      .update({ external_id: String(chat.id), handle: `@${chat.username ?? username.slice(1)}` })
      .eq("id", channelId)
      .eq("project_id", projectId);
    if (updateError) return { error: updateError.message, step: 3 };
    revalidatePath(channelsPath(projectId));
    return { ok: true, title: chat.title ?? username };
  } catch (err) {
    if (err instanceof TelegramError) return { error: telegramMessage(err, username, t), step: 1 };
    throw err;
  }
}

/** Opt-in test post after connecting. It is visible to the channel's subscribers. */
export async function sendTestMessage(projectId: string, channelId: string): Promise<ActionState> {
  const t = await getT();
  if (!idSchema.safeParse(channelId).success) return { error: t("Channel not found.") };
  const access = await requireEditor(projectId);
  if ("error" in access) return { error: access.error };
  const { data: channel, error } = await access.supabase
    .from("channels")
    .select("external_id, platform")
    .eq("id", channelId)
    .eq("project_id", projectId)
    .single();
  if (error || channel.platform !== "telegram" || !channel.external_id) return { error: t("Connect the channel first.") };
  try {
    await sendMessage(channel.external_id, "✓ Postbrain is connected. Scheduled posts will appear here.");
    return { ok: true };
  } catch (err) {
    if (err instanceof TelegramError) return { error: t("Telegram said: {message}", { message: err.message }) };
    throw err;
  }
}
