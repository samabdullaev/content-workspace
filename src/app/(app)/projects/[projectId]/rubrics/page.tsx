import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { RubricsView } from "./rubrics-view";

async function Rubrics({ params }: Pick<PageProps<"/projects/[projectId]/rubrics">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const [rubrics, channels] = await Promise.all([
    supabase
      .from("rubrics")
      .select("id, name, goal, format, per_month, description, channel_id, color")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId).order("created_at"),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (channels.error) throw new Error(channels.error.message);
  return <RubricsView projectId={projectId} rubrics={rubrics.data} channels={channels.data} />;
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
