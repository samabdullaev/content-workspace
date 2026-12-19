// Plan-ahead arithmetic (pure, unit-tested in tests/autopilot.test.mjs). Code decides how many posts and
// which days; the model only writes the ideas.

export const AHEAD_DAYS = 14;
/** Look back this far too, so a rubric that posted last week isn't over-planned. Back + ahead ≈ one month. */
export const BACK_DAYS = 15;
/** Hard cap per run. */
export const MAX_IDEAS = 10;

/** How many posts a rubric still needs in the next 14 days, given what's planned or posted around today. */
export function rubricNeed(perMonth: number, alreadyAround: number): number {
  const monthly = Math.round((perMonth * (BACK_DAYS + AHEAD_DAYS)) / 30);
  const perWindow = Math.max(1, Math.round((perMonth * AHEAD_DAYS) / 30));
  return Math.max(0, Math.min(monthly - alreadyAround, perWindow));
}

/** Evenly spread `n` picks over the candidate days. */
export function spread<T>(candidates: T[], n: number): T[] {
  if (n <= 0 || candidates.length === 0) return [];
  if (n >= candidates.length) return candidates;
  return Array.from({ length: n }, (_, k) => candidates[Math.floor(((k + 0.5) * candidates.length) / n)]);
}

