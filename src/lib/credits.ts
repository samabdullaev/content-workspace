import { z } from "zod";

// Plans and AI credits: shapes, labels and formatting. Pure (no server-only): the sidebar meter is a client
// component. Numbers (credits a month, brands, cadence, weights) live in the database only:
// public.plans, public.ai_credit_weights, ai_usage.credits (supabase/migrations/*_plans_credits.sql).
// Server loaders: src/lib/data/credits.ts.

export const PLAN_IDS = ["free", "creator", "team"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

/** my_plan() as returned by the database. */
export const myPlanSchema = z.object({
  plan: z.enum(PLAN_IDS),
  beta_until: z.string().nullable(),
  monthly_credits: z.number(),
  credits_used: z.number(),
  resets_at: z.string(),
  max_brands: z.number(),
  brands_owned: z.number(),
  autopilot_every_days: z.number().nullable(),
});
export type MyPlan = z.infer<typeof myPlanSchema>;

/** What the sidebar meter needs. */
export type CreditsMeter = { left: number; total: number; resetsAt: string };

export function toMeter(p: MyPlan): CreditsMeter {
  return { left: Math.max(p.monthly_credits - p.credits_used, 0), total: p.monthly_credits, resetsAt: p.resets_at };
}

/** True while the free beta runs (beta_until is the last day, inclusive). */
export function inBeta(p: Pick<MyPlan, "beta_until">, now: Date = new Date()): boolean {
  return p.beta_until !== null && now.toISOString().slice(0, 10) <= p.beta_until;
}

/** "1 Jan": credits reset at 00:00 UTC on the 1st. */
export function formatResetDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** "31 Jan 2027" for beta_until (a date, no time). */
export function formatDay(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** "212 of 300 credits left · resets 1 Jan" */
export function meterLabel(m: CreditsMeter): string {
  return `${m.left} of ${m.total} credits left · resets ${formatResetDay(m.resetsAt)}`;
}

export function autopilotLabel(everyDays: number | null): string {
  if (everyDays === null) return "Off";
  if (everyDays === 7) return "Weekly";
  if (everyDays === 14) return "Every 2 weeks";
  return `Every ${everyDays} days`;
}

/** Names of AI actions (ai_usage.action) for the usage table. Unknown actions show their raw name. */
export const ACTION_LABELS: Record<string, string> = {
  draft_options: "Drafts (3 options)",
  rewrite: "Rewrite",
  hooks: "Hooks",
  check: "Check with brain",
  adapt: "Adapt to another channel",
  voice_test: "Voice test",
  first_post_ideas: "First-post ideas",
  suggest_rubrics: "Rubric suggestions",
  campaign_chain: "Campaign chain",
  rule_from_edit: "Rule from an edit",
  results_review: "What worked review",
  plan_month: "Plan a month",
  brand_onboarding: "Brand onboarding",
  history_learn: "Learn from post history",
  voice_options: "Voice options",
  market_research: "Market research (+web)",
  market_research_web: "Market research web searches",
  history_website: "Website read",
  autopilot: "Autopilot run",
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replaceAll("_", " ");
}

export type UsageRow = { action: string; credits: number };
export type UsageByAction = { action: string; label: string; count: number; credits: number };

/** This month's ai_usage rows → one line per action, most credits first. */
export function summariseUsage(rows: UsageRow[]): UsageByAction[] {
  const byAction = new Map<string, UsageByAction>();
  for (const r of rows) {
    const line = byAction.get(r.action) ?? { action: r.action, label: actionLabel(r.action), count: 0, credits: 0 };
    line.count += 1;
    line.credits += r.credits;
    byAction.set(r.action, line);
  }
  return [...byAction.values()].sort((a, b) => b.credits - a.credits || b.count - a.count);
}
