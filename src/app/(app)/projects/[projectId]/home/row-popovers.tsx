"use client";

import { PlusIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addDaysIso, brandTodayIso, formatDay } from "@/components/app/controls/date-picker";
import { DateTimePicker, brandDateTimeToIso } from "@/components/app/controls/date-time-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { formatBrandTime } from "@/lib/item-reason";
import { cn } from "@/lib/utils";
import { addIdea, saveNotes, scheduleFromHome } from "./actions";
import type { HomeItem } from "./types";

// Popovers never get wider than the phone screen.
const POPOVER_WIDTH = "w-[min(22rem,calc(100vw-2rem))]";

/** "Add notes" in place: raw notes for an idea, saved with ⌘/Ctrl + Enter. */
export function NotesPopover({ projectId, item, className }: { projectId: string; item: HomeItem; className?: string }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const res = await saveNotes(projectId, item.id, notes);
      if (res.error) return void toast.error(res.error);
      setOpen(false);
      setNotes("");
      toast.success("Notes saved · ready for drafts", { description: item.title });
    });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button size="sm" variant="outline" data-primary className={className} />}>Add notes</PopoverTrigger>
      <PopoverContent align="end" className={cn(POPOVER_WIDTH, "gap-2 p-3")}>
        <label htmlFor={`notes-${item.id}`} className="text-sm font-medium">
          Raw notes for “{item.title}”
        </label>
        <Textarea
          id={`notes-${item.id}`}
          autoFocus
          rows={5}
          maxLength={20_000}
          value={notes}
          placeholder="Facts, links, a rough thought. Postbrain writes 3 drafts from this."
          onChange={(e) => setNotes(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              save();
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">⌘↵ to save</span>
          <Button size="sm" disabled={pending || !notes.trim()} onClick={save}>
            {pending ? "Saving…" : "Save notes"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Schedule an approved post: brand-time date + 30-minute time slots, then the editor's schedulePost. */
export function ScheduleDialog({
  projectId,
  item,
  today,
  open,
  onOpenChange,
}: {
  projectId: string;
  item: HomeItem;
  today: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule post</DialogTitle>
          <DialogDescription className="truncate">{item.title}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts from the defaults. */}
        {open ? <ScheduleForm projectId={projectId} item={item} today={today} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ScheduleForm({ projectId, item, today, onDone }: { projectId: string; item: HomeItem; today: string; onDone: () => void }) {
  const defaultDate = item.plannedFor && item.plannedFor >= today ? item.plannedFor : today;
  const [when, setWhen] = useState<string | null>(() => brandDateTimeToIso(defaultDate, "10:00"));
  const [pending, startTransition] = useTransition();
  const submit = () =>
    startTransition(async () => {
      if (!when) return void toast.error("Pick a date and time.");
      const res = await scheduleFromHome(projectId, item.id, when);
      if (res.error) return void toast.error(res.error);
      onDone();
      toast.success(`Scheduled · goes out ${formatBrandTime(when)}`, { description: item.title });
    });
  return (
    <>
      <div className="min-w-0 [&>div]:flex-wrap">
        <DateTimePicker defaultDate={defaultDate} defaultTime="10:00" onChange={setWhen} />
      </div>
      <p className="text-xs text-muted-foreground">{when ? `Goes out ${formatBrandTime(when)} (Tashkent time)` : "Pick a date and time."}</p>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button disabled={pending || !when} onClick={submit}>
          {pending ? "Scheduling…" : "Schedule"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** "+ Add idea" for a given day: a title in a popover, saved as an idea planned for that day. */
export function AddIdeaPopover({
  projectId,
  iso,
  label = "Add idea",
  className,
}: {
  projectId: string;
  iso: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();
  const submit = () =>
    startTransition(async () => {
      const res = await addIdea(projectId, title, iso);
      if (res.error) return void toast.error(res.error);
      setOpen(false);
      setTitle("");
      toast.success(`Idea added for ${formatDay(iso)}`);
    });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button size="sm" variant="ghost" className={className} />}>
        <PlusIcon /> {label}
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(POPOVER_WIDTH, "p-3")}>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor={`idea-${iso}`} className="text-sm font-medium">
            New idea for {formatDay(iso)}
          </label>
          <Input id={`idea-${iso}`} autoFocus maxLength={200} value={title} placeholder="What's the post about?" onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" size="sm" className="self-end" disabled={pending || !title.trim()}>
            {pending ? "Adding…" : "Add idea"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function isoOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dateOf(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "Move date" from the row's ⋯ menu: quick picks plus a calendar. Picking a day moves the post at once. */
export function MoveDialog({
  item,
  open,
  onOpenChange,
  onMove,
}: {
  item: HomeItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMove: (iso: string) => void;
}) {
  const pick = (iso: string) => {
    onOpenChange(false);
    onMove(iso);
  };
  // Presets are computed on click, so render stays pure.
  const presets: { label: string; iso: () => string }[] = [
    { label: "Today", iso: () => brandTodayIso() },
    { label: "Tomorrow", iso: () => addDaysIso(brandTodayIso(), 1) },
    { label: "In 3 days", iso: () => addDaysIso(brandTodayIso(), 3) },
    { label: "In a week", iso: () => addDaysIso(brandTodayIso(), 7) },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Move post</DialogTitle>
          <DialogDescription className="truncate">
            {item.plannedFor ? `Now on ${formatDay(item.plannedFor)} · ` : ""}
            {item.title}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((p) => (
            <Button key={p.label} size="sm" variant="outline" className="h-10 sm:h-8" onClick={() => pick(p.iso())}>
              {p.label}
            </Button>
          ))}
        </div>
        <Calendar
          mode="single"
          weekStartsOn={1}
          selected={item.plannedFor ? dateOf(item.plannedFor) : undefined}
          defaultMonth={item.plannedFor ? dateOf(item.plannedFor) : undefined}
          onSelect={(d) => {
            if (d) pick(isoOf(d));
          }}
          className="w-full bg-transparent p-0 [--cell-size:--spacing(9)]"
          classNames={{ root: "w-full" }}
        />
      </DialogContent>
    </Dialog>
  );
}
