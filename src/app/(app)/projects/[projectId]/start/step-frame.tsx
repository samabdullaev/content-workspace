"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STEPS, startHref, type StepId } from "./steps";

/** Card for one step: eyebrow, title, body and an action row ("Skip for now" on optional steps). */
export function StepFrame({
  step,
  title,
  description,
  children,
  actions,
  onSkip,
  skipLabel,
}: {
  step: StepId;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  const index = STEPS.findIndex((s) => s.id === step);
  const meta = STEPS[index];
  const t = useT();
  return (
    <section aria-labelledby={`step-${step}`} className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        {meta ? (
          <p className="text-xs text-muted-foreground">
            {t("Step {step} of {total}", { step: index + 1, total: STEPS.length })}
            {meta.optional ? ` · ${t("optional")}` : ""}
          </p>
        ) : null}
        <h2 id={`step-${step}`} className="font-heading text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
      </div>
      {children}
      {actions || onSkip ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          {actions}
          {onSkip ? (
            <Button type="button" variant="ghost" className="ml-auto text-muted-foreground" onClick={onSkip}>
              {skipLabel ?? t("Skip for now")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Moves between steps through the URL, so the server re-reads the database for every step. */
export function useStartNav(projectId: string) {
  const router = useRouter();
  const go = useCallback((step: StepId, itemId?: string) => router.push(startHref(projectId, step, itemId)), [router, projectId]);
  const refresh = useCallback(() => router.refresh(), [router]);
  return { go, refresh };
}

export function Thinking({ text, className }: { text: string; className?: string }) {
  return (
    <p role="status" className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <AiMark className="size-6 motion-safe:animate-pulse" />
      {text}
    </p>
  );
}

export function ErrorLine({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}

/** A selectable card used for voices, ideas and drafts. */
export function ChoiceCard({
  selected,
  onSelect,
  disabled,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-default disabled:opacity-60",
        selected ? "border-foreground/40 ring-1 ring-foreground/20" : "hover:border-foreground/25 hover:bg-foreground/[0.02]",
      )}
    >
      {children}
    </button>
  );
}
