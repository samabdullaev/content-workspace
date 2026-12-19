"use client";

import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { resolveProposedRule } from "./actions";
import { ItemRow } from "./item-row";
import { SectionTitle } from "./section-title";
import type { HomeItem, NeedsYou, ProposedRule } from "./types";

// Where a proposed rule came from, in the words the user knows.
const RULE_ORIGIN: Record<ProposedRule["source"], string> = {
  edit: "From your edit",
  results: "From your results",
  history: "From your past posts",
  onboarding: "From your answers",
  manual: "Added by you",
  agent: "From your AI assistant",
};

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) ||
    Boolean(el.closest("[role=dialog],[role=menu],[role=listbox]"))
  );
}

/** The only Home shortcuts: J/K move between rows, Enter runs the focused row's main action. */
function useRowKeys(listRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || isTyping(e.target)) return;
      const root = listRef.current;
      if (!root) return;
      const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-home-row]"));
      const current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const index = current ? rows.indexOf(current) : -1;
      const key = e.key.toLowerCase();
      if (key === "j" || key === "k") {
        if (rows.length === 0) return;
        e.preventDefault();
        const next = index === -1 ? 0 : key === "j" ? Math.min(index + 1, rows.length - 1) : Math.max(index - 1, 0);
        rows[next].focus();
        rows[next].scrollIntoView({ block: "nearest" });
      } else if (key === "enter" && index !== -1) {
        // Only when the row itself has focus, never a button inside it.
        const primary = rows[index].querySelector<HTMLElement>("[data-primary]");
        if (!primary) return;
        e.preventDefault();
        primary.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listRef]);
}

function Group({ title, count, tone, children }: { title: string; count: number; tone?: "brand"; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col">
      <h3 className={cn("px-2 py-1.5 text-[13px] font-semibold", tone === "brand" ? "text-brand-ink" : "text-muted-foreground")}>
        {title} · {count}
      </h3>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

function ItemGroup({ projectId, title, items, today, tone }: { projectId: string; title: string; items: HomeItem[]; today: string; tone?: "brand" }) {
  if (items.length === 0) return null;
  return (
    <Group title={title} count={items.length} tone={tone}>
      {items.map((item) => (
        <ItemRow key={item.id} projectId={projectId} item={item} today={today} />
      ))}
    </Group>
  );
}

function RuleRow({ projectId, rule }: { projectId: string; rule: ProposedRule }) {
  const [pending, startTransition] = useTransition();
  const resolve = (accept: boolean) =>
    startTransition(async () => {
      const res = await resolveProposedRule(projectId, rule.id, accept);
      if (res.error) return void toast.error(res.error);
      toast.success(accept ? "Rule added to Brand brain" : "Dismissed");
    });
  const kind = RULE_KIND_STYLES[rule.kind];
  return (
    <li
      data-home-row
      tabIndex={0}
      className="flex flex-col gap-2 rounded-lg px-2 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50 sm:flex-row sm:items-center sm:gap-3"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <AiMark className="mt-0.5 size-4 rounded" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm leading-snug break-words">
            <span className={`mr-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium ${kind.className}`}>{kind.label}</span>
            {rule.text}
          </span>
          {rule.evidence ? (
            <Tooltip>
              <TooltipTrigger render={<span className="w-fit max-w-full truncate text-xs text-muted-foreground" />}>{RULE_ORIGIN[rule.source]}: {rule.evidence}</TooltipTrigger>
              <TooltipContent className="max-w-96 whitespace-pre-wrap">{rule.evidence}</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-1.5 sm:shrink-0">
        <Button size="sm" variant="outline" className="h-10 flex-1 sm:h-8 sm:flex-none" data-primary disabled={pending} onClick={() => resolve(true)}>
          Add rule
        </Button>
        <Button size="sm" variant="ghost" className="h-10 sm:h-8" disabled={pending} onClick={() => resolve(false)}>
          Not this
        </Button>
      </div>
    </li>
  );
}

/** Left column: what needs the user today, most urgent first. J/K move between rows, Enter runs the row's main action. */
export function TodoSection({ projectId, today, needs, helper }: { projectId: string; today: string; needs: NeedsYou; helper: string }) {
  const listRef = useRef<HTMLElement>(null);
  useRowKeys(listRef);
  const noPosts = needs.late.length + needs.today.length + needs.review.length + needs.ready.length === 0;
  return (
    <section ref={listRef} aria-labelledby="todo" className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <SectionTitle id="todo" title="To do today" helper={helper} />
      {noPosts ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 px-4 py-4">
          <p className="text-sm font-medium">You&apos;re all caught up for today.</p>
          <Button size="sm" variant="outline" className="h-10 sm:h-8" nativeButton={false} render={<Link href={`/projects/${projectId}/plan?view=calendar`} />}>
            Plan the week
          </Button>
        </div>
      ) : (
        <div className="-mx-2 flex flex-col gap-2">
          <ItemGroup projectId={projectId} title="Late" items={needs.late} today={today} tone="brand" />
          <ItemGroup projectId={projectId} title="Today" items={needs.today} today={today} tone="brand" />
          <ItemGroup projectId={projectId} title="Waiting for your review" items={needs.review} today={today} />
          <ItemGroup projectId={projectId} title="Ready to publish" items={needs.ready} today={today} />
        </div>
      )}
      {needs.rules.length ? (
        <div className="-mx-2">
          <Group title="New rules to review" count={needs.rules.length}>
            {needs.rules.map((r) => (
              <RuleRow key={r.id} projectId={projectId} rule={r} />
            ))}
          </Group>
        </div>
      ) : null}
    </section>
  );
}
