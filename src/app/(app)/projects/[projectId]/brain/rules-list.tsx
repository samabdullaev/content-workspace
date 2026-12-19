"use client";

import { MoreHorizontalIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { addRule, deleteRule, resolveRule, restoreRule, updateRule } from "./actions";
import { formatDay, RULE_PLACEHOLDERS, RULE_SOURCE_LABELS, type Rule } from "./fields";

type Kind = Rule["kind"];
type Filter = Kind | "all";
type OptimisticAction = { type: "delete"; id: string } | { type: "update"; id: string; patch: Partial<Pick<Rule, "kind" | "text">> };

const KINDS = Object.keys(RULE_KIND_STYLES) as Kind[];

function KindPill({ kind, className }: { kind: Kind; className?: string }) {
  const t = useT();
  const style = RULE_KIND_STYLES[kind];
  return <span className={cn("inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", style.className, className)}>{t(style.label)}</span>;
}

// ---------- proposed from edits ----------

export function ProposedRules({ projectId, rules }: { projectId: string; rules: Rule[] }) {
  const t = useT();
  if (rules.length === 0) return null;
  return (
    <section aria-label={t("Proposed rules")} className="rounded-2xl border border-dashed border-[#ffb497] bg-[#fffbf8] p-4 sm:p-5">
      <h2 className="font-heading text-base font-semibold">
        {t("Proposed for you")} <span className="text-brand-ink">· {rules.length}</span>
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{t("Postbrain noticed a pattern in how you change drafts. Add the ones you mean.")}</p>
      <ul className="mt-3 grid gap-2 lg:grid-cols-2">
        {rules.map((rule) => (
          <ProposedRule key={rule.id} projectId={projectId} rule={rule} />
        ))}
      </ul>
    </section>
  );
}

function ProposedRule({ projectId, rule }: { projectId: string; rule: Rule }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  function resolve(accept: boolean) {
    startTransition(async () => {
      const res = await resolveRule(projectId, rule.id, accept);
      if (res.error) toast.error(res.error);
      else toast.success(accept ? t("Rule added.") : t("Dismissed."));
    });
  }
  return (
    <li className={cn("flex flex-col gap-2 rounded-xl border bg-card p-3", pending && "opacity-60")}>
      <div className="flex items-start gap-2">
        <KindPill kind={rule.kind} className="mt-0.5" />
        <span className="min-w-0 flex-1 text-sm leading-relaxed break-words">{rule.text}</span>
      </div>
      {rule.evidence ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t(rule.source === "results" ? "From your results:" : rule.source === "history" ? "From your past posts:" : rule.source === "agent" ? "You told your AI assistant:" : "Because you changed:")}{" "}
          <span className="text-foreground/80">{rule.evidence}</span>
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button size="sm" disabled={pending} onClick={() => resolve(true)}>
          {t("Add rule")}
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => resolve(false)}>
          {t("Not this")}
        </Button>
      </div>
    </li>
  );
}

// ---------- active rules rail ----------

export function RulesList({ projectId, rules: serverRules }: { projectId: string; rules: Rule[] }) {
  const [rules, applyOptimistic] = useOptimistic(serverRules, (state: Rule[], action: OptimisticAction) =>
    action.type === "delete"
      ? state.filter((r) => r.id !== action.id)
      : state.map((r) => (r.id === action.id ? { ...r, ...action.patch } : r)),
  );
  const t = useT();
  const [, startTransition] = useTransition();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses search, unless the user is typing somewhere.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true], [role=menu], [role=listbox]")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = Object.fromEntries(KINDS.map((k) => [k, rules.filter((r) => r.kind === k).length])) as Record<Kind, number>;
  const q = deferredQuery.trim().toLowerCase();
  const visible = rules.filter((r) => (filter === "all" || r.kind === filter) && (!q || r.text.toLowerCase().includes(q)));

  function update(rule: Rule, patch: Partial<Pick<Rule, "kind" | "text">>) {
    startTransition(async () => {
      applyOptimistic({ type: "update", id: rule.id, patch });
      const res = await updateRule(projectId, rule.id, patch);
      if (res.error) toast.error(res.error);
    });
  }

  function remove(rule: Rule) {
    startTransition(async () => {
      applyOptimistic({ type: "delete", id: rule.id });
      const res = await deleteRule(projectId, rule.id);
      if (res.error || !res.rule) {
        toast.error(res.error ?? t("Couldn't delete the rule."));
        return;
      }
      const deleted = res.rule;
      toast(t("Rule deleted"), {
        description: deleted.text.length > 60 ? `${deleted.text.slice(0, 60)}…` : deleted.text,
        action: {
          label: t("Undo"),
          onClick: () => {
            startTransition(async () => {
              const undo = await restoreRule(projectId, deleted);
              if (undo.error) toast.error(undo.error);
            });
          },
        },
      });
    });
  }

  return (
    <section
      aria-label={t("Rules")}
      className="flex min-w-0 flex-col rounded-2xl border bg-card xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)]"
    >
      <div className="flex flex-col gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="font-heading text-base font-semibold">
            {t("Rules")} <span className="font-normal text-muted-foreground">· {rules.length}</span>
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("Every draft follows these. Most of a brand's taste is what it never does.")}</p>
        </div>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList className="w-full max-w-full overflow-x-auto">
            <TabsTrigger value="all">
              {t("All")} <Count n={rules.length} />
            </TabsTrigger>
            {KINDS.map((k) => (
              <TabsTrigger key={k} value={k}>
                {t(RULE_KIND_STYLES[k].label)} <Count n={counts[k]} />
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={t("Search rules")}
            aria-label={t("Search rules")}
            className="h-9 pr-9 pl-8"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[11px] text-muted-foreground sm:block">
            /
          </kbd>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
        {rules.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">{t("No rules yet. Edit a draft and Postbrain learns them, or add one below.")}</p>
        ) : visible.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">{q ? t("No rules match “{query}”.", { query: deferredQuery.trim() }) : t("No rules match.")}</p>
        ) : (
          <ul className="divide-y">
            {visible.map((rule) => (
              <RuleRow key={rule.id} projectId={projectId} rule={rule} onUpdate={(patch) => update(rule, patch)} onDelete={() => remove(rule)} />
            ))}
          </ul>
        )}
      </div>

      <AddRuleForm projectId={projectId} />
    </section>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{n}</span>;
}

function RuleRow({
  projectId,
  rule,
  onUpdate,
  onDelete,
}: {
  projectId: string;
  rule: Rule;
  onUpdate: (patch: Partial<Pick<Rule, "kind" | "text">>) => void;
  onDelete: () => void;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);

  return (
    <li className="flex items-start gap-1 py-3">
      <div className="min-w-0 flex-1">
        {editing ? (
          <RuleTextEditor
            initial={rule.text}
            onCancel={() => setEditing(false)}
            onSave={(text) => {
              setEditing(false);
              if (text !== rule.text) onUpdate({ text });
            }}
          />
        ) : (
          <p className="text-sm leading-relaxed break-words">
            <KindPill kind={rule.kind} className="mr-2 align-[1px]" />
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="cursor-text rounded-sm text-left hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              aria-label={t("Edit rule: {rule}", { rule: rule.text })}
            >
              {rule.text}
            </button>
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <SourceChip projectId={projectId} rule={rule} />
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button type="button" variant="ghost" size="icon-sm" className="-mr-1.5 text-muted-foreground" aria-label={t("Actions for rule: {rule}", { rule: rule.text })} />}
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => setEditing(true)}>{t("Edit text")}</DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>{t("Change kind")}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("Kind")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={rule.kind} onValueChange={(v) => v !== rule.kind && onUpdate({ kind: v as Kind })}>
                  {KINDS.map((k) => (
                    <DropdownMenuRadioItem key={k} value={k}>
                      {t(RULE_KIND_STYLES[k].label)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2Icon />
            {t("Delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function RuleTextEditor({ initial, onSave, onCancel }: { initial: string; onSave: (text: string) => void; onCancel: () => void }) {
  const t = useT();
  const [text, setText] = useState(initial);
  const valid = text.trim().length >= 3;
  return (
    <div className="flex flex-col gap-2">
      <Textarea
        autoFocus
        aria-label={t("Rule text")}
        value={text}
        maxLength={500}
        onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (valid) onSave(text.trim());
          } else if (e.key === "Escape") {
            e.preventDefault();
            onCancel();
          }
        }}
        className="min-h-16"
      />
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-xs text-muted-foreground">{t("Enter to save · Esc to cancel")}</span>
        <Button type="button" variant="ghost" size="xs" onClick={onCancel}>
          {t("Cancel")}
        </Button>
        <Button type="button" size="xs" disabled={!valid} onClick={() => onSave(text.trim())}>
          {t("Save")}
        </Button>
      </div>
    </div>
  );
}

function SourceChip({ projectId, rule }: { projectId: string; rule: Rule }) {
  const t = useT();
  const label = t(RULE_SOURCE_LABELS[rule.source]);
  if (rule.source !== "edit" && rule.source !== "results" && rule.source !== "history" && rule.source !== "agent") return <span>{label}</span>;
  const text = `${label} · ${formatDay(rule.created_at)}`;
  if (!rule.evidence && !rule.item_id) return <span>{text}</span>;
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="rounded-full border border-dashed border-[#ffb497] px-2 py-px text-brand-ink transition-colors hover:bg-[#fffbf8]"
          />
        }
      >
        {text}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)]">
        <p className="text-xs font-medium text-muted-foreground">{t("Why Postbrain suggested this")}</p>
        {rule.evidence ? (
          <p className="text-sm leading-relaxed break-words">
            {t(rule.source === "results" ? "From your results:" : rule.source === "history" ? "From your past posts:" : rule.source === "agent" ? "You told your AI assistant:" : "Because you changed:")}{" "}
            {rule.evidence}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t("No change was recorded for this rule.")}</p>
        )}
        {rule.item_id ? (
          <Link href={`/projects/${projectId}/items/${rule.item_id}`} className="text-sm font-medium underline-offset-4 hover:underline">
            {t("Open the post →")}
          </Link>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function AddRuleForm({ projectId }: { projectId: string }) {
  const t = useT();
  const [kind, setKind] = useState<Kind>("never");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await addRule(projectId, { kind, text });
      if (res.error) {
        setError(res.error);
        return;
      }
      setText("");
      toast.success(t("{kind} rule added.", { kind: t(RULE_KIND_STYLES[kind].label) }));
      inputRef.current?.focus();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t bg-card p-4 sm:rounded-b-2xl sm:p-5">
      <div className="flex gap-2">
        <SelectField
          aria-label={t("Rule kind")}
          value={kind}
          onValueChange={(v) => v && setKind(v as Kind)}
          className="w-28 shrink-0"
          options={KINDS.map((k) => ({ value: k, label: t(RULE_KIND_STYLES[k].label) }))}
        />
        <Input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(RULE_PLACEHOLDERS[kind])}
          aria-label={t("New rule")}
          className="h-10 min-w-0 flex-1"
          maxLength={500}
        />
        <Button type="submit" size="icon" disabled={pending || text.trim().length < 3} aria-label={t("Add rule")}>
          <PlusIcon />
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}
