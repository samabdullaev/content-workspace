import "server-only";
import { decodeEntities, htmlToText, parsePreviewPosts, parseSubscribers, type PreviewPost } from "./telegram-html";

// Reads recent posts from a public Telegram channel's web preview (https://t.me/s/<handle>).
// SSRF safety: the host is fixed, the handle is validated against Telegram's username format before
// it is put into the URL, redirects are never followed, and the read is capped by time and size.

const PREVIEW_HOST = "https://t.me/s/";
const TIMEOUT_MS = 5_000;
const MAX_BYTES = 1_500_000;
const MAX_POSTS = 12;
const MAX_POST_CHARS = 2_000;

// Same username rule as normaliseChannelUsername in src/lib/telegram.ts (letter first, 4–32 chars).
const USERNAME = /^[A-Za-z][A-Za-z0-9_]{3,31}$/;

export class TelegramPreviewError extends Error {}

/** "@uztech", "uztech", "t.me/uztech", "https://t.me/s/uztech" → "uztech"; anything else → null. */
export function parseChannelHandle(input: string): string | null {
  const trimmed = input
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?(t\.me|telegram\.me)\//i, "")
    .replace(/^s\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0];
  return USERNAME.test(trimmed) ? trimmed : null;
}

function meta(html: string, property: string) {
  const match = html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`, "i"));
  return match ? decodeEntities(match[1]).trim() : "";
}

async function readCapped(res: Response): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export type ChannelPreview = { handle: string; title: string; description: string; posts: string[] };

/**
 * One capped, no-redirect GET of https://t.me/s/<handle> (optionally ?before=<message id> for older pages);
 * the only URL this module ever fetches.
 */
async function fetchPreviewHtml(handle: string, before?: number): Promise<string> {
  if (!USERNAME.test(handle)) throw new TelegramPreviewError("That doesn't look like a Telegram channel username.");
  if (before !== undefined && !(Number.isSafeInteger(before) && before > 0)) throw new TelegramPreviewError("Invalid page.");

  let res: Response;
  try {
    res = await fetch(`${PREVIEW_HOST}${handle}${before !== undefined ? `?before=${before}` : ""}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      headers: { accept: "text/html" },
    });
  } catch {
    throw new TelegramPreviewError("Telegram didn't answer in time. Try again, or paste a few posts instead.");
  }
  // t.me redirects to the plain profile when a channel has no public preview (private, a user, or a bot).
  if (res.status >= 300 && res.status < 400) {
    throw new TelegramPreviewError(`@${handle} has no public post preview. Check it's a public channel, or paste posts instead.`);
  }
  if (!res.ok) throw new TelegramPreviewError("Couldn't read that channel. Try again, or paste a few posts instead.");
  if (!(res.headers.get("content-type") ?? "").includes("text/html")) {
    throw new TelegramPreviewError("Couldn't read that channel. Paste a few posts instead.");
  }
  return readCapped(res);
}

export async function fetchChannelPreview(handle: string): Promise<ChannelPreview> {
  const html = await fetchPreviewHtml(handle);
  // Only the post's own text block; quoted replies use js-message_reply_text and are skipped.
  const posts = [...html.matchAll(/<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/g)]
    .map((m) => htmlToText(m[1]).slice(0, MAX_POST_CHARS))
    .filter((text) => text.length >= 20);

  return {
    handle,
    title: meta(html, "og:title"),
    description: meta(html, "og:description"),
    // The page lists posts oldest first; keep the newest.
    posts: posts.slice(-MAX_POSTS).reverse(),
  };
}

export type ChannelPage = {
  handle: string;
  title: string;
  description: string;
  /** Approximate, as shown on the public preview; null when not shown. */
  subscribers: number | null;
  /** Newest first. Views and reactions are the public preview's counters (approximate). */
  posts: PreviewPost[];
};

/**
 * The same single preview page, with per-post metadata (date, views, reactions, media) for market research.
 * `before` reads the page of posts older than that message id (history import pages back through it).
 */
export async function fetchChannelPage(handle: string, before?: number): Promise<ChannelPage> {
  const html = await fetchPreviewHtml(handle, before);
  return {
    handle,
    title: meta(html, "og:title"),
    description: meta(html, "og:description"),
    subscribers: parseSubscribers(html),
    posts: parsePreviewPosts(html).reverse(),
  };
}
