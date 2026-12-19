// Results arithmetic. Every number on the Results page and every fact sent to the AI comes from here,
// computed in code from post_metrics rows. The model never does the maths.

import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];

export const METRIC_KEYS = ["views", "reactions", "shares", "comments", "clicks", "leads"] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export const METRIC_LABELS: Record<MetricKey, string> = {
  views: "Views",
  reactions: "Reactions",
  shares: "Shares",
  comments: "Comments",
  clicks: "Clicks",
  leads: "Leads",
};

/** Below this many posts, a median or a "best" is noise: say "not enough data yet" instead. */
export const MIN_POSTS = 3;

export type MetricRow = Pick<
  Tables["post_metrics"]["Row"],
  "id" | "item_id" | "captured_at" | "felt_right" | "note" | "source" | MetricKey
>;
export type Snapshot = Pick<Tables["channel_snapshots"]["Row"], "channel_id" | "captured_on" | "subscribers">;
export type ResultsRubric = Pick<Tables["rubrics"]["Row"], "id" | "name" | "color" | "format">;
export type ResultsChannel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform">;

export type ResultsPost = {
  id: string;
  title: string;
  rubricId: string | null;
  channelId: string | null;
  publishedAt: string;
  /** Latest capture for this post, or null when nothing is logged yet. */
  latest: MetricRow | null;
  captures: number;
  /** views ÷ subscribers of the post's channel (snapshot closest to the month), or null when either is missing. */
  reach: number | null;
};

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Rows ordered newest first → the first row per item is its latest capture. */
export function latestByItem(rows: MetricRow[]) {
  const latest = new Map<string, MetricRow>();
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!latest.has(row.item_id)) latest.set(row.item_id, row);
    counts.set(row.item_id, (counts.get(row.item_id) ?? 0) + 1);
  }
  return { latest, counts };
}

/**
 * The subscriber count to compare a month's views against: the latest snapshot on or before the month's
 * last day, else the earliest one after it. Null when the channel has never been measured.
 */
export function snapshotForMonth(snapshots: Snapshot[], channelId: string, monthEnd: string): Snapshot | null {
  const own = snapshots.filter((s) => s.channel_id === channelId).sort((a, b) => a.captured_on.localeCompare(b.captured_on));
  const before = own.filter((s) => s.captured_on <= monthEnd);
  return before.at(-1) ?? own[0] ?? null;
}

export type RubricSummary = {
  rubricId: string | null;
  posts: number;
  withViews: number;
  /** Null below MIN_POSTS posts with views. */
  medianViews: number | null;
};

export type ResultsSummary = {
  published: number;
  withResults: number;
  totals: Record<MetricKey, number>;
  /** Null below MIN_POSTS posts with views. */
  medianViews: number | null;
  medianReach: number | null;
  best: ResultsPost | null;
  worst: ResultsPost | null;
  feltRight: { up: number; down: number };
  rubrics: RubricSummary[];
};

const views = (p: ResultsPost) => p.latest?.views ?? null;

export function summarise(posts: ResultsPost[]): ResultsSummary {
  const withResults = posts.filter((p) => p.latest);
  const withViews = posts.filter((p) => views(p) !== null);

  const totals = Object.fromEntries(METRIC_KEYS.map((k) => [k, 0])) as Record<MetricKey, number>;
  for (const p of withResults) for (const k of METRIC_KEYS) totals[k] += p.latest![k] ?? 0;

  const ranked = [...withViews].sort((a, b) => views(b)! - views(a)!);
  const enough = withViews.length >= MIN_POSTS;
  const reaches = posts.flatMap((p) => (p.reach === null ? [] : [p.reach]));

  const byRubric = new Map<string | null, ResultsPost[]>();
  for (const p of posts) byRubric.set(p.rubricId, [...(byRubric.get(p.rubricId) ?? []), p]);
  const rubrics = [...byRubric.entries()].map(([rubricId, list]) => {
    const v = list.flatMap((p) => (views(p) === null ? [] : [views(p)!]));
    return { rubricId, posts: list.length, withViews: v.length, medianViews: v.length >= MIN_POSTS ? median(v) : null };
  });
  rubrics.sort((a, b) => (b.medianViews ?? -1) - (a.medianViews ?? -1) || b.posts - a.posts);

  return {
    published: posts.length,
    withResults: withResults.length,
    totals,
    medianViews: enough ? median(withViews.map((p) => views(p)!)) : null,
    medianReach: reaches.length >= MIN_POSTS ? median(reaches) : null,
    best: enough ? ranked[0] : null,
    worst: enough ? ranked.at(-1)! : null,
    feltRight: {
      up: withResults.filter((p) => p.latest!.felt_right === true).length,
      down: withResults.filter((p) => p.latest!.felt_right === false).length,
    },
    rubrics,
  };
}

// ---------- formatting (pure, same output on server and client) ----------

export function formatCount(n: number) {
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return n.toLocaleString("en-GB", { maximumFractionDigits: 1 });
}

export function formatPercent(ratio: number) {
  const pct = ratio * 100;
  return `${pct.toLocaleString("en-GB", { maximumFractionDigits: pct < 10 ? 1 : 0 })}%`;
}

/** "19 Dec, 14:05" for a timestamp, in brand time (src/lib/dates.ts), the same on server and client. */
export function formatBrandMoment(iso: string) {
  return new Date(Date.parse(iso) + BRAND_UTC_OFFSET_HOURS * 3_600_000).toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "2026-12" → "December 2026". */
export function monthLabel(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function monthEnd(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}
