"use client";

import { ArrowRightIcon, CheckIcon, RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FORMAT_LABELS, GOAL_LABELS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { Constants } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { acceptAllSuggestions, acceptSuggestion, suggestRubrics, type RubricSuggestion } from "../rubrics/actions";
import { ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

const COLORS = Constants.public.Enums.rubric_color;

/** The market brief's recommended pillars as ready-to-add rubric suggestions (no AI call). */
function briefPillars(state: SetupState): RubricSuggestion[] {
  const taken = new Set(state.rubrics.map((r) => r.name.trim().toLowerCase()));
  const used = new Set(state.rubrics.map((r) => r.color));
  const free = [...COLORS.filter((c) => !used.has(c)), ...COLORS];
  return (state.market?.brief.recommended_pillars ?? [])
    .filter((p) => !taken.has(p.name.trim().toLowerCase()))
    .map((p, i) => ({
      name: p.name.slice(0, 80),
      goal: p.goal,
      format: p.format,
      channel_id: null,
      per_month: p.per_month,
      description: p.description.slice(0, 1000),
      example: p.example,
      why: p.why,
      color: free[i % free.length],
    }));
}

export function StepPillars({ state }: { state: SetupState }) {
  const { projectId, rubrics } = state;
  const fromBrief = briefPillars(state);
  const { go, refresh } = useStartNav(projectId);
  const [suggestions, setSuggestions] = useState<RubricSuggestion[] | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="pillars" title="Pillars" description="Pillars come from the brand brain, so build that first." onSkip={() => go("post")}>
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          Go to About your brand
        </Button>
      </StepFrame>
    );
  }

  function load() {
    setError(undefined);
    startLoading(async () => {
      const result = await suggestRubrics(projectId);
      if (result.error || !result.suggestions) return setError(result.error ?? "No pillars came back. Try again.");
      setSuggestions(result.suggestions);
      setAdded(new Set());
    });
  }

  async function add(s: RubricSuggestion) {
    setError(undefined);
    setAdding(s.name);
    const result = await acceptSuggestion(projectId, s);
    setAdding(null);
    if (result.error) return setError(result.error);
    setAdded((set) => new Set(set).add(s.name));
    refresh();
  }

  const hasAny = rubrics.length > 0;

  return (
    <StepFrame
      step="pillars"
      title="Pick your content pillars"
      description="Pillars are the recurring series you post: a weekly tip, a member story, an event recap. Postbrain plans and writes around them."
      onSkip={hasAny ? undefined : () => go("post")}
      actions={
        <>
          {hasAny ? (
            <Button type="button" onClick={() => go("post")}>
              Continue
              <ArrowRightIcon />
            </Button>
          ) : null}
          {suggestions ? (
            <Button type="button" variant="outline" onClick={load} disabled={loading}>
              <RefreshCwIcon /> Suggest again
            </Button>
          ) : (
            <Button type="button" variant={hasAny ? "outline" : "default"} onClick={load} disabled={loading}>
              {loading ? "Thinking…" : "Suggest pillars"}
            </Button>
          )}
        </>
      }
    >
      {hasAny ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Your pillars">
          {rubrics.map((r) => (
            <span key={r.id} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", RUBRIC_COLOR_STYLES[r.color].className)}>
              {r.name}
            </span>
          ))}
        </div>
      ) : null}
      {fromBrief.length > 0 && !suggestions && !loading ? (
        <BriefPillars projectId={projectId} pillars={fromBrief} onAdded={refresh} onError={setError} />
      ) : null}
      {loading ? <Thinking text="Matching pillars to your goal and audience…" /> : null}
      <ErrorLine message={error} />
      {suggestions && !loading ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {suggestions.map((s) => {
            const isAdded = added.has(s.name);
            return (
              <li key={s.name} className={cn("flex min-w-0 flex-col gap-2 rounded-xl border p-4", isAdded ? "bg-panel" : "border-dashed border-brand/40")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", RUBRIC_COLOR_STYLES[s.color].className)}>{s.name}</span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground">{s.per_month}/mo</span>
                </div>
                <p className="text-sm leading-relaxed break-words">{s.description}</p>
                <p className="text-xs text-muted-foreground">
                  {GOAL_LABELS[s.goal]} · {FORMAT_LABELS[s.format]} · e.g. “{s.example}”
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant={isAdded ? "ghost" : "outline"}
                  className="mt-auto self-start"
                  disabled={isAdded || adding !== null}
                  onClick={() => add(s)}
                >
                  {isAdded ? (
                    <>
                      <CheckIcon /> Added
                    </>
                  ) : adding === s.name ? (
                    "Adding…"
                  ) : (
                    "Add"
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </StepFrame>
  );
}

/** Pillars recommended by the market brief, pre-selected: add all at once or one by one. */
function BriefPillars({
  projectId,
  pillars,
  onAdded,
  onError,
}: {
  projectId: string;
  pillars: RubricSuggestion[];
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [adding, setAdding] = useState<string | null>(null);

  function addAll() {
    startTransition(async () => {
      const result = await acceptAllSuggestions(projectId, pillars);
      if (result.error) return onError(result.error);
      onAdded();
    });
  }

  async function addOne(p: RubricSuggestion) {
    setAdding(p.name);
    const result = await acceptSuggestion(projectId, p);
    setAdding(null);
    if (result.error) return onError(result.error);
    onAdded();
  }

  return (
    <section aria-labelledby="brief-pillars" className="flex flex-col gap-3 rounded-xl bg-brand-soft/40 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="brief-pillars" className="text-sm font-semibold">
          From your market research
        </h3>
        <Button type="button" size="sm" className="ml-auto" onClick={addAll} disabled={pending || adding !== null}>
          {pending ? "Adding…" : `Add all ${pillars.length}`}
        </Button>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {pillars.map((p) => (
          <li key={p.name} className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", RUBRIC_COLOR_STYLES[p.color].className)}>{p.name}</span>
              <span className="ml-auto font-mono text-xs text-muted-foreground">{p.per_month}/mo</span>
            </div>
            <p className="text-sm leading-relaxed break-words">{p.description}</p>
            <p className="text-xs break-words text-brand-ink">Why: {p.why}</p>
            <p className="text-xs text-muted-foreground">
              {GOAL_LABELS[p.goal]} · {FORMAT_LABELS[p.format]} · e.g. “{p.example}”
            </p>
            <Button type="button" size="sm" variant="outline" className="mt-auto self-start" disabled={pending || adding !== null} onClick={() => addOne(p)}>
              {adding === p.name ? "Adding…" : "Add"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
