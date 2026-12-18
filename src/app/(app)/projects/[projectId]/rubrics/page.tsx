import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function RubricsPage() {
  return (
    <PageBody>
      <PageHeader title="Rubrics" description="Recurring content series: what you post, why and how often." />
      <EmptyState title="No rubrics yet" text="Rubrics are your regular series, like meetup recaps or weekly tips. Postbrain plans the month from them." />
    </PageBody>
  );
}
