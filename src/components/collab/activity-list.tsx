"use client";

import { useEffect, useState } from "react";
import { STATUS_STYLES } from "@/lib/constants";
import { useT } from "@/components/i18n/i18n-provider";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { listActivity, type ActivityView } from "./actions";
import { formatWhen } from "./comments-panel";

function describe(e: ActivityView, t: T) {
  if (e.kind === "commented") return t("commented");
  if (e.kind === "changes_requested") return t("requested changes");
  if (e.to === "approved") return t("approved");
  if (e.to === "published") return t("published");
  if (e.to === "in_review" && (e.from === "idea" || e.from === "drafting")) return t("sent for review");
  if (e.to === "drafting" && e.from === "in_review") return t("sent back to drafting");
  const from = e.from ? t(STATUS_STYLES[e.from].label) : "?";
  const to = e.to ? t(STATUS_STYLES[e.to].label) : "?";
  return t("moved {from} → {to}", { from, to });
}

/**
 * Who did what to a post, newest first: status changes and comments, written by database triggers.
 * `refreshKey`: change it (e.g. to the item's status or updated_at) to reload after an action.
 */
export function ActivityList({
  projectId,
  itemId,
  refreshKey,
  className,
}: {
  projectId: string;
  itemId: string;
  refreshKey?: string | number;
  className?: string;
}) {
  const t = useT();
  const [events, setEvents] = useState<ActivityView[]>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    listActivity(projectId, itemId).then((r) => {
      if (!live) return;
      if (r.error !== undefined) setError(r.error);
      else setEvents(r.events);
    });
    return () => {
      live = false;
    };
  }, [projectId, itemId, refreshKey]);

  if (error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    );
  if (!events) return <p className="text-sm text-muted-foreground">{t("Loading activity…")}</p>;
  if (!events.length) return <p className="text-sm text-muted-foreground">{t("No activity yet.")}</p>;
  return (
    <ol aria-label={t("Activity")} className={cn("flex flex-col gap-2", className)}>
      {events.map((e) => (
        <li key={e.id} className="flex gap-2 text-sm">
          <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
          <span className="min-w-0">
            <span className="font-medium">{e.who}</span> {describe(e, t)}
            {e.viaLink ? <span className="text-muted-foreground"> {t("via review link")}</span> : null}
            <span className="block text-xs text-muted-foreground">{formatWhen(e.at)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
