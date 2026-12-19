import type { Database } from "@/lib/supabase/database.types";

// Plain-language lines for the in-app notifications bell. The Telegram wording lives in
// src/app/api/cron/notify/route.ts; this is the short in-app version of the same events.

export type NotificationKind = Database["public"]["Enums"]["notification_kind"];

type Facts = {
  kind: NotificationKind;
  title: string | null;
  actor: string | null;
  payload: unknown;
};

function field(payload: unknown, key: string): unknown {
  return payload && typeof payload === "object" && !Array.isArray(payload) ? (payload as Record<string, unknown>)[key] : undefined;
}

function quoted(title: string | null) {
  return title ? `“${title}”` : "A post";
}

/** One sentence per kind. Titles come from the post at read time, so renamed posts read correctly. */
export function notificationText({ kind, title, actor, payload }: Facts): string {
  switch (kind) {
    case "review_requested":
      return `${actor ?? "A teammate"} asked you to review ${quoted(title)}`;
    case "approved":
      return `${quoted(title)} was approved${actor ? ` by ${actor}` : ""}`;
    case "published":
      return `${quoted(title)} was published`;
    case "publish_failed": {
      const reason = field(payload, "error");
      return `${quoted(title)} didn't go out${typeof reason === "string" && reason ? `: ${reason}` : ""}`;
    }
    case "review_digest":
      return "Posts are waiting for your review";
    case "autopilot_ready": {
      const ready = field(payload, "ready");
      return typeof ready === "number" && ready > 0
        ? `Autopilot: ${ready} post${ready === 1 ? "" : "s"} ready for your OK this week`
        : "Autopilot: posts are ready for your OK this week";
    }
  }
}

/** Where a click goes: the post when there is one, otherwise the brand's Today page. */
export function notificationHref(projectId: string, itemId: string | null) {
  return itemId ? `/projects/${projectId}/items/${itemId}` : `/projects/${projectId}/plan`;
}
