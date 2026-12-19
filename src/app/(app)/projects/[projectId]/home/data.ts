import "server-only";
import { connection } from "next/server";
import { BRAND_UTC_OFFSET_HOURS, brandToday } from "@/lib/dates";
import { itemReason } from "@/lib/item-reason";
import { createClient } from "@/lib/supabase/server";
import { brandDayOf, dayOf, monthBounds, monthTarget, shiftMonth } from "../plan/plan-rules";
import { loadResults } from "../results/data";
import type { HomeItem, MonthStats, NeedsYou, SetupStep, WeekDay } from "./types";

const DAY_MS = 86_400_000;
const OPEN_STATUSES = ["idea", "drafting", "in_review", "approved", "scheduled"] as const;
const ITEM_COLUMNS = "id, title, status, planned_for, rubric_id, channel_id, raw_input, scheduled_at, body";

export function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** UTC instant of 00:00 brand time on the given day. */
function brandMidnightUtc(iso: string) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString();
}

function check(results: { error: { message: string } | null }[]) {
  for (const res of results) if (res.error) throw new Error(res.error.message);
}

async function query(projectId: string, today: string) {
  const supabase = await createClient();
  const month = today.slice(0, 7);
  const { start, end } = monthBounds(month);
  const nextStart = `${shiftMonth(month, 1)}-01`;
  const weekEnd = addDays(today, 6);
  const posts = () => supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("is_suggestion", false);
  const topLevel = () => supabase.from("content_items").select(ITEM_COLUMNS).eq("project_id", projectId).eq("is_suggestion", false).is("parent_id", null);

  const [project, brand, rubrics, channels, open, publishedWeek, monthItems, anyPost, anyPublished, anyMetrics, proposed, learned, campaigns] =
    await Promise.all([
      supabase.from("projects").select("name").eq("id", projectId).single(),
      supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
      supabase.from("rubrics").select("id, name, color, per_month, active, channel_id").eq("project_id", projectId),
      supabase.from("channels").select("id, name, platform, external_id").eq("project_id", projectId),
      // Every unfinished post (bounded by nature: published/archived are excluded).
      supabase
        .from("content_items")
        .select(`${ITEM_COLUMNS}, draft_options(chosen)`)
        .eq("project_id", projectId)
        .eq("is_suggestion", false)
        .is("parent_id", null)
        .in("status", [...OPEN_STATUSES])
        .order("planned_for", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true }),
      topLevel().eq("status", "published").gte("planned_for", today).lte("planned_for", weekEnd),
      // Same rule as Plan's "X of Y planned": dated posts this month, scheduled ones on their send day.
      supabase
        .from("content_items")
        .select("status, planned_for, scheduled_at")
        .eq("project_id", projectId)
        .eq("is_suggestion", false)
        .is("parent_id", null)
        .neq("status", "archived")
        .or(
          `and(planned_for.gte.${start},planned_for.lte.${end}),and(status.eq.scheduled,scheduled_at.gte."${brandMidnightUtc(start)}",scheduled_at.lt."${brandMidnightUtc(nextStart)}")`,
        ),
      posts(),
      posts().eq("status", "published"),
      supabase.from("post_metrics").select("id", { count: "exact", head: true }).eq("project_id", projectId),
      supabase.from("brand_rules").select("id, kind, text, evidence, source").eq("project_id", projectId).eq("status", "proposed").order("created_at", { ascending: false }),
      supabase
        .from("brand_rules")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("status", "active")
        .in("source", ["edit", "results"])
        .gte("created_at", brandMidnightUtc(start)),
      supabase
        .from("campaigns")
        .select("id, name, starts_at")
        .eq("project_id", projectId)
        .eq("status", "planned")
        .gte("starts_at", brandMidnightUtc(today))
        .lt("starts_at", brandMidnightUtc(addDays(weekEnd, 1)))
        .order("starts_at"),
    ]);
  check([project, brand, rubrics, channels, open, publishedWeek, monthItems, anyPost, anyPublished, anyMetrics, proposed, learned, campaigns]);
  return { project, brand, rubrics, channels, open, publishedWeek, monthItems, anyPost, anyPublished, anyMetrics, proposed, learned, campaigns };
}

type Raw = Awaited<ReturnType<typeof query>>;
type OpenRow = NonNullable<Raw["open"]["data"]>[number];
type ItemRowData = Omit<OpenRow, "draft_options"> & { draft_options?: OpenRow["draft_options"] };

function itemMapper(raw: Raw) {
  const rubricMap = new Map(raw.rubrics.data!.map((r) => [r.id, r]));
  const channelMap = new Map(raw.channels.data!.map((c) => [c.id, c]));
  return (row: ItemRowData): HomeItem => {
    const options = row.draft_options ?? [];
    const rubric = row.rubric_id ? rubricMap.get(row.rubric_id) : undefined;
    const channel = row.channel_id ? channelMap.get(row.channel_id) : undefined;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      plannedFor: row.planned_for,
      day: dayOf(row),
      reason: itemReason({ status: row.status, raw_input: row.raw_input, scheduled_at: row.scheduled_at, draft_options: options }),
      hasNotes: Boolean(row.raw_input?.trim()),
      optionCount: options.length,
      hasChosen: options.some((o) => o.chosen),
      rubric: rubric ? { id: rubric.id, name: rubric.name, color: rubric.color } : null,
      channel: channel ? { platform: channel.platform, name: channel.name } : null,
      body: row.body?.trim() ? row.body : null,
    };
  };
}

function buildNeeds(openItems: HomeItem[], rules: NeedsYou["rules"], today: string): NeedsYou {
  // Scheduled posts go out on their own, so they never need the user.
  const actionable = openItems.filter((i) => i.status !== "scheduled");
  const late = actionable.filter((i) => i.plannedFor && i.plannedFor < today);
  const dueToday = actionable.filter((i) => i.plannedFor === today);
  // Every post shows (and counts) once: Late/Today first, then Review, then Ready.
  const dated = new Set([...late, ...dueToday].map((i) => i.id));
  return {
    late,
    today: dueToday,
    review: actionable.filter((i) => i.status === "in_review" && !dated.has(i.id)),
    ready: actionable.filter((i) => i.status === "approved" && !dated.has(i.id)),
    rules,
  };
}

function buildWeek(items: HomeItem[], campaigns: NonNullable<Raw["campaigns"]["data"]>, today: string): WeekDay[] {
  return Array.from({ length: 7 }, (_, d) => {
    const iso = addDays(today, d);
    return {
      iso,
      items: items.filter((i) => i.day === iso),
      campaigns: campaigns.filter((c) => brandDayOf(c.starts_at) === iso).map((c) => ({ id: c.id, name: c.name })),
    };
  });
}

function buildSteps(raw: Raw): SetupStep[] {
  const channels = raw.channels.data!;
  return [
    {
      key: "brain",
      done: Boolean(raw.brand.data?.onboarding_path),
      label: "Teach Postbrain your brand",
      sentence: "Tell Postbrain about your brand so its drafts sound like you.",
    },
    { key: "channels", done: channels.length > 0, label: "Add your channels", sentence: "Add the channels you post to, like Telegram or LinkedIn." },
    {
      key: "telegram",
      done: channels.some((c) => c.platform === "telegram" && c.external_id),
      label: "Connect Telegram",
      sentence: "Connect your Telegram channel so Postbrain can publish for you.",
    },
    { key: "rubrics", done: raw.rubrics.data!.length > 0, label: "Set up rubrics", sentence: "Choose the kinds of posts you publish and how often." },
    { key: "publish", done: (raw.anyPublished.count ?? 0) > 0, label: "Publish your first post", sentence: "Write your first post with Postbrain and publish it." },
    {
      key: "results",
      done: (raw.anyMetrics.count ?? 0) > 0,
      label: "Log your first results",
      sentence: "Add the views and reactions of a published post so Postbrain learns what works.",
    },
  ];
}

export async function loadHome(projectId: string) {
  // Per-request data: "today" must be read at request time, not during prerender.
  await connection();
  const today = brandToday();
  const month = today.slice(0, 7);
  const [raw, results] = await Promise.all([query(projectId, today), loadResults(projectId, month)]);
  const toItem = itemMapper(raw);
  const openItems = raw.open.data!.map(toItem);
  const { start, end } = monthBounds(month);

  const stats: MonthStats = {
    monthLabel: new Date(`${start}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
    planned: raw.monthItems.data!.filter((i) => {
      const day = dayOf(i);
      return day !== null && day >= start && day <= end;
    }).length,
    target: monthTarget(raw.rubrics.data!),
    published: results.summary.published,
    withResults: results.summary.withResults,
    rulesLearned: raw.learned.count ?? 0,
  };

  const nextScheduled = raw.open.data!
    .filter((r) => r.status === "scheduled" && r.scheduled_at)
    .map((r) => r.scheduled_at!)
    .sort()[0];

  return {
    today,
    brandName: raw.project.data!.name,
    hasAnyPost: (raw.anyPost.count ?? 0) > 0,
    needs: buildNeeds(openItems, raw.proposed.data!, today),
    week: buildWeek([...openItems, ...raw.publishedWeek.data!.map((r) => toItem(r))], raw.campaigns.data!, today),
    steps: buildSteps(raw),
    stats,
    nextScheduled: nextScheduled ?? null,
  };
}
