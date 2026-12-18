"use client";

import { CheckIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { planRestOfMonth } from "./actions";

/** Eyebrow: greeting · date. The timezone sits in the date's tooltip. */
export function Eyebrow({ greeting, date }: { greeting: string; date: string }) {
  return (
    <p className="text-[13px] text-muted-foreground">
      {greeting} ·{" "}
      <Tooltip>
        <TooltipTrigger render={<span tabIndex={0} className="rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>{date}</TooltipTrigger>
        <TooltipContent>Tashkent time</TooltipContent>
      </Tooltip>
    </p>
  );
}

export function PlanMonthButton({ projectId, label }: { projectId: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const plan = () =>
    startTransition(async () => {
      const toastId = toast.loading("Planning the month…");
      const res = await planRestOfMonth(projectId);
      if (res.error) return void toast.error(res.error, { id: toastId });
      toast.success(`${res.count} ideas proposed`, {
        id: toastId,
        action: { label: "Review on Plan", onClick: () => router.push(`/projects/${projectId}/plan`) },
      });
    });
  return (
    <Button className="h-10" disabled={pending} onClick={plan}>
      <AiMark className="size-5 rounded-md" /> {pending ? "Planning…" : label}
    </Button>
  );
}

export type SetupStep = { label: string; href: string; done: boolean };

function StepList({ steps }: { steps: SetupStep[] }) {
  const next = steps.find((s) => !s.done);
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => (
        <li key={s.label}>
          <Link
            href={s.href}
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted/50",
              s.done && "text-muted-foreground",
              s === next && "font-medium",
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                s.done && "border-transparent bg-foreground text-background",
              )}
            >
              {s.done ? <CheckIcon className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            <span className={cn("min-w-0 flex-1", s.done && "line-through decoration-foreground/30")}>{s.label}</span>
            {s === next ? <span className="shrink-0 text-muted-foreground">Start →</span> : null}
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** New brand: the setup steps as the whole page body. */
export function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section aria-label="Setup" className="flex flex-col gap-2 rounded-xl border p-3">
      <p className="px-2 text-sm text-muted-foreground">
        {done} of {steps.length} done. Each step takes a minute or two.
      </p>
      <StepList steps={steps} />
    </section>
  );
}

/** One line while setup steps remain. On phones it is "Setup 3/5 →" and opens the steps in a sheet. × hides it until the next load. */
export function SetupStrip({ steps }: { steps: SetupStep[] }) {
  const [hidden, setHidden] = useState(false);
  const next = steps.find((s) => !s.done);
  if (!next || hidden) return null;
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-dashed px-3 py-1.5 text-sm">
      <Sheet>
        <SheetTrigger render={<button type="button" className="flex min-h-10 items-center gap-1 font-medium sm:hidden" />}>
          Setup {done}/{steps.length} →
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              Setup {done}/{steps.length}
            </SheetTitle>
            <SheetDescription>Finish these so Postbrain can plan, draft and publish for this brand.</SheetDescription>
          </SheetHeader>
          <div className="px-2 pb-4">
            <StepList steps={steps} />
          </div>
        </SheetContent>
      </Sheet>
      <Link href={next.href} className="hidden min-w-0 items-center gap-1 sm:flex">
        <span className="shrink-0 font-medium">
          Setup {done}/{steps.length}
        </span>
        <span className="min-w-0 truncate text-muted-foreground">
          · Next: <span className="text-foreground">{next.label} →</span>
        </span>
      </Link>
      <Button size="icon-sm" variant="ghost" className="ml-auto" aria-label="Hide setup for now" onClick={() => setHidden(true)}>
        <XIcon />
      </Button>
    </div>
  );
}
