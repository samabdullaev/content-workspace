import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { getMe, verificationCode } from "@/lib/telegram";
import { ChannelsView } from "./channels-view";

async function Channels({ params }: Pick<PageProps<"/projects/[projectId]/channels">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("channels")
    .select("id, platform, name, handle, language, role, external_id")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  const bot = await getMe();
  const codes = Object.fromEntries(data.filter((c) => c.platform === "telegram").map((c) => [c.id, verificationCode(c.id)]));
  return <ChannelsView projectId={projectId} channels={data} botUsername={bot.username} codes={codes} />;
}

export default function ChannelsPage({ params }: PageProps<"/projects/[projectId]/channels">) {
  return (
    <PageBody>
      <PageHeader
        title="Channels"
        description="Where this brand publishes. Telegram posts directly; other platforms get copy-ready text."
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <Channels params={params} />
      </Suspense>
    </PageBody>
  );
}
