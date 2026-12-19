// Recurring posts: pure date rules shared by the server actions and the UI.
// Weekdays follow Postgres/JS: 0 = Sunday … 6 = Saturday (same as channel_slots.weekday).
// Dates are plain "YYYY-MM-DD" brand days, computed in UTC so there is no timezone drift.

export const REPEAT_WEEKS = [4, 8, 12] as const;
export type RepeatWeeks = (typeof REPEAT_WEEKS)[number];
export type RepeatRule = { weekdays: number[]; weeks: number };

/** Monday first, the way people in Uzbekistan read a week. */
export const WEEKDAYS: { day: number; short: string; letter: string }[] = [
  { day: 1, short: "Mon", letter: "M" },
  { day: 2, short: "Tue", letter: "T" },
  { day: 3, short: "Wed", letter: "W" },
  { day: 4, short: "Thu", letter: "T" },
  { day: 5, short: "Fri", letter: "F" },
  { day: 6, short: "Sat", letter: "S" },
  { day: 0, short: "Sun", letter: "S" },
];

function toDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`);
}

export function addDays(iso: string, days: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function weekdayOf(iso: string) {
  return toDate(iso).getUTCDay();
}

/** Last day the rule covers: N weeks from the first day, inclusive. */
export function repeatEnd(startsOn: string, weeks: number) {
  return addDays(startsOn, weeks * 7 - 1);
}

/** Every chosen weekday from startsOn (inclusive) for the next N weeks, in order. */
export function occurrenceDates(startsOn: string, rule: RepeatRule): string[] {
  const days = new Set(rule.weekdays);
  const out: string[] = [];
  for (let i = 0; i < rule.weeks * 7; i++) {
    const iso = addDays(startsOn, i);
    if (days.has(weekdayOf(iso))) out.push(iso);
  }
  return out;
}

/** "every Fri", "every Mon and Thu", "every day". */
export function repeatLabel(weekdays: number[]) {
  if (weekdays.length === 7) return "every day";
  const names = WEEKDAYS.filter((w) => weekdays.includes(w.day)).map((w) => w.short);
  if (names.length <= 1) return `every ${names[0] ?? ""}`.trim();
  return `every ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function shortDate(iso: string) {
  return toDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
