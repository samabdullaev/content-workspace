import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  APP_URL,
  BotApiError,
  allowChat,
  answerCallback,
  captureData,
  editBotMessage,
  escapeHtml,
  ideaTitle,
  itemUrl,
  linkCodeSchema,
  parseCallback,
  safeEqual,
  sendBotMessage,
  sha256,
  updateSchema,
  type TgCallback,
  type TgMessage,
} from "@/lib/telegram-bot";

// Telegram webhook for @postbrain_bot (set with scripts/set-telegram-webhook.mjs).
// Verified by the secret_token header; every update is zod-validated; callback data is never trusted:
// the sender's link, membership, role and the post's state are re-read from the database each time.

const MAX_BODY_BYTES = 256 * 1024;
const CAPTURES_PER_HOUR = 30;
const ok = () => NextResponse.json({ ok: true });

type Admin = ReturnType<typeof createAdminClient>;

export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const header = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !safeEqual(header, secret)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "too large" }, { status: 413 });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "too large" }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return ok();
  }
  const parsed = updateSchema.safeParse(json);
  // Always 200 for updates we don't handle, so Telegram doesn't retry them.
  if (!parsed.success) return ok();

  try {
    const admin = createAdminClient();
    if (parsed.data.callback_query) await handleCallback(admin, parsed.data.callback_query);
    else if (parsed.data.message) await handleMessage(admin, parsed.data.message);
  } catch (err) {
    console.error("telegram webhook failed:", err instanceof BotApiError ? `${err.code} ${err.message}` : err);
  }
  return ok();
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

const START = /^\/start(?:@\w+)?(?:\s+(\S+))?\s*$/;
const HELP =
  "Send me any text or forward a post, and I'll save it as an idea in Postbrain.\n" +
  "You'll also get review requests, approvals and failed posts here.\n\n" +
  "/stop turns notifications off, /start turns them back on.";

async function linkFor(admin: Admin, tgUserId: number) {
  const { data, error } = await admin
    .from("telegram_links")
    .select("user_id, enabled")
    .eq("tg_user_id", tgUserId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

async function profileName(admin: Admin, userId: string) {
  const { data } = await admin.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  return data?.full_name?.trim() || "a Postbrain user";
}

function replyToStranger(chatId: number) {
  return sendBotMessage(
    chatId,
    "Hi! This is the Postbrain bot. To use it, sign up at Postbrain, then open <b>Account → Connect Telegram</b>.",
    [[{ text: "Open Postbrain", url: APP_URL }]],
  );
}

async function handleMessage(admin: Admin, msg: TgMessage) {
  const from = msg.from;
  // Only private chats with people. The bot is also an admin in brand channels; ignore everything else.
  if (msg.chat.type !== "private" || !from || from.is_bot || msg.chat.id !== from.id) return;
  if (!allowChat(msg.chat.id)) return;
  const chatId = msg.chat.id;
  const text = (msg.text ?? msg.caption ?? "").trim();

  const start = START.exec(text);
  if (start?.[1]) return redeemCode(admin, chatId, from.id, start[1]);

  const link = await linkFor(admin, from.id);
  if (!link) return void (await replyToStranger(chatId));

  if (start) {
    if (!link.enabled) await admin.from("telegram_links").update({ enabled: true }).eq("user_id", link.user_id);
    return void (await sendBotMessage(chatId, `You're connected. ${escapeHtml(HELP)}`));
  }
  if (/^\/stop(?:@\w+)?\s*$/.test(text)) {
    await admin.from("telegram_links").update({ enabled: false }).eq("user_id", link.user_id);
    return void (await sendBotMessage(chatId, "Notifications are off. Send /start to turn them back on. You can still send ideas."));
  }
  if (text.startsWith("/")) return void (await sendBotMessage(chatId, escapeHtml(HELP)));
  if (!text) return void (await sendBotMessage(chatId, "I can only save text for now. Send text or forward a post with text."));

  await captureFromMessage(admin, chatId, link.user_id, text, msg.message_id);
}

async function redeemCode(admin: Admin, chatId: number, tgUserId: number, code: string) {
  if (!linkCodeSchema.safeParse(code).success) {
    return void (await sendBotMessage(chatId, "That link isn't valid. Open your Postbrain account page and press <b>Connect Telegram</b> again."));
  }
  const { data: userId, error } = await admin.rpc("telegram_redeem_link_code", { p_code_hash: sha256(code), p_tg_user_id: tgUserId });
  if (error) throw new Error(error.message);
  if (!userId) {
    return void (await sendBotMessage(chatId, "That link has expired or was already used. Open your Postbrain account page and press <b>Connect Telegram</b> again."));
  }
  const name = await profileName(admin, userId);
  await sendBotMessage(chatId, `Connected to Postbrain as <b>${escapeHtml(name)}</b>.\n\n${escapeHtml(HELP)}`);
}

// ---------------------------------------------------------------------------
// Capture: text → idea in a brand the user can edit
// ---------------------------------------------------------------------------

async function editableBrands(admin: Admin, userId: string) {
  const { data, error } = await admin
    .from("project_members")
    .select("project_id, role, project:projects(name, created_at)")
    .eq("user_id", userId)
    .in("role", ["owner", "editor"]);
  if (error) throw new Error(error.message);
  return data
    .filter((m) => m.project)
    .sort((a, b) => a.project!.created_at.localeCompare(b.project!.created_at))
    .map((m) => ({ id: m.project_id, name: m.project!.name }));
}

async function underCaptureCap(admin: Admin, userId: string) {
  const { count, error } = await admin
    .from("content_items")
    .select("id", { count: "exact", head: true })
    .eq("created_by", userId)
    .eq("source", "capture_bot")
    .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
  if (error) throw new Error(error.message);
  return (count ?? 0) < CAPTURES_PER_HOUR;
}

async function saveIdea(admin: Admin, userId: string, projectId: string, text: string) {
  // A double tap on a brand button must not create two ideas.
  const { data: existing } = await admin
    .from("content_items")
    .select("id")
    .eq("project_id", projectId)
    .eq("created_by", userId)
    .eq("source", "capture_bot")
    .eq("raw_input", text)
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString())
    .limit(1);
  if (existing?.length) return existing[0].id;

  const { data, error } = await admin
    .from("content_items")
    .insert({ project_id: projectId, title: ideaTitle(text), raw_input: text, status: "idea", source: "capture_bot", created_by: userId })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

const savedText = (brand: string) => `Saved to <b>${escapeHtml(brand)}</b> as an idea.`;

async function captureFromMessage(admin: Admin, chatId: number, userId: string, text: string, messageId: number) {
  const brands = await editableBrands(admin, userId);
  if (brands.length === 0) {
    return void (await sendBotMessage(chatId, "You don't have a brand where you can add ideas yet. Create one in Postbrain first.", [[{ text: "Open Postbrain", url: APP_URL }]]));
  }
  if (!(await underCaptureCap(admin, userId))) {
    return void (await sendBotMessage(chatId, "That's a lot of ideas in one hour. Try again a bit later."));
  }
  if (brands.length === 1) {
    const itemId = await saveIdea(admin, userId, brands[0].id, text);
    return void (await sendBotMessage(chatId, savedText(brands[0].name), [[{ text: "Open in Postbrain", url: itemUrl(brands[0].id, itemId) }]], messageId));
  }
  // Several brands: ask which one. The text stays in the user's message; the button carries only the brand id.
  const keyboard = brands.slice(0, 10).map((b) => [{ text: b.name.slice(0, 60), callback_data: captureData(b.id) }]);
  await sendBotMessage(chatId, "Which brand is this idea for?", keyboard, messageId);
}

// ---------------------------------------------------------------------------
// Callbacks
// ---------------------------------------------------------------------------

async function handleCallback(admin: Admin, cb: TgCallback) {
  if (!allowChat(cb.from.id)) return void (await answerCallback(cb.id, "Too many taps. Try again in a minute."));
  const action = parseCallback(cb.data);
  if (!action) return void (await answerCallback(cb.id, "This button no longer works."));

  const link = await linkFor(admin, cb.from.id);
  if (!link) return void (await answerCallback(cb.id, "Connect your Postbrain account first."));

  const message = cb.message;
  if (!message || message.date === 0 || message.chat.type !== "private" || message.chat.id !== cb.from.id) {
    return void (await answerCallback(cb.id, "This message is too old. Open Postbrain instead."));
  }

  if (action.action === "approve") return approveFromChat(admin, cb, link.user_id, action.itemId, message);
  return captureFromCallback(admin, cb, link.user_id, action.projectId, message);
}

type CbMessage = NonNullable<TgCallback["message"]>;

async function approveFromChat(admin: Admin, cb: TgCallback, userId: string, itemId: string, message: CbMessage) {
  // Membership and "still in review" are checked inside the same transaction as the update.
  const { data: outcome, error } = await admin.rpc("telegram_approve_item", { p_item_id: itemId, p_user_id: userId });
  if (error) throw new Error(error.message);

  const original = escapeHtml(message.text ?? "");
  if (outcome === "not_member" || outcome === "not_found") {
    await editBotMessage(message.chat.id, message.message_id, original);
    return void (await answerCallback(cb.id, "You can't approve this post any more."));
  }
  const { data: item } = await admin.from("content_items").select("project_id").eq("id", itemId).single();
  const open = item ? [[{ text: "Open in Postbrain", url: itemUrl(item.project_id, itemId) }]] : [];
  if (outcome === "approved") {
    const name = await profileName(admin, userId);
    await editBotMessage(message.chat.id, message.message_id, `${original}\n\n<b>Approved by ${escapeHtml(name)} ✓</b>`, open);
    return void (await answerCallback(cb.id, "Approved"));
  }
  await editBotMessage(message.chat.id, message.message_id, `${original}\n\n<i>No longer waiting for review.</i>`, open);
  await answerCallback(cb.id, "This post is no longer waiting for review.");
}

async function captureFromCallback(admin: Admin, cb: TgCallback, userId: string, projectId: string, message: CbMessage) {
  // The idea text is the user's own message the bot replied to; it must be theirs, in their chat.
  const source = message.reply_to_message;
  const text = (source?.text ?? source?.caption ?? "").trim();
  if (!source || source.from?.id !== cb.from.id || source.chat.id !== cb.from.id || !text) {
    return void (await answerCallback(cb.id, "I can't find that message. Send it again."));
  }

  const { data: member, error } = await admin
    .from("project_members")
    .select("role, project:projects(name)")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!member || member.role === "reviewer" || !member.project) {
    return void (await answerCallback(cb.id, "You can't add ideas to that brand."));
  }
  if (!(await underCaptureCap(admin, userId))) {
    return void (await answerCallback(cb.id, "That's a lot of ideas in one hour. Try again later."));
  }

  const itemId = await saveIdea(admin, userId, projectId, text);
  await editBotMessage(message.chat.id, message.message_id, savedText(member.project.name), [
    [{ text: "Open in Postbrain", url: itemUrl(projectId, itemId) }],
  ]);
  await answerCallback(cb.id, "Saved");
}
