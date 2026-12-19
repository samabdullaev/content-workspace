import { z } from "zod";

// Shapes Autopilot stores as JSON (brand_autopilot.last_summary, market_signals.items/sources).
// Pure module (no server-only): the Home and Settings cards parse the same shapes they display.

export const SIGNAL_KINDS = ["news", "event", "holiday", "trend", "platform"] as const;
export type SignalKind = (typeof SIGNAL_KINDS)[number];

export const SIGNAL_KIND_LABELS: Record<SignalKind, string> = {
  news: "News",
  event: "Event",
  holiday: "Holiday",
  trend: "Trend",
  platform: "Platform",
};

export const signalItemSchema = z.object({
  kind: z.enum(SIGNAL_KINDS),
  title: z.string(),
  /** YYYY-MM-DD when it happens or peaks; "" when ongoing. */
  date: z.string(),
  why_it_matters: z.string(),
  post_idea: z.string(),
  /** evidence = cites a web result the search actually returned; otherwise assumption. */
  basis: z.enum(["evidence", "assumption"]),
  source_urls: z.array(z.string()),
});
export type SignalItem = z.infer<typeof signalItemSchema>;

export const signalSourceSchema = z.object({ title: z.string(), url: z.string() });
export type SignalSource = z.infer<typeof signalSourceSchema>;

export const signalsRowSchema = z.object({
  week: z.string(),
  created_at: z.string(),
  items: z.array(signalItemSchema),
  sources: z.array(signalSourceSchema),
});
export type SignalsRow = z.infer<typeof signalsRowSchema>;

export const autopilotSummarySchema = z.object({
  ran_at: z.string(),
  /** Monday of the run's week (brand time). */
  week: z.string(),
  /** False when a step was left for the next hourly call (time or budget); counts then add up across calls. */
  complete: z.boolean(),
  results_logged: z.number(),
  research_refreshed: z.boolean(),
  opportunities: z.number(),
  top_opportunity: z.object({ title: z.string(), why: z.string() }).nullable(),
  ideas_planned: z.number(),
  drafts_written: z.number(),
  rules_proposed: z.number(),
  /** Posts due in the next 7 days with drafts waiting for a pick, counted at the end of the run. */
  ready_for_you: z.number(),
  actions_used: z.number(),
  /** Estimated from logged tokens and web searches; approximate. */
  cost_usd: z.number(),
  notes: z.array(z.string()),
  /** When the charged run began; free continuations only count within a bounded window of it. */
  charged_at: z.string().optional(),
  /** How many uncharged continuations followed the charged run. */
  continuations: z.number().optional(),
});
export type AutopilotSummary = z.infer<typeof autopilotSummarySchema>;

export function parseSummary(value: unknown): AutopilotSummary | null {
  const parsed = autopilotSummarySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function parseSignals(value: unknown): SignalsRow | null {
  const parsed = signalsRowSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** "2026-12-21" + 3 → "2026-12-24" (calendar days, no time zone involved). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing the date. */
export function weekStart(isoDate: string): string {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(isoDate, day === 0 ? -6 : 1 - day);
}

/** 0 = Sunday … 6 = Saturday, same as channel_slots.weekday. */
export function weekday(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay();
}
