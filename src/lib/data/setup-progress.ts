import "server-only";
import { createClient } from "@/lib/supabase/server";

export type SetupProgress = { done: number; total: number };

/**
 * The sidebar's "Finish setup · 3/6" counter. Same six checks as Home's setup card
 * (`home/data.ts` buildSteps): brand brain, channels, Telegram connected, pillars, first post published,
 * first results logged. Cheap head-count queries only. Returns null for reviewers (setup is for owners
 * and editors) and once every step is done, so the link disappears by itself.
 * TODO: have Home's buildSteps read these same checks so the six steps live in one place.
 */
export async function loadSetupProgress(projectId: string, userId: string): Promise<SetupProgress | null> {
  const supabase = await createClient();
  const [membership, brand, channels, rubrics, published, metrics] = await Promise.all([
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
    supabase.from("channels").select("platform, external_id").eq("project_id", projectId),
    supabase.from("rubrics").select("id", { count: "exact", head: true }).eq("project_id", projectId),
    supabase
      .from("content_items")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .eq("status", "published"),
    supabase.from("post_metrics").select("id", { count: "exact", head: true }).eq("project_id", projectId),
  ]);
  for (const res of [membership, brand, channels, rubrics, published, metrics]) if (res.error) throw new Error(res.error.message);

  const role = membership.data?.role;
  if (role !== "owner" && role !== "editor") return null;

  const steps = [
    Boolean(brand.data?.onboarding_path),
    channels.data!.length > 0,
    channels.data!.some((c) => c.platform === "telegram" && c.external_id),
    (rubrics.count ?? 0) > 0,
    (published.count ?? 0) > 0,
    (metrics.count ?? 0) > 0,
  ];
  const done = steps.filter(Boolean).length;
  return done === steps.length ? null : { done, total: steps.length };
}
