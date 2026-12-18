"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RULE_KIND_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { addRule, deleteRule, type ActionState } from "./actions";

type Rule = Pick<Database["public"]["Tables"]["brand_rules"]["Row"], "id" | "kind" | "text" | "source">;

function RuleRow({ projectId, rule }: { projectId: string; rule: Rule }) {
  const [pending, startTransition] = useTransition();
  const style = RULE_KIND_STYLES[rule.kind];
  return (
    <li className={cn("flex items-start gap-3 py-3", pending && "opacity-50")}>
      <span className={cn("mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", style.className)}>{style.label}</span>
      <span className="flex-1 text-sm leading-relaxed">{rule.text}</span>
      {rule.source === "edit" ? <span className="text-xs text-muted-foreground">from your edit</span> : null}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Remove rule: ${rule.text}`}
        disabled={pending}
        onClick={() => startTransition(() => deleteRule(projectId, rule.id))}
      >
        Remove
      </Button>
    </li>
  );
}

export function RulesList({ projectId, rules }: { projectId: string; rules: Rule[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addRule.bind(null, projectId), {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-heading text-base font-semibold">Rules</h2>
      <p className="mt-1 text-sm text-muted-foreground">Every draft follows these. Most of a brand&apos;s taste is what it never does.</p>
      {rules.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">No rules yet.</p>
      ) : (
        <ul className="mt-2 divide-y">
          {rules.map((rule) => (
            <RuleRow key={rule.id} projectId={projectId} rule={rule} />
          ))}
        </ul>
      )}
      <form ref={formRef} action={action} className="mt-3 flex flex-wrap gap-2 border-t pt-4">
        <select name="kind" defaultValue="never" aria-label="Rule type" className="h-8 rounded-lg border bg-transparent px-2 text-sm">
          {Object.entries(RULE_KIND_STYLES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Input name="text" placeholder="e.g. Never open with a greeting" aria-label="Rule" className="min-w-56 flex-1" maxLength={500} />
        <Button type="submit" variant="outline" disabled={pending}>
          Add rule
        </Button>
        {state.error ? <p role="alert" className="basis-full text-sm text-destructive">{state.error}</p> : null}
      </form>
    </section>
  );
}
