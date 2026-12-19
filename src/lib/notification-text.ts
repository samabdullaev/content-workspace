import { makeT, type T } from "@/lib/i18n/translate";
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

function quoted(title: string | null, t: T) {
  return title ? `“${title}”` : t("A post");
}

/**
 * One sentence per kind. Titles come from the post at read time, so renamed posts read correctly.
 * `t`: the reader's UI language (loadInbox passes getT()); English when omitted.
 */
export function notificationText({ kind, title, actor, payload }: Facts, t: T = makeT("en")): string {
  const post = quoted(title, t);
  switch (kind) {
    case "review_requested":
      return t("{who} asked you to review {post}", { who: actor ?? t("A teammate"), post });
    case "approved":
      return actor ? t("{post} was approved by {who}", { post, who: actor }) : t("{post} was approved", { post });
    case "published":
      return t("{post} was published", { post });
    case "publish_failed": {
      const reason = field(payload, "error");
      return typeof reason === "string" && reason
        ? t("{post} didn't go out: {reason}", { post, reason })
        : t("{post} didn't go out", { post });
    }
    case "review_digest":
      return t("Posts are waiting for your review");
    case "autopilot_ready": {
      const ready = field(payload, "ready");
      return typeof ready === "number" && ready > 0
        ? t(ready === 1 ? "Autopilot: {count} post ready for your OK this week" : "Autopilot: {count} posts ready for your OK this week", { count: ready })
        : t("Autopilot: posts are ready for your OK this week");
    }
  }
}

/** Where a click goes: the post when there is one, otherwise the brand's Today page. */
export function notificationHref(projectId: string, itemId: string | null) {
  return itemId ? `/projects/${projectId}/items/${itemId}` : `/projects/${projectId}/plan`;
}
