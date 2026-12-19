"use client";

import { ClockIcon, XIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { TIMES } from "@/components/app/controls/date-time-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { FormError, FormSheet, SheetActions, SheetBody } from "../_setup/form-sheet";
import { setChannelSlots } from "../queue-actions";

/** One posting time: weekday 0 = Sunday … 6 = Saturday, time "HH:MM" in brand time. */
export type PostingSlot = { weekday: number; at: string };

/** Weekdays in display order, Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS = [1, 2, 3, 4, 5];

const PRESETS: { label: string; times: { at: string; days: number[] }[] }[] = [
  { label: "Weekdays 09:00", times: [{ at: "09:00", days: WEEKDAYS }] },
  { label: "Mon/Wed/Fri 19:00", times: [{ at: "19:00", days: [1, 3, 5] }] },
  { label: "Every day 09:00 + 19:00", times: [{ at: "09:00", days: WEEK }, { at: "19:00", days: WEEK }] },
];

/** time → weekdays, times sorted. */
function group(slots: PostingSlot[]) {
  const map = new Map<string, Set<number>>();
  for (const s of slots) map.set(s.at, (map.get(s.at) ?? new Set()).add(s.weekday));
  return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

function daysLabel(days: Set<number>, t: T) {
  const has = (list: number[]) => list.every((d) => days.has(d));
  if (days.size === 7) return t("Every day");
  if (days.size === 5 && has(WEEKDAYS)) return t("Weekdays");
  if (days.size === 2 && has([6, 0])) return t("Weekends");
  return WEEK.filter((d) => days.has(d)).map((d) => t(SHORT[d])).join(", ");
}

/** Card row: what the channel's posting times are, in words, plus the edit button. */
export function PostingTimesSummary({ projectId, channelName, channelId, slots, canEdit }: { projectId: string; channelName: string; channelId: string; slots: PostingSlot[]; canEdit: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const groups = [...group(slots).entries()];
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-t px-4 py-2.5">
      <span className="flex items-center gap-1.5 text-xs font-medium">
        <ClockIcon className="size-3.5 text-muted-foreground" />
        {t("Posting times")}
      </span>
      {groups.length === 0 ? (
        <span className="text-xs text-muted-foreground">{t("None yet: Add to queue needs them")}</span>
      ) : (
        groups.map(([at, days]) => (
          <span key={at} className="rounded-full bg-muted px-2 py-0.5 text-xs">
            <b className="font-medium tabular-nums">{at}</b> <span className="text-muted-foreground">{daysLabel(days, t)}</span>
          </span>
        ))
      )}
      {canEdit ? (
        <Button variant="ghost" size="xs" className="ml-auto text-muted-foreground" onClick={() => setOpen(true)}>
          {groups.length ? t("Edit times") : t("Set times")}
        </Button>
      ) : null}
      <FormSheet open={open} onOpenChange={setOpen} title={`${t("Posting times")} · ${channelName}`}
        description={t("Add to queue and Schedule my week fill these times, Tashkent time.")}>
        {open ? <PostingTimesForm projectId={projectId} channelId={channelId} slots={slots} onDone={() => setOpen(false)} /> : null}
      </FormSheet>
    </div>
  );
}

function PostingTimesForm({ projectId, channelId, slots, onDone }: { projectId: string; channelId: string; slots: PostingSlot[]; onDone: () => void }) {
  const t = useT();
  const [times, setTimes] = useState(() => group(slots));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const sorted = (m: Map<string, Set<number>>) => new Map([...m.entries()].sort(([a], [b]) => a.localeCompare(b)));

  function toggleDay(at: string, day: number) {
    setTimes((prev) => {
      const next = new Map(prev);
      const days = new Set(next.get(at));
      if (days.has(day)) days.delete(day);
      else days.add(day);
      next.set(at, days);
      return next;
    });
  }
  function addTime(at: string, days: number[] = WEEKDAYS) {
    if (!at) return;
    setTimes((prev) => sorted(new Map(prev).set(at, new Set([...(prev.get(at) ?? []), ...days]))));
  }
  function removeTime(at: string) {
    setTimes((prev) => {
      const next = new Map(prev);
      next.delete(at);
      return next;
    });
  }
  function applyPreset(preset: (typeof PRESETS)[number]) {
    for (const time of preset.times) addTime(time.at, time.days);
  }
  function save() {
    const flat = [...times.entries()].flatMap(([at, days]) => [...days].map((weekday) => ({ weekday, at })));
    startTransition(async () => {
      setError(undefined);
      const result = await setChannelSlots(projectId, channelId, flat);
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success(
        flat.length
          ? t(flat.length === 1 ? "{count} posting time a week" : "{count} posting times a week", { count: flat.length })
          : t("Posting times cleared"),
      );
      onDone();
    });
  }

  const perWeek = [...times.values()].reduce((n, d) => n + d.size, 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{t("Quick start")}</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border bg-card px-3 text-xs font-medium transition hover:border-foreground/30"
              >
                + {t(p.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">
            {t("Times")} <span className="font-normal text-muted-foreground">· {t("{count} a week", { count: perWeek })}</span>
          </p>
          {times.size === 0 ? <p className="rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">{t("No times yet. Pick a quick start or add a time.")}</p> : null}
          {[...times.entries()].map(([at, days]) => (
            <div key={at} className="flex flex-col gap-2 rounded-xl border bg-card p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold tabular-nums">{at}</span>
                <Button variant="ghost" size="icon-xs" aria-label={t("Remove {time}", { time: at })} onClick={() => removeTime(at)}>
                  <XIcon />
                </Button>
              </div>
              <div className="grid grid-cols-7 gap-1" role="group" aria-label={t("Days for {time}", { time: at })}>
                {WEEK.map((d) => {
                  const on = days.has(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleDay(at, d)}
                      className={cn(
                        "h-8 min-w-0 cursor-pointer rounded-lg border text-xs font-medium transition",
                        on ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:border-foreground/30",
                      )}
                    >
                      {t(SHORT[d])}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <SelectField
            aria-label={t("Add a time")}
            value=""
            onValueChange={(v) => addTime(v)}
            placeholder={`+ ${t("Add a time")}`}
            options={TIMES.filter((time) => !times.has(time)).map((time) => ({ value: time, label: time }))}
            className="w-40"
          />
        </div>
        <FormError message={error ? t(error) : undefined} />
      </SheetBody>
      <SheetActions>
        <Button type="button" variant="outline" onClick={onDone}>
          {t("Cancel")}
        </Button>
        <Button type="button" disabled={pending} onClick={save}>
          {pending ? t("Saving…") : t("Save times")}
        </Button>
      </SheetActions>
    </div>
  );
}
