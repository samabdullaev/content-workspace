import "server-only";
import type { Db } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/database.types";
import { itemUrl } from "@/lib/telegram-bot";
import { sendWebhook, type SendResult } from "@/lib/webhooks/ssrf";

// Sends one outbox row (webhook_deliveries) and records the outcome. Used by /api/cron/webhooks and by
// "Send test event" (account/agents/actions.ts). Rows come from claim_webhook_deliveries(), which already
// counted the attempt and leased the row.

export type ClaimedDelivery = Database["public"]["Functions"]["claim_webhook_deliveries"]["Returns"][number];

/** Minutes to wait after attempt N fails (1-based). After the last one the delivery is marked failed. */
export const RETRY_DELAYS_MINUTES = [1, 5, 30, 120] as const;
export const MAX_ATTEMPTS = RETRY_DELAYS_MINUTES.length + 1;

function isRecord(value: Json | undefined): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The JSON body receivers get (docs/api.md). `id` stays the same across retries. */
export function webhookBody(row: Pick<ClaimedDelivery, "event_id" | "event" | "created_at" | "project_id" | "brand_name" | "data">) {
  const data = isRecord(row.data) ? { ...row.data } : {};
  // Add the link to the post in Postbrain (the app URL lives in one place, not in SQL).
  const post = data.post;
  if (isRecord(post) && typeof post.id === "string") {
    data.post = { ...post, app_url: itemUrl(row.project_id, post.id) };
  }
  return JSON.stringify({
    id: row.event_id,
    type: row.event,
    created_at: row.created_at,
    brand: { id: row.project_id, name: row.brand_name },
    data,
  });
}

export async function deliver(admin: Db, row: ClaimedDelivery): Promise<SendResult> {
  let result: SendResult;
  try {
    result = await sendWebhook({ url: row.url, secret: row.secret, event: row.event, body: webhookBody(row) });
  } catch (err) {
    console.error("webhook send failed unexpectedly", row.id, err);
    result = { ok: false, status: null, error: "Unexpected error while sending." };
  }

  const update: Database["public"]["Tables"]["webhook_deliveries"]["Update"] = result.ok
    ? { status: "delivered", delivered_at: new Date().toISOString(), last_status_code: result.status, last_error: null }
    : row.attempts >= MAX_ATTEMPTS
      ? { status: "failed", last_status_code: result.status, last_error: result.error.slice(0, 300) }
      : {
          next_attempt_at: new Date(Date.now() + RETRY_DELAYS_MINUTES[row.attempts - 1] * 60_000).toISOString(),
          last_status_code: result.status,
          last_error: result.error.slice(0, 300),
        };
  const { error } = await admin.from("webhook_deliveries").update(update).eq("id", row.id);
  if (error) console.error("webhook delivery update failed", row.id, error.message);
  return result;
}
