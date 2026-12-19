import "server-only";
import { createHash } from "node:crypto";
import { AiError } from "@/lib/ai/client";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { STATS_SOURCE_LABEL } from "@/lib/research/channel-stats";
import { TelegramPreviewError, parseChannelHandle } from "@/lib/onboarding/telegram-preview";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { parseWebsite, parseYouTube, type HistoryPlatform, type PastePlatform } from "./accounts";
import { STALE_AFTER_MS } from "./insights";
import { learnFromHistory } from "./learn";
import { computeHistoryStats } from "./stats";
import { readTelegramHistory } from "./telegram";
import { YouTubeHistoryError, readYouTubeHistory } from "./youtube";
import { summariseWebsite, websiteSummaryText } from "./website";

// One history run: read each account (sequentially, politely), store the posts, then learn.
// Every database write here uses the admin client (users have no write policies on these tables);
// owner/editor access is checked by the caller and re-checked right before each write.

type Admin = ReturnType<typeof createAdminClient>;
export type PlannedImport = { platform: Extract<HistoryPlatform, "telegram" | "youtube" | "website">; account: string; channelId: string | null };
export type PastedAccount = { platform: PastePlatform; account: string | null; channelId: string | null; posts: string[] };

export class HistoryAccessError extends Error {}

async function assertCanEdit(admin: Admin, projectId: string, userId: string) {
  const { data } = await admin.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
  if (!data || data.role === "reviewer") throw new HistoryAccessError("You no longer have edit access to this brand.");
}

/** A run that's still "running" long after the background job's limit was cut off; mark it so. */
async function closeStaleRuns(admin: Admin, projectId: string) {
  const before = new Date(Date.now() - STALE_AFTER_MS).toISOString();
  await admin
    .from("history_runs")
    .update({ status: "failed", message: "Stopped before it finished. Run it again.", finished_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .in("status", ["running", "learning"])
    .lt("created_at", before);
}

/** True while another run for this brand is still going (one at a time per brand). */
export async function runInProgress(projectId: string): Promise<boolean> {
  const admin = createAdminClient();
  await closeStaleRuns(admin, projectId);
  const { count } = await admin.from("history_runs").select("id", { count: "exact", head: true }).eq("project_id", projectId).in("status", ["running", "learning"]);
  return (count ?? 0) > 0;
}

const pasteId = (text: string) => `paste:${createHash("sha256").update(text).digest("hex").slice(0, 32)}`;

/** Creates the run and its import rows; pasted posts are stored right away (nothing to fetch). */
export async function createHistoryRun(projectId: string, userId: string, planned: PlannedImport[], pasted: PastedAccount[]): Promise<string> {
  const admin = createAdminClient();
  await assertCanEdit(admin, projectId, userId);
  const { data: run, error } = await admin.from("history_runs").insert({ project_id: projectId, created_by: userId, status: "running" }).select("id").single();
  if (error) throw new Error(`history_runs insert failed: ${error.message}`);

  for (const p of pasted) {
    if (p.posts.length === 0) continue;
    const { error: postError } = await admin.from("imported_posts").upsert(
      p.posts.map((text) => ({
        project_id: projectId,
        channel_id: p.channelId,
        platform: p.platform,
        external_id: pasteId(text),
        text,
        source: "paste",
        imported_at: new Date().toISOString(),
      })),
      { onConflict: "project_id,platform,external_id" },
    );
    if (postError) throw new Error(`imported_posts paste failed: ${postError.message}`);
  }

  const rows = [
    ...planned.map((p) => ({ run_id: run.id, project_id: projectId, channel_id: p.channelId, platform: p.platform, account: p.account, status: "queued" })),
    ...pasted
      .filter((p) => p.posts.length > 0)
      .map((p) => ({
        run_id: run.id,
        project_id: projectId,
        channel_id: p.channelId,
        platform: p.platform,
        account: p.account ?? p.platform,
        status: "done",
        posts_found: p.posts.length,
        message: "Pasted by you",
        finished_at: new Date().toISOString(),
      })),
  ];
  if (rows.length > 0) {
    const { error: importError } = await admin.from("history_imports").insert(rows);
    if (importError) throw new Error(`history_imports insert failed: ${importError.message}`);
  }
  return run.id;
}

type ImportRow = { id: string; platform: string; account: string; channel_id: string | null };
type Ctx = { admin: Admin; projectId: string; userId: string };

async function setImport(admin: Admin, id: string, patch: { status?: string; posts_found?: number; oldest_at?: string | null; message?: string | null; stats?: Json; finished_at?: string }) {
  const { error } = await admin.from("history_imports").update(patch).eq("id", id);
  if (error) console.error("history_imports update failed:", error.message);
}

async function importTelegram({ admin, projectId, userId }: Ctx, row: ImportRow) {
  const handle = parseChannelHandle(row.account);
  if (!handle) throw new TelegramPreviewError("That doesn't look like a Telegram channel username.");
  const history = await readTelegramHistory(handle, (read, oldest) => setImport(admin, row.id, { posts_found: read, oldest_at: oldest }));
  await assertCanEdit(admin, projectId, userId);
  const now = new Date().toISOString();
  const records = history.posts.map((p) => ({
    project_id: projectId,
    channel_id: row.channel_id,
    platform: "telegram",
    external_id: `${handle.toLowerCase()}/${p.id}`,
    url: p.url,
    posted_at: p.postedAt,
    text: p.text.slice(0, 10_000),
    views: p.views,
    reactions: p.reactions,
    forwards: null,
    media: [...p.media, ...(p.forwarded ? ["forwarded"] : [])],
    source: "import",
    imported_at: now,
  }));
  for (let i = 0; i < records.length; i += 200) {
    const { error } = await admin.from("imported_posts").upsert(records.slice(i, i + 200), { onConflict: "project_id,platform,external_id" });
    if (error) throw new Error(`imported_posts upsert failed: ${error.message}`);
  }
  const stats = computeHistoryStats(
    { platform: "telegram", account: `@${handle}`, title: history.title, source: STATS_SOURCE_LABEL, subscribers: history.subscribers, posts: history.posts },
    { utcOffsetHours: BRAND_UTC_OFFSET_HOURS, now: Date.now() },
  );
  const oldest = history.posts.at(-1)?.postedAt ?? null;
  await setImport(admin, row.id, {
    status: "done",
    posts_found: history.posts.length,
    oldest_at: oldest,
    message: history.stoppedEarly ?? (history.posts.length === 0 ? "No posts in the last 12 months." : null),
    stats: stats as unknown as Json,
    finished_at: new Date().toISOString(),
  });
}

async function importYouTube({ admin, projectId, userId }: Ctx, row: ImportRow) {
  const ref = parseYouTube(row.account);
  if (!ref) throw new YouTubeHistoryError("Check the YouTube channel link.");
  const history = await readYouTubeHistory(ref);
  await setImport(admin, row.id, { posts_found: history.posts.length });
  await assertCanEdit(admin, projectId, userId);
  const now = new Date().toISOString();
  if (history.posts.length > 0) {
    const { error } = await admin.from("imported_posts").upsert(
      history.posts.map((p) => ({
        project_id: projectId,
        channel_id: row.channel_id,
        platform: "youtube",
        external_id: p.videoId,
        url: p.url,
        posted_at: p.postedAt,
        text: p.text,
        views: p.views,
        reactions: p.reactions,
        media: ["video"],
        source: "import",
        imported_at: now,
      })),
      { onConflict: "project_id,platform,external_id" },
    );
    if (error) throw new Error(`imported_posts upsert failed: ${error.message}`);
  }
  const stats = computeHistoryStats(
    { platform: "youtube", account: row.account, title: history.title, source: history.source, subscribers: history.subscribers, posts: history.posts },
    { utcOffsetHours: BRAND_UTC_OFFSET_HOURS, now: Date.now() },
  );
  await setImport(admin, row.id, {
    status: "done",
    posts_found: history.posts.length,
    oldest_at: history.posts.at(-1)?.postedAt ?? null,
    message: history.note ?? (history.posts.length === 0 ? "No videos in the last 12 months." : null),
    stats: stats as unknown as Json,
    finished_at: new Date().toISOString(),
  });
}

async function importWebsite({ admin, projectId, userId }: Ctx, row: ImportRow) {
  const url = parseWebsite(row.account);
  if (!url) throw new AiError("Check the website address.");
  const summary = await summariseWebsite(url, userId, projectId);
  await assertCanEdit(admin, projectId, userId);
  const { error } = await admin.from("imported_posts").upsert(
    {
      project_id: projectId,
      channel_id: null,
      platform: "website",
      external_id: url.toString().replace(/\/$/, ""),
      url: url.toString(),
      text: websiteSummaryText(summary),
      source: "web_summary",
      imported_at: new Date().toISOString(),
    },
    { onConflict: "project_id,platform,external_id" },
  );
  if (error) throw new Error(`imported_posts website failed: ${error.message}`);
  await setImport(admin, row.id, { status: "done", posts_found: summary.pages.length, message: `Read ${summary.pages.length} page${summary.pages.length === 1 ? "" : "s"}`, finished_at: new Date().toISOString() });
}

function plainError(error: unknown): string | null {
  if (error instanceof TelegramPreviewError || error instanceof YouTubeHistoryError || error instanceof AiError || error instanceof HistoryAccessError) {
    return error.message.slice(0, 500);
  }
  return null;
}

/**
 * Reads every queued account of the run, then learns. Runs in the background (after()) and never
 * throws: every failure ends up as a plain-language message on the run or the import row.
 */
export async function executeHistoryRun(runId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: run, error } = await admin.from("history_runs").select("id, project_id, created_by").eq("id", runId).single();
  if (error || !run.created_by) {
    console.error("history run not found", runId, error?.message);
    return;
  }
  const ctx: Ctx = { admin, projectId: run.project_id, userId: run.created_by };
  const finish = async (status: "done" | "failed", patch: { message?: string | null; insights?: Json } = {}) => {
    const { error: e } = await admin.from("history_runs").update({ status, ...patch, finished_at: new Date().toISOString() }).eq("id", runId);
    if (e) console.error("history_runs update failed:", e.message);
  };

  try {
    const { data: imports, error: importsError } = await admin
      .from("history_imports")
      .select("id, platform, account, channel_id")
      .eq("run_id", runId)
      .eq("status", "queued")
      .order("started_at");
    if (importsError) throw new Error(importsError.message);

    for (const row of imports) {
      await setImport(admin, row.id, { status: "running" });
      try {
        if (row.platform === "telegram") await importTelegram(ctx, row);
        else if (row.platform === "youtube") await importYouTube(ctx, row);
        else if (row.platform === "website") await importWebsite(ctx, row);
      } catch (e) {
        if (e instanceof HistoryAccessError) throw e;
        const message = plainError(e);
        if (!message) console.error("history import failed:", row.platform, e);
        await setImport(admin, row.id, { status: "failed", message: message ?? "Couldn't read this account. Try again later.", finished_at: new Date().toISOString() });
      }
    }

    await admin.from("history_runs").update({ status: "learning" }).eq("id", runId);
    const learned = await learnFromHistory(ctx.projectId, ctx.userId);
    if (!learned) return await finish("failed", { message: "Nothing could be read from these accounts, so there was nothing to learn from." });

    // The learning call takes a while: re-check edit access right before writing to the brand.
    await assertCanEdit(admin, ctx.projectId, ctx.userId);
    if (learned.newSamples.length > 0) {
      const { data: profile, error: pErr } = await admin.from("brand_profiles").select("voice_samples").eq("project_id", ctx.projectId).single();
      if (pErr) throw new Error(pErr.message);
      const merged = [...profile.voice_samples, ...learned.newSamples.filter((s) => !profile.voice_samples.includes(s))].slice(0, 12);
      const { error: uErr } = await admin.from("brand_profiles").update({ voice_samples: merged }).eq("project_id", ctx.projectId);
      if (uErr) throw new Error(uErr.message);
    }
    if (learned.rules.length > 0) {
      const { error: rErr } = await admin
        .from("brand_rules")
        .insert(learned.rules.map((r) => ({ project_id: ctx.projectId, kind: r.kind, text: r.text, evidence: r.evidence, source: "history" as const, status: "proposed" as const })));
      if (rErr) throw new Error(rErr.message);
    }
    await finish("done", { insights: learned.insights as unknown as Json });
  } catch (e) {
    const message = plainError(e);
    if (!message) console.error("history run failed:", e);
    await finish("failed", { message: message ?? "Something went wrong while learning. Try again." });
  }
}
