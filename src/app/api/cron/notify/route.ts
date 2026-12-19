import { NextResponse, type NextRequest } from "next/server";
import { brandDate, brandTime, dayLabel } from "@/lib/data/brand-pulse";
import { brandToday } from "@/lib/dates";
import { countReadyForReview } from "@/lib/autopilot/ready";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import {
  BotApiError,
  approveData,
  brandHomeUrl,
  escapeHtml,
  excerpt,
  isQuietHours,
  itemUrl,
  safeEqual,
  sendBotMessage,
  type InlineKeyboard,
} from "@/lib/telegram-bot";

// Called every minute by pg_cron (supabase/migrations/*_telegram_bot.sql).
// Sends the notification outbox to linked Telegram users. Quiet hours 22:00–08:00 brand time hold
// everything until morning. Outside them, it also queues one review digest per user, brand and day.

type Admin = ReturnType<typeof createAdminClient>;
type Notification = Database["public"]["Tables"]["notifications"]["Row"];
type Message = { html: string; keyboard: InlineKeyboard };

const BATCH = 25; // Telegram allows ~30 messages/s per bot.
const MAX_ATTEMPTS = 3;
const CLAIM_TIMEOUT_MS = 2 * 60_000;

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  if (isQuietHours()) return NextResponse.json({ held: true });

  const admin = createAdminClient();
  const digests = await admin.rpc("enqueue_review_digests", { p_day: brandToday() });
  if (digests.error) return NextResponse.json({ error: digests.error.message }, { status: 500 });

  const staleClaim = new Date(Date.now() - CLAIM_TIMEOUT_MS).toISOString();
  const { data: pending, error } = await admin
    .from("notifications")
    .select("*")
    .is("sent_at", null)
    .is("error", null)
    .or(`claimed_at.is.null,claimed_at.lt.${staleClaim}`)
    .order("created_at", { ascending: true })
    .limit(BATCH);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results: { id: number; outcome: string }[] = [];
  for (const n of pending) {
    if (!(await claim(admin, n))) continue;
    results.push({ id: n.id, outcome: await deliver(admin, n) });
  }
  return NextResponse.json({ digestsQueued: digests.data, checked: pending.length, results });
}

/** Compare-and-set on claimed_at, so two overlapping runs never send the same row. */
async function claim(admin: Admin, n: Notification) {
  let query = admin
    .from("notifications")
    .update({ claimed_at: new Date().toISOString(), attempts: n.attempts + 1 })
    .eq("id", n.id)
    .is("sent_at", null)
    .is("error", null);
  query = n.claimed_at ? query.eq("claimed_at", n.claimed_at) : query.is("claimed_at", null);
  const { data } = await query.select("id");
  return Boolean(data?.length);
}

async function finish(admin: Admin, id: number, outcome: { sent: true } | { error: string }) {
  const patch = "sent" in outcome ? { sent_at: new Date().toISOString() } : { error: outcome.error.slice(0, 500) };
  await admin.from("notifications").update(patch).eq("id", id);
}

async function deliver(admin: Admin, n: Notification): Promise<string> {
  // Re-check at send time: still linked, still a member (people get removed), post still in that state.
  const [{ data: link }, { data: member }] = await Promise.all([
    admin.from("telegram_links").select("tg_user_id, enabled").eq("user_id", n.user_id).maybeSingle(),
    admin.from("project_members").select("role").eq("project_id", n.project_id).eq("user_id", n.user_id).maybeSingle(),
  ]);
  if (!link || !link.enabled) return skip(admin, n.id, "not linked");
  if (!member) return skip(admin, n.id, "no longer a member");

  const message =
    n.kind === "review_digest" ? await digestMessage(admin, n) : n.kind === "autopilot_ready" ? await autopilotMessage(admin, n) : await itemMessage(admin, n);
  if (!message) return skip(admin, n.id, "stale");

  try {
    await sendBotMessage(link.tg_user_id, message.html, message.keyboard);
    await finish(admin, n.id, { sent: true });
    return "sent";
  } catch (err) {
    if (err instanceof BotApiError && err.code === 403) {
      // The user blocked the bot: stop sending to them.
      await admin.from("telegram_links").update({ enabled: false }).eq("user_id", n.user_id);
      return skip(admin, n.id, "bot blocked");
    }
    const reason = err instanceof BotApiError ? `Telegram said: ${err.message}` : "Sending failed.";
    if (!(err instanceof BotApiError)) console.error("cron notify failed:", err);
    // Retried after the claim times out, up to MAX_ATTEMPTS.
    if (n.attempts + 1 >= MAX_ATTEMPTS) await finish(admin, n.id, { error: reason });
    return "retry";
  }
}

async function skip(admin: Admin, id: number, reason: string) {
  await finish(admin, id, { error: `skipped: ${reason}` });
  return `skipped: ${reason}`;
}

// ---------------------------------------------------------------------------
// Message builders
// ---------------------------------------------------------------------------

type ItemKind = Exclude<Notification["kind"], "review_digest" | "autopilot_ready">;

const STILL_VALID: Record<ItemKind, (s: string, err: string | null) => boolean> = {
  review_requested: (s) => s === "in_review",
  approved: (s) => s === "approved" || s === "scheduled" || s === "published",
  published: (s) => s === "published",
  publish_failed: (_, err) => err !== null,
};

function payloadField(n: Notification, key: string) {
  const p = n.payload;
  if (p && typeof p === "object" && !Array.isArray(p) && typeof p[key] === "string") return p[key] as string;
  return null;
}

async function actorName(admin: Admin, n: Notification) {
  const actorId = payloadField(n, "actor_id");
  if (!actorId) return null;
  const { data } = await admin.from("profiles").select("full_name").eq("id", actorId).maybeSingle();
  return data?.full_name?.trim() || null;
}

function whenLine(item: { planned_for: string | null; scheduled_at: string | null }) {
  if (item.scheduled_at) {
    return `\nScheduled: ${dayLabel(brandDate(item.scheduled_at), { day: "numeric", month: "short" })}, ${brandTime(item.scheduled_at)}`;
  }
  if (item.planned_for) return `\nPlanned for ${dayLabel(item.planned_for, { day: "numeric", month: "short" })}`;
  return "";
}

async function itemMessage(admin: Admin, n: Notification): Promise<Message | null> {
  if (!n.item_id || n.kind === "review_digest" || n.kind === "autopilot_ready") return null;
  const { data: item } = await admin
    .from("content_items")
    .select("id, project_id, title, body, raw_input, status, planned_for, scheduled_at, publish_error, project:projects(name)")
    .eq("id", n.item_id)
    .eq("project_id", n.project_id)
    .maybeSingle();
  if (!item || !item.project || !STILL_VALID[n.kind](item.status, item.publish_error)) return null;

  const brand = escapeHtml(item.project.name);
  const title = `<b>${escapeHtml(item.title)}</b>`;
  const open = { text: "Open in Postbrain", url: itemUrl(item.project_id, item.id) };
  const by = await actorName(admin, n);

  switch (n.kind) {
    case "review_requested": {
      const preview = excerpt(item.body || item.raw_input);
      const html = `<b>${brand}</b> · needs your review${by ? ` (from ${escapeHtml(by)})` : ""}\n\n${title}${preview ? `\n${escapeHtml(preview)}` : ""}${whenLine(item)}`;
      return { html, keyboard: [[{ text: "Approve", callback_data: approveData(item.id) }, open]] };
    }
    case "approved":
      return { html: `<b>${brand}</b> · approved${by ? ` by ${escapeHtml(by)}` : ""} ✓\n\n${title}${whenLine(item)}`, keyboard: [[open]] };
    case "published":
      return { html: `<b>${brand}</b> · published\n\n${title}`, keyboard: [[open]] };
    case "publish_failed": {
      const reason = payloadField(n, "error") ?? item.publish_error ?? "";
      return { html: `<b>${brand}</b> · a post didn't go out\n\n${title}\n${escapeHtml(excerpt(reason, 300))}`, keyboard: [[open]] };
    }
  }
}

async function digestMessage(admin: Admin, n: Notification): Promise<Message | null> {
  const [{ data: project }, { data: items, count }] = await Promise.all([
    admin.from("projects").select("name").eq("id", n.project_id).maybeSingle(),
    admin
      .from("content_items")
      .select("title", { count: "exact" })
      .eq("project_id", n.project_id)
      .eq("status", "in_review")
      .order("updated_at", { ascending: true })
      .limit(5),
  ]);
  if (!project || !items?.length || !count) return null;
  const list = items.map((i) => `• ${escapeHtml(excerpt(i.title, 80))}`).join("\n");
  const more = count > items.length ? `\n…and ${count - items.length} more` : "";
  const html = `<b>${escapeHtml(project.name)}</b> · ${count} post${count === 1 ? "" : "s"} waiting for review\n\n${list}${more}`;
  return { html, keyboard: [[{ text: "Open review queue", url: brandHomeUrl(n.project_id) }]] };
}

/**
 * Autopilot's weekly message. The count is re-read at send time (drafts waiting in the next 7 days),
 * so a message held by quiet hours never claims more than is still waiting.
 */
async function autopilotMessage(admin: Admin, n: Notification): Promise<Message | null> {
  const [{ data: project }, ready] = await Promise.all([
    admin.from("projects").select("name").eq("id", n.project_id).maybeSingle(),
    countReadyForReview(admin, n.project_id),
  ]);
  if (!project || ready === 0) return null;
  const html = `<b>${escapeHtml(project.name)}</b> · Autopilot: ${ready} post${ready === 1 ? "" : "s"} ready for your OK this week\n\nDrafts are written. Pick one, tweak it, approve.`;
  return { html, keyboard: [[{ text: "Open in Postbrain", url: brandHomeUrl(n.project_id) }]] };
}
