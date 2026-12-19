import "server-only";
import { AiError } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { runMarketResearch } from "@/lib/ai/research";
import { brandToday } from "@/lib/dates";
import { loadLatestBrief } from "@/lib/research/brief";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/database.types";
import { AutopilotBudgetError, autopilotPayer, chargeRun, estimateCost } from "./budget";
import { isContinuation, nextMonthStart, nextRunAt, skippedSummary } from "./cadence";
import { draftAhead, MAX_DRAFTS } from "./draft";
import { learnFromResults } from "./learn";
import { planAhead } from "./plan";
import { countReadyForReview } from "./ready";
import { ingestTelegramResults } from "./results";
import { scanWeek } from "./signals";
import { parseSignals, parseSummary, weekStart, type AutopilotSummary, type SignalsRow } from "./types";

// One Autopilot run for one brand: results → research + this week's scan → plan ahead → draft ahead + learn
// → report. Every step is idempotent (it only fills what's missing), so a run cut short by time picks up
// where it stopped on the next hourly call; counts then add up into one weekly summary.

type Settings = Database["public"]["Tables"]["brand_autopilot"]["Row"];
type Admin = ReturnType<typeof createAdminClient>;

const RETRY_PARTIAL_MS = 3_600_000;
const RETRY_NOT_ONBOARDED_MS = 6 * 3_600_000;
const CLAIM_STALE_MS = 10 * 60_000;
// Market research refreshes monthly (founder decision, docs/research/ai-costs.md); the weekly scan stays weekly.
const BRIEF_MAX_AGE_MS = 30 * 86_400_000;

/** Time each step needs before it's worth starting; otherwise it waits for the next call. */
const NEEDS_MS = { research: 120_000, plan: 75_000, draft: 60_000, learn: 45_000 };

export type RunResult =
  | { projectId: string; status: "done"; summary: AutopilotSummary }
  | { projectId: string; status: "skipped"; reason: string }
  | { projectId: string; status: "failed"; error: string };

/** Brands whose next run is due, oldest first. */
export async function dueBrands(admin: Admin, limit: number, projectId?: string) {
  let query = admin.from("brand_autopilot").select("project_id").eq("enabled", true).lte("next_run_at", new Date().toISOString());
  if (projectId) query = query.eq("project_id", projectId);
  const { data, error } = await query.order("next_run_at").limit(limit);
  if (error) throw new Error(error.message);
  return data.map((r) => r.project_id);
}

/** Compare-and-set claim, so two overlapping calls never run the same brand. */
async function claim(admin: Admin, projectId: string): Promise<Settings | null> {
  const now = new Date();
  const stale = new Date(now.getTime() - CLAIM_STALE_MS).toISOString();
  const { data, error } = await admin
    .from("brand_autopilot")
    .update({ running_since: now.toISOString() })
    .eq("project_id", projectId)
    .eq("enabled", true)
    .lte("next_run_at", now.toISOString())
    .or(`running_since.is.null,running_since.lt.${stale}`)
    .select("*");
  if (error) throw new Error(error.message);
  return data[0] ?? null;
}

async function release(admin: Admin, projectId: string, patch: Database["public"]["Tables"]["brand_autopilot"]["Update"]) {
  const { error } = await admin.from("brand_autopilot").update({ ...patch, running_since: null }).eq("project_id", projectId);
  if (error) console.error("autopilot release failed:", projectId, error.message);
}

export async function runBrand(projectId: string, deadlineAt: number): Promise<RunResult> {
  const admin = createAdminClient();
  const settings = await claim(admin, projectId);
  if (!settings) return { projectId, status: "skipped", reason: "not due or already running" };
  try {
    const context = await loadBrandContext(projectId, admin);
    if (!context.onboarded) {
      await release(admin, projectId, { next_run_at: new Date(Date.now() + RETRY_NOT_ONBOARDED_MS).toISOString() });
      return { projectId, status: "skipped", reason: "no brand brain yet" };
    }
    // Paid from the owner's monthly credits; cadence by the owner's plan (Creator 14 days, Team 7).
    const prev = parseSummary(settings.last_summary);
    const continuing = isContinuation(prev);
    const chargedAt = continuing && prev?.charged_at ? prev.charged_at : new Date().toISOString();
    const continuations = continuing ? (prev?.continuations ?? 0) + 1 : 0;
    const charge = await chargeRun(projectId, !continuing);
    if (!charge.ok) {
      const now = new Date();
      const summary = skippedSummary(now, weekStart(brandToday()), charge.message, await countReadyForReview(admin, projectId));
      await release(admin, projectId, {
        last_run_at: summary.ran_at,
        last_summary: summary as unknown as Json,
        // Out of credits: wait for the monthly reset. Not in the plan (Free): switch off.
        ...(charge.reason === "out_of_credits" ? { next_run_at: nextMonthStart(now).toISOString() } : { enabled: false }),
      });
      return { projectId, status: "skipped", reason: charge.message };
    }
    const run = await runSteps(admin, settings, context, deadlineAt);
    const reviewedAt = run.reviewedAt;
    const summary: AutopilotSummary = { ...run.summary, charged_at: chargedAt, continuations };
    await release(admin, projectId, {
      last_run_at: summary.ran_at,
      next_run_at: nextRunAt(Date.now(), summary.complete, charge.everyDays, RETRY_PARTIAL_MS).toISOString(),
      last_summary: summary as unknown as Json,
      ...(reviewedAt ? { last_review_at: reviewedAt } : {}),
    });
    return { projectId, status: "done", summary };
  } catch (err) {
    console.error("autopilot run failed:", projectId, err);
    await release(admin, projectId, { next_run_at: new Date(Date.now() + RETRY_PARTIAL_MS).toISOString() });
    return { projectId, status: "failed", error: err instanceof Error ? err.message : "unknown error" };
  }
}

function why(err: unknown) {
  if (err instanceof AutopilotBudgetError || err instanceof AiError) return err.message;
  return "unexpected error (logged)";
}

async function runSteps(admin: Admin, settings: Settings, context: Awaited<ReturnType<typeof loadBrandContext>>, deadlineAt: number) {
  const projectId = settings.project_id;
  const startedAt = new Date().toISOString();
  const left = () => deadlineAt - Date.now();
  const payer = autopilotPayer(projectId, settings.weekly_budget_actions);
  const today = brandToday();
  const week = weekStart(today);
  const notes: string[] = [];
  let complete = true;
  let searches = 0;

  // A partial run earlier this week: keep adding to its counts.
  const prev = parseSummary(settings.last_summary);
  const base = prev && !prev.complete && prev.week === week ? prev : null;

  // 1. Results, research and this week's scan don't depend on each other.
  const brief = await loadLatestBrief(projectId, admin);
  const briefStale = !brief || Date.now() - Date.parse(brief.created_at) > BRIEF_MAX_AGE_MS;
  const { data: signalsData } = await admin.from("market_signals").select("week, created_at, items, sources").eq("project_id", projectId).eq("week", week).maybeSingle();
  let signals: SignalsRow | null = parseSignals(signalsData);
  const webDeadline = Math.min(150_000, left() - NEEDS_MS.plan - NEEDS_MS.draft);

  const [results, research, scan] = await Promise.allSettled([
    ingestTelegramResults(admin, projectId),
    briefStale && webDeadline > 60_000
      ? runMarketResearch(projectId, null, { handles: brief?.inputs.handles ?? [], notes: brief?.inputs.notes ?? "" }, { payer, db: admin, deadlineMs: webDeadline })
      : Promise.resolve(null),
    !signals && webDeadline > 45_000 ? scanWeek({ projectId, context, week, today, payer, deadlineMs: Math.min(webDeadline, 120_000) }) : Promise.resolve(null),
  ]);
  if ((briefStale || !signals) && webDeadline <= 45_000) complete = false;

  const resultsLogged = results.status === "fulfilled" ? results.value.logged : 0;
  if (results.status === "rejected") notes.push(`Results: ${why(results.reason)}`);
  else if (results.value.failedChannels.length) notes.push(`Couldn't read @${results.value.failedChannels.join(", @")}.`);

  const researched = research.status === "fulfilled" && research.value !== null;
  if (research.status === "rejected") notes.push(`Market research: ${why(research.reason)}`);
  if (researched) searches += research.value!.brief.web_searches;

  if (scan.status === "fulfilled" && scan.value) {
    signals = scan.value.row;
    searches += scan.value.searches;
  } else if (scan.status === "rejected") notes.push(`Weekly scan: ${why(scan.reason)}`);

  // Fresh research changes the brand context every later prompt reads.
  const brand = researched ? await loadBrandContext(projectId, admin) : context;

  // 2. Plan the next 14 days.
  let planned = 0;
  if (left() > NEEDS_MS.plan) {
    try {
      const plan = await planAhead({ db: admin, projectId, context: brand, signals, today, payer });
      planned = plan.planned;
      if (plan.note) notes.push(plan.note);
    } catch (err) {
      notes.push(`Planning: ${why(err)}`);
    }
  } else complete = false;

  // 3. Draft what's due this week, and learn from new results, side by side.
  const [drafts, learn] = await Promise.allSettled([
    left() > NEEDS_MS.draft ? draftAhead({ db: admin, projectId, context: brand, today, payer, max: MAX_DRAFTS }) : Promise.resolve(null),
    left() > NEEDS_MS.learn ? learnFromResults({ db: admin, projectId, lastReviewAt: settings.last_review_at, today, payer }) : Promise.resolve(null),
  ]);
  let draftsWritten = 0;
  if (drafts.status === "fulfilled" && drafts.value) {
    draftsWritten = drafts.value.written;
    if (drafts.value.budgetHit) notes.push("Weekly budget used up before every post was drafted.");
    if (drafts.value.failed) notes.push(`${drafts.value.failed} draft(s) failed; they'll be tried next run.`);
    // Drafts sent as a batch (half price) are collected by the next call, within the hour.
    if (drafts.value.pending) {
      complete = false;
      notes.push(`${drafts.value.pending} draft(s) are being written; they'll appear within the hour.`);
    }
  } else if (drafts.status === "rejected") notes.push(`Drafting: ${why(drafts.reason)}`);
  else complete = false;

  let rulesProposed = 0;
  let reviewedAt: string | null = null;
  if (learn.status === "fulfilled" && learn.value) {
    rulesProposed = learn.value.proposed;
    if (learn.value.ran) reviewedAt = startedAt;
    if (learn.value.note) notes.push(learn.value.note);
  } else if (learn.status === "rejected") notes.push(`What worked: ${why(learn.reason)}`);

  // 4. Report.
  const ready = await countReadyForReview(admin, projectId);
  const cost = await estimateCost(projectId, startedAt, searches);
  const top = signals?.items[0] ?? null;
  const summary: AutopilotSummary = {
    ran_at: new Date().toISOString(),
    week,
    complete,
    results_logged: (base?.results_logged ?? 0) + resultsLogged,
    research_refreshed: (base?.research_refreshed ?? false) || researched,
    opportunities: signals?.items.length ?? 0,
    top_opportunity: top ? { title: top.title, why: top.why_it_matters } : null,
    ideas_planned: (base?.ideas_planned ?? 0) + planned,
    drafts_written: (base?.drafts_written ?? 0) + draftsWritten,
    rules_proposed: (base?.rules_proposed ?? 0) + rulesProposed,
    ready_for_you: ready,
    actions_used: (base?.actions_used ?? 0) + cost.actions,
    cost_usd: Math.round(((base?.cost_usd ?? 0) + cost.usd) * 1000) / 1000,
    notes: notes.slice(0, 8),
  };

  // One bot message a week, once the run is finished and something is waiting.
  if (complete && ready > 0) {
    const { error } = await admin.rpc("enqueue_autopilot_notifications", { p_project_id: projectId, p_week: week, p_ready: ready });
    if (error) console.error("autopilot notify failed:", error.message);
  }
  return { summary, reviewedAt };
}
