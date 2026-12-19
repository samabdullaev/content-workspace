import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { getProjectShell } from "@/lib/data/projects";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { getLocale } from "@/lib/i18n/server";

async function Shell({ params, children }: { params: LayoutProps<"/projects/[projectId]">["params"]; children: React.ReactNode }) {
  const { projectId } = await params;
  const [shell, locale] = await Promise.all([getProjectShell(projectId), getLocale()]);

  return (
    <I18nProvider locale={locale}>
    <SidebarProvider className="bg-frame">
      <AppSidebar {...shell} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="min-w-0 flex-1 truncate font-semibold">{shell.project.name}</span>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
    </I18nProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <Skeleton className="flex-1 rounded-xl" />
    </div>
  );
}

export default function ProjectLayout({ params, children }: LayoutProps<"/projects/[projectId]">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell params={params}>{children}</Shell>
    </Suspense>
  );
}
