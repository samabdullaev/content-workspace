import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TelegramError, sendMessage } from "@/lib/telegram";

// Called every minute by pg_cron (supabase/migrations/*_publish_cron.sql).
// Publishes scheduled posts whose time has come. Each post is claimed atomically first.

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const admin = createAdminClient();
  const { data: due, error } = await admin
    .from("content_items")
    .select("id, project_id, body, scheduled_at, channel:channels(project_id, platform, external_id)")
    .eq("status", "scheduled")
    .not("scheduled_at", "is", null)
    .lte("scheduled_at", new Date().toISOString())
    .limit(20);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results: { id: string; ok: boolean; error?: string }[] = [];
  for (const item of due) {
    // Claim: clear scheduled_at only if still due, so a parallel run can't send it twice.
    const { data: claimed } = await admin
      .from("content_items")
      .update({ scheduled_at: null })
      .eq("id", item.id)
      .eq("status", "scheduled")
      .eq("scheduled_at", item.scheduled_at!)
      .select("id");
    if (!claimed?.length) continue;

    const channel = item.channel;
    const body = item.body?.trim();
    // The DB already forbids cross-project channels; checked again here before sending anything.
    if (!channel || channel.project_id !== item.project_id || channel.platform !== "telegram" || !channel.external_id || !body) {
      const reason = !body ? "The post was empty at send time." : "The channel isn't connected to Telegram.";
      await admin.from("content_items").update({ status: "approved", publish_error: reason }).eq("id", item.id);
      results.push({ id: item.id, ok: false, error: reason });
      continue;
    }
    try {
      const message = await sendMessage(channel.external_id, body);
      await admin
        .from("content_items")
        .update({ status: "published", published_at: new Date().toISOString(), external_post_id: String(message.message_id), publish_error: null })
        .eq("id", item.id);
      results.push({ id: item.id, ok: true });
    } catch (err) {
      // Put it back as approved, with the reason, so the editor shows it didn't go out and can retry.
      const reason = err instanceof TelegramError ? `Telegram said: ${err.message}` : "Sending failed.";
      await admin.from("content_items").update({ status: "approved", publish_error: reason.slice(0, 500) }).eq("id", item.id);
      results.push({ id: item.id, ok: false, error: reason });
      if (!(err instanceof TelegramError)) console.error("cron publish failed:", err);
    }
  }
  return NextResponse.json({ checked: due.length, results });
}
