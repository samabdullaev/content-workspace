"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { SetupStep } from "./types";

/** Eyebrow: brand · date. The timezone sits in the date's tooltip. */
export function Eyebrow({ brand, date }: { brand: string; date: string }) {
  return (
    <p className="text-[13px] text-muted-foreground">
      {brand} ·{" "}
      <Tooltip>
        <TooltipTrigger render={<span tabIndex={0} className="rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>{date}</TooltipTrigger>
        <TooltipContent>Tashkent time</TooltipContent>
      </Tooltip>
    </p>
  );
}

/** Shown only while the brand's setup journey is incomplete: one sentence, one button, progress. */
export function NextStepCard({ projectId, steps }: { projectId: string; steps: SetupStep[] }) {
  const next = steps.find((s) => !s.done);
  if (!next) return null;
  const done = steps.filter((s) => s.done).length;
  return (
    <section aria-labelledby="next-step" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="next-step" className="text-sm font-semibold">
            Next step: {next.label}
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {done} of {steps.length} done
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{next.sentence}</p>
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={steps.length}
          aria-valuenow={done}
          className="flex max-w-xs gap-1"
        >
          {steps.map((s) => (
            <span key={s.key} className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-foreground" : "bg-muted")} />
          ))}
        </div>
      </div>
      <Button className="h-10 shrink-0" nativeButton={false} render={<Link href={`/projects/${projectId}/start`} />}>
        {next.label} <ArrowRightIcon />
      </Button>
    </section>
  );
}
