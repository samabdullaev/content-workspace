"use client";

import { useState } from "react";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { DatePicker } from "./date-picker";
import { SelectField } from "./select-field";
import { useT } from "@/components/i18n/i18n-provider";

export const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const OFFSET = `+${String(BRAND_UTC_OFFSET_HOURS).padStart(2, "0")}:00`;

/** "YYYY-MM-DD" + "HH:MM" in the brand's timezone → UTC ISO string. */
export function brandDateTimeToIso(date: string, time: string) {
  return new Date(`${date}T${time}:00${OFFSET}`).toISOString();
}

export function DateTimePicker({
  defaultDate = "",
  defaultTime = "10:00",
  onChange,
}: {
  defaultDate?: string;
  defaultTime?: string;
  onChange: (iso: string | null) => void;
}) {
  const tr = useT();
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);
  const emit = (d: string, t: string) => onChange(d && t ? brandDateTimeToIso(d, t) : null);
  return (
    <div className="flex items-center gap-2">
      <DatePicker
        aria-label={tr("Date")}
        value={date}
        clearable={false}
        onChange={(d) => {
          setDate(d);
          emit(d, time);
        }}
        className="w-44"
      />
      <SelectField
        aria-label={tr("Time")}
        value={time}
        onValueChange={(t) => {
          setTime(t);
          emit(date, t);
        }}
        options={TIMES.map((t) => ({ value: t, label: t }))}
        className="w-28"
      />
      <span className="text-xs text-muted-foreground">{tr("Tashkent")}</span>
    </div>
  );
}
