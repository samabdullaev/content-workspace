// "Published" for the streak and the brand cards: an idea counts once, when its first version went out.
// Run: npm run test:published
import assert from "node:assert/strict";
import { test } from "node:test";
import { firstPublishedPerIdea } from "../src/lib/streak.ts";

test("a per-channel version alone counts its idea as published", () => {
  // Regression: a LinkedIn version (child) published, its Telegram original not: the streak said 0/3.
  const rows = [{ id: "li", parent_id: "idea", published_at: "2026-12-19T13:15:00Z" }];
  assert.deepEqual(firstPublishedPerIdea(rows), ["2026-12-19T13:15:00Z"]);
});

test("an idea published on two channels counts once, at its first publish", () => {
  const rows = [
    { id: "idea", parent_id: null, published_at: "2026-12-20T05:00:00Z" },
    { id: "li", parent_id: "idea", published_at: "2026-12-19T13:15:00Z" },
    { id: "other", parent_id: null, published_at: "2026-12-21T05:00:00Z" },
  ];
  assert.deepEqual(firstPublishedPerIdea(rows).sort(), ["2026-12-19T13:15:00Z", "2026-12-21T05:00:00Z"]);
});

test("rows without a publish time are ignored", () => {
  assert.deepEqual(firstPublishedPerIdea([{ id: "a", parent_id: null, published_at: null }]), []);
});
