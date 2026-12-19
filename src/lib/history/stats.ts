// What a brand's own past posts say, computed in code. The model never computes numbers: it reads
// these, and the UI shows these exact values. Pure module, unit-tested in tests/history-stats.test.mjs.

import type { PreviewPost } from "../onboarding/telegram-html";
import { computeChannelStats, median, type ChannelStats } from "../research/channel-stats";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_MS = 86_400_000;
/** Posts younger than this are still collecting views, so view comparisons leave them out. */
export const SETTLE_DAYS = 3;
/** A bucket needs this many settled posts before we call it "best". */
const MIN_BUCKET = 3;
const EMOJI = /\p{Extended_Pictographic}/gu;

export type Bucket = { key: string; posts: number; medianViews: number | null };
export type Pattern = { text: string; count: number; lines: number };

export type HistoryExtraStats = {
  /** Posts older than SETTLE_DAYS, the ones view comparisons use. */
  settledPosts: number;
  postsPerMonth: { month: string; posts: number }[];
  weekdays: Bucket[];
  hours: Bucket[];
  bestWeekday: string | null;
  bestHour: string | null;
  formats: Bucket[];
  bestFormat: string | null;
  lengths: Bucket[];
  bestLength: string | null;
  /** Recurring first lines (headers) and last lines (footers / signatures), newest wording. */
  openings: Pattern[];
  closings: Pattern[];
  topEmoji: { emoji: string; count: number }[];
  topHashtags: { tag: string; count: number }[];
};

export type HistoryStats = {
  platform: "telegram" | "youtube";
  account: string;
  title: string;
  /** Where the numbers come from, shown next to them. */
  source: string;
  base: ChannelStats;
  extra: HistoryExtraStats;
};

function bucketise(posts: PreviewPost[], keyOf: (p: PreviewPost) => string | string[] | null, order?: readonly string[]): Bucket[] {
  const groups = new Map<string, number[]>();
  const counts = new Map<string, number>();
  for (const p of posts) {
    const raw = keyOf(p);
    const keys = raw === null ? [] : Array.isArray(raw) ? raw : [raw];
    for (const key of keys) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (!groups.has(key)) groups.set(key, []);
      if (p.views !== null) groups.get(key)!.push(p.views);
    }
  }
  const keys = order ? order.filter((k) => counts.has(k)) : [...counts.keys()].sort();
  return keys.map((key) => ({ key, posts: counts.get(key) ?? 0, medianViews: median(groups.get(key) ?? []) }));
}

/** Highest median views among buckets with enough posts; null when nothing qualifies or there is one bucket. */
function best(buckets: Bucket[]): string | null {
  const eligible = buckets.filter((b) => b.posts >= MIN_BUCKET && b.medianViews !== null);
  if (eligible.length < 2) return null;
  return eligible.sort((a, b) => b.medianViews! - a.medianViews!)[0].key;
}

function lines(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

const normalise = (s: string) => s.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

/**
 * Lines (or runs of up to 3 lines) that repeat at the start or end of at least 3 posts. The example
 * is the newest post's wording. A shorter pattern inside a longer chosen one is dropped.
 */
export function recurringPatterns(texts: string[], where: "start" | "end"): Pattern[] {
  const found = new Map<string, Pattern>();
  for (const text of texts) {
    const ls = lines(text);
    for (let k = 1; k <= 3 && k < ls.length; k += 1) {
      const part = where === "start" ? ls.slice(0, k) : ls.slice(-k);
      const joined = part.join("\n");
      if (joined.length > 300) break;
      const key = `${k}:${normalise(joined)}`;
      const hit = found.get(key);
      // Texts arrive newest first, so the first wording seen is the newest.
      if (hit) hit.count += 1;
      else found.set(key, { text: joined, count: 1, lines: k });
    }
  }
  const picked: Pattern[] = [];
  const candidates = [...found.values()].filter((p) => p.count >= 3 && p.text.length >= 3).sort((a, b) => b.lines * b.count - a.lines * a.count);
  for (const c of candidates) {
    const key = normalise(c.text);
    if (picked.some((p) => normalise(p.text).includes(key))) continue;
    picked.push(c);
    if (picked.length === 3) break;
  }
  return picked;
}

function top<T extends string>(items: T[], n: number) {
  const counts = new Map<T, number>();
  for (const i of items) counts.set(i, (counts.get(i) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

const FORMAT_ORDER = ["Text only", "Photo", "Video", "File", "Poll", "Link preview", "Forwarded"] as const;
const LENGTH_ORDER = ["Short (under 300 characters)", "Medium (300–1,000)", "Long (over 1,000)"] as const;

function formatsOf(p: PreviewPost): string[] {
  const out: string[] = [];
  if (p.media.length === 0 && p.chars > 0) out.push("Text only");
  if (p.media.includes("photo")) out.push("Photo");
  if (p.media.includes("video")) out.push("Video");
  if (p.media.includes("document")) out.push("File");
  if (p.media.includes("poll")) out.push("Poll");
  if (p.media.includes("link_preview")) out.push("Link preview");
  if (p.forwarded) out.push("Forwarded");
  return out;
}

function lengthOf(p: PreviewPost): string | null {
  if (p.chars === 0) return null;
  return p.chars < 300 ? LENGTH_ORDER[0] : p.chars <= 1000 ? LENGTH_ORDER[1] : LENGTH_ORDER[2];
}

/** Posts are newest first. `now` is passed in so tests are deterministic. */
export function computeExtraStats(posts: PreviewPost[], { utcOffsetHours, now }: { utcOffsetHours: number; now: number }): HistoryExtraStats {
  const local = (iso: string) => new Date(Date.parse(iso) + utcOffsetHours * 3_600_000);
  const settled = posts.filter((p) => p.postedAt && now - Date.parse(p.postedAt) >= SETTLE_DAYS * DAY_MS);

  const months = new Map<string, number>();
  for (const p of posts) if (p.postedAt) months.set(p.postedAt.slice(0, 7), (months.get(p.postedAt.slice(0, 7)) ?? 0) + 1);

  const weekdays = bucketise(settled, (p) => WEEKDAYS[local(p.postedAt!).getUTCDay()], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  const hours = bucketise(settled, (p) => `${String(local(p.postedAt!).getUTCHours()).padStart(2, "0")}:00`);
  const formats = bucketise(settled, formatsOf, FORMAT_ORDER);
  const lengths = bucketise(settled, lengthOf, LENGTH_ORDER);
  const texts = posts.map((p) => p.text).filter((t) => t.length > 0);

  return {
    settledPosts: settled.length,
    postsPerMonth: [...months.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, n]) => ({ month, posts: n })),
    weekdays,
    hours,
    bestWeekday: best(weekdays),
    bestHour: best(hours),
    formats,
    bestFormat: best(formats),
    lengths,
    bestLength: best(lengths),
    openings: recurringPatterns(texts, "start"),
    closings: recurringPatterns(texts, "end"),
    topEmoji: top(texts.flatMap((t) => t.match(EMOJI) ?? []), 5).map(([emoji, count]) => ({ emoji, count })),
    topHashtags: top(
      texts.flatMap((t) => (t.match(/(^|\s)#\p{L}[\p{L}\p{N}_]*/gu) ?? []).map((h) => h.trim().toLowerCase())),
      5,
    ).map(([tag, count]) => ({ tag, count })),
  };
}

export function computeHistoryStats(
  input: { platform: HistoryStats["platform"]; account: string; title: string; source: string; subscribers: number | null; posts: PreviewPost[] },
  { utcOffsetHours, now }: { utcOffsetHours: number; now: number },
): HistoryStats {
  return {
    platform: input.platform,
    account: input.account,
    title: input.title,
    source: input.source,
    base: computeChannelStats({ handle: input.account, title: input.title, subscribers: input.subscribers, posts: input.posts }, { utcOffsetHours, topN: 5 }),
    extra: computeExtraStats(input.posts, { utcOffsetHours, now }),
  };
}

const fmt = (n: number | null) => (n === null ? "not shown" : n.toLocaleString("en-US"));
const buckets = (bs: Bucket[]) => bs.map((b) => `${b.key}: ${b.posts} posts, median ${fmt(b.medianViews)} views`).join("; ");

/** Plain-text block for the learning prompt. Every number here was computed by code above. */
export function historyForPrompt(s: HistoryStats, utcOffsetHours: number): string {
  const zone = `UTC${utcOffsetHours >= 0 ? "+" : ""}${utcOffsetHours}, brand time`;
  const b = s.base;
  const e = s.extra;
  return [
    `Account: ${s.platform} ${s.account} (${s.title || "no title"}). Source: ${s.source}.`,
    `Posts read: ${b.postsRead}${b.firstPostAt ? `, ${b.firstPostAt.slice(0, 10)} to ${b.lastPostAt?.slice(0, 10)}` : ""}. Posts per week: ${fmt(b.postsPerWeek)}. Subscribers: ${fmt(b.subscribers)}.`,
    `Median views: ${fmt(b.medianViews)} (${b.postsWithViews} posts show views). Median reactions: ${fmt(b.medianReactions)}. Median length: ${fmt(b.medianChars)} characters.`,
    `Posts per month: ${e.postsPerMonth.map((m) => `${m.month}: ${m.posts}`).join(", ") || "none"}.`,
    `View comparisons below use the ${e.settledPosts} posts older than ${SETTLE_DAYS} days.`,
    `By weekday (${zone}): ${buckets(e.weekdays) || "no data"}. Best weekday: ${e.bestWeekday ?? "no clear winner"}.`,
    `By hour (${zone}): ${buckets(e.hours) || "no data"}. Best hour: ${e.bestHour ?? "no clear winner"}.`,
    `By format: ${buckets(e.formats) || "no data"}. Best format: ${e.bestFormat ?? "no clear winner"}.`,
    `By length: ${buckets(e.lengths) || "no data"}. Best length: ${e.bestLength ?? "no clear winner"}.`,
    `Of ${b.postsRead} posts: ${b.counts.boldOpening} open with a bold header, ${b.counts.withEmoji} use emoji, ${b.counts.withHashtags} use hashtags, ${b.counts.withLinks} contain links.`,
    e.topEmoji.length > 0 ? `Most used emoji: ${e.topEmoji.map((x) => `${x.emoji} ×${x.count}`).join(", ")}.` : "",
    e.topHashtags.length > 0 ? `Most used hashtags: ${e.topHashtags.map((x) => `${x.tag} ×${x.count}`).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
