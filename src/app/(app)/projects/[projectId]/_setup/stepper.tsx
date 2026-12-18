"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A − / + number control (no native number input). A hidden input carries the value into forms.
export function Stepper({
  id,
  name,
  value,
  onChange,
  min = 0,
  max = 60,
  label,
  className,
}: {
  id?: string;
  name?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  className?: string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div
      id={id}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          set(value + 1);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          set(value - 1);
        }
      }}
      className={cn(
        "inline-flex h-10 items-center rounded-lg border bg-card outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Button type="button" variant="ghost" size="icon-sm" tabIndex={-1} aria-label="Fewer" disabled={value <= min} onClick={() => set(value - 1)} className="ml-1">
        <MinusIcon />
      </Button>
      <span className="w-10 text-center font-mono text-sm tabular-nums">{value}</span>
      <Button type="button" variant="ghost" size="icon-sm" tabIndex={-1} aria-label="More" disabled={value >= max} onClick={() => set(value + 1)} className="mr-1">
        <PlusIcon />
      </Button>
    </div>
  );
}
