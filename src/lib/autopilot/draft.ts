import "server-only";
import type { Payer } from "@/lib/ai/client";
import { writeDraftOptions, type BrandContext } from "@/lib/ai/draft-options";
import type { Db } from "@/lib/supabase/admin";
import { BATCH_ENABLED, collectDraftBatch, submitDraftBatch } from "./batch";
import { AutopilotBudgetError } from "./budget";
import { DRAFT_AHEAD_DAYS } from "./ready";
import { addDays } from "./types";

// Draft ahead: posts and waiting ideas due in the next 7 days with no text and no drafts get three options,
// through the same core as the editor's Draft button (src/lib/ai/draft-options.ts). The user only picks.
// A post someone already wrote (body) or drafted is left alone.
// With batching on (default, src/lib/autopilot/batch.ts) the drafts are written through the Message Batches API
// at half price: this run submits, a later run collects. `pending` > 0 tells the run to come back soon.

/** Hard cap per run; the weekly budget may stop it sooner. */
export const MAX_DRAFTS = 5;
const CONCURRENCY = 3;

export type DraftOutcome = { written: number; failed: number; budgetHit: boolean; waiting: number; pending: number };

export async function draftAhead({
  db,
  projectId,
  context,
  today,
  payer,
  max,
}: {
  db: Db;
  projectId: string;
  context: BrandContext;
  today: string;
  payer: Payer;
  max: number;
}): Promise<DraftOutcome> {
  // An open batch from an earlier run comes first; while it's processing, don't start another.
  const collected = BATCH_ENABLED ? await collectDraftBatch({ db, projectId, context, payer }) : { written: 0, failed: 0, pending: 0 };
  if (collected.pending > 0) return { written: 0, failed: 0, budgetHit: false, waiting: collected.pending, pending: collected.pending };

  const { data, error } = await db
    .from("content_items")
    .select("id, title, raw_input, angle, language, rubric_id, channel_id, status, body, draft_options(id)")
    .eq("project_id", projectId)
    .in("status", ["idea", "drafting"])
    .gte("planned_for", today)
    .lte("planned_for", addDays(today, DRAFT_AHEAD_DAYS - 1))
    .order("planned_for")
    .limit(40);
  if (error) throw new Error(error.message);
  const todo = data.filter((i) => !i.body?.trim() && i.draft_options.length === 0);
  const queue = todo.slice(0, Math.min(max, MAX_DRAFTS));

  if (BATCH_ENABLED && queue.length > 0) {
    const sent = await submitDraftBatch({ db, projectId, context, payer }, queue);
    return {
      written: collected.written + sent.written,
      failed: collected.failed + sent.failed,
      budgetHit: sent.budgetHit,
      waiting: todo.length - sent.written,
      pending: sent.submitted,
    };
  }

  let written = 0;
  let failed = 0;
  let budgetHit = false;
  async function worker() {
    for (let item = queue.shift(); item && !budgetHit; item = queue.shift()) {
      try {
        await writeDraftOptions({ db, projectId, item, notes: item.raw_input ?? "", payer, context });
        written += 1;
      } catch (err) {
        if (err instanceof AutopilotBudgetError) budgetHit = true;
        else {
          failed += 1;
          console.error("autopilot draft failed:", item.id, err instanceof Error ? err.message : err);
        }
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return { written: collected.written + written, failed: collected.failed + failed, budgetHit, waiting: todo.length - written, pending: 0 };
}
