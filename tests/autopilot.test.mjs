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
