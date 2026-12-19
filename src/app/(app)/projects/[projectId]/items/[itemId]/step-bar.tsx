import { CheckIcon } from "lucide-react";
import { useT } from "@/components/i18n/i18n-provider";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { STEPS } from "./editor-utils";

/** itemReason() lines are English with a number or time in two of them; those get a key with a variable. */
function translateReason(t: T, reason: string) {
  const goesOut = /^Goes out (.+)$/.exec(reason);
  if (goesOut) return t("Goes out {time}", { time: goesOut[1] });
  const drafts = /^(\d+) drafts · pick one$/.exec(reason);
  if (drafts) return t("{count} drafts · pick one", { count: drafts[1] });
  return t(reason);
}

/** Notes → Drafts → Edit → Review → Publish, with the "what next" line from itemReason(). */
export function StepBar({ step, reason, onOpen }: { step: number; reason: string; onOpen: (index: number) => void }) {
  const t = useT();
  const current = Math.min(step, STEPS.length - 1);
  return (
    <nav aria-label={t("Post progress")} className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
                {t(label)}
                {done ? <span className="sr-only"> ({t("done")})</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <span className="text-xs font-medium sm:hidden">
        {step >= STEPS.length
          ? t("All steps done")
          : t("Step {step} of {total} · {name}", { step: current + 1, total: STEPS.length, name: t(STEPS[current]) })}
      </span>
      {/* itemReason formats times in the runtime's timezone, so server and browser text can differ. */}
      <span className="text-sm text-muted-foreground" suppressHydrationWarning>
        {translateReason(t, reason)}
      </span>
    </nav>
  );
}
