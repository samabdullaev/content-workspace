import "server-only";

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

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\r/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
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

export async function fetchChannelPreview(handle: string): Promise<ChannelPreview> {
  if (!USERNAME.test(handle)) throw new TelegramPreviewError("That doesn't look like a Telegram channel username.");

  let res: Response;
  try {
    res = await fetch(`${PREVIEW_HOST}${handle}`, {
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

  const html = await readCapped(res);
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
