import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SetupStep } from "@/lib/data/setup-progress";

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
