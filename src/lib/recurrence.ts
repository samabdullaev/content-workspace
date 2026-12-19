// Recurring posts: pure date rules shared by the server actions and the UI.
// Weekdays follow Postgres/JS: 0 = Sunday … 6 = Saturday (same as channel_slots.weekday).
// Dates are plain "YYYY-MM-DD" brand days, computed in UTC so there is no timezone drift.
// The rule mirrors public.recurrences: every (repeat_every enum), weekdays (weekly kinds only), weeks (horizon).

export const REPEAT_EVERY = ["day", "week", "two_weeks", "thirty_days"] as const;
export type RepeatEvery = (typeof REPEAT_EVERY)[number];

/** A rule as the UI edits it. `weekdays` is ignored (and stored as null) for "day" and "thirty_days". */
export type RepeatRule = { every?: RepeatEvery; weekdays: number[]; weeks: number };

/** What each kind is called, and how far ahead it can plan (in weeks; DB check: ≤ 12, ≤ 52 for 30 days). */
export const REPEAT_KINDS: Record<RepeatEvery, { label: string; usesWeekdays: boolean; horizons: { weeks: number; label: string }[] }> = {
  day: {
    label: "Every day",
    usesWeekdays: false,
    horizons: [
      { weeks: 1, label: "1 week" },
      { weeks: 2, label: "2 weeks" },
      { weeks: 4, label: "4 weeks" },
    ],
  },
  week: {
    label: "Every week",
    usesWeekdays: true,
    horizons: [
      { weeks: 4, label: "4 weeks" },
      { weeks: 8, label: "8 weeks" },
      { weeks: 12, label: "12 weeks" },
    ],
  },
  two_weeks: {
    label: "Every 2 weeks",
    usesWeekdays: true,
    horizons: [
      { weeks: 4, label: "4 weeks" },
      { weeks: 8, label: "8 weeks" },
      { weeks: 12, label: "12 weeks" },
    ],
  },
  thirty_days: {
    label: "Every 30 days",
    usesWeekdays: false,
    horizons: [
      { weeks: 13, label: "3 months" },
      { weeks: 26, label: "6 months" },
      { weeks: 52, label: "1 year" },
    ],
  },
};

/** Weekly horizons, kept for callers that only know weekly rules. */
export const REPEAT_WEEKS = [4, 8, 12] as const;
export type RepeatWeeks = (typeof REPEAT_WEEKS)[number];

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

/** Every date the rule covers from startsOn (inclusive), in order. A rule without `every` is weekly. */
export function occurrenceDates(startsOn: string, rule: RepeatRule): string[] {
  const every = rule.every ?? "week";
  const days = new Set(rule.weekdays);
  const out: string[] = [];
  for (let i = 0; i < rule.weeks * 7; i++) {
    const iso = addDays(startsOn, i);
    const take =
      every === "day"
        ? true
        : every === "thirty_days"
          ? i % 30 === 0
          : // Weekly kinds: chosen weekdays, in every week (or every other week) counted from startsOn.
            days.has(weekdayOf(iso)) && (every === "week" || Math.floor(i / 7) % 2 === 0);
    if (take) out.push(iso);
  }
  return out;
}

/** "every Fri", "every Mon and Thu", "every day" (weekday part of a weekly rule). */
export function repeatLabel(weekdays: number[]) {
  if (weekdays.length === 7) return "every day";
  const names = WEEKDAYS.filter((w) => weekdays.includes(w.day)).map((w) => w.short);
  if (names.length <= 1) return `every ${names[0] ?? ""}`.trim();
  return `every ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Any rule in words: "every day", "every Fri", "every 2 weeks on Mon and Fri", "every 30 days". */
export function ruleLabel(rule: { every?: RepeatEvery | null; weekdays?: number[] | null }) {
  const every = rule.every ?? "week";
  const weekdays = rule.weekdays ?? [];
  switch (every) {
    case "day":
      return "every day";
    case "thirty_days":
      return "every 30 days";
    case "two_weeks":
      return `every 2 weeks on ${repeatLabel(weekdays).replace(/^every /, "")}`;
    default:
      return repeatLabel(weekdays);
  }
}

/** Valid horizon for a kind: keeps the current one when it fits, otherwise the kind's first. */
export function fitWeeks(every: RepeatEvery, weeks: number) {
  const horizons = REPEAT_KINDS[every].horizons;
  return horizons.some((h) => h.weeks === weeks) ? weeks : horizons[0].weeks;
}

export function shortDate(iso: string) {
  return toDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
