"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { reviewOnboardingRules } from "./actions";
import type { Rule } from "./fields";

// Right after onboarding: the rules Postbrain found arrive as proposals, all checked.
export function OnboardingRulesReview({ projectId, rules }: { projectId: string; rules: Rule[] }) {
  const router = useRouter();
  const [kept, setKept] = useState(() => new Set(rules.map((r) => r.id)));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle(id: string, on: boolean) {
    const next = new Set(kept);
    if (on) next.add(id);
    else next.delete(id);
    setKept(next);
  }

  function submit() {
    setError(null);
    const ids = rules.filter((r) => kept.has(r.id)).map((r) => r.id);
    startTransition(async () => {
      const res = await reviewOnboardingRules(projectId, ids);
      if (res.error) {
        setError(res.error);
        return;
      }
      toast.success(ids.length > 0 ? `Kept ${ids.length} ${ids.length === 1 ? "rule" : "rules"}. Your brand brain is ready.` : "Your brand brain is ready.", {
        action: { label: "Go to Plan", onClick: () => router.push(`/projects/${projectId}/plan`) },
      });
    });
  }

  const n = kept.size;
  return (
    <section aria-label="Review rules" className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <AiMark className="size-8 shrink-0" />
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold">
            Postbrain found {rules.length} {rules.length === 1 ? "rule" : "rules"}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Keep the ones that sound like you. Unchecked rules are dropped; you can add your own any time.</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 md:grid-cols-2">
        {rules.map((rule) => {
          const on = kept.has(rule.id);
          const style = RULE_KIND_STYLES[rule.kind];
          return (
            <li key={rule.id}>
              <label
                className={cn(
                  "flex h-full cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  on ? "border-foreground/20 bg-background" : "border-dashed text-muted-foreground",
                )}
              >
                <Checkbox checked={on} onCheckedChange={(c) => toggle(rule.id, c)} className="mt-0.5" />
                <span className="min-w-0 flex-1 text-sm leading-relaxed break-words">
                  <span className={cn("mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium", style.className)}>{style.label}</span>
                  {rule.text}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={submit} disabled={pending}>
          {pending ? "Saving…" : n > 0 ? `Keep ${n} ${n === 1 ? "rule" : "rules"}` : "Drop all and continue"}
        </Button>
        <Button variant="ghost" onClick={() => setKept(n === rules.length ? new Set() : new Set(rules.map((r) => r.id)))} disabled={pending}>
          {n === rules.length ? "Uncheck all" : "Check all"}
        </Button>
      </div>
    </section>
  );
}
