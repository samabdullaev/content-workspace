import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageBody } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";
import { Journey } from "./journey";
import { loadSetupState, parseStep, resumeStep, stepDone } from "./state";

async function Start({ params, searchParams }: PageProps<"/projects/[projectId]/start">) {
  const [{ projectId }, search] = await Promise.all([params, searchParams]);
  const state = await loadSetupState(projectId, typeof search.item === "string" ? search.item : null);

  if (!state.canEdit) {
    const t = await getT();
    return (
      <EmptyState
        title={t("Setup is for owners and editors")}
        text={t("You can review and approve posts in this brand, but setting it up is done by its owner or an editor.")}
        action={
          <Button variant="outline" nativeButton={false} render={<Link href={`/projects/${projectId}/plan`} />}>
            {t("Open Calendar")}
          </Button>
        }
      />
    );
  }

  const step = parseStep(search.step) ?? resumeStep(state);
  return <Journey state={state} step={step} done={stepDone(state)} />;
}

function StartSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <Skeleton className="hidden h-96 rounded-2xl lg:block" />
      <Skeleton className="h-[28rem] rounded-2xl" />
    </div>
  );
}

// Server actions on this page include market research, which runs for up to ~2 minutes.
export const maxDuration = 300;

export default function StartPage(props: PageProps<"/projects/[projectId]/start">) {
  return (
    <PageBody>
      <Suspense fallback={<StartSkeleton />}>
        <Start {...props} />
      </Suspense>
    </PageBody>
  );
}
