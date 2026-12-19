"use client";

import { useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { checkWithBrain, type BrainFinding } from "./ai-actions";
import { replaceAt } from "./text-utils";

const SOURCE_LABELS: Record<BrainFinding["source"], string> = {
  rule: "Brand rule",
  glossary: "Glossary",
  platform: "Platform",
  fact: "Not in notes",
  ai_phrase: "Sounds like AI",
};

/**
 * "Check with brain": a second reader that lists concrete breaks of the brand's rules, glossary,
 * platform spec and notes in the current text (no scores). Each finding quotes the post; Apply swaps
 * the quote for the suggestion via `onApply`, Show selects it via `onLocate`. One AI action per check.
 */
export function BrainCheck({
  projectId,
  itemId,
  body,
  onApply,
  onLocate,
  disabled,
}: {
  projectId: string;
  itemId: string;
  body: string;
  onApply: (nextBody: string, range: { start: number; end: number }, fix: { from: string; to: string }) => void;
  onLocate?: (index: number, length: number) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [findings, setFindings] = useState<BrainFinding[] | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();

  function check() {
    setError(null);
    const text = body;
    startTransition(async () => {
      const res = await checkWithBrain(projectId, itemId, text);
      if (res.error) return setError(res.error);
      setFindings(res.findings ?? []);
      setChecked(text);
    });
  }

  function apply(finding: BrainFinding) {
    const next = replaceAt(body, finding.index, finding.quote, finding.suggestion);
    if (next === null) return setError(t("That text isn't in the post any more."));
    const start = body.slice(finding.index, finding.index + finding.quote.length) === finding.quote ? finding.index : body.indexOf(finding.quote);
    onApply(next, { start, end: start + finding.suggestion.length }, { from: finding.quote, to: finding.suggestion });
    setFindings((list) => list?.filter((f) => f !== finding) ?? null);
  }

  const stale = checked !== null && checked !== body;

  return (
    <section aria-label={t("Check with brain")} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-sm font-semibold">{t("Check with brain")}</h3>
        <Button type="button" size="sm" variant="outline" disabled={disabled || loading || !body.trim()} onClick={check}>
          <AiMark className="size-4" />
          {loading ? t("Checking…") : findings ? t("Check again") : t("Check")}
        </Button>
      </div>
      {!findings && !error ? (
        <p className="text-xs text-muted-foreground">{t("A second read against your rules, glossary, platform and notes. Uses AI credits from your plan.")}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {findings && findings.length === 0 && !loading ? (
        <p className="text-sm text-[#18794e]" role="status">
          {t("✓ Nothing breaks your rules.")}
        </p>
      ) : null}
      {findings && findings.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-busy={loading}>
          {stale ? <li className="text-xs text-muted-foreground">{t("The text changed since this check.")}</li> : null}
          {findings.map((f, i) => {
            const present = body.includes(f.quote);
            return (
              <li key={`${f.index}-${i}`} className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
                <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{t(SOURCE_LABELS[f.source])}</span>
                <p className="text-sm">
                  <del className="rounded bg-[#ffe9ee] px-1 text-[#a8264b]">{f.quote}</del>
                  {f.suggestion ? (
                    <>
                      <span aria-hidden="true" className="px-1 text-muted-foreground">
                        →
                      </span>
                      <ins className="rounded bg-[#e5f6ec] px-1 text-[#18794e] no-underline">{f.suggestion}</ins>
                    </>
                  ) : (
                    <span className="px-1 text-xs text-muted-foreground italic">{t("cut")}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{f.rule}</p>
                <div className="flex gap-2">
                  <Button type="button" size="xs" disabled={!present} onClick={() => apply(f)}>
                    {f.suggestion ? t("Apply") : t("Cut")}
                  </Button>
                  {onLocate ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={!present}
                      onClick={() => {
                        const at = body.slice(f.index, f.index + f.quote.length) === f.quote ? f.index : body.indexOf(f.quote);
                        onLocate(at, f.quote.length);
                      }}
                    >
                      {t("Show")}
                    </Button>
                  ) : null}
                  <Button type="button" size="xs" variant="ghost" onClick={() => setFindings((list) => list?.filter((x) => x !== f) ?? null)}>
                    {t("Dismiss")}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
