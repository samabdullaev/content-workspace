"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useT } from "@/components/i18n/i18n-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PlatformMark } from "@/components/app/platform-mark";
import { PLATFORMS, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { CalendarChip, DropReason, GhostCard, LateTag, RepeatMark, RubricBar, repeatsLabel, StatusTag, channelLabel, dropClasses, useDropTarget, usePlan } from "./plan-cards";
import { brandTimeOf, dayOf, formatDay, gapDays, isLate, monthBounds, type Channel, type Item, type Rubric, type Suggestion } from "./plan-rules";
import { QuickAdd } from "./quick-add";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_CHIPS = 3;

type DayEntries = { items: Item[]; ideas: Suggestion[] };

/** Order within a day: scheduled posts by send time first, then by platform, then by title. */
function sortDay(items: Item[], channels: Map<string, Channel>) {
  const time = (i: Item) => (i.status === "scheduled" && i.scheduled_at ? brandTimeOf(i.scheduled_at) : null);
  const platform = (i: Item) => {
    const c = i.channel_id ? channels.get(i.channel_id) : undefined;
    return c ? `${PLATFORMS[c.platform].label} ${c.name}` : "\uffff"; // no channel last
  };
  return items.sort((a, b) => {
    const ta = time(a);
    const tb = time(b);
    if (ta !== tb) return ta === null ? 1 : tb === null ? -1 : ta.localeCompare(tb);
    return platform(a).localeCompare(platform(b)) || a.title.localeCompare(b.title);
  });
}

function groupByDay(items: Item[], ideas: Suggestion[], channels: Map<string, Channel>) {
  const byDay = new Map<string, DayEntries>();
  const entry = (iso: string) => {
    let e = byDay.get(iso);
    if (!e) byDay.set(iso, (e = { items: [], ideas: [] }));
    return e;
  };
  for (const item of items) {
    const day = dayOf(item);
    if (day) entry(day).items.push(item);
  }
  for (const idea of ideas) if (idea.planned_for) entry(idea.planned_for).ideas.push(idea);
  for (const e of byDay.values()) sortDay(e.items, channels);
  return byDay;
}

function DayCell({
  iso,
  entries,
  gap,
  rubrics,
  defaultRubric,
}: {
  iso: string;
  entries?: DayEntries;
  gap: boolean;
  rubrics: Rubric[];
  defaultRubric?: string;
}) {
  const plan = usePlan();
  const [attachDrop, target] = useDropTarget(`day:${iso}`);
  const isToday = iso === plan.today;
  const past = iso < plan.today;
  const items = entries?.items ?? [];
  const ideas = entries?.ideas ?? [];
  const total = items.length + ideas.length;
  const shownItems = items.slice(0, MAX_CHIPS);
  const shownIdeas = ideas.slice(0, Math.max(0, MAX_CHIPS - shownItems.length));
  const hidden = total - shownItems.length - shownIdeas.length;
  const day = Number(iso.slice(8));
  const t = useT();
  const contents =
    total === 0
      ? t("nothing planned")
      : ideas.length
        ? t("{posts} posts, {ideas} AI ideas", { posts: items.length, ideas: ideas.length })
        : t("{posts} posts", { posts: items.length });
  return (
    <div
      ref={attachDrop}
      role="group"
      aria-label={`${formatDay(iso, true)}${isToday ? `, ${t("today")}` : ""}: ${contents}${gap ? `, ${t("gap in your rhythm")}` : ""}`}
      className={cn(
        "group flex min-h-28 flex-col gap-1 rounded-xl border p-1.5 transition",
        past ? "bg-panel" : gap ? "hatch border-dashed bg-card" : "bg-card",
        isToday && "border-brand ring-1 ring-brand",
        dropClasses(target),
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
            isToday ? "bg-brand font-semibold text-white" : past ? "text-muted-foreground/70" : "text-muted-foreground",
          )}
        >
          {day}
        </span>
        {!past && plan.role !== "reviewer" ? (
          <QuickAdd
            projectId={plan.projectId}
            rubrics={rubrics}
            defaultDate={iso}
            defaultRubric={defaultRubric}
            align="start"
            trigger={
              <button
                type="button"
                aria-label={t("New idea on {day}", { day: formatDay(iso, true) })}
                className="flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-40 transition group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 aria-expanded:opacity-100"
              >
                <PlusIcon className="size-3.5" />
              </button>
            }
          />
        ) : null}
      </div>
      {target.isOver && target.reason ? (
        <span className="self-center">
          <DropReason target={target} />
        </span>
      ) : null}
      {shownItems.map((item) => (
        <CalendarChip key={item.id} item={item} />
      ))}
      {shownIdeas.map((idea) => (
        <GhostCard key={idea.id} idea={idea} variant="chip" />
      ))}
      {hidden > 0 ? (
        <Popover>
          <PopoverTrigger
            render={
              <button type="button" className="cursor-pointer self-start rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground" />
            }
          >
            {t("+{count} more", { count: hidden })}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 gap-1.5 p-2">
            <p className="px-1 text-xs font-semibold">{formatDay(iso, true)}</p>
            {items.slice(MAX_CHIPS).map((item) => (
              <CalendarChip key={item.id} item={item} draggable={false} />
            ))}
            {ideas.slice(shownIdeas.length).map((idea) => (
              <GhostCard key={idea.id} idea={idea} variant="chip" />
            ))}
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}

function NoDateTray({ items }: { items: Item[] }) {
  const [attachDrop, target] = useDropTarget("tray");
  const t = useT();
  return (
    <aside aria-label={t("No date, {count} posts", { count: items.length })} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-sm font-semibold">
          {t("No date")} <span className="font-normal text-muted-foreground">({items.length})</span>
        </h2>
        <span className="text-[11px] text-muted-foreground">{t("Drag onto a day")}</span>
      </div>
      <div ref={attachDrop} className={cn("flex min-h-28 flex-col gap-1.5 rounded-xl border bg-panel p-1.5 transition", dropClasses(target))}>
        {target.isOver && target.reason ? (
          <span className="self-center">
            <DropReason target={target} />
          </span>
        ) : null}
        {items.map((item) => (
          <CalendarChip key={item.id} item={item} />
        ))}
        {items.length === 0 ? <p className="m-auto px-3 py-4 text-center text-xs text-muted-foreground">{t("Everything has a day. Drop a post here to clear its date.")}</p> : null}
      </div>
    </aside>
  );
}

export function PlanCalendar({
  month,
  items,
  allItems,
  ideas,
  rubrics,
  defaultRubric,
}: {
  month: string;
  /** Posts after filters. */
  items: Item[];
  /** All posts of the month, unfiltered: gaps are about the real plan, not the current filter. */
  allItems: Item[];
  ideas: Suggestion[];
  rubrics: Rubric[];
  defaultRubric?: string;
}) {
  const plan = usePlan();
  const { days } = monthBounds(month);
  const [y, m] = month.split("-").map(Number);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const byDay = groupByDay(items, ideas, plan.channels);
  const occupied = new Set(allItems.map(dayOf).filter((d): d is string => d !== null));
  const gaps = gapDays(month, plan.today, occupied, rubrics);
  const undated = sortDay(items.filter((i) => dayOf(i) === null), plan.channels);
  const t = useT();

  return (
    <>
      <div className="hidden gap-4 md:grid lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="overflow-x-auto pb-1">
          <div className="grid min-w-[700px] grid-cols-7 gap-1.5">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-1 pb-1 text-xs font-medium text-muted-foreground">
                {t(d)}
              </div>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <div key={`pad-${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const iso = `${month}-${String(i + 1).padStart(2, "0")}`;
              return <DayCell key={iso} iso={iso} entries={byDay.get(iso)} gap={gaps.has(iso)} rubrics={rubrics} defaultRubric={defaultRubric} />;
            })}
          </div>
          {gaps.size > 0 ? (
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden="true" className="hatch inline-block size-3 rounded-sm border border-dashed" />
              {t("Hatched days are gaps longer than your pillars' rhythm.")}
            </p>
          ) : null}
        </div>
        <NoDateTray items={undated} />
      </div>
      <Agenda month={month} byDay={byDay} undated={undated} />
    </>
  );
}

/** Phones: a list by day instead of a grid. Today is always shown. No dragging here; tap opens the post. */
function Agenda({ month, byDay, undated }: { month: string; byDay: Map<string, DayEntries>; undated: Item[] }) {
  const plan = usePlan();
  const days = [...byDay.keys()];
  if (plan.today.startsWith(month) && !byDay.has(plan.today)) days.push(plan.today);
  days.sort();
  const t = useT();
  return (
    <div className="flex flex-col gap-4 md:hidden">
      {days.length === 0 && undated.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("Nothing planned this month yet.")}</p> : null}
      {days.map((iso) => {
        const entries = byDay.get(iso);
        return (
          <section key={iso} aria-label={formatDay(iso, true)} className="flex flex-col gap-1.5">
            <h3 className={cn("sticky top-0 z-10 bg-background/95 py-1 text-xs font-semibold backdrop-blur", iso === plan.today ? "text-brand-ink" : "text-muted-foreground")}>
              {iso === plan.today ? `${t("Today")} · ` : ""}
              {formatDay(iso, true)}
            </h3>
            {entries?.items.map((item) => <AgendaRow key={item.id} item={item} />)}
            {entries?.ideas.map((idea) => <GhostCard key={idea.id} idea={idea} variant="board" />)}
            {!entries ? <p className="text-sm text-muted-foreground">{t("Nothing today.")}</p> : null}
          </section>
        );
      })}
      {undated.length > 0 ? (
        <section aria-label={t("No date")} className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-muted-foreground">
            {t("No date")} · {undated.length}
          </h3>
          {undated.map((item) => (
            <AgendaRow key={item.id} item={item} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function AgendaRow({ item }: { item: Item }) {
  const plan = usePlan();
  const rubric = item.rubric_id ? plan.rubrics.get(item.rubric_id) : undefined;
  const channel = item.channel_id ? plan.channels.get(item.channel_id) : undefined;
  const late = isLate(item, plan.today);
  const t = useT();
  const repeats = item.recurrence_id ? repeatsLabel(t, item) : "";
  return (
    <Link
      href={`/projects/${plan.projectId}/items/${item.id}`}
      aria-label={`${item.title}, ${channelLabel(t, channel)}, ${rubric?.name ?? t("No pillar")}, ${t(STATUS_STYLES[item.status].label)}${late ? `, ${t("late")}` : ""}${repeats ? `, ${repeats}` : ""}`}
      className="relative flex items-start gap-2.5 overflow-hidden rounded-xl border bg-card py-3 pr-3 pl-4"
    >
      <RubricBar rubric={rubric} />
      <PlatformMark platform={channel?.platform} channelName={channel?.name} size={16} className="mt-0.5" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm leading-snug font-semibold">{item.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <StatusTag item={item} compact />
          {item.recurrence_id ? (
            <span className="inline-flex items-center gap-1">
              <RepeatMark item={item} /> {repeats.charAt(0).toUpperCase() + repeats.slice(1)}
            </span>
          ) : null}
          {item.status === "scheduled" && item.scheduled_at ? <span className="tabular-nums">{brandTimeOf(item.scheduled_at)}</span> : null}
          {late ? <LateTag item={item} /> : null}
          <span className="min-w-0 truncate">{[channel?.name ?? t("No channel"), rubric?.name].filter(Boolean).join(" · ")}</span>
        </span>
      </span>
    </Link>
  );
}
