// Channel statistics for market research, computed in code from the public Telegram preview.
// The model never computes numbers: it only reads these, and the UI shows these exact values.
// Pure module (no imports with side effects), unit-tested in tests/channel-stats.test.mjs.

import type { PreviewMedia, PreviewPost } from "../onboarding/telegram-html";

export const STATS_SOURCE_LABEL = "Public Telegram preview (t.me/s), approximate";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const EXCERPT_CHARS = 220;

export type TopPost = {
  url: string | null;
  postedAt: string | null;
  views: number;
  reactions: number | null;
  chars: number;
  media: PreviewMedia[];
  excerpt: string;
};

export type ChannelStats = {
  handle: string;
  url: string;
  title: string;
  source: typeof STATS_SOURCE_LABEL;
  /** As shown on the preview page; approximate. */
  subscribers: number | null;
  postsRead: number;
  firstPostAt: string | null;
  lastPostAt: string | null;
  /** Posts per week over the span of the posts read; null when fewer than 2 dated posts. */
  postsPerWeek: number | null;
  postsWithViews: number;
  medianViews: number | null;
  /** Median views ÷ subscribers, in percent; null when either is missing. */
  medianReachPct: number | null;
  medianReactions: number | null;
  medianChars: number | null;
  /** How many of the posts read have each trait. */
  counts: {
    textOnly: number;
    photo: number;
    video: number;
    document: number;
    poll: number;
    voice: number;
    linkPreview: number;
    forwarded: number;
    boldOpening: number;
    withEmoji: number;
    withHashtags: number;
    withLinks: number;
  };
  /** Weekdays with the most posts, in brand time (utcOffsetHours). */
  busiestWeekdays: string[];
  topPosts: TopPost[];
};

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function computeChannelStats(
  page: { handle: string; title: string; subscribers: number | null; posts: PreviewPost[] },
  { utcOffsetHours, topN = 3 }: { utcOffsetHours: number; topN?: number },
): ChannelStats {
  const posts = page.posts;
  const dated = posts
    .map((p) => (p.postedAt ? Date.parse(p.postedAt) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);
  const first = dated[0];
  const last = dated[dated.length - 1];
  const spanDays = dated.length >= 2 ? (last - first) / 86_400_000 : 0;
  // n posts span n-1 gaps; a span under a day is too short to call a weekly rate.
  const postsPerWeek = dated.length >= 2 && spanDays >= 1 ? round1(((dated.length - 1) / spanDays) * 7) : null;

  const views = posts.map((p) => p.views).filter((v): v is number => v !== null);
  const medianViews = median(views);
  const reactions = posts.map((p) => p.reactions).filter((v): v is number => v !== null);

  const has = (m: PreviewMedia) => posts.filter((p) => p.media.includes(m)).length;
  const weekdayCounts = new Map<string, number>();
  for (const t of dated) {
    const day = WEEKDAYS[new Date(t + utcOffsetHours * 3_600_000).getUTCDay()];
    weekdayCounts.set(day, (weekdayCounts.get(day) ?? 0) + 1);
  }
  const busiest = [...weekdayCounts.entries()].sort((a, b) => b[1] - a[1]);
  const busiestWeekdays = busiest.filter(([, n]) => n === busiest[0]?.[1] || n === busiest[1]?.[1]).slice(0, 2).map(([d]) => d);

  const topPosts = posts
    .filter((p): p is PreviewPost & { views: number } => p.views !== null)
    .sort((a, b) => b.views - a.views)
    .slice(0, topN)
    .map((p) => ({
      url: p.url,
      postedAt: p.postedAt,
      views: p.views,
      reactions: p.reactions,
      chars: p.chars,
      media: p.media,
      excerpt: [...p.text].slice(0, EXCERPT_CHARS).join("") + (p.chars > EXCERPT_CHARS ? "…" : ""),
    }));

  return {
    handle: page.handle,
    url: `https://t.me/${page.handle}`,
    title: page.title,
    source: STATS_SOURCE_LABEL,
    subscribers: page.subscribers,
    postsRead: posts.length,
    firstPostAt: dated.length > 0 ? new Date(first).toISOString() : null,
    lastPostAt: dated.length > 0 ? new Date(last).toISOString() : null,
    postsPerWeek,
    postsWithViews: views.length,
    medianViews,
    medianReachPct: medianViews !== null && page.subscribers ? round1((medianViews / page.subscribers) * 100) : null,
    medianReactions: median(reactions),
    medianChars: median(posts.filter((p) => p.chars > 0).map((p) => p.chars)),
    counts: {
      textOnly: posts.filter((p) => p.media.length === 0 && p.chars > 0).length,
      photo: has("photo"),
      video: has("video"),
      document: has("document"),
      poll: has("poll"),
      voice: has("voice"),
      linkPreview: has("link_preview"),
      forwarded: posts.filter((p) => p.forwarded).length,
      boldOpening: posts.filter((p) => p.boldOpening).length,
      withEmoji: posts.filter((p) => p.emojiCount > 0).length,
      withHashtags: posts.filter((p) => p.hashtags > 0).length,
      withLinks: posts.filter((p) => p.links > 0).length,
    },
    busiestWeekdays,
    topPosts,
  };
}

const fmt = (n: number | null, suffix = "") => (n === null ? "not shown" : `${n.toLocaleString("en-US")}${suffix}`);

/** Plain-text block for the research prompt. Every number here was computed by code above. */
export function statsForPrompt(stats: ChannelStats): string {
  const c = stats.counts;
  const n = stats.postsRead;
  const lines = [
    `Channel @${stats.handle} (${stats.title || "no title"}), ${stats.url}`,
    `Source: ${stats.source}. Last ${n} posts on the preview page${stats.firstPostAt ? `, ${stats.firstPostAt.slice(0, 10)} to ${stats.lastPostAt?.slice(0, 10)}` : ""}.`,
    `Subscribers: ${fmt(stats.subscribers)}. Posts per week: ${fmt(stats.postsPerWeek)}. Median views: ${fmt(stats.medianViews)} (${stats.postsWithViews} posts show views). Median reach: ${fmt(stats.medianReachPct, "%")} of subscribers. Median reactions: ${fmt(stats.medianReactions)}. Median length: ${fmt(stats.medianChars, " characters")}.`,
    `Of ${n} posts: ${c.textOnly} text only, ${c.photo} photo, ${c.video} video, ${c.document} file, ${c.poll} poll, ${c.linkPreview} link preview, ${c.forwarded} forwarded; ${c.boldOpening} open with a bold header, ${c.withEmoji} use emoji, ${c.withHashtags} use hashtags, ${c.withLinks} contain links.`,
    "Note: newer posts have had less time to collect views, so recent posts rank lower than they will later.",
    stats.busiestWeekdays.length > 0 ? `Busiest posting days (brand time): ${stats.busiestWeekdays.join(", ")}.` : "",
    ...stats.topPosts.map(
      (p, i) =>
        `Top post ${i + 1} by views: ${p.views.toLocaleString("en-US")} views${p.reactions !== null ? `, ${p.reactions} reactions` : ""}, ${p.chars} characters, ${p.media.length > 0 ? p.media.join("+") : "text only"}${p.url ? `, ${p.url}` : ""}\n"""${p.excerpt}"""`,
    ),
  ];
  return lines.filter(Boolean).join("\n");
}
