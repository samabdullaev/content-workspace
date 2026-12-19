"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CheckIcon, Repeat2Icon, XIcon } from "lucide-react";
import Link from "next/link";
import { createContext, useContext } from "react";
import { PlatformMark } from "@/components/app/platform-mark";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PLATFORMS, RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import type { T } from "@/lib/i18n/translate";
import { itemReason } from "@/lib/item-reason";
import { ruleLabel } from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import {
  brandTimeOf,
  canDragOnBoard,
  canDragOnCalendar,
  dayOf,
  formatDay,
  isLate,
  type Channel,
  type DropCheck,
  type Item,
  type Role,
  type Rubric,
  type Suggestion,
} from "./plan-rules";

export type DragSource = { kind: "item"; item: Item } | { kind: "idea"; idea: Suggestion };

type PlanCtx = {
  projectId: string;
  today: string;
  role: Role;
  rubrics: Map<string, Rubric>;
  channels: Map<string, Channel>;
  /** What is being dragged right now, if anything. */
  active: DragSource | null;
  /** Whether the dragged thing may land on a drop target id ("col:idea", "day:2026-12-22", "tray"). */
  check: (targetId: string) => DropCheck | null;
  /** True right after a drag ended, so the click that follows a drop doesn't open the post. */
  consumeClick: () => boolean;
  accept: (idea: Suggestion, day?: string) => void;
  skip: (idea: Suggestion) => void;
  pendingIdeas: boolean;
};

const Ctx = createContext<PlanCtx | null>(null);
export const PlanProvider = Ctx.Provider;
export function usePlan() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePlan must be used inside PlanProvider");
  return ctx;
}

/** Rubric colour as a 3px bar on the left edge. The parent needs `relative overflow-hidden`. No rubric = grey. */
export function RubricBar({ rubric, className }: { rubric?: Rubric; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("absolute inset-y-0 left-0 w-[3px]", !rubric && "bg-muted-foreground/35", className)}
      style={rubric ? { backgroundColor: RUBRIC_COLOR_STYLES[rubric.color].bar } : undefined}
    />
  );
}

/** "Telegram · UzTech", or "No channel" for posts that can't publish yet. */
export function channelLabel(t: T, channel?: Channel) {
  return channel ? `${PLATFORMS[channel.platform].label} · ${channel.name}` : t("No channel");
}

/** Everything a chip or card shows, as words: for aria-labels and tooltips, so nothing relies on colour or icon alone. */
function describe(t: T, item: Item, rubric: Rubric | undefined, channel: Channel | undefined, late: boolean) {
  const parts = [channelLabel(t, channel), rubric?.name ?? t("No pillar"), t(STATUS_STYLES[item.status].label)];
  if (item.status === "scheduled" && item.scheduled_at) parts.push(brandTimeOf(item.scheduled_at));
  if (late) parts.push(t("late"));
  if (item.recurrence_id) parts.push(repeatsLabel(t, item));
  return parts.join(", ");
}

/** "repeats every Fri", "repeats every 30 days" (just "repeats" if the rule is gone). */
export function repeatsLabel(t: T, item: Pick<Item, "recurrence">) {
  return item.recurrence ? t("repeats {rule}", { rule: ruleLabel(item.recurrence) }) : t("repeats");
}

/** ↻ on posts that belong to a repeat (content_items.recurrence_id). Hidden from screen readers: describe() says it; the tooltip shows the rule. */
export function RepeatMark({ item, size = 12, className }: { item: Pick<Item, "recurrence_id" | "recurrence">; size?: number; className?: string }) {
  const t = useT();
  if (!item.recurrence_id) return null;
  const label = repeatsLabel(t, item);
  return (
    <span title={label.charAt(0).toUpperCase() + label.slice(1)} className="inline-flex shrink-0">
      <Repeat2Icon aria-hidden="true" className={cn("shrink-0 text-foreground/60", className)} style={{ width: size, height: size }} />
    </span>
  );
}

function useItemMeta(item: Item) {
  const plan = usePlan();
  const rubric = item.rubric_id ? plan.rubrics.get(item.rubric_id) : undefined;
  const channel = item.channel_id ? plan.channels.get(item.channel_id) : undefined;
  const late = isLate(item, plan.today);
  return { plan, rubric, channel, late };
}

/** Status symbol + word, so status never relies on a glyph or colour alone. */
export function StatusTag({ item, compact }: { item: Item; compact?: boolean }) {
  const style = STATUS_STYLES[item.status];
  const t = useT();
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full font-medium", compact ? "px-1.5 text-[10.5px]" : "px-2 py-0.5 text-[11px]", style.className)}>
      <span aria-hidden="true">{style.symbol}</span>
      {t(style.label)}
    </span>
  );
}

export function LateTag({ item, short }: { item: Item; short?: boolean }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink">
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand" />
      {t("Late")}
      {!short && item.planned_for ? ` · ${t("planned {day}", { day: formatDay(item.planned_for) })}` : ""}
    </span>
  );
}

function useCardDrag(id: string, source: DragSource, enabled: boolean) {
  const drag = useDraggable({ id, data: source, disabled: !enabled });
  const state = { isDragging: drag.isDragging, props: enabled ? { ...drag.attributes, ...drag.listeners } : {} };
  return [drag.setNodeRef, state] as const;
}

/** Board card: white, rubric bar, platform + channel · rubric, title, what's next · day (or Late). */
export function BoardCard({ item }: { item: Item }) {
  const { plan, rubric, channel, late } = useItemMeta(item);
  const [attachDrag, drag] = useCardDrag(`item:${item.id}`, { kind: "item", item }, canDragOnBoard(item, plan.role));
  const t = useT();
  return (
    <Link
      ref={attachDrag}
      {...drag.props}
      href={`/projects/${plan.projectId}/items/${item.id}`}
      draggable={false}
      onClick={(e) => {
        if (plan.consumeClick()) e.preventDefault();
      }}
      aria-label={`${item.title}, ${describe(t, item, rubric, channel, late)}`}
      className={cn(
        "relative flex touch-manipulation flex-col gap-1.5 overflow-hidden rounded-xl border bg-card py-2.5 pr-2.5 pl-3.5 text-card-foreground shadow-[0_1px_2px_rgba(17,17,17,0.05)] transition outline-none hover:border-foreground/20 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        drag.isDragging && "opacity-40",
      )}
    >
      <RubricBar rubric={rubric} />
      <BoardCardBody item={item} rubric={rubric} channel={channel} late={late} />
    </Link>
  );
}

function BoardCardBody({ item, rubric, channel, late }: { item: Item; rubric?: Rubric; channel?: Channel; late: boolean }) {
  const day = dayOf(item);
  const t = useT();
  return (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} />
        <span className="truncate">
          <span className="font-medium text-foreground/80">{channel?.name ?? t("No channel")}</span>
          {rubric ? ` · ${rubric.name}` : ""}
        </span>
        <RepeatMark item={item} className="ml-auto" />
      </span>
      <span className="line-clamp-3 text-[13px] leading-snug font-semibold">{item.title}</span>
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
        <span>{itemReason(item, t)}</span>
        <span aria-hidden="true">·</span>
        {late ? (
          <LateTag item={item} short />
        ) : day ? (
          <span className="tabular-nums">
            {formatDay(day)}
            {item.status === "scheduled" && item.scheduled_at ? ` · ${brandTimeOf(item.scheduled_at)}` : ""}
          </span>
        ) : (
          <span>{t("No date")}</span>
        )}
      </span>
    </>
  );
}

/** The floating copy under the pointer while dragging: tilted 2° with a lift shadow. */
export function DragPreview({ source }: { source: DragSource }) {
  const plan = usePlan();
  const title = source.kind === "item" ? source.item.title : source.idea.title;
  const rubricId = source.kind === "item" ? source.item.rubric_id : source.idea.rubric_id;
  const rubric = rubricId ? plan.rubrics.get(rubricId) : undefined;
  const channelId = source.kind === "item" ? source.item.channel_id : (rubric?.channel_id ?? null);
  const channel = channelId ? plan.channels.get(channelId) : undefined;
  const t = useT();
  return (
    <div
      className={cn(
        "relative flex w-56 rotate-2 cursor-grabbing flex-col gap-1.5 overflow-hidden rounded-xl border py-2.5 pr-2.5 pl-3.5 shadow-[0_12px_28px_rgba(17,17,17,0.18)]",
        source.kind === "idea" ? "border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8]" : "bg-card",
      )}
    >
      {source.kind === "item" ? <RubricBar rubric={rubric} /> : null}
      <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
        <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} />
        <span className="truncate">{[channel?.name ?? t("No channel"), rubric?.name].filter(Boolean).join(" · ")}</span>
      </span>
      <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{title}</span>
      {source.kind === "item" ? <StatusTag item={source.item} compact /> : <span className="text-[11px] text-muted-foreground">{t("AI idea")}</span>}
    </div>
  );
}

/**
 * Calendar chip. One visual channel per attribute: platform = icon, rubric = bar + light tint,
 * status = glyph (word in the tooltip and aria-label), time when scheduled, Late as a word.
 */
export function CalendarChip({ item, draggable = true }: { item: Item; draggable?: boolean }) {
  const { plan, rubric, channel, late } = useItemMeta(item);
  const [attachDrag, drag] = useCardDrag(`item:${item.id}`, { kind: "item", item }, draggable && canDragOnCalendar(item, plan.role));
  const status = STATUS_STYLES[item.status];
  const published = item.status === "published";
  const time = item.status === "scheduled" && item.scheduled_at ? brandTimeOf(item.scheduled_at) : null;
  const t = useT();
  const description = describe(t, item, rubric, channel, late);
  return (
    <Tooltip disabled={plan.active !== null}>
      <TooltipTrigger
        ref={draggable ? attachDrag : undefined}
        render={
          <Link
            {...(draggable ? drag.props : {})}
            href={`/projects/${plan.projectId}/items/${item.id}`}
            draggable={false}
            onClick={(e) => {
              if (plan.consumeClick()) e.preventDefault();
            }}
            aria-label={`${item.title}, ${description}`}
            className={cn(
              "relative flex touch-manipulation flex-col gap-0.5 overflow-hidden rounded-md border py-1 pr-1.5 pl-2.5 leading-tight outline-none transition hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring",
              (published || !rubric) && "bg-card",
              drag.isDragging && "opacity-40",
            )}
            style={rubric && !published ? { backgroundColor: `color-mix(in oklab, ${RUBRIC_COLOR_STYLES[rubric.color].swatch} 60%, white)` } : undefined}
          />
        }
      >
        <RubricBar rubric={rubric} />
        <span className="flex min-w-0 items-center gap-1 text-[11px] text-foreground/75">
          <PlatformMark platform={channel?.platform} channelName={channel?.name} size={12} />
          <RepeatMark item={item} size={11} />
          {time ? <span className="font-medium tabular-nums">{time}</span> : null}
          {late ? (
            <span className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-ink">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
              {t("Late")}
            </span>
          ) : (
            <span aria-hidden="true" className="ml-auto text-[12px] leading-none">
              {status.symbol}
            </span>
          )}
        </span>
        <span className={cn("line-clamp-2 text-[12px] font-medium", published ? "text-foreground/70" : "text-foreground")}>{item.title}</span>
      </TooltipTrigger>
      <TooltipContent side="top" className="flex-col items-start gap-0.5">
        <span className="font-medium">{item.title}</span>
        <span className="opacity-75">
          {status.symbol} {description}
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/** Always-visible Add / Skip buttons for an AI idea. They never start a drag. */
function IdeaButtons({ idea, size }: { idea: Suggestion; size: "sm" | "xs" }) {
  const plan = usePlan();
  const t = useT();
  if (plan.role === "reviewer") return null;
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation() };
  const base = cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border bg-card transition disabled:opacity-50",
    size === "sm" ? "h-7 gap-1 px-2 text-xs font-medium" : "size-5",
  );
  return (
    <span className="flex shrink-0 gap-1">
      <button
        type="button"
        {...stop}
        disabled={plan.pendingIdeas}
        onClick={() => plan.accept(idea)}
        aria-label={t("Add “{title}” to the plan", { title: idea.title })}
        className={cn(base, "border-foreground/15 hover:border-foreground hover:bg-foreground hover:text-background")}
      >
        <CheckIcon className={size === "sm" ? "size-3.5" : "size-3"} />
        {size === "sm" ? t("Add") : null}
      </button>
      <button
        type="button"
        {...stop}
        disabled={plan.pendingIdeas}
        onClick={() => plan.skip(idea)}
        aria-label={t("Skip “{title}”", { title: idea.title })}
        title={t("Skip")}
        // Icon only: "Skip" is long in Uzbek and was cut off on narrow board cards.
        className={cn(base, size === "sm" && "w-7 px-0", "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground")}
      >
        <XIcon className={size === "sm" ? "size-3.5" : "size-3"} />
      </button>
    </span>
  );
}

/** An AI idea (dashed = proposed). Enter adds it, Backspace skips it, drag it to another day to add it there. */
export function GhostCard({ idea, variant }: { idea: Suggestion; variant: "board" | "chip" }) {
  const plan = usePlan();
  const rubric = idea.rubric_id ? plan.rubrics.get(idea.rubric_id) : undefined;
  // Ideas have no channel of their own yet: they get the rubric's channel when added.
  const channel = rubric?.channel_id ? plan.channels.get(rubric.channel_id) : undefined;
  const [attachDrag, drag] = useCardDrag(`idea:${variant}:${idea.id}`, { kind: "idea", idea }, variant === "chip" && plan.role !== "reviewer");
  const t = useT();
  const dragKeyDown = (drag.props as { onKeyDown?: (e: React.KeyboardEvent) => void }).onKeyDown;
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !plan.active) {
      if (e.key === "Enter") return plan.accept(idea);
      if (e.key === "Backspace" || e.key === "Delete") return plan.skip(idea);
    }
    dragKeyDown?.(e);
  };
  const label = `${t("AI idea")}: ${idea.title}, ${channelLabel(t, channel)}${rubric ? `, ${rubric.name}` : ""}${idea.planned_for ? `, ${t("proposed for {day}", { day: formatDay(idea.planned_for, true) })}` : ""}. ${t("Enter adds it, Backspace skips it.")}`;

  if (variant === "chip") {
    return (
      <div
        ref={attachDrag}
        {...drag.props}
        tabIndex={0}
        role="group"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cn(
          "flex touch-manipulation flex-col gap-0.5 rounded-md border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8] px-1.5 py-1 text-[11.5px] leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring",
          drag.isDragging && "opacity-40",
        )}
      >
        {/* Meta and buttons on top, title below: a day cell is too narrow for both on one line (same layout as CalendarChip). */}
        <span className="flex min-w-0 items-center gap-1">
          <PlatformMark platform={channel?.platform} channelName={channel?.name} size={12} />
          <span className="ml-auto">
            <IdeaButtons idea={idea} size="xs" />
          </span>
        </span>
        <span className="line-clamp-2 font-medium break-words">{idea.title}</span>
      </div>
    );
  }
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-2 rounded-xl border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8] p-3 text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <AiMark className="size-4 shrink-0 rounded-[5px] [&_svg]:size-2.5" />
        <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} />
        <span className="truncate">
          <span className="font-medium text-foreground/80">{channel?.name ?? t("No channel")}</span>
          {rubric ? ` · ${rubric.name}` : ""}
        </span>
      </span>
      <span className="text-[13.5px] leading-snug font-semibold">{idea.title}</span>
      {idea.angle || idea.raw_input ? <span className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{idea.angle || idea.raw_input}</span> : null}
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{idea.planned_for ? formatDay(idea.planned_for, true) : t("No date")}</span>
        <IdeaButtons idea={idea} size="sm" />
      </span>
    </div>
  );
}

type DropState = { isOver: boolean; dragging: boolean; valid: boolean; reason: string | null };

/** A drop target that shows whether the dragged thing may land here, and why not. */
export function useDropTarget(id: string) {
  const plan = usePlan();
  const drop = useDroppable({ id });
  const verdict = plan.active ? plan.check(id) : null;
  const state = {
    isOver: drop.isOver,
    dragging: plan.active !== null,
    valid: verdict?.ok === true && verdict.kind !== "none",
    reason: verdict && !verdict.ok ? verdict.reason : null,
  };
  return [drop.setNodeRef, state] as const;
}

/** Classes for a drop target's state: ink outline when valid and hovered, muted hatch with not-allowed when invalid. */
export function dropClasses(t: DropState) {
  if (!t.dragging) return "";
  if (t.reason) return t.isOver ? "hatch cursor-not-allowed" : "opacity-60";
  if (t.valid && t.isOver) return "outline-[1.5px] outline-foreground outline-offset-1";
  if (t.valid) return "outline-[1.5px] outline-dashed outline-foreground/25 outline-offset-1";
  return "";
}

export function DropReason({ target }: { target: DropState }) {
  const t = useT();
  if (!target.reason) return null;
  return <span className="rounded-full bg-card px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground shadow-sm">{t(target.reason)}</span>;
}
