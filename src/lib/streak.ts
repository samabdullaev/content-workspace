// Weekly rhythm streak: consecutive weeks (Monday to Sunday, brand time) in which published posts
// reached the weekly target. Derived at query time from published_at and active rubrics' per_month;
// nothing is stored. Spec: docs/research/product/features-ai-writing.md #8.
// Self-contained (no imports), so `node --test` can run it directly.

export type WeeklyStreak = {
  /** Consecutive weeks on target, counting this week only once it's met. */
  weeks: number;
  /** Posts per week needed: active rubrics' per_month spread over 52/12 weeks, at least 1. 0 = no goal set. */
  target: number;
  /** Posts published so far this week. */
  thisWeek: number;
};

const DAY_MS = 86_400_000;
const WEEKS_PER_MONTH = 52 / 12;

/** Monday 00:00 (brand time) of the week holding `time`, as a day number. */
function weekKey(time: number, utcOffsetHours: number) {
  const day = Math.floor((time + utcOffsetHours * 3_600_000) / DAY_MS);
  // Day 0 (1 Jan 1970) was a Thursday; shift so weeks start on Monday.
  return day - ((day + 3) % 7);
}

export function weeklyTarget(perMonthTotal: number) {
  if (perMonthTotal <= 0) return 0;
  return Math.max(1, Math.round(perMonthTotal / WEEKS_PER_MONTH));
}

export function computeWeeklyStreak({
  publishedAt,
  perMonthTotal,
  now,
  utcOffsetHours,
}: {
  publishedAt: readonly string[];
  perMonthTotal: number;
  now: Date;
  utcOffsetHours: number;
}): WeeklyStreak {
  const target = weeklyTarget(perMonthTotal);
  const counts = new Map<number, number>();
  for (const at of publishedAt) {
    const time = Date.parse(at);
    if (Number.isNaN(time) || time > now.getTime()) continue;
    const key = weekKey(time, utcOffsetHours);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const current = weekKey(now.getTime(), utcOffsetHours);
  const thisWeek = counts.get(current) ?? 0;
  if (target === 0) return { weeks: 0, target, thisWeek };

  // This week still counts as "in progress": a streak only breaks when a finished week missed.
  let weeks = thisWeek >= target ? 1 : 0;
  for (let key = current - 7; (counts.get(key) ?? 0) >= target; key -= 7) weeks += 1;
  return { weeks, target, thisWeek };
}

/**
 * When each idea first went out: an idea (a top-level post) counts as published once any of its versions
 * (itself or a per-channel child, parent_id) is published, and it counts once. Results, the streak and the
 * brand cards all use this, so "published" means the same everywhere.
 */
export function firstPublishedPerIdea(rows: { id: string; parent_id: string | null; published_at: string | null }[]) {
  const first = new Map<string, string>();
  for (const r of rows) {
    if (!r.published_at) continue;
    const idea = r.parent_id ?? r.id;
    const seen = first.get(idea);
    if (!seen || r.published_at < seen) first.set(idea, r.published_at);
  }
  return [...first.values()];
}
