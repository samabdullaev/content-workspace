import "server-only";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { computeWeeklyStreak, firstPublishedPerIdea, type WeeklyStreak } from "@/lib/streak";
import { createClient } from "@/lib/supabase/server";

// A year back is more streak than anyone needs, and keeps the query bounded.
const LOOKBACK_DAYS = 371;

/** The brand's weekly rhythm streak. Counts ideas that went out (any version published), once each. */
export async function loadWeeklyStreak(projectId: string): Promise<WeeklyStreak> {
  const supabase = await createClient();
  const now = new Date();
  const since = new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const [rubrics, published] = await Promise.all([
    supabase.from("rubrics").select("per_month").eq("project_id", projectId).eq("active", true),
    supabase
      .from("content_items")
      .select("id, parent_id, published_at")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .eq("status", "published")
      .gte("published_at", since),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (published.error) throw new Error(published.error.message);
  return computeWeeklyStreak({
    publishedAt: firstPublishedPerIdea(published.data),
    perMonthTotal: rubrics.data.reduce((sum, r) => sum + r.per_month, 0),
    now,
    utcOffsetHours: BRAND_UTC_OFFSET_HOURS,
  });
}
