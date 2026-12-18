"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FORMAT_LABELS, GOAL_LABELS, PLATFORMS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import {
  acceptSuggestion,
  createRubric,
  deleteRubric,
  suggestRubrics,
  type ActionState,
  type RubricSuggestion,
} from "./actions";

type Tables = Database["public"]["Tables"];
type Rubric = Pick<Tables["rubrics"]["Row"], "id" | "name" | "goal" | "format" | "per_month" | "description" | "channel_id" | "color">;
type Channel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform">;

const selectClass = "h-8 w-full rounded-lg border bg-transparent px-2 text-sm";

function Meta({ rubric, channels }: { rubric: Pick<Rubric, "goal" | "format" | "per_month" | "channel_id">; channels: Channel[] }) {
  const channel = channels.find((c) => c.id === rubric.channel_id);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>{GOAL_LABELS[rubric.goal]}</span>
      <span>{FORMAT_LABELS[rubric.format]}</span>
      <span>{channel ? `${PLATFORMS[channel.platform].label} · ${channel.name}` : "Any channel"}</span>
      <span className="font-medium text-foreground">{rubric.per_month}/month</span>
    </div>
  );
}

function RubricCard({ projectId, rubric, channels }: { projectId: string; rubric: Rubric; channels: Channel[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className={cn("flex flex-col gap-2.5 rounded-2xl border bg-card p-4", pending && "opacity-50")}>
      <div className="flex items-start gap-2">
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase", RUBRIC_COLOR_STYLES[rubric.color].className)}>
          {rubric.name}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={pending}
          aria-label={`Delete rubric ${rubric.name}`}
          onClick={() => startTransition(() => deleteRubric(projectId, rubric.id))}
        >
          Delete
        </Button>
      </div>
      {rubric.description ? <p className="text-sm leading-relaxed">{rubric.description}</p> : null}
      <Meta rubric={rubric} channels={channels} />
    </div>
  );
}

function SuggestionCard({
  projectId,
  suggestion,
  channels,
  onDone,
}: {
  projectId: string;
  suggestion: RubricSuggestion;
  channels: Channel[];
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8] p-4">
      <div className="flex items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase", RUBRIC_COLOR_STYLES[suggestion.color].className)}>
          {suggestion.name}
        </span>
        <span className="ml-auto text-xs font-medium text-brand-ink">Suggested</span>
      </div>
      <p className="text-sm leading-relaxed">{suggestion.description}</p>
      <p className="text-xs text-muted-foreground">e.g. “{suggestion.example}”</p>
      <Meta rubric={suggestion} channels={channels} />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await acceptSuggestion(projectId, suggestion);
              if (result.error) setError(result.error);
              else onDone();
            })
          }
        >
          Accept
        </Button>
        <Button size="sm" variant="outline" className="flex-1" disabled={pending} onClick={onDone}>
          Skip
        </Button>
      </div>
    </div>
  );
}

function AddRubricForm({ projectId, channels }: { projectId: string; channels: Channel[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createRubric.bind(null, projectId), {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <h2 className="font-heading text-base font-semibold">Add a rubric</h2>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="r-name">Name</Label>
        <Input id="r-name" name="name" placeholder="e.g. Meetup recap" maxLength={80} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-goal">Goal</Label>
          <select id="r-goal" name="goal" defaultValue="trust" className={selectClass}>
            {Object.entries(GOAL_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-format">Format</Label>
          <select id="r-format" name="format" defaultValue="post" className={selectClass}>
            {Object.entries(FORMAT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-channel">Channel</Label>
          <select id="r-channel" name="channel_id" defaultValue="" className={selectClass}>
            <option value="">Any channel</option>
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-per">Posts per month</Label>
          <Input id="r-per" name="per_month" type="number" min={0} max={60} defaultValue={4} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="r-desc">What goes in it</Label>
        <Textarea id="r-desc" name="description" rows={2} maxLength={1000} />
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Colour</legend>
        <div className="flex gap-2">
          {Object.entries(RUBRIC_COLOR_STYLES).map(([value, style], i) => (
            <label key={value} className="cursor-pointer">
              <input type="radio" name="color" value={value} defaultChecked={i === 0} className="peer sr-only" />
              <span
                title={style.label}
                className="block size-7 rounded-full border peer-checked:ring-2 peer-checked:ring-foreground peer-checked:ring-offset-2 peer-focus-visible:ring-2"
                style={{ background: style.swatch }}
              />
              <span className="sr-only">{style.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add rubric"}</Button>
    </form>
  );
}

export function RubricsView({ projectId, rubrics, channels }: { projectId: string; rubrics: Rubric[]; channels: Channel[] }) {
  const [suggestions, setSuggestions] = useState<RubricSuggestion[]>([]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const total = rubrics.reduce((sum, r) => sum + r.per_month, 0);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#efede9] px-3 py-2.5">
          <AiMark />
          <span className="text-sm">
            {pending ? "Reading your brand brain…" : <><b>{rubrics.length} rubrics</b> <span className="text-muted-foreground">· {total} posts a month</span></>}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(undefined);
                const result = await suggestRubrics(projectId);
                if (result.error) setError(result.error);
                else setSuggestions(result.suggestions ?? []);
              })
            }
          >
            {pending ? "Thinking…" : "Suggest rubrics"}
          </Button>
        </div>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <div className="grid gap-3 md:grid-cols-2">
          {suggestions.map((s, i) => (
            <SuggestionCard
              key={`${s.name}-${i}`}
              projectId={projectId}
              suggestion={s}
              channels={channels}
              onDone={() => setSuggestions((list) => list.filter((x) => x !== s))}
            />
          ))}
          {rubrics.map((r) => (
            <RubricCard key={r.id} projectId={projectId} rubric={r} channels={channels} />
          ))}
        </div>
        {rubrics.length === 0 && suggestions.length === 0 ? (
          <p className="rounded-2xl border border-dashed bg-card/60 p-8 text-center text-sm text-muted-foreground">
            No rubrics yet. Ask for suggestions or add your own series.
          </p>
        ) : null}
      </div>
      <AddRubricForm projectId={projectId} channels={channels} />
    </div>
  );
}
