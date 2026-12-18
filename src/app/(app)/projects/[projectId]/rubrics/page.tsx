import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { monthBounds } from "./month";
import { RubricsView, type RubricHealth } from "./rubrics-view";

async function Rubrics({ params }: Pick<PageProps<"/projects/[projectId]/rubrics">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const today = brandToday();
  const month = monthBounds(today);
  const [rubrics, channels, items] = await Promise.all([
    supabase
      .from("rubrics")
      .select("id, name, goal, format, per_month, description, channel_id, color, active")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId).order("created_at"),
    // Cadence health: this month's accepted posts per rubric.
    supabase
      .from("content_items")
      .select("rubric_id, status")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .not("rubric_id", "is", null)
      .gte("planned_for", month.start)
      .lte("planned_for", month.end),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (channels.error) throw new Error(channels.error.message);
  if (items.error) throw new Error(items.error.message);

  const health: Record<string, RubricHealth> = {};
  for (const item of items.data) {
    if (!item.rubric_id || item.status === "archived") continue;
    const h = (health[item.rubric_id] ??= { planned: 0, published: 0 });
    h.planned += 1;
    if (item.status === "published") h.published += 1;
  }
  const pastMidMonth = Number(today.slice(8)) > 15;

  return (
    <RubricsView
      projectId={projectId}
      rubrics={rubrics.data}
      channels={channels.data}
      health={health}
      monthLabel={month.label}
      pastMidMonth={pastMidMonth}
    />
  );
}

export default function RubricsPage({ params }: PageProps<"/projects/[projectId]/rubrics">) {
  return (
    <PageBody>
      <PageHeader title="Rubrics" description="Your recurring content series: what you post, why, where and how often." />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <Rubrics params={params} />
      </Suspense>
    </PageBody>
  );
}
