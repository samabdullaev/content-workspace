import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { CampaignsView, type CampaignWithItems } from "./campaigns-view";

async function Campaigns({ params }: Pick<PageProps<"/projects/[projectId]/campaigns">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("campaigns")
    .select("id, name, type, starts_at, details, status, items:content_items(id, title, raw_input, planned_for, status, is_suggestion)")
    .eq("project_id", projectId)
    .order("starts_at", { ascending: true });
  if (error) throw new Error(error.message);
  const campaigns: CampaignWithItems[] = data.map((c) => ({
    ...c,
    items: [...c.items].sort((a, b) => (a.planned_for ?? "").localeCompare(b.planned_for ?? "")),
  }));
  return <CampaignsView projectId={projectId} campaigns={campaigns} today={brandToday()} />;
}

export default function CampaignsPage({ params }: PageProps<"/projects/[projectId]/campaigns">) {
  return (
    <PageBody>
      <SectionTabs section="calendar" active="campaigns" />
      <PageHeader title="Campaigns" description="Got an event or launch coming? Postbrain plans the posts before, on and after the day." />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <Campaigns params={params} />
      </Suspense>
    </PageBody>
  );
}
