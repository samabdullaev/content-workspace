"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LANGUAGE_LABELS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { saveBrandProfile, type ActionState } from "./actions";

type Profile = Database["public"]["Tables"]["brand_profiles"]["Row"];

const SECTIONS: { title: string; fields: { name: keyof Profile; label: string; rows?: number }[] }[] = [
  {
    title: "Brand platform",
    fields: [
      { name: "message", label: "Message", rows: 2 },
      { name: "essence", label: "Essence", rows: 2 },
      { name: "character", label: "Tone of voice", rows: 4 },
      { name: "usp", label: "What makes it different", rows: 2 },
      { name: "rational_benefits", label: "Rational benefits", rows: 2 },
      { name: "emotional_benefits", label: "Emotional benefits", rows: 2 },
      { name: "attributes", label: "Attributes", rows: 2 },
    ],
  },
  {
    title: "Audience",
    fields: [
      { name: "audience_demographics", label: "Who they are", rows: 2 },
      { name: "audience_psychographics", label: "What they care about", rows: 2 },
      { name: "audience_pains", label: "Their pains", rows: 2 },
      { name: "audience_goals", label: "Their goals", rows: 2 },
    ],
  },
  {
    title: "Goals and rhythm",
    fields: [
      { name: "main_goal", label: "Main goal", rows: 2 },
      { name: "kpi", label: "Key number", rows: 1 },
      { name: "publishing_rhythm", label: "Publishing rhythm", rows: 2 },
    ],
  },
];

export function BrandProfileForm({ projectId, profile }: { projectId: string; profile: Profile }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveBrandProfile.bind(null, projectId), {});

  return (
    <form action={action} className="flex flex-col gap-5">
      {SECTIONS.map((section) => (
        <section key={section.title} className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-heading text-base font-semibold">{section.title}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {section.fields.map((field) => (
              <div key={field.name} className={field.name === "character" ? "flex flex-col gap-2 md:col-span-2" : "flex flex-col gap-2"}>
                <Label htmlFor={field.name}>{field.label}</Label>
                <Textarea id={field.name} name={field.name} rows={field.rows} defaultValue={(profile[field.name] as string | null) ?? ""} />
              </div>
            ))}
            {section.title === "Brand platform" ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="values">Values (one per line)</Label>
                <Textarea id="values" name="values" rows={3} defaultValue={profile.values.join("\n")} />
              </div>
            ) : null}
          </div>
        </section>
      ))}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="mb-3 font-heading text-base font-semibold">Content languages</h2>
        <div className="flex flex-wrap gap-4">
          {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="languages"
                value={value}
                defaultChecked={profile.languages.includes(value as Profile["languages"][number])}
                className="size-4 accent-foreground"
              />
              {label}
            </label>
          ))}
        </div>
      </section>
      <div className="sticky bottom-4 flex items-center gap-3 self-start rounded-xl border bg-card/95 p-2 pl-3 shadow-sm backdrop-blur">
        <span className="text-sm text-muted-foreground">{state.ok ? "Saved ✓" : state.error ?? "Edit anything, then save."}</span>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save brand brain"}
        </Button>
      </div>
    </form>
  );
}
