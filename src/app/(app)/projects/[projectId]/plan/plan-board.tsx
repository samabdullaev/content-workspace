"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { BoardCard, DropReason, GhostCard, dropClasses, useDropTarget } from "./plan-cards";
import { BOARD_COLUMNS, type Item, type Status, type Suggestion } from "./plan-rules";

function Column({ status, hint, empty, items, ideas }: { status: Status; hint: string; empty: string; items: Item[]; ideas: Suggestion[] }) {
  const style = STATUS_STYLES[status];
  const [attachDrop, target] = useDropTarget(`col:${status}`);
  return (
    <section
      aria-label={`${style.label}, ${items.length} posts`}
      className="flex w-[78vw] max-w-72 shrink-0 snap-start flex-col gap-2.5 sm:w-64 lg:w-auto lg:max-w-none lg:shrink"
    >
      <header className="flex flex-col gap-0.5 px-0.5">
        <span className={cn("inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-xs font-medium", style.className)}>
          <span aria-hidden="true">{style.symbol}</span> {style.label}
          <span className="rounded-full bg-white px-1.5 text-[11px] text-foreground">{items.length}</span>
        </span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </header>
      <div
        ref={attachDrop}
        className={cn("flex min-h-40 flex-1 flex-col gap-2.5 rounded-xl p-1 transition", dropClasses(target))}
      >
        {target.dragging && target.reason ? (
          <span className="self-center">
            <DropReason target={target} />
          </span>
        ) : null}
        {ideas.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="px-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Proposed · {ideas.length}</span>
            {ideas.map((idea) => (
              <GhostCard key={idea.id} idea={idea} variant="board" />
            ))}
          </div>
        ) : null}
        {items.map((item) => (
          <BoardCard key={item.id} item={item} />
        ))}
        {items.length === 0 && ideas.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border-[1.5px] border-dashed p-4 text-center text-xs text-muted-foreground">
            {empty}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function PlanBoard({ items, ideas, statusFilter }: { items: Item[]; ideas: Suggestion[]; statusFilter: Status[] }) {
  const [showPublished, setShowPublished] = useState(false);
  const columns = statusFilter.length ? BOARD_COLUMNS.filter((c) => statusFilter.includes(c.status)) : BOARD_COLUMNS;
  const published = items.filter((i) => i.status === "published");
  const showPublishedRow = statusFilter.length === 0 || statusFilter.includes("published");
  return (
    <div className="flex flex-col gap-4">
      {columns.length > 0 ? (
        <div
          className={cn(
            "-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 lg:grid lg:overflow-visible",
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
              <span aria-hidden="true">{STATUS_STYLES.published.symbol}</span> Published
            </span>
            <span className="text-muted-foreground">
              {published.length === 0 ? "Nothing published this month yet" : `${published.length} this month`}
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
