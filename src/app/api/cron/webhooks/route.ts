import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeEqual } from "@/lib/telegram-bot";
import { deliver } from "@/lib/webhooks/deliver";

// Called every minute by pg_cron (supabase/migrations/*_agents_api.sql) when webhook deliveries are due.
// Claims a batch (each row leased for 2 minutes, so overlapping calls never double-send), sends them in
// parallel with the SSRF-guarded sender, and records delivered / retry-later / failed.

export const maxDuration = 60;

const BATCH = 25;

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const admin = createAdminClient();
  const { data: rows, error } = await admin.rpc("claim_webhook_deliveries", { p_limit: BATCH });
  if (error) {
    console.error("claim_webhook_deliveries failed", error.message);
    return NextResponse.json({ error: "claim failed" }, { status: 500 });
  }
  const results = await Promise.all(rows.map((row) => deliver(admin, row)));
  return NextResponse.json({ claimed: rows.length, delivered: results.filter((r) => r.ok).length });
}
