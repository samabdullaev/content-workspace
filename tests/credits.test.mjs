// Credits arithmetic and labels (pure code, no network): meter, beta, usage summary.
// Run: npm run test:credits
import assert from "node:assert/strict";
import { test } from "node:test";
import { autopilotLabel, inBeta, meterLabel, myPlanSchema, summariseUsage, toMeter } from "../src/lib/credits.ts";

const plan = myPlanSchema.parse({
  plan: "creator",
  beta_until: "2027-01-31",
  monthly_credits: 300,
  credits_used: 88,
  resets_at: "2027-01-01T00:00:00+00:00",
  max_brands: 3,
  brands_owned: 1,
  autopilot_every_days: 14,
});

test("the sidebar meter reads credits left and the reset day", () => {
  assert.equal(meterLabel(toMeter(plan)), "212 of 300 credits left · resets 1 Jan");
  assert.equal(toMeter({ ...plan, credits_used: 320 }).left, 0, "never negative");
});

test("the beta runs through beta_until inclusive", () => {
  assert.equal(inBeta(plan, new Date("2027-01-31T23:00:00Z")), true);
  assert.equal(inBeta(plan, new Date("2027-02-01T00:00:00Z")), false);
  assert.equal(inBeta({ beta_until: null }), false);
});

test("usage is grouped by action, most credits first", () => {
  const rows = [
    { action: "draft_options", credits: 1 },
    { action: "market_research", credits: 8 },
    { action: "market_research_web", credits: 0 },
    { action: "draft_options", credits: 1 },
    { action: "autopilot", credits: 6 },
  ];
  assert.deepEqual(
    summariseUsage(rows).map((u) => [u.label, u.count, u.credits]),
    [
      ["Market research (+web)", 1, 8],
      ["Autopilot run", 1, 6],
      ["Drafts (3 options)", 2, 2],
      ["Market research web searches", 1, 0],
    ],
  );
  assert.deepEqual(summariseUsage([]), []);
});

test("Autopilot cadence labels", () => {
  assert.equal(autopilotLabel(null), "Off");
  assert.equal(autopilotLabel(7), "Weekly");
  assert.equal(autopilotLabel(14), "Every 2 weeks");
});
