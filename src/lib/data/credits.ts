import "server-only";
import { cacheLife } from "next/cache";
import { PLAN_IDS, myPlanSchema, summariseUsage, type MyPlan, type PlanId, type UsageByAction } from "@/lib/credits";
import { createAnonClient } from "@/lib/supabase/anon";
import type { Db } from "@/lib/supabase/admin";
import { z } from "zod";

// Plan and credit reads. Shapes and labels: src/lib/credits.ts.

/** The signed-in user's plan, credits used this month and brands owned (my_plan(): own row only). */
export async function loadMyPlan(supabase: Db): Promise<MyPlan> {
  const { data, error } = await supabase.rpc("my_plan");
  if (error) throw new Error(`my_plan failed: ${error.message}`);
  return myPlanSchema.parse(data);
}

/** This month's credits by action. RLS: ai_usage_select returns only the user's own rows. */
export async function loadUsageThisMonth(supabase: Db, userId: string, resetsAt: string): Promise<UsageByAction[]> {
  const reset = new Date(resetsAt);
  const since = new Date(Date.UTC(reset.getUTCFullYear(), reset.getUTCMonth() - 1, 1)).toISOString();
  const { data, error } = await supabase.from("ai_usage").select("action, credits").eq("user_id", userId).gte("created_at", since);
  if (error) throw new Error(error.message);
  // Zero-credit rows are internal parts of a bigger action (e.g. the web searches inside market research).
  return summariseUsage(data).filter((row) => row.credits > 0);
}

export type PlanLimits = { id: PlanId; monthlyCredits: number; maxBrands: number; autopilotEveryDays: number | null };
export type CreditWeight = { action: string; credits: number };

/** Plan limits and credit weights (public tables), for the landing pricing and the plan page. */
export async function loadPlanTable(): Promise<{ plans: PlanLimits[]; weights: CreditWeight[] }> {
  "use cache";
  cacheLife("hours");
  const supabase = createAnonClient();
  const [plans, weights] = await Promise.all([
    supabase.from("plans").select("id, monthly_credits, max_brands, autopilot_every_days").order("sort"),
    supabase.from("ai_credit_weights").select("action, credits").order("credits", { ascending: false }),
  ]);
  if (plans.error) throw new Error(plans.error.message);
  if (weights.error) throw new Error(weights.error.message);
  return {
    plans: plans.data.map((p) => ({
      id: z.enum(PLAN_IDS).parse(p.id),
      monthlyCredits: p.monthly_credits,
      maxBrands: p.max_brands,
      autopilotEveryDays: p.autopilot_every_days,
    })),
    weights: weights.data,
  };
}
