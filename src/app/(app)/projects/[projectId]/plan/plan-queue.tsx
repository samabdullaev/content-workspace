"use client";

import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { PlatformMark } from "@/components/app/platform-mark";
import { QueueButton } from "@/components/app/queue-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { publishNow } from "../items/[itemId]/actions";
import { dismissPublishError, importPlan, previewWeek, scheduleWeek, type WeekPlanRow, type WeekSkipRow } from "../queue-actions";
import { MAX_IMPORT_ROWS, parsePastedPlan, type ParsedRow } from "./plan-import";
import { formatDay, type Channel, type Rubric } from "./plan-rules";

export type FailedItem = { id: string; title: string; channel_id: string | null; publish_error: string | null };

// ---------- failures you can't miss ----------

function FailedRow({ projectId, item, channel, canEdit }: { projectId: string; item: FailedItem; channel?: Channel; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();
  function retry() {
    startTransition(async () => {
      const result = await publishNow(projectId, item.id);
      if (result.error) toast.error(result.error);
      else toast.success("Published", result.url ? { action: { label: "Open", onClick: () => window.open(result.url, "_blank", "noopener") } } : undefined);
    });
  }
  function dismiss() {
    startTransition(async () => {
      const result = await dismissPublishError(projectId, item.id);
      if (result.error) toast.error(result.error);
      else toast("Back in Approved");
    });
  }
  return (
    <li className={cn("flex flex-col gap-2 rounded-xl bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3", pending && "opacity-60")}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} />
          <Link href={`/projects/${projectId}/items/${item.id}`} className="truncate text-sm font-semibold underline-offset-2 hover:underline">
            {item.title}
          </Link>
        </span>
        <span className="text-xs break-words text-destructive">{item.publish_error}</span>
      </div>
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" disabled={pending} onClick={retry}>
            Retry now
          </Button>
          <QueueButton projectId={projectId} itemId={item.id} channelId={item.channel_id} status="approved" size="xs" variant="outline" />
          <Button size="xs" variant="ghost" disabled={pending} onClick={dismiss}>
            Back to approved
          </Button>
        </div>
      ) : null}
    </li>
  );
}

/** Red group on top of Plan: posts whose last send failed (they're back in Approved with publish_error). */
export function FailedBanner({ projectId, items, channels, canEdit }: { projectId: string; items: FailedItem[]; channels: Map<string, Channel>; canEdit: boolean }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="failed-title" className="flex flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-3">
      <h2 id="failed-title" className="flex items-center gap-2 px-1 text-sm font-semibold text-destructive">
        <AlertTriangleIcon className="size-4" />
        {items.length === 1 ? "1 post didn't go out" : `${items.length} posts didn't go out`}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <FailedRow key={item.id} projectId={projectId} item={item} channel={item.channel_id ? channels.get(item.channel_id) : undefined} canEdit={canEdit} />
        ))}
      </ul>
    </section>
  );
}

// ---------- paste a plan ----------

const EXAMPLE = "2026-12-22\tWhy we started UzTech\tStories\tPhoto from the first meetup\n24.12.2026\t3 tools we use every day\tTips";

export function ImportDialog({ projectId, rubrics, today, open, onOpenChange }: { projectId: string; rubrics: Rubric[]; today: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">{open ? <ImportForm projectId={projectId} rubrics={rubrics} today={today} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function ImportForm({ projectId, rubrics, today, onDone }: { projectId: string; rubrics: Rubric[]; today: string; onDone: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const rows = text.trim() ? parsePastedPlan(text, rubrics, today) : [];
  const good = rows.filter((r) => !r.error);
  const tooMany = good.length > MAX_IMPORT_ROWS;

  function submit() {
    startTransition(async () => {
      setError(undefined);
      const result = await importPlan(
        projectId,
        good.map((r) => ({ title: r.title, planned_for: r.planned_for!, rubric_id: r.rubric_id, notes: r.notes })),
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success(`${result.count} ${result.count === 1 ? "idea is" : "ideas are"} waiting. Add or skip them on the plan.`);
      onDone();
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Paste a plan</DialogTitle>
        <DialogDescription>
          Copy rows from Google Sheets or Excel and paste them here. Columns: <b className="font-medium text-foreground">date</b>,{" "}
          <b className="font-medium text-foreground">title</b>, rubric (optional), notes (optional). They arrive as ideas you add or skip.
        </DialogDescription>
      </DialogHeader>
      <Textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={EXAMPLE}
        aria-label="Pasted rows"
        className="min-h-32 font-mono text-xs"
        onKeyDown={(e) => {
          // Tab types a tab here, so a row can be typed by hand too.
          if (e.key === "Tab" && !e.shiftKey) {
            e.preventDefault();
            const el = e.currentTarget;
            const { selectionStart: a, selectionEnd: b } = el;
            const next = `${text.slice(0, a)}\t${text.slice(b)}`;
            setText(next);
            requestAnimationFrame(() => el.setSelectionRange(a + 1, a + 1));
          }
        }}
      />
      {rows.length > 0 ? <ImportPreview rows={rows} rubrics={rubrics} /> : null}
      {tooMany ? <p className="text-sm text-destructive">Import up to {MAX_IMPORT_ROWS} rows at a time.</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button disabled={pending || good.length === 0 || tooMany} onClick={submit}>
          {pending ? "Importing…" : good.length ? `Import ${good.length} ${good.length === 1 ? "idea" : "ideas"}` : "Import"}
        </Button>
      </DialogFooter>
    </>
  );
}

function ImportPreview({ rows, rubrics }: { rows: ParsedRow[]; rubrics: Rubric[] }) {
  const names = new Map(rubrics.map((r) => [r.id, r.name]));
  const bad = rows.filter((r) => r.error).length;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs text-muted-foreground">
        {rows.length} {rows.length === 1 ? "row" : "rows"}
        {bad ? ` · ${bad} can't be imported` : ""}
      </p>
      <ul className="flex max-h-64 flex-col divide-y overflow-y-auto rounded-xl border bg-card text-sm">
        {rows.map((r) => (
          <li key={r.line} className={cn("flex flex-col gap-0.5 px-3 py-2", r.error && "bg-destructive/5")}>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">{r.planned_for ? formatDay(r.planned_for, true) : `Line ${r.line}`}</span>
              <span className="min-w-0 flex-1 font-medium break-words">{r.title || "(no title)"}</span>
              {r.rubric_id ? <span className="text-xs text-muted-foreground">{names.get(r.rubric_id)}</span> : null}
            </span>
            {r.error ? <span className="text-xs text-destructive">{r.error}</span> : null}
            {r.warning ? <span className="text-xs text-brand-ink">{r.warning}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- schedule my week ----------

type Preview = { rows: WeekPlanRow[]; skipped: WeekSkipRow[] };

export function ScheduleWeekDialog({ projectId, open, onOpenChange }: { projectId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">{open ? <ScheduleWeekForm projectId={projectId} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function ScheduleWeekForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startApply] = useTransition();

  // Load once when the dialog opens (the form mounts with it).
  useEffect(() => {
    let cancelled = false;
    previewWeek(projectId).then((result) => {
      if (cancelled) return;
      if (result.error) setError(result.error);
      else setPreview({ rows: result.rows ?? [], skipped: result.skipped ?? [] });
    });
    return () => {
      cancelled = true;
    };
  }, [projectId]);
  const loading = preview === null && !error;

  function apply() {
    startApply(async () => {
      const result = await scheduleWeek(projectId);
      if (result.error) {
        setError(result.error);
        return;
      }
      const failed = result.failed ?? [];
      if (failed.length) toast.error(`${result.done} done · ${failed.length} couldn't: ${failed.map((f) => `“${f.title}”: ${f.reason}`).join("; ")}`);
      else toast.success(`${result.done} ${result.done === 1 ? "post" : "posts"} queued for the week`);
      onDone();
    });
  }

  const rows = preview?.rows ?? [];
  return (
    <>
      <DialogHeader>
        <DialogTitle>Schedule my week</DialogTitle>
        <DialogDescription>Approved posts without a time go into the free posting times of the next 7 days. Check where each one goes.</DialogDescription>
      </DialogHeader>
      {loading ? <p className="text-sm text-muted-foreground">Finding free times…</p> : null}
      {preview && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No approved post fits a free time this week.</p>
      ) : null}
      {rows.length > 0 ? (
        <ul className="flex flex-col divide-y rounded-xl border bg-card text-sm">
          {rows.map((r) => (
            <li key={r.itemId} className="flex flex-col gap-0.5 px-3 py-2">
              <span className="font-medium break-words">{r.title}</span>
              <span className="text-xs text-muted-foreground">
                {r.mode === "schedule" ? "Goes out" : "Planned for"} <b className="font-medium text-foreground">{r.slot.label}</b> · {r.channelName}
                {r.mode === "plan" ? " (copy-ready: you post it)" : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {preview && preview.skipped.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">Left as they are</p>
          <ul className="flex flex-col gap-1 text-xs">
            {preview.skipped.map((s) => (
              <li key={s.itemId} className="break-words">
                <span className="font-medium">{s.title}</span> <span className="text-muted-foreground">· {s.reason}</span>
              </li>
            ))}
          </ul>
          {preview.skipped.some((s) => s.reason.startsWith("No posting times")) ? (
            <Link href={`/projects/${projectId}/channels`} className="w-fit text-xs font-medium underline underline-offset-2">
              Set posting times on Channels
            </Link>
          ) : null}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button disabled={pending || loading || rows.length === 0} onClick={apply}>
          {pending ? "Scheduling…" : rows.length ? `Schedule ${rows.length}` : "Schedule"}
        </Button>
      </DialogFooter>
    </>
  );
}
