"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CalendarClockIcon, ClipboardPasteIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { STATUS_STYLES } from "@/lib/constants";
import type { T } from "@/lib/i18n/translate";
import {
  acceptSuggestions,
  discardSuggestions,
  restoreSuggestions,
  unacceptSuggestions,
  moveItem,
  proposeMonth,
  restoreSuggestion,
  scheduleFromPlan,
  skipSuggestion,
  unscheduleFromPlan,
} from "./actions";
import { PlanBoard } from "./plan-board";
import { PlanCalendar } from "./plan-calendar";
import { DragPreview, PlanProvider, type DragSource } from "./plan-cards";
import { ConfirmDialog, FILTER_STATUSES, IdeasStrip, Kbd, PlanFilters, ScheduleDialog, ShortcutsDialog } from "./plan-controls";
import {
  brandDayOf,
  brandTimeOf,
  checkBoardDrop,
  checkDayDrop,
  dayOf,
  formatDay,
  isMovable,
  NO_CHANNEL,
  shiftMonth,
  type Channel,
  type DropCheck,
  type Item,
  type Role,
  type Rubric,
  type Status,
  type Suggestion,
  type View,
} from "./plan-rules";
import { useMonthHref } from "./month-nav";
import { ImportDialog, ScheduleWeekDialog } from "./plan-queue";
import { QuickAdd } from "./quick-add";

type ItemPatch = { id: string } & Partial<Pick<Item, "planned_for" | "status" | "scheduled_at">>;
type MoveChanges = Parameters<typeof moveItem>[2];

/** View and filters live in the URL (?view=calendar|board&status=a,b&rubric=id,id&channel=id,none) so they survive reloads and can be linked to. */
function useUrlState(rubrics: Map<string, Rubric>, channels: Map<string, Channel>) {
  const params = useSearchParams();
  const view: View = params.get("view") === "board" ? "board" : "calendar";
  const statusFilter = (params.get("status")?.split(",") ?? []).filter((s): s is Status => (FILTER_STATUSES as string[]).includes(s));
  const rubricFilter = (params.get("rubric")?.split(",") ?? []).filter((id) => rubrics.has(id));
  const channelFilter = (params.get("channel")?.split(",") ?? []).filter((id) => id === NO_CHANNEL || channels.has(id));
  const update = useCallback((changes: Record<string, string | null>, mode: "push" | "replace") => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    const url = qs ? `?${qs}` : window.location.pathname;
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }, []);
  return { view, statusFilter, rubricFilter, channelFilter, update };
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.closest("[role=dialog],[role=menu],[role=listbox]") !== null;
}

// Pointer first (what's under the cursor); rectangles for the keyboard sensor.
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

function sourceTitle(data: unknown, t: T) {
  const source = data as DragSource | undefined;
  if (!source) return t("the post");
  return `"${source.kind === "item" ? source.item.title : source.idea.title}"`;
}
function targetLabel(id: string | number | undefined, t: T) {
  const s = String(id ?? "");
  if (s.startsWith("col:")) {
    const label = STATUS_STYLES[s.slice(4) as Status]?.label;
    return label ? t(label) : s;
  }
  if (s.startsWith("day:")) return formatDay(s.slice(4), true);
  if (s === "tray") return t("No date");
  return t("nowhere");
}
function makeAnnouncements(t: T): Announcements {
  const post = (data: unknown) => sourceTitle(data, t);
  return {
    onDragStart: ({ active }) => t("Picked up {post}.", { post: post(active.data.current) }),
    onDragOver: ({ active, over }) =>
      over
        ? t("{post} is over {target}.", { post: post(active.data.current), target: targetLabel(over.id, t) })
        : t("{post} is no longer over a target.", { post: post(active.data.current) }),
    onDragEnd: ({ active, over }) =>
      over
        ? t("Dropped {post} on {target}.", { post: post(active.data.current), target: targetLabel(over.id, t) })
        : t("{post} was dropped back.", { post: post(active.data.current) }),
    onDragCancel: ({ active }) => t("Cancelled. {post} stays where it was.", { post: post(active.data.current) }),
  };
}

export function PlanView({
  projectId,
  month,
  today,
  role,
  currentMonth,
  items,
  suggestions,
  rubrics,
  channels,
}: {
  projectId: string;
  month: string;
  today: string;
  role: Role;
  currentMonth: string;
  items: Item[];
  suggestions: Suggestion[];
  rubrics: Rubric[];
  channels: Channel[];
}) {
  const router = useRouter();
  const t = useT();
  const announcements = useMemo(() => makeAnnouncements(t), [t]);
  const rubricMap = new Map(rubrics.map((r) => [r.id, r]));
  const channelMap = new Map(channels.map((c) => [c.id, c]));
  const url = useUrlState(rubricMap, channelMap);
  const updateUrl = url.update;
  const monthHref = useMonthHref(`/projects/${projectId}/plan`, currentMonth);
  const prevHref = monthHref(shiftMonth(month, -1));
  const nextHref = monthHref(shiftMonth(month, 1));
  const canEdit = role !== "reviewer";

  // Optimistic copies: moves and idea decisions show at once; they fall back to the server data if an action fails.
  const [liveItems, patchItem] = useOptimistic(items, (state, patch: ItemPatch) => state.map((i) => (i.id === patch.id ? { ...i, ...patch } : i)));
  const [liveIdeas, hideIdeas] = useOptimistic(suggestions, (state, ids: string[] | "all") => (ids === "all" ? [] : state.filter((s) => !ids.includes(s.id))));
  const [, startMove] = useTransition();
  const [bulkPending, startBulk] = useTransition();
  const [planning, startPlanning] = useTransition();
  const [schedulePending, startSchedule] = useTransition();

  const [planError, setPlanError] = useState<string>();
  const [newOpen, setNewOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [scheduling, setScheduling] = useState<Item | null>(null);
  const [scheduleError, setScheduleError] = useState<string>();
  const [active, setActive] = useState<DragSource | null>(null);
  const justDragged = useRef(false);

  // ---- filters: AND across groups, OR within a group ----
  const matchesRubric = (rubricId: string | null) => url.rubricFilter.length === 0 || (rubricId !== null && url.rubricFilter.includes(rubricId));
  const matchesChannel = (channelId: string | null) => url.channelFilter.length === 0 || url.channelFilter.includes(channelId ?? NO_CHANNEL);
  const matchesStatus = (status: Status) => url.statusFilter.length === 0 || url.statusFilter.includes(status);
  const shownItems = liveItems.filter((i) => matchesRubric(i.rubric_id) && matchesChannel(i.channel_id) && matchesStatus(i.status));
  // An idea goes to its rubric's channel once added, so it filters by that.
  const shownIdeas = liveIdeas.filter(
    (s) => matchesRubric(s.rubric_id) && matchesChannel((s.rubric_id && rubricMap.get(s.rubric_id)?.channel_id) || null) && matchesStatus("idea"),
  );
  const filtering = url.rubricFilter.length > 0 || url.statusFilter.length > 0 || url.channelFilter.length > 0;
  const clearFilters = () => url.update({ rubric: null, status: null, channel: null }, "replace");
  const activeRubrics = rubrics.filter((r) => r.active && r.per_month > 0);

  // ---- moves ----
  function move(id: string, changes: MoveChanges, undo?: { changes: MoveChanges; label: string }) {
    startMove(async () => {
      patchItem({ id, ...changes });
      const result = await moveItem(projectId, id, changes);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (undo) toast.success(undo.label, { duration: 5000, action: { label: t("Undo"), onClick: () => move(id, undo.changes) } });
    });
  }

  function unschedule(item: Item) {
    startMove(async () => {
      patchItem({ id: item.id, status: "approved", scheduled_at: null });
      const result = await unscheduleFromPlan(projectId, item.id);
      if (result.error) toast.error(result.error);
      else toast.success(t("Unscheduled · back in Approved"));
    });
  }

  function schedule(item: Item, when: string) {
    startSchedule(async () => {
      setScheduleError(undefined);
      patchItem({ id: item.id, status: "scheduled", scheduled_at: when });
      const result = await scheduleFromPlan(projectId, item.id, when);
      if (result.error) {
        setScheduleError(result.error);
        return;
      }
      setScheduling(null);
      toast.success(t("Scheduled for {day}, {time}", { day: formatDay(brandDayOf(when), true), time: brandTimeOf(when) }));
    });
  }

  // ---- AI ideas ----
  function accept(idea: Suggestion, day?: string) {
    startMove(async () => {
      hideIdeas([idea.id]);
      const result = await acceptSuggestions(projectId, [idea.id], day);
      if (result.error) toast.error(result.error);
      else toast.success(day && day !== idea.planned_for ? t("Added to {day}", { day: formatDay(day, true) }) : t("Added to the plan"));
    });
  }

  function skip(idea: Suggestion) {
    startMove(async () => {
      hideIdeas([idea.id]);
      const result = await skipSuggestion(projectId, idea.id);
      if (result.error || !result.skipped) {
        toast.error(result.error ?? t("Couldn't skip that idea."));
        return;
      }
      const skipped = result.skipped;
      toast(t("Skipped"), {
        duration: 5000,
        action: {
          label: t("Undo"),
          onClick: () =>
            startMove(async () => {
              const restored = await restoreSuggestion(projectId, skipped);
              if (restored.error) toast.error(restored.error);
            }),
        },
      });
    });
  }

  function addAll() {
    const ids = shownIdeas.map((s) => s.id);
    if (ids.length === 0) return;
    startBulk(async () => {
      hideIdeas(ids);
      const added = ids.slice(0, 100);
      const result = await acceptSuggestions(projectId, added);
      if (result.error) toast.error(result.error);
      else
        toast.success(t(ids.length === 1 ? "{count} idea added to the plan" : "{count} ideas added to the plan", { count: ids.length }), {
          duration: 8000,
          action: {
            label: t("Undo"),
            onClick: () =>
              startBulk(async () => {
                const undo = await unacceptSuggestions(projectId, added);
                if (undo.error) toast.error(undo.error);
              }),
          },
        });
    });
  }

  function discardAll() {
    startBulk(async () => {
      hideIdeas("all");
      const result = await discardSuggestions(projectId);
      if (result.error) return void toast.error(result.error);
      const skipped = result.skipped ?? [];
      // Undo instead of "Are you sure?": the ideas come back exactly as they were.
      toast(t("Ideas skipped. You can plan again any time."), {
        duration: 8000,
        action:
          skipped.length > 0
            ? {
                label: t("Undo"),
                onClick: () =>
                  startBulk(async () => {
                    const undo = await restoreSuggestions(projectId, skipped);
                    if (undo.error) toast.error(undo.error);
                  }),
              }
            : undefined,
      });
    });
  }

  function planWithAi() {
    startPlanning(async () => {
      setPlanError(undefined);
      const result = await proposeMonth(projectId, month);
      if (result.error) setPlanError(result.error);
      else toast.success(t(url.view === "board" ? "{count} ideas are waiting on the board" : "{count} ideas are waiting on the calendar", { count: result.count ?? 0 }));
    });
  }
  const askPlan = () => (liveIdeas.length > 0 ? setConfirmReplace(true) : planWithAi());

  // ---- drag and drop ----
  // Stable id so the drag-and-drop accessibility attributes match between server and browser.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }),
  );

  function check(source: DragSource, targetId: string): DropCheck | null {
    if (targetId.startsWith("col:")) {
      if (source.kind !== "item") return null;
      return checkBoardDrop(source.item, targetId.slice(4) as Status, role);
    }
    const day = targetId.startsWith("day:") ? targetId.slice(4) : targetId === "tray" ? null : undefined;
    if (day === undefined) return null;
    if (source.kind === "item") {
      if (dayOf(source.item) === day) return { ok: true, kind: "none" };
      return checkDayDrop(day, today, "item");
    }
    return checkDayDrop(day, today, "idea");
  }

  function onDragStart(event: DragStartEvent) {
    setActive((event.active.data.current as DragSource | undefined) ?? null);
  }

  function endDrag() {
    setActive(null);
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 60);
  }

  function onDragEnd(event: DragEndEvent) {
    endDrag();
    const source = event.active.data.current as DragSource | undefined;
    if (!source || !event.over) return;
    const targetId = String(event.over.id);
    const verdict = check(source, targetId);
    if (!verdict) return;
    if (!verdict.ok) {
      toast(t(verdict.reason));
      return;
    }
    if (source.kind === "idea") {
      if (verdict.kind === "accept") accept(source.idea, targetId.slice(4));
      return;
    }
    const item = source.item;
    switch (verdict.kind) {
      case "status": {
        const status = targetId.slice(4) as Status;
        if (!isMovable(item.status) || !isMovable(status)) return;
        move(item.id, { status }, { changes: { status: item.status }, label: t("Moved to {status}", { status: t(STATUS_STYLES[status].label) }) });
        return;
      }
      case "date": {
        const day = targetId === "tray" ? null : targetId.slice(4);
        move(item.id, { planned_for: day }, { changes: { planned_for: item.planned_for }, label: day ? t("Moved to {day}", { day: formatDay(day, true) }) : t("Date cleared") });
        return;
      }
      case "schedule":
        setScheduleError(undefined);
        setScheduling(item);
        return;
      case "unschedule":
        unschedule(item);
        return;
    }
  }

  // ---- keyboard ----
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector("[data-slot=popover-content],[data-slot=dialog-content]")) return;
      const key = e.key.toLowerCase();
      if (key === "n" && canEdit) setNewOpen(true);
      else if (key === "b") updateUrl({ view: url.view === "board" ? null : "board" }, "push");
      else if (key === "[") router.push(prevHref);
      else if (key === "]") router.push(nextHref);
      else if (e.key === "?") setShortcutsOpen(true);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit, updateUrl, router, prevHref, nextHref, url.view]);

  const defaultRubric = url.rubricFilter.length === 1 ? url.rubricFilter[0] : undefined;

  return (
    <PlanProvider
      value={{
        projectId,
        today,
        role,
        rubrics: rubricMap,
        channels: channelMap,
        active,
        check: (id) => (active ? check(active, id) : null),
        consumeClick: () => justDragged.current,
        accept,
        skip,
        pendingIdeas: bulkPending,
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={url.view} onValueChange={(v) => url.update({ view: v === "board" ? "board" : null }, "push")}>
            <TabsList>
              <TabsTrigger value="calendar">{t("Calendar")}</TabsTrigger>
              <TabsTrigger value="board">{t("Board")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit ? (
              <>
                <Button variant="ghost" size="sm" className="h-9 gap-2" onClick={() => setWeekOpen(true)}>
                  <CalendarClockIcon />
                  {t("Schedule my week")}
                </Button>
                <Button variant="ghost" size="sm" className="h-9 gap-2" onClick={() => setImportOpen(true)}>
                  <ClipboardPasteIcon />
                  {t("Import")}
                </Button>
              </>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-2"
              disabled={planning || !canEdit || activeRubrics.length === 0}
              onClick={askPlan}
            >
              <AiMark className="size-5 rounded-md [&_svg]:size-3" />
              {planning ? t("Planning…") : t("Plan with AI")}
            </Button>
            {canEdit ? (
              <QuickAdd
                projectId={projectId}
                rubrics={rubrics}
                defaultRubric={defaultRubric}
                open={newOpen}
                onOpenChange={setNewOpen}
                trigger={
                  <Button size="sm" className="h-9 gap-2">
                    <PlusIcon />
                    {t("New idea")}
                    <Kbd className="hidden sm:inline-flex">N</Kbd>
                  </Button>
                }
              />
            ) : null}
          </div>
        </div>

        {rubrics.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card/60 px-3 py-2.5 text-sm text-muted-foreground">
            {t("Plans are built from rubrics.")}{" "}
            <Link href={`/projects/${projectId}/rubrics`} className="font-medium text-foreground underline underline-offset-4">
              {t("Add a pillar")}
            </Link>{" "}
            {t("and Plan with AI fills the month for you.")}
          </p>
        ) : (
          <PlanFilters
            rubrics={rubrics}
            channels={channels}
            monthItems={liveItems}
            rubricFilter={url.rubricFilter}
            statusFilter={url.statusFilter}
            channelFilter={url.channelFilter}
            shownCount={shownItems.length + shownIdeas.length}
            onRubrics={(ids) => url.update({ rubric: ids.join(",") || null }, "replace")}
            onStatuses={(s) => url.update({ status: s.join(",") || null }, "replace")}
            onChannels={(ids) => url.update({ channel: ids.join(",") || null }, "replace")}
            onClear={clearFilters}
          />
        )}

        <IdeasStrip
          count={liveIdeas.length}
          view={url.view}
          planning={planning}
          bulkPending={bulkPending}
          rubricCount={activeRubrics.length}
          error={planError}
          onAddAll={addAll}
          onDiscard={discardAll}
          onPlanAgain={askPlan}
        />

        {filtering && shownItems.length === 0 && shownIdeas.length === 0 ? (
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {t("No posts match these filters.")}
            <Button variant="link" size="sm" className="h-auto p-0" onClick={clearFilters}>
              {t("Clear filters")}
            </Button>
          </p>
        ) : null}
        {!filtering && liveItems.length === 0 && liveIdeas.length === 0 && rubrics.length > 0 && !planning ? (
          <p className="text-sm text-muted-foreground">
            {t("Nothing planned for this month yet. Use")} <b className="font-medium text-foreground">{t("Plan with AI")}</b>
            {t(", or press")} <Kbd>N</Kbd> {t("to add an idea.")}
          </p>
        ) : null}

        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={collision}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={endDrag}
          accessibility={{
            announcements,
            screenReaderInstructions: { draggable: t("Press Space to pick up the card. Use the arrow keys to move it, Space to drop it, Escape to cancel.") },
          }}
        >
          {url.view === "board" ? (
            <PlanBoard items={shownItems} ideas={shownIdeas} statusFilter={url.statusFilter} rubrics={rubrics} defaultRubric={defaultRubric} />
          ) : (
            <PlanCalendar month={month} items={shownItems} allItems={liveItems} ideas={shownIdeas} rubrics={rubrics} defaultRubric={defaultRubric} />
          )}
          <DragOverlay>{active ? <DragPreview source={active} /> : null}</DragOverlay>
        </DndContext>

        <p className="hidden text-xs text-muted-foreground md:block">
          {t("Drag cards to move them. Press")} <Kbd>?</Kbd> {t("for shortcuts.")}
        </p>
      </div>

      <ConfirmDialog
        open={confirmReplace}
        onOpenChange={setConfirmReplace}
        title={t(liveIdeas.length === 1 ? "Replace the {count} waiting idea?" : "Replace the {count} waiting ideas?", { count: liveIdeas.length })}
        description={t("Planning again swaps the ideas you haven't added or skipped for a fresh set. Posts already in your plan stay as they are.")}
        confirm={t("Plan again")}
        onConfirm={planWithAi}
      />
      <ScheduleDialog
        item={scheduling}
        today={today}
        pending={schedulePending}
        error={scheduleError}
        onCancel={() => setScheduling(null)}
        onSchedule={(when) => scheduling && schedule(scheduling, when)}
      />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <ImportDialog projectId={projectId} rubrics={rubrics} today={today} open={importOpen} onOpenChange={setImportOpen} />
      <ScheduleWeekDialog projectId={projectId} open={weekOpen} onOpenChange={setWeekOpen} />
    </PlanProvider>
  );
}
