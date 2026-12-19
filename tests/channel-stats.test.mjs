// Telegram preview parser + channel stats for market research (pure code, no network).
// Run: node --test --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/channel-stats.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCount, parsePreviewPosts, parseSubscribers } from "../src/lib/onboarding/telegram-html.ts";
import { computeChannelStats, median, statsForPrompt } from "../src/lib/research/channel-stats.ts";

// Mirrors the markup of https://t.me/s/<handle> (checked against a live page on 19 Dec 2026).
function message({ id, iso, views, text, extra = "", reactions = "" }) {
  return `<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message text_not_supported_wrap js-widget_message" data-post="demo/${id}">
${extra}<div class="tgme_widget_message_text js-message_text" dir="auto">${text}</div>
${reactions ? `<div class="tgme_widget_message_reactions js-message_reactions">${reactions}</div>` : ""}
<div class="tgme_widget_message_footer compact js-message_footer"><div class="tgme_widget_message_info short js-message_info">${
    views === null ? "" : `<span class="tgme_widget_message_views">${views}</span><span class="copyonly"> views</span>`
  }<span class="tgme_widget_message_meta"><a class="tgme_widget_message_date" href="https://t.me/demo/${id}"><time datetime="${iso}" class="time">12:00</time></a></span></div></div></div></div>`;
}

const reaction = (emoji, n) => `<span class="tgme_reaction"><i class="emoji"><b>${emoji}</b></i>${n}</span>`;

const html = `<div class="tgme_header_counters"><div class="tgme_header_counter"><span class="counter_value">1.2K</span> <span class="counter_type">subscribers</span></div></div>
${message({ id: 1, iso: "2026-12-01T06:00:00+00:00", views: "500", text: "<b>Meetup #1</b><br/><br/>Kelinglar! 🚀 #meetup", reactions: reaction("👍", 4) + reaction("🔥", 3) })}
${message({ id: 2, iso: "2026-12-04T06:00:00+00:00", views: "1.5K", text: "Recap &amp; photos", extra: '<a class="tgme_widget_message_photo_wrap"></a>' })}
${message({ id: 3, iso: "2026-12-08T06:00:00+00:00", views: "300", text: 'Plain text with a <a href="https://x.uz">link</a>' })}
${message({ id: 4, iso: "2026-12-08T07:00:00+00:00", views: null, text: "No views shown", extra: '<div class="tgme_widget_message_forwarded_from">x</div>' })}`;

test("counts: plain, K and M forms; junk is null", () => {
  assert.equal(parseCount("850"), 850);
  assert.equal(parseCount("1.2K"), 1200);
  assert.equal(parseCount("3,4M"), 3_400_000);
  assert.equal(parseCount("lots"), null);
});

test("parses every message with its own fields", () => {
  const posts = parsePreviewPosts(html);
  assert.equal(posts.length, 4);
  assert.deepEqual(
    posts.map((p) => [p.id, p.views, p.url]),
    [
      [1, 500, "https://t.me/demo/1"],
      [2, 1500, "https://t.me/demo/2"],
      [3, 300, "https://t.me/demo/3"],
      [4, null, "https://t.me/demo/4"],
    ],
  );
  assert.equal(posts[0].reactions, 7);
  assert.equal(posts[1].reactions, null);
  assert.equal(posts[0].boldOpening, true);
  assert.equal(posts[0].emojiCount, 1);
  assert.equal(posts[0].hashtags, 1);
  assert.equal(posts[1].text, "Recap & photos");
  assert.deepEqual(posts[1].media, ["photo"]);
  assert.equal(posts[2].links, 1);
  assert.equal(posts[3].forwarded, true);
  assert.equal(parseSubscribers(html), 1200);
});

test("median handles odd, even and empty lists", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 3);
  assert.equal(median([]), null);
});

test("stats are computed in code from the parsed posts", () => {
  const posts = parsePreviewPosts(html).reverse();
  const s = computeChannelStats({ handle: "demo", title: "Demo", subscribers: 1200, posts }, { utcOffsetHours: 5 });
  assert.equal(s.postsRead, 4);
  assert.equal(s.postsWithViews, 3);
  assert.equal(s.medianViews, 500);
  assert.equal(s.medianReachPct, 41.7);
  // 4 dated posts over 7.04 days → 3 gaps → about 3 per week.
  assert.equal(s.postsPerWeek, 3);
  assert.deepEqual(
    s.topPosts.map((p) => p.views),
    [1500, 500, 300],
  );
  assert.equal(s.counts.photo, 1);
  assert.equal(s.counts.forwarded, 1);
  assert.equal(s.counts.textOnly, 3);
  assert.deepEqual(s.busiestWeekdays, ["Tue", "Fri"]);
  assert.match(statsForPrompt(s), /approximate/);
  assert.match(statsForPrompt(s), /Median views: 500/);
});

test("no dated posts and no views → nulls, never zeros", () => {
  const s = computeChannelStats({ handle: "empty", title: "", subscribers: null, posts: [] }, { utcOffsetHours: 5 });
  assert.equal(s.postsPerWeek, null);
  assert.equal(s.medianViews, null);
  assert.equal(s.medianReachPct, null);
  assert.match(statsForPrompt(s), /Median views: not shown/);
});
