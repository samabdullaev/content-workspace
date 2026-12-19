"use client";

import { ArrowRightIcon, CalendarRangeIcon, CheckIcon } from "lucide-react";
import Link from "next/link";
import { useT } from "@/components/i18n/i18n-provider";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STEPS, startHref, type SetupState, type StepId } from "./steps";

export function FinishScreen({ state, done }: { state: SetupState; done: Record<StepId, boolean> }) {
  const { projectId, counts } = state;
  const base = `/projects/${projectId}`;
  const open = STEPS.filter((s) => !s.optional && !done[s.id]);
  const ready = open.length === 0;
  const t = useT();

  const facts = [
    { label: t("Brand brain"), value: state.brand.onboarded ? t("{count} rules", { count: state.brand.activeRules.length }) : t("Not yet"), ok: state.brand.onboarded },
    { label: t("Channels"), value: String(state.channels.length), ok: state.channels.length > 0 },
    { label: t("Pillars"), value: String(state.rubrics.length), ok: state.rubrics.length > 0 },
    {
      label: t("First post"),
      value: counts.published > 0 ? t("Out") : counts.approved > 0 ? t("Approved") : t("Not yet"),
      ok: counts.approved > 0,
    },
    { label: t("First month"), value: done.month ? t("Planned") : t("Not yet"), ok: done.month },
  ];

  return (
    <section aria-labelledby="start-finish" className="flex min-w-0 flex-col items-center gap-6 rounded-2xl border bg-card px-4 py-10 text-center sm:px-8">
      <div className="relative">
        <LogoMark className="size-14" />
        {ready ? (
          <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-[#18794e] text-white">
            <CheckIcon className="size-3.5" />
          </span>
        ) : null}
      </div>
      <div className="flex max-w-lg flex-col gap-2">
        <h2 id="start-finish" className="font-heading text-2xl font-semibold tracking-tight">
          {ready ? t("Your brand is set up") : t("Nearly there")}
        </h2>
        <p className="text-muted-foreground">
          {ready
            ? counts.published > 0
              ? t("Brand brain, channels and a first post that's already out. From here, Postbrain gets sharper with every edit you make.")
              : t("Brand brain and a first approved post. From here, Postbrain gets sharper with every edit you make.")
            : t("A few steps are still open. Pick up any of them now, or come back anytime.")}
        </p>
      </div>

      <dl className="grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-5">
        {facts.map((f) => (
          <div key={f.label} className={cn("rounded-xl border p-3", f.ok ? "bg-panel" : "border-dashed")}>
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className={cn("mt-0.5 font-heading text-lg font-semibold", !f.ok && "text-muted-foreground")}>{f.value}</dd>
          </div>
        ))}
      </dl>

      {!ready ? (
        <ul className="flex w-full max-w-md flex-col gap-2 text-left">
          {open.map((s) => (
            <li key={s.id}>
              <Link href={startHref(projectId, s.id)} className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm hover:bg-foreground/[0.03]">
                <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1 font-medium">{t(s.title)}</span>
                <ArrowRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {counts.approved > 0 && counts.published === 0 ? (
        <p className="text-sm text-muted-foreground">{t("Your approved post waits on the Calendar. Publish or schedule it from there when Telegram is connected.")}</p>
      ) : null}

      <div className="flex flex-wrap justify-center gap-2">
        <Button size="lg" nativeButton={false} render={<Link href={`${base}/plan`} />}>
          <CalendarRangeIcon /> {t("Open the Calendar")}
        </Button>
      </div>
    </section>
  );
}
