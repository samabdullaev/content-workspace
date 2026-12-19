import { FlameIcon } from "lucide-react";
import type { WeeklyStreak } from "@/lib/streak";
import { cn } from "@/lib/utils";

/**
 * "4 weeks on rhythm" chip for the Results header. Server- or client-renderable; pass loadWeeklyStreak(projectId).
 * Renders nothing when the brand has no publishing goal (no active rubrics).
 */
export function StreakChip({ streak, className }: { streak: WeeklyStreak; className?: string }) {
  if (streak.target === 0) return null;
  const left = Math.max(streak.target - streak.thisWeek, 0);
  const label =
    streak.weeks > 0 ? `${streak.weeks} week${streak.weeks === 1 ? "" : "s"} on rhythm` : "Start a rhythm this week";
  const detail = left === 0 ? "This week's target is met" : `${left} more post${left === 1 ? "" : "s"} this week to keep the rhythm`;
  return (
    <span
      title={`${detail} (target ${streak.target} a week, from your rubrics)`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs font-medium",
        streak.weeks > 0 ? "border-[#ffd3bf] text-[#b23d0c]" : "text-muted-foreground",
        className,
      )}
    >
      <FlameIcon className="size-3.5" aria-hidden="true" />
      {label}
      <span className="font-normal text-muted-foreground">
        · {streak.thisWeek}/{streak.target} this week
      </span>
    </span>
  );
}
