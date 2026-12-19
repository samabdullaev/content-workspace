"use client";

import { useActionState, useState } from "react";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { INDUSTRY_LABELS, optionsOf } from "@/lib/profile-options";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { createProject, type CreateProjectState } from "./actions";

type ProjectType = Database["public"]["Enums"]["project_type"];

// Starter rubric themes per brand type (mvp-spec §7.2), so the choice explains itself.
const TYPE_HINTS: Record<ProjectType, string> = {
  personal: "Lessons, opinions, behind the scenes",
  startup: "Build in public, launches, customer stories",
  business: "Studio, agency or shop: work, process, clients",
  community: "Events, reminders, recaps",
  other: "Start blank and shape it yourself",
};

export function CreateBrandForm({ onCancel, autoFocus = true }: { onCancel?: () => void; autoFocus?: boolean }) {
  const [state, formAction, pending] = useActionState<CreateProjectState, FormData>(createProject, {});
  const [name, setName] = useState("");
  const [type, setType] = useState<ProjectType | null>(null);
  const ready = name.trim().length > 0 && type !== null;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="brand-name">Brand name</Label>
        <Input
          id="brand-name"
          name="name"
          placeholder="e.g. UzTech"
          required
          maxLength={80}
          autoFocus={autoFocus}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">What kind of brand is it?</legend>
        <input type="hidden" name="type" value={type ?? ""} />
        <RadioGroup value={type} onValueChange={(v) => setType(v as ProjectType)} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((value) => (
            <Label
              key={value}
              className={cn(
                "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 font-normal transition-colors hover:border-foreground/25",
                "has-data-checked:border-foreground has-data-checked:bg-panel has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              )}
            >
              <RadioGroupItem value={value} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{PROJECT_TYPE_LABELS[value]}</span>
                <span className="text-xs leading-snug text-muted-foreground">{TYPE_HINTS[value]}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="brand-industry">
          Industry <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <SelectField id="brand-industry" name="industry" options={optionsOf(INDUSTRY_LABELS)} placeholder="Choose an industry" />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={!ready || pending}>
          {pending ? "Creating…" : "Create and set up voice"}
        </Button>
      </div>
    </form>
  );
}
