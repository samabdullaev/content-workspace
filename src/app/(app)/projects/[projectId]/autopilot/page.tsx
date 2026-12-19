import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadAutopilotStatus } from "@/lib/autopilot/status";
import { formatBrandTime } from "@/lib/item-reason";
import { getT } from "@/lib/i18n/server";
import { loadSettingsBase } from "../settings/data";
import { AutopilotSection } from "../settings/settings-view";

async function Autopilot({ params }: Pick<PageProps<"/projects/[projectId]/autopilot">, "params">) {
  const { projectId } = await params;
  const [{ myRole }, autopilot, t] = await Promise.all([loadSettingsBase(projectId), loadAutopilotStatus(projectId), getT()]);
  return (
    <AutopilotSection
      projectId={projectId}
      canEdit={myRole === "owner" || myRole === "editor"}
      data={{
        enabled: autopilot.enabled,
        weeklyBudget: autopilot.weeklyBudget,
        everyDays: autopilot.everyDays,
        lastRunAt: autopilot.lastRunAt,
        lastRunLabel: autopilot.lastRunAt ? t("Ran {when}.", { when: formatBrandTime(autopilot.lastRunAt) }) : null,
        nextRunLabel: autopilot.nextRunAt ? formatBrandTime(autopilot.nextRunAt) : null,
        running: autopilot.running,
        onboarded: autopilot.onboarded,
        summary: autopilot.summary,
      }}
    />
  );
}

// Its own page in the brand (sidebar → Automate → Autopilot), like Postaxis; no longer inside the Settings hub.
export default function AutopilotPage({ params }: PageProps<"/projects/[projectId]/autopilot">) {
  return (
    <PageBody>
      <PageHeader title="Autopilot" description="What Postbrain does for this brand by itself, how much it may spend, and its last run." />
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <Autopilot params={params} />
      </Suspense>
    </PageBody>
  );
}
