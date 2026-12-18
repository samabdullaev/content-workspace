"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { createProject, type CreateProjectState } from "./actions";

export function CreateProjectForm() {
  const [state, formAction, pending] = useActionState<CreateProjectState, FormData>(
    createProject,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-2">
        <Label htmlFor="project-name">Project name</Label>
        <Input id="project-name" name="name" placeholder="e.g. UzTech" required maxLength={80} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="project-type">Type</Label>
        <select
          id="project-type"
          name="type"
          defaultValue="startup"
          className="h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create project"}
      </Button>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive sm:basis-full">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
