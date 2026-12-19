"use client";

import { ArrowRightIcon, CheckIcon, RefreshCwIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { FORMAT_LABELS, GOAL_LABELS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { Constants } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { acceptAllSuggestions, suggestRubrics, type RubricSuggestion } from "../rubrics/actions";
import { takePillars } from "./pillar-prefetch";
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
  const { go, refresh } = useStartNav(projectId);
  const t = useT();
  const hasAny = rubrics.length > 0;
  const fromBrief = briefPillars(state);
  // Market research (if it ran) already recommends pillars: use those and skip the AI call.
  const [suggestions, setSuggestions] = useState<RubricSuggestion[] | null>(fromBrief.length > 0 ? fromBrief : null);
  // Every suggestion starts selected: most founders keep them, and unpicking is one tap.
  const [selected, setSelected] = useState<Set<string>>(() => new Set(fromBrief.map((p) => p.name)));
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();
  const needsSuggestions = state.brand.onboarded && !hasAny && suggestions === null;

  function show(result: Awaited<ReturnType<typeof suggestRubrics>>) {
    if (result.error || !result.suggestions) return setError(result.error ?? "No pillars came back. Try again.");
    setSuggestions(result.suggestions);
    setSelected(new Set(result.suggestions.map((s) => s.name)));
  }

  // Open with suggestions: the ones setup started fetching in the background, or a fresh request.
  useEffect(() => {
    if (!needsSuggestions) return;
    startLoading(async () => show(await takePillars(projectId)));
  }, [needsSuggestions, projectId]);

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="pillars" title={t("Pillars")} description={t("Pillars come from the brand brain, so build that first.")} onSkip={() => go("post")}>
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          {t("Go to About your brand")}
        </Button>
      </StepFrame>
    );
  }

  function again() {
    setError(undefined);
    startLoading(async () => show(await suggestRubrics(projectId)));
  }

  function toggle(name: string) {
    setSelected((set) => {
      const next = new Set(set);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function useSelected() {
    const picked = (suggestions ?? []).filter((s) => selected.has(s.name));
    if (picked.length === 0) return go("post");
    setError(undefined);
    startSaving(async () => {
      const result = await acceptAllSuggestions(projectId, picked);
      if (result.error) return setError(result.error);
      refresh();
      go("post");
    });
  }

  const count = suggestions ? suggestions.filter((s) => selected.has(s.name)).length : 0;
  const showList = suggestions !== null && !loading;

  return (
    <StepFrame
      step="pillars"
      title={t("Your content pillars")}
      description={t("Pillars are the recurring series you post: a weekly tip, a member story, an event recap. Postbrain plans and writes around them. Untick any you don't want.")}
      onSkip={hasAny || showList ? undefined : () => go("post")}
      actions={
        <>
          {showList && count > 0 ? (
            <Button type="button" onClick={useSelected} disabled={saving}>
              {saving ? t("Saving…") : t(count === 1 ? "Use {count} pillar" : "Use {count} pillars", { count })}
              <ArrowRightIcon />
            </Button>
          ) : hasAny ? (
            <Button type="button" onClick={() => go("post")}>
              {t("Continue")}
              <ArrowRightIcon />
            </Button>
          ) : null}
          {suggestions !== null || hasAny ? (
            <Button type="button" variant="outline" onClick={again} disabled={loading || saving}>
              <RefreshCwIcon /> {hasAny && suggestions === null ? t("Suggest more") : t("Suggest again")}
            </Button>
          ) : null}
        </>
      }
    >
      {hasAny ? (
        <div className="flex flex-wrap gap-1.5" aria-label={t("Your pillars")}>
          {rubrics.map((r) => (
            <span key={r.id} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", RUBRIC_COLOR_STYLES[r.color].className)}>
              {r.name}
            </span>
          ))}
        </div>
      ) : null}
      {loading ? <Thinking text={t("Matching pillars to your goal and audience…")} /> : null}
      <ErrorLine message={error && t(error)} />
      {showList ? (
        <ul className="grid gap-3 md:grid-cols-2" aria-label={t("Suggested pillars")}>
          {suggestions.map((s) => {
            const on = selected.has(s.name);
            return (
              <li key={s.name} className="min-w-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(s.name)}
                  disabled={saving}
                  className={cn(
                    "flex h-full w-full cursor-pointer flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    on ? "border-foreground/40 bg-background ring-1 ring-foreground/20" : "border-dashed opacity-70 hover:opacity-100",
                  )}
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border",
                        on ? "border-foreground bg-foreground text-background" : "border-foreground/30",
                      )}
                    >
                      {on ? <CheckIcon className="size-3" /> : null}
                    </span>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", RUBRIC_COLOR_STYLES[s.color].className)}>{s.name}</span>
                    <span className="ml-auto font-mono text-xs text-muted-foreground">{t("{count}/mo", { count: s.per_month })}</span>
                  </span>
                  <span className="text-sm leading-relaxed break-words">{s.description}</span>
                  {s.why ? <span className="text-xs break-words text-muted-foreground">{t("Why: {why}", { why: s.why })}</span> : null}
                  <span className="text-xs text-muted-foreground">
                    {t(GOAL_LABELS[s.goal])} · {t(FORMAT_LABELS[s.format])} · {t("e.g. “{example}”", { example: s.example })}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </StepFrame>
  );
}
