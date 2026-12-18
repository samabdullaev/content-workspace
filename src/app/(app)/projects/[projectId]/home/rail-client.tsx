"use client";

import { useState, useSyncExternalStore } from "react";
import { formatDay } from "@/components/app/controls/date-picker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useHome } from "./home-context";

export type WeekDay = { iso: string; weekday: string; day: number; out: number; planned: number };

/** 7 day dots: filled = something goes out (scheduled/published), ring = planned, hatched = empty. Click opens that day in the list. */
export function WeekDots({ days }: { days: WeekDay[] }) {
  const { reveal } = useHome();
  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((d, i) => {
        const total = d.out + d.planned;
        const label = total === 0 ? "nothing planned" : `${d.out ? `${d.out} going out` : ""}${d.out && d.planned ? ", " : ""}${d.planned ? `${d.planned} planned` : ""}`;
        return (
          <Tooltip key={d.iso}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={`${formatDay(d.iso)}: ${label}`}
                  onClick={() => reveal("upcoming", `day-${d.iso}`)}
                  className="flex min-w-0 flex-col items-center gap-1 rounded-md py-1 hover:bg-muted/60"
                />
              }
            >
              <span className={cn("text-[10px] text-muted-foreground", i === 0 && "font-semibold text-brand-ink")}>{d.weekday}</span>
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                  d.out > 0 && "bg-foreground text-white",
                  d.out === 0 && d.planned > 0 && "border-[1.5px] border-dashed border-foreground/60",
                  total === 0 && "hatch border border-dashed text-muted-foreground",
                  i === 0 && "ring-2 ring-brand ring-offset-1 ring-offset-panel",
                )}
              >
                {d.day}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {formatDay(d.iso)} · {label}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

export type RailSection = { value: string; title: React.ReactNode; content: React.ReactNode };

const XL = "(min-width: 1280px)";
function subscribe(cb: () => void) {
  const mq = window.matchMedia(XL);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Below xl the rail is a stack of accordions (only "This week" open); from xl every section is open and fixed. */
export function RailAccordion({ sections }: { sections: RailSection[] }) {
  const isXl = useSyncExternalStore(subscribe, () => window.matchMedia(XL).matches, () => true);
  const [open, setOpen] = useState<string[]>(["week"]);
  const all = sections.map((s) => s.value);
  return (
    <Accordion
      multiple
      value={isXl ? all : open}
      onValueChange={(v) => {
        if (!isXl) setOpen(v as string[]);
      }}
      className={cn(isXl && "[&_[data-slot=accordion-trigger]]:pointer-events-none [&_[data-slot=accordion-trigger-icon]]:hidden!")}
    >
      {sections.map((s) => (
        <AccordionItem key={s.value} value={s.value}>
          <AccordionTrigger className="py-3 text-[13px] font-semibold hover:no-underline">{s.title}</AccordionTrigger>
          <AccordionContent>{s.content}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
