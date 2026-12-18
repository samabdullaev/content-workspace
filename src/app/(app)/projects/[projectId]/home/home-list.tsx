"use client";

import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker, formatDay } from "@/components/app/controls/date-picker";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { moveItems, resolveProposedRule } from "./actions";
import { type HomeTab, useHome } from "./home-context";
import { ItemRow } from "./item-row";
import { PlanMonthButton } from "./home-header";
import { AddIdeaPopover } from "./row-popovers";
import type { HomeItem, HomeListData, ProposedRule } from "./types";

const TABS: HomeTab[] = ["today", "review", "upcoming"];

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || Boolean(el.closest("[role=dialog],[role=menu],[role=listbox]"));
}

/** J/K move between rows, Enter runs the row's main action, A approves, Space peeks, S moves the date, O opens, R sends back, N adds notes, Z undoes, 1–3 switch tabs. */
function useKeyboard(listRef: React.RefObject<HTMLDivElement | null>) {
  const { setTab, runUndo } = useHome();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const root = listRef.current;
      if (!root) return;
      const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-home-row]"));
      const current = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-home-row]") ?? null;
      const index = current ? rows.indexOf(current) : -1;
      const click = (selector: string) => {
        const target = current?.querySelector<HTMLElement>(selector);
        if (!target) return false;
        e.preventDefault();
        target.click();
        return true;
      };
      const key = e.key.toLowerCase();
      if (key === "j" || key === "k") {
        if (rows.length === 0) return;
        e.preventDefault();
        const next = key === "j" ? Math.min(index + 1, rows.length - 1) : Math.max(index - 1, 0);
        rows[index === -1 ? 0 : next].focus();
        rows[index === -1 ? 0 : next].scrollIntoView({ block: "nearest" });
      } else if (["1", "2", "3"].includes(key)) {
        e.preventDefault();
        setTab(TABS[Number(key) - 1]);
      } else if (key === "z") {
        if (runUndo()) e.preventDefault();
      } else if (!current || document.activeElement !== current) {
        // The remaining keys act on the focused row itself, not on a button inside it.
        return;
      } else if (key === "enter") {
        click("[data-primary]");
      } else if (key === "a") {
        click("[data-approve]");
      } else if (key === " ") {
        click("[data-peek]");
      } else if (key === "s") {
        click("[data-move] button");
      } else if (key === "o") {
        click("[data-open]");
      } else if (key === "n") {
        click("[data-notes]");
      } else if (key === "r") {
        // Send back sits in the Peek panel, so the post is read before it goes back.
        if (!click("[data-sendback]")) click("[data-peek]");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listRef, setTab, runUndo]);
}

function GroupHeader({ id, title, count, tone, action }: { id: string; title: string; count: number; tone?: "brand"; action?: React.ReactNode }) {
  return (
    <div id={id} className="sticky top-0 z-10 flex h-10 scroll-mt-4 items-center justify-between gap-2 bg-panel px-2">
      <h3 className="flex items-center gap-2 text-[13px] font-semibold">
        {title}
        <span className={cn("rounded-full bg-muted px-1.5 text-xs font-medium", tone === "brand" && "bg-brand-soft text-brand-ink")}>{count}</span>
      </h3>
      {action}
    </div>
  );
}

function Rows({ projectId, items, today }: { projectId: string; items: HomeItem[]; today: string }) {
  return (
    <ul className="flex flex-col">
      {items.map((item) => (
        <ItemRow key={item.id} projectId={projectId} item={item} today={today} />
      ))}
    </ul>
  );
}

function RescheduleAll({ projectId, items }: { projectId: string; items: HomeItem[] }) {
  const { setUndo } = useHome();
  const [pending, startTransition] = useTransition();
  const move = (iso: string) => {
    if (!iso) return;
    const previous = items.map((i) => ({ id: i.id, planned_for: i.plannedFor }));
    startTransition(async () => {
      const res = await moveItems(projectId, items.map((i) => ({ id: i.id, planned_for: iso })));
      if (res.error) return void toast.error(res.error);
      const undo = async () => {
        const back = await moveItems(projectId, previous);
        if (back.error) toast.error(back.error);
      };
      setUndo(() => void undo());
      toast(`Moved ${items.length} post${items.length === 1 ? "" : "s"} to ${formatDay(iso)}`, {
        action: { label: "Undo (Z)", onClick: () => void undo() },
      });
    });
  };
  return (
    <DatePicker
      aria-label="Reschedule all overdue posts"
      value=""
      placeholder={pending ? "Moving…" : "Reschedule all…"}
      clearable={false}
      onChange={move}
      className="h-7 w-auto gap-1.5 px-2 text-xs"
    />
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
    <li data-home-row tabIndex={0} className="group/row flex flex-col gap-2 rounded-lg px-2 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <AiMark className="mt-0.5 size-6 rounded-md" />
        <div className="flex min-w-0 flex-col">
          <span className="text-sm leading-snug">
            <span className={cn("mr-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium", kind.className)}>{kind.label}</span>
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
      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
        <Button size="sm" variant="outline" data-primary disabled={pending} onClick={() => resolve(true)}>
          Add rule
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => resolve(false)}>
          Not this
        </Button>
      </div>
    </li>
  );
}

function TodayPanel({ projectId, data }: { projectId: string; data: HomeListData }) {
  const { overdue, dueToday, ready, rules, today } = data;
  const empty = overdue.length + dueToday.length + ready.length + rules.length === 0;
  const tomorrow = data.upcoming[1]?.iso ?? today;
  return (
    <div className="flex flex-col gap-3">
      {overdue.length ? (
        <section aria-label="Overdue">
          <GroupHeader id="group-overdue" title="Overdue" count={overdue.length} tone="brand" action={<RescheduleAll projectId={projectId} items={overdue} />} />
          <Rows projectId={projectId} items={overdue} today={today} />
        </section>
      ) : null}
      {dueToday.length ? (
        <section aria-label="Today">
          <GroupHeader id="group-today" title="Today" count={dueToday.length} />
          <Rows projectId={projectId} items={dueToday} today={today} />
        </section>
      ) : null}
      {ready.length ? (
        <section aria-label="Ready to publish">
          <GroupHeader id="group-ready" title="Ready to publish" count={ready.length} />
          <Rows projectId={projectId} items={ready} today={today} />
        </section>
      ) : null}
      {rules.length ? (
        <section aria-label="Ideas from your edits">
          <GroupHeader id="group-rules" title="Rules from your edits" count={rules.length} />
          <ul className="flex flex-col">
            {rules.map((r) => (
              <RuleRow key={r.id} projectId={projectId} rule={r} />
            ))}
          </ul>
        </section>
      ) : null}

      {empty ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed px-4 py-6">
          <p className="text-sm">
            Nothing needs you today.{data.nextPost ? <span className="text-muted-foreground"> Next post goes out {data.nextPost}.</span> : null}
          </p>
          <div className="flex flex-wrap gap-2">
            {data.hasAnyPost ? null : <PlanMonthButton projectId={projectId} label={`Plan ${data.monthLabel}`} />}
            <AddIdeaPopover projectId={projectId} iso={tomorrow} label="Add idea for tomorrow" className="border border-border" />
          </div>
        </div>
      ) : null}

      {data.suggestionCount > 0 ? (
        <Link
          href={`/projects/${projectId}/plan`}
          className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted/50"
        >
          <AiMark className="size-5 rounded-md" />
          <span>
            {data.suggestionCount} AI idea{data.suggestionCount === 1 ? "" : "s"} waiting for you
          </span>
          <span className="ml-auto text-muted-foreground">Review on Plan →</span>
        </Link>
      ) : null}
    </div>
  );
}

function UpcomingPanel({ projectId, data }: { projectId: string; data: HomeListData }) {
  return (
    <div className="flex flex-col gap-1">
      {data.upcoming.map((day, i) => (
        <section key={day.iso} id={`day-${day.iso}`} aria-label={formatDay(day.iso)} className="scroll-mt-4">
          <div className="sticky top-0 z-10 flex h-9 items-center gap-2 bg-panel px-2 text-[13px] font-semibold">
            {formatDay(day.iso)}
            {i === 0 ? <span className="rounded-full bg-brand px-1.5 text-[11px] font-medium text-white">Today</span> : null}
          </div>
          {day.items.length ? (
            <Rows projectId={projectId} items={day.items} today={data.today} />
          ) : (
            <div className="hatch mx-2 mb-1 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-1">
              <span className="text-xs text-muted-foreground">Nothing planned</span>
              <AddIdeaPopover projectId={projectId} iso={day.iso} className="h-7 bg-card" />
            </div>
          )}
        </section>
      ))}
      <Link href={`/projects/${projectId}/plan?view=calendar`} className="self-start px-2 py-2 text-sm text-muted-foreground hover:text-foreground">
        Open the calendar →
      </Link>
    </div>
  );
}

export function HomeList({ projectId, data }: { projectId: string; data: HomeListData }) {
  const { tab, setTab } = useHome();
  const listRef = useRef<HTMLDivElement>(null);
  useKeyboard(listRef);
  const todayCount = data.overdue.length + data.dueToday.length + data.ready.length + data.rules.length;
  const upcomingCount = data.upcoming.reduce((n, d) => n + d.items.length, 0);
  const counts: Record<HomeTab, number> = { today: todayCount, review: data.review.length, upcoming: upcomingCount };
  const labels: Record<HomeTab, string> = { today: "Today", review: "Review", upcoming: "Upcoming" };

  return (
    <div ref={listRef} id="home-list" className="min-w-0">
      <Tabs value={tab} onValueChange={(v) => setTab(v as HomeTab)} className="gap-3">
        <TabsList className="w-full sm:w-fit">
          {TABS.map((t, i) => (
            <TabsTrigger key={t} value={t} className="gap-1.5 px-3">
              {labels[t]}
              <span className="text-xs text-muted-foreground tabular-nums">{counts[t]}</span>
              <span className="sr-only">(key {i + 1})</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="today">
          <TodayPanel projectId={projectId} data={data} />
        </TabsContent>
        <TabsContent value="review">
          {data.review.length ? (
            <section aria-label="Waiting for review">
              <GroupHeader
                id="group-review"
                title="Waiting for review"
                count={data.review.length}
                action={
                  <Link href={`/projects/${projectId}/plan?status=in_review`} className="text-xs text-muted-foreground hover:text-foreground">
                    Open in Plan →
                  </Link>
                }
              />
              <Rows projectId={projectId} items={data.review} today={data.today} />
            </section>
          ) : (
            <p className="rounded-xl border border-dashed px-4 py-6 text-sm text-muted-foreground">Nothing waiting. Enjoy the quiet.</p>
          )}
        </TabsContent>
        <TabsContent value="upcoming">
          <UpcomingPanel projectId={projectId} data={data} />
        </TabsContent>
      </Tabs>
      <p className="mt-4 hidden text-xs text-muted-foreground lg:block">
        Keys: <kbd>J</kbd>/<kbd>K</kbd> move · <kbd>Enter</kbd> main action · <kbd>A</kbd> approve · <kbd>Space</kbd> peek · <kbd>S</kbd> move date · <kbd>Z</kbd> undo · <kbd>1</kbd>–<kbd>3</kbd> tabs
      </p>
    </div>
  );
}
