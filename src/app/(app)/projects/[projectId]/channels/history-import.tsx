"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [run, setRun] = useHistoryRun(projectId, null, (done: HistoryRunView) => {
    router.refresh();
    const mine = done.imports.find((i) => i.channelId === channelId);
    if (done.status === "done") {
      toast.success(`Imported ${mine?.postsFound ?? 0} ${platform === "youtube" ? "videos" : "posts"}`, {
        description: "See what Postbrain learned from them.",
        action: { label: "Open", onClick: () => router.push(startHref(projectId, "accounts")) },
      });
    } else {
      toast.error(mine?.status === "failed" ? (mine.message ?? "Couldn't read this channel.") : (done.message ?? "The import stopped."));
    }
  });

  const readable = platform === "telegram" || platform === "youtube";
  const mine = run?.imports.find((i) => i.channelId === channelId);
  const running = isActive(run) || (!run && info?.running);

  let status: string;
  if (run && isActive(run)) {
    status =
      run.status === "learning"
        ? "Learning your style…"
        : mine?.status === "running"
          ? `Reading 12 months… ${mine.postsFound} ${platform === "youtube" ? "videos" : "posts"}`
          : "Starting…";
  } else if (info?.running) status = "Import running…";
  else if (info?.lastImportAt) status = `History imported ${DAY.format(new Date(info.lastImportAt))} · ${info.posts} ${platform === "youtube" ? "videos" : "posts"}`;
  else status = readable ? "Past posts not imported yet" : "Can't be imported: paste posts instead";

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
              if (res.error || !res.run) return void toast.error(res.error ?? "Couldn't start the import.");
              setRun(res.run);
            })
          }
        >
          {pending ? "Starting…" : info?.lastImportAt ? "Re-import" : "Import history"}
        </Button>
      ) : null}
      {canEdit && !readable ? (
        <Button type="button" size="sm" variant="outline" nativeButton={false} render={<Link href={startHref(projectId, "accounts")} />}>
          Paste posts
        </Button>
      ) : null}
    </div>
  );
}
