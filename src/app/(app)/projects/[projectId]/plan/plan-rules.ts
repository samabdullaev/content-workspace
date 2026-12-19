// Plan page types and pure rules, shared by the server page, the server actions and the client views.
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
export type Status = Database["public"]["Enums"]["item_status"];
export type Role = Database["public"]["Enums"]["member_role"];

export type Item = Pick<
  Tables["content_items"]["Row"],
  "id" | "title" | "status" | "planned_for" | "rubric_id" | "channel_id" | "raw_input" | "scheduled_at" | "published_at" | "recurrence_id"
> & {
  draft_options: { chosen: boolean }[];
  /** The repeat rule this post belongs to (embedded from recurrences), for the ↻ label. */
  recurrence: Pick<Tables["recurrences"]["Row"], "every" | "weekdays"> | null;
};
export type Suggestion = Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "angle" | "planned_for" | "rubric_id">;
export type Rubric = Pick<Tables["rubrics"]["Row"], "id" | "name" | "color" | "per_month" | "active" | "channel_id">;
export type Channel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform">;

/** Statuses a person can move a post between freely. Scheduled and Published have their own flows. */
export const MOVABLE_STATUSES = ["idea", "drafting", "in_review", "approved"] as const;
/** Reviewers may only move posts between these (DB trigger guard_content_item_update). */
const REVIEW_STATUSES: Status[] = ["drafting", "in_review", "approved"];

export const BOARD_COLUMNS: { status: Status; hint: string; empty: string }[] = [
  { status: "idea", hint: "Notes, no drafts yet", empty: "New ideas land here" },
  { status: "drafting", hint: "Drafts being written", empty: "Drag here to start drafting" },
  { status: "in_review", hint: "Waiting for a reviewer", empty: "Drag here when it's ready for review" },
  { status: "approved", hint: "Ready to schedule", empty: "Drag here once it's approved" },
  { status: "scheduled", hint: "Goes out on its own", empty: "Drag an approved post here to pick a time" },
];

export type View = "calendar" | "board";

/** Channel filter value for posts that have no channel yet (channel_id null). */
export const NO_CHANNEL = "none";

export function isMovable(status: Status): status is (typeof MOVABLE_STATUSES)[number] {
  return (MOVABLE_STATUSES as readonly Status[]).includes(status);
}

/** The brand-local day ("YYYY-MM-DD") of a UTC timestamp. */
export function brandDayOf(timestamp: string) {
  return new Date(new Date(timestamp).getTime() + BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10);
}
/** The brand-local time ("HH:MM") of a UTC timestamp. */
export function brandTimeOf(timestamp: string) {
  return new Date(new Date(timestamp).getTime() + BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString().slice(11, 16);
}

/**
 * The day a post sits on: scheduled posts on their send day, published posts on the day they went out,
 * everything else on planned_for. (A post planned for the 23rd and published on the 19th sits on the 19th.)
 */
export function dayOf(item: Pick<Item, "status" | "planned_for" | "scheduled_at"> & Partial<Pick<Item, "published_at">>): string | null {
  if (item.status === "scheduled" && item.scheduled_at) return brandDayOf(item.scheduled_at);
  if (item.status === "published" && item.published_at) return brandDayOf(item.published_at);
  return item.planned_for;
}

/** Past its day and not on its way out. */
export function isLate(item: Pick<Item, "status" | "planned_for" | "scheduled_at">, today: string) {
  const day = dayOf(item);
  return day !== null && day < today && item.status !== "scheduled" && item.status !== "published";
}

export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${String(days).padStart(2, "0")}`, days };
}

/** Posts a month should have, from the active rubrics' per_month cadence. */
export function monthTarget(rubrics: Rubric[]) {
  return rubrics.filter((r) => r.active).reduce((sum, r) => sum + r.per_month, 0);
}

/**
 * Real gaps: runs of empty days (today onwards) longer than the rubrics' cadence allows.
 * With 8 posts a month the rhythm is about one every 4 days, so a 2-day pause is fine
 * but 5 empty days in a row is a gap. With no cadence there are no gaps.
 */
export function gapDays(month: string, today: string, occupied: Set<string>, rubrics: Rubric[]) {
  const gaps = new Set<string>();
  const target = monthTarget(rubrics);
  if (target === 0) return gaps;
  const { days } = monthBounds(month);
  const interval = days / target;
  let run: string[] = [];
  const flush = () => {
    if (run.length > interval) for (const d of run) gaps.add(d);
    run = [];
  };
  for (let d = 1; d <= days; d++) {
    const iso = `${month}-${String(d).padStart(2, "0")}`;
    if (iso < today) continue;
    if (occupied.has(iso)) flush();
    else run.push(iso);
  }
  flush();
  return gaps;
}

export type DropCheck = { ok: true; kind: "status" | "schedule" | "unschedule" | "date" | "accept" | "none" } | { ok: false; reason: string };

/** Board: can this post move into that column? Mirrors the DB guards. */
export function checkBoardDrop(item: Pick<Item, "status">, target: Status, role: Role): DropCheck {
  if (target === item.status) return { ok: true, kind: "none" };
  if (target === "published") return { ok: false, reason: "Published by Postbrain only" };
  if (item.status === "published") return { ok: false, reason: "Already published" };
  if (role === "reviewer" && !(REVIEW_STATUSES.includes(item.status) && REVIEW_STATUSES.includes(target))) {
    return { ok: false, reason: "Reviewers approve or send back" };
  }
  if (target === "scheduled") return item.status === "approved" ? { ok: true, kind: "schedule" } : { ok: false, reason: "Approve first" };
  if (item.status === "scheduled") return target === "approved" ? { ok: true, kind: "unschedule" } : { ok: false, reason: "Move back to Approved first" };
  return { ok: true, kind: "status" };
}

/** Can this post be dragged on the board at all? */
export function canDragOnBoard(item: Pick<Item, "status">, role: Role) {
  if (item.status === "published" || item.status === "archived") return false;
  return role !== "reviewer" || REVIEW_STATUSES.includes(item.status);
}

/** Calendar: only working posts move between days; scheduled ones follow their send time. */
export function canDragOnCalendar(item: Pick<Item, "status">, role: Role) {
  return role !== "reviewer" && isMovable(item.status);
}

/** Calendar: can a post (or an AI idea) land on that day? */
export function checkDayDrop(target: string | null, today: string, kind: "item" | "idea"): DropCheck {
  if (target === null) return kind === "idea" ? { ok: false, reason: "Ideas need a day" } : { ok: true, kind: "date" };
  if (target < today) return { ok: false, reason: "That day has passed" };
  return { ok: true, kind: kind === "idea" ? "accept" : "date" };
}

export function formatDay(iso: string, withWeekday = false) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...(withWeekday ? { weekday: "short" as const } : {}),
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}
