import { AgentsSection } from "@/app/(app)/account/sections";
import { loadSettingsBase } from "../data";

// Settings → AI agents inside a brand: same page as /account/agents, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place. The example prompts name this brand.
export default async function Page({ params }: PageProps<"/projects/[projectId]/settings/agents">) {
  const { projectId } = await params;
  const { project } = await loadSettingsBase(projectId);
  return <AgentsSection brandName={project.name} />;
}
