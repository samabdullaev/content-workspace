import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading
        eyebrow="Pricing"
        title="Free while we're in beta"
        description="Reserve a founding-member price now. It stays yours when paid plans launch."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              "flex flex-col gap-4 rounded-[20px] p-6",
              plan.highlighted ? "bg-foreground text-white" : "border bg-card",
            )}
          >
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-lg font-semibold">{plan.name}</h3>
              {plan.highlighted ? <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs text-white">Founding price</span> : null}
            </div>
            <div>
              <span className="font-heading text-4xl font-semibold">${plan.priceUsd}</span>
              <span className="text-[15px] opacity-70"> / month</span>
              {plan.priceUzs ? <div className={cn("mt-1 text-[13px]", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{plan.priceUzs}</div> : null}
            </div>
            <p className={cn("text-sm leading-relaxed", plan.highlighted ? "text-[#cfcbc4]" : "text-muted-foreground")}>{plan.description}</p>
            <ul className="flex flex-col gap-2 text-sm">
              {plan.features.map((feature) => (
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
        ))}
      </div>
    </section>
  );
}
