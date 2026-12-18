import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEPS } from "./editor-utils";

/** Notes → Drafts → Edit → Review → Publish, with the "what next" line from itemReason(). */
export function StepBar({ step, reason, onOpen }: { step: number; reason: string; onOpen: (index: number) => void }) {
  const current = Math.min(step, STEPS.length - 1);
  return (
    <nav aria-label="Post progress" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <ol className="hidden items-center gap-1 sm:flex">
        {STEPS.map((label, i) => {
          const done = i < step;
          const isCurrent = i === step;
          return (
            <li key={label} className="flex items-center gap-1">
              {i > 0 ? <span aria-hidden="true" className={cn("h-px w-3", done || isCurrent ? "bg-foreground/40" : "bg-border")} /> : null}
              <button
                type="button"
                disabled={!done}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => onOpen(i)}
                className={cn(
                  "flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium",
                  isCurrent && "border-foreground bg-foreground text-background",
                  done && "cursor-pointer bg-card text-foreground hover:border-foreground",
                  !done && !isCurrent && "border-dashed text-muted-foreground",
                )}
              >
                {done ? <CheckIcon className="size-3" aria-hidden="true" /> : null}
                {label}
                {done ? <span className="sr-only"> (done)</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <span className="text-xs font-medium sm:hidden">
        {step >= STEPS.length ? "All steps done" : `Step ${current + 1} of ${STEPS.length} · ${STEPS[current]}`}
      </span>
      {/* itemReason formats times in the runtime's timezone, so server and browser text can differ. */}
      <span className="text-sm text-muted-foreground" suppressHydrationWarning>
        {reason}
      </span>
    </nav>
  );
}
