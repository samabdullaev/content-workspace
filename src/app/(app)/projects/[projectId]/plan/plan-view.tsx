"use client";

import { DatePicker } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLATFORMS, RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { itemReason } from "@/lib/item-reason";
import { cn } from "@/lib/utils";
import { acceptSuggestions, createItem, discardSuggestions, proposeMonth } from "./actions";

type Tables = Database["public"]["Tables"];
type Item = Pick<Tables["content_items"]["Row"], "id" | "title" | "status" | "planned_for" | "rubric_id" | "channel_id" | "raw_input" | "scheduled_at"> & {
  draft_options: { chosen: boolean }[];
};
type Suggestion = Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "planned_for" | "rubric_id">;
type Rubric = Pick<Tables["rubrics"]["Row"], "id" | "name" | "color">;
type Channel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform">;
type Status = Database["public"]["Enums"]["item_status"];

const BOARD: Status[] = ["idea", "drafting", "in_review", "approved", "scheduled", "published"];

function formatDay(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function RubricPill({ rubric }: { rubric?: Rubric }) {
  if (!rubric) return null;
  return (
    <span className={cn("self-start rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase", RUBRIC_COLOR_STYLES[rubric.color].className)}>
      {rubric.name}
    </span>
  );
}

function ItemCard({ projectId, item, rubric, channel }: { projectId: string; item: Item; rubric?: Rubric; channel?: Channel }) {
  return (
    <Link
      href={`/projects/${projectId}/items/${item.id}`}
      className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-[0_1px_2px_rgba(17,17,17,0.05)] transition hover:border-foreground/20 hover:shadow-md"
    >
      <RubricPill rubric={rubric} />
      <span className="text-[13.5px] leading-snug font-semibold">{item.title}</span>
      <span className="text-xs text-muted-foreground">{itemReason(item)}</span>
      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {item.planned_for ? <span className="rounded-md border px-1.5 py-0.5">{formatDay(item.planned_for)}</span> : <span>No date</span>}
        {channel ? <span>{PLATFORMS[channel.platform].label}</span> : null}
      </span>
    </Link>
  );
}

function IdeaReview({ projectId, ideas, rubrics }: { projectId: string; ideas: Suggestion[]; rubrics: Map<string, Rubric> }) {
  const [unselected, setUnselected] = useState<Set<string>>(() => new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const selected = ideas.filter((i) => !unselected.has(i.id)).map((i) => i.id);

  function run(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const result = await fn();
      if (result.error) setError(result.error);
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <AiMark />
        <span className="text-sm">
          <b>{ideas.length} ideas</b> <span className="text-muted-foreground">from your rubrics. Untick the ones you don&apos;t want.</span>
        </span>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => discardSuggestions(projectId))}>
            Discard
          </Button>
          <Button size="sm" disabled={pending || selected.length === 0} onClick={() => run(() => acceptSuggestions(projectId, selected))}>
            {pending ? "Saving…" : `Add ${selected.length} to plan`}
          </Button>
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <ul className="flex flex-col divide-y rounded-xl border bg-card">
        {ideas.map((idea) => (
          <li key={idea.id}>
            <label className="flex cursor-pointer items-start gap-3 p-3">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-foreground"
                checked={!unselected.has(idea.id)}
                onChange={() =>
                  setUnselected((prev) => {
                    const next = new Set(prev);
                    if (next.has(idea.id)) next.delete(idea.id);
                    else next.add(idea.id);
                    return next;
                  })
                }
              />
              <span className="w-16 shrink-0 pt-0.5 text-xs text-muted-foreground">{idea.planned_for ? formatDay(idea.planned_for) : ""}</span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <RubricPill rubric={idea.rubric_id ? rubrics.get(idea.rubric_id) : undefined} />
                  <span className="text-sm font-semibold">{idea.title}</span>
                </span>
                {idea.raw_input ? <span className="text-xs leading-relaxed text-muted-foreground">{idea.raw_input}</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NewItemForm({ projectId, rubrics }: { projectId: string; rubrics: Rubric[] }) {
  const [state, action, pending] = useActionState(createItem.bind(null, projectId), {});
  const formRef = useRef<HTMLFormElement>(null);
  // Only the title clears after adding, so several ideas can go into the same rubric and day quickly.
  useEffect(() => {
    const title = formRef.current?.elements.namedItem("title");
    if (state.ok && title instanceof HTMLInputElement) {
      title.value = "";
      title.focus();
    }
  }, [state]);
  return (
    <form ref={formRef} action={action} className="flex flex-wrap items-center gap-2">
      <Input name="title" placeholder="New post idea…" aria-label="New post title" className="min-w-52 flex-1" maxLength={200} />
      <SelectField
        name="rubric_id"
        aria-label="Rubric"
        defaultValue=""
        placeholder="No rubric"
        className="w-48"
        options={[{ value: "", label: "No rubric" }, ...rubrics.map((r) => ({ value: r.id, label: r.name, dotClassName: cn(RUBRIC_COLOR_STYLES[r.color].className, "ring-1 ring-foreground/15") }))]}
      />
      <DatePicker name="planned_for" aria-label="Planned date" placeholder="No date" className="w-44" />
      <Button type="submit" variant="outline" disabled={pending}>
        Add
      </Button>
      {state.error ? <p role="alert" className="basis-full text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}

function CalendarView({
  projectId,
  month,
  today,
  items,
  rubrics,
}: {
  projectId: string;
  month: string;
  today: string;
  items: Item[];
  rubrics: Map<string, Rubric>;
}) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const byDay = new Map<string, Item[]>();
  for (const item of items) {
    if (!item.planned_for) continue;
    byDay.set(item.planned_for, [...(byDay.get(item.planned_for) ?? []), item]);
  }
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[760px] grid-cols-7 gap-1.5">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="px-1 pb-1 text-xs font-medium text-muted-foreground">
            {d}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const iso = `${month}-${String(i + 1).padStart(2, "0")}`;
          const dayItems = byDay.get(iso) ?? [];
          const isToday = iso === today;
          return (
            <div
              key={iso}
              className={cn(
                "flex min-h-24 flex-col gap-1 rounded-xl border p-1.5",
                dayItems.length === 0 && iso > today ? "hatch border-dashed" : "bg-card",
                isToday && "border-brand",
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs",
                  isToday ? "bg-brand font-semibold text-white" : "text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              {dayItems.map((item) => {
                const rubric = item.rubric_id ? rubrics.get(item.rubric_id) : undefined;
                return (
                  <Link
                    key={item.id}
                    href={`/projects/${projectId}/items/${item.id}`}
                    className={cn(
                      "truncate rounded-md px-1.5 py-1 text-[11.5px] leading-tight",
                      rubric ? RUBRIC_COLOR_STYLES[rubric.color].className : "bg-muted",
                    )}
                    title={item.title}
                  >
                    {STATUS_STYLES[item.status].symbol} {item.title}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlanView({
  projectId,
  month,
  today,
  items,
  suggestions,
  rubrics,
  channels,
}: {
  projectId: string;
  month: string;
  today: string;
  items: Item[];
  suggestions: Suggestion[];
  rubrics: Rubric[];
  channels: Channel[];
}) {
  const rubricMap = new Map(rubrics.map((r) => [r.id, r]));
  const channelMap = new Map(channels.map((c) => [c.id, c]));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-5">
      {suggestions.length > 0 ? (
        <IdeaReview projectId={projectId} ideas={suggestions} rubrics={rubricMap} />
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#efede9] px-3 py-2.5">
          <AiMark />
          <span className="text-sm">
            {pending ? (
              "Reading your brand brain and rubrics…"
            ) : (
              <>
                <b>Plan the rest of the month</b> <span className="text-muted-foreground">from your {rubrics.length} rubrics.</span>
              </>
            )}
          </span>
          <Button
            size="sm"
            className="ml-auto"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(undefined);
                const result = await proposeMonth(projectId, month);
                if (result.error) setError(result.error);
              })
            }
          >
            {pending ? "Planning…" : "Plan with AI"}
          </Button>
        </div>
      )}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <NewItemForm projectId={projectId} rubrics={rubrics} />
      <Tabs defaultValue="board">
        <TabsList>
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
        </TabsList>
        <TabsContent value="board" className="mt-4">
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[900px] grid-cols-6 gap-2.5">
              {BOARD.map((status) => {
                const style = STATUS_STYLES[status];
                const column = items.filter((i) => i.status === status);
                return (
                  <div key={status} className="flex flex-col gap-2.5">
                    <span className={cn("inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-xs font-medium", style.className)}>
                      {style.symbol} {style.label}
                      <span className="rounded-full bg-white px-1.5 text-[11px] text-foreground">{column.length}</span>
                    </span>
                    {column.map((item) => (
                      <ItemCard
                        key={item.id}
                        projectId={projectId}
                        item={item}
                        rubric={item.rubric_id ? rubricMap.get(item.rubric_id) : undefined}
                        channel={item.channel_id ? channelMap.get(item.channel_id) : undefined}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="calendar" className="mt-4">
          <CalendarView projectId={projectId} month={month} today={today} items={items} rubrics={rubricMap} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
