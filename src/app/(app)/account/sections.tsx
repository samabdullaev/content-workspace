import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { loadMyPlan, loadPlanTable, loadUsageThisMonth } from "@/lib/data/credits";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { APP_URL } from "@/lib/telegram-bot";
import { ConnectPanel, KeysView } from "./agents/agents-view";
import { loadIntegrationBrands, loadKeys, loadWebhooks } from "./agents/data";
import { WebhooksPanel } from "./agents/webhooks-panel";
import { CreditWeights, CurrentPlan, PlanTable, UsageThisMonth } from "./plan/plan-sections";
import { ProfileForm } from "./profile/profile-form";
import { TelegramCard } from "./telegram-card";

// The account-level Settings pages (yours, across all brands). Each one is rendered at two addresses:
// /account/<section> (no brand open) and /projects/[id]/settings/<section> (inside a brand), so moving between
// Settings pages keeps the layout, sidebar and Settings nav in place instead of rebuilding them on every click.

async function Profile() {
  const { userId, user } = await loadWorkspace();
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("full_name").eq("id", userId).single();
  if (error) throw new Error(error.message);
  return <ProfileForm name={data.full_name ?? ""} email={user.email} />;
}

export function ProfileSection() {
  return (
    <>
      <PageHeader title="Profile" description="Settings here are yours, across all brands." />
      <Suspense fallback={<Skeleton className="h-56 rounded-2xl" />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Telegram() {
  const { userId } = await loadWorkspace();
  const supabase = await createClient();
  // RLS: users read only their own link (telegram_links_own_select).
  const { data: link, error } = await supabase.from("telegram_links").select("enabled, linked_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return <TelegramCard link={link ? { enabled: link.enabled, linkedAt: link.linked_at } : null} />;
}

export function TelegramSection() {
  return (
    <>
      <PageHeader title="Telegram notifications" description="Connect Postbrain's bot to your own Telegram. This is yours, across all brands." />
      <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
        <Telegram />
      </Suspense>
    </>
  );
}

// Plan & credits: the user's plan, this month's credits by action, all plans, credit weights.
async function PlanAndCredits() {
  const { userId } = await loadWorkspace();
  const supabase = await createClient();
  const plan = await loadMyPlan(supabase);
  const [usage, table, t] = await Promise.all([loadUsageThisMonth(supabase, userId, plan.resets_at), loadPlanTable(), getT()]);
  return (
    <>
      <CurrentPlan plan={plan} t={t} />
      <UsageThisMonth usage={usage} t={t} />
      <PlanTable current={plan.plan} plans={table.plans} t={t} />
      <CreditWeights weights={table.weights} t={t} />
    </>
  );
}

export function PlanSection() {
  return (
    <>
      <PageHeader
        title="Plan & credits"
        description="Credits pay for Postbrain's built-in AI and reset on the 1st of each month. Your own agent over MCP is unlimited."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <PlanAndCredits />
      </Suspense>
    </>
  );
}

/** brandName: the open brand, so the example prompts name it (none under /account). */
export function AgentsSection({ brandName = null }: { brandName?: string | null } = {}) {
  return (
    <>
      <PageHeader
        title="AI agents"
        description="Let your own AI assistant (Claude Code, Cursor, Claude Desktop or any MCP client) plan, draft and schedule posts with your brand brain."
      />
      <ConnectPanel mcpUrl={`${APP_URL}/api/mcp`} freshKey={null} brandName={brandName} />
    </>
  );
}

async function Keys() {
  const { userId, brands } = await loadIntegrationBrands();
  const keys = await loadKeys(userId);
  return <KeysView mcpUrl={`${APP_URL}/api/mcp`} brands={brands} keys={keys} />;
}

export function KeysSection() {
  return (
    <>
      <PageHeader title="API keys" description="Keys let your AI assistant or your own code act as you, on the brands you choose." />
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <Keys />
      </Suspense>
    </>
  );
}

async function Webhooks() {
  const [{ brands }, { webhooks, deliveries }] = await Promise.all([loadIntegrationBrands(), loadWebhooks()]);
  return <WebhooksPanel brands={brands} webhooks={webhooks} deliveries={deliveries} />;
}

export function WebhooksSection() {
  return (
    <>
      <PageHeader title="Webhooks" description="Send post and review events to Zapier, Make, n8n or your own server." />
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <Webhooks />
      </Suspense>
    </>
  );
}
