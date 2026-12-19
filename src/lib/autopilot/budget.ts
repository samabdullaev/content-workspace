import "server-only";
import { AI_MODEL, type Payer } from "@/lib/ai/client";
import { PER_WEB_SEARCH_USD, usageCostUsd } from "@/lib/ai/models";
import { createAdminClient } from "@/lib/supabase/admin";

// Each run is charged to the brand owner's monthly credits (chargeRun, below). Its calls also pass a system budget
// (safety cap), never the user's daily 60: each call reserves one action in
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

/**
 * Estimated cost of the autopilot calls logged since `since`, plus the web searches the run counted.
 * Priced per row by model, cache reads/writes and batch (src/lib/ai/models.ts). A batch's tokens are filled in
 * when a later run collects it, so they show up in that week's totals only if collected within the same run.
 */
export async function estimateCost(projectId: string, since: string, webSearches: number): Promise<{ actions: number; usd: number }> {
  const { data, error } = await createAdminClient()
    .from("ai_usage")
    .select("model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, batch")
    .eq("project_id", projectId)
    .like("action", "autopilot_%")
    .gte("created_at", since);
  if (error) throw new Error(error.message);
  const usd = data.reduce((sum, r) => sum + usageCostUsd(r), 0) + webSearches * PER_WEB_SEARCH_USD;
  return { actions: data.length, usd: Math.round(usd * 1000) / 1000 };
}

export type RunCharge =
  | { ok: true; everyDays: number }
  | { ok: false; reason: "out_of_credits" | "not_in_plan"; message: string };

/**
 * A run is paid from the brand owner's monthly credits (6, ai_credit_weights 'autopilot'), and its cadence
 * follows the owner's plan. charge = false (a partial run continuing) only reads the cadence.
 * The per-call system caps above still apply on top.
 */
export async function chargeRun(projectId: string, charge: boolean): Promise<RunCharge> {
  const { data, error } = await createAdminClient().rpc("charge_autopilot_run", { p_project_id: projectId, p_charge: charge });
  if (error) {
    if (error.hint === "out_of_credits") return { ok: false, reason: "out_of_credits", message: error.message };
    if (error.hint === "autopilot_not_in_plan") return { ok: false, reason: "not_in_plan", message: error.message };
    throw new Error(`charge_autopilot_run failed: ${error.message}`);
  }
  return { ok: true, everyDays: data };
}
