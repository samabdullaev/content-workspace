"use server";

// Posting times + queue (docs/research/product/features-scheduling.md #1, #2, #5).
// The one place that decides which slot is free, so the editor, Plan and Channels never disagree.
// Times are brand time (src/lib/dates.ts). Scheduling itself goes through the editor's schedulePost.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { findSlots } from "@/lib/ai/style";
import { BRAND_UTC_OFFSET_HOURS, brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { schedulePost } from "./items/[itemId]/actions";
import type { T } from "@/lib/i18n/translate";
import { getT } from "@/lib/i18n/server";

type Result = { error?: string };
type Client = Awaited<ReturnType<typeof createClient>>;

export type QueueSlot = { at: string; day: string; time: string; label: string };
export type WeekPlanRow = { itemId: string; title: string; channelName: string; mode: "schedule" | "plan"; slot: QueueSlot };
export type WeekSkipRow = { itemId: string; title: string; reason: string };

const HOUR = 3_600_000;
const OFFSET_MS = BRAND_UTC_OFFSET_HOURS * HOUR;
/** A scheduled post within this distance of a slot holds it (Buffer-style ±15 min). */
const NEAR_MS = 15 * 60_000;
/** schedulePost needs a time at least a minute ahead; leave room for the round trip. */
const LEAD_MS = 3 * 60_000;
const QUEUE_HORIZON_DAYS = 28;
const WEEK_DAYS = 7;
/** Statuses of posts that sit on a day without a time yet: each holds one slot of its day. */
const WORKING = ["idea", "drafting", "in_review", "approved"] as const;

const uuid = z.string().uuid();
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------- pure helpers ----------

function addDays(day: string, n: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 24 * HOUR).toISOString().slice(0, 10);
}
function weekdayOf(day: string) {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}
function instantOf(day: string, time: string) {
  return Date.parse(`${day}T${time}:00Z`) - OFFSET_MS;
}
function brandDayOfMs(ms: number) {
  return new Date(ms + OFFSET_MS).toISOString().slice(0, 10);
}
function slotOf(ms: number): QueueSlot {
  const local = new Date(ms + OFFSET_MS);
  const day = local.toISOString().slice(0, 10);
  const time = local.toISOString().slice(11, 16);
  const date = local.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return { at: new Date(ms).toISOString(), day, time, label: `${date}, ${time}` };
}

type Slot = { weekday: number; time: string };
type Busy = { times: number[]; plannedByDay: Map<string, number> };

/** Free slot instants between from and until (ms), earliest first, at most `take`. */
function freeSlots(slots: Slot[], busy: Busy, from: number, until: number, take: number) {
  const out: number[] = [];
  for (let day = brandDayOfMs(from); day <= brandDayOfMs(until) && out.length < take; day = addDays(day, 1)) {
    const dow = weekdayOf(day);
    const candidates = slots
      .filter((s) => s.weekday === dow)
      .map((s) => instantOf(day, s.time))
      .filter((ms) => ms >= from && ms <= until && !busy.times.some((t) => Math.abs(t - ms) < NEAR_MS))
      .sort((a, b) => a - b);
    // Posts planned for this day without a time hold the day's earliest open slots.
    const free = candidates.slice(busy.plannedByDay.get(day) ?? 0);
    for (const ms of free) {
      if (out.length >= take) break;
      out.push(ms);
    }
  }
  return out;
}

// ---------- data ----------

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return { error: (await getT())("Your session expired. Sign in again.") } as const;
  return { supabase, userId } as const;
}

async function requireEditor(projectId: string) {
  const s = await session();
  if ("error" in s) return s;
  const { data } = await s.supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", s.userId).maybeSingle();
  if (!data || data.role === "reviewer") return { error: (await getT())("Only owners and editors can do this.") } as const;
  return s;
}

async function loadSlots(supabase: Client, projectId: string, channelIds: string[]) {
  const { data, error } = await supabase.from("channel_slots").select("channel_id, weekday, at").eq("project_id", projectId).in("channel_id", channelIds);
  if (error) throw new Error(error.message);
  const byChannel = new Map<string, Slot[]>();
  for (const row of data) {
    const list = byChannel.get(row.channel_id) ?? [];
    list.push({ weekday: row.weekday, time: row.at.slice(0, 5) });
    byChannel.set(row.channel_id, list);
  }
  return byChannel;
}

/** What already holds slots on a channel in [from, until]: scheduled/published times and day-planned posts. */
async function loadBusy(supabase: Client, projectId: string, channelId: string, from: number, until: number, exclude: Set<string>): Promise<Busy> {
  const lo = new Date(from - NEAR_MS).toISOString();
  const hi = new Date(until + NEAR_MS).toISOString();
  const fromDay = brandDayOfMs(from);
  const untilDay = brandDayOfMs(until);
  const { data, error } = await supabase
    .from("content_items")
    .select("id, status, planned_for, scheduled_at, published_at")
    .eq("project_id", projectId)
    .eq("channel_id", channelId)
    .eq("is_suggestion", false)
    .neq("status", "archived")
    .or(
      `and(planned_for.gte.${fromDay},planned_for.lte.${untilDay}),and(scheduled_at.gte."${lo}",scheduled_at.lte."${hi}"),and(published_at.gte."${lo}",published_at.lte."${hi}")`,
    );
  if (error) throw new Error(error.message);
  const busy: Busy = { times: [], plannedByDay: new Map() };
  for (const item of data) {
    if (exclude.has(item.id)) continue;
    if (item.status === "scheduled" && item.scheduled_at) busy.times.push(Date.parse(item.scheduled_at));
    else if (item.status === "published" && item.published_at) busy.times.push(Date.parse(item.published_at));
    else if ((WORKING as readonly string[]).includes(item.status) && item.planned_for) {
      busy.plannedByDay.set(item.planned_for, (busy.plannedByDay.get(item.planned_for) ?? 0) + 1);
    }
  }
  return busy;
}

function refresh(projectId: string, itemId?: string) {
  revalidatePath(`/projects/${projectId}/plan`);
  if (itemId) revalidatePath(`/projects/${projectId}/items/${itemId}`);
}

const NO_TIMES = "Set posting times for this channel first (Channels page).";

// ---------- posting times ----------

const slotsSchema = z
  .array(z.object({ weekday: z.number().int().min(0).max(6), at: z.string().regex(TIME, "Times look like 09:00.") }))
  .max(70, "That's more than 10 posts a day. Keep it under 70 times a week.");

export async function setChannelSlots(projectId: string, channelId: string, slots: z.input<typeof slotsSchema>): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(channelId).success) return { error: t("Unknown channel.") };
  const parsed = slotsSchema.safeParse(slots);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };
  const { error } = await s.supabase.rpc("set_channel_slots", { p_project_id: projectId, p_channel_id: channelId, p_slots: parsed.data });
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}/channels`);
  revalidatePath(`/projects/${projectId}/plan`);
  return {};
}

// ---------- next free slot ----------

/** The next posting time on this channel that no scheduled or planned post holds. excludeItemId: the post being queued. */
export async function nextFreeSlot(projectId: string, channelId: string, excludeItemId?: string): Promise<Result & { slot?: QueueSlot }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(channelId).success) return { error: t("Pick a channel first.") };
  if (excludeItemId !== undefined && !uuid.safeParse(excludeItemId).success) return { error: t("Unknown post.") };
  const s = await session();
  if ("error" in s) return { error: s.error };
  const slots = (await loadSlots(s.supabase, projectId, [channelId])).get(channelId) ?? [];
  if (slots.length === 0) return { error: t(NO_TIMES) };
  const from = Date.now() + LEAD_MS;
  const until = from + QUEUE_HORIZON_DAYS * 24 * HOUR;
  const busy = await loadBusy(s.supabase, projectId, channelId, from, until, new Set(excludeItemId ? [excludeItemId] : []));
  const [next] = freeSlots(slots, busy, from, until, 1);
  if (next === undefined) return { error: t("Every posting time in the next {days} days is taken. Add more times.", { days: QUEUE_HORIZON_DAYS }) };
  return { slot: slotOf(next) };
}

type QueueTarget = { mode: "schedule" } | { mode: "plan" } | { mode: "skip"; reason: string };

/** Approved posts on a connected Telegram channel get scheduled; everything else is planned for the slot's day. */
function queueMode(item: { status: string; body: string | null }, channel: { platform: string; external_id: string | null }, t: T): QueueTarget {
  if (item.status !== "approved") return { mode: "plan" };
  if (channel.platform !== "telegram") return { mode: "plan" };
  if (!channel.external_id) return { mode: "skip", reason: t("Connect this Telegram channel first (Channels page).") };
  const body = item.body?.trim() ?? "";
  if (!body) return { mode: "skip", reason: t("The post is empty.") };
  const gaps = findSlots(body);
  if (gaps.length) return { mode: "skip", reason: t("Fill these first: {slots}", { slots: gaps.map((g) => g.text).join(" ") }) };
  return { mode: "schedule" };
}

/**
 * Add to queue: approved posts are scheduled into the next free slot (via the editor's schedulePost);
 * posts still being written are planned for that slot's day.
 */
export async function queueItem(projectId: string, itemId: string): Promise<Result & { slot?: QueueSlot; mode?: "schedule" | "plan" }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Unknown post.") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };
  const { data: item, error } = await s.supabase
    .from("content_items")
    .select("id, status, body, channel_id, channel:channels(platform, external_id)")
    .eq("project_id", projectId)
    .eq("id", itemId)
    .eq("is_suggestion", false)
    .maybeSingle();
  if (error) return { error: error.message };
  if (!item) return { error: t("Post not found.") };
  if (!item.channel_id || !item.channel) return { error: t("Pick a channel for this post first.") };
  if (!(WORKING as readonly string[]).includes(item.status)) return { error: t("This post is already scheduled or published.") };
  const target = queueMode(item, item.channel, t);
  if (target.mode === "skip") return { error: t(target.reason) };

  const next = await nextFreeSlot(projectId, item.channel_id, itemId);
  if (!next.slot) return { error: next.error };
  if (target.mode === "schedule") {
    const result = await schedulePost(projectId, itemId, next.slot.at);
    if (result.error) return { error: t(result.error) };
  } else {
    const { data, error: planError } = await s.supabase
      .from("content_items")
      .update({ planned_for: next.slot.day })
      .eq("project_id", projectId)
      .eq("id", itemId)
      .in("status", [...WORKING])
      .select("id");
    if (planError) return { error: planError.message };
    if (!data?.length) return { error: t("This post changed in the meantime. Refresh the page.") };
  }
  refresh(projectId, itemId);
  return { slot: next.slot, mode: target.mode };
}

// ---------- schedule my week ----------

/** Approved posts with no send time whose planned day is within the window (or no day), assigned to free slots in order. */
async function planWeek(supabase: Client, projectId: string, t: T) {
  const from = Date.now() + LEAD_MS;
  const today = brandToday();
  const lastDay = addDays(today, WEEK_DAYS - 1);
  const until = instantOf(lastDay, "23:59");
  const { data: items, error } = await supabase
    .from("content_items")
    .select("id, title, status, body, planned_for, channel_id, created_at, channel:channels(name, platform, external_id)")
    .eq("project_id", projectId)
    .eq("status", "approved")
    .eq("is_suggestion", false)
    .is("scheduled_at", null)
    .or(`planned_for.is.null,planned_for.lte.${lastDay}`)
    .order("planned_for", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw new Error(error.message);

  const rows: WeekPlanRow[] = [];
  const skipped: WeekSkipRow[] = [];
  const channelIds = [...new Set(items.flatMap((i) => (i.channel_id ? [i.channel_id] : [])))];
  const slotsByChannel = channelIds.length ? await loadSlots(supabase, projectId, channelIds) : new Map<string, Slot[]>();
  const exclude = new Set(items.map((i) => i.id));
  const busyByChannel = new Map<string, Busy>();
  for (const item of items) {
    if (!item.channel_id || !item.channel) {
      skipped.push({ itemId: item.id, title: item.title, reason: t("No channel yet") });
      continue;
    }
    const slots = slotsByChannel.get(item.channel_id) ?? [];
    if (slots.length === 0) {
      skipped.push({ itemId: item.id, title: item.title, reason: t("No posting times for {channel}", { channel: item.channel.name }) });
      continue;
    }
    const target = queueMode(item, item.channel, t);
    if (target.mode === "skip") {
      skipped.push({ itemId: item.id, title: item.title, reason: target.reason });
      continue;
    }
    let busy = busyByChannel.get(item.channel_id);
    if (!busy) {
      busy = await loadBusy(supabase, projectId, item.channel_id, from, until, exclude);
      busyByChannel.set(item.channel_id, busy);
    }
    // Never earlier than the day the post was planned for.
    const earliest = item.planned_for ? Math.max(from, instantOf(item.planned_for, "00:00")) : from;
    const [ms] = freeSlots(slots, busy, earliest, until, 1);
    if (ms === undefined) {
      skipped.push({ itemId: item.id, title: item.title, reason: t("No free time on {channel} in the next {days} days", { channel: item.channel.name, days: WEEK_DAYS }) });
      continue;
    }
    busy.times.push(ms);
    rows.push({ itemId: item.id, title: item.title, channelName: item.channel.name, mode: target.mode, slot: slotOf(ms) });
  }
  rows.sort((a, b) => a.slot.at.localeCompare(b.slot.at));
  return { rows, skipped };
}

export async function previewWeek(projectId: string): Promise<Result & { rows?: WeekPlanRow[]; skipped?: WeekSkipRow[] }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Unknown brand.") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };
  return planWeek(s.supabase, projectId, t);
}

/** Recomputes the same plan the preview showed (deterministic) and applies it. */
export async function scheduleWeek(projectId: string): Promise<Result & { done?: number; failed?: WeekSkipRow[] }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Unknown brand.") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };
  const { rows } = await planWeek(s.supabase, projectId, t);
  if (rows.length === 0) return { error: t("Nothing to schedule this week.") };
  let done = 0;
  const failed: WeekSkipRow[] = [];
  for (const row of rows) {
    if (row.mode === "schedule") {
      const result = await schedulePost(projectId, row.itemId, row.slot.at);
      if (result.error) failed.push({ itemId: row.itemId, title: row.title, reason: t(result.error) });
      else done += 1;
    } else {
      const { data, error } = await s.supabase
        .from("content_items")
        .update({ planned_for: row.slot.day })
        .eq("project_id", projectId)
        .eq("id", row.itemId)
        .eq("status", "approved")
        .select("id");
      if (error || !data?.length) failed.push({ itemId: row.itemId, title: row.title, reason: error?.message ?? t("It changed in the meantime.") });
      else done += 1;
    }
  }
  refresh(projectId);
  return { done, failed };
}

// ---------- failures ----------

/** "Back to approved": keeps the post in Approved and clears the failure (users may clear, never write, publish_error). */
export async function dismissPublishError(projectId: string, itemId: string): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Unknown post.") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };
  const { data, error } = await s.supabase
    .from("content_items")
    .update({ publish_error: null })
    .eq("project_id", projectId)
    .eq("id", itemId)
    .eq("status", "approved")
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("This post changed in the meantime. Refresh the page.") };
  refresh(projectId, itemId);
  return {};
}

// ---------- paste a plan ----------

const importRowSchema = z.object({
  title: z.string().trim().min(1, "A row has no title.").max(200, "Titles are at most 200 characters."),
  planned_for: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A row has no valid date."),
  rubric_id: z.string().uuid().nullable(),
  notes: z.string().max(20_000).nullable(),
});
const importSchema = z.array(importRowSchema).min(1, "Nothing to import.").max(200, "Import up to 200 rows at a time.");

/** Imports pasted rows as waiting ideas (is_suggestion), so Plan's Add / Skip flow applies. */
export async function importPlan(projectId: string, rows: z.input<typeof importSchema>): Promise<Result & { count?: number }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Unknown brand.") };
  const parsed = importSchema.safeParse(rows);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const today = brandToday();
  if (parsed.data.some((r) => r.planned_for < today)) return { error: t("Some dates have passed. Remove those rows first.") };
  const s = await requireEditor(projectId);
  if ("error" in s) return { error: s.error };

  const rubricIds = [...new Set(parsed.data.flatMap((r) => (r.rubric_id ? [r.rubric_id] : [])))];
  const channelOf = new Map<string, string | null>();
  if (rubricIds.length) {
    const { data, error } = await s.supabase.from("rubrics").select("id, channel_id").eq("project_id", projectId).in("id", rubricIds);
    if (error) return { error: error.message };
    for (const r of data) channelOf.set(r.id, r.channel_id);
    if (data.length !== rubricIds.length) return { error: t("A rubric was removed. Paste again.") };
  }
  const { error } = await s.supabase.from("content_items").insert(
    parsed.data.map((r) => ({
      project_id: projectId,
      title: r.title,
      planned_for: r.planned_for,
      rubric_id: r.rubric_id,
      channel_id: r.rubric_id ? (channelOf.get(r.rubric_id) ?? null) : null,
      raw_input: r.notes || null,
      source: "team" as const,
      is_suggestion: true,
      created_by: s.userId,
    })),
  );
  if (error) return { error: error.message };
  refresh(projectId);
  return { count: parsed.data.length };
}
