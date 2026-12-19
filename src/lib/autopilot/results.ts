import "server-only";
import { TelegramPreviewError, fetchChannelPage, parseChannelHandle } from "@/lib/onboarding/telegram-preview";
import type { PreviewPost } from "@/lib/onboarding/telegram-html";
import type { Db } from "@/lib/supabase/admin";

// Auto results: views and reactions of the brand's published Telegram posts, read from the channel's public
// preview (t.me/s/<handle>?before=<id>) and stored as post_metrics rows with source 'telegram_preview'
// (approximate: Telegram rounds counters like 1.2K). No AI involved.
//
// Posts the team already logs by hand are left alone: their manual numbers (leads, clicks, notes) stay the
// latest capture instead of being shadowed by a partial automatic one.

const LOOKBACK_DAYS = 21;
/** Hard caps per run. */
const MAX_POSTS = 20;
const MAX_PAGES_PER_CHANNEL = 3;
/** Don't capture the same post twice within this window. */
const RECAPTURE_AFTER_MS = 3 * 86_400_000;

type Target = { itemId: string; messageId: number };

export type ResultsOutcome = { logged: number; checked: number; failedChannels: string[] };

export async function ingestTelegramResults(db: Db, projectId: string): Promise<ResultsOutcome> {
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const { data: items, error } = await db
    .from("content_items")
    .select("id, external_post_id, channel:channels!inner(platform, handle)")
    .eq("project_id", projectId)
    .eq("status", "published")
    .eq("channel.platform", "telegram")
    .not("external_post_id", "is", null)
    .gte("published_at", since)
    .order("published_at", { ascending: false })
    .limit(MAX_POSTS);
  if (error) throw new Error(error.message);
  if (items.length === 0) return { logged: 0, checked: 0, failedChannels: [] };

  const { data: metrics, error: metricsError } = await db
    .from("post_metrics")
    .select("item_id, source, captured_at")
    .eq("project_id", projectId)
    .in("item_id", items.map((i) => i.id));
  if (metricsError) throw new Error(metricsError.message);
  const manual = new Set(metrics.filter((m) => m.source === "manual").map((m) => m.item_id));
  const recent = new Set(metrics.filter((m) => Date.parse(m.captured_at) > Date.now() - RECAPTURE_AFTER_MS).map((m) => m.item_id));

  // Group by public channel username; private channels (no handle) have no preview to read.
  const byChannel = new Map<string, Target[]>();
  for (const item of items) {
    const handle = item.channel.handle ? parseChannelHandle(item.channel.handle) : null;
    const messageId = Number(item.external_post_id);
    if (!handle || !Number.isSafeInteger(messageId) || messageId <= 0) continue;
    if (manual.has(item.id) || recent.has(item.id)) continue;
    byChannel.set(handle, [...(byChannel.get(handle) ?? []), { itemId: item.id, messageId }]);
  }

  const rows: { project_id: string; item_id: string; views: number | null; reactions: number | null; source: "telegram_preview" }[] = [];
  const failedChannels: string[] = [];
  let checked = 0;
  for (const [handle, targets] of byChannel) {
    checked += targets.length;
    try {
      const found = await readPosts(handle, targets.map((t) => t.messageId));
      for (const t of targets) {
        const post = found.get(t.messageId);
        if (!post || (post.views === null && post.reactions === null)) continue;
        rows.push({ project_id: projectId, item_id: t.itemId, views: post.views, reactions: post.reactions, source: "telegram_preview" });
      }
    } catch (err) {
      if (!(err instanceof TelegramPreviewError)) console.error("autopilot results:", err);
      failedChannels.push(handle);
    }
  }

  if (rows.length > 0) {
    const { error: insertError } = await db.from("post_metrics").insert(rows);
    if (insertError) throw new Error(insertError.message);
  }
  return { logged: rows.length, checked, failedChannels };
}

/** Reads preview pages ending at the newest wanted message, then older pages for any still missing. */
async function readPosts(handle: string, wanted: number[]): Promise<Map<number, PreviewPost>> {
  const found = new Map<number, PreviewPost>();
  let missing = [...new Set(wanted)].sort((a, b) => b - a);
  for (let page = 0; page < MAX_PAGES_PER_CHANNEL && missing.length > 0; page += 1) {
    const result = await fetchChannelPage(handle, missing[0] + 1);
    const ids = result.posts.flatMap((p) => (p.id === null ? [] : [p.id]));
    for (const p of result.posts) if (p.id !== null && missing.includes(p.id)) found.set(p.id, p);
    if (ids.length === 0) break;
    const oldest = Math.min(...ids);
    // Deleted messages never show up: drop anything the page already covered.
    missing = missing.filter((id) => !found.has(id) && id < oldest);
  }
  return found;
}
