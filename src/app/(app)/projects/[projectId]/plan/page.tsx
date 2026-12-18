import Link from "next/link";
import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { PlanView } from "./plan-view";

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

async function Plan({ params, searchParams }: PageProps<"/projects/[projectId]/plan">) {
  const [{ projectId }, search] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const requested = typeof search.month === "string" && /^\d{4}-\d{2}$/.test(search.month) ? search.month : null;
  const today = brandToday();
  const month = requested ?? today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

  const [items, suggestions, rubrics, channels] = await Promise.all([
    supabase
      .from("content_items")
      .select("id, title, status, planned_for, rubric_id, channel_id, raw_input, scheduled_at, draft_options(chosen)")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .or(`planned_for.is.null,and(planned_for.gte.${month}-01,planned_for.lte.${end})`)
      .order("planned_for", { ascending: true, nullsFirst: false }),
    supabase
      .from("content_items")
      .select("id, title, raw_input, planned_for, rubric_id")
      .eq("project_id", projectId)
      .eq("is_suggestion", true)
      .is("campaign_id", null)
      .order("planned_for", { ascending: true }),
    supabase.from("rubrics").select("id, name, color").eq("project_id", projectId).order("created_at"),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId),
  ]);
  for (const res of [items, suggestions, rubrics, channels]) if (res.error) throw new Error(res.error.message);

  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const base = `/projects/${projectId}/plan`;

  return (
    <>
      <PageHeader
        title={`${label} plan`}
        description={`${items.data!.length} posts across ${rubrics.data!.length} rubrics.`}
        actions={
          <>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${base}?month=${shiftMonth(month, -1)}`} />}>
              ← Previous
            </Button>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${base}?month=${shiftMonth(month, 1)}`} />}>
              Next →
            </Button>
          </>
        }
      />
      <PlanView projectId={projectId} month={month} today={today} items={items.data!} suggestions={suggestions.data!} rubrics={rubrics.data!} channels={channels.data!} />
    </>
  );
}

export default function PlanPage(props: PageProps<"/projects/[projectId]/plan">) {
  return (
    <PageBody>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Plan {...props} />
      </Suspense>
    </PageBody>
  );
}
