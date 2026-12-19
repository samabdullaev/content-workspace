import "server-only";
import type { PreviewPost } from "@/lib/onboarding/telegram-html";
import { decodeEntities } from "@/lib/onboarding/telegram-html";
import type { YouTubeRef } from "./accounts";
import { HISTORY_MONTHS, MAX_POSTS } from "./telegram";

// YouTube history. Fixed hosts only: www.youtube.com (channel page for @handle → channel id, and the
// public RSS feed) and, when YOUTUBE_API_KEY is set, www.googleapis.com (YouTube Data API v3).
// Every URL is built from a validated channel id or handle; redirects are never followed.

const TIMEOUT_MS = 8_000;
const PAGE_CAP = 1_600_000;
const FEED_CAP = 600_000;
const API_CAP = 2_000_000;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const EMOJI = /\p{Extended_Pictographic}/gu;

export class YouTubeHistoryError extends Error {}

export type YouTubeVideo = PreviewPost & { videoId: string };
export type YouTubeHistory = {
  channelId: string;
  title: string;
  subscribers: number | null;
  posts: YouTubeVideo[];
  /** Where the numbers come from, shown next to them. */
  source: string;
  /** Plain-words note when the read is partial (the RSS feed only lists the latest 15 videos). */
  note: string | null;
};

/** GET with no redirects, a timeout and a byte cap. Stops early once `until` matches (saves reading 1.5 MB pages). */
async function capped(url: string, cap: number, until?: RegExp): Promise<string> {
  let res: Response;
  try {
    res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store", headers: { "accept-language": "en" } });
  } catch {
    throw new YouTubeHistoryError("YouTube didn't answer in time. Try again later.");
  }
  if (res.status >= 300 && res.status < 400) throw new YouTubeHistoryError("redirect");
  if (!res.ok || !res.body) throw new YouTubeHistoryError(`status ${res.status}`);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let tail = "";
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    chunks.push(value);
    if (size > cap) {
      await reader.cancel();
      break;
    }
    if (until) {
      tail = (tail + decoder.decode(value, { stream: true })).slice(-4000);
      if (until.test(tail)) {
        await reader.cancel();
        break;
      }
    }
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

function toPost(v: { videoId: string; title: string; description: string; publishedAt: string | null; views: number | null; likes: number | null }): YouTubeVideo {
  const text = [v.title.trim(), v.description.trim()].filter(Boolean).join("\n\n").slice(0, 10_000);
  return {
    videoId: v.videoId,
    id: null,
    url: `https://www.youtube.com/watch?v=${v.videoId}`,
    postedAt: v.publishedAt && !Number.isNaN(Date.parse(v.publishedAt)) ? new Date(v.publishedAt).toISOString() : null,
    views: v.views,
    reactions: v.likes,
    text,
    chars: [...text].length,
    media: ["video"],
    forwarded: false,
    boldOpening: false,
    emojiCount: text.match(EMOJI)?.length ?? 0,
    hashtags: text.match(/(^|\s)#\p{L}[\p{L}\p{N}_]*/gu)?.length ?? 0,
    links: text.match(/https?:\/\//g)?.length ?? 0,
  };
}

/** @handle → UC… id, read from the channel page's canonical link. */
async function resolveHandle(handle: string): Promise<string> {
  let html: string;
  try {
    html = await capped(`https://www.youtube.com/@${encodeURIComponent(handle)}`, PAGE_CAP, /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/UC/);
  } catch {
    throw new YouTubeHistoryError("Couldn't find that YouTube handle. Paste the channel link that looks like youtube.com/channel/UC… instead.");
  }
  const id = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})"/)?.[1];
  if (!id) throw new YouTubeHistoryError("Couldn't find that YouTube handle. Paste the channel link that looks like youtube.com/channel/UC… instead.");
  return id;
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "";

async function readFeed(channelId: string, cutoffMs: number): Promise<YouTubeHistory> {
  let xml: string;
  try {
    xml = await capped(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, FEED_CAP);
  } catch {
    throw new YouTubeHistoryError("Couldn't read this YouTube channel's public feed. Check the link and try again.");
  }
  const [head, ...entries] = xml.split("<entry>");
  const posts = entries
    .map((e) => {
      const views = e.match(/<media:statistics views="(\d+)"/)?.[1];
      const likes = e.match(/<media:starRating count="(\d+)"/)?.[1];
      return toPost({
        videoId: tag(e, "yt:videoId"),
        title: decodeEntities(tag(e, "title")),
        description: decodeEntities(tag(e, "media:description")),
        publishedAt: tag(e, "published") || null,
        views: views ? Number(views) : null,
        likes: likes ? Number(likes) : null,
      });
    })
    .filter((p) => /^[A-Za-z0-9_-]{11}$/.test(p.videoId) && (!p.postedAt || Date.parse(p.postedAt) >= cutoffMs));
  return {
    channelId,
    title: decodeEntities(tag(head, "title")),
    subscribers: null,
    posts,
    source: "YouTube public feed (latest 15 videos only)",
    note: "YouTube's public feed lists only the latest 15 videos, so older videos weren't read.",
  };
}

type ApiList<T> = { items?: T[]; nextPageToken?: string };

async function api<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY!;
  const qs = new URLSearchParams({ ...params, key });
  let body: string;
  try {
    body = await capped(`https://www.googleapis.com/youtube/v3/${path}?${qs.toString()}`, API_CAP);
  } catch {
    throw new YouTubeHistoryError("The YouTube API didn't answer. Try again later.");
  }
  return JSON.parse(body) as T;
}

/** YouTube Data API v3: uploads playlist (newest first) → videos.list statistics, for 12 months. */
async function readApi(ref: YouTubeRef, cutoffMs: number): Promise<YouTubeHistory> {
  type Channel = { id: string; snippet: { title: string }; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }; contentDetails: { relatedPlaylists: { uploads: string } } };
  const channels = await api<ApiList<Channel>>("channels", {
    part: "snippet,statistics,contentDetails",
    ...(ref.kind === "channel" ? { id: ref.id } : { forHandle: `@${ref.handle}` }),
  });
  const channel = channels.items?.[0];
  if (!channel || !CHANNEL_ID.test(channel.id)) throw new YouTubeHistoryError("YouTube couldn't find that channel. Check the link.");

  const ids: string[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 12 && ids.length < MAX_POSTS; page += 1) {
    type Item = { contentDetails: { videoId: string; videoPublishedAt?: string } };
    const list = await api<ApiList<Item>>("playlistItems", {
      part: "contentDetails",
      playlistId: channel.contentDetails.relatedPlaylists.uploads,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    const items = list.items ?? [];
    const recent = items.filter((i) => !i.contentDetails.videoPublishedAt || Date.parse(i.contentDetails.videoPublishedAt) >= cutoffMs);
    ids.push(...recent.map((i) => i.contentDetails.videoId).filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id)));
    if (recent.length < items.length || !list.nextPageToken) break;
    pageToken = list.nextPageToken;
  }

  const posts: YouTubeVideo[] = [];
  for (let i = 0; i < ids.length && i < MAX_POSTS; i += 50) {
    type Video = { id: string; snippet: { title: string; description: string; publishedAt: string }; statistics?: { viewCount?: string; likeCount?: string } };
    const videos = await api<ApiList<Video>>("videos", { part: "snippet,statistics", id: ids.slice(i, i + 50).join(",") });
    for (const v of videos.items ?? []) {
      posts.push(
        toPost({
          videoId: v.id,
          title: v.snippet.title,
          description: v.snippet.description,
          publishedAt: v.snippet.publishedAt,
          views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
          likes: v.statistics?.likeCount ? Number(v.statistics.likeCount) : null,
        }),
      );
    }
  }
  posts.sort((a, b) => Date.parse(b.postedAt ?? "0") - Date.parse(a.postedAt ?? "0"));
  const subs = channel.statistics?.hiddenSubscriberCount ? null : Number(channel.statistics?.subscriberCount ?? NaN);
  return {
    channelId: channel.id,
    title: channel.snippet.title,
    subscribers: Number.isFinite(subs) ? subs : null,
    posts,
    source: "YouTube Data API",
    note: null,
  };
}

export async function readYouTubeHistory(ref: YouTubeRef, now = Date.now()): Promise<YouTubeHistory> {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - HISTORY_MONTHS);
  if (process.env.YOUTUBE_API_KEY) return readApi(ref, cutoff.getTime());
  const channelId = ref.kind === "channel" ? ref.id : await resolveHandle(ref.handle);
  return readFeed(channelId, cutoff.getTime());
}
