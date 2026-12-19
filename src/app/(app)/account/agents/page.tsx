import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { createClient } from "@/lib/supabase/server";
import { APP_URL } from "@/lib/telegram-bot";
import { AgentsView } from "./agents-view";

const RECENT_DELIVERIES = 40;

async function Agents() {
  const { brands, user, userId } = await loadWorkspace();
  const supabase = await createClient();
  // RLS + column grants: own keys only, never the hash; webhooks of brands you own or edit, never the secret.
  const [keys, webhooks, deliveries] = await Promise.all([
    supabase
      .from("api_keys")
      .select("id, name, prefix, scope, project_ids, last_used_at, revoked_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase.from("webhooks").select("id, project_id, url, events, active, created_at").order("created_at"),
    supabase
      .from("webhook_deliveries")
      .select("id, webhook_id, project_id, event, status, attempts, last_status_code, last_error, next_attempt_at, delivered_at, created_at")
      .order("created_at", { ascending: false })
      .limit(RECENT_DELIVERIES),
  ]);
  for (const res of [keys, webhooks, deliveries]) if (res.error) throw new Error(res.error.message);

  return (
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <SidebarToggle />
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">AI agents &amp; API</span>
        </div>
        <PageBody>
          <PageHeader
            title="AI agents & API"
            description="Let your own AI assistant (Claude Code, Cursor, Claude Desktop or any MCP client) plan, draft and schedule posts with your brand brain. Send events to Zapier, Make, n8n or your server."
          />
          <AgentsView
            mcpUrl={`${APP_URL}/api/mcp`}
            brands={brands.map((b) => ({ id: b.id, name: b.name, role: b.role }))}
            keys={keys.data!}
            webhooks={webhooks.data!}
            deliveries={deliveries.data!}
          />
        </PageBody>
      </SidebarInset>
    </SidebarProvider>
  );
}

function AgentsSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <Skeleton className="flex-1 rounded-xl" />
    </div>
  );
}

export default function AgentsPage() {
  return (
    <Suspense fallback={<AgentsSkeleton />}>
      <Agents />
    </Suspense>
  );
}
