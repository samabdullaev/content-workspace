import "server-only";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { countReadyForReview } from "./ready";
import { parseSignals, parseSummary, weekStart, type AutopilotSummary, type SignalsRow } from "./types";

export type AutopilotStatus = {
  enabled: boolean;
  weeklyBudget: number;
  /** Days between runs on the brand owner's plan; null when the plan has no Autopilot (Free). */
  everyDays: number | null;
  lastRunAt: string | null;
  nextRunAt: string | null;
  running: boolean;
  summary: AutopilotSummary | null;
  /** This week's opportunities, or last week's while this week's scan hasn't run yet. */
  signals: SignalsRow | null;
  signalsThisWeek: boolean;
  ready: number;
  onboarded: boolean;
};

/** What Plan and Settings → Autopilot show, read with the signed-in user's session (members can read). */
export async function loadAutopilotStatus(projectId: string): Promise<AutopilotStatus> {
  const supabase = await createClient();
  const week = weekStart(brandToday());
  const [settings, signals, profile, ready, cadence] = await Promise.all([
    supabase.from("brand_autopilot").select("*").eq("project_id", projectId).maybeSingle(),
    supabase
      .from("market_signals")
      .select("week, created_at, items, sources")
      .eq("project_id", projectId)
      .order("week", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
    countReadyForReview(supabase, projectId),
    supabase.rpc("project_autopilot_every_days", { p_project_id: projectId }),
  ]);
  for (const r of [settings, signals, profile, cadence]) if (r.error) throw new Error(r.error.message);
  const s = settings.data;
  const parsedSignals = parseSignals(signals.data);
  return {
    enabled: s?.enabled ?? false,
    weeklyBudget: s?.weekly_budget_actions ?? 0,
    everyDays: cadence.data,
    lastRunAt: s?.last_run_at ?? null,
    nextRunAt: s?.next_run_at ?? null,
    running: Boolean(s?.running_since && Date.parse(s.running_since) > Date.now() - 10 * 60_000),
    summary: parseSummary(s?.last_summary),
    signals: parsedSignals,
    signalsThisWeek: parsedSignals?.week === week,
    ready,
    onboarded: Boolean(profile.data?.onboarding_path),
  };
}
