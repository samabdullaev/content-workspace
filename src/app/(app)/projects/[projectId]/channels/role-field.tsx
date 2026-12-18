"use client";

import { Input } from "@/components/ui/input";
import { Field } from "../_setup/form-sheet";

// Common channel roles (mvp-spec §7.3). Chips fill the input; the role stays free text.
export const ROLE_PRESETS = ["Community core, every CTA points here", "Showcase", "Archive", "Professional face"] as const;

export function RoleField({ id, value, onChange, name }: { id: string; value: string; onChange: (v: string) => void; name?: string }) {
  return (
    <Field label="Role" htmlFor={id} hint="What this channel is for. The AI uses it when it plans and writes.">
      <Input id={id} name={name} value={value} onChange={(e) => onChange(e.target.value)} maxLength={200} placeholder="e.g. Community core, every CTA points here" />
      <div className="flex flex-wrap gap-1.5">
        {ROLE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className="cursor-pointer rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground hover:border-foreground/25 hover:text-foreground"
          >
            {preset}
          </button>
        ))}
      </div>
    </Field>
  );
}
