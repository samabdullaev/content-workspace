"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import type { ChannelImportInfo } from "@/lib/history/data";
import type { HistoryRunView } from "@/lib/history/insights";
import type { Database } from "@/lib/supabase/database.types";
import { importChannelHistory } from "../start/history-actions";
import { isActive, useHistoryRun } from "../start/history-panel";
import { startHref } from "../start/steps";

type Platform = Database["public"]["Enums"]["platform"];

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** Channel card row: last history import, and "Import history" / "Re-import" with live progress. */
export function HistoryImportRow({
  projectId,
  channelId,
  platform,
  info,
  canEdit,
}: {
  projectId: string;
  channelId: string;
  platform: Platform;
  info: ChannelImportInfo | undefined;
  canEdit: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [run, setRun] = useHistoryRun(projectId, null, (done: HistoryRunView) => {
    router.refresh();
    const mine = done.imports.find((i) => i.channelId === channelId);
    if (done.status === "done") {
      toast.success(t(platform === "youtube" ? "Imported {count} videos" : "Imported {count} posts", { count: mine?.postsFound ?? 0 }), {
        description: t("See what Postbrain learned from them."),
        action: { label: t("Open"), onClick: () => router.push(startHref(projectId, "accounts")) },
      });
    } else {
      toast.error(mine?.status === "failed" ? t(mine.message ?? "Couldn't read this channel.") : t(done.message ?? "The import stopped."));
    }
  });

  const readable = platform === "telegram" || platform === "youtube";
  const mine = run?.imports.find((i) => i.channelId === channelId);
  const running = isActive(run) || (!run && info?.running);

  let status: string;
  if (run && isActive(run)) {
    status =
      run.status === "learning"
        ? t("Learning your style…")
        : mine?.status === "running"
          ? t(platform === "youtube" ? "Reading 12 months… {count} videos" : "Reading 12 months… {count} posts", { count: mine.postsFound })
          : t("Starting…");
  } else if (info?.running) status = t("Import running…");
  else if (info?.lastImportAt)
    status = t(platform === "youtube" ? "History imported {date} · {count} videos" : "History imported {date} · {count} posts", {
      date: DAY.format(new Date(info.lastImportAt)),
      count: info.posts,
    });
  else status = readable ? t("Past posts not imported yet") : t("Can't be imported: paste posts instead");

  return (
    <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2 text-xs">
      <span role="status" className="min-w-0 flex-1 text-muted-foreground">
        {status}
      </span>
      {canEdit && readable ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending || Boolean(running)}
          onClick={() =>
            startTransition(async () => {
              const res = await importChannelHistory(projectId, channelId);
              if (res.error || !res.run) return void toast.error(res.error ?? t("Couldn't start the import."));
              setRun(res.run);
            })
          }
        >
          {pending ? t("Starting…") : info?.lastImportAt ? t("Re-import") : t("Import history")}
        </Button>
      ) : null}
      {canEdit && !readable ? (
        <Button type="button" size="sm" variant="outline" nativeButton={false} render={<Link href={startHref(projectId, "accounts")} />}>
          {t("Paste posts")}
        </Button>
      ) : null}
    </div>
  );
}
