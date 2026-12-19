import { AppSidebar } from "@/components/app/app-sidebar";
import { SettingsFrame } from "@/components/app/settings-frame";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { getProjectShell } from "@/lib/data/projects";

type Search = Promise<Record<string, string | string[] | undefined>>;

/**
 * Account-level settings pages (Profile, Telegram, Plan & credits, Integrations) inside the one Settings hub.
 * ?brand=<id> keeps the brand you came from: its sidebar and the hub's Brand group. Only brands you belong to count.
 */
export async function AccountShell({ searchParams, children }: { searchParams: Search; children: React.ReactNode }) {
  const [{ brands, user }, search] = await Promise.all([loadWorkspace(), searchParams]);
  const requested = typeof search.brand === "string" ? search.brand : null;
  const brandId = requested && brands.some((b) => b.id === requested) ? requested : null;
  const shell = brandId ? await getProjectShell(brandId) : null;

  return (
    <SidebarProvider className="bg-frame">
      {shell ? <AppSidebar {...shell} /> : <AppSidebar project={null} projects={brands} user={user} />}
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <SidebarToggle />
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">Settings</span>
        </div>
        <SettingsFrame brandId={brandId}>{children}</SettingsFrame>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function AccountSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <Skeleton className="flex-1 rounded-xl" />
    </div>
  );
}
