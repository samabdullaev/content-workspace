"use client";

import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { resolveProposedRule } from "./actions";
import { ItemRow, WeekLine } from "./item-row";
import { AddIdeaPopover } from "./row-popovers";
import type { HomeItem, NeedsYou, ProposedRule, ThisWeek } from "./types";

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

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-2">
      <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{children}</h2>
      {action}
    </div>
  );
}

function Group({ title, count, tone, children }: { title: string; count: number; tone?: "brand"; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col">
      <h3 className={tone === "brand" ? "px-2 py-1.5 text-[13px] font-semibold text-brand-ink" : "px-2 py-1.5 text-[13px] font-semibold"}>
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
              <TooltipTrigger render={<span className="w-fit max-w-full truncate text-xs text-muted-foreground" />}>From your edit: {rule.evidence}</TooltipTrigger>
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

function NeedsYouSection({ projectId, today, tomorrow, needs }: { projectId: string; today: string; tomorrow: string; needs: NeedsYou }) {
  const empty = needs.late.length + needs.today.length + needs.review.length + needs.ready.length + needs.rules.length === 0;
  return (
    <section aria-labelledby="needs-you" className="flex flex-col gap-2">
      <SectionLabel>
        <span id="needs-you">Needs you</span>
      </SectionLabel>
      {empty ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-3">
          <p className="text-sm">Nothing needs you today.</p>
          <AddIdeaPopover projectId={projectId} iso={tomorrow} label="Add idea for tomorrow" className="h-10 sm:h-8" />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <ItemGroup projectId={projectId} title="Late" items={needs.late} today={today} tone="brand" />
          <ItemGroup projectId={projectId} title="Today" items={needs.today} today={today} />
          <ItemGroup projectId={projectId} title="Waiting for review" items={needs.review} today={today} />
          <ItemGroup projectId={projectId} title="Ready to publish" items={needs.ready} today={today} />
          {needs.rules.length ? (
            <Group title="Rules from your edits" count={needs.rules.length}>
              {needs.rules.map((r) => (
                <RuleRow key={r.id} projectId={projectId} rule={r} />
              ))}
            </Group>
          ) : null}
        </div>
      )}
    </section>
  );
}

// Dates are brand-day strings, so format them as UTC to avoid timezone drift.
function weekdayDay(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
}

function ThisWeekSection({ projectId, today, week }: { projectId: string; today: string; week: ThisWeek }) {
  const base = `/projects/${projectId}`;
  const k = week.emptyDays.length;
  return (
    <section aria-labelledby="this-week" className="flex flex-col gap-2">
      <SectionLabel
        action={
          <Link href={`${base}/plan?view=calendar`} className="text-xs text-muted-foreground hover:text-foreground">
            Open Plan →
          </Link>
        }
      >
        <span id="this-week">This week</span>
      </SectionLabel>
      {week.days.length ? (
        <ul className="flex flex-col">
          {week.days.map((day) => (
            <li key={day.iso} className="flex min-w-0 flex-col sm:flex-row sm:items-start sm:gap-1">
              <span className="px-2 pt-1.5 text-xs font-medium text-muted-foreground tabular-nums sm:w-16 sm:shrink-0">{weekdayDay(day.iso)}</span>
              <ul className="flex min-w-0 flex-1 flex-col">
                {day.items.map((item) => (
                  <WeekLine key={item.id} projectId={projectId} item={item} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
      {week.campaigns.map((c) => (
        <Link key={c.id} href={`${base}/campaigns`} className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50">
          <span aria-hidden="true" className="w-4 shrink-0 text-center text-brand-ink">
            ✦
          </span>
          <span className="min-w-0 truncate">
            {c.name} starts {c.day === today ? "today" : weekdayDay(c.day)}
          </span>
        </Link>
      ))}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 text-sm text-muted-foreground">
        <span>
          {k === 0
            ? "Every day this week has a post."
            : k === 7
              ? "Nothing planned for the next 7 days."
              : `${k} of 7 days have nothing planned.`}
        </span>
        {k > 0 ? <AddIdeaPopover projectId={projectId} iso={week.emptyDays[0]} label="Add idea" className="h-10 sm:h-8" /> : null}
      </div>
    </section>
  );
}

export function HomeSections({
  projectId,
  today,
  tomorrow,
  needs,
  week,
}: {
  projectId: string;
  today: string;
  tomorrow: string;
  needs: NeedsYou;
  week: ThisWeek;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  useRowKeys(listRef);
  return (
    <div ref={listRef} className="flex min-w-0 flex-col gap-8">
      <NeedsYouSection projectId={projectId} today={today} tomorrow={tomorrow} needs={needs} />
      <ThisWeekSection projectId={projectId} today={today} week={week} />
    </div>
  );
}
