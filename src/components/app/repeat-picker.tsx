"use client";

import { useLocale, useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import {
  fitWeeks,
  occurrenceDates,
  REPEAT_EVERY,
  REPEAT_KINDS,
  ruleLabel,
  shortDate,
  WEEKDAYS,
  weekdayOf,
  type RepeatEvery,
  type RepeatRule,
} from "@/lib/recurrence";

const KIND_SHORT: Record<RepeatEvery, string> = { day: "Day", week: "Week", two_weeks: "2 weeks", thirty_days: "30 days" };

const segment = (on: boolean) =>
  cn(
    "h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium whitespace-nowrap tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    on ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/[0.04]",
  );

/**
 * Repeat rule: every day / week / 2 weeks / 30 days, weekday toggles for the weekly kinds, how far ahead,
 * and a one-line preview of what will be created. Used by the composer and the editor's Repeat popover.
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
  const t = useT();
  const locale = useLocale();
  const every = value.every ?? "week";
  const kind = REPEAT_KINDS[every];
  const ready = !kind.usesWeekdays || value.weekdays.length > 0;
  const dates = ready ? occurrenceDates(startsOn, value) : [];
  const toggle = (day: number) =>
    onChange({
      ...value,
      weekdays: value.weekdays.includes(day) ? value.weekdays.filter((d) => d !== day) : [...value.weekdays, day],
    });
  const pickKind = (next: RepeatEvery) =>
    onChange({
      every: next,
      // Switching to a weekly kind with no day picked starts from the first day's weekday.
      weekdays: REPEAT_KINDS[next].usesWeekdays && value.weekdays.length === 0 ? [weekdayOf(startsOn)] : value.weekdays,
      weeks: fitWeeks(next, value.weeks),
    });

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">{t("Every")}</span>
        <div role="radiogroup" aria-label={t("Repeat every")} className="inline-flex flex-wrap rounded-lg border bg-card p-0.5">
          {REPEAT_EVERY.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={every === k} aria-label={t(REPEAT_KINDS[k].label)} onClick={() => pickKind(k)} className={segment(every === k)}>
              {t(KIND_SHORT[k])}
            </button>
          ))}
        </div>
      </div>
      {kind.usesWeekdays ? (
        <div role="group" aria-label={t("Days of the week")} className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((w) => {
            const on = value.weekdays.includes(w.day);
            return (
              <button
                key={w.day}
                type="button"
                aria-pressed={on}
                aria-label={t(w.short)}
                title={t(w.short)}
                onClick={() => toggle(w.day)}
                className={cn(
                  "flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  on ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-foreground/[0.04]",
                )}
              >
                <span className="sm:hidden">{locale === "en" ? w.letter : t(w.short)}</span>
                <span className="hidden sm:inline">{t(w.short)}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">{t("For the next")}</span>
        <div role="radiogroup" aria-label={t("How long")} className="inline-flex rounded-lg border bg-card p-0.5">
          {kind.horizons.map((h) => (
            <button key={h.weeks} type="button" role="radio" aria-checked={value.weeks === h.weeks} onClick={() => onChange({ ...value, weeks: h.weeks })} className={segment(value.weeks === h.weeks)}>
              {t(h.label)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {dates.length === 0
          ? t("Pick at least one day.")
          : `↻ ${t(dates.length === 1 ? "{rule}: {count} post, {from} – {to}" : "{rule}: {count} posts, {from} – {to}", {
              rule: ruleLabel(value),
              count: dates.length,
              from: shortDate(dates[0]),
              to: shortDate(dates[dates.length - 1]),
            })}`}
      </p>
    </div>
  );
}
