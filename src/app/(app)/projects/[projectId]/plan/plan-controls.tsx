"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { brandDateTimeToIso, DateTimePicker } from "@/components/app/controls/date-time-picker";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { dayOf, type Item, type Rubric, type Status } from "./plan-rules";

export const FILTER_STATUSES: Status[] = ["idea", "drafting", "in_review", "approved", "scheduled", "published"];

/** Rubric chips with month progress (posts with a day ÷ per_month), a Status menu, and Clear. */
export function PlanFilters({
  rubrics,
  monthItems,
  rubricFilter,
  statusFilter,
  onRubrics,
  onStatuses,
}: {
  rubrics: Rubric[];
  monthItems: Item[];
  rubricFilter: string[];
  statusFilter: Status[];
  onRubrics: (ids: string[]) => void;
  onStatuses: (statuses: Status[]) => void;
}) {
  const active = rubrics.filter((r) => r.active || rubricFilter.includes(r.id));
  const filtering = rubricFilter.length > 0 || statusFilter.length > 0;
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Filters">
      {active.map((r) => {
        const planned = monthItems.filter((i) => i.rubric_id === r.id && dayOf(i) !== null).length;
        const on = rubricFilter.includes(r.id);
        return (
          <button
            key={r.id}
            type="button"
            aria-pressed={on}
            onClick={() => onRubrics(toggle(rubricFilter, r.id))}
            aria-label={`${r.name}: ${planned} of ${r.per_month} planned this month`}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition",
              on ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/30",
            )}
          >
            <span aria-hidden="true" className={cn("size-2.5 rounded-full ring-1 ring-foreground/15", RUBRIC_COLOR_STYLES[r.color].className)} />
            <span className="max-w-40 truncate">{r.name}</span>
            <span className={cn("tabular-nums", on ? "text-background/70" : planned >= r.per_month ? "text-[#18794e]" : "text-muted-foreground")}>
              {planned}/{r.per_month}
            </span>
          </button>
        );
      })}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition",
                statusFilter.length ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/30",
              )}
            />
          }
        >
          Status{statusFilter.length ? ` · ${statusFilter.length}` : ""}
          <ChevronDownIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-48">
          {FILTER_STATUSES.map((s) => (
            <DropdownMenuCheckboxItem key={s} checked={statusFilter.includes(s)} onCheckedChange={() => onStatuses(toggle(statusFilter, s))} closeOnClick={false}>
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES[s].className)}>
                <span aria-hidden="true">{STATUS_STYLES[s].symbol}</span>
                {STATUS_STYLES[s].label}
              </span>
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {filtering ? (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 rounded-full text-xs"
          onClick={() => {
            onRubrics([]);
            onStatuses([]);
          }}
        >
          Clear
        </Button>
      ) : null}
    </div>
  );
}

/** One compact line about AI ideas: waiting ideas (Add all / Discard), planning in progress, or an error. */
export function IdeasStrip({
  count,
  view,
  planning,
  bulkPending,
  rubricCount,
  error,
  onAddAll,
  onDiscard,
  onPlanAgain,
}: {
  count: number;
  view: "calendar" | "board";
  planning: boolean;
  bulkPending: boolean;
  rubricCount: number;
  error?: string;
  onAddAll: () => void;
  onDiscard: () => void;
  onPlanAgain: () => void;
}) {
  if (!planning && count === 0 && !error) return null;
  return (
    <div
      role="status"
      className={cn(
        "relative flex flex-wrap items-center gap-2.5 overflow-hidden rounded-xl border-[1.5px] border-dashed px-3 py-2",
        error && !planning ? "border-destructive/40 bg-destructive/5" : "border-[#ffb497] bg-[#fffbf8]",
      )}
    >
      <AiMark className="size-6" />
      {planning ? (
        <>
          <span className="text-sm">
            Reading your brand brain and {rubricCount} {rubricCount === 1 ? "rubric" : "rubrics"}…
          </span>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
            <span className="block h-full w-1/3 animate-[plan-shimmer_1.4s_ease-in-out_infinite] bg-linear-to-r from-transparent via-[#ff8a3d] to-transparent motion-reduce:animate-none" />
          </span>
          <style>{`@keyframes plan-shimmer { from { transform: translateX(-100%) } to { transform: translateX(300%) } }`}</style>
        </>
      ) : error ? (
        <>
          <span role="alert" className="text-sm text-destructive">
            {error}
          </span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={onPlanAgain}>
            Try again
          </Button>
        </>
      ) : (
        <>
          <span className="text-sm">
            <b>
              {count} {count === 1 ? "idea" : "ideas"}
            </b>{" "}
            <span className="text-muted-foreground">
              from your rubrics {view === "board" ? "are in the Idea column" : "are on the calendar"}. Add or skip each, or all at once.
            </span>
          </span>
          <span className="ml-auto flex gap-1.5">
            <Button size="sm" variant="ghost" disabled={bulkPending} onClick={onPlanAgain}>
              Plan again
            </Button>
            <Button size="sm" variant="outline" disabled={bulkPending} onClick={onDiscard}>
              Discard
            </Button>
            <Button size="sm" disabled={bulkPending} onClick={onAddAll}>
              Add all {count}
            </Button>
          </span>
        </>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirm,
  onConfirm,
  destructive,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirm: string;
  onConfirm: () => void;
  destructive?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Approved → Scheduled on the board: pick a send time, same rules as the editor. */
export function ScheduleDialog({
  item,
  today,
  pending,
  error,
  onCancel,
  onSchedule,
}: {
  item: Item | null;
  today: string;
  pending: boolean;
  error?: string;
  onCancel: () => void;
  onSchedule: (whenIso: string) => void;
}) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => (open ? null : onCancel())}>
      <DialogContent className="sm:max-w-md">
        {item ? <ScheduleForm key={item.id} item={item} today={today} pending={pending} error={error} onCancel={onCancel} onSchedule={onSchedule} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ScheduleForm({
  item,
  today,
  pending,
  error,
  onCancel,
  onSchedule,
}: {
  item: Item;
  today: string;
  pending: boolean;
  error?: string;
  onCancel: () => void;
  onSchedule: (whenIso: string) => void;
}) {
  const defaultDate = item.planned_for && item.planned_for >= today ? item.planned_for : today;
  const [when, setWhen] = useState<string | null>(() => brandDateTimeToIso(defaultDate, "10:00"));
  return (
    <>
      <DialogHeader>
        <DialogTitle>Schedule “{item.title}”</DialogTitle>
        <DialogDescription>Postbrain sends it to the channel at this time. You can unschedule it until then.</DialogDescription>
      </DialogHeader>
      <DateTimePicker defaultDate={defaultDate} defaultTime="10:00" onChange={setWhen} />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!when || pending} onClick={() => when && onSchedule(when)}>
          {pending ? "Scheduling…" : "Schedule"}
        </Button>
      </DialogFooter>
    </>
  );
}

const SHORTCUTS: [string, string][] = [
  ["N", "New idea"],
  ["B", "Switch board / calendar"],
  ["C", "New post from anywhere"],
  ["[  ]", "Previous / next month"],
  ["Tab", "Move between cards and days"],
  ["Enter", "Open a post, or add a focused AI idea"],
  ["Backspace", "Skip a focused AI idea"],
  ["Space", "Pick up a card, arrows to move, Space to drop, Esc to cancel"],
  ["?", "This list"],
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {SHORTCUTS.map(([key, what]) => (
            <div key={key} className="contents">
              <dt>
                <Kbd>{key}</Kbd>
              </dt>
              <dd className="text-muted-foreground">{what}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded border border-current/25 px-1 font-sans text-[11px] font-medium opacity-80", className)}>
      {children}
    </kbd>
  );
}
