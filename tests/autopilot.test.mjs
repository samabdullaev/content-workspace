// Autopilot arithmetic (pure code, no network): plan-ahead need, day spreading, week dates, stored-JSON parsing.
// Run: npm run test:autopilot
import assert from "node:assert/strict";
import { test } from "node:test";
import { rubricNeed, spread } from "../src/lib/autopilot/slots.ts";
import { addDays, parseSignals, parseSummary, weekStart, weekday } from "../src/lib/autopilot/types.ts";

test("rubricNeed fills a weekly rubric to its 14-day share", () => {
  // 4/month: ≈4 per month window, ≈2 per 14 days.
  assert.equal(rubricNeed(4, 0), 2);
  assert.equal(rubricNeed(4, 2), 2);
  assert.equal(rubricNeed(4, 3), 1);
  assert.equal(rubricNeed(4, 4), 0);
  assert.equal(rubricNeed(4, 9), 0, "never negative");
});

test("rubricNeed plans a monthly rubric only when nothing is around", () => {
  assert.equal(rubricNeed(1, 0), 1);
  assert.equal(rubricNeed(1, 1), 0);
});

test("rubricNeed caps a busy rubric at its 14-day share", () => {
  // 20/month → 9 per 14 days, even when the last two weeks were empty.
  assert.equal(rubricNeed(20, 0), 9);
  assert.equal(rubricNeed(0, 0), 0);
});

test("spread picks evenly and never more than available", () => {
  const days = ["d1", "d2", "d3", "d4", "d5", "d6"];
  assert.deepEqual(spread(days, 2), ["d2", "d5"]);
  assert.deepEqual(spread(days, 3), ["d2", "d4", "d6"]); // centred in each third
  assert.deepEqual(spread(days, 9), days);
  assert.deepEqual(spread(days, 0), []);
  assert.deepEqual(spread([], 2), []);
});

test("week dates", () => {
  assert.equal(weekStart("2026-12-19"), "2026-12-14"); // Saturday → Monday
  assert.equal(weekStart("2026-12-20"), "2026-12-14"); // Sunday belongs to the week before
  assert.equal(weekStart("2026-12-14"), "2026-12-14");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(weekday("2026-12-22"), 2); // Tuesday, as in channel_slots
});

test("stored JSON that doesn't match degrades to null", () => {
  assert.equal(parseSummary({ ideas_planned: 3 }), null);
  assert.equal(parseSignals({ week: "2026-12-14", items: [{ title: "x" }] }), null);
  const ok = parseSignals({
    week: "2026-12-14",
    created_at: "2026-12-19T04:20:00Z",
    items: [{ kind: "holiday", title: "New Year", date: "2027-01-01", why_it_matters: "y", post_idea: "z", basis: "assumption", source_urls: [] }],
    sources: [],
  });
  assert.equal(ok?.items[0].kind, "holiday");
});

// ---------- cadence and charging (src/lib/autopilot/cadence.ts) ----------
import { isContinuation, nextMonthStart, nextRunAt, skippedSummary } from "../src/lib/autopilot/cadence.ts";

test("a partial run continues without a new charge; anything else is a new run", () => {
  const base = skippedSummary(new Date("2026-12-19T10:00:00Z"), "2026-12-14", "x", 0);
  assert.equal(isContinuation(null), false);
  assert.equal(isContinuation(base), false);
  // A partial run continues for free only within 26h of the charged run and at most 30 times.
  const now = Date.parse("2026-12-20T12:00:00Z");
  assert.equal(isContinuation({ ...base, complete: false }, now), false, "no charged_at: charge again");
  assert.equal(isContinuation({ ...base, complete: false, charged_at: "2026-12-20T10:00:00Z", continuations: 3 }, now), true);
  assert.equal(isContinuation({ ...base, complete: false, charged_at: "2026-12-19T09:00:00Z", continuations: 3 }, now), false, "older than 26h");
  assert.equal(isContinuation({ ...base, complete: false, charged_at: "2026-12-20T10:00:00Z", continuations: 30 }, now), false, "too many continuations");
});

test("next run follows the plan's cadence after a complete run, an hour after a partial one", () => {
  const now = Date.parse("2026-12-19T10:00:00Z");
  assert.equal(nextRunAt(now, true, 14, 3_600_000).toISOString(), "2027-01-02T10:00:00.000Z"); // Creator
  assert.equal(nextRunAt(now, true, 7, 3_600_000).toISOString(), "2026-12-26T10:00:00.000Z"); // Team
  assert.equal(nextRunAt(now, false, 14, 3_600_000).toISOString(), "2026-12-19T11:00:00.000Z");
});

test("out of credits waits for the 1st of next month (UTC)", () => {
  assert.equal(nextMonthStart(new Date("2026-12-19T10:00:00Z")).toISOString(), "2027-01-01T00:00:00.000Z");
  assert.equal(nextMonthStart(new Date("2027-01-31T23:59:00Z")).toISOString(), "2027-02-01T00:00:00.000Z");
});

test("the out-of-credits summary is a valid stored summary carrying the reason", () => {
  const s = skippedSummary(new Date("2026-12-19T10:00:00Z"), weekStart("2026-12-19"), "Out of credits: a run needs 6, 2 left this month.", 3);
  assert.deepEqual(parseSummary(s), s);
  assert.equal(s.week, "2026-12-14");
  assert.equal(s.ready_for_you, 3);
  assert.deepEqual(s.notes, ["Out of credits: a run needs 6, 2 left this month."]);
});
