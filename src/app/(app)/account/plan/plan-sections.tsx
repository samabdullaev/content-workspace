import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { actionLabel, autopilotLabel, formatDay, formatResetDay, inBeta, type MyPlan, type PlanId, type UsageByAction } from "@/lib/credits";
import type { CreditWeight, PlanLimits } from "@/lib/data/credits";
import { PLANS, TOP_UPS_NOTE, planFeatures } from "@/lib/pricing";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";

function planName(id: PlanId) {
  return PLANS.find((p) => p.id === id)?.name ?? id;
}

// Server components: the page passes `t` (getT) down, since these render inside a dynamic Suspense boundary.

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

export function CurrentPlan({ plan, t }: { plan: MyPlan; t: T }) {
  const left = Math.max(plan.monthly_credits - plan.credits_used, 0);
  const share = plan.monthly_credits > 0 ? left / plan.monthly_credits : 0;
  const beta = inBeta(plan);
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {t("{plan} plan", { plan: t(planName(plan.plan)) })}
          {beta ? <Badge variant="secondary">{t("Free during beta")}</Badge> : null}
        </CardTitle>
        <CardDescription>
          {beta && plan.beta_until
            ? t("Free during beta: {plan} plan, until {date}. No card needed.", { plan: t(planName(plan.plan)), date: formatDay(plan.beta_until) })
            : t("Paid plans aren't on sale yet.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            <span className="font-heading text-2xl font-semibold">{left}</span>
            <span className="text-muted-foreground">
              {" "}
              {t("of {total} credits left · resets {date}", { total: plan.monthly_credits, date: formatResetDay(plan.resets_at) })}
            </span>
          </p>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-label={t("Credits left this month")}
            aria-valuemin={0}
            aria-valuemax={plan.monthly_credits}
            aria-valuenow={left}
          >
            <div className={cn("h-full rounded-full", share <= 0.1 ? "bg-destructive" : "bg-brand")} style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <Fact label={t("Brands you own")} value={t("{count} of {total}", { count: plan.brands_owned, total: plan.max_brands })} />
          <Fact label={t("Autopilot")} value={t(autopilotLabel(plan.autopilot_every_days))} />
          <Fact label={t("Your own agent (MCP)")} value={t("Unlimited")} />
        </dl>
      </CardContent>
    </Card>
  );
}

export function UsageThisMonth({ usage, t }: { usage: UsageByAction[]; t: T }) {
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{t("This month")}</CardTitle>
        <CardDescription>{t("Credits used by each AI action since the 1st. Autopilot runs count for the brand's owner.")}</CardDescription>
      </CardHeader>
      <CardContent>
        {usage.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No AI used yet this month.")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="pb-2 font-normal">{t("Action")}</th>
                <th className="pb-2 text-right font-normal">{t("Times")}</th>
                <th className="pb-2 text-right font-normal">{t("Credits")}</th>
              </tr>
            </thead>
            <tbody>
              {usage.map((u) => (
                <tr key={u.action} className="border-t">
                  <td className="py-2">{t(u.label)}</td>
                  <td className="py-2 text-right tabular-nums">{u.count}</td>
                  <td className="py-2 text-right tabular-nums">{u.credits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

export function PlanTable({ current, plans, t }: { current: PlanId; plans: PlanLimits[]; t: T }) {
  return (
    <div className="grid max-w-5xl gap-4 md:grid-cols-3">
      {PLANS.map((plan) => {
        const limits = plans.find((p) => p.id === plan.id);
        if (!limits) return null;
        return (
          <Card key={plan.id} className={cn(plan.id === current && "ring-2 ring-brand")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {t(plan.name)}
                {plan.id === current ? <Badge>{t("Your plan")}</Badge> : null}
              </CardTitle>
              <CardDescription>
                {t("${price} / month", { price: plan.priceUsd })}
                {plan.priceUzs ? ` · ${plan.priceUzs}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1.5 text-sm">
                {planFeatures(plan, limits).map((f) => (
                  <li key={f} className="flex gap-2">
                    <span aria-hidden="true" className="text-brand">✓</span>
                    {t(f)}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function CreditWeights({ weights, t }: { weights: CreditWeight[]; t: T }) {
  // market_research_web is the web-search half of market research: shown folded into it.
  const web = weights.find((w) => w.action === "market_research_web")?.credits ?? 0;
  const lines = weights
    .filter((w) => w.action !== "market_research_web")
    .map((w) => ({ label: t(actionLabel(w.action)), credits: w.action === "market_research" ? w.credits + web : w.credits }))
    .sort((a, b) => a.credits - b.credits || a.label.localeCompare(b.label));
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{t("What things cost")}</CardTitle>
        <CardDescription>{t(TOP_UPS_NOTE)}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-4 border-b border-dashed pb-1">
              <span>{l.label}</span>
              <span className="tabular-nums text-muted-foreground">
                {t(l.credits === 1 ? "{count} credit" : "{count} credits", { count: l.credits })}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
