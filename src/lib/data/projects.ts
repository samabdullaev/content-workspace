import "server-only";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadSetupProgress } from "./setup-progress";

// Everything the project shell needs. RLS limits rows to projects the user is a member of,
// so a project that isn't theirs simply isn't found.
export async function getProjectShell(projectId: string) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect(`/login?next=/projects/${projectId}`);

  const [projectRes, projectsRes, profileRes, setup, memberRes] = await Promise.all([
    supabase.from("projects").select("id, name, type").eq("id", projectId).maybeSingle(),
    supabase.from("projects").select("id, name, type").order("created_at", { ascending: true }),
    supabase.from("profiles").select("full_name").eq("id", userId).single(),
    loadSetupProgress(projectId, userId),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
  ]);

  if (projectRes.error) throw new Error(projectRes.error.message);
  if (projectsRes.error) throw new Error(projectsRes.error.message);
  if (profileRes.error) throw new Error(profileRes.error.message);
  if (memberRes.error) throw new Error(memberRes.error.message);
  if (!projectRes.data) notFound();

  return {
    project: projectRes.data,
    projects: projectsRes.data,
    /** "Finish setup · 3/6" in the sidebar; null once setup is done or for reviewers. */
    setup,
    /** Your role on this brand; reviewers don't get the New post button. */
    role: memberRes.data?.role ?? null,
    user: { name: profileRes.data.full_name ?? "You", email: (claims?.claims.email as string | undefined) ?? "" },
  };
}

export type ProjectShell = Awaited<ReturnType<typeof getProjectShell>>;
