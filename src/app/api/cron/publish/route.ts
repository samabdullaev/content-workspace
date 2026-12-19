import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { publishItem } from "@/lib/publish";
import { createAdminClient } from "@/lib/supabase/admin";

// Called every minute by pg_cron (supabase/migrations/*_publish_cron.sql).
// Publishes scheduled Telegram posts whose time has come. Each post is claimed atomically first,
// then sent by the shared publishItem() (src/lib/publish.ts), the same code as "Publish now".
// Posts for other platforms (LinkedIn, YouTube, …) are posted by hand and marked as posted in the
// editor, so the cron skips them instead of failing them.

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const DUE_FIELDS = "id, project_id, scheduled_at";

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const admin = createAdminClient();
  const now = new Date().toISOString();
  // Due Telegram posts, plus due posts with no channel (those fail with a clear reason).
  // Filtering in the query keeps hand-posted platforms from filling the batch every minute.
  const [telegram, unassigned] = await Promise.all([
    admin
      .from("content_items")
      .select(`${DUE_FIELDS}, channel:channels!inner(platform)`)
      .eq("status", "scheduled")
      .eq("channel.platform", "telegram")
      .not("scheduled_at", "is", null)
      .lte("scheduled_at", now)
      .order("scheduled_at")
      .limit(20),
    admin
      .from("content_items")
      .select(DUE_FIELDS)
      .eq("status", "scheduled")
      .is("channel_id", null)
      .not("scheduled_at", "is", null)
      .lte("scheduled_at", now)
      .limit(5),
  ]);
  const error = telegram.error ?? unassigned.error;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const due = [...(telegram.data ?? []), ...(unassigned.data ?? [])];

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

    const result = await publishItem(item.project_id, item.id);
    results.push(result.ok ? { id: item.id, ok: true } : { id: item.id, ok: false, error: result.error });
  }
  return NextResponse.json({ checked: due.length, results });
}
