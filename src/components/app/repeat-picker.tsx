"use client";

import { cn } from "@/lib/utils";
import { occurrenceDates, REPEAT_WEEKS, repeatLabel, shortDate, WEEKDAYS, type RepeatRule } from "@/lib/recurrence";

/**
 * Weekly repeat: weekday toggles + "for the next 4 / 8 / 12 weeks", with a one-line preview of what
 * will be created. Used by the New post dialog and the editor's Repeat popover.
 */
export function RepeatPicker({
  value,
  onChange,
  startsOn,
  className,
}: {
  value: RepeatRule;
  onChange: (rule: RepeatRule) => void;
  /** First day the rule covers ("YYYY-MM-DD"), for the preview. */
  startsOn: string;
  className?: string;
}) {
  const dates = value.weekdays.length > 0 ? occurrenceDates(startsOn, value) : [];
  const toggle = (day: number) =>
    onChange({
      ...value,
      weekdays: value.weekdays.includes(day) ? value.weekdays.filter((d) => d !== day) : [...value.weekdays, day],
    });

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div role="group" aria-label="Days of the week" className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => {
          const on = value.weekdays.includes(w.day);
          return (
            <button
              key={w.day}
              type="button"
              aria-pressed={on}
              aria-label={w.short}
              title={w.short}
              onClick={() => toggle(w.day)}
              className={cn(
                "flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                on ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-foreground/[0.04]",
              )}
            >
              <span className="sm:hidden">{w.letter}</span>
              <span className="hidden sm:inline">{w.short}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">For the next</span>
        <div role="radiogroup" aria-label="How many weeks" className="inline-flex rounded-lg border bg-card p-0.5">
          {REPEAT_WEEKS.map((w) => (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={value.weeks === w}
              onClick={() => onChange({ ...value, weeks: w })}
              className={cn(
                "h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                value.weeks === w ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/[0.04]",
              )}
            >
              {w} weeks
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {dates.length === 0
          ? "Pick at least one day."
          : `↻ ${repeatLabel(value.weekdays)}: ${dates.length} idea${dates.length === 1 ? "" : "s"}, ${shortDate(dates[0])} – ${shortDate(dates[dates.length - 1])}`}
      </p>
    </div>
  );
}
