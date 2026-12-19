import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { loadIntegrationBrands, loadWebhooks } from "../agents/data";
import { WebhooksPanel } from "../agents/webhooks-panel";

async function Webhooks() {
  const [{ brands }, { webhooks, deliveries }] = await Promise.all([loadIntegrationBrands(), loadWebhooks()]);
  return <WebhooksPanel brands={brands} webhooks={webhooks} deliveries={deliveries} />;
}

export default function WebhooksPage({ searchParams }: PageProps<"/account/webhooks">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader title="Webhooks" description="Send post and review events to Zapier, Make, n8n or your own server." />
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <Webhooks />
        </Suspense>
      </AccountShell>
    </Suspense>
  );
}
