import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function BrainPage() {
  return (
    <PageBody>
      <PageHeader title="Brand brain" description="Who this brand is, who it talks to and the rules every draft follows." />
      <EmptyState title="Teach Postbrain this brand" text="Paste a few past posts or answer six questions. Postbrain drafts the brand brain and you edit it." />
    </PageBody>
  );
}
