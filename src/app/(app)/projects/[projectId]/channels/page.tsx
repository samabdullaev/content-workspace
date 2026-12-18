import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function ChannelsPage() {
  return (
    <PageBody>
      <PageHeader title="Channels" description="Where this brand publishes." />
      <EmptyState title="No channels yet" text="Connect a Telegram channel to publish directly. Add LinkedIn, Instagram, YouTube or X for copy-ready posts." />
    </PageBody>
  );
}
