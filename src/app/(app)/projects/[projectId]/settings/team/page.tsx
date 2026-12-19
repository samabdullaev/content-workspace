import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadSettingsBase } from "../data";
import { TeamSettings } from "../settings-view";

async function Team({ params }: Pick<PageProps<"/projects/[projectId]/settings/team">, "params">) {
  const { projectId } = await params;
  const { supabase, userId, project, myRole } = await loadSettingsBase(projectId);
  const now = new Date().toISOString();
  const [members, invites, reviewLinks] = await Promise.all([
    // Members can read the team (members_select) and their teammates' profiles (profiles_select).
    supabase
      .from("project_members")
      .select("user_id, role, created_at, profile:profiles!project_members_user_id_fkey(full_name)")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    // Owners only (RLS); other roles get an empty list. Token hashes are not readable at all.
    supabase
      .from("project_invites")
      .select("id, role, created_at, expires_at")
      .eq("project_id", projectId)
      .is("used_at", null)
      .is("revoked_at", null)
      .gt("expires_at", now)
      .order("created_at", { ascending: false }),
    // Owners and editors only (RLS).
    supabase
      .from("review_links")
      .select("id, item_id, period_start, period_end, created_at, expires_at, last_used_at, item:content_items(title)")
      .eq("project_id", projectId)
      .is("revoked_at", null)
      .gt("expires_at", now)
      .order("created_at", { ascending: false }),
  ]);
  if (members.error) throw new Error(members.error.message);
  if (invites.error) throw new Error(invites.error.message);
  if (reviewLinks.error) throw new Error(reviewLinks.error.message);

  return (
    <TeamSettings
      project={project}
      members={members.data.map((m) => ({ userId: m.user_id, role: m.role, name: m.profile?.full_name ?? null }))}
      userId={userId}
      myRole={myRole}
      invites={invites.data.map((i) => ({
        id: i.id,
        role: i.role === "editor" ? "editor" : "reviewer",
        createdAt: i.created_at,
        expiresAt: i.expires_at,
      }))}
      reviewLinks={reviewLinks.data.map((l) => ({
        id: l.id,
        itemTitle: l.item?.title ?? null,
        periodStart: l.period_start,
        periodEnd: l.period_end,
        createdAt: l.created_at,
        expiresAt: l.expires_at,
        lastUsedAt: l.last_used_at,
      }))}
    />
  );
}

export default function TeamSettingsPage({ params }: PageProps<"/projects/[projectId]/settings/team">) {
  return (
    <>
      <PageHeader title="Team" description="Who works on this brand, invites, and no-login review links for clients." />
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <Team params={params} />
      </Suspense>
    </>
  );
}
