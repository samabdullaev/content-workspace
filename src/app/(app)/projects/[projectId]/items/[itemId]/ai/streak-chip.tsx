import { FlameIcon } from "lucide-react";
import { makeT, type T } from "@/lib/i18n/translate";
import type { WeeklyStreak } from "@/lib/streak";
import { cn } from "@/lib/utils";

/**
 * "4 weeks on rhythm" chip for the Results header. Server- or client-renderable; pass loadWeeklyStreak(projectId).
 * Renders nothing when the brand has no publishing goal (no active rubrics).
 */
const EN = makeT("en");

/** Not a client component, so the UI language comes in as `t` (getT() in the page); English without it. */
export function StreakChip({ streak, className, t = EN }: { streak: WeeklyStreak; className?: string; t?: T }) {
  if (streak.target === 0) return null;
  const left = Math.max(streak.target - streak.thisWeek, 0);
  const label =
    streak.weeks > 0
      ? t(streak.weeks === 1 ? "{count} week on rhythm" : "{count} weeks on rhythm", { count: streak.weeks })
      : t("Start a rhythm this week");
  const detail =
    left === 0
      ? t("This week's target is met")
      : t(left === 1 ? "{count} more post this week to keep the rhythm" : "{count} more posts this week to keep the rhythm", { count: left });
  return (
    <span
      title={t("{detail} (target {target} a week, from your rubrics)", { detail, target: streak.target })}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs font-medium",
        streak.weeks > 0 ? "border-[#ffd3bf] text-[#b23d0c]" : "text-muted-foreground",
        className,
      )}
    >
      <FlameIcon className="size-3.5" aria-hidden="true" />
      {label}
      <span className="font-normal text-muted-foreground">
        · {t("{done}/{target} this week", { done: streak.thisWeek, target: streak.target })}
      </span>
    </span>
  );
}
