import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function PlanPage() {
  return (
    <PageBody>
      <PageHeader title="Plan" description="Your month of posts across every channel." />
      <EmptyState title="Nothing planned yet" text="Set up your brand brain and rubrics first. Then Postbrain proposes a month of ideas for you to accept." />
    </PageBody>
  );
}
