"use client";

import { ChevronDownIcon, SlidersHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { brandDateTimeToIso, DateTimePicker } from "@/components/app/controls/date-time-picker";
import { PlatformMark } from "@/components/app/platform-mark";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { PLATFORMS, RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NO_CHANNEL, dayOf, type Channel, type Item, type Rubric, type Status } from "./plan-rules";

export const FILTER_STATUSES: Status[] = ["idea", "drafting", "in_review", "approved", "scheduled", "published"];

type FilterProps = {
  rubrics: Rubric[];
  channels: Channel[];
  monthItems: Item[];
  rubricFilter: string[];
  statusFilter: Status[];
  channelFilter: string[];
  /** Posts shown with the current filters, for the mobile sheet's "Show n posts". */
  shownCount: number;
  onRubrics: (ids: string[]) => void;
  onStatuses: (statuses: Status[]) => void;
  onChannels: (ids: string[]) => void;
  onClear: () => void;
};

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

const chipClass = (on: boolean) =>
  cn(
    "inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition",
    on ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/30",
  );

type ChannelOption = { id: string; channel?: Channel; count: number };

/** Channel options: every channel, plus "No channel" when some posts have none. Sorted by platform, then name. */
function channelOptions(channels: Channel[], monthItems: Item[]): ChannelOption[] {
  const sorted = [...channels].sort((a, b) => PLATFORMS[a.platform].label.localeCompare(PLATFORMS[b.platform].label) || a.name.localeCompare(b.name));
  const options: ChannelOption[] = sorted.map((c) => ({ id: c.id, channel: c, count: monthItems.filter((i) => i.channel_id === c.id).length }));
  const none = monthItems.filter((i) => i.channel_id === null).length;
  if (none > 0) options.push({ id: NO_CHANNEL, count: none });
  return options;
}

function ChannelChips({ channels, monthItems, channelFilter, onChannels }: Pick<FilterProps, "channels" | "monthItems" | "channelFilter" | "onChannels">) {
  const options = channelOptions(channels, monthItems);
  if (options.length === 0) return null;
  if (options.length === 1) {
    // One place to post: nothing to filter, but still say where the posts go.
    const only = options[0].channel;
    return (
      <span className="inline-flex h-8 items-center gap-1.5 px-1 text-xs text-muted-foreground">
        All posts →
        <PlatformMark platform={only?.platform} channelName={only?.name} size={14} />
        <span className="font-medium text-foreground">{only?.name ?? "No channel"}</span>
      </span>
    );
  }
  return (
    <>
      {options.map(({ id, channel, count }) => {
        const on = channelFilter.includes(id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onChannels(toggle(channelFilter, id))}
            aria-label={`${channel ? `${PLATFORMS[channel.platform].label} · ${channel.name}` : "No channel"}: ${count} ${count === 1 ? "post" : "posts"} this month`}
            className={chipClass(on)}
          >
            <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} className={cn(!channel && on && "border-background/70")} />
            <span className="max-w-40 truncate">{channel?.name ?? "No channel"}</span>
            <span className={cn("tabular-nums", on ? "text-background/70" : "text-muted-foreground")}>{count}</span>
          </button>
        );
      })}
    </>
  );
}

function RubricChips({ rubrics, monthItems, rubricFilter, onRubrics }: Pick<FilterProps, "rubrics" | "monthItems" | "rubricFilter" | "onRubrics">) {
  const shown = rubrics.filter((r) => r.active || rubricFilter.includes(r.id));
  return (
    <>
      {shown.map((r) => {
        const planned = monthItems.filter((i) => i.rubric_id === r.id && dayOf(i) !== null).length;
        const on = rubricFilter.includes(r.id);
        return (
          <button
            key={r.id}
            type="button"
            aria-pressed={on}
            onClick={() => onRubrics(toggle(rubricFilter, r.id))}
            aria-label={`${r.name}: ${planned} of ${r.per_month} planned this month`}
            className={chipClass(on)}
          >
            <span aria-hidden="true" className="h-3.5 w-[3px] shrink-0 rounded-full" style={{ backgroundColor: RUBRIC_COLOR_STYLES[r.color].bar }} />
            <span className="max-w-40 truncate">{r.name}</span>
            <span className={cn("tabular-nums", on ? "text-background/70" : planned >= r.per_month ? "text-[#18794e]" : "text-muted-foreground")}>
              {planned}/{r.per_month}
            </span>
          </button>
        );
      })}
    </>
  );
}

function StatusLabel({ status }: { status: Status }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES[status].className)}>
      <span aria-hidden="true">{STATUS_STYLES[status].symbol}</span>
      {STATUS_STYLES[status].label}
    </span>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;
}

/**
 * The legend is the filter: channel chips (platform + name + count), rubric chips (bar + name + progress), a Status menu.
 * Groups combine with AND, choices inside a group with OR. On phones it all moves into a "Filters (n)" sheet.
 */
export function PlanFilters(props: FilterProps) {
  const { rubricFilter, statusFilter, channelFilter, onStatuses, onClear } = props;
  const count = rubricFilter.length + statusFilter.length + channelFilter.length;
  return (
    <>
      <div className="hidden flex-wrap items-center gap-1.5 md:flex" role="toolbar" aria-label="Filters">
        <ChannelChips {...props} />
        {props.channels.length > 0 || props.monthItems.some((i) => i.channel_id === null) ? <Divider /> : null}
        <RubricChips {...props} />
        <Divider />
        <DropdownMenu>
          <DropdownMenuTrigger render={<button type="button" className={chipClass(statusFilter.length > 0)} />}>
            Status{statusFilter.length ? ` · ${statusFilter.length}` : ""}
            <ChevronDownIcon className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-48">
            {FILTER_STATUSES.map((s) => (
              <DropdownMenuCheckboxItem key={s} checked={statusFilter.includes(s)} onCheckedChange={() => onStatuses(toggle(statusFilter, s))} closeOnClick={false}>
                <StatusLabel status={s} />
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {count > 0 ? (
          <Button variant="ghost" size="sm" className="h-8 rounded-full text-xs" onClick={onClear}>
            Clear
          </Button>
        ) : null}
      </div>
      <MobileFilters {...props} count={count} />
    </>
  );
}

function MobileFilters(props: FilterProps & { count: number }) {
  const { statusFilter, onStatuses, onClear, count, shownCount } = props;
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="outline" size="sm" className="h-9 gap-2" />}>
          <SlidersHorizontalIcon />
          Filters{count ? ` (${count})` : ""}
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Posts must match every group you pick.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 pb-2">
            <FilterGroup label="Channel">
              <ChannelChips {...props} />
            </FilterGroup>
            <FilterGroup label="Pillar">
              <RubricChips {...props} />
            </FilterGroup>
            <FilterGroup label="Status">
              {FILTER_STATUSES.map((s) => {
                const on = statusFilter.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => onStatuses(toggle(statusFilter, s))} className={chipClass(on)}>
                    <span aria-hidden="true">{STATUS_STYLES[s].symbol}</span>
                    {STATUS_STYLES[s].label}
                  </button>
                );
              })}
            </FilterGroup>
          </div>
          <SheetFooter className="flex-row">
            <Button variant="outline" className="flex-1" disabled={count === 0} onClick={onClear}>
              Clear
            </Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              Show {shownCount} {shownCount === 1 ? "post" : "posts"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      {count > 0 ? (
        <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={onClear}>
          Clear
        </Button>
      ) : null}
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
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
              from your pillars {view === "board" ? "are in the Idea column" : "are on the calendar"}. Add or skip each, or all at once.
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
