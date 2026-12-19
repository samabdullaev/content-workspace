// Pure rules behind recurring posts and the notifications bell. Run: npm run test:recurrence
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, fitWeeks, occurrenceDates, REPEAT_KINDS, repeatEnd, repeatLabel, ruleLabel, weekdayOf } from "../src/lib/recurrence.ts";
import { notificationHref, notificationText } from "../src/lib/notification-text.ts";

test("weekdays follow JS: 2027-01-01 is a Friday (5)", () => {
  assert.equal(weekdayOf("2027-01-01"), 5);
  assert.equal(weekdayOf("2027-01-03"), 0);
});

test("every Friday for 4 weeks gives 4 Fridays starting on the first day", () => {
  assert.deepEqual(occurrenceDates("2027-01-01", { weekdays: [5], weeks: 4 }), ["2027-01-01", "2027-01-08", "2027-01-15", "2027-01-22"]);
});

test("a start mid-week only includes days inside the N-week window", () => {
  // Wed 23 Dec 2026, Mon + Fri, 1 week: Fri 25 Dec and Mon 28 Dec.
  assert.deepEqual(occurrenceDates("2026-12-23", { weekdays: [1, 5], weeks: 1 }), ["2026-12-25", "2026-12-28"]);
});

test("12 weeks of every day is 84 posts and crosses the year", () => {
  const dates = occurrenceDates("2026-12-20", { weekdays: [0, 1, 2, 3, 4, 5, 6], weeks: 12 });
  assert.equal(dates.length, 84);
  assert.equal(dates[dates.length - 1], repeatEnd("2026-12-20", 12));
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("repeat labels read Monday-first", () => {
  assert.equal(repeatLabel([5]), "every Fri");
  assert.equal(repeatLabel([5, 1]), "every Mon and Fri");
  assert.equal(repeatLabel([0, 1, 3]), "every Mon, Wed and Sun");
  assert.equal(repeatLabel([0, 1, 2, 3, 4, 5, 6]), "every day");
});

test("notification sentences per kind", () => {
  assert.equal(notificationText({ kind: "review_requested", title: "Launch", actor: "Aziza", payload: {} }), "Aziza asked you to review “Launch”");
  assert.equal(notificationText({ kind: "approved", title: "Launch", actor: null, payload: {} }), "“Launch” was approved");
  assert.equal(notificationText({ kind: "published", title: null, actor: null, payload: {} }), "A post was published");
  assert.equal(
    notificationText({ kind: "publish_failed", title: "Launch", actor: null, payload: { error: "chat not found" } }),
    "“Launch” didn't go out: chat not found",
  );
  assert.equal(notificationText({ kind: "autopilot_ready", title: null, actor: null, payload: { ready: 1 } }), "Autopilot: 1 post ready for your OK this week");
  assert.equal(notificationHref("p", "i"), "/projects/p/items/i");
  assert.equal(notificationHref("p", null), "/projects/p/plan");
});

// ---------- repeat kinds (every day / 2 weeks / 30 days) ----------

test("every day covers every date in the window, whatever weekdays say", () => {
  const dates = occurrenceDates("2027-01-01", { every: "day", weekdays: [], weeks: 1 });
  assert.equal(dates.length, 7);
  assert.equal(dates[0], "2027-01-01");
  assert.equal(dates[6], "2027-01-07");
});

test("every 2 weeks takes the chosen weekdays in weeks 1, 3, 5…", () => {
  // Fri 1 Jan 2027, Fridays, 4 weeks: 1 Jan and 15 Jan.
  assert.deepEqual(occurrenceDates("2027-01-01", { every: "two_weeks", weekdays: [5], weeks: 4 }), ["2027-01-01", "2027-01-15"]);
  // Wed 23 Dec 2026, Mon + Fri, 4 weeks: week 1 (25, 28 Dec), week 3 (8, 11 Jan).
  assert.deepEqual(occurrenceDates("2026-12-23", { every: "two_weeks", weekdays: [1, 5], weeks: 4 }), [
    "2026-12-25",
    "2026-12-28",
    "2027-01-08",
    "2027-01-11",
  ]);
});

test("every 30 days counts 30 days from the first day", () => {
  assert.deepEqual(occurrenceDates("2027-01-01", { every: "thirty_days", weekdays: [], weeks: 13 }), [
    "2027-01-01",
    "2027-01-31",
    "2027-03-02",
    "2027-04-01",
  ]);
  assert.equal(occurrenceDates("2027-01-01", { every: "thirty_days", weekdays: [], weeks: 52 }).length, 13);
});

test("a rule without `every` stays weekly (rows made before repeat kinds)", () => {
  assert.deepEqual(
    occurrenceDates("2027-01-01", { weekdays: [5], weeks: 4 }),
    occurrenceDates("2027-01-01", { every: "week", weekdays: [5], weeks: 4 }),
  );
});

test("rule labels per kind", () => {
  assert.equal(ruleLabel({ every: "day", weekdays: null }), "every day");
  assert.equal(ruleLabel({ every: "week", weekdays: [5] }), "every Fri");
  assert.equal(ruleLabel({ every: "two_weeks", weekdays: [1, 5] }), "every 2 weeks on Mon and Fri");
  assert.equal(ruleLabel({ every: "thirty_days", weekdays: null }), "every 30 days");
  assert.equal(ruleLabel({ weekdays: [1] }), "every Mon");
});

test("horizons stay inside the DB check and switch sensibly between kinds", () => {
  for (const [every, kind] of Object.entries(REPEAT_KINDS)) {
    for (const h of kind.horizons) assert.ok(h.weeks >= 1 && h.weeks <= (every === "thirty_days" ? 52 : 12), `${every} ${h.weeks}`);
  }
  assert.equal(fitWeeks("two_weeks", 8), 8);
  assert.equal(fitWeeks("thirty_days", 8), 13);
  assert.equal(fitWeeks("day", 12), 1);
});
