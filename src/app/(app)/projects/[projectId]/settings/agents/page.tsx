import { redirect } from "next/navigation";

// Moved out of the Settings hub to its own page (/projects/[id]/agents); old links still work.
export default async function Page({ params }: PageProps<"/projects/[projectId]/settings/agents">) {
  const { projectId } = await params;
  redirect(`/projects/${projectId}/agents`);
}
