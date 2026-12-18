"use client";

import { DatePicker } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { STATUS_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { acceptChain, createCampaign, deleteCampaign, discardChain, planChain } from "./actions";

type Tables = Database["public"]["Tables"];
type Item = Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "planned_for" | "status" | "is_suggestion">;
export type CampaignWithItems = Pick<Tables["campaigns"]["Row"], "id" | "name" | "type" | "starts_at" | "details"> & { items: Item[] };

function dayOffset(eventDay: string, planned: string | null) {
  if (!planned) return "";
  const diff = Math.round((Date.parse(`${planned}T00:00:00Z`) - Date.parse(`${eventDay}T00:00:00Z`)) / 86_400_000);
  if (diff === 0) return "Day";
  return diff > 0 ? `+${diff}d` : `${diff}d`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function ChainReview({ projectId, campaign, eventDay }: { projectId: string; campaign: CampaignWithItems; eventDay: string }) {
  const suggestions = campaign.items.filter((i) => i.is_suggestion);
  const [unselected, setUnselected] = useState<Set<string>>(() => new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const selected = suggestions.filter((s) => !unselected.has(s.id)).map((s) => s.id);
  const run = (fn: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      if (r.error) setError(r.error);
    });

  return (
    <div className="flex flex-col gap-3 rounded-xl border-[1.5px] border-dashed border-[#ffb497] bg-[#fffbf8] p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <AiMark className="size-6" />
        <b>{suggestions.length} posts proposed</b>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => discardChain(projectId, campaign.id))}>
            Discard
          </Button>
          <Button size="sm" disabled={pending || selected.length === 0} onClick={() => run(() => acceptChain(projectId, campaign.id, selected))}>
            {pending ? "Saving…" : `Add ${selected.length} to plan`}
          </Button>
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <ul className="flex flex-col divide-y rounded-lg border bg-card">
        {suggestions.map((s) => (
          <li key={s.id}>
            <label className="flex items-start gap-3 p-3">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-foreground"
                checked={!unselected.has(s.id)}
                onChange={() =>
                  setUnselected((prev) => {
                    const next = new Set(prev);
                    if (next.has(s.id)) next.delete(s.id);
                    else next.add(s.id);
                    return next;
                  })
                }
              />
              <span className="w-12 shrink-0 pt-0.5 font-mono text-xs text-muted-foreground">{dayOffset(eventDay, s.planned_for)}</span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold">{s.title}</span>
                {s.raw_input ? <span className="text-xs text-muted-foreground">{s.raw_input}</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CampaignCard({ projectId, campaign }: { projectId: string; campaign: CampaignWithItems }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const eventDay = campaign.starts_at.slice(0, 10);
  const time = campaign.starts_at.slice(11, 16);
  const accepted = campaign.items.filter((i) => !i.is_suggestion);
  const hasSuggestions = campaign.items.some((i) => i.is_suggestion);

  return (
    <article className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-5", pending && "opacity-80")}>
      <header className="flex flex-wrap items-start gap-3">
        <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-foreground text-white">
          <span className="text-[10px] uppercase">{new Date(campaign.starts_at).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</span>
          <span className="font-heading text-lg leading-none font-semibold">{Number(eventDay.slice(8))}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#ffede5] px-2 py-0.5 text-[11px] font-semibold text-[#b23d0c] uppercase">{campaign.type}</span>
            <span className="text-xs text-muted-foreground">
              {formatDate(campaign.starts_at)}
              {time !== "00:00" ? ` · ${time}` : ""}
            </span>
          </div>
          <h3 className="mt-1 font-heading text-lg font-semibold">{campaign.name}</h3>
          {campaign.details ? <p className="mt-1 text-sm text-muted-foreground">{campaign.details}</p> : null}
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Delete campaign ${campaign.name}`}
          onClick={() => startTransition(() => deleteCampaign(projectId, campaign.id))}
        >
          Delete
        </Button>
      </header>

      {accepted.length > 0 ? (
        <ol className="relative flex flex-col gap-2 border-l-2 border-border pl-4">
          {accepted.map((item) => {
            const status = STATUS_STYLES[item.status];
            return (
              <li key={item.id} className="relative">
                <span className="absolute top-3 -left-[21px] size-2.5 rounded-full border-2 border-card bg-brand" aria-hidden="true" />
                <Link
                  href={`/projects/${projectId}/items/${item.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-xl border bg-background px-3 py-2.5 hover:border-foreground/20"
                >
                  <span className="w-10 font-mono text-xs text-muted-foreground">{dayOffset(eventDay, item.planned_for)}</span>
                  <span className="min-w-0 flex-1 text-sm font-medium">{item.title}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs", status.className)}>
                    {status.symbol} {status.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : null}

      {hasSuggestions ? (
        <ChainReview projectId={projectId} campaign={campaign} eventDay={eventDay} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={accepted.length ? "outline" : "default"}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(undefined);
                const r = await planChain(projectId, campaign.id);
                if (r.error) setError(r.error);
              })
            }
          >
            {pending ? "Planning the chain…" : accepted.length ? "Propose the chain again" : "Plan the chain with AI"}
          </Button>
          {pending ? <span className="text-sm text-muted-foreground">Announce, reminders, the day, recap…</span> : null}
        </div>
      )}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </article>
  );
}

function NewCampaignForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(createCampaign.bind(null, projectId), {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <h2 className="font-heading text-base font-semibold">New event or launch</h2>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-name">Name</Label>
        <Input id="c-name" name="name" placeholder="e.g. January meetup: AI agents" maxLength={120} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-type">Type</Label>
          <SelectField id="c-type" name="type" defaultValue="event" options={[{ value: "event", label: "Event" }, { value: "launch", label: "Launch" }, { value: "other", label: "Other" }]} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-time">Time</Label>
          <SelectField id="c-time" name="time" defaultValue="" placeholder="Any time" options={[{ value: "", label: "Any time" }, ...Array.from({ length: 32 }, (_, i) => { const h = String(Math.floor(i / 2) + 7).padStart(2, "0"); const t = `${h}:${i % 2 ? "30" : "00"}`; return { value: t, label: t }; })]} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-date">Date</Label>
        <DatePicker id="c-date" name="date" required clearable={false} className="w-full" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="c-details">Details</Label>
        <Textarea id="c-details" name="details" rows={3} placeholder="Place, speakers, topic, how to register. Only what's confirmed." />
      </div>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add campaign"}
      </Button>
    </form>
  );
}

export function CampaignsView({ projectId, campaigns }: { projectId: string; campaigns: CampaignWithItems[] }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-4">
        {campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
            <h2 className="font-heading text-lg font-semibold">No campaigns yet</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Add a meetup, workshop or launch. Postbrain plans the chain around it: announce, reminders, the day, recap.
            </p>
          </div>
        ) : (
          campaigns.map((c) => <CampaignCard key={c.id} projectId={projectId} campaign={c} />)
        )}
      </div>
      <NewCampaignForm projectId={projectId} />
    </div>
  );
}
