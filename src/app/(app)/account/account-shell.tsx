import { AppSidebar } from "@/components/app/app-sidebar";
import { SettingsFrame } from "@/components/app/settings-frame";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";

/**
 * Account-level Settings with no brand open (reached from All brands): the all-brands sidebar and the Settings nav.
 * Rendered once by account/layout.tsx, so moving between these pages keeps it in place. Inside a brand the same
 * pages live under /projects/[id]/settings/* (see sections.tsx).
 */
export async function AccountChrome({ children }: { children: React.ReactNode }) {
  const { brands, user } = await loadWorkspace();
  return (
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <SidebarToggle />
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">Settings</span>
        </div>
        <SettingsFrame brandId={null}>{children}</SettingsFrame>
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
