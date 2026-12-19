import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { loadMyPlan, loadPlanTable, loadUsageThisMonth } from "@/lib/data/credits";
import { createClient } from "@/lib/supabase/server";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { CreditWeights, CurrentPlan, PlanTable, UsageThisMonth } from "./plan-sections";

// Settings → Plan & credits: the user's plan, this month's credits by action, all plans, credit weights.

async function PlanAndCredits() {
  const { userId } = await loadWorkspace();
  const supabase = await createClient();
  const plan = await loadMyPlan(supabase);
  const [usage, table] = await Promise.all([loadUsageThisMonth(supabase, userId, plan.resets_at), loadPlanTable()]);
  return (
    <>
      <CurrentPlan plan={plan} />
      <UsageThisMonth usage={usage} />
      <PlanTable current={plan.plan} plans={table.plans} />
      <CreditWeights weights={table.weights} />
    </>
  );
}

export default function PlanPage({ searchParams }: PageProps<"/account/plan">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader
          title="Plan & credits"
          description="Credits pay for Postbrain's built-in AI and reset on the 1st of each month. Your own agent over MCP is unlimited."
        />
        <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
          <PlanAndCredits />
        </Suspense>
      </AccountShell>
    </Suspense>
  );
}
