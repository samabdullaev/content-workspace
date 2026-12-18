import "server-only";
import { createHmac } from "node:crypto";

type TgResponse<T> = { ok: true; result: T } | { ok: false; error_code: number; description: string };

export class TelegramError extends Error {}

function token() {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  if (!value) throw new Error("Missing environment variable TELEGRAM_BOT_TOKEN");
  return value;
}

async function call<T>(method: string, params: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
    cache: "no-store",
  });
  const data = (await res.json()) as TgResponse<T>;
  if (!data.ok) throw new TelegramError(data.description);
  return data.result;
}

export type TgChat = { id: number; type: string; title?: string; username?: string; description?: string };

export const getMe = () => call<{ id: number; username: string }>("getMe", {});

// The bot's identity never changes while the server runs; cache it so live checks cost one call less.
let botIdentity: Promise<{ id: number; username: string }> | undefined;
export function getBot() {
  botIdentity ??= getMe().catch((err: unknown) => {
    botIdentity = undefined;
    throw err;
  });
  return botIdentity;
}

/** Deep link that opens Telegram's channel picker with "add this bot as admin, can post" pre-filled. */
export function botAdminLink(botUsername: string) {
  return `https://t.me/${botUsername}?startchannel&admin=post_messages`;
}
export const getChat = (chatId: string | number) => call<TgChat>("getChat", { chat_id: chatId });
export const getChatMemberCount = (chatId: string | number) => call<number>("getChatMemberCount", { chat_id: chatId });
export const getChatMember = (chatId: string | number, userId: number) =>
  call<{ status: string; can_post_messages?: boolean }>("getChatMember", { chat_id: chatId, user_id: userId });
export const sendMessage = (chatId: string, text: string) =>
  call<{ message_id: number }>("sendMessage", { chat_id: chatId, text, link_preview_options: { is_disabled: false } });

// Proof of channel ownership: the owner puts this code in the channel description.
// Derived from the channel id with a server secret, so it needs no storage and can't be guessed.
export function verificationCode(channelId: string) {
  return `postbrain-${createHmac("sha256", token()).update(channelId).digest("hex").slice(0, 8)}`;
}

export function normaliseChannelUsername(input: string) {
  const trimmed = input.trim().replace(/^https?:\/\/t\.me\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(trimmed) ? `@${trimmed}` : null;
}
