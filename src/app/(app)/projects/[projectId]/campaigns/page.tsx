import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function CampaignsPage() {
  return (
    <PageBody>
      <PageHeader title="Campaigns" description="Events and launches, each with its chain of posts." />
      <EmptyState title="No campaigns yet" text="Add a meetup or a launch date and Postbrain plans the announce, reminders, live post and recap around it." />
    </PageBody>
  );
}
