// History stats (pure code, no network): best day/hour/format/length, recurring headers/footers.
// Run: npm run test:history (tsx: stats.ts imports channel-stats at runtime, which plain node cannot resolve without extensions)
import assert from "node:assert/strict";
import { test } from "node:test";
import { computeExtraStats, computeHistoryStats, historyForPrompt, recurringPatterns } from "../src/lib/history/stats.ts";

const NOW = Date.parse("2026-12-19T12:00:00Z");
const DAY = 86_400_000;

function post({ daysAgo, hourUtc = 7, views = 100, text = "Hello world", media = [], forwarded = false }) {
  const t = new Date(NOW - daysAgo * DAY);
  t.setUTCHours(hourUtc, 0, 0, 0);
  return {
    id: daysAgo,
    url: null,
    postedAt: t.toISOString(),
    views,
    reactions: null,
    text,
    chars: [...text].length,
    media,
    forwarded,
    boldOpening: false,
    emojiCount: 0,
    hashtags: 0,
    links: 0,
  };
}

test("recurringPatterns finds a header used 3+ times, newest wording first, ignoring numbers", () => {
  const texts = ["MeetUp #17\nBody c", "MeetUp #16\nBody b", "MeetUp #15\nBody a", "Other\nBody"];
  const found = recurringPatterns(texts, "start");
  assert.equal(found.length, 1);
  assert.equal(found[0].text, "MeetUp #17");
  assert.equal(found[0].count, 3);
});

test("recurringPatterns prefers the longer footer and drops the shorter line inside it", () => {
  const footer = "Follow us\nuztech.uk/social";
  const texts = [`A\n${footer}`, `B\n${footer}`, `C\n${footer}`, "D\nuztech.uk/social"];
  const found = recurringPatterns(texts, "end");
  assert.equal(found[0].text, footer);
  assert.ok(!found.some((p) => p.text === "uztech.uk/social"));
});

test("recurringPatterns ignores one-line posts (the whole post is not a header)", () => {
  assert.deepEqual(recurringPatterns(["Same", "Same", "Same"], "start"), []);
});

test("best weekday/format need 3+ settled posts per group and skip posts under 3 days old", () => {
  const posts = [
    // Fresh posts with huge views must not count.
    post({ daysAgo: 1, views: 99_999, media: ["video"] }),
    post({ daysAgo: 2, views: 99_999, media: ["video"] }),
    // Photo posts: median 300.
    post({ daysAgo: 7, views: 300, media: ["photo"] }),
    post({ daysAgo: 14, views: 280, media: ["photo"] }),
    post({ daysAgo: 21, views: 320, media: ["photo"] }),
    // Text-only: median 100.
    post({ daysAgo: 8, views: 100 }),
    post({ daysAgo: 15, views: 90 }),
    post({ daysAgo: 22, views: 110 }),
  ];
  const extra = computeExtraStats(posts, { utcOffsetHours: 5, now: NOW });
  assert.equal(extra.settledPosts, 6);
  assert.equal(extra.bestFormat, "Photo");
  const photo = extra.formats.find((f) => f.key === "Photo");
  assert.deepEqual(photo, { key: "Photo", posts: 3, medianViews: 300 });
  // Video has only fresh posts → not in the settled buckets at all.
  assert.ok(!extra.formats.some((f) => f.key === "Video"));
});

test("hours are in brand time and 'best' is null with a single bucket", () => {
  const posts = [post({ daysAgo: 5, hourUtc: 7 }), post({ daysAgo: 6, hourUtc: 7 }), post({ daysAgo: 9, hourUtc: 7 })];
  const extra = computeExtraStats(posts, { utcOffsetHours: 5, now: NOW });
  assert.deepEqual(extra.hours.map((h) => h.key), ["12:00"]);
  assert.equal(extra.bestHour, null);
});

test("computeHistoryStats + prompt text carry the source and the time zone", () => {
  const posts = [post({ daysAgo: 5 }), post({ daysAgo: 12 })];
  const stats = computeHistoryStats({ platform: "telegram", account: "@demo", title: "Demo", source: "Public preview", subscribers: null, posts }, { utcOffsetHours: 5, now: NOW });
  assert.equal(stats.base.postsRead, 2);
  const text = historyForPrompt(stats, 5);
  assert.match(text, /Source: Public preview/);
  assert.match(text, /By hour \(UTC\+5, brand time\)/);
});
