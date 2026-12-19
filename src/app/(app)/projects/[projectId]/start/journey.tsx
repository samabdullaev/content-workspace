"use client";

import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { useT } from "@/components/i18n/i18n-provider";
import { SETUP_CHECK_KEYS } from "@/lib/setup-checks";
import { cn } from "@/lib/utils";
import { StepAccounts } from "./step-accounts";
import { StepBrand } from "./step-brand";
import { StepMonth } from "./step-month";
import { FinishScreen } from "./finish";
import { StepPillars } from "./step-pillars";
import { StepPost } from "./step-post";
import { StepPublish } from "./step-publish";
import { STEPS, startHref, type SetupState, type StepId } from "./steps";

type Done = Record<StepId, boolean>;

const TRACKED = new Set<StepId>(SETUP_CHECK_KEYS);

export function Journey({ state, step, done }: { state: SetupState; step: StepId; done: Done }) {
  // Progress counts the shared setup checks (src/lib/setup-checks.ts), the same ones the sidebar and Calendar show.
  const tracked = STEPS.filter((s) => TRACKED.has(s.id));
  const finished = tracked.filter((s) => done[s.id]).length;
  const minutesLeft = tracked.filter((s) => !done[s.id]).reduce((sum, s) => sum + s.minutes, 0);
  const index = STEPS.findIndex((s) => s.id === step);
  const t = useT();

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-wide text-brand-ink uppercase">{t("Guided setup")}</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight break-words">{t("Set up {name}", { name: state.projectName })}</h1>
        <p className="text-muted-foreground">
          {t("From a new brand to your first approved post.")}{" "}
          {minutesLeft > 0 ? `${t("About {minutes} min left.", { minutes: minutesLeft })} ` : null}
          {t("Leave anytime: you'll pick up where you stopped.")}
        </p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <StepRail projectId={state.projectId} current={step} done={done} finished={finished} total={tracked.length} />
        <MobileProgress current={step} index={index} finished={finished} total={tracked.length} />
        <main className="min-w-0">
          {step === "brand" ? <StepBrand state={state} /> : null}
          {step === "accounts" ? <StepAccounts state={state} /> : null}
          {step === "pillars" ? <StepPillars state={state} /> : null}
          {step === "post" ? <StepPost key={state.post?.id ?? "new"} state={state} done={done} /> : null}
          {step === "publish" ? <StepPublish key={state.post?.id ?? "none"} state={state} /> : null}
          {step === "month" ? <StepMonth state={state} /> : null}
          {step === "done" ? <FinishScreen state={state} done={done} /> : null}
        </main>
      </div>
    </div>
  );
}

function StepRail({ projectId, current, done, finished, total }: { projectId: string; current: StepId; done: Done; finished: number; total: number }) {
  const t = useT();
  return (
    <nav aria-label={t("Setup steps")} className="hidden rounded-2xl border bg-card p-4 lg:sticky lg:top-4 lg:block">
      <div className="mb-4 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">{t("Progress")}</span>
          <span className="text-muted-foreground tabular-nums">
            {t("{finished} of {total}", { finished, total })}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(finished / total) * 100}%` }} />
        </div>
      </div>
      <ol className="flex flex-col gap-0.5">
        {STEPS.map((s, i) => {
          const isCurrent = s.id === current;
          const isDone = done[s.id];
          return (
            <li key={s.id}>
              <Link
                href={startHref(projectId, s.id)}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-foreground/[0.04]",
                  isCurrent && "bg-panel ring-1 ring-foreground/10",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                    isDone && "border-[#18794e] bg-[#e5f6ec] text-[#18794e]",
                    !isDone && isCurrent && "border-foreground bg-foreground text-white",
                    !isDone && !isCurrent && "text-muted-foreground",
                  )}
                >
                  {isDone ? <CheckIcon className="size-3.5" /> : i + 1}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={cn("text-sm font-medium", !isDone && !isCurrent && "text-muted-foreground")}>
                    {t(s.title)}
                    {isDone ? <span className="sr-only"> ({t("done")})</span> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s.optional ? `${t("Optional")} · ` : ""}{s.minutes > 0 ? t("~{minutes} min", { minutes: s.minutes }) : t("Runs by itself")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 border-t pt-3">
        <Link
          href={startHref(projectId, "done")}
          aria-current={current === "done" ? "step" : undefined}
          className={cn("block rounded-xl px-2.5 py-2 text-sm text-muted-foreground hover:bg-foreground/[0.04]", current === "done" && "bg-panel font-medium text-foreground")}
        >
          {t("Finish")}
        </Link>
      </div>
    </nav>
  );
}

function MobileProgress({ current, index, finished, total }: { current: StepId; index: number; finished: number; total: number }) {
  const meta = STEPS[index];
  const t = useT();
  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-card p-3 lg:hidden">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate font-medium">
          {current === "done" ? t("All set") : t("Step {step} of {total} · {title}", { step: index + 1, total: STEPS.length, title: meta ? t(meta.title) : "" })}
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {t("{finished}/{total} done", { finished, total })}
        </span>
      </div>
      <div className="flex gap-1" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span key={s.id} className={cn("h-1.5 flex-1 rounded-full", i < index || current === "done" ? "bg-foreground/60" : i === index ? "bg-brand" : "bg-muted")} />
        ))}
      </div>
    </div>
  );
}
