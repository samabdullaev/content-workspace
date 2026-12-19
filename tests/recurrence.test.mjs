// Pure rules behind recurring posts and the notifications bell. Run: npm run test:recurrence
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, occurrenceDates, repeatEnd, repeatLabel, weekdayOf } from "../src/lib/recurrence.ts";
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
  assert.equal(notificationHref("p", null), "/projects/p/home");
});
