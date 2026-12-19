import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { TPageHeader } from "@/components/i18n/translated-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadLatestBrief } from "@/lib/research/brief";
import { createClient } from "@/lib/supabase/server";
import { MarketPanel } from "./market-panel";
import { PlanOpportunities } from "../plan/autopilot";

// Insights → Market: the latest market brief in full. Pillar suggestions and month plans read it.

async function Market({ params }: Pick<PageProps<"/projects/[projectId]/market">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const [brief, membership] = await Promise.all([
    loadLatestBrief(projectId),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", claims?.claims.sub ?? "").maybeSingle(),
  ]);
  if (membership.error) throw new Error(membership.error.message);
  const canEdit = membership.data?.role === "owner" || membership.data?.role === "editor";
  return <MarketPanel projectId={projectId} row={brief} canEdit={canEdit} />;
}

// Market research runs for up to ~2 minutes.
export const maxDuration = 300;

export default function MarketPage({ params }: PageProps<"/projects/[projectId]/market">) {
  return (
    <PageBody>
      <TPageHeader title="Market" description="What works in your niche: audience, competitors and pillars, with the sources behind them." />
      {/* Autopilot's weekly scan (news, events, holidays, trends): moved here from the Calendar (19 Dec). */}
      <Suspense fallback={null}>
        <PlanOpportunities params={params} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Market params={params} />
      </Suspense>
    </PageBody>
  );
}
