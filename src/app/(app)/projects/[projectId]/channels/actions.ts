"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Constants } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TelegramError, getChat, getChatMember, getMe, normaliseChannelUsername, verificationCode } from "@/lib/telegram";

export type ActionState = { error?: string; ok?: boolean };

const channelSchema = z.object({
  platform: z.enum(Constants.public.Enums.platform),
  name: z.string().trim().min(1, "Give the channel a name.").max(80),
  handle: z.string().trim().max(120),
  language: z.enum(Constants.public.Enums.content_language),
  role: z.string().trim().max(200),
});

export async function addChannel(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = channelSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.from("channels").insert({
    project_id: projectId,
    ...parsed.data,
    handle: parsed.data.handle || null,
    role: parsed.data.role || null,
  });
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/channels`);
  return { ok: true };
}

export async function deleteChannel(projectId: string, channelId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("channels").delete().eq("id", channelId).eq("project_id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/channels`);
}

// Connect a Telegram channel: the bot must be an admin that can post, and the channel description
// must contain this channel's verification code (proves the user controls the channel).
export async function connectTelegram(projectId: string, channelId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const username = normaliseChannelUsername(String(formData.get("username") ?? ""));
  if (!username) return { error: "Enter the channel's public @username, for example @UzTechUK." };

  const supabase = await createClient();
  const { data: channel, error } = await supabase
    .from("channels")
    .select("id, platform")
    .eq("id", channelId)
    .eq("project_id", projectId)
    .single();
  if (error || channel.platform !== "telegram") return { error: "Channel not found." };
  const { data: claims } = await supabase.auth.getClaims();
  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", claims?.claims.sub ?? "")
    .maybeSingle();
  if (!membership || membership.role === "reviewer") return { error: "Only owners and editors can connect channels." };

  try {
    const [bot, chat] = await Promise.all([getMe(), getChat(username)]);
    if (chat.type !== "channel") return { error: "That's not a channel. Use a public Telegram channel." };
    // Telegram refuses to show channel members to a bot that isn't an admin there.
    const member = await getChatMember(chat.id, bot.id).catch((err: unknown) => {
      if (err instanceof TelegramError && err.message.includes("inaccessible")) return null;
      throw err;
    });
    if (!member || member.status !== "administrator" || member.can_post_messages === false) {
      return { error: `Add @${bot.username} as an admin of the channel with permission to post messages, then try again.` };
    }
    const code = verificationCode(channelId);
    if (!chat.description?.includes(code)) {
      return { error: `Put ${code} in the channel description, save it in Telegram, then try again. You can remove it after connecting.` };
    }
    // Access was checked above with the user's own client (RLS); the binding itself is written by
    // the server, because signed-in users can't set external_id directly (DB trigger).
    const { error: updateError } = await createAdminClient()
      .from("channels")
      .update({ external_id: String(chat.id), handle: `@${chat.username ?? username.slice(1)}` })
      .eq("id", channelId)
      .eq("project_id", projectId);
    if (updateError) return { error: updateError.message };
  } catch (err) {
    if (err instanceof TelegramError) {
      return { error: err.message.includes("not found") ? "Telegram can't find that channel. Check the @username." : `Telegram said: ${err.message}` };
    }
    throw err;
  }

  revalidatePath(`/projects/${projectId}/channels`);
  return { ok: true };
}
