import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DAILY_AI_LIMIT } from "@/lib/ai/client";
import { dayLabel } from "@/lib/data/brand-pulse";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { loadWeeklyStreak } from "@/lib/streak-data";
import { createClient } from "@/lib/supabase/server";
import { StreakChip } from "../items/[itemId]/ai/streak-chip";
import { HistoryBaseline } from "./baseline";
import { loadResults } from "./data";
import { MonthCards } from "./month-cards";
import { loadMonthPlanStats } from "./month-stats";
import { ResultsView, type ChannelSize } from "./results-view";
import { monthLabel, shiftMonth, snapshotForMonth } from "./stats";

function MonthSwitch({ base, month, currentMonth, t }: { base: string; month: string; currentMonth: string; t: T }) {
  const href = (m: string) => (m === currentMonth ? base : `${base}?month=${m}`);
  const next = shiftMonth(month, 1);
  return (
    <div className="flex gap-2">
      <Button variant="outline" size="icon-sm" aria-label={t("Previous month")} nativeButton={false} render={<Link href={href(shiftMonth(month, -1))} />}>
        <ChevronLeftIcon />
      </Button>
      <Button variant="outline" size="sm" disabled={month === currentMonth} nativeButton={false} render={<Link href={href(currentMonth)} />}>
        {t("This month")}
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label={t("Next month")}
        disabled={next > currentMonth}
        nativeButton={false}
        render={<Link href={href(next)} />}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

async function Results({ params, searchParams }: PageProps<"/projects/[projectId]/results">) {
  const [{ projectId }, search] = await Promise.all([params, searchParams]);
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const today = brandToday();
  const currentMonth = today.slice(0, 7);
  const requested = typeof search.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(search.month) ? search.month : null;
  const month = requested && requested <= currentMonth ? requested : currentMonth;

  const [data, planStats, streak, membership] = await Promise.all([
    loadResults(projectId, month),
    loadMonthPlanStats(projectId, month),
    loadWeeklyStreak(projectId),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
  ]);
  if (membership.error) throw new Error(membership.error.message);
  const role = membership.data?.role ?? "reviewer";

  const channelSizes: ChannelSize[] = data.channels.map((c) => {
    const snap = snapshotForMonth(data.snapshots, c.id, data.monthEnd);
    return {
      channel: c,
      subscribers: snap?.subscribers ?? null,
      capturedLabel: snap ? dayLabel(snap.captured_on, { day: "numeric", month: "short", year: "numeric" }) : null,
      loggedThisMonth: data.snapshots.some((s) => s.channel_id === c.id && s.captured_on.startsWith(currentMonth)),
    };
  });

  const published = Object.fromEntries(
    data.posts.map((p) => {
      const extra = data.extras.get(p.id)!;
      return [p.id, `${dayLabel(extra.publishedDay, { weekday: "short", day: "numeric", month: "short" })}, ${extra.publishedTime}`];
    }),
  );

  const base = `/projects/${projectId}/results`;
  const s = data.summary;
  const description =
    s.published === 0
      ? t("How your posts did, so you know what to post more of. Nothing published this month yet.")
      : t("How your posts did, so you know what to post more of. {published} published · {withResults} with results.", {
          published: s.published,
          withResults: s.withResults,
        });

  return (
    <>
      <PageHeader
        title={`${t("Results")} · ${monthLabel(month)}`}
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StreakChip streak={streak} />
            <MonthSwitch base={base} month={month} currentMonth={currentMonth} t={t} />
          </div>
        }
      />
      <MonthCards
        t={t}
        projectId={projectId}
        month={month}
        isCurrentMonth={month === currentMonth}
        stats={planStats}
        published={s.published}
        withResults={s.withResults}
      />
      <HistoryBaseline projectId={projectId} channels={data.channels} />
      <ResultsView
        key={month}
        projectId={projectId}
        month={month}
        isCurrentMonth={month === currentMonth}
        canEdit={role === "owner" || role === "editor"}
        posts={data.posts}
        publishedLabels={published}
        summary={s}
        rubrics={data.rubrics}
        channels={data.channels}
        channelSizes={channelSizes}
        dailyLimit={DAILY_AI_LIMIT}
      />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading results">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-36 rounded-2xl" />
      ))}
    </div>
  );
}

export default function ResultsPage(props: PageProps<"/projects/[projectId]/results">) {
  return (
    <PageBody>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results {...props} />
      </Suspense>
    </PageBody>
  );
}
