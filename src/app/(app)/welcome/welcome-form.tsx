"use client";

import { useActionState } from "react";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { GOAL_LABELS, REFERRAL_LABELS, ROLE_LABELS, optionsOf } from "@/lib/profile-options";
import { finishWelcome, type WelcomeState } from "./actions";

const QUESTIONS = [
  { name: "role", label: "What describes you best?", options: optionsOf(ROLE_LABELS) },
  { name: "goal", label: "What do you want from Postbrain most?", options: optionsOf(GOAL_LABELS) },
  { name: "referralSource", label: "How did you find Postbrain?", options: optionsOf(REFERRAL_LABELS) },
] as const;

export function WelcomeForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<WelcomeState, FormData>(finishWelcome, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      {QUESTIONS.map((q) => (
        <div key={q.name} className="flex flex-col gap-2">
          <Label htmlFor={`welcome-${q.name}`}>{q.label}</Label>
          <SelectField id={`welcome-${q.name}`} name={q.name} options={[...q.options]} placeholder="Choose one" />
        </div>
      ))}

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="submit" name="intent" value="skip" variant="ghost" disabled={pending}>
          Skip
        </Button>
        <Button type="submit" name="intent" value="save" disabled={pending}>
          {pending ? "Saving…" : "Continue"}
        </Button>
      </div>
    </form>
  );
}
