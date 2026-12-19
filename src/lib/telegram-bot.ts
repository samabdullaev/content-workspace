import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";

// Bot hub helpers: account linking, capture, notifications (docs/research/product/features-collaboration.md §2.2).
// src/lib/telegram.ts keeps its Bot API caller private, so the bot hub has its own small caller that
// also exposes Telegram's error_code (403 = the user blocked the bot, 429 = slow down).

export const APP_URL = "https://postbrain-app.vercel.app";
export const LINK_CODE_TTL_MINUTES = 10;

export class BotApiError extends Error {
  constructor(
    readonly code: number,
    description: string,
  ) {
    super(description);
  }
}

type TgResponse<T> = { ok: true; result: T } | { ok: false; error_code: number; description: string };

export async function botApi<T>(method: string, params: Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing environment variable TELEGRAM_BOT_TOKEN");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
    cache: "no-store",
  });
  const data = (await res.json()) as TgResponse<T>;
  if (!data.ok) throw new BotApiError(data.error_code, data.description);
  return data.result;
}

export type InlineButton = { text: string; callback_data: string } | { text: string; url: string };
export type InlineKeyboard = InlineButton[][];

export function sendBotMessage(chatId: number, html: string, keyboard?: InlineKeyboard, replyTo?: number) {
  return botApi<{ message_id: number }>("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}),
  });
}

export function editBotMessage(chatId: number, messageId: number, html: string, keyboard?: InlineKeyboard) {
  return botApi<unknown>("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: keyboard ?? [] },
  });
}

export function answerCallback(callbackId: string, text?: string) {
  return botApi<boolean>("answerCallbackQuery", { callback_query_id: callbackId, ...(text ? { text } : {}) });
}

// ---------------------------------------------------------------------------
// Secrets and one-time codes
// ---------------------------------------------------------------------------

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** 24 random bytes → 32 base64url chars: fits Telegram's 64-char /start limit. Only its hash is stored. */
export function newLinkCode() {
  return randomBytes(24).toString("base64url");
}

export const linkCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{32}$/);

export function safeEqual(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Callback data: short, no personal data, always re-validated server-side.
// ---------------------------------------------------------------------------

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const callbackPattern = new RegExp(`^(approve|cap):(${UUID})$`);

export type BotCallback = { action: "approve"; itemId: string } | { action: "cap"; projectId: string };

export function parseCallback(data: string | undefined): BotCallback | null {
  if (!data || data.length > 64) return null;
  const match = callbackPattern.exec(data);
  if (!match) return null;
  return match[1] === "approve" ? { action: "approve", itemId: match[2] } : { action: "cap", projectId: match[2] };
}

export const approveData = (itemId: string) => `approve:${itemId}`;
export const captureData = (projectId: string) => `cap:${projectId}`;

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function excerpt(text: string | null | undefined, max = 200) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function ideaTitle(text: string) {
  const firstLine = text.split("\n").find((l) => l.trim())?.trim() ?? text.trim();
  return firstLine.length > 200 ? `${firstLine.slice(0, 199)}…` : firstLine;
}

export const itemUrl = (projectId: string, itemId: string) => `${APP_URL}/projects/${projectId}/items/${itemId}`;
export const brandHomeUrl = (projectId: string) => `${APP_URL}/projects/${projectId}/home`;

// ---------------------------------------------------------------------------
// Quiet hours: 22:00–08:00 brand time (Tashkent, src/lib/dates.ts).
// ---------------------------------------------------------------------------

export function brandHour(now = Date.now()) {
  return new Date(now + BRAND_UTC_OFFSET_HOURS * 3_600_000).getUTCHours();
}

export function isQuietHours(now = Date.now()) {
  const hour = brandHour(now);
  return hour >= 22 || hour < 8;
}

// ---------------------------------------------------------------------------
// Rate limit per chat. In memory, so per server instance: a cheap guard against floods,
// backed by a per-user capture cap in the database (see the webhook).
// ---------------------------------------------------------------------------

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<number, { start: number; count: number }>();

export function allowChat(chatId: number, now = Date.now()) {
  const entry = hits.get(chatId);
  if (!entry || now - entry.start > WINDOW_MS) {
    if (hits.size > 5_000) hits.clear();
    hits.set(chatId, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_PER_WINDOW;
}

// ---------------------------------------------------------------------------
// Incoming updates (only the fields we use; everything else is dropped).
// ---------------------------------------------------------------------------

const tgUser = z.object({ id: z.number().int().positive(), is_bot: z.boolean(), first_name: z.string().max(256).optional() });
const tgChat = z.object({ id: z.number().int(), type: z.string().max(32) });

const repliedMessage = z.object({
  message_id: z.number().int(),
  from: tgUser.optional(),
  chat: tgChat,
  text: z.string().max(8192).optional(),
  caption: z.string().max(8192).optional(),
});

const tgMessage = z.object({
  message_id: z.number().int(),
  from: tgUser.optional(),
  chat: tgChat,
  date: z.number().int(),
  text: z.string().max(8192).optional(),
  caption: z.string().max(8192).optional(),
  forward_origin: z.object({ type: z.string().max(32) }).optional(),
  reply_to_message: repliedMessage.optional(),
});

export const updateSchema = z.object({
  update_id: z.number().int(),
  message: tgMessage.optional(),
  callback_query: z
    .object({
      id: z.string().min(1).max(128),
      from: tgUser,
      // Absent or "inaccessible" (date 0) when the message is older than 48 hours.
      message: z
        .object({
          message_id: z.number().int(),
          chat: tgChat,
          date: z.number().int(),
          text: z.string().max(8192).optional(),
          reply_to_message: repliedMessage.optional(),
        })
        .optional(),
      data: z.string().max(64).optional(),
    })
    .optional(),
});

export type TgUpdate = z.infer<typeof updateSchema>;
export type TgMessage = z.infer<typeof tgMessage>;
export type TgCallback = NonNullable<TgUpdate["callback_query"]>;
