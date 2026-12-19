import { z } from "zod";
import { PLATFORMS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { formatIssues, toPlain } from "@/lib/telegram-format";

export type Platform = Database["public"]["Enums"]["platform"];

// Per-platform rules beyond the main text limit. The main text limit itself is PLATFORMS[p].maxChars
// (src/lib/constants.ts), so it lives in one place. Sources: docs/research/product/marketing-loop.md §3.
// - Telegram Bot API: 4096 per message, 1024 for a photo/video caption.
// - LinkedIn: 3000; roughly the first 210 characters (about two lines) show before "…see more".
// - YouTube Data API: title 100, description 5000 (= the post body), tags 500 in total,
//   no "<" or ">" in title or description. Chapters need 0:00 first, 3+ entries, 10s+ each.
// - X: 280. Instagram: caption 2200, at most 30 hashtags.
export const TELEGRAM_CAPTION_MAX = 1024;
export const LINKEDIN_HOOK_MAX = 210;
export const YOUTUBE_TITLE_MAX = 100;
export const YOUTUBE_TAGS_TOTAL_MAX = 500;
export const YOUTUBE_THUMBNAIL_WORDS_MAX = 4;
export const YOUTUBE_CHAPTERS_MIN = 3;
export const YOUTUBE_CHAPTER_MIN_SECONDS = 10;
export const INSTAGRAM_HASHTAGS_MAX = 30;

/** What the AI and the editor need to know about writing for a platform, in one line each. */
export const PLATFORM_WRITING_SPECS: Record<Platform, string[]> = {
  telegram: [
    `Up to ${PLATFORMS.telegram.maxChars} characters; keep it under ${TELEGRAM_CAPTION_MAX} if it may go out as a photo caption.`,
    "Short paragraphs, no markdown headings, emoji only if the brand uses them.",
    "Formatting allowed and nothing else: **bold** for the hook line, [label](https://link) instead of a raw URL, a line starting with \"> \" for a quote. Use it sparingly.",
  ],
  linkedin: [
    `Up to ${PLATFORMS.linkedin.maxChars} characters. The first two lines (about ${LINKEDIN_HOOK_MAX} characters) show before "…see more", so they must carry the hook.`,
    "One idea per short paragraph, white space between them, a clear takeaway or question at the end. Three hashtags at most.",
  ],
  youtube: [
    `The post body is the video description, up to ${PLATFORMS.youtube.maxChars} characters; the first two lines show above "…more".`,
    `Title up to ${YOUTUBE_TITLE_MAX} characters, front-loaded with the main keyword. Tags: ${YOUTUBE_TAGS_TOTAL_MAX} characters in total.`,
    `Thumbnail brief: one subject, text of at most ${YOUTUBE_THUMBNAIL_WORDS_MAX} words, one emotion. No "<" or ">" anywhere.`,
  ],
  x: [`Up to ${PLATFORMS.x.maxChars} characters. One sharp point, no thread.`],
  instagram: [
    `Caption up to ${PLATFORMS.instagram.maxChars} characters; the first line shows before "more". At most ${INSTAGRAM_HASHTAGS_MAX} hashtags.`,
  ],
};

// ---------- platform_fields (content_items.platform_fields, jsonb) ----------

const noAngleBrackets = (s: string) => !/[<>]/.test(s);
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** YouTube counts commas between tags and two quote marks around a tag with a space. */
export function youtubeTagsLength(tags: string[]) {
  if (tags.length === 0) return 0;
  return tags.reduce((sum, t) => sum + t.length + (/\s/.test(t) ? 2 : 0), 0) + (tags.length - 1);
}

const CHAPTER_TIME = /^(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)$/;
export function chapterSeconds(time: string): number | null {
  const m = CHAPTER_TIME.exec(time.trim());
  if (!m) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export const thumbnailBriefSchema = z.object({
  subject: z.string().trim().max(200, "Thumbnail subject: 200 characters at most."),
  text: z
    .string()
    .trim()
    .max(60)
    .refine((s) => wordCount(s) <= YOUTUBE_THUMBNAIL_WORDS_MAX, `Thumbnail text: ${YOUTUBE_THUMBNAIL_WORDS_MAX} words at most.`),
  emotion: z.string().trim().max(60, "Thumbnail emotion: 60 characters at most."),
});

export const chapterSchema = z.object({
  time: z.string().trim().refine((t) => chapterSeconds(t) !== null, "Chapter times look like 0:00 or 1:02:30."),
  title: z.string().trim().min(1, "Every chapter needs a title.").max(100),
});

export const youtubeFieldsSchema = z.object({
  title: z
    .string()
    .trim()
    .max(YOUTUBE_TITLE_MAX, `Video title: ${YOUTUBE_TITLE_MAX} characters at most.`)
    .refine(noAngleBrackets, 'YouTube doesn\'t allow "<" or ">" in the title.'),
  tags: z
    .array(z.string().trim().min(1).max(100))
    .max(100)
    .refine((tags) => youtubeTagsLength(tags) <= YOUTUBE_TAGS_TOTAL_MAX, `Tags: ${YOUTUBE_TAGS_TOTAL_MAX} characters in total at most.`),
  thumbnail_brief: thumbnailBriefSchema,
  chapters: z.array(chapterSchema).max(100).optional(),
});
export type YoutubeFields = z.infer<typeof youtubeFieldsSchema>;

// Telegram post options (features-scheduling.md #4, features-telegram.md #2–#3).
// Up to 2 URL buttons is a product limit (a CTA or two), not an API limit. Buttons take https only.
export const TELEGRAM_BUTTONS_MAX = 2;
export const TELEGRAM_BUTTON_TEXT_MAX = 64;

export const isHttpsUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
};

export const telegramButtonSchema = z.object({
  text: z.string().trim().min(1, "Every button needs a label.").max(TELEGRAM_BUTTON_TEXT_MAX, `Button labels: ${TELEGRAM_BUTTON_TEXT_MAX} characters at most.`),
  url: z.string().trim().max(2000).refine(isHttpsUrl, "Button links must start with https://."),
});

export const telegramFieldsSchema = z
  .object({
    buttons: z.array(telegramButtonSchema).max(TELEGRAM_BUTTONS_MAX, `${TELEGRAM_BUTTONS_MAX} buttons at most.`).default([]),
    /** disable_notification: subscribers get the post without a sound. */
    silent: z.boolean().default(false),
    /** link_preview_options.is_disabled = !link_preview */
    link_preview: z.boolean().default(true),
    /** pinChatMessage after the send. A failed pin never undoes the send. */
    pin: z.boolean().default(false),
  })
  .strict();
export type TelegramFields = z.output<typeof telegramFieldsSchema>;
export type TelegramButton = z.output<typeof telegramButtonSchema>;
export const EMPTY_TELEGRAM_FIELDS: TelegramFields = { buttons: [], silent: false, link_preview: true, pin: false };

/** Reads stored Telegram options; anything malformed falls back to the defaults so the editor still opens. */
export function readTelegramFields(value: unknown): TelegramFields {
  const loose = z
    .object({
      buttons: z.array(z.object({ text: z.string().catch(""), url: z.string().catch("") })).catch([]),
      silent: z.boolean().catch(false),
      link_preview: z.boolean().catch(true),
      pin: z.boolean().catch(false),
    })
    .partial()
    .catch({});
  return { ...EMPTY_TELEGRAM_FIELDS, ...loose.parse(value ?? {}) };
}

/**
 * Everything that would make Telegram reject the post or send something other than the preview:
 * bad or unclosed markup, the 4096 limit counted after markup, and invalid buttons.
 * Runs at approve, schedule and send (src/lib/publish.ts), and in the editor's Checks.
 */
export function telegramPostProblems(body: string, platformFields: unknown): string[] {
  const problems = formatIssues(body);
  const length = toPlain(body).length;
  if (length > PLATFORMS.telegram.maxChars) problems.push(`The post is ${length} characters; Telegram allows ${PLATFORMS.telegram.maxChars}.`);
  const fields = telegramFieldsSchema.safeParse(platformFields ?? {});
  if (!fields.success) problems.push(fields.error.issues[0]?.message ?? "Check the post options.");
  return problems;
}

/**
 * What a published Telegram post differs in from what was last sent (published_body / published_buttons,
 * written by the publisher). `baseline` stands in for posts published before that snapshot existed.
 */
export function publishedChanges(
  item: { body: string | null; platform_fields: unknown; published_body: string | null; published_buttons: unknown },
  baseline?: { body: string; platform_fields: unknown },
) {
  const buttons = readTelegramFields(item.platform_fields).buttons;
  const sentBody = item.published_body ?? baseline?.body ?? null;
  const sentButtons = item.published_buttons ?? (baseline ? readTelegramFields(baseline.platform_fields).buttons : null);
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  return {
    // Unknown (no snapshot, no baseline) counts as changed: the server then simply sends the current text.
    text: sentBody === null || (item.body ?? "") !== sentBody,
    buttons: sentButtons === null || !same(buttons.map((b) => ({ text: b.text, url: b.url })), sentButtons),
  };
}

// "Mark as posted" for platforms we can't post to (features-scheduling.md #3): open the composer,
// paste, then paste the live post's link back. The link must be on the platform's own site.
export const PLATFORM_COMPOSE_URLS: Partial<Record<Platform, string>> = {
  linkedin: "https://www.linkedin.com/feed/?shareActive=true",
  youtube: "https://studio.youtube.com/",
  instagram: "https://www.instagram.com/",
  x: "https://x.com/compose/post",
};
const POST_URL_HOSTS: Partial<Record<Platform, string[]>> = {
  linkedin: ["linkedin.com", "lnkd.in"],
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  x: ["x.com", "twitter.com"],
};

/** Why a pasted live-post link can't be used, or null when it can. */
export function publishedUrlProblem(platform: Platform, value: string): string | null {
  if (!isHttpsUrl(value) || value.length > 2000) return "Paste the post's full link, starting with https://.";
  const host = new URL(value).hostname.toLowerCase();
  const allowed = POST_URL_HOSTS[platform] ?? [];
  if (!allowed.some((h) => host === h || host.endsWith(`.${h}`))) {
    return `That isn't a ${PLATFORMS[platform].label} link. Paste the address of the live post.`;
  }
  return null;
}

const emptyFields = z.object({}).strict();

/** One zod schema per platform for content_items.platform_fields. */
export const PLATFORM_FIELDS_SCHEMAS = {
  telegram: telegramFieldsSchema,
  linkedin: emptyFields,
  instagram: emptyFields,
  x: emptyFields,
  youtube: youtubeFieldsSchema,
} satisfies Record<Platform, z.ZodType>;

export const EMPTY_YOUTUBE_FIELDS: YoutubeFields = { title: "", tags: [], thumbnail_brief: { subject: "", text: "", emotion: "" } };

/** Reads stored YouTube fields; anything malformed falls back to empty so the editor can still open. */
export function readYoutubeFields(value: unknown): YoutubeFields {
  const loose = z
    .object({
      title: z.string().catch(""),
      tags: z.array(z.string()).catch([]),
      thumbnail_brief: z
        .object({ subject: z.string().catch(""), text: z.string().catch(""), emotion: z.string().catch("") })
        .catch(EMPTY_YOUTUBE_FIELDS.thumbnail_brief),
      chapters: z.array(z.object({ time: z.string(), title: z.string() })).optional().catch(undefined),
    })
    .catch(EMPTY_YOUTUBE_FIELDS);
  return loose.parse(value ?? {});
}

/** Chapter lines as YouTube reads them in a description: "0:00 Intro". */
export function formatChapters(chapters: YoutubeFields["chapters"]) {
  return (chapters ?? []).map((c) => `${c.time} ${c.title}`).join("\n");
}

export function parseChapters(text: string): { time: string; title: string }[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [time = "", ...rest] = line.split(/\s+/);
      return { time, title: rest.join(" ") };
    });
}

// ---------- deterministic checks (editor Checks panel) ----------

export type CheckRow = { id: string; label: string; value: string; status: "ok" | "warn" | "info"; hint?: string };

function lengthRow(id: string, label: string, used: number, max: number): CheckRow {
  return { id, label, value: `${used} / ${max}`, status: used <= max ? "ok" : "warn" };
}

function youtubeChecks(fields: YoutubeFields): CheckRow[] {
  const rows: CheckRow[] = [];
  const title = fields.title.trim();
  rows.push(
    title
      ? { ...lengthRow("yt-title", "Video title", title.length, YOUTUBE_TITLE_MAX), ...(noAngleBrackets(title) ? {} : { status: "warn", hint: 'Remove "<" and ">".' }) }
      : { id: "yt-title", label: "Video title", value: "Empty", status: "warn" },
  );
  rows.push(lengthRow("yt-tags", "Tags (total)", youtubeTagsLength(fields.tags), YOUTUBE_TAGS_TOTAL_MAX));
  const brief = fields.thumbnail_brief;
  if (!brief.subject.trim() && !brief.text.trim()) {
    rows.push({ id: "yt-thumb", label: "Thumbnail brief", value: "Empty", status: "warn" });
  } else {
    const words = wordCount(brief.text);
    rows.push({
      id: "yt-thumb",
      label: "Thumbnail text",
      value: `${words} / ${YOUTUBE_THUMBNAIL_WORDS_MAX} words`,
      status: words <= YOUTUBE_THUMBNAIL_WORDS_MAX ? "ok" : "warn",
    });
  }
  const chapters = fields.chapters ?? [];
  if (chapters.length > 0) {
    const seconds = chapters.map((c) => chapterSeconds(c.time));
    let problem: string | undefined;
    if (seconds.some((s) => s === null)) problem = "Use times like 0:00 or 1:02:30.";
    else if (seconds[0] !== 0) problem = "The first chapter must start at 0:00.";
    else if (chapters.length < YOUTUBE_CHAPTERS_MIN) problem = `YouTube needs at least ${YOUTUBE_CHAPTERS_MIN} chapters.`;
    else if (seconds.some((s, i) => i > 0 && s! - seconds[i - 1]! < YOUTUBE_CHAPTER_MIN_SECONDS)) {
      problem = `Each chapter must be at least ${YOUTUBE_CHAPTER_MIN_SECONDS} seconds and in order.`;
    }
    rows.push({ id: "yt-chapters", label: "Chapters", value: String(chapters.length), status: problem ? "warn" : "ok", hint: problem });
  }
  return rows;
}

/**
 * Platform checks for the editor. The body length row uses PLATFORMS[p].maxChars; the rest come from
 * the spec above. "warn" means the platform will reject or cut it; "info" is advice only.
 */
export function checkPlatform(platform: Platform, body: string, platformFields?: unknown): CheckRow[] {
  const max = PLATFORMS[platform].maxChars;
  // Telegram counts the limit after markup is removed; other platforms get the plain text when copied.
  const used = platform === "telegram" ? toPlain(body).length : body.length;
  const rows: CheckRow[] = [lengthRow("length", platform === "youtube" ? "Description" : "Length", used, max)];

  if (platform === "telegram" && body.trim()) {
    const issues = formatIssues(body);
    rows.push({
      id: "tg-format",
      label: "Formatting",
      value: issues.length ? String(issues.length) : "OK",
      status: issues.length ? "warn" : "ok",
      hint: issues.length ? issues.join(" ") : undefined,
    });
    const fields = telegramFieldsSchema.safeParse(platformFields ?? {});
    if (!fields.success) rows.push({ id: "tg-buttons", label: "Buttons", value: "Fix", status: "warn", hint: fields.error.issues[0]?.message });
  }
  if (platform === "telegram" && used > 0) {
    const fits = used <= TELEGRAM_CAPTION_MAX;
    rows.push({
      id: "tg-caption",
      label: "Fits a photo caption",
      value: fits ? `${used} / ${TELEGRAM_CAPTION_MAX}` : "No",
      status: fits ? "ok" : "info",
      hint: fits ? undefined : `Over ${TELEGRAM_CAPTION_MAX}: send the photo as its own message, or shorten.`,
    });
  }
  if (platform === "linkedin" && used > 0) {
    const hook = body.trim().split("\n").filter((l) => l.trim()).slice(0, 2).join("\n");
    rows.push({
      id: "li-hook",
      label: "Hook before “see more”",
      value: `${hook.length} / ${LINKEDIN_HOOK_MAX}`,
      status: hook.length <= LINKEDIN_HOOK_MAX ? "ok" : "info",
      hint: hook.length <= LINKEDIN_HOOK_MAX ? undefined : "The first two lines get cut. Put the hook first.",
    });
  }
  if (platform === "instagram") {
    const tags = body.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
    rows.push({ id: "ig-hashtags", label: "Hashtags", value: `${tags} / ${INSTAGRAM_HASHTAGS_MAX}`, status: tags <= INSTAGRAM_HASHTAGS_MAX ? "ok" : "warn" });
  }
  if (platform === "youtube") {
    if (/[<>]/.test(body)) rows[0] = { ...rows[0], status: "warn", hint: 'YouTube doesn\'t allow "<" or ">" in the description.' };
    rows.push(...youtubeChecks(readYoutubeFields(platformFields)));
  }
  return rows;
}
