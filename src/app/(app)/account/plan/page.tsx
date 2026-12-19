import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { loadMyPlan, loadPlanTable, loadUsageThisMonth } from "@/lib/data/credits";
import { createClient } from "@/lib/supabase/server";
import { CreditWeights, CurrentPlan, PlanTable, UsageThisMonth } from "./plan-sections";

// Account → Plan & credits: the user's plan, this month's credits by action, all plans, credit weights.

async function PlanAndCredits() {
  const { brands, user, userId } = await loadWorkspace();
  const supabase = await createClient();
  const plan = await loadMyPlan(supabase);
  const [usage, table] = await Promise.all([loadUsageThisMonth(supabase, userId, plan.resets_at), loadPlanTable()]);

  return (
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <SidebarToggle />
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">Plan &amp; credits</span>
        </div>
        <PageBody>
          <PageHeader
            title="Plan & credits"
            description="Credits pay for Postbrain's built-in AI and reset on the 1st of each month. Your own agent over MCP is unlimited."
          />
          <CurrentPlan plan={plan} />
          <UsageThisMonth usage={usage} />
          <PlanTable current={plan.plan} plans={table.plans} />
          <CreditWeights weights={table.weights} />
        </PageBody>
      </SidebarInset>
    </SidebarProvider>
  );
}

function PlanSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <Skeleton className="flex-1 rounded-xl" />
    </div>
  );
}

export default function PlanPage() {
  return (
    <Suspense fallback={<PlanSkeleton />}>
      <PlanAndCredits />
    </Suspense>
  );
}
