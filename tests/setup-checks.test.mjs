// The one definition of setup progress (sidebar, Calendar card and /start). Run: npm run test:setup
import assert from "node:assert/strict";
import { test } from "node:test";
import { SETUP_CHECK_KEYS, setupChecks } from "../src/lib/setup-checks.ts";

const none = { brainBuilt: false, onboardingRulesWaiting: 0, pillars: 0, reviewed: 0, approved: 0, planSuggestions: 0, autopilotHasRun: false };
const doneKeys = (facts) => setupChecks({ ...none, ...facts }).filter((c) => c.done).map((c) => c.key);

test("five checks, in setup order, each with a label and a sentence", () => {
  const checks = setupChecks(none);
  assert.deepEqual(checks.map((c) => c.key), [...SETUP_CHECK_KEYS]);
  for (const c of checks) assert.ok(c.label && c.sentence);
  assert.deepEqual(doneKeys({}), []);
});

test("the brand counts once the brain is built and its onboarding rules are reviewed", () => {
  assert.deepEqual(doneKeys({ brainBuilt: true, onboardingRulesWaiting: 3 }), []);
  assert.deepEqual(doneKeys({ brainBuilt: true }), ["brand"]);
});

test("the first post's AI ideas alone don't plan the month", () => {
  // A brand right after its first post: reviewed and approved, but no month-plan ideas and no Autopilot run yet.
  assert.deepEqual(doneKeys({ brainBuilt: true, pillars: 1, reviewed: 1, approved: 1 }), ["brand", "pillars", "post", "publish"]);
});

test("the month counts with waiting plan ideas or after Autopilot has run", () => {
  assert.ok(doneKeys({ planSuggestions: 4 }).includes("month"));
  assert.ok(doneKeys({ autopilotHasRun: true }).includes("month"));
});
