// Weekly rhythm streak (pure function). Run: node --test --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/streak.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { computeWeeklyStreak, weeklyTarget } from "../src/lib/streak.ts";

const TASHKENT = 5;
// Wed 16 Dec 2026, 12:00 Tashkent. Weeks start Mon 14 Dec, 7 Dec, 30 Nov, 23 Nov.
const now = new Date("2026-12-16T07:00:00Z");
const at = (isoLocal) => new Date(`${isoLocal}+05:00`).toISOString();
const run = (publishedAt, perMonthTotal = 8) => computeWeeklyStreak({ publishedAt, perMonthTotal, now, utcOffsetHours: TASHKENT });

test("weekly target from per_month", () => {
  assert.equal(weeklyTarget(0), 0);
  assert.equal(weeklyTarget(1), 1);
  assert.equal(weeklyTarget(8), 2);
  assert.equal(weeklyTarget(13), 3);
});

test("no goal: no streak", () => {
  assert.deepEqual(run([at("2026-12-15T10:00:00")], 0), { weeks: 0, target: 0, thisWeek: 1 });
});

test("counts consecutive finished weeks; this week in progress doesn't break it", () => {
  const posts = [
    at("2026-12-08T10:00:00"), at("2026-12-10T10:00:00"), // week of 7 Dec: 2
    at("2026-12-01T10:00:00"), at("2026-12-06T23:30:00"), // week of 30 Nov: 2 (Sun 23:30 Tashkent still that week)
    at("2026-11-24T10:00:00"), // week of 23 Nov: 1 → misses target 2
  ];
  assert.deepEqual(run(posts), { weeks: 2, target: 2, thisWeek: 0 });
});

test("this week counts once the target is met", () => {
  const posts = [at("2026-12-14T00:30:00"), at("2026-12-15T09:00:00"), at("2026-12-08T10:00:00"), at("2026-12-09T10:00:00")];
  assert.deepEqual(run(posts), { weeks: 2, target: 2, thisWeek: 2 });
});

test("brand time decides the week: Sunday 21:00 UTC is Monday 02:00 in Tashkent", () => {
  // Sun 13 Dec 21:00 UTC = Mon 14 Dec 02:00 Tashkent → this week, not last.
  const r = run(["2026-12-13T21:00:00Z"], 4);
  assert.equal(r.thisWeek, 1);
  assert.equal(r.weeks, 1);
});

test("a missed last week resets the streak", () => {
  const posts = [at("2026-12-01T10:00:00"), at("2026-12-02T10:00:00")];
  assert.equal(run(posts).weeks, 0);
});

test("ignores future and invalid dates", () => {
  assert.equal(run(["2026-12-20T10:00:00Z", "not a date"], 4).thisWeek, 0);
});
