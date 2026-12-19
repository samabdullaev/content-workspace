import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { DAILY_AI_LIMIT } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { AI_PHRASES } from "@/lib/ai/style";
import { loadLatestBrief } from "@/lib/research/brief";
import { createClient } from "@/lib/supabase/server";
import { BrainTabs } from "./brain-tabs";
import { BrainToolbar } from "./brain-tools";
import { BrandOnboarding } from "./brand-onboarding";
import { BrandSections } from "./brand-profile-form";
import { MarketPanel } from "./market-panel";
import { ProposedRules, RulesList } from "./rules-list";
import { OnboardingRulesReview } from "./rules-review";

// "Updated 2h ago" from brand_profiles.updated_at (set by the set_updated_at trigger).
function updatedLabel(iso: string): string {
  const now = Date.now();
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${rtf.format(-minutes, "minute")}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Updated ${rtf.format(-hours, "hour")}`;
  return `Updated ${rtf.format(-Math.round(hours / 24), "day")}`;
}

async function Brain({ params, searchParams }: PageProps<"/projects/[projectId]/brain">) {
  const [{ projectId }, search] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  // loadBrandContext is the single source for what the AI receives; its profile feeds the cards too.
  const [context, rulesRes, brief, membership] = await Promise.all([
    loadBrandContext(projectId),
    supabase
      .from("brand_rules")
      .select("id, kind, text, source, status, evidence, item_id, created_at")
      .eq("project_id", projectId)
      .in("status", ["active", "proposed"])
      .order("created_at", { ascending: true }),
    loadLatestBrief(projectId),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", claims?.claims.sub ?? "").maybeSingle(),
  ]);
  if (rulesRes.error) throw new Error(rulesRes.error.message);
  if (membership.error) throw new Error(membership.error.message);
  const canEdit = membership.data?.role === "owner" || membership.data?.role === "editor";

  const { profile } = context;
  if (!context.onboarded) return <BrandOnboarding projectId={projectId} />;

  const rules = rulesRes.data;
  const onboardingProposals = rules.filter((r) => r.status === "proposed" && r.source === "onboarding");
  const editProposals = rules.filter((r) => r.status === "proposed" && r.source !== "onboarding");
  const active = rules.filter((r) => r.status === "active");

  return (
    <div className="flex flex-col gap-5">
      <BrainToolbar
        projectId={projectId}
        updatedLabel={updatedLabel(profile.updated_at)}
        contextText={context.text}
        aiPhrases={AI_PHRASES.map((p) => p.phrase)}
        languages={profile.languages}
        dailyLimit={DAILY_AI_LIMIT}
      />
      <BrainTabs
        initial={search.tab === "market" ? "market" : "brand"}
        brand={
          <div className="flex flex-col gap-5">
            {onboardingProposals.length > 0 ? <OnboardingRulesReview projectId={projectId} rules={onboardingProposals} /> : null}
            <ProposedRules projectId={projectId} rules={editProposals} />
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
              <BrandSections projectId={projectId} profile={profile} />
              <RulesList projectId={projectId} rules={active} />
            </div>
          </div>
        }
        market={<MarketPanel projectId={projectId} row={brief} canEdit={canEdit} />}
      />
    </div>
  );
}

// Server actions on this page include market research, which runs for up to ~2 minutes.
export const maxDuration = 300;

export default function BrainPage({ params, searchParams }: PageProps<"/projects/[projectId]/brain">) {
  return (
    <PageBody>
      <SectionTabs section="brand" active="brain" />
      <PageHeader title="Brand brain" description="What Postbrain knows about your brand: who you are, who you talk to and the rules every draft follows." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Brain params={params} searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}
