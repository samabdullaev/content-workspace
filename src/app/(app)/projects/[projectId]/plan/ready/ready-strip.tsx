"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type ReadyChip = { label: string; count: number; tone?: "danger" | "brand" };

/** The collapsible frame of "Ready for you": a one-line header with counts, the rows below. */
export function ReadyStrip({ chips, aside, children }: { chips: ReadyChip[]; aside: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const total = chips.reduce((sum, c) => sum + c.count, 0);
  return (
    <section aria-labelledby="ready-title" className="flex min-w-0 flex-col rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="ready-body"
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg pr-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <ChevronDownIcon aria-hidden className={cn("size-4 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <h2 id="ready-title" className="text-sm font-semibold">
            Ready for you{total > 0 ? ` · ${total}` : ""}
          </h2>
        </button>
        <ul className="flex flex-wrap gap-1.5" aria-label="Summary">
          {chips
            .filter((c) => c.count > 0)
            .map((c) => (
              <li
                key={c.label}
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs tabular-nums",
                  c.tone === "danger" ? "bg-destructive/10 text-destructive" : c.tone === "brand" ? "bg-brand/10 text-brand-ink" : "bg-muted text-muted-foreground",
                )}
              >
                {c.count} {c.label}
              </li>
            ))}
        </ul>
        <div className="min-w-0 basis-full text-xs text-muted-foreground sm:ml-auto sm:basis-auto sm:text-right">{aside}</div>
      </div>
      {open ? (
        <div id="ready-body" className="flex flex-col gap-3 border-t px-1.5 py-2 sm:px-2.5">
          {children}
        </div>
      ) : null}
    </section>
  );
}
