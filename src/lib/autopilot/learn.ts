import "server-only";
import type { Payer } from "@/lib/ai/client";
import type { Db } from "@/lib/supabase/admin";
import { runResultsReview } from "@/app/(app)/projects/[projectId]/results/review";
import { shiftMonth } from "@/app/(app)/projects/[projectId]/results/stats";

// Learn: once at least 3 posts have new results since the last automatic review, run "what worked" for the
// current month (or last month early in a month), through the same core as the Results page button.
// Proposed rules land in Brand brain with their evidence; the founder accepts or dismisses them.

export const MIN_NEW_RESULTS = 3;

export type LearnOutcome = { ran: boolean; proposed: number; newResults: number; note?: string };

export async function learnFromResults({
  db,
  projectId,
  lastReviewAt,
  today,
  payer,
}: {
  db: Db;
  projectId: string;
  lastReviewAt: string | null;
  today: string;
  payer: Payer;
}): Promise<LearnOutcome> {
  let query = db.from("post_metrics").select("item_id").eq("project_id", projectId);
  if (lastReviewAt) query = query.gt("captured_at", lastReviewAt);
  const { data, error } = await query.limit(1000);
  if (error) throw new Error(error.message);
  const newResults = new Set(data.map((m) => m.item_id)).size;
  if (newResults < MIN_NEW_RESULTS) return { ran: false, proposed: 0, newResults };

  const month = today.slice(0, 7);
  for (const m of [month, shiftMonth(month, -1)]) {
    const outcome = await runResultsReview({ db, projectId, month: m, payer });
    if ("error" in outcome) continue;
    return { ran: true, proposed: outcome.proposed, newResults };
  }
  return { ran: false, proposed: 0, newResults, note: "Not enough posts with results in one month yet." };
}
