import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { dueBrands, runBrand, type RunResult } from "@/lib/autopilot/run";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeEqual } from "@/lib/telegram-bot";

// Called hourly by pg_cron (supabase/migrations/*_autopilot.sql), and by Settings → "Run now" through
// request_autopilot_run() with {"projectId"}. Runs Autopilot for brands whose next run is due: one brand at a
// time, a second only if the first finished quickly. Each brand is claimed first, so overlapping calls are safe.

export const maxDuration = 300;

/** Leave room after the last step for the summary write. */
const RUN_BUDGET_MS = 280_000;
/** Start another brand only if this much time is left (a full run with research takes ~3–4 minutes). */
const NEXT_BRAND_MIN_MS = 220_000;
const MAX_BRANDS = 3;

const bodySchema = z.object({ projectId: z.string().uuid().optional() });

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const started = Date.now();
  const deadlineAt = started + RUN_BUDGET_MS;

  const raw = await request.json().catch(() => ({}));
  const body = bodySchema.safeParse(raw ?? {});
  if (!body.success) return NextResponse.json({ error: "invalid body" }, { status: 400 });

  const candidates = await dueBrands(createAdminClient(), MAX_BRANDS, body.data.projectId);
  const results: RunResult[] = [];
  for (const projectId of candidates) {
    if (results.length > 0 && deadlineAt - Date.now() < NEXT_BRAND_MIN_MS) break;
    results.push(await runBrand(projectId, deadlineAt));
  }
  return NextResponse.json({ due: candidates.length, results, ms: Date.now() - started });
}
