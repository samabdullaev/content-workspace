import "server-only";
import { findSlots } from "@/lib/ai/style";
import { telegramFieldsSchema, telegramPostProblems, type Platform, type TelegramButton } from "@/lib/platform-specs";
import { createAdminClient } from "@/lib/supabase/admin";
import { toTelegram } from "@/lib/telegram-format";
import { TelegramError, pinChatMessage, sendMessage, type TgInlineKeyboard } from "@/lib/telegram";

// The one place a post goes out to Telegram. Used by "Publish now" (items/[itemId]/actions.ts) and the
// pg_cron route (api/cron/publish). Callers claim the post first (status 'scheduled'), so a double click
// or two parallel cron runs can't send it twice; this helper sends only a claimed post, then marks it
// published (server-only fields, admin client) or puts it back to approved with the reason.

/** Why a post can't be approved, scheduled or sent; null when it's fine. Same rules at every step. */
export function postProblem(body: string | null, platform: Platform | null, platformFields: unknown): string | null {
  const text = body?.trim() ?? "";
  if (!text) return "The post is empty.";
  const slots = findSlots(text);
  if (slots.length) return `Fill these first: ${slots.map((s) => s.text).join(" ")}`;
  // Posts without a channel default to Telegram in the editor, so they're checked the same way.
  if (platform === "telegram" || platform === null) {
    const problems = telegramPostProblems(text, platformFields);
    if (problems.length) return problems[0];
  }
  return null;
}

/** One button per row: labels stay readable on a phone. */
export function telegramKeyboard(buttons: TelegramButton[]): TgInlineKeyboard {
  return buttons.map((b) => [{ text: b.text, url: b.url }]);
}

export function telegramPostLink(handle: string | null, messageId: number | string) {
  const username = handle?.trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "");
  return username ? `https://t.me/${username}/${messageId}` : undefined;
}

export type PublishResult = { ok: true; messageId: number; url?: string; note?: string } | { ok: false; error: string };

export async function publishItem(projectId: string, itemId: string): Promise<PublishResult> {
  const admin = createAdminClient();
  const { data: item, error } = await admin
    .from("content_items")
    .select("id, project_id, body, status, platform_fields, channel:channels(project_id, platform, external_id, handle)")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) return { ok: false, error: "Post not found." };
  if (item.status !== "scheduled") return { ok: false, error: "This post isn't queued to go out." };

  async function fail(reason: string): Promise<PublishResult> {
    // Back to approved with the reason, so the editor shows it didn't go out and can retry.
    await admin
      .from("content_items")
      .update({ status: "approved", scheduled_at: null, publish_error: reason.slice(0, 500) })
      .eq("id", itemId)
      .eq("status", "scheduled");
    return { ok: false, error: reason };
  }

  const channel = item.channel;
  // The DB already forbids cross-project channels; checked again here before sending anything.
  if (!channel || channel.project_id !== item.project_id || channel.platform !== "telegram" || !channel.external_id) {
    return fail("The channel isn't connected to Telegram.");
  }
  const body = item.body ?? "";
  const problem = postProblem(body, "telegram", item.platform_fields);
  if (problem) return fail(problem);
  const fields = telegramFieldsSchema.parse(item.platform_fields ?? {});
  const { text, entities } = toTelegram(body);

  let messageId: number;
  try {
    const message = await sendMessage(channel.external_id, text, {
      entities,
      inline_keyboard: fields.buttons.length ? telegramKeyboard(fields.buttons) : undefined,
      disable_notification: fields.silent,
      link_preview: fields.link_preview,
    });
    messageId = message.message_id;
  } catch (err) {
    if (!(err instanceof TelegramError)) console.error("publish failed:", err);
    return fail(err instanceof TelegramError ? `Telegram said: ${err.message}` : "Sending failed. Try again.");
  }

  // A failed pin never undoes the send: the post stays published and the note says what happened.
  let note: string | undefined;
  if (fields.pin) {
    try {
      await pinChatMessage(channel.external_id, messageId);
    } catch (err) {
      const why = err instanceof TelegramError ? err.message : "unknown error";
      note = `Published, but couldn't pin: ${why}. Give the bot "Edit messages" rights in the channel, then pin it in Telegram.`;
    }
  }

  const { error: doneError } = await admin
    .from("content_items")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
      external_post_id: String(messageId),
      published_body: body,
      published_buttons: fields.buttons,
      check_text: true,
      publish_error: note?.slice(0, 500) ?? null,
    })
    .eq("id", itemId);
  if (doneError) {
    console.error("publish: sent but not saved", itemId, doneError);
    return { ok: false, error: `It went out to Telegram, but saving failed: ${doneError.message}` };
  }
  return { ok: true, messageId, url: telegramPostLink(channel.handle, messageId), note };
}
