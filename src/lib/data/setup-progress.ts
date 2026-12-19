import "server-only";
import { createClient } from "@/lib/supabase/server";
import { setupChecks, type SetupCheck, type SetupFacts } from "@/lib/setup-checks";

export type SetupProgress = { done: number; total: number };
export type SetupStep = SetupCheck;

/** The facts setupChecks needs, as cheap head-count queries. Shared with the guided setup's own loader. */
export async function loadSetupFacts(projectId: string): Promise<SetupFacts> {
  const supabase = await createClient();
  const items = () => supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  const [brand, waiting, pillars, reviewed, approved, project, autopilot] = await Promise.all([
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
    supabase
      .from("brand_rules")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId)
      .eq("source", "onboarding")
      .eq("status", "proposed"),
    supabase.from("rubrics").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("active", true),
    items().eq("is_suggestion", false).in("status", ["in_review", "approved", "scheduled", "published"]),
    items().eq("is_suggestion", false).in("status", ["approved", "scheduled", "published"]),
    supabase.from("projects").select("month_planned_at").eq("id", projectId).single(),
    supabase.from("brand_autopilot").select("last_run_at").eq("project_id", projectId).maybeSingle(),
  ]);
  for (const res of [brand, waiting, pillars, reviewed, approved, project, autopilot]) if (res.error) throw new Error(res.error.message);
  return {
    brainBuilt: Boolean(brand.data?.onboarding_path),
    onboardingRulesWaiting: waiting.count ?? 0,
    pillars: pillars.count ?? 0,
    reviewed: reviewed.count ?? 0,
    approved: approved.count ?? 0,
    monthPlanned: Boolean(project.data?.month_planned_at),
    autopilotHasRun: Boolean(autopilot.data?.last_run_at),
  };
}

/**
 * The setup checks (src/lib/setup-checks.ts) for owners and editors; null for reviewers (setup is for people who
 * can edit). The sidebar's "Finish setup" and Plan's "Next step" card both read this, and /start uses the same checks.
 */
export async function loadSetupSteps(projectId: string, userId: string): Promise<SetupStep[] | null> {
  const supabase = await createClient();
  const membership = await supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
  if (membership.error) throw new Error(membership.error.message);
  const role = membership.data?.role;
  if (role !== "owner" && role !== "editor") return null;
  return setupChecks(await loadSetupFacts(projectId));
}

/** The sidebar's counter. Null for reviewers and once every step is done, so the link disappears by itself. */
export async function loadSetupProgress(projectId: string, userId: string): Promise<SetupProgress | null> {
  const steps = await loadSetupSteps(projectId, userId);
  if (!steps) return null;
  const done = steps.filter((s) => s.done).length;
  return done === steps.length ? null : { done, total: steps.length };
}
