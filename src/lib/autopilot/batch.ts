import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { anthropic, batchParams, logUsage, parseStructured, reserveFor, type Payer } from "@/lib/ai/client";
import { draftCall, saveDraftOptions, writeDraftOptions, type BrandContext, type DraftItem } from "@/lib/ai/draft-options";
import { draftSchema } from "@/lib/ai/prompts/draft";
import type { Db } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { AutopilotBudgetError } from "./budget";

// Draft-ahead through the Message Batches API (half price). One run reserves the budget and submits a batch;
// a later run (the run stays "partial", so it's called again within the hour) collects the results.
// Any request that errored, expired or came back unusable is drafted synchronously with the same reserved
// ai_usage row, so the budget is never spent twice. Collecting is idempotent: a post that already has text
// or drafts is skipped, so a crash mid-collect just repeats the safe part next time.
// Off switch: AUTOPILOT_DRAFT_BATCH=0 drafts synchronously as before.

export const BATCH_ENABLED = process.env.AUTOPILOT_DRAFT_BATCH !== "0";
/** Batches end within 24 hours; past this we stop waiting and draft synchronously. */
const GIVE_UP_MS = 26 * 3_600_000;
const FALLBACK_CONCURRENCY = 3;

type BatchRequest = { custom_id: string; item_id: string; usage_id: number };
export type DraftItemRow = DraftItem & { body: string | null; draft_options: { id: string }[] };

const ITEM_COLUMNS = "id, title, raw_input, angle, language, rubric_id, channel_id, status, body, draft_options(id)";

/** Writes options synchronously for each item, on reserved usage rows, a few at a time. */
async function draftNow(
  args: { db: Db; projectId: string; context: BrandContext; payer: Payer },
  work: { item: DraftItem; usageId: number }[],
): Promise<{ written: number; failed: number }> {
  let written = 0;
  let failed = 0;
  const queue = [...work];
  async function worker() {
    for (let w = queue.shift(); w; w = queue.shift()) {
      try {
        await writeDraftOptions({ ...args, item: w.item, notes: w.item.raw_input ?? "", usageId: w.usageId });
        written += 1;
      } catch (err) {
        failed += 1;
        console.error("autopilot draft failed:", w.item.id, err instanceof Error ? err.message : err);
      }
    }
  }
  await Promise.all(Array.from({ length: FALLBACK_CONCURRENCY }, worker));
  return { written, failed };
}

export type CollectOutcome = { written: number; failed: number; pending: number };

/** Collects this brand's open draft batch, if any. pending > 0: still processing, try again next run. */
export async function collectDraftBatch(args: { db: Db; projectId: string; context: BrandContext; payer: Payer }): Promise<CollectOutcome> {
  const { db, projectId } = args;
  const { data: row, error } = await db
    .from("autopilot_batches")
    .select("id, batch_id, requests, submitted_at")
    .eq("project_id", projectId)
    .eq("kind", "draft")
    .eq("status", "submitted")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return { written: 0, failed: 0, pending: 0 };
  const requests = row.requests as unknown as BatchRequest[];

  const batch = await anthropic().messages.batches.retrieve(row.batch_id);
  const tooOld = Date.now() - Date.parse(row.submitted_at) > GIVE_UP_MS;
  if (batch.processing_status !== "ended" && !tooOld) return { written: 0, failed: 0, pending: requests.length };

  const results = new Map<string, Anthropic.Messages.MessageBatchResult>();
  if (batch.processing_status === "ended") {
    for await (const r of await anthropic().messages.batches.results(row.batch_id)) results.set(r.custom_id, r.result);
  } else {
    await anthropic().messages.batches.cancel(row.batch_id).catch((err) => console.error("batch cancel failed:", err));
  }

  const { data: items, error: itemsError } = await db
    .from("content_items")
    .select(ITEM_COLUMNS)
    .eq("project_id", projectId)
    .in("id", requests.map((r) => r.item_id));
  if (itemsError) throw new Error(itemsError.message);
  const byId = new Map((items as DraftItemRow[]).map((i) => [i.id, i]));

  let saved = 0;
  let skipped = 0;
  const retry: { item: DraftItem; usageId: number }[] = [];
  for (const req of requests) {
    const result = results.get(req.custom_id);
    if (result?.type === "succeeded") await logUsage(req.usage_id, result.message.model, [result.message.usage], { batch: true });
    const item = byId.get(req.item_id);
    // Someone wrote or drafted it meanwhile (or it was deleted/moved on): leave it alone.
    if (!item || item.body?.trim() || item.draft_options.length > 0 || !["idea", "drafting"].includes(item.status)) {
      skipped += 1;
      continue;
    }
    if (result?.type === "succeeded") {
      try {
        const brand = args.context;
        const channel = brand.channels.find((c) => c.id === item.channel_id);
        await saveDraftOptions({ db, projectId, item, language: channel?.language ?? item.language, result: parseStructured(result.message, draftSchema) });
        saved += 1;
        continue;
      } catch (err) {
        console.error("autopilot batch result unusable:", item.id, err instanceof Error ? err.message : err);
      }
    }
    retry.push({ item, usageId: req.usage_id });
  }
  const fallback = await draftNow(args, retry);

  const outcome = { saved, skipped, fallback: fallback.written, failed: fallback.failed, batch_status: batch.processing_status };
  const { error: doneError } = await db
    .from("autopilot_batches")
    .update({ status: "collected", collected_at: new Date().toISOString(), outcome: outcome as unknown as Json })
    .eq("id", row.id);
  if (doneError) console.error("autopilot_batches update failed:", doneError.message);
  return { written: saved + fallback.written, failed: fallback.failed, pending: 0 };
}

export type SubmitOutcome = { submitted: number; written: number; failed: number; budgetHit: boolean };

/**
 * Reserves one budget action per item, then submits one batch for all of them. If the batch can't be
 * submitted or recorded, the reserved items are drafted synchronously right away.
 */
export async function submitDraftBatch(
  args: { db: Db; projectId: string; context: BrandContext; payer: Payer },
  items: DraftItem[],
): Promise<SubmitOutcome> {
  const { db, projectId, context, payer } = args;
  const reserved: { item: DraftItem; usageId: number }[] = [];
  let budgetHit = false;
  for (const item of items) {
    try {
      reserved.push({ item, usageId: await reserveFor(payer, projectId, "draft_options") });
    } catch (err) {
      if (err instanceof AutopilotBudgetError) {
        budgetHit = true;
        break;
      }
      throw err;
    }
  }
  if (reserved.length === 0) return { submitted: 0, written: 0, failed: 0, budgetHit };

  const requests: BatchRequest[] = reserved.map((r) => ({ custom_id: `u${r.usageId}`, item_id: r.item.id, usage_id: r.usageId }));
  let batchId: string | null = null;
  try {
    const params = await Promise.all(
      reserved.map(async (r) => {
        const { language: _language, ...spec } = await draftCall({ db, projectId, brand: context, item: r.item, notes: r.item.raw_input ?? "" });
        void _language;
        return { custom_id: `u${r.usageId}`, params: batchParams({ ...spec, schema: draftSchema }) };
      }),
    );
    const batch = await anthropic().messages.batches.create({ requests: params });
    batchId = batch.id;
    const { error } = await db
      .from("autopilot_batches")
      .insert({ project_id: projectId, kind: "draft", batch_id: batch.id, requests: requests as unknown as NonNullable<Json> });
    if (error) throw new Error(`autopilot_batches insert failed: ${error.message}`);
    return { submitted: reserved.length, written: 0, failed: 0, budgetHit };
  } catch (err) {
    console.error("autopilot draft batch not submitted, drafting now:", err instanceof Error ? err.message : err);
    if (batchId) await anthropic().messages.batches.cancel(batchId).catch(() => undefined);
    const now = await draftNow(args, reserved);
    return { submitted: 0, written: now.written, failed: now.failed, budgetHit };
  }
}
