import { Suspense } from "react";
import { loadWeeklyStreak } from "@/lib/streak-data";
import { StreakChip } from "../items/[itemId]/ai/streak-chip";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBrandTime } from "@/lib/item-reason";
import { AutopilotCard } from "./autopilot-card";
import { loadHome } from "./data";
import { Eyebrow, NextStepCard } from "./home-header";
import { TodoSection } from "./home-list";
import { MonthSection } from "./month";
import type { NeedsYou } from "./types";
import { WeekSection } from "./week";

const EXPLAINER = "This page shows what to do today, what's coming this week and how the month is going.";

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

/** The H1 is the answer to "what do I have to do today?". Groups are disjoint, so this counts unique posts. */
function headline(needs: NeedsYou, hasAnyPost: boolean) {
  const n = needs.late.length + needs.today.length + needs.review.length + needs.ready.length;
  if (n > 0) return `${n} ${plural(n, "post needs", "posts need")} your attention today`;
  return hasAnyPost ? "You're all caught up" : "Nothing planned yet";
}

function todoHelper(needs: NeedsYou, nextScheduled: string | null) {
  const late = needs.late.length;
  return [
    late ? `${late} ${plural(late, "post is", "posts are")} late.` : "Most urgent first.",
    nextScheduled ? `Next post goes out ${formatBrandTime(nextScheduled)}.` : "Nothing is scheduled to go out yet.",
  ].join(" ");
}

async function Main({ params }: Pick<PageProps<"/projects/[projectId]/home">, "params">) {
  const { projectId } = await params;
  const [home, streak] = await Promise.all([loadHome(projectId), loadWeeklyStreak(projectId)]);
  const date = new Date(`${home.today}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <>
      <div className="flex min-w-0 flex-col gap-1">
        <Eyebrow brand={home.brandName} date={date} />
        <PageHeader title={headline(home.needs, home.hasAnyPost)} description={EXPLAINER} actions={<StreakChip streak={streak} />} />
      </div>

      <NextStepCard projectId={projectId} steps={home.steps} />

      <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
        <AutopilotCard projectId={projectId} />
      </Suspense>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TodoSection projectId={projectId} today={home.today} needs={home.needs} helper={todoHelper(home.needs, home.nextScheduled)} />
        <WeekSection projectId={projectId} today={home.today} week={home.week} />
      </div>

      <MonthSection projectId={projectId} stats={home.stats} />
    </>
  );
}

function MainSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-56 max-w-full" />
        <Skeleton className="h-8 w-96 max-w-full" />
        <Skeleton className="h-4 w-[32rem] max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    </>
  );
}

export default function HomePage({ params }: PageProps<"/projects/[projectId]/home">) {
  return (
    <PageBody>
      <Suspense fallback={<MainSkeleton />}>
        <Main params={params} />
      </Suspense>
    </PageBody>
  );
}
