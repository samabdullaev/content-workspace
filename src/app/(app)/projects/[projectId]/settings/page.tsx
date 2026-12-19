import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadAutopilotStatus } from "@/lib/autopilot/status";
import { formatBrandTime } from "@/lib/item-reason";
import { createClient } from "@/lib/supabase/server";
import { SettingsView } from "./settings-view";

async function Settings({ params }: Pick<PageProps<"/projects/[projectId]/settings">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub ?? "";
  const now = new Date().toISOString();
  const [project, members, brand, invites, reviewLinks, autopilot] = await Promise.all([
    supabase.from("projects").select("id, name, type, industry").eq("id", projectId).single(),
    // Members can read the team (members_select) and their teammates' profiles (profiles_select).
    supabase
      .from("project_members")
      .select("user_id, role, created_at, profile:profiles!project_members_user_id_fkey(full_name)")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase.from("brand_profiles").select("languages").eq("project_id", projectId).maybeSingle(),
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
    loadAutopilotStatus(projectId),
  ]);
  if (project.error) throw new Error(project.error.message);
  if (members.error) throw new Error(members.error.message);
  if (brand.error) throw new Error(brand.error.message);
  if (invites.error) throw new Error(invites.error.message);
  if (reviewLinks.error) throw new Error(reviewLinks.error.message);

  const myRole = members.data.find((m) => m.user_id === userId)?.role ?? "reviewer";
  return (
    <SettingsView
      project={project.data}
      members={members.data.map((m) => ({ userId: m.user_id, role: m.role, name: m.profile?.full_name ?? null }))}
      languages={brand.data?.languages ?? []}
      userId={userId}
      myRole={myRole}
      invites={invites.data.map((i) => ({
        id: i.id,
        role: i.role === "editor" ? "editor" : "reviewer",
        createdAt: i.created_at,
        expiresAt: i.expires_at,
      }))}
      autopilot={{
        enabled: autopilot.enabled,
        weeklyBudget: autopilot.weeklyBudget,
        everyDays: autopilot.everyDays,
        lastRunAt: autopilot.lastRunAt,
        lastRunLabel: autopilot.lastRunAt ? `Ran ${formatBrandTime(autopilot.lastRunAt)}.` : null,
        nextRunLabel: autopilot.nextRunAt ? formatBrandTime(autopilot.nextRunAt) : null,
        running: autopilot.running,
        onboarded: autopilot.onboarded,
        summary: autopilot.summary,
      }}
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

export default function SettingsPage({ params }: PageProps<"/projects/[projectId]/settings">) {
  return (
    <PageBody>
      <PageHeader title="Settings" description="The brand's name and type, who has access, Autopilot, review links, and the danger zone." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Settings params={params} />
      </Suspense>
    </PageBody>
  );
}
