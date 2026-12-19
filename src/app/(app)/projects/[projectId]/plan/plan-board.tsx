"use client";

import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { QueueButton } from "@/components/app/queue-button";
import { useT } from "@/components/i18n/i18n-provider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { BoardCard, DropReason, GhostCard, dropClasses, useDropTarget, usePlan } from "./plan-cards";
import { BOARD_COLUMNS, type Item, type Rubric, type Status, type Suggestion } from "./plan-rules";
import { QuickAdd } from "./quick-add";

/** One tinted lane per status: the header, count and cards live inside the same panel. */
function Column({
  status,
  hint,
  empty,
  items,
  ideas,
  rubrics,
  defaultRubric,
}: {
  status: Status;
  hint: string;
  empty: string;
  items: Item[];
  ideas: Suggestion[];
  rubrics: Rubric[];
  defaultRubric?: string;
}) {
  const plan = usePlan();
  const style = STATUS_STYLES[status];
  const [attachDrop, target] = useDropTarget(`col:${status}`);
  const t = useT();
  const label = t(style.label);
  return (
    <section
      ref={attachDrop}
      aria-label={`${label}: ${t(hint)}. ${t(items.length === 1 ? "{count} post" : "{count} posts", { count: items.length })}${ideas.length ? `, ${t("{count} AI ideas", { count: ideas.length })}` : ""}`}
      className={cn(
        // The status tint mixed ~55/45 with the page panel: the section's own bg is the status colour, a panel layer sits on top of it.
        // Fixed to the screen height; each column scrolls inside, so the board never grows past the window.
        "relative isolate flex h-[calc(100dvh-24rem)] min-h-[340px] w-[78vw] max-w-72 shrink-0 snap-start flex-col gap-2 rounded-2xl p-2 transition sm:w-64 lg:w-auto lg:max-w-none lg:shrink",
        "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-panel/45",
        style.className,
        dropClasses(target),
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-1.5 px-1.5">
        <Tooltip>
          <TooltipTrigger render={<h2 className="inline-flex items-center gap-1.5 text-[13px] font-semibold" />}>
            <span aria-hidden="true">{style.symbol}</span>
            {label}
          </TooltipTrigger>
          <TooltipContent>{t(hint)}</TooltipContent>
        </Tooltip>
        <span aria-hidden="true" className="ml-auto text-xs text-muted-foreground tabular-nums">
          {items.length}
        </span>
        {status === "idea" && plan.role !== "reviewer" ? (
          <QuickAdd
            projectId={plan.projectId}
            rubrics={rubrics}
            defaultRubric={defaultRubric}
            align="start"
            trigger={
              <button
                type="button"
                aria-label={t("New idea")}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground/70 transition hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <PlusIcon className="size-4" />
              </button>
            }
          />
        ) : null}
      </header>
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-1 pb-1">
      {target.dragging && target.reason ? (
        <span className="self-center">
          <DropReason target={target} />
        </span>
      ) : null}
      {ideas.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="px-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{t("Proposed")} · {ideas.length}</span>
          {ideas.map((idea) => (
            <GhostCard key={idea.id} idea={idea} variant="board" />
          ))}
        </div>
      ) : null}
      {items.map((item) =>
        status === "approved" && plan.role !== "reviewer" ? (
          // Approved: one click into the channel's next free posting time. Outside the card link (no nested buttons).
          <div key={item.id} className="flex flex-col gap-1">
            <BoardCard item={item} />
            <QueueButton
              projectId={plan.projectId}
              itemId={item.id}
              channelId={item.channel_id}
              status={item.status}
              variant="ghost"
              size="xs"
              className="self-start text-foreground/75"
            />
          </div>
        ) : (
          <BoardCard key={item.id} item={item} />
        ),
      )}
      {items.length === 0 && ideas.length === 0 ? (
        <div className="flex h-[72px] shrink-0 items-center justify-center rounded-xl border-[1.5px] border-dashed border-current/20 px-3 text-center text-xs text-muted-foreground">
          {t(empty)}
        </div>
      ) : null}
      </div>
    </section>
  );
}

export function PlanBoard({
  items,
  ideas,
  statusFilter,
  rubrics,
  defaultRubric,
}: {
  items: Item[];
  ideas: Suggestion[];
  statusFilter: Status[];
  rubrics: Rubric[];
  defaultRubric?: string;
}) {
  const [showPublished, setShowPublished] = useState(false);
  const columns = statusFilter.length ? BOARD_COLUMNS.filter((c) => statusFilter.includes(c.status)) : BOARD_COLUMNS;
  const published = items.filter((i) => i.status === "published");
  const showPublishedRow = statusFilter.length === 0 || statusFilter.includes("published");
  const t = useT();
  return (
    <div className="flex flex-col gap-4">
      {columns.length > 0 ? (
        <div
          className={cn(
            "-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-2 lg:grid lg:overflow-visible",
            columns.length === 5 ? "lg:grid-cols-5" : columns.length === 4 ? "lg:grid-cols-4" : columns.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2",
          )}
        >
          {columns.map((c) => (
            <Column
              key={c.status}
              status={c.status}
              hint={c.hint}
              empty={c.empty}
              items={items.filter((i) => i.status === c.status)}
              ideas={c.status === "idea" ? ideas : []}
              rubrics={rubrics}
              defaultRubric={defaultRubric}
            />
          ))}
        </div>
      ) : null}
      {showPublishedRow ? (
        <section className="rounded-xl border bg-card/60">
          <button
            type="button"
            aria-expanded={showPublished}
            onClick={() => setShowPublished((v) => !v)}
            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm"
          >
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES.published.className)}>
              <span aria-hidden="true">{STATUS_STYLES.published.symbol}</span> {t("Published")}
            </span>
            <span className="text-muted-foreground">
              {published.length === 0 ? t("Nothing published this month yet") : t("{count} this month", { count: published.length })}
            </span>
            {published.length > 0 ? <ChevronDownIcon className={cn("ml-auto size-4 text-muted-foreground transition", showPublished && "rotate-180")} /> : null}
          </button>
          {showPublished && published.length > 0 ? (
            <div className="grid gap-2.5 border-t p-3 sm:grid-cols-2 lg:grid-cols-4">
              {published.map((item) => (
                <BoardCard key={item.id} item={item} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
