import "server-only";
import { brandToday } from "@/lib/dates";
import type { Db } from "@/lib/supabase/admin";
import { addDays } from "./types";

/** How far ahead Autopilot drafts, and what "ready for you" counts. */
export const DRAFT_AHEAD_DAYS = 7;

/** The rule behind "ready for your OK": drafts written, none picked, no text of its own yet, due within DRAFT_AHEAD_DAYS. */
export function isReadyForReview(
  item: { status: string; planned_for: string | null; body: string | null; draft_options: { chosen: boolean }[] },
  today: string,
): boolean {
  return (
    (item.status === "idea" || item.status === "drafting") &&
    item.planned_for !== null &&
    item.planned_for >= today &&
    item.planned_for <= addDays(today, DRAFT_AHEAD_DAYS - 1) &&
    item.draft_options.length > 0 &&
    !item.body?.trim() &&
    !item.draft_options.some((o) => o.chosen)
  );
}

/**
 * Posts due in the next 7 days (today included) that have draft options waiting and no pick yet:
 * "N posts ready for your OK". Ideas waiting in the plan count too. Used by the run report, Plan's
 * "Ready for you" strip and the weekly bot message, so all three say the same number.
 */
export async function countReadyForReview(db: Db, projectId: string): Promise<number> {
  const today = brandToday();
  const { data, error } = await db
    .from("content_items")
    .select("id, status, planned_for, body, draft_options!inner(chosen)")
    .eq("project_id", projectId)
    .in("status", ["idea", "drafting"])
    .gte("planned_for", today)
    .lte("planned_for", addDays(today, DRAFT_AHEAD_DAYS - 1));
  if (error) throw new Error(error.message);
  return data.filter((i) => isReadyForReview(i, today)).length;
}
