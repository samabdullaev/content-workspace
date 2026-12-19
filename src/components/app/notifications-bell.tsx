"use client";

import { BellIcon, CheckCheckIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { loadInbox, markInboxRead, type Inbox, type InboxEntry } from "@/app/(app)/notification-actions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useT } from "@/components/i18n/i18n-provider";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";

const POLL_MS = 60_000;

function ago(iso: string, now: number, t: T) {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{count} min ago", { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t("{count} h ago", { count: hours });
  const days = Math.round(hours / 24);
  if (days === 1) return t("yesterday");
  if (days < 7) return t("{count} days ago", { count: days });
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * The in-app inbox: approvals, review requests, publish results and Autopilot's weekly note.
 * Same events as the Telegram bot (notifications table), readable without linking Telegram.
 */
export function NotificationsBell() {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const [marking, startMarking] = useTransition();
  const pathname = usePathname();
  const t = useT();

  const refresh = useCallback(() => {
    loadInbox().then(
      (next) => {
        setInbox(next);
        setNow(Date.now());
      },
      () => undefined, // A failed background refresh keeps the last list; opening the bell retries.
    );
  }, []);

  // On load, on every page change, and once a minute while the tab is visible.
  useEffect(() => {
    refresh();
  }, [refresh, pathname]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const unread = inbox?.unread ?? 0;

  function markAll() {
    startMarking(async () => {
      const res = await markInboxRead();
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setInbox((i) => (i ? { unread: 0, entries: i.entries.map((e) => ({ ...e, read: true })) } : i));
    });
  }

  function openEntry(entry: InboxEntry) {
    setOpen(false);
    if (entry.read) return;
    setInbox((i) =>
      i ? { unread: Math.max(0, i.unread - 1), entries: i.entries.map((e) => (e.id === entry.id ? { ...e, read: true } : e)) } : i,
    );
    void markInboxRead([entry.id]);
  }

  const label = unread > 0 ? t("Notifications, {count} unread", { count: unread }) : t("Notifications");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) refresh();
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={label}
                  className="relative size-9 shrink-0 cursor-pointer rounded-lg hover:bg-white data-popup-open:bg-white group-data-[collapsible=icon]:size-8"
                />
              }
            />
          }
        >
          <BellIcon />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-semibold text-white tabular-nums ring-2 ring-sidebar"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-[22rem] max-w-[calc(100vw-1rem)] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <span className="text-sm font-semibold">{t("Notifications")}</span>
          <Button variant="ghost" size="xs" disabled={unread === 0 || marking} onClick={markAll} className="text-foreground/75">
            <CheckCheckIcon /> {marking ? t("Marking…") : t("Mark all as read")}
          </Button>
        </div>
        {inbox === null ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t("Loading…")}</p>
        ) : inbox.entries.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
            <BellIcon className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">{t("Nothing yet")}</p>
            <p className="text-xs text-muted-foreground">{t("Review requests, approvals and publish results show up here.")}</p>
          </div>
        ) : (
          <ul className="max-h-[min(26rem,70svh)] overflow-y-auto py-1">
            {inbox.entries.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={entry.href}
                  onClick={() => openEntry(entry)}
                  className="flex gap-2.5 px-3 py-2.5 outline-none hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.06]"
                >
                  <span
                    aria-hidden="true"
                    className={cn("mt-1.5 size-2 shrink-0 rounded-full", entry.read ? "bg-transparent" : "bg-brand")}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={cn("text-[13px] leading-snug break-words", entry.read ? "text-foreground/80" : "font-medium text-foreground")}>
                      {entry.text}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {[entry.brand, now ? ago(entry.createdAt, now, t) : null].filter(Boolean).join(" · ")}
                      {entry.read ? "" : <span className="sr-only"> · {t("unread")}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
