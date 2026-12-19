import "server-only";
import { median } from "@/lib/research/channel-stats";
import { createClient } from "@/lib/supabase/server";
import { IMPORT_STATUSES, RUN_STATUSES, STALE_AFTER_MS, storedInsightsSchema, type HistoryRunView } from "./insights";

// Reads for the UI, with the signed-in user's session (RLS: members read).

type Supabase = Awaited<ReturnType<typeof createClient>>;

const asStatus = <T extends readonly string[]>(list: T, value: string, fallback: T[number]): T[number] => (list.includes(value) ? value : fallback);

async function toView(supabase: Supabase, run: { id: string; status: string; message: string | null; created_at: string; finished_at: string | null; insights: unknown }): Promise<HistoryRunView> {
  const { data: imports, error } = await supabase
    .from("history_imports")
    .select("id, platform, account, channel_id, status, posts_found, oldest_at, message, finished_at")
    .eq("run_id", run.id)
    .order("started_at");
  if (error) throw new Error(error.message);
  let status = asStatus(RUN_STATUSES, run.status, "failed");
  let message = run.message;
  // The background job has a hard time limit; a run still going long after it was cut off.
  if ((status === "running" || status === "learning") && Date.now() - Date.parse(run.created_at) > STALE_AFTER_MS) {
    status = "failed";
    message = "Stopped before it finished. Run it again.";
  }
  const insights = run.insights ? storedInsightsSchema.safeParse(run.insights) : null;
  return {
    id: run.id,
    status,
    message,
    createdAt: run.created_at,
    finishedAt: run.finished_at,
    imports: imports.map((i) => ({
      id: i.id,
      platform: i.platform,
      account: i.account,
      channelId: i.channel_id,
      status: status === "failed" && (i.status === "running" || i.status === "queued") ? "failed" : asStatus(IMPORT_STATUSES, i.status, "failed"),
      postsFound: i.posts_found,
      oldestAt: i.oldest_at,
      message: i.message,
      finishedAt: i.finished_at,
    })),
    insights: insights?.success ? insights.data : null,
  };
}

const RUN_COLUMNS = "id, status, message, created_at, finished_at, insights";

export async function loadHistoryRun(projectId: string, runId: string): Promise<HistoryRunView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("history_runs").select(RUN_COLUMNS).eq("project_id", projectId).eq("id", runId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toView(supabase, data) : null;
}

/** The newest run, and the newest run that learned something (they differ while a re-import runs or after a failure). */
export async function loadLatestHistory(projectId: string): Promise<{ latest: HistoryRunView | null; learned: HistoryRunView | null }> {
  const supabase = await createClient();
  const [latest, learned] = await Promise.all([
    supabase.from("history_runs").select(RUN_COLUMNS).eq("project_id", projectId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("history_runs").select(RUN_COLUMNS).eq("project_id", projectId).eq("status", "done").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (latest.error) throw new Error(latest.error.message);
  if (learned.error) throw new Error(learned.error.message);
  const [a, b] = await Promise.all([latest.data ? toView(supabase, latest.data) : null, learned.data && learned.data.id !== latest.data?.id ? toView(supabase, learned.data) : null]);
  return { latest: a, learned: a?.status === "done" ? a : b };
}

export type ChannelImportInfo = { lastImportAt: string | null; posts: number; running: boolean };

/** Per channel: when its history was last imported, how many posts, and whether an import is running now. */
export async function loadChannelImports(projectId: string): Promise<Record<string, ChannelImportInfo>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("history_imports")
    .select("channel_id, status, posts_found, started_at, finished_at")
    .eq("project_id", projectId)
    .not("channel_id", "is", null)
    .order("started_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const out: Record<string, ChannelImportInfo> = {};
  for (const row of data) {
    const id = row.channel_id!;
    const info = (out[id] ??= { lastImportAt: null, posts: 0, running: false });
    const fresh = Date.now() - Date.parse(row.started_at) < STALE_AFTER_MS;
    if ((row.status === "running" || row.status === "queued") && fresh) info.running = true;
    if (row.status === "done" && !info.lastImportAt) {
      info.lastImportAt = row.finished_at;
      info.posts = row.posts_found;
    }
  }
  return out;
}

export type ChannelBaseline = { channelId: string; medianViews: number; posts: number; from: string; to: string };

/**
 * "Before Postbrain": median views of each channel's imported posts published before the brand was
 * created in Postbrain. Public counters, approximate. Channels without view counts are left out.
 */
export async function loadHistoryBaselines(projectId: string): Promise<ChannelBaseline[]> {
  const supabase = await createClient();
  const { data: project, error: pErr } = await supabase.from("projects").select("created_at").eq("id", projectId).single();
  if (pErr) throw new Error(pErr.message);
  const { data, error } = await supabase
    .from("imported_posts")
    .select("channel_id, views, posted_at")
    .eq("project_id", projectId)
    .eq("source", "import")
    .not("channel_id", "is", null)
    .not("views", "is", null)
    .lt("posted_at", project.created_at)
    .order("posted_at", { ascending: true })
    .limit(5000);
  if (error) throw new Error(error.message);
  const byChannel = new Map<string, { views: number[]; from: string; to: string }>();
  for (const row of data) {
    const entry = byChannel.get(row.channel_id!) ?? { views: [], from: row.posted_at!, to: row.posted_at! };
    entry.views.push(row.views!);
    entry.to = row.posted_at!;
    byChannel.set(row.channel_id!, entry);
  }
  return [...byChannel.entries()]
    .filter(([, e]) => e.views.length >= 3)
    .map(([channelId, e]) => ({ channelId, medianViews: median(e.views)!, posts: e.views.length, from: e.from, to: e.to }));
}
