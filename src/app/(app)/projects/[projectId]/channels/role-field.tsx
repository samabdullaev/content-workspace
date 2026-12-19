"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { Input } from "@/components/ui/input";
import { Field } from "../_setup/form-sheet";

// Common channel roles (mvp-spec §7.3). Chips fill the input (in the UI language); the role stays free text.
export const ROLE_PRESETS = ["Community core, every CTA points here", "Showcase", "Archive", "Professional face"] as const;

export function RoleField({ id, value, onChange, name }: { id: string; value: string; onChange: (v: string) => void; name?: string }) {
  const t = useT();
  return (
    <Field label={t("Role")} htmlFor={id} hint={t("What this channel is for. The AI uses it when it plans and writes.")}>
      <Input
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={200}
        placeholder={t("e.g. {example}", { example: t(ROLE_PRESETS[0]) })}
      />
      <div className="flex flex-wrap gap-1.5">
        {ROLE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(t(preset))}
            className="cursor-pointer rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground hover:border-foreground/25 hover:text-foreground"
          >
            {t(preset)}
          </button>
        ))}
      </div>
    </Field>
  );
}
