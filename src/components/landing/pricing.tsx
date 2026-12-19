import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loadPlanTable } from "@/lib/data/credits";
import { PLANS, TOP_UPS_NOTE, planFeatures } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

export async function Pricing() {
  // Limits come from the database (public.plans), cached for hours: they change only with a migration.
  const { plans: limits, weights } = await loadPlanTable();
  const cost = (action: string) => weights.find((w) => w.action === action)?.credits ?? 1;
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading
        eyebrow="Pricing"
        title="Free while we're in beta"
        description="Everyone gets the Creator plan free during the beta. Credits pay for Postbrain's built-in AI; your own agent over MCP is unlimited on every plan."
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
                <h3 className="font-heading text-lg font-semibold">{plan.name}</h3>
                {plan.highlighted ? <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs text-white">Free during beta</span> : null}
              </div>
              <div>
                <span className="font-heading text-4xl font-semibold">${plan.priceUsd}</span>
                <span className="text-[15px] opacity-70"> / month</span>
                {plan.priceUzs ? <div className={cn("mt-1 text-[13px]", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{plan.priceUzs}</div> : null}
              </div>
              <p className={cn("text-sm leading-relaxed", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{plan.description}</p>
              <ul className="flex flex-col gap-2 text-sm">
                {planFeatures(plan, planLimits).map((feature) => (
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
                {plan.cta}
              </Button>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Three draft options use {cost("draft_options")} credit, planning a month {cost("plan_month")}, market research with web search{" "}
        {cost("market_research") + cost("market_research_web")}. {TOP_UPS_NOTE}
      </p>
    </section>
  );
}
