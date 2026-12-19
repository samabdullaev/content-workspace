"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { proposeMonth } from "../plan/actions";
import { monthBounds, shiftMonth } from "../plan/plan-rules";
import { runAutopilotNow, updateAutopilot } from "../settings/autopilot-actions";

// Setup's last step, "Plan your first month": one click plans the month with AI (Plan's own action) and starts
// Autopilot right away through "Run now" (request_autopilot_run sets next_run_at = now and calls the cron route),
// so a new brand's first run happens after setup, not hours later. Credits and the plan are checked by those paths.

/** With fewer days than this left, the first month is next month (a 5-day plan isn't a month). */
const MIN_DAYS_LEFT = 10;

export type MonthPlanResult = {
  error?: string;
  planned?: number;
  month?: string;
  autopilot?: { started: boolean; message: string };
};

/** The month the first plan covers: this one, or the next when this one is nearly over. */
function firstMonth(today: string) {
  const month = today.slice(0, 7);
  const { end } = monthBounds(month);
  const daysLeft = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) + 1;
  return daysLeft < MIN_DAYS_LEFT ? shiftMonth(month, 1) : month;
}

async function startAutopilot(projectId: string): Promise<{ started: boolean; message: string }> {
  const supabase = await createClient();
  const t = await getT();
  const [settings, cadence] = await Promise.all([
    supabase.from("brand_autopilot").select("enabled").eq("project_id", projectId).maybeSingle(),
    supabase.rpc("project_autopilot_every_days", { p_project_id: projectId }),
  ]);
  if (settings.error) return { started: false, message: settings.error.message };
  if (cadence.error) return { started: false, message: cadence.error.message };
  // Free plan: Autopilot isn't included (guard_autopilot_plan). Say so instead of failing.
  if (cadence.data === null) return { started: false, message: t("Autopilot isn't included in the Free plan. See Plan & credits to turn it on.") };
  if (!settings.data?.enabled) {
    const on = await updateAutopilot(projectId, { enabled: true });
    if (on.error) return { started: false, message: on.error };
  }
  const run = await runAutopilotNow(projectId);
  if (run.error) return { started: false, message: run.error };
  return {
    started: true,
    message:
      cadence.data === 7
        ? t("Autopilot is running now: it drafts the posts due this week, then runs every week.")
        : t("Autopilot is running now: it drafts the posts due this week, then runs every {days} days.", { days: cadence.data }),
  };
}

export async function planFirstMonth(projectId: string): Promise<MonthPlanResult> {
  if (!z.uuid().safeParse(projectId).success) return { error: (await getT())("Brand not found.") };
  const month = firstMonth(brandToday());
  // proposeMonth checks the session, the brand brain, pillars and AI credits; RLS guards the writes.
  const plan = await proposeMonth(projectId, month);
  if (plan.error) return { error: plan.error };
  const autopilot = await startAutopilot(projectId);
  revalidatePath(`/projects/${projectId}/start`);
  return { planned: "count" in plan ? plan.count : 0, month, autopilot };
}

/**
 * The same plan, started after the response: setup calls this when the first post is approved, so "Your first month"
 * is usually done by the time the founder gets there (planning takes ~30 s). The step shows progress until then.
 */
export async function planFirstMonthLater(projectId: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(projectId).success) return { error: "Brand not found." };
  const supabase = await createClient();
  const [project, autopilot] = await Promise.all([
    supabase.from("projects").select("month_planned_at").eq("id", projectId).single(),
    supabase.from("brand_autopilot").select("last_run_at").eq("project_id", projectId).maybeSingle(),
  ]);
  if (project.error) return { error: project.error.message };
  // Already planned (same test as the setup check): nothing to start.
  if (project.data.month_planned_at || autopilot.data?.last_run_at) return {};
  after(async () => {
    try {
      const result = await planFirstMonth(projectId);
      if (result.error) console.error("start: background month plan failed", result.error);
    } catch (error) {
      console.error("start: background month plan failed", error);
    }
  });
  return {};
}
