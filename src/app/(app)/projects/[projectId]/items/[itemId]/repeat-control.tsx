"use client";

import { Repeat2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { brandTodayIso } from "@/components/app/controls/date-picker";
import { RepeatPicker } from "@/components/app/repeat-picker";
import { useT } from "@/components/i18n/i18n-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { REPEAT_KINDS, repeatEnd, ruleLabel, shortDate, weekdayOf, type RepeatEvery, type RepeatRule } from "@/lib/recurrence";
import { repeatPost, stopRepeating } from "../../recurrence-actions";

export type Recurrence = { id: string; every: RepeatEvery; weekdays: number[] | null; weeks: number; starts_on: string } | null;

/**
 * Editor header: "↻ Repeats every Fri · until 15 Jan · Stop" on a repeating post, or a "Repeat" button
 * that plans idea copies of this post every day / week / 2 weeks / 30 days (owners and editors, posts not yet scheduled).
 */
export function RepeatControl({
  projectId,
  itemId,
  plannedFor,
  recurrence,
  canRepeat,
  canStop,
}: {
  projectId: string;
  itemId: string;
  plannedFor: string | null;
  recurrence: Recurrence;
  canRepeat: boolean;
  canStop: boolean;
}) {
  if (recurrence) return <RepeatChip projectId={projectId} itemId={itemId} recurrence={recurrence} canStop={canStop} />;
  if (!canRepeat) return null;
  return <RepeatButton projectId={projectId} itemId={itemId} plannedFor={plannedFor} />;
}

function RepeatChip({ projectId, itemId, recurrence, canStop }: { projectId: string; itemId: string; recurrence: NonNullable<Recurrence>; canStop: boolean }) {
  const t = useT();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const until = shortDate(repeatEnd(recurrence.starts_on, recurrence.weeks));

  function stop() {
    startTransition(async () => {
      const res = await stopRepeating(projectId, recurrence.id, itemId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setConfirming(false);
      toast.success(
        res.removed
          ? t(res.removed === 1 ? "Stopped. {count} future idea removed." : "Stopped. {count} future ideas removed.", { count: res.removed })
          : t("Stopped repeating. Nothing was removed."),
      );
      router.refresh();
    });
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-card py-0.5 pr-0.5 pl-2.5 text-xs">
      <Repeat2Icon aria-hidden="true" className="size-3.5 text-foreground/70" />
      <span>
        {t("Repeats {rule} · until {date}", { rule: ruleLabel(recurrence), date: until })}
      </span>
      {canStop ? (
        <>
          <Button type="button" variant="ghost" size="xs" className="h-6 rounded-full px-2" onClick={() => setConfirming(true)}>
            {t("Stop")}
          </Button>
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Stop repeating?")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t(
                    "Future ideas from this repeat that nobody has written or edited yet are removed. This post and any post someone worked on stay in your plan.",
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("Keep repeating")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" disabled={pending} onClick={stop}>
                  {pending ? t("Stopping…") : t("Stop repeating")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </span>
  );
}

function RepeatButton({ projectId, itemId, plannedFor }: { projectId: string; itemId: string; plannedFor: string | null }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [startsOn, setStartsOn] = useState(plannedFor ?? "");
  const [rule, setRule] = useState<RepeatRule>({ every: "week", weekdays: plannedFor ? [weekdayOf(plannedFor)] : [], weeks: 4 });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    // Same start as the server: the post's day if it's still ahead, otherwise today.
    const today = brandTodayIso();
    const start = plannedFor && plannedFor > today ? plannedFor : today;
    setStartsOn(start);
    setError(undefined);
    if (rule.weekdays.length === 0) setRule({ ...rule, weekdays: [weekdayOf(plannedFor ?? start)] });
  }

  function save() {
    if (REPEAT_KINDS[rule.every ?? "week"].usesWeekdays && rule.weekdays.length === 0) {
      setError(t("Pick at least one day."));
      return;
    }
    startTransition(async () => {
      setError(undefined);
      const res = await repeatPost(projectId, itemId, rule);
      if (res.error) {
        setError(res.error);
        return;
      }
      setOpen(false);
      toast.success(t("Repeating {rule}: {count} posts in your plan", { rule: ruleLabel(rule), count: res.count ?? 0 }));
      router.refresh();
    });
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button type="button" variant="outline" size="xs" className="h-7 rounded-full bg-card px-2.5">
            <Repeat2Icon /> {t("Repeat")}
          </Button>
        }
      />
      <PopoverContent align="start" className="w-[22rem] max-w-[calc(100vw-1rem)] gap-3 p-3">
        <div>
          <p className="text-sm font-semibold">{t("Repeat this post")}</p>
          <p className="text-xs text-muted-foreground">{t("Plans an idea with the same title, notes, pillar and channel on each day.")}</p>
        </div>
        {startsOn ? <RepeatPicker value={rule} onChange={setRule} startsOn={startsOn} /> : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            {t("Cancel")}
          </Button>
          <Button type="button" size="sm" disabled={pending} onClick={save}>
            {pending ? t("Planning…") : t("Repeat")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
