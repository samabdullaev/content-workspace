import "server-only";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { dayOf, monthBounds, monthTarget, shiftMonth } from "../plan/plan-rules";

/** UTC instant of 00:00 brand time on the given day. */
function brandMidnightUtc(iso: string) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString();
}

export type MonthPlanStats = {
  /** Dated posts in the month, scheduled ones on their send day (same rule as Plan's "X of Y planned"). */
  planned: number;
  /** Sum of active pillars' per_month. 0 = no goal set. */
  target: number;
  /** Active rules from edits or results, created in the month. */
  rulesLearned: number;
};

// The month numbers Results shows above the post results (they used to sit on Home as "This month").
export async function loadMonthPlanStats(projectId: string, month: string): Promise<MonthPlanStats> {
  const supabase = await createClient();
  const { start, end } = monthBounds(month);
  const nextStart = `${shiftMonth(month, 1)}-01`;
  const [items, rubrics, learned] = await Promise.all([
    supabase
      .from("content_items")
      .select("status, planned_for, scheduled_at")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .neq("status", "archived")
      .or(
        `and(planned_for.gte.${start},planned_for.lte.${end}),and(status.eq.scheduled,scheduled_at.gte."${brandMidnightUtc(start)}",scheduled_at.lt."${brandMidnightUtc(nextStart)}")`,
      ),
    supabase.from("rubrics").select("id, name, color, per_month, active, channel_id").eq("project_id", projectId),
    supabase
      .from("brand_rules")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId)
      .eq("status", "active")
      .in("source", ["edit", "results"])
      .gte("created_at", brandMidnightUtc(start))
      .lt("created_at", brandMidnightUtc(nextStart)),
  ]);
  for (const res of [items, rubrics, learned]) if (res.error) throw new Error(res.error.message);
  return {
    planned: items.data!.filter((i) => {
      const day = dayOf(i);
      return day !== null && day >= start && day <= end;
    }).length,
    target: monthTarget(rubrics.data!),
    rulesLearned: learned.count ?? 0,
  };
}
