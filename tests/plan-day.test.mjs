// Which Calendar day a post sits on. Run: npm run test:plan-day
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayOf } from "../src/app/(app)/projects/[projectId]/plan/plan-rules.ts";

const base = { planned_for: "2026-12-23", scheduled_at: null, published_at: null };

test("a post published before its planned day sits on the day it went out", () => {
  // Regression: planned for Wed 23 Dec, published Sat 19 Dec 18:30 Tashkent (13:30 UTC), still shown on the 23rd.
  assert.equal(dayOf({ ...base, status: "published", published_at: "2026-12-19T13:30:00Z" }), "2026-12-19");
});

test("brand time decides the day: 20:00 UTC is already the next day in Tashkent", () => {
  assert.equal(dayOf({ ...base, status: "published", published_at: "2026-12-19T20:00:00Z" }), "2026-12-20");
});

test("scheduled posts sit on their send day, others on the planned day", () => {
  assert.equal(dayOf({ ...base, status: "scheduled", scheduled_at: "2026-12-21T05:00:00Z" }), "2026-12-21");
  assert.equal(dayOf({ ...base, status: "approved" }), "2026-12-23");
});
