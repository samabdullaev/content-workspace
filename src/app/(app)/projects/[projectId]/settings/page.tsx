import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export default function SettingsPage() {
  return (
    <PageBody>
      <PageHeader title="Settings" description="Project details and team." />
      <EmptyState title="Settings are coming soon" text="Rename the project, invite teammates and export the brand brain as a Claude Skill." />
    </PageBody>
  );
}
