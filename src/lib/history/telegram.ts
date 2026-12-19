import "server-only";
import type { PreviewPost } from "@/lib/onboarding/telegram-html";
import { TelegramPreviewError, fetchChannelPage } from "@/lib/onboarding/telegram-preview";

// Pages back through a public channel's web preview (https://t.me/s/<handle>?before=<id>), newest first.
// Only that host is fetched (see telegram-preview.ts: validated handle, no redirects, timeout, size cap).
// Polite: one page at a time with a pause between pages.

export const HISTORY_MONTHS = 12;
export const MAX_POSTS = 600;
const MAX_PAGES = 45;
const PAUSE_MS = 300;
const BUDGET_MS = 150_000;

export type TelegramHistory = {
  handle: string;
  title: string;
  subscribers: number | null;
  /** Newest first, only posts within the last HISTORY_MONTHS months, at most MAX_POSTS. */
  posts: (PreviewPost & { id: number })[];
  /** Why reading stopped, in plain words, when it stopped early. */
  stoppedEarly: string | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function readTelegramHistory(
  handle: string,
  onProgress: (read: number, oldest: string | null) => Promise<void>,
  now = Date.now(),
): Promise<TelegramHistory> {
  const started = Date.now();
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - HISTORY_MONTHS);
  const cutoffMs = cutoff.getTime();

  const byId = new Map<number, PreviewPost & { id: number }>();
  let title = "";
  let subscribers: number | null = null;
  let before: number | undefined;
  let stoppedEarly: string | null = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    let result;
    try {
      result = await fetchChannelPage(handle, before);
    } catch (error) {
      // The first page failing means we can't read the channel at all; later pages keep what we have.
      if (page === 0) throw error;
      stoppedEarly = error instanceof TelegramPreviewError ? error.message : "Telegram stopped answering.";
      break;
    }
    if (page === 0) {
      title = result.title;
      subscribers = result.subscribers;
    }
    const fresh = result.posts.filter((p): p is PreviewPost & { id: number } => p.id !== null && !byId.has(p.id));
    if (fresh.length === 0) break;
    for (const p of fresh) byId.set(p.id, p);

    const oldest = Math.min(...fresh.map((p) => p.id));
    const oldestDate = fresh.find((p) => p.id === oldest)?.postedAt ?? null;
    await onProgress(byId.size, oldestDate);

    if (oldestDate && Date.parse(oldestDate) < cutoffMs) break;
    if (byId.size >= MAX_POSTS || oldest <= 1) break;
    if (Date.now() - started > BUDGET_MS) {
      stoppedEarly = "Stopped after 2.5 minutes of reading; the oldest posts were skipped.";
      break;
    }
    before = oldest;
    await sleep(PAUSE_MS);
  }

  const posts = [...byId.values()]
    .filter((p) => !p.postedAt || Date.parse(p.postedAt) >= cutoffMs)
    .sort((a, b) => b.id - a.id)
    .slice(0, MAX_POSTS);
  return { handle, title, subscribers, posts, stoppedEarly };
}
