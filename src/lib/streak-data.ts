import "server-only";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { computeWeeklyStreak, type WeeklyStreak } from "@/lib/streak";
import { createClient } from "@/lib/supabase/server";

// A year back is more streak than anyone needs, and keeps the query bounded.
const LOOKBACK_DAYS = 371;

/** The brand's weekly rhythm streak. Counts the same posts as Home: top-level, not suggestions, published. */
export async function loadWeeklyStreak(projectId: string): Promise<WeeklyStreak> {
  const supabase = await createClient();
  const now = new Date();
  const since = new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const [rubrics, published] = await Promise.all([
    supabase.from("rubrics").select("per_month").eq("project_id", projectId).eq("active", true),
    supabase
      .from("content_items")
      .select("published_at")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .eq("status", "published")
      .gte("published_at", since),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (published.error) throw new Error(published.error.message);
  return computeWeeklyStreak({
    publishedAt: published.data.flatMap((p) => (p.published_at ? [p.published_at] : [])),
    perMonthTotal: rubrics.data.reduce((sum, r) => sum + r.per_month, 0),
    now,
    utcOffsetHours: BRAND_UTC_OFFSET_HOURS,
  });
}
