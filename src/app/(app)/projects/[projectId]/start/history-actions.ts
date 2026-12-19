"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { parseAccounts, parseYouTube, PASTE_PLATFORMS, type AccountsInput } from "@/lib/history/accounts";
import { loadHistoryRun } from "@/lib/history/data";
import { getT } from "@/lib/i18n/server";
import type { HistoryRunView } from "@/lib/history/insights";
import { createHistoryRun, executeHistoryRun, runInProgress, type PastedAccount, type PlannedImport } from "@/lib/history/run";
import { TelegramPreviewError, fetchChannelPage, parseChannelHandle } from "@/lib/onboarding/telegram-preview";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { addChannel } from "../channels/actions";

// "Your accounts" (guided setup) and "Import history" (Channels). Each starts a history run that
// reads the accounts and learns in the background (after the response is sent); the page polls
// getHistoryRun for progress. Owners and editors only.

type Platform = Database["public"]["Enums"]["platform"];
type Result = { error?: string };

const uuid = z.uuid();

async function requireEditor(projectId: string) {
  if (!uuid.safeParse(projectId).success) return { error: "Brand not found." } as const;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Your session expired. Sign in again." } as const;
  const { data: membership } = await supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
  if (!membership || membership.role === "reviewer") return { error: "Only owners and editors can import account history." } as const;
  return { supabase, userId } as const;
}

type Supabase = Awaited<ReturnType<typeof createClient>>;
type ChannelRow = { id: string; platform: Platform; handle: string | null };

/** Same account written differently ("@UzTechUK", "t.me/uztechuk", "https://x.com/name/") compares equal. */
function accountKey(platform: Platform, handle: string): string {
  if (platform === "telegram") return (parseChannelHandle(handle) ?? handle).toLowerCase();
  if (platform === "youtube") {
    const ref = parseYouTube(handle);
    if (ref) return ref.kind === "channel" ? ref.id : `@${ref.handle.toLowerCase()}`;
  }
  return handle
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

/** The brand's channel for this account: an existing one with the same handle, else a new one (via the Channels action). */
async function ensureChannel(projectId: string, existing: ChannelRow[], platform: Platform, handle: string, name: string, language: string): Promise<{ id?: string; error?: string }> {
  const key = accountKey(platform, handle);
  const match = existing.find((c) => c.platform === platform && c.handle && accountKey(platform, c.handle) === key);
  if (match) return { id: match.id };
  const fd = new FormData();
  fd.set("platform", platform);
  fd.set("name", name.slice(0, 80));
  fd.set("handle", handle.slice(0, 120));
  fd.set("language", language);
  fd.set("role", "");
  const added = await addChannel(projectId, {}, fd);
  if (added.error || !added.id) return { error: added.error ?? "Couldn't add the channel." };
  existing.push({ id: added.id, platform, handle });
  return { id: added.id };
}

async function brandBasics(supabase: Supabase, projectId: string) {
  const [channels, profile] = await Promise.all([
    supabase.from("channels").select("id, platform, handle").eq("project_id", projectId),
    supabase.from("brand_profiles").select("languages").eq("project_id", projectId).single(),
  ]);
  if (channels.error) throw new Error(channels.error.message);
  return { channels: channels.data as ChannelRow[], language: profile.data?.languages[0] ?? "en" };
}

function startInBackground(runId: string) {
  // after() keeps the work going once the response is sent, up to the page's maxDuration (300 s).
  // The page polls getHistoryRun and refreshes itself when the run ends.
  after(() => executeHistoryRun(runId));
}

/** "Your accounts": adds the brand's channels, stores pasted posts, and starts reading the rest. */
export async function startHistoryImport(projectId: string, input: AccountsInput): Promise<Result & { run?: HistoryRunView }> {
  const t = await getT();
  const parsed = parseAccounts(input);
  if ("error" in parsed) return { error: t(parsed.error) };
  const a = parsed.accounts;
  const hasPaste = Object.values(a.pasted).some((p) => p && p.length > 0);
  if (!a.telegram && !a.youtube && !a.website && !hasPaste && Object.keys(a.profiles).length === 0) {
    return { error: t("Add at least one account, or skip this step.") };
  }

  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error && t(auth.error) };
  if (await runInProgress(projectId)) return { error: t("An import is already running for this brand. Wait for it to finish.") };

  const { channels, language } = await brandBasics(auth.supabase, projectId);
  const planned: PlannedImport[] = [];
  const pasted: PastedAccount[] = [];

  if (a.telegram) {
    // One quick read first: checks the channel is public before adding it, and gives it its real name.
    let title = `@${a.telegram}`;
    try {
      const page = await fetchChannelPage(a.telegram);
      if (page.posts.length === 0) return { error: t("@{handle} has no public posts to read. Check it's a public channel.", { handle: a.telegram }) };
      title = page.title || title;
    } catch (error) {
      if (error instanceof TelegramPreviewError) return { error: t(error.message) };
      throw error;
    }
    const ch = await ensureChannel(projectId, channels, "telegram", `@${a.telegram}`, title, language);
    if (ch.error) return { error: t(ch.error) };
    planned.push({ platform: "telegram", account: `@${a.telegram}`, channelId: ch.id! });
  }
  if (a.youtube) {
    const account = a.youtube.kind === "channel" ? a.youtube.id : `@${a.youtube.handle}`;
    const link = a.youtube.kind === "channel" ? `https://www.youtube.com/channel/${a.youtube.id}` : `https://www.youtube.com/@${a.youtube.handle}`;
    const ch = await ensureChannel(projectId, channels, "youtube", link, a.youtube.kind === "handle" ? `@${a.youtube.handle}` : "YouTube", language);
    if (ch.error) return { error: t(ch.error) };
    planned.push({ platform: "youtube", account, channelId: ch.id! });
  }
  if (a.website) planned.push({ platform: "website", account: a.website.toString(), channelId: null });

  for (const p of PASTE_PLATFORMS) {
    const handle = a.profiles[p] ?? null;
    let channelId: string | null = null;
    if (handle) {
      const ch = await ensureChannel(projectId, channels, p, handle, handle, language);
      if (ch.error) return { error: t(ch.error) };
      channelId = ch.id!;
    }
    const posts = a.pasted[p] ?? [];
    if (posts.length > 0) pasted.push({ platform: p, account: handle, channelId, posts });
  }

  if (planned.length === 0 && pasted.length === 0) {
    // Only Instagram/LinkedIn/X handles without posts: channels are added, nothing to read.
    revalidatePath(`/projects/${projectId}/start`);
    return {};
  }

  const runId = await createHistoryRun(projectId, auth.userId, planned, pasted);
  startInBackground(runId);
  return { run: (await loadHistoryRun(projectId, runId)) ?? undefined };
}

/** Channels → "Import history" / "Re-import" for one Telegram or YouTube channel. */
export async function importChannelHistory(projectId: string, channelId: string): Promise<Result & { run?: HistoryRunView }> {
  const t = await getT();
  if (!uuid.safeParse(channelId).success) return { error: t("Channel not found.") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error && t(auth.error) };
  const { data: channel } = await auth.supabase.from("channels").select("id, platform, handle").eq("id", channelId).eq("project_id", projectId).maybeSingle();
  if (!channel) return { error: t("Channel not found.") };

  let plan: PlannedImport;
  if (channel.platform === "telegram") {
    const handle = channel.handle ? parseChannelHandle(channel.handle) : null;
    if (!handle) return { error: t("Add the channel's public @username first (Edit).") };
    plan = { platform: "telegram", account: `@${handle}`, channelId };
  } else if (channel.platform === "youtube") {
    const ref = channel.handle ? parseYouTube(channel.handle) : null;
    if (!ref) return { error: t("Set the handle to the channel link (youtube.com/@name or youtube.com/channel/UC…) first.") };
    plan = { platform: "youtube", account: ref.kind === "channel" ? ref.id : `@${ref.handle}`, channelId };
  } else {
    return { error: t("This platform doesn't allow reading posts without its approval. Paste a few posts in setup instead.") };
  }

  if (await runInProgress(projectId)) return { error: t("An import is already running for this brand. Wait for it to finish.") };
  const runId = await createHistoryRun(projectId, auth.userId, [plan], []);
  startInBackground(runId);
  return { run: (await loadHistoryRun(projectId, runId)) ?? undefined };
}

/** Progress for the polling UI. */
export async function getHistoryRun(projectId: string, runId: string): Promise<Result & { run?: HistoryRunView }> {
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(runId).success) return { error: "Import not found." };
  const run = await loadHistoryRun(projectId, runId);
  if (!run) return { error: "Import not found." };
  return { run };
}
