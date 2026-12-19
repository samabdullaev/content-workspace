import Link from "next/link";
import { Button } from "@/components/ui/button";
import { autopilotLabel } from "@/lib/credits";
import { loadPlanTable } from "@/lib/data/credits";
import type { Locale } from "@/lib/i18n/config";
import { makeT, type T } from "@/lib/i18n/translate";
import { PLANS, TOP_UPS_NOTE, type Plan, type PlanLimitsView } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

// Same list as planFeatures() in src/lib/pricing.ts (limits first, then the plan's extras), written with t() so
// it can be translated: planFeatures() builds finished English sentences around the numbers.
function translatedFeatures(plan: Plan, limits: PlanLimitsView, t: T): string[] {
  return [
    t(limits.maxBrands === 1 ? "{count} brand" : "{count} brands", { count: limits.maxBrands }),
    t("{count} built-in AI credits / month", { count: limits.monthlyCredits.toLocaleString("en-US") }),
    t("Your own agent (MCP): unlimited"),
    limits.autopilotEveryDays === null
      ? t("No Autopilot")
      : t("Autopilot: {cadence}", { cadence: t(autopilotLabel(limits.autopilotEveryDays)).toLowerCase() }),
    ...plan.extras.map((extra) => t(extra)),
  ];
}

export async function Pricing({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  // Limits come from the database (public.plans), cached for hours: they change only with a migration.
  const { plans: limits, weights } = await loadPlanTable();
  const cost = (action: string) => weights.find((w) => w.action === action)?.credits ?? 1;
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading
        eyebrow={t("Pricing")}
        title={t("Free while we're in beta")}
        description={t(
          "Everyone gets the Creator plan free during the beta. Credits pay for Postbrain's built-in AI; your own agent over MCP is unlimited on every plan.",
        )}
      />
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const planLimits = limits.find((l) => l.id === plan.id);
          if (!planLimits) throw new Error(`Plan ${plan.id} is missing from public.plans`);
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col gap-4 rounded-[20px] p-6",
                plan.highlighted ? "bg-foreground text-white" : "border bg-card",
              )}
            >
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-lg font-semibold">{t(plan.name)}</h3>
                {plan.highlighted ? <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs text-white">{t("Free during beta")}</span> : null}
              </div>
              <div>
                <span className="font-heading text-4xl font-semibold">${plan.priceUsd}</span>
                <span className="text-[15px] opacity-70"> / {t("month")}</span>
                {plan.priceUzs ? <div className={cn("mt-1 text-[13px]", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{plan.priceUzs}</div> : null}
              </div>
              <p className={cn("text-sm leading-relaxed", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{t(plan.description)}</p>
              <ul className="flex flex-col gap-2 text-sm">
                {translatedFeatures(plan, planLimits, t).map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden="true" className="text-brand">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-auto"
                variant={plan.highlighted ? "secondary" : "outline"}
                nativeButton={false}
                render={<Link href={`/login?plan=${plan.id}`} />}
              >
                {t(plan.cta)}
              </Button>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {t("Three draft options use {draft} credit, planning a month {month}, market research with web search {research}.", {
          draft: cost("draft_options"),
          month: cost("plan_month"),
          research: cost("market_research") + cost("market_research_web"),
        })}{" "}
        {t(TOP_UPS_NOTE)}
      </p>
    </section>
  );
}
