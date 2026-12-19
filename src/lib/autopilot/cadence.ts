import type { AutopilotSummary } from "./types";

// Autopilot cadence and run charging, pure (no server-only) so tests import it.
// The cadence per plan lives in the database (plans.autopilot_every_days); the charge is one 'autopilot'
// ai_usage row (ai_credit_weights) written by charge_autopilot_run().

/**
 * A run cut short (time or budget) is retried within the hour and continues the same run,
 * so it isn't charged again. Any other run is a new one and costs credits.
 */
/** A partial run can continue without a new charge, but only within 26h of the charged run and at most 30 times. */
export const CONTINUATION_WINDOW_MS = 26 * 3_600_000;
export const MAX_CONTINUATIONS = 30;

export function isContinuation(prev: AutopilotSummary | null, now: number = Date.now()): boolean {
  if (prev === null || prev.complete || !prev.charged_at) return false;
  const since = now - Date.parse(prev.charged_at);
  return since >= 0 && since < CONTINUATION_WINDOW_MS && (prev.continuations ?? 0) < MAX_CONTINUATIONS;
}

/** When the next run is due: the plan's cadence after a complete run, an hour after a partial one. */
export function nextRunAt(now: number, complete: boolean, everyDays: number, retryPartialMs: number): Date {
  return new Date(now + (complete ? everyDays * 86_400_000 : retryPartialMs));
}

/** Credits reset on the 1st (UTC); an out-of-credits brand waits until then. */
export function nextMonthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

/** "Out of credits" report for a run that didn't start; the rest of the card shows nothing new. */
export function skippedSummary(now: Date, week: string, note: string, ready: number): AutopilotSummary {
  return {
    ran_at: now.toISOString(),
    week,
    complete: true,
    results_logged: 0,
    research_refreshed: false,
    opportunities: 0,
    top_opportunity: null,
    ideas_planned: 0,
    drafts_written: 0,
    rules_proposed: 0,
    ready_for_you: ready,
    actions_used: 0,
    cost_usd: 0,
    notes: [note],
  };
}

