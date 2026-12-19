import "server-only";
import { AI_MODEL, type Payer } from "@/lib/ai/client";
import { createAdminClient } from "@/lib/supabase/admin";

// Autopilot pays from a system budget, never from a user's daily 60: each call reserves one action in
// ai_usage with no user, named autopilot_<action> (reserve_autopilot_usage in the autopilot migration).

/** Default weekly budget per brand (brand_autopilot.weekly_budget_actions default). ≈ $1–3 a week. */
export const DEFAULT_WEEKLY_ACTIONS = 12;
/** Safety net across all brands per UTC day, whatever the per-brand budgets add up to. */
export const GLOBAL_DAILY_ACTIONS = 400;

/** The budget ran out mid-run: the step stops and the rest waits for next week (or the next call). */
export class AutopilotBudgetError extends Error {}

export function autopilotPayer(projectId: string, weeklyLimit: number): Payer {
  return {
    reserve: async (action: string) => {
      const { data, error } = await createAdminClient().rpc("reserve_autopilot_usage", {
        p_project_id: projectId,
        p_action: `autopilot_${action}`,
        p_model: AI_MODEL,
        p_weekly_limit: weeklyLimit,
        p_global_daily_limit: GLOBAL_DAILY_ACTIONS,
      });
      if (error) {
        if (error.message.includes("autopilot_budget_reached")) throw new AutopilotBudgetError("This brand's weekly Autopilot budget is used up.");
        if (error.message.includes("autopilot_global_limit_reached")) throw new AutopilotBudgetError("Autopilot's daily limit across all brands is reached.");
        throw new Error(`reserve_autopilot_usage failed: ${error.message}`);
      }
      return data;
    },
  };
}

/** Actions this brand's Autopilot used in the last 7 days (the same window the budget checks). */
export async function actionsUsedThisWeek(projectId: string): Promise<number> {
  const { count, error } = await createAdminClient()
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId)
    .like("action", "autopilot_%")
    .gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString());
  if (error) throw new Error(error.message);
  return count ?? 0;
}

// Claude Opus 5.5 list prices (USD per million tokens) and web search (per search), for the run report only.
const INPUT_PER_MTOK = 4;
const OUTPUT_PER_MTOK = 20;
const PER_WEB_SEARCH = 0.01;

/** Estimated cost of the autopilot calls logged since `since`, plus the web searches the run counted. */
export async function estimateCost(projectId: string, since: string, webSearches: number): Promise<{ actions: number; usd: number }> {
  const { data, error } = await createAdminClient()
    .from("ai_usage")
    .select("input_tokens, output_tokens")
    .eq("project_id", projectId)
    .like("action", "autopilot_%")
    .gte("created_at", since);
  if (error) throw new Error(error.message);
  const input = data.reduce((sum, r) => sum + r.input_tokens, 0);
  const output = data.reduce((sum, r) => sum + r.output_tokens, 0);
  const usd = (input * INPUT_PER_MTOK + output * OUTPUT_PER_MTOK) / 1_000_000 + webSearches * PER_WEB_SEARCH;
  return { actions: data.length, usd: Math.round(usd * 1000) / 1000 };
}
