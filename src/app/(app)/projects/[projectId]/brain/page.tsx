import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DAILY_AI_LIMIT } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { AI_PHRASES } from "@/lib/ai/style";
import { createClient } from "@/lib/supabase/server";
import { BrainToolbar } from "./brain-tools";
import { BrandOnboarding } from "./brand-onboarding";
import { BrandSections } from "./brand-profile-form";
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

async function Brain({ params }: Pick<PageProps<"/projects/[projectId]/brain">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  // loadBrandContext is the single source for what the AI receives; its profile feeds the cards too.
  const [context, rulesRes] = await Promise.all([
    loadBrandContext(projectId),
    supabase
      .from("brand_rules")
      .select("id, kind, text, source, status, evidence, item_id, created_at")
      .eq("project_id", projectId)
      .in("status", ["active", "proposed"])
      .order("created_at", { ascending: true }),
  ]);
  if (rulesRes.error) throw new Error(rulesRes.error.message);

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
      {onboardingProposals.length > 0 ? <OnboardingRulesReview projectId={projectId} rules={onboardingProposals} /> : null}
      <ProposedRules projectId={projectId} rules={editProposals} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <BrandSections projectId={projectId} profile={profile} />
        <RulesList projectId={projectId} rules={active} />
      </div>
    </div>
  );
}

// Brand brain AI actions (onboarding, history) can run for a couple of minutes.
export const maxDuration = 300;

export default function BrainPage({ params }: PageProps<"/projects/[projectId]/brain">) {
  return (
    <PageBody>
      <PageHeader title="Brand brain" description="What Postbrain knows about your brand: who you are, who you talk to and the rules every draft follows." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Brain params={params} />
      </Suspense>
    </PageBody>
  );
}
