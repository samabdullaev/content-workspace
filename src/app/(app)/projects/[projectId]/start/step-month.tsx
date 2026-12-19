"use client";

import { ArrowRightIcon, CalendarRangeIcon, CheckIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { planFirstMonth, type MonthPlanResult } from "./month-actions";
import { ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

function monthName(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
}

const WHAT_HAPPENS = [
  "Postbrain plans the month from your pillars and posting days. The ideas wait on your Calendar for you to add or skip.",
  "Autopilot starts right away and drafts the posts due this week, so you only pick one and approve.",
  "After that it runs by itself on your plan's schedule. It never publishes without you.",
];

function Outcome({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
          ok ? "bg-[#e5f6ec] text-[#18794e]" : "bg-muted text-muted-foreground",
        )}
      >
        {ok ? <CheckIcon className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/** Set when approving the first post starts the month plan in the background (planFirstMonthLater). */
export function monthPlanningKey(projectId: string) {
  return `postbrain:start:month:${projectId}`;
}

const PLAN_WAIT_MS = 120_000;

export function StepMonth({ state }: { state: SetupState }) {
  const { projectId, month } = state;
  const { go, refresh } = useStartNav(projectId);
  const t = useT();
  const [result, setResult] = useState<MonthPlanResult | null>(null);
  const [pending, startTransition] = useTransition();
  // null until the browser says whether a background plan is running (avoids flashing the "Plan" button).
  const [background, setBackground] = useState<boolean | null>(null);
  const calendar = `/projects/${projectId}/plan`;
  const isPlanned = month.planned || month.autopilot.lastRunAt !== null;

  // While the background plan runs, refresh every few seconds until its ideas show up (or ~2 minutes pass).
  useEffect(() => {
    const started = Number(window.sessionStorage.getItem(monthPlanningKey(projectId)) ?? 0);
    const left = started + PLAN_WAIT_MS - Date.now();
    if (isPlanned || left <= 0) {
      window.sessionStorage.removeItem(monthPlanningKey(projectId));
      // Reading browser storage is a sync with an external system, so it belongs in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBackground(false);
      return;
    }
    setBackground(true);
    const tick = window.setInterval(refresh, 4000);
    const stop = window.setTimeout(() => {
      window.clearInterval(tick);
      window.sessionStorage.removeItem(monthPlanningKey(projectId));
      setBackground(false);
    }, left);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(stop);
    };
  }, [isPlanned, projectId, refresh]);

  if (!state.brand.onboarded || state.rubrics.length === 0) {
    const needsBrand = !state.brand.onboarded;
    return (
      <StepFrame
        step="month"
        title={t("Plan your first month")}
        description={needsBrand ? t("The plan is written in your voice, so it needs the brand brain first.") : t("The plan is built from your pillars. Add at least one first.")}
        onSkip={() => go("done")}
      >
        <Button type="button" className="self-start" onClick={() => go(needsBrand ? "brand" : "pillars")}>
          {needsBrand ? t("Go to About your brand") : t("Add pillars")}
        </Button>
      </StepFrame>
    );
  }

  if (background !== false && !isPlanned && !result) {
    return (
      <StepFrame
        step="month"
        title={background ? t("Planning your first month") : t("Your first month")}
        description={
          background ? t("Postbrain started this when you approved your post. It plans the month from your pillars and starts Autopilot. You don't have to wait here.") : ""
        }
        actions={
          <>
            <Button type="button" nativeButton={false} render={<Link href={calendar} />}>
              <CalendarRangeIcon /> {t("Open the Calendar")}
            </Button>
            <Button type="button" variant="outline" onClick={() => go("done")}>
              {t("Finish setup")} <ArrowRightIcon />
            </Button>
          </>
        }
      >
        {background ? <Thinking text={t("Planning the month… about half a minute. The ideas appear on your Calendar.")} /> : null}
      </StepFrame>
    );
  }

  function run() {
    startTransition(async () => {
      const res = await planFirstMonth(projectId);
      setResult(res);
      if (!res.error) refresh();
    });
  }

  const planned = result?.planned !== undefined && !result.error;
  const alreadyPlanned = !result && isPlanned;

  return (
    <StepFrame
      step="month"
      title={planned ? t("{month} is planned", { month: monthName(result.month!) }) : alreadyPlanned ? t("Your first month is planned") : t("Plan your first month")}
      description={
        planned
          ? t("Here's what just happened.")
          : alreadyPlanned
            ? t("Your month is planned. Plan again anytime from the Calendar.")
            : t("One click: Postbrain plans the month and starts Autopilot, so you come back to drafts instead of a blank page.")
      }
      actions={
        planned || alreadyPlanned ? (
          <>
            <Button type="button" nativeButton={false} render={<Link href={calendar} />}>
              <CalendarRangeIcon /> {t("Open the Calendar")}
            </Button>
            <Button type="button" variant="outline" onClick={() => go("done")}>
              {t("Finish setup")} <ArrowRightIcon />
            </Button>
          </>
        ) : (
          <Button type="button" onClick={run} disabled={pending}>
            <SparklesIcon />
            {pending ? t("Planning…") : t("Plan my month and start Autopilot")}
          </Button>
        )
      }
      onSkip={planned || alreadyPlanned ? undefined : () => go("done")}
    >
      {planned ? (
        <ul className="flex flex-col gap-2.5">
          <Outcome ok={result.planned! > 0}>
            <b className="font-medium">
              {t(result.planned === 1 ? "{count} idea planned for {month}." : "{count} ideas planned for {month}.", { count: result.planned!, month: monthName(result.month!) })}
            </b>{" "}
            {t("They wait on your Calendar: add the ones you like, skip the rest.")}
          </Outcome>
          <Outcome ok={result.autopilot?.started ?? false}>{result.autopilot?.message}</Outcome>
          <Outcome ok>{t("You'll find drafts to pick under “Ready for you” at the top of the Calendar.")}</Outcome>
        </ul>
      ) : alreadyPlanned ? (
        <ul className="flex flex-col gap-2.5">
          <Outcome ok>
            {month.planSuggestions > 0
              ? t(month.planSuggestions === 1 ? "{count} planned idea waits on your Calendar." : "{count} planned ideas wait on your Calendar.", { count: month.planSuggestions })
              : month.planned
                ? t("Your month is planned. Find it on your Calendar.")
                : t("Autopilot has planned the next two weeks.")}
          </Outcome>
          <Outcome ok={month.autopilot.enabled}>
            {month.autopilot.everyDays === null
              ? t("Autopilot isn't included in the Free plan.")
              : month.autopilot.running
                ? t("Autopilot is running now.")
                : month.autopilot.enabled
                  ? month.autopilot.lastRunAt
                    ? t("Autopilot is on and has run for this brand.")
                    : t("Autopilot is on and starts its first run shortly.")
                  : t("Autopilot is off. Turn it on in Settings → Autopilot.")}
          </Outcome>
        </ul>
      ) : (
        <ul className="flex flex-col gap-2">
          {WHAT_HAPPENS.map((line) => (
            <li key={line} className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
              {t(line)}
            </li>
          ))}
          <li className="text-xs text-muted-foreground">
            {month.autopilot.everyDays === null
              ? t("Planning uses AI credits. Autopilot isn't in the Free plan, so only the plan is made.")
              : t("Planning and each Autopilot run use AI credits from your plan.")}
          </li>
        </ul>
      )}
      {pending ? <Thinking text={t("Planning the month… this takes about half a minute.")} /> : null}
      <ErrorLine message={result?.error} />
    </StepFrame>
  );
}
