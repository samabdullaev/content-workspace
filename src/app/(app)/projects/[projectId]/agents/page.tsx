import { PageBody } from "@/components/app/page-header";
import { AgentsSection } from "@/app/(app)/account/sections";
import { loadSettingsBase } from "../settings/data";

// AI agents as its own page in the brand (sidebar → Automate), like Postaxis. The example prompts name this brand.
// API keys and webhooks stay in Settings → Integrations.
export default async function AgentsPage({ params }: PageProps<"/projects/[projectId]/agents">) {
  const { projectId } = await params;
  const { project } = await loadSettingsBase(projectId);
  return (
    <PageBody>
      <AgentsSection brandName={project.name} />
    </PageBody>
  );
}
