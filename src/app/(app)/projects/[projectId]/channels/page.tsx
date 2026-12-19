import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { loadChannelImports } from "@/lib/history/data";
import { createClient } from "@/lib/supabase/server";
import { botAdminLink, getBot, verificationCode } from "@/lib/telegram";
import { ChannelsView } from "./channels-view";

async function Channels({ params }: Pick<PageProps<"/projects/[projectId]/channels">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const [channels, brand, scheduled, membership, slots] = await Promise.all([
    supabase
      .from("channels")
      .select("id, platform, name, handle, language, role, instructions, external_id")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.from("brand_profiles").select("languages").eq("project_id", projectId).maybeSingle(),
    // Scheduled posts per channel: removing a channel leaves them with nowhere to publish.
    supabase.from("content_items").select("channel_id").eq("project_id", projectId).eq("status", "scheduled").not("channel_id", "is", null),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", claims?.claims.sub ?? "").maybeSingle(),
    supabase.from("channel_slots").select("channel_id, weekday, at").eq("project_id", projectId),
  ]);
  if (channels.error) throw new Error(channels.error.message);
  if (brand.error) throw new Error(brand.error.message);
  if (scheduled.error) throw new Error(scheduled.error.message);
  if (membership.error) throw new Error(membership.error.message);
  if (slots.error) throw new Error(slots.error.message);
  const slotsByChannel: Record<string, { weekday: number; at: string }[]> = {};
  for (const s of slots.data) (slotsByChannel[s.channel_id] ??= []).push({ weekday: s.weekday, at: s.at.slice(0, 5) });

  const [bot, imports] = await Promise.all([getBot(), loadChannelImports(projectId)]);
  const codes = Object.fromEntries(channels.data.filter((c) => c.platform === "telegram").map((c) => [c.id, verificationCode(c.id)]));
  const scheduledCounts: Record<string, number> = {};
  for (const item of scheduled.data) if (item.channel_id) scheduledCounts[item.channel_id] = (scheduledCounts[item.channel_id] ?? 0) + 1;

  return (
    <ChannelsView
      projectId={projectId}
      channels={channels.data}
      botUsername={bot.username}
      botAdminUrl={botAdminLink(bot.username)}
      codes={codes}
      defaultLanguage={brand.data?.languages[0] ?? "en"}
      scheduledCounts={scheduledCounts}
      slotsByChannel={slotsByChannel}
      imports={imports}
      canEdit={membership.data?.role === "owner" || membership.data?.role === "editor"}
    />
  );
}

export default function ChannelsPage({ params }: PageProps<"/projects/[projectId]/channels">) {
  return (
    <PageBody>
      <SectionTabs section="brand" active="channels" />
      <PageHeader
        title="Channels"
        description="Where you post. Postbrain publishes to Telegram for you; for other apps it gives you text ready to paste."
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <Channels params={params} />
      </Suspense>
    </PageBody>
  );
}

// "Import history" runs in the background after the action responds (after()), up to this limit.
export const maxDuration = 300;
