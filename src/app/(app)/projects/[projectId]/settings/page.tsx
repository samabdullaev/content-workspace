import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { SettingsView } from "./settings-view";

async function Settings({ params }: Pick<PageProps<"/projects/[projectId]/settings">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub ?? "";
  const [project, members, brand] = await Promise.all([
    supabase.from("projects").select("id, name, type").eq("id", projectId).single(),
    // Members can read the team (members_select) and their teammates' profiles (profiles_select).
    supabase
      .from("project_members")
      .select("user_id, role, created_at, profile:profiles!project_members_user_id_fkey(full_name)")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.from("brand_profiles").select("languages").eq("project_id", projectId).maybeSingle(),
  ]);
  if (project.error) throw new Error(project.error.message);
  if (members.error) throw new Error(members.error.message);
  if (brand.error) throw new Error(brand.error.message);

  const myRole = members.data.find((m) => m.user_id === userId)?.role ?? "reviewer";
  return (
    <SettingsView
      project={project.data}
      members={members.data.map((m) => ({ userId: m.user_id, role: m.role, name: m.profile?.full_name ?? null }))}
      languages={brand.data?.languages ?? []}
      userId={userId}
      myRole={myRole}
    />
  );
}

export default function SettingsPage({ params }: PageProps<"/projects/[projectId]/settings">) {
  return (
    <PageBody>
      <PageHeader title="Settings" description="The brand's name and type, who has access, and the danger zone." />
      <Suspense fallback={<Skeleton className="h-96 max-w-3xl rounded-2xl" />}>
        <Settings params={params} />
      </Suspense>
    </PageBody>
  );
}
