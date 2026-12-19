import { redirect } from "next/navigation";

// Moved out of the Settings hub to its own page (/projects/[id]/autopilot); old links still work.
export default async function Page({ params }: PageProps<"/projects/[projectId]/settings/autopilot">) {
  const { projectId } = await params;
  redirect(`/projects/${projectId}/autopilot`);
}
