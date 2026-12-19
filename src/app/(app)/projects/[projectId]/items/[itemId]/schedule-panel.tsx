"use client";

import { useState } from "react";
import { brandDateTimeToIso, DateTimePicker } from "@/components/app/controls/date-time-picker";
import { addDaysIso, brandTodayIso, formatDay } from "@/components/app/controls/date-picker";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { BRAND_UTC_OFFSET_HOURS, brandNow } from "@/lib/dates";
import { formatBrandDateTime } from "./editor-utils";

type Pick = { date: string; time: string };

// Quick picks are computed on click (they depend on "now"), so render stays pure.
function inOneHour(): Pick {
  const t = brandNow();
  t.setUTCMinutes(t.getUTCMinutes() + 60);
  const minutes = t.getUTCMinutes();
  // The time list has 30-minute steps: round up to the next one.
  t.setUTCMinutes(minutes === 0 || minutes === 30 ? minutes : minutes < 30 ? 30 : 60, 0, 0);
  return { date: t.toISOString().slice(0, 10), time: t.toISOString().slice(11, 16) };
}

export function SchedulePanel({
  plannedFor,
  initialIso,
  pending,
  onSchedule,
  onClose,
}: {
  plannedFor: string | null;
  initialIso: string | null;
  pending: boolean;
  onSchedule: (iso: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const start: Pick = initialIso
    ? (() => {
        const shifted = new Date(Date.parse(initialIso) + BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString();
        return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
      })()
    : { date: plannedFor ?? "", time: "10:00" };
  const [picker, setPicker] = useState({ key: 0, ...start });
  const [when, setWhen] = useState<string | null>(start.date ? brandDateTimeToIso(start.date, start.time) : null);

  function choose(pick: Pick) {
    setPicker((p) => ({ key: p.key + 1, ...pick }));
    setWhen(brandDateTimeToIso(pick.date, pick.time));
  }

  const chips: { label: string; pick: () => Pick }[] = [
    ...(plannedFor ? [{ label: t("{day} · 10:00 (planned)", { day: formatDay(plannedFor) }), pick: () => ({ date: plannedFor, time: "10:00" }) }] : []),
    { label: t("Tomorrow 09:00"), pick: () => ({ date: addDaysIso(brandTodayIso(), 1), time: "09:00" }) },
    { label: t("In 1 hour"), pick: inOneHour },
  ];

  return (
    <div className="flex flex-col gap-3 border-b pb-3">
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => choose(chip.pick())}
            className="cursor-pointer rounded-full border bg-card px-3 py-1 text-xs hover:border-foreground"
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <DateTimePicker key={picker.key} defaultDate={picker.date} defaultTime={picker.time} onChange={setWhen} />
        <span className="font-mono text-xs text-muted-foreground">UTC+{BRAND_UTC_OFFSET_HOURS}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!when || pending} onClick={() => when && onSchedule(when)}>
          {pending ? t("Scheduling…") : when ? t("Schedule for {date}", { date: formatBrandDateTime(when) }) : t("Pick a date")}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {t("Close")}
        </Button>
      </div>
    </div>
  );
}
