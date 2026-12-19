import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_URL } from "@/lib/telegram-bot";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { KeysView } from "../agents/agents-view";
import { loadIntegrationBrands, loadKeys } from "../agents/data";

async function Keys() {
  const { userId, brands } = await loadIntegrationBrands();
  const keys = await loadKeys(userId);
  return <KeysView mcpUrl={`${APP_URL}/api/mcp`} brands={brands} keys={keys} />;
}

export default function KeysPage({ searchParams }: PageProps<"/account/keys">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader title="API keys" description="Keys let your AI assistant or your own code act as you, on the brands you choose." />
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <Keys />
        </Suspense>
      </AccountShell>
    </Suspense>
  );
}
