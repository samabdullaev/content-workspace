"use client";

import { MoreHorizontalIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { planRestOfMonth } from "./actions";
import { type HomeTab, useHome } from "./home-context";

function usePlanMonth(projectId: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const plan = () =>
    startTransition(async () => {
      const toastId = toast.loading("Planning the rest of the month…");
      const res = await planRestOfMonth(projectId);
      if (res.error) return void toast.error(res.error, { id: toastId });
      toast.success(`${res.count} ideas proposed`, {
        id: toastId,
        action: { label: "Review", onClick: () => router.push(`/projects/${projectId}/plan`) },
      });
    });
  return { pending, plan };
}

export function PlanMonthButton({ projectId, label }: { projectId: string; label: string }) {
  const { pending, plan } = usePlanMonth(projectId);
  return (
    <Button size="sm" disabled={pending} onClick={plan}>
      <AiMark className="size-5 rounded-md" /> {pending ? "Planning…" : label}
    </Button>
  );
}

/** A count in the summary sentence: filters the list below (switches tab and scrolls), never navigates. */
export function CountButton({ tab, target, children, tone }: { tab: HomeTab; target?: string; children: React.ReactNode; tone?: "brand" }) {
  const { reveal } = useHome();
  return (
    <button
      type="button"
      onClick={() => reveal(tab, target)}
      className={cn("rounded font-semibold underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground", tone === "brand" && "text-brand-ink")}
    >
      {children}
    </button>
  );
}

/** Focuses the first row that needs the user, without leaving the page. */
export function StartButton({ count, firstRowId }: { count: number; firstRowId: string | null }) {
  const { reveal } = useHome();
  return (
    <Button className="w-full sm:w-auto" disabled={!firstRowId} onClick={() => firstRowId && reveal("today", firstRowId)}>
      Start{count ? ` (${count})` : ""}
    </Button>
  );
}

export function AiMenu({ projectId, monthLabel }: { projectId: string; monthLabel: string }) {
  const { pending, plan } = usePlanMonth(projectId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} aria-label="AI actions" />}>
        <AiMark className="size-5 rounded-md" />
        <span className="hidden sm:inline">{pending ? "Planning…" : "AI"}</span>
        <MoreHorizontalIcon className="sm:hidden" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onClick={plan}>Plan the rest of {monthLabel}</DropdownMenuItem>
        <DropdownMenuItem render={<Link href={`/projects/${projectId}/plan`} />}>Review AI ideas on Plan</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type SetupStep = { label: string; href: string; done: boolean };

/** One line while setup steps remain. × hides it until the next page load (persisting needs a schema field). */
export function SetupStrip({ steps }: { steps: SetupStep[] }) {
  const [hidden, setHidden] = useState(false);
  const next = steps.find((s) => !s.done);
  if (!next || hidden) return null;
  const done = steps.filter((s) => s.done).length;
  const remaining = steps.filter((s) => !s.done);
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-sm">
      <Tooltip>
        <TooltipTrigger render={<span className="flex shrink-0 items-center gap-2 font-medium" />}>
          Setup {done}/{steps.length}
          <span className="hidden gap-0.5 sm:flex" aria-hidden="true">
            {steps.map((s) => (
              <span key={s.label} className={cn("h-1 w-4 rounded-full", s.done ? "bg-foreground" : "bg-muted")} />
            ))}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <ul className="flex flex-col gap-0.5">
            {remaining.map((s) => (
              <li key={s.label}>○ {s.label}</li>
            ))}
          </ul>
        </TooltipContent>
      </Tooltip>
      <Link href={next.href} className="min-w-0 truncate text-muted-foreground hover:text-foreground">
        · Next: <span className="text-foreground">{next.label} →</span>
      </Link>
      <Button size="icon-xs" variant="ghost" className="ml-auto" aria-label="Hide setup for now" onClick={() => setHidden(true)}>
        <XIcon />
      </Button>
    </div>
  );
}
