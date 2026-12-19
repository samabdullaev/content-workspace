import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { createClient } from "@/lib/supabase/server";
import { TelegramCard } from "./telegram-card";

async function Account() {
  const { brands, user, userId } = await loadWorkspace();
  const supabase = await createClient();
  // RLS: users read only their own link (telegram_links_own_select).
  const { data: link, error } = await supabase
    .from("telegram_links")
    .select("enabled, linked_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);

  return (
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <SidebarToggle />
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">Account</span>
        </div>
        <PageBody>
          <PageHeader title="Account" description={`Signed in as ${user.email || user.name}. Settings here are yours, across all brands.`} />
          <TelegramCard link={link ? { enabled: link.enabled, linkedAt: link.linked_at } : null} />
        </PageBody>
      </SidebarInset>
    </SidebarProvider>
  );
}

function AccountSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <Skeleton className="flex-1 rounded-xl" />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Account />
    </Suspense>
  );
}
