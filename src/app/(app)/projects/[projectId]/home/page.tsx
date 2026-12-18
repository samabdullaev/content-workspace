import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { brandNow } from "@/lib/dates";
import { formatBrandTime, itemReason } from "@/lib/item-reason";
import { createClient } from "@/lib/supabase/server";
import { HomeProvider } from "./home-context";
import { AiMenu, CountButton, type SetupStep, SetupStrip, StartButton } from "./home-header";
import { HomeList } from "./home-list";
import { Rail } from "./rail";
import type { HomeItem, HomeListData } from "./types";

const DAY_MS = 86_400_000;
const OPEN_STATUSES = ["idea", "drafting", "in_review", "approved", "scheduled"] as const;

function uzGreeting(hour: number) {
  if (hour < 5) return "Xayrli tun";
  if (hour < 12) return "Xayrli tong";
  if (hour < 18) return "Xayrli kun";
  return "Xayrli kech";
}

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

async function Main({ params }: Pick<PageProps<"/projects/[projectId]/home">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const now = brandNow();
  const today = now.toISOString().slice(0, 10);
  const weekEnd = addDays(today, 6);
  const base = `/projects/${projectId}`;

  const posts = () => supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("is_suggestion", false);
  const [profile, brand, rubrics, channels, open, reviewBodies, publishedWeek, suggestions, anyPost, anyPublished, proposed] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", claims?.claims.sub ?? "").single(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).maybeSingle(),
    supabase.from("rubrics").select("id, name, color").eq("project_id", projectId),
    supabase.from("channels").select("platform, external_id").eq("project_id", projectId),
    // Every unfinished post (bounded by nature: published/archived are excluded).
    supabase
      .from("content_items")
      .select("id, title, status, planned_for, rubric_id, raw_input, scheduled_at, draft_options(chosen)")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .in("status", [...OPEN_STATUSES])
      .order("planned_for", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("content_items").select("id, body").eq("project_id", projectId).eq("status", "in_review"),
    supabase
      .from("content_items")
      .select("id, title, status, planned_for, rubric_id, raw_input, scheduled_at")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .eq("status", "published")
      .gte("planned_for", today)
      .lte("planned_for", weekEnd),
    supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("is_suggestion", true).is("campaign_id", null),
    posts(),
    posts().eq("status", "published"),
    supabase
      .from("brand_rules")
      .select("id, kind, text, evidence")
      .eq("project_id", projectId)
      .eq("status", "proposed")
      .order("created_at", { ascending: false }),
  ]);
  for (const res of [profile, brand, rubrics, channels, open, reviewBodies, publishedWeek, suggestions, anyPost, anyPublished, proposed]) {
    if (res.error) throw new Error(res.error.message);
  }

  const rubricMap = new Map(rubrics.data!.map((r) => [r.id, r]));
  const bodyMap = new Map(reviewBodies.data!.map((r) => [r.id, r.body]));
  type Row = NonNullable<typeof open.data>[number];
  const toItem = (row: Omit<Row, "draft_options"> & { draft_options?: Row["draft_options"] }): HomeItem => {
    const options = row.draft_options ?? [];
    const rubric = row.rubric_id ? rubricMap.get(row.rubric_id) : undefined;
    const body = row.status === "in_review" ? bodyMap.get(row.id)?.trim() : null;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      plannedFor: row.planned_for,
      reason: itemReason({ status: row.status, raw_input: row.raw_input, scheduled_at: row.scheduled_at, draft_options: options }),
      hasNotes: Boolean(row.raw_input?.trim()),
      optionCount: options.length,
      hasChosen: options.some((o) => o.chosen),
      rubric: rubric ? { id: rubric.id, name: rubric.name, color: rubric.color } : null,
      peek: body ? (body.length > 600 ? `${body.slice(0, 600)}…` : body) : null,
    };
  };

  const openItems = open.data!.map(toItem);
  // "Needs you" never counts scheduled posts: they go out on their own.
  const needsYou = openItems.filter((i) => i.status !== "scheduled");
  const overdue = needsYou.filter((i) => i.plannedFor && i.plannedFor < today);
  const dueToday = needsYou.filter((i) => i.plannedFor === today);
  const listed = new Set([...overdue, ...dueToday].map((i) => i.id));
  const ready = needsYou.filter((i) => i.status === "approved" && !listed.has(i.id));
  const review = needsYou.filter((i) => i.status === "in_review");
  const weekItems = [...openItems, ...publishedWeek.data!.map((r) => toItem(r))];
  const upcoming = Array.from({ length: 7 }, (_, d) => {
    const iso = addDays(today, d);
    return { iso, items: weekItems.filter((i) => i.plannedFor === iso) };
  });
  const nextScheduled = open.data!
    .filter((r) => r.status === "scheduled" && r.scheduled_at)
    .map((r) => r.scheduled_at!)
    .sort()[0];
  const monthLabel = now.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });

  const data: HomeListData = {
    today,
    overdue,
    dueToday,
    ready,
    review,
    upcoming,
    rules: proposed.data!,
    suggestionCount: suggestions.count ?? 0,
    nextPost: nextScheduled ? formatBrandTime(nextScheduled) : null,
    hasAnyPost: (anyPost.count ?? 0) > 0,
    monthLabel,
  };

  const hasChannel = channels.data!.length > 0;
  const telegramConnected = channels.data!.some((c) => c.platform === "telegram" && c.external_id);
  const steps: SetupStep[] = [
    { done: Boolean(brand.data?.onboarding_path), label: "Teach Postbrain your brand", href: `${base}/brain` },
    { done: telegramConnected, label: hasChannel ? "Connect Telegram" : "Add your Telegram channel", href: `${base}/channels` },
    { done: rubrics.data!.length > 0, label: "Set up your rubrics", href: `${base}/rubrics` },
    { done: data.hasAnyPost, label: "Plan your month", href: `${base}/plan` },
    { done: (anyPublished.count ?? 0) > 0, label: "Publish your first post", href: `${base}/plan` },
  ];

  const firstName = profile.data!.full_name?.split(" ")[0] || "there";
  const first = overdue[0] ?? dueToday[0] ?? ready[0] ?? review[0];
  const startCount = overdue.length + dueToday.length;

  return (
    <>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })} · Tashkent
          </p>
          <h1 className="mt-1 font-heading text-2xl leading-tight font-semibold tracking-tight sm:text-[28px]">
            {uzGreeting(now.getUTCHours())}, {firstName}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {overdue.length ? (
              <CountButton tab="today" target="group-overdue" tone="brand">
                {overdue.length} overdue
              </CountButton>
            ) : (
              "0 overdue"
            )}
            {", "}
            {dueToday.length ? (
              <CountButton tab="today" target="group-today">
                {dueToday.length} due today
              </CountButton>
            ) : (
              "0 due today"
            )}
            {", "}
            {review.length ? (
              <CountButton tab="review" target="group-review">
                {review.length} to review
              </CountButton>
            ) : (
              "0 to review"
            )}
            .{" "}
            {data.nextPost ? `Next post goes out ${data.nextPost}.` : "Nothing scheduled yet."}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <div className="flex-1 sm:flex-none">
            <StartButton count={startCount} firstRowId={first ? `row-${first.id}` : null} />
          </div>
          <AiMenu projectId={projectId} monthLabel={monthLabel} />
        </div>
      </header>

      <SetupStrip steps={steps} />

      <HomeList projectId={projectId} data={data} />
    </>
  );
}

function MainSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-8 w-72 max-w-full rounded-lg" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function RailSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-20 rounded-lg" />
      <Skeleton className="h-16 rounded-lg" />
      <Skeleton className="h-16 rounded-lg" />
    </div>
  );
}

export default function HomePage({ params }: PageProps<"/projects/[projectId]/home">) {
  return (
    <PageBody>
      <HomeProvider>
        <div className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex w-full max-w-[760px] min-w-0 flex-col gap-5">
            <Suspense fallback={<MainSkeleton />}>
              <Main params={params} />
            </Suspense>
          </div>
          <aside aria-label="This brand at a glance" className="min-w-0 xl:sticky xl:top-6 xl:border-l xl:pl-6">
            <Suspense fallback={<RailSkeleton />}>
              <Rail params={params} />
            </Suspense>
          </aside>
        </div>
      </HomeProvider>
    </PageBody>
  );
}
