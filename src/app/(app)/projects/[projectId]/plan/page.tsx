import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND_UTC_OFFSET_HOURS, brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { PlanOpportunities } from "../home/autopilot-card";
import { dayOf, isLate, monthBounds, monthTarget, shiftMonth } from "./plan-rules";
import { MonthNav } from "./month-nav";
import { PlanView } from "./plan-view";

/** UTC instant of 00:00 brand time on the given day. */
function brandMidnightUtc(iso: string) {
  return new Date(new Date(`${iso}T00:00:00Z`).getTime() - BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString();
}

async function Plan({ params, searchParams }: PageProps<"/projects/[projectId]/plan">) {
  const [{ projectId }, search] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const requested = typeof search.month === "string" && /^\d{4}-\d{2}$/.test(search.month) ? search.month : null;
  const today = brandToday();
  const currentMonth = today.slice(0, 7);
  const month = requested ?? currentMonth;
  const { start, end } = monthBounds(month);
  const nextStart = `${shiftMonth(month, 1)}-01`;

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const [items, suggestions, rubrics, channels, membership, failed] = await Promise.all([
    supabase
      .from("content_items")
      .select("id, title, status, planned_for, rubric_id, channel_id, raw_input, scheduled_at, recurrence_id, draft_options(chosen), recurrence:recurrences(every, weekdays)")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .neq("status", "archived")
      // Undated posts, posts planned this month, and posts scheduled to go out this month (they sit on their send day).
      .or(
        `planned_for.is.null,and(planned_for.gte.${start},planned_for.lte.${end}),and(status.eq.scheduled,scheduled_at.gte."${brandMidnightUtc(start)}",scheduled_at.lt."${brandMidnightUtc(nextStart)}")`,
      )
      .order("planned_for", { ascending: true, nullsFirst: false }),
    supabase
      .from("content_items")
      .select("id, title, raw_input, planned_for, rubric_id")
      .eq("project_id", projectId)
      .eq("is_suggestion", true)
      .is("campaign_id", null)
      .order("planned_for", { ascending: true }),
    supabase.from("rubrics").select("id, name, color, per_month, active, channel_id").eq("project_id", projectId).order("created_at"),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
    // Posts whose last send failed, from any month: they must never be missed.
    supabase
      .from("content_items")
      .select("id, title, channel_id, publish_error")
      .eq("project_id", projectId)
      .eq("status", "approved")
      .not("publish_error", "is", null)
      .order("updated_at", { ascending: false })
      .limit(20),
  ]);
  for (const res of [items, suggestions, rubrics, channels, membership, failed]) if (res.error) throw new Error(res.error.message);

  // A post scheduled into another month only shows there.
  const monthItems = items.data!.filter((i) => {
    const day = dayOf(i);
    return day === null || (day >= start && day <= end);
  });
  const planned = monthItems.filter((i) => dayOf(i) !== null).length;
  const target = monthTarget(rubrics.data!);
  const late = monthItems.filter((i) => isLate(i, today)).length;
  const summary = [target > 0 ? `${planned} of ${target} planned` : `${planned} planned`, late > 0 ? `${late} late` : null]
    .filter(Boolean)
    .join(" · ");

  const label = new Date(`${start}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const base = `/projects/${projectId}/plan`;

  return (
    <>
      <PageHeader
        title={label}
        description={`Every post for the month on one calendar. ${summary}.`}
        actions={<MonthNav base={base} month={month} currentMonth={currentMonth} />}
      />
      <PlanView
        projectId={projectId}
        month={month}
        today={today}
        role={membership.data?.role ?? "reviewer"}
        currentMonth={currentMonth}
        items={monthItems}
        suggestions={suggestions.data!}
        rubrics={rubrics.data!}
        channels={channels.data!}
        failed={failed.data!}
      />
    </>
  );
}

function PlanSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading the plan">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-8 w-36" />
      </div>
      <div className="flex justify-between">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-9 w-56" />
      </div>
      <Skeleton className="h-8 w-80" />
      <div className="hidden grid-cols-7 gap-1.5 md:grid">
        {Array.from({ length: 35 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="flex flex-col gap-2 md:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function PlanPage(props: PageProps<"/projects/[projectId]/plan">) {
  return (
    <PageBody>
      <SectionTabs section="calendar" active="plan" />
      <Suspense fallback={<PlanSkeleton />}>
        <Plan {...props} />
      </Suspense>
      <Suspense fallback={null}>
        <PlanOpportunities params={props.params} />
      </Suspense>
    </PageBody>
  );
}
