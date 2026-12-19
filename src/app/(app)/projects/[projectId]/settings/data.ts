import "server-only";
import { createClient } from "@/lib/supabase/server";

/** What every brand settings page needs: the brand and your role on it. */
export async function loadSettingsBase(projectId: string) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub ?? "";
  const [project, membership] = await Promise.all([
    supabase.from("projects").select("id, name, type, industry").eq("id", projectId).single(),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
  ]);
  if (project.error) throw new Error(project.error.message);
  if (membership.error) throw new Error(membership.error.message);
  return { supabase, userId, project: project.data, myRole: membership.data?.role ?? ("reviewer" as const) };
}
