import "server-only";
import { z } from "zod";
import { parseChannelHandle } from "@/lib/onboarding/telegram-preview";

// Validates what the user typed for each account. Nothing here touches the network: the readers in
// this folder only ever fetch fixed hosts (t.me, youtube.com), built from these validated values.

export const HISTORY_PLATFORMS = ["telegram", "youtube", "website", "instagram", "linkedin", "x"] as const;
export type HistoryPlatform = (typeof HISTORY_PLATFORMS)[number];

/** Platforms we can't read without the platform's API approval: the user pastes posts instead. */
export const PASTE_PLATFORMS = ["instagram", "linkedin", "x"] as const;
export type PastePlatform = (typeof PASTE_PLATFORMS)[number];

export type YouTubeRef = { kind: "channel"; id: string } | { kind: "handle"; handle: string };

const YT_CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const YT_HANDLE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,29}$/;

/** "youtube.com/channel/UC…", "UC…", "youtube.com/@name", "@name" → a reference; anything else → null. */
export function parseYouTube(input: string): YouTubeRef | null {
  const raw = input.trim();
  if (YT_CHANNEL_ID.test(raw)) return { kind: "channel", id: raw };
  const path = raw
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.|m\.)?youtube\.com\/?/i, "")
    .split(/[?#]/)[0]
    .replace(/\/+$/, "");
  const channel = path.match(/^channel\/(UC[A-Za-z0-9_-]{22})(\/.*)?$/);
  if (channel) return { kind: "channel", id: channel[1] };
  const handle = path.match(/^@([^/]+)(\/.*)?$/);
  if (handle && YT_HANDLE.test(handle[1])) return { kind: "handle", handle: handle[1] };
  return null;
}

/**
 * A public website address. Our server never fetches it (Claude's web fetch tool does), but we still
 * refuse anything that isn't a plain public https/http hostname.
 */
export function parseWebsite(input: string): URL | null {
  const raw = input.trim();
  if (!raw || raw.length > 300 || /\s/.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") {
    return null;
  }
  url.hash = "";
  return url;
}

/** Instagram / X handle or LinkedIn page link, kept as typed (it's only a label for the channel). */
export function parseProfile(input: string): string | null {
  const raw = input.trim();
  if (!raw || raw.length > 200 || /\s/.test(raw)) return null;
  return raw;
}

const optional = z.string().trim().max(300).optional().default("");

export const pastedPostsSchema = z
  .array(z.string().trim().max(4000, "Keep each pasted post under 4,000 characters."))
  .max(5, "Paste up to 5 posts per account.")
  .transform((posts) => posts.filter((p) => p.length >= 20));

export const accountsInputSchema = z.object({
  telegram: optional,
  youtube: optional,
  website: optional,
  instagram: optional,
  linkedin: optional,
  x: optional,
  pasted: z
    .object({ instagram: pastedPostsSchema.optional(), linkedin: pastedPostsSchema.optional(), x: pastedPostsSchema.optional() })
    .optional()
    .default({}),
});
export type AccountsInput = z.input<typeof accountsInputSchema>;

export type ParsedAccounts = {
  telegram: string | null;
  youtube: YouTubeRef | null;
  website: URL | null;
  profiles: Partial<Record<PastePlatform, string>>;
  pasted: Partial<Record<PastePlatform, string[]>>;
};

/** Validates every field; returns the first problem in plain words. */
export function parseAccounts(input: AccountsInput): { error: string } | { accounts: ParsedAccounts } {
  const parsed = accountsInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the accounts and try again." };
  const v = parsed.data;

  const telegram = v.telegram ? parseChannelHandle(v.telegram) : null;
  if (v.telegram && !telegram) return { error: "Use a public Telegram channel's @username or t.me link, for example @kodchilarhub." };
  const youtube = v.youtube ? parseYouTube(v.youtube) : null;
  if (v.youtube && !youtube) return { error: "Use your YouTube channel link (youtube.com/@name or youtube.com/channel/UC…)." };
  const website = v.website ? parseWebsite(v.website) : null;
  if (v.website && !website) return { error: "Use your public website address, for example example.uz." };

  const profiles: ParsedAccounts["profiles"] = {};
  for (const p of PASTE_PLATFORMS) {
    if (!v[p]) continue;
    const handle = parseProfile(v[p]);
    if (!handle) return { error: `Check the ${p === "x" ? "X" : p === "linkedin" ? "LinkedIn" : "Instagram"} handle or link.` };
    profiles[p] = handle;
  }
  const pasted: ParsedAccounts["pasted"] = {};
  for (const p of PASTE_PLATFORMS) if (v.pasted[p]?.length) pasted[p] = v.pasted[p];

  return { accounts: { telegram, youtube, website, profiles, pasted } };
}
