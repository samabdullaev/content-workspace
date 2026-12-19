import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { createClient } from "@/lib/supabase/server";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { TelegramCard } from "../telegram-card";

async function Telegram() {
  const { userId } = await loadWorkspace();
  const supabase = await createClient();
  // RLS: users read only their own link (telegram_links_own_select).
  const { data: link, error } = await supabase.from("telegram_links").select("enabled, linked_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return <TelegramCard link={link ? { enabled: link.enabled, linkedAt: link.linked_at } : null} />;
}

export default function TelegramPage({ searchParams }: PageProps<"/account/telegram">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader title="Telegram notifications" description="Connect Postbrain's bot to your own Telegram. This is yours, across all brands." />
        <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
          <Telegram />
        </Suspense>
      </AccountShell>
    </Suspense>
  );
}
