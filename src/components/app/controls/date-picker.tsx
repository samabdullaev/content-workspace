"use client";

import { CalendarIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

// Dates are plain "YYYY-MM-DD" strings in the brand's day (no timezone drift).
function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fromIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function formatDay(iso: string) {
  return fromIso(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
/** Today in the brand's timezone, as YYYY-MM-DD. Call from event handlers, not during render. */
export function brandTodayIso() {
  return new Date(Date.now() + BRAND_UTC_OFFSET_HOURS * 3_600_000)
    .toISOString()
    .slice(0, 10);
}
export function addDaysIso(iso: string, days: number) {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

type Props = {
  name?: string;
  id?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  clearable?: boolean;
  /** "sm" renders a compact pill that matches chips in a header row. */
  size?: "default" | "sm";
  "aria-label"?: string;
};

export function DatePicker({
  name,
  id,
  value,
  defaultValue = "",
  onChange,
  placeholder: placeholderProp,
  className,
  required,
  clearable = true,
  size = "default",
  ...rest
}: Props) {
  const t = useT();
  const placeholder = placeholderProp ?? t("Pick a date");
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const current = value ?? inner;
  const set = (iso: string) => {
    if (value === undefined) setInner(iso);
    onChange?.(iso);
  };
  const presets = () => {
    const today = brandTodayIso();
    const dow = fromIso(today).getDay();
    const nextMonday = addDaysIso(today, (8 - dow) % 7 || 7);
    return [
      { label: "Today", iso: today },
      { label: "Tomorrow", iso: addDaysIso(today, 1) },
      { label: "Next Monday", iso: nextMonday },
      { label: "In a week", iso: addDaysIso(today, 7) },
    ];
  };
  return (
    <>
      {name ? (
        <input type="hidden" name={name} value={current} required={required} />
      ) : null}
      <span className={cn("relative inline-flex", className)}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                id={id}
                type="button"
                variant="outline"
                aria-label={rest["aria-label"]}
                className={cn(
                  "w-full justify-start gap-2 bg-card font-normal",
                  size === "sm" ? "h-7 rounded-full px-2.5 text-xs [&_svg]:size-3.5" : "h-10 px-3",
                  clearable && current && (size === "sm" ? "pr-7" : "pr-9"),
                  !current && "text-muted-foreground",
                )}
              />
            }
          >
            <CalendarIcon className={cn("text-muted-foreground", size === "sm" ? "size-3.5" : "size-4")} />
            <span className="truncate">
              {current ? formatDay(current) : placeholder}
            </span>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[19.5rem] max-w-[calc(100vw-1.5rem)] p-0">
            <DatePresets
              presets={presets}
              onPick={(iso) => {
                set(iso);
                setOpen(false);
              }}
            />
            <Calendar
              mode="single"
              selected={current ? fromIso(current) : undefined}
              defaultMonth={current ? fromIso(current) : undefined}
              weekStartsOn={1}
              onSelect={(d) => {
                if (d) set(toIso(d));
                setOpen(false);
              }}
              className="w-full bg-transparent p-3 [--cell-size:--spacing(9)]"
            classNames={{ root: "w-full" }}
            />
          </PopoverContent>
        </Popover>
        {clearable && current ? (
          <button
            type="button"
            aria-label={t("Clear date")}
            className={cn("absolute top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground", size === "sm" ? "right-1" : "right-2")}
            onClick={() => set("")}
          >
            <XIcon className="size-3.5" />
          </button>
        ) : null}
      </span>
    </>
  );
}

function DatePresets({
  presets,
  onPick,
}: {
  presets: () => { label: string; iso: string }[];
  onPick: (iso: string) => void;
}) {
  const t = useT();
  // Presets are computed on click so render stays pure.
  const labels = ["Today", "Tomorrow", "Next Monday", "In a week"];
  return (
    <div className="grid grid-cols-2 gap-1.5 border-b p-2.5">
      {labels.map((label) => (
        <button
          key={label}
          type="button"
          className="cursor-pointer rounded-md border bg-card px-2 py-1 text-xs hover:border-foreground/25 hover:bg-muted"
          onClick={() => onPick(presets().find((p) => p.label === label)!.iso)}
        >
          {t(label)}
        </button>
      ))}
    </div>
  );
}
