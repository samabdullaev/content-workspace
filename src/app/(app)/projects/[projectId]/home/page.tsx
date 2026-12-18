import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND_UTC_OFFSET_HOURS, brandNow } from "@/lib/dates";
import { formatBrandTime, itemReason } from "@/lib/item-reason";
import { createClient } from "@/lib/supabase/server";
import { brandDayOf, dayOf } from "../plan/plan-rules";
import { AddIdeaPopover } from "./row-popovers";
import { Eyebrow, PlanMonthButton, type SetupStep, SetupChecklist, SetupStrip } from "./home-header";
import { HomeSections } from "./home-list";
import type { HomeItem, NeedsYou, ThisWeek } from "./types";

const DAY_MS = 86_400_000;
const OPEN_STATUSES = ["idea", "drafting", "in_review", "approved", "scheduled"] as const;
const ITEM_COLUMNS = "id, title, status, planned_for, rubric_id, channel_id, raw_input, scheduled_at, body";

function uzGreeting(hour: number) {
  if (hour < 5) return "Xayrli tun";
  if (hour < 12) return "Xayrli tong";
  if (hour < 18) return "Xayrli kun";
  return "Xayrli kech";
}

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

async function Main({ params }: Pick<PageProps<"/projects/[projectId]/home">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const now = brandNow();
  const today = now.toISOString().slice(0, 10);
  const tomorrow = addDays(today, 1);
  // "This week" is the next 7 days; today's posts are already in "Needs you".
  const weekEnd = addDays(today, 7);
  const offset = `+${String(BRAND_UTC_OFFSET_HOURS).padStart(2, "0")}:00`;
  const base = `/projects/${projectId}`;

  const posts = () => supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("is_suggestion", false);
  const [project, profile, brand, rubrics, channels, open, publishedWeek, anyPost, anyPublished, proposed, campaigns] = await Promise.all([
    supabase.from("projects").select("name").eq("id", projectId).single(),
    supabase.from("profiles").select("full_name").eq("id", claims?.claims.sub ?? "").single(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
    supabase.from("rubrics").select("id, name, color").eq("project_id", projectId),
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
    supabase
      .from("content_items")
      .select(ITEM_COLUMNS)
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .eq("status", "published")
      .gte("planned_for", tomorrow)
      .lte("planned_for", weekEnd),
    posts(),
    posts().eq("status", "published"),
    supabase.from("brand_rules").select("id, kind, text, evidence").eq("project_id", projectId).eq("status", "proposed").order("created_at", { ascending: false }),
    supabase
      .from("campaigns")
      .select("id, name, starts_at")
      .eq("project_id", projectId)
      .eq("status", "planned")
      .gte("starts_at", `${today}T00:00:00${offset}`)
      .lt("starts_at", `${addDays(weekEnd, 1)}T00:00:00${offset}`)
      .order("starts_at"),
  ]);
  for (const res of [project, profile, brand, rubrics, channels, open, publishedWeek, anyPost, anyPublished, proposed, campaigns]) {
    if (res.error) throw new Error(res.error.message);
  }

  const rubricMap = new Map(rubrics.data!.map((r) => [r.id, r]));
  const channelMap = new Map(channels.data!.map((c) => [c.id, c]));
  type Row = NonNullable<typeof open.data>[number];
  const toItem = (row: Omit<Row, "draft_options"> & { draft_options?: Row["draft_options"] }): HomeItem => {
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

  const openItems = open.data!.map(toItem);
  // Scheduled posts go out on their own, so they never need the user.
  const actionable = openItems.filter((i) => i.status !== "scheduled");
  const late = actionable.filter((i) => i.plannedFor && i.plannedFor < today);
  const dueToday = actionable.filter((i) => i.plannedFor === today);
  // Every post shows (and counts) once: Late/Today first, then Review, then Ready.
  const dated = new Set([...late, ...dueToday].map((i) => i.id));
  const needs: NeedsYou = {
    late,
    today: dueToday,
    review: actionable.filter((i) => i.status === "in_review" && !dated.has(i.id)),
    ready: actionable.filter((i) => i.status === "approved" && !dated.has(i.id)),
    rules: proposed.data!,
  };
  const needCount = needs.late.length + needs.today.length + needs.review.length + needs.ready.length;

  const weekItems = [...openItems, ...publishedWeek.data!.map((r) => toItem(r))];
  const windowDays = Array.from({ length: 7 }, (_, d) => addDays(tomorrow, d));
  const weekDays = windowDays.map((iso) => ({ iso, items: weekItems.filter((i) => i.day === iso) }));
  const week: ThisWeek = {
    days: weekDays.filter((d) => d.items.length > 0),
    emptyDays: weekDays.filter((d) => d.items.length === 0).map((d) => d.iso),
    campaigns: campaigns.data!.map((c) => ({ id: c.id, name: c.name, day: brandDayOf(c.starts_at) })),
  };

  const nextScheduled = open.data!
    .filter((r) => r.status === "scheduled" && r.scheduled_at)
    .map((r) => r.scheduled_at!)
    .sort()[0];
  const monthLabel = now.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
  const hasAnyPost = (anyPost.count ?? 0) > 0;

  const hasChannel = channels.data!.length > 0;
  const telegramConnected = channels.data!.some((c) => c.platform === "telegram" && c.external_id);
  const steps: SetupStep[] = [
    { done: Boolean(brand.data?.onboarding_path), label: "Teach Postbrain your brand", href: `${base}/brain` },
    { done: telegramConnected, label: hasChannel ? "Connect Telegram" : "Add your Telegram channel", href: `${base}/channels` },
    { done: rubrics.data!.length > 0, label: "Set up your rubrics", href: `${base}/rubrics` },
    { done: hasAnyPost, label: "Plan your month", href: `${base}/plan` },
    { done: (anyPublished.count ?? 0) > 0, label: "Publish your first post", href: `${base}/plan` },
  ];
  // Brand setup = the steps before planning. A brand with posts is past first-run even if a step is open.
  const mode = hasAnyPost ? "work" : steps.slice(0, 3).some((s) => !s.done) ? "setup" : "plan";

  const firstName = profile.data!.full_name?.split(" ")[0] || "there";
  const greeting = `${uzGreeting(now.getUTCHours())}, ${firstName}`;
  const date = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  const h1 =
    mode === "setup"
      ? `Let's set up ${project.data!.name}`
      : mode === "plan"
        ? `Let's plan ${monthLabel}`
        : needCount > 0
          ? `${needCount} ${plural(needCount, "post needs", "posts need")} you today`
          : "You're clear for today";
  const subline =
    mode === "work"
      ? [
          late.length ? `${late.length} ${plural(late.length, "is", "are")} late.` : null,
          nextScheduled ? `Next post goes out ${formatBrandTime(nextScheduled)}.` : "Nothing is scheduled to go out yet.",
        ]
          .filter(Boolean)
          .join(" ")
      : null;

  return (
    <>
      <header className="flex min-w-0 flex-col gap-1">
        <Eyebrow greeting={greeting} date={date} />
        <h1 className="font-heading text-2xl leading-tight font-semibold tracking-tight break-words sm:text-[28px]">{h1}</h1>
        {subline ? <p className="text-[15px] text-muted-foreground">{subline}</p> : null}
      </header>

      {mode === "setup" ? <SetupChecklist steps={steps} /> : null}

      {mode === "plan" ? (
        <section aria-label={`Plan ${monthLabel}`} className="flex flex-col items-start gap-3 rounded-xl border p-4">
          <p className="text-sm">Postbrain drafts a month of ideas from your rubrics. You keep the ones you like.</p>
          <div className="flex flex-wrap items-center gap-2">
            <PlanMonthButton projectId={projectId} label={`Plan ${monthLabel} with AI`} />
            <span className="text-sm text-muted-foreground">or</span>
            <AddIdeaPopover projectId={projectId} iso={tomorrow} label="add your first idea" className="h-10" />
          </div>
        </section>
      ) : null}

      {mode === "work" ? (
        <>
          <SetupStrip steps={steps} />
          <HomeSections projectId={projectId} today={today} tomorrow={tomorrow} needs={needs} week={week} />
        </>
      ) : null}
    </>
  );
}

function MainSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-56 max-w-full" />
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function HomePage({ params }: PageProps<"/projects/[projectId]/home">) {
  return (
    <PageBody>
      <div className="flex w-full max-w-[720px] min-w-0 flex-col gap-6">
        <Suspense fallback={<MainSkeleton />}>
          <Main params={params} />
        </Suspense>
      </div>
    </PageBody>
  );
}
