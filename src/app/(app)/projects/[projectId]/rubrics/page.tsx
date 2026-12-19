import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { briefDateLabel } from "@/lib/research/brief-date";
import { monthBounds } from "./month";
import { RubricsView, type RubricHealth } from "./rubrics-view";

async function Rubrics({ params }: Pick<PageProps<"/projects/[projectId]/rubrics">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const today = brandToday();
  const month = monthBounds(today);
  const [rubrics, channels, items, brief] = await Promise.all([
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
    // "Suggest" reads the latest market brief through the brand context; the date tells the user.
    supabase.from("market_briefs").select("created_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (channels.error) throw new Error(channels.error.message);
  if (items.error) throw new Error(items.error.message);
  if (brief.error) throw new Error(brief.error.message);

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
      marketBriefDate={brief.data ? briefDateLabel(brief.data.created_at) : null}
    />
  );
}

export default function RubricsPage({ params }: PageProps<"/projects/[projectId]/rubrics">) {
  return (
    <PageBody>
      <SectionTabs section="brand" active="rubrics" />
      <PageHeader title="Pillars" description="The few topics you post about again and again, and how often. Your monthly plan is built from them." />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <Rubrics params={params} />
      </Suspense>
    </PageBody>
  );
}
