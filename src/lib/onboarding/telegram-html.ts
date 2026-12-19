// Pure helpers for Telegram's public web preview (https://t.me/s/<handle>) HTML.
// No network and no server-only imports, so the parser is unit-tested exactly as the app ships it.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function htmlToText(html: string) {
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

/**
 * Telegram prints counters as "850", "1.2K" or "3.4M". The K/M forms are already rounded by Telegram,
 * so every count read from the preview is approximate. Anything else → null (never a guess).
 */
export function parseCount(raw: string): number | null {
  const match = raw.trim().match(/^(\d+(?:[.,]\d+)?)\s*([KkMm])?$/);
  if (!match) return null;
  const n = parseFloat(match[1].replace(",", "."));
  const unit = match[2]?.toUpperCase();
  const value = unit === "K" ? n * 1_000 : unit === "M" ? n * 1_000_000 : n;
  return Number.isFinite(value) ? Math.round(value) : null;
}

export type PreviewMedia = "photo" | "video" | "document" | "poll" | "voice" | "link_preview";

export type PreviewPost = {
  /** Message number in the channel, from data-post="handle/123". */
  id: number | null;
  url: string | null;
  /** ISO time from <time datetime>. */
  postedAt: string | null;
  /** Public preview view counter; approximate (Telegram rounds 1.2K etc.). Null when the preview shows none. */
  views: number | null;
  /** Sum of the reaction counters shown in the preview; null when the post shows no reactions. */
  reactions: number | null;
  text: string;
  /** Length of the full text in characters (before any truncation for prompts). */
  chars: number;
  media: PreviewMedia[];
  forwarded: boolean;
  /** The text opens with a bold line, the usual Telegram "header". */
  boldOpening: boolean;
  emojiCount: number;
  hashtags: number;
  links: number;
};

const EMOJI = /\p{Extended_Pictographic}/gu;

function mediaOf(block: string): PreviewMedia[] {
  const media: PreviewMedia[] = [];
  if (/tgme_widget_message_photo_wrap|tgme_widget_message_grouped/.test(block)) media.push("photo");
  if (/tgme_widget_message_video|tgme_widget_message_roundvideo/.test(block)) media.push("video");
  if (/tgme_widget_message_document/.test(block)) media.push("document");
  if (/tgme_widget_message_poll/.test(block)) media.push("poll");
  if (/tgme_widget_message_voice/.test(block)) media.push("voice");
  if (/tgme_widget_message_link_preview/.test(block)) media.push("link_preview");
  return media;
}

/** Every message on one preview page, oldest first (the order Telegram prints them). */
export function parsePreviewPosts(html: string): PreviewPost[] {
  const blocks = html.split(/<div class="tgme_widget_message_wrap[^"]*">/).slice(1);
  return blocks.map((block) => {
    const ref = block.match(/data-post="[^"/]+\/(\d+)"/);
    const date = block.match(/<a class="tgme_widget_message_date" href="(https:\/\/t\.me\/[^"]+)"><time datetime="([^"]+)"/);
    const views = block.match(/<span class="tgme_widget_message_views">([^<]*)<\/span>/);
    // Only the post's own text; quoted replies use js-message_reply_text and are skipped.
    const textHtml = block.match(/<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const text = htmlToText(textHtml);
    const reactionCounts = [...block.matchAll(/<span class="tgme_reaction[^"]*">([\s\S]*?)<\/span>/g)]
      .map((m) => parseCount(htmlToText(m[1]).replace(/^\D+/, "")))
      .filter((n): n is number => n !== null);
    return {
      id: ref ? Number(ref[1]) : null,
      url: date ? date[1] : null,
      postedAt: date && !Number.isNaN(Date.parse(date[2])) ? new Date(date[2]).toISOString() : null,
      views: views ? parseCount(views[1]) : null,
      reactions: reactionCounts.length > 0 ? reactionCounts.reduce((a, b) => a + b, 0) : null,
      text,
      chars: [...text].length,
      media: mediaOf(block),
      forwarded: /tgme_widget_message_forwarded_from/.test(block),
      boldOpening: /^\s*(<i class="emoji"[^>]*><b>[^<]*<\/b><\/i>\s*)*<b>/.test(textHtml),
      emojiCount: text.match(EMOJI)?.length ?? 0,
      // "#16" in "MeetUp #16" is a number, not a hashtag: a tag starts with a letter.
      hashtags: text.match(/(^|\s)#\p{L}[\p{L}\p{N}_]*/gu)?.length ?? 0,
      links: (textHtml.match(/<a\s/g) ?? []).length,
    };
  });
}

/** "823 subscribers" counter on the preview page, approximate; null when not shown. */
export function parseSubscribers(html: string): number | null {
  const match = html.match(/<span class="counter_value">([^<]+)<\/span>\s*<span class="counter_type">(?:subscribers?|members?)<\/span>/i);
  return match ? parseCount(match[1]) : null;
}
