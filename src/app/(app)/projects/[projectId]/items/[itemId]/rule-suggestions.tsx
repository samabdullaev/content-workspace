"use client";

import { useEffect, useState } from "react";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { reopenRule, resolveRule } from "./actions";
import { splitEvidence, type Rule } from "./editor-utils";

type Answered = { rule: Rule; accepted: boolean; until: number };
const UNDO_MS = 10_000;

function Evidence({ evidence, source }: { evidence: string; source?: Rule["source"] }) {
  const t = useT();
  // Proposed by the user's own assistant (MCP propose_rule): the evidence is what the user told it.
  if (source === "agent") return <p className="text-xs text-muted-foreground">{t("You told your AI assistant:")} {evidence}</p>;
  const parts = splitEvidence(evidence);
  if (!parts) return <p className="text-xs text-muted-foreground">{t("From your edit:")} {evidence}</p>;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{t("From your edit:")}</span>
      {parts.before ? <del className="rounded bg-[#ffe9ee] px-1 text-[#a8264b]">{parts.before}</del> : null}
      <span aria-hidden="true" className="text-muted-foreground">
        →
      </span>
      {parts.after ? (
        <ins className="rounded bg-[#e5f6ec] px-1 text-[#18794e] no-underline">{parts.after}</ins>
      ) : (
        <span className="text-muted-foreground italic">{t("cut")}</span>
      )}
    </p>
  );
}

/** Rules learned from this post's edit. Shown under the editor; answered rules fold into an Undo line for 10 s. */
export function RuleSuggestions({ projectId, itemId, rules }: { projectId: string; itemId: string; rules: Rule[] }) {
  const t = useT();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [answered, setAnswered] = useState<Answered[]>([]);

  useEffect(() => {
    if (answered.length === 0) return;
    const next = Math.min(...answered.map((a) => a.until)) - Date.now();
    const id = setTimeout(() => setAnswered((list) => list.filter((a) => a.until > Date.now())), Math.max(next, 0) + 50);
    return () => clearTimeout(id);
  }, [answered]);

  async function answer(rule: Rule, accept: boolean) {
    setPending(rule.id);
    setError(undefined);
    const result = await resolveRule(projectId, itemId, rule.id, accept);
    setPending(null);
    if (result.error) return setError(result.error);
    setAnswered((list) => [...list, { rule, accepted: accept, until: Date.now() + UNDO_MS }]);
  }

  async function undo(entry: Answered) {
    setPending(entry.rule.id);
    setError(undefined);
    const result = await reopenRule(projectId, itemId, entry.rule.id);
    setPending(null);
    if (result.error) return setError(result.error);
    setAnswered((list) => list.filter((a) => a.rule.id !== entry.rule.id));
  }

  const answeredIds = new Set(answered.map((a) => a.rule.id));
  const open = rules.filter((r) => !answeredIds.has(r.id));
  if (open.length === 0 && answered.length === 0) return null;

  return (
    <section aria-label={t("Rules from this edit")} className="flex flex-col gap-2">
      {open.map((rule) => (
        <div key={rule.id} className="flex flex-col gap-2 rounded-2xl border border-dashed border-brand bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-ink">
            <AiMark className="size-5" /> {t("New voice rule from your edit")}
          </div>
          <p className="text-sm">
            <span className={cn("mr-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", RULE_KIND_STYLES[rule.kind].className)}>
              {t(RULE_KIND_STYLES[rule.kind].label)}
            </span>
            <b className="font-semibold">{rule.text}</b>
          </p>
          {rule.evidence ? <Evidence evidence={rule.evidence} source={rule.source} /> : null}
          <div className="flex gap-2">
            <Button size="sm" disabled={pending === rule.id} onClick={() => answer(rule, true)}>
              {t("Add to brain")}
            </Button>
            <Button size="sm" variant="ghost" disabled={pending === rule.id} onClick={() => answer(rule, false)}>
              {t("Not this")}
            </Button>
          </div>
        </div>
      ))}
      {answered.map((entry) => (
        <div key={entry.rule.id} className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm" role="status">
          <span className={entry.accepted ? "text-[#18794e]" : "text-muted-foreground"}>
            {entry.accepted ? t("✓ Added to brain") : t("Dismissed")}
          </span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{entry.rule.text}</span>
          <Button size="xs" variant="ghost" disabled={pending === entry.rule.id} onClick={() => undo(entry)}>
            {t("Undo")}
          </Button>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
