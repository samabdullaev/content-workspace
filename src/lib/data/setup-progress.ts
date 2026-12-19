import "server-only";
import { createClient } from "@/lib/supabase/server";

export type SetupProgress = { done: number; total: number };

/** One step of the brand's setup, read from existing data (no progress is stored). */
export type SetupStep = { key: string; done: boolean; label: string; sentence: string };

/**
 * The six setup checks, in one place: brand brain, channels, Telegram connected, pillars, first post published,
 * first results logged. Cheap head-count queries only. Returns null for reviewers (setup is for owners and editors).
 * The sidebar's "Finish setup · 3/6" and Plan's "Next step" card both read this.
 */
export async function loadSetupSteps(projectId: string, userId: string): Promise<SetupStep[] | null> {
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

  return [
    {
      key: "brain",
      done: Boolean(brand.data?.onboarding_path),
      label: "Teach Postbrain your brand",
      sentence: "Tell Postbrain about your brand so its drafts sound like you.",
    },
    { key: "channels", done: channels.data!.length > 0, label: "Add your channels", sentence: "Add the channels you post to, like Telegram or LinkedIn." },
    {
      key: "telegram",
      done: channels.data!.some((c) => c.platform === "telegram" && c.external_id),
      label: "Connect Telegram",
      sentence: "Connect your Telegram channel so Postbrain can publish for you.",
    },
    { key: "rubrics", done: (rubrics.count ?? 0) > 0, label: "Set up pillars", sentence: "Choose the topics you post about and how often." },
    { key: "publish", done: (published.count ?? 0) > 0, label: "Publish your first post", sentence: "Write your first post with Postbrain and publish it." },
    {
      key: "results",
      done: (metrics.count ?? 0) > 0,
      label: "Log your first results",
      sentence: "Add the views and reactions of a published post so Postbrain learns what works.",
    },
  ];
}

/** The sidebar's counter. Null for reviewers and once every step is done, so the link disappears by itself. */
export async function loadSetupProgress(projectId: string, userId: string): Promise<SetupProgress | null> {
  const steps = await loadSetupSteps(projectId, userId);
  if (!steps) return null;
  const done = steps.filter((s) => s.done).length;
  return done === steps.length ? null : { done, total: steps.length };
}
