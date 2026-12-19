import { Constants, type Database } from "@/lib/supabase/database.types";

// Webhook events a brand can subscribe to. The enum (webhook_event) is the source of truth; 'ping' is the
// "Send test event" delivery and can't be subscribed to (DB check on webhooks.events).

export type WebhookEvent = Database["public"]["Enums"]["webhook_event"];
export type SubscribableEvent = Exclude<WebhookEvent, "ping">;

export const SUBSCRIBABLE_EVENTS = Constants.public.Enums.webhook_event.filter(
  (e): e is SubscribableEvent => e !== "ping",
);

export const WEBHOOK_EVENT_LABELS: Record<WebhookEvent, { label: string; hint: string }> = {
  "post.published": { label: "Post published", hint: "A post went out, or was marked as posted." },
  "post.failed": { label: "Post failed", hint: "Publishing didn't work; includes the reason." },
  "review.approved": { label: "Review approved", hint: "A post in review was approved." },
  "review.changes_requested": { label: "Changes requested", hint: "A reviewer or client asked for changes, with their comment." },
  "autopilot.ready": { label: "Autopilot ready", hint: "This week's Autopilot run left posts waiting for your pick." },
  ping: { label: "Test event", hint: "Sent by the Send test event button." },
};
