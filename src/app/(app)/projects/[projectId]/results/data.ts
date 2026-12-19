import "server-only";
import { brandDate, brandTime } from "@/lib/data/brand-pulse";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import type { Db } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  latestByItem,
  monthEnd,
  shiftMonth,
  snapshotForMonth,
  summarise,
  type ResultsPost,
} from "./stats";

/** UTC instant of 00:00 brand time on the given day. */
function brandMidnightUtc(iso: string) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString();
}

export type ResultsItemExtra = { body: string | null; headlineType: string | null; publishedDay: string; publishedTime: string };

// Published posts of one brand month (by published_at in brand time), their latest results,
// channel sizes, and the summary. The page and the "What worked" review both read this
// (with the user's session, or Autopilot's admin client).
export async function loadResults(projectId: string, month: string, db?: Db) {
  const supabase = db ?? (await createClient());
  const start = `${month}-01`;
  const end = monthEnd(month);

  const [items, rubrics, channels, snapshots] = await Promise.all([
    supabase
      .from("content_items")
      .select("id, title, body, headline_type, rubric_id, channel_id, published_at")
      .eq("project_id", projectId)
      .eq("status", "published")
      .gte("published_at", brandMidnightUtc(start))
      .lt("published_at", brandMidnightUtc(`${shiftMonth(month, 1)}-01`))
      .order("published_at", { ascending: true }),
    supabase.from("rubrics").select("id, name, color, format").eq("project_id", projectId).order("created_at"),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId).order("created_at"),
    supabase
      .from("channel_snapshots")
      .select("channel_id, captured_on, subscribers")
      .eq("project_id", projectId)
      .order("captured_on", { ascending: false }),
  ]);
  for (const res of [items, rubrics, channels, snapshots]) if (res.error) throw new Error(res.error.message);

  const ids = items.data!.map((i) => i.id);
  const metrics = ids.length
    ? await supabase
        .from("post_metrics")
        .select("id, item_id, captured_at, views, reactions, shares, comments, clicks, leads, felt_right, note, source")
        .eq("project_id", projectId)
        .in("item_id", ids)
        .order("captured_at", { ascending: false })
    : { data: [], error: null };
  if (metrics.error) throw new Error(metrics.error.message);

  const { latest, counts } = latestByItem(metrics.data);
  const extras = new Map<string, ResultsItemExtra>();
  const posts: ResultsPost[] = items.data!.map((item) => {
    const publishedAt = item.published_at!;
    extras.set(item.id, {
      body: item.body,
      headlineType: item.headline_type,
      publishedDay: brandDate(publishedAt),
      publishedTime: brandTime(publishedAt),
    });
    const last = latest.get(item.id) ?? null;
    const snap = item.channel_id ? snapshotForMonth(snapshots.data!, item.channel_id, end) : null;
    return {
      id: item.id,
      title: item.title,
      rubricId: item.rubric_id,
      channelId: item.channel_id,
      publishedAt,
      latest: last,
      captures: counts.get(item.id) ?? 0,
      reach: last?.views != null && snap && snap.subscribers > 0 ? last.views / snap.subscribers : null,
    };
  });

  return {
    posts,
    extras,
    summary: summarise(posts),
    rubrics: rubrics.data!,
    channels: channels.data!,
    snapshots: snapshots.data!,
    monthEnd: end,
  };
}

export type ResultsData = Awaited<ReturnType<typeof loadResults>>;
