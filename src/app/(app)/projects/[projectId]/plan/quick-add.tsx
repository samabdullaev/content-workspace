"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { nextFreeSlot } from "../queue-actions";
import { createItem } from "./actions";
import { formatDay, type Rubric } from "./plan-rules";

/** Title, rubric, day. Enter saves and keeps the form open with the same rubric and day, for rapid entry. */
function QuickAddForm({ projectId, rubrics, defaultDate, defaultRubric }: { projectId: string; rubrics: Rubric[]; defaultDate?: string; defaultRubric?: string }) {
  const [title, setTitle] = useState("");
  const [rubricId, setRubricId] = useState(defaultRubric ?? "");
  const [date, setDate] = useState(defaultDate ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(0);
  const [slotNote, setSlotNote] = useState<string>();
  const [finding, startFinding] = useTransition();
  const channelId = rubrics.find((r) => r.id === rubricId)?.channel_id ?? null;
  const t = useT();

  // Fills the date with the rubric's channel's next free posting time (the same rule as Add to queue).
  function fillNextSlot() {
    if (!channelId) {
      setError(t("Pick a pillar with a channel to find its next free slot."));
      return;
    }
    startFinding(async () => {
      setError(undefined);
      const result = await nextFreeSlot(projectId, channelId);
      if (!result.slot) {
        setError(result.error);
        return;
      }
      setDate(result.slot.day);
      setSlotNote(t("Next free slot: {slot}", { slot: result.slot.label }));
    });
  }
  const inputRef = useRef<HTMLInputElement>(null);

  function save() {
    const text = title.trim();
    if (!text) {
      setError(t("Give the post a title."));
      return;
    }
    startTransition(async () => {
      setError(undefined);
      const result = await createItem(projectId, { title: text, rubric_id: rubricId || null, planned_for: date || null });
      if (result.error) {
        setError(result.error);
        return;
      }
      setTitle("");
      setAdded((n) => n + 1);
      toast.success(date ? t("Added to {day}", { day: formatDay(date, true) }) : t("Added · no date yet"));
      inputRef.current?.focus();
    });
  }

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Input
        ref={inputRef}
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t("What's the post about?")}
        aria-label={t("New post title")}
        maxLength={200}
        disabled={pending}
      />
      <div className="flex gap-2">
        <SelectField
          aria-label={t("Pillar")}
          value={rubricId}
          onValueChange={setRubricId}
          placeholder={t("No pillar")}
          className="min-w-0 flex-1"
          options={[
            { value: "", label: t("No pillar") },
            ...rubrics.map((r) => ({ value: r.id, label: r.name, dotClassName: cn(RUBRIC_COLOR_STYLES[r.color].className, "ring-1 ring-foreground/15") })),
          ]}
        />
        <DatePicker
          aria-label={t("Planned date")}
          value={date}
          onChange={(d) => {
            setDate(d);
            setSlotNote(undefined);
          }}
          placeholder={t("No date")}
          className="w-40"
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Button type="button" variant="ghost" size="xs" className="-ml-1 text-foreground/75" disabled={finding || pending} onClick={fillNextSlot}>
          {finding ? t("Finding a slot…") : t("Plan for next free slot")}
        </Button>
        {slotNote ? <span className="text-xs text-muted-foreground">{slotNote}</span> : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{added > 0 ? t("{count} added · keep going", { count: added }) : t("Enter to add · Esc to close")}</span>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? t("Adding…") : t("Add idea")}
        </Button>
      </div>
    </form>
  );
}

/** "New idea" popover. Anchored to whatever trigger it is given (the header button or a day's +). */
export function QuickAdd({
  projectId,
  rubrics,
  defaultDate,
  defaultRubric,
  open,
  onOpenChange,
  trigger,
  align = "end",
}: {
  projectId: string;
  rubrics: Rubric[];
  defaultDate?: string;
  defaultRubric?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: React.ReactElement;
  align?: "start" | "end" | "center";
}) {
  const t = useT();
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={trigger} />
      <PopoverContent align={align} className="w-[23rem] p-3">
        <p className="text-sm font-semibold">{defaultDate ? t("New idea for {day}", { day: formatDay(defaultDate, true) }) : t("New idea")}</p>
        <QuickAddForm projectId={projectId} rubrics={rubrics} defaultDate={defaultDate} defaultRubric={defaultRubric} />
      </PopoverContent>
    </Popover>
  );
}
