import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { TPageHeader } from "@/components/i18n/translated-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DAILY_AI_LIMIT } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { AI_PHRASES } from "@/lib/ai/style";
import type { Locale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { BrainToolbar } from "./brain-tools";
import { BrandOnboarding } from "./brand-onboarding";
import { BrandSections } from "./brand-profile-form";
import { ProposedRules, RulesList } from "./rules-list";
import { OnboardingRulesReview } from "./rules-review";

// "Updated 2h ago" from brand_profiles.updated_at (set by the set_updated_at trigger).
function updatedLabel(iso: string, locale: Locale): string {
  const now = Date.now();
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  if (locale !== "en") {
    // Uzbek reads "5 daqiqa oldin yangilandi", so the whole phrase is one string.
    const t = makeT(locale);
    if (minutes < 1) return t("Updated just now");
    if (minutes < 60) return t("Updated {count} minutes ago", { count: minutes });
    if (hours < 24) return t("Updated {count} hours ago", { count: hours });
    return days === 1 ? t("Updated yesterday") : t("Updated {count} days ago", { count: days });
  }
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${rtf.format(-minutes, "minute")}`;
  if (hours < 24) return `Updated ${rtf.format(-hours, "hour")}`;
  return `Updated ${rtf.format(-days, "day")}`;
}

async function Brain({ params }: Pick<PageProps<"/projects/[projectId]/brain">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  // loadBrandContext is the single source for what the AI receives; its profile feeds the cards too.
  const [context, rulesRes, locale] = await Promise.all([
    loadBrandContext(projectId),
    supabase
      .from("brand_rules")
      .select("id, kind, text, source, status, evidence, item_id, created_at")
      .eq("project_id", projectId)
      .in("status", ["active", "proposed"])
      .order("created_at", { ascending: true }),
    getLocale(),
  ]);
  if (rulesRes.error) throw new Error(rulesRes.error.message);

  const { profile } = context;
  if (!context.onboarded) return <BrandOnboarding projectId={projectId} />;

  const rules = rulesRes.data;
  const onboardingProposals = rules.filter((r) => r.status === "proposed" && r.source === "onboarding");
  const editProposals = rules.filter((r) => r.status === "proposed" && r.source !== "onboarding");
  const active = rules.filter((r) => r.status === "active");
  // A public channel Postbrain can read posts from, for voice samples (Telegram, or YouTube by its link).
  const readable = context.channels.find((c) => (c.platform === "telegram" || c.platform === "youtube") && c.handle);

  return (
    <div className="flex flex-col gap-5">
      <BrainToolbar
        projectId={projectId}
        updatedLabel={updatedLabel(profile.updated_at, locale)}
        contextText={context.text}
        aiPhrases={AI_PHRASES.map((p) => p.phrase)}
        languages={profile.languages}
        dailyLimit={DAILY_AI_LIMIT}
      />
      {onboardingProposals.length > 0 ? <OnboardingRulesReview projectId={projectId} rules={onboardingProposals} /> : null}
      <ProposedRules projectId={projectId} rules={editProposals} />
      {/* One column: voice, the brand's own posts, the rules every draft follows, then the rest of the brain. */}
      <BrandSections
        projectId={projectId}
        profile={profile}
        readableChannel={readable ? { id: readable.id, handle: readable.handle! } : null}
        rules={<RulesList projectId={projectId} rules={active} />}
      />
    </div>
  );
}

// Brand brain AI actions (onboarding, history) can run for a couple of minutes.
export const maxDuration = 300;

export default function BrainPage({ params }: PageProps<"/projects/[projectId]/brain">) {
  return (
    <PageBody>
      <TPageHeader title="Brand brain" description="What Postbrain knows about your brand: who you are, who you talk to and the rules every draft follows." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Brain params={params} />
      </Suspense>
    </PageBody>
  );
}
