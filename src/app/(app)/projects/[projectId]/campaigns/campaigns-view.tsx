"use client";

import { MoreHorizontalIcon, PlusIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useActionState, useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker, formatDay } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { PageHeader } from "@/components/app/page-header";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_STYLES } from "@/lib/constants";
import type { T } from "@/lib/i18n/translate";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { Field, FormError, FormSheet, SheetActions, SheetBody } from "../_setup/form-sheet";
import {
  acceptChain,
  createCampaign,
  deleteCampaign,
  discardChain,
  moveProposal,
  planChain,
  restoreCampaign,
  type CreateCampaignState,
} from "./actions";
import { CAMPAIGN_PRESETS, CAMPAIGN_TYPES, MAX_OFFSET, MIN_OFFSET, TIME_SLOTS, addDays, dayOffset, offsetLabel } from "./campaign-options";
import { brandToday } from "@/lib/dates";

type Tables = Database["public"]["Tables"];
type CampaignType = Database["public"]["Enums"]["campaign_type"];
type Item = Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "angle" | "planned_for" | "status" | "is_suggestion">;
export type CampaignWithItems = Pick<Tables["campaigns"]["Row"], "id" | "name" | "type" | "starts_at" | "details" | "status"> & { items: Item[] };
type Preset = { name: string; type: CampaignType };

// Past = before today, or marked done/cancelled.
function isUpcoming(c: CampaignWithItems, today: string) {
  return c.status === "planned" && c.starts_at.slice(0, 10) >= today;
}

const CAMPAIGN_STATUS_LABELS: Record<CampaignWithItems["status"], string> = { planned: "Planned", done: "Done", cancelled: "Cancelled" };

function countdown(today: string, eventDay: string, t: T) {
  const d = dayOffset(today, eventDay);
  if (d === 0) return t("Today");
  if (d === 1) return t("Tomorrow");
  if (d > 1) return t("in {count} days", { count: d });
  if (d === -1) return t("Yesterday");
  return t("{count} days ago", { count: -d });
}

/** The page title, here so it can follow the UI language (the page shell around it is static). */
export function CampaignsHeader() {
  const t = useT();
  return <PageHeader title={t("Campaigns")} description={t("Got an event or launch coming? Postbrain plans the posts before, on and after the day.")} />;
}

function OffsetChip({ offset }: { offset: number | null }) {
  return (
    <span className={cn("w-11 shrink-0 font-mono text-xs", offset === 0 ? "font-semibold text-brand-ink" : "text-muted-foreground")}>
      {offset === null ? "—" : offsetLabel(offset)}
    </span>
  );
}

function ProposalRow({
  projectId,
  campaignId,
  eventDay,
  item,
  selected,
  onToggle,
}: {
  projectId: string;
  campaignId: string;
  eventDay: string;
  item: Item;
  selected: boolean;
  onToggle: () => void;
}) {
  const [offset, setOffset] = useOptimistic(item.planned_for ? dayOffset(eventDay, item.planned_for) : 0);
  const [, startTransition] = useTransition();
  const t = useT();
  // Only days from today on (the server refuses past days too); keep the current day listed so the field shows it.
  const today = brandToday();
  const options = Array.from({ length: MAX_OFFSET - MIN_OFFSET + 1 }, (_, i) => MIN_OFFSET + i)
    .filter((o) => o === offset || addDays(eventDay, o) >= today)
    .map((o) => ({ value: String(o), label: `${offsetLabel(o)} · ${formatDay(addDays(eventDay, o))}` }));
  return (
    <li className="flex items-start gap-3 p-3">
      <Checkbox checked={selected} onCheckedChange={onToggle} className="mt-2" aria-label={t("Include {title}", { title: item.title })} />
      <SelectField
        aria-label={t("Day for {title}", { title: item.title })}
        value={String(offset)}
        onValueChange={(v) =>
          startTransition(async () => {
            const next = Number(v);
            setOffset(next);
            const r = await moveProposal(projectId, campaignId, item.id, next);
            if (r.error) toast.error(r.error);
          })
        }
        options={options}
        className="h-8 w-40 shrink-0 font-mono text-xs data-[size=default]:h-8"
      />
      <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 pt-1 text-left">
        <span className="text-sm font-semibold">{item.title}</span>
        {item.angle || item.raw_input ? <span className="text-xs text-muted-foreground">{item.angle || item.raw_input}</span> : null}
      </button>
    </li>
  );
}

function ChainReview({ projectId, campaign, eventDay }: { projectId: string; campaign: CampaignWithItems; eventDay: string }) {
  const suggestions = campaign.items.filter((i) => i.is_suggestion);
  const [unselected, setUnselected] = useState<Set<string>>(() => new Set());
  const [pending, startTransition] = useTransition();
  const t = useT();
  const selected = suggestions.filter((s) => !unselected.has(s.id)).map((s) => s.id);
  const toggle = (id: string) =>
    setUnselected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-3 rounded-xl border-[1.5px] border-dashed border-brand/40 bg-brand-soft/30 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <AiMark className="size-6" />
        <b>{t("{count} proposed", { count: suggestions.length })}</b>
        <span className="text-xs text-muted-foreground">{t("Change a day before adding it.")}</span>
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await discardChain(projectId, campaign.id);
                if (r.error) toast.error(r.error);
              })
            }
          >
            {t("Discard")}
          </Button>
          <Button
            size="sm"
            disabled={pending || selected.length === 0}
            onClick={() =>
              startTransition(async () => {
                const r = await acceptChain(projectId, campaign.id, selected);
                if (r.error) toast.error(r.error);
                else toast.success(t(selected.length === 1 ? "Added {count} post to the plan" : "Added {count} posts to the plan", { count: selected.length }));
              })
            }
          >
            {pending ? t("Saving…") : t("Add {count} to plan", { count: selected.length })}
          </Button>
        </div>
      </div>
      <ul className="flex flex-col divide-y rounded-lg border bg-card">
        {suggestions.map((s) => (
          <ProposalRow
            key={s.id}
            projectId={projectId}
            campaignId={campaign.id}
            eventDay={eventDay}
            item={s}
            selected={!unselected.has(s.id)}
            onToggle={() => toggle(s.id)}
          />
        ))}
      </ul>
    </div>
  );
}

function PlanningSkeleton() {
  const t = useT();
  return (
    <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-dashed border-brand/30 p-3" aria-live="polite">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <AiMark className="size-6" /> {t("Planning the chain: announce, reminders, the day, recap…")}
      </p>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-12 rounded-lg" />
      ))}
    </div>
  );
}

function CampaignCard({
  projectId,
  campaign,
  today,
  planning,
  onPlan,
}: {
  projectId: string;
  campaign: CampaignWithItems;
  today: string;
  planning: boolean;
  onPlan: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const t = useT();
  const eventDay = campaign.starts_at.slice(0, 10);
  const time = campaign.starts_at.slice(11, 16);
  const accepted = campaign.items.filter((i) => !i.is_suggestion);
  const hasSuggestions = campaign.items.some((i) => i.is_suggestion);
  const ready = accepted.filter((i) => ["approved", "scheduled", "published"].includes(i.status)).length;
  const when = countdown(today, eventDay, t);
  const isToday = dayOffset(today, eventDay) === 0;

  const remove = () =>
    startTransition(async () => {
      const r = await deleteCampaign(projectId, campaign.id);
      if (r.error || !r.snapshot) {
        toast.error(r.error ?? t("Couldn't delete the campaign."));
        return;
      }
      const snapshot = r.snapshot;
      toast(t("Deleted {name}", { name: campaign.name }), {
        description: snapshot.itemIds.length ? t("Its {count} posts stay in your plan.", { count: snapshot.itemIds.length }) : undefined,
        duration: 8000,
        action: {
          label: t("Undo"),
          onClick: async () => {
            const res = await restoreCampaign(projectId, snapshot);
            if (res.error) toast.error(res.error);
            else toast.success(t("{name} is back", { name: campaign.name }));
          },
        },
      });
    });

  return (
    <article className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5", pending && "opacity-60")}>
      <header className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-foreground text-white">
          <span className="text-[10px] uppercase">{new Date(campaign.starts_at).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</span>
          <span className="font-heading text-lg leading-none font-semibold">{Number(eventDay.slice(8))}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">{t(CAMPAIGN_TYPES[campaign.type].label)}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", isToday ? "bg-brand text-white" : "bg-muted text-muted-foreground")}>{when}</span>
            {campaign.status !== "planned" ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t(CAMPAIGN_STATUS_LABELS[campaign.status])}</span> : null}
            <span className="text-xs text-muted-foreground">
              {formatDay(eventDay)}
              {time !== "00:00" ? ` · ${time}` : ""}
            </span>
          </div>
          <h3 className="mt-1 font-heading text-lg font-semibold">{campaign.name}</h3>
          {campaign.details ? <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{campaign.details}</p> : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={t("More for {name}", { name: campaign.name })} />}>
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem variant="destructive" onClick={remove}>
              {t("Delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {accepted.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t("Chain · {ready}/{total} ready", { ready, total: accepted.length })}
          </p>
          <ol className="flex flex-col gap-1.5">
            {accepted.map((item) => {
              const status = STATUS_STYLES[item.status];
              return (
                <li key={item.id}>
                  <Link
                    href={`/projects/${projectId}/items/${item.id}`}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-background px-3 py-2.5 hover:border-foreground/20"
                  >
                    <OffsetChip offset={item.planned_for ? dayOffset(eventDay, item.planned_for) : null} />
                    <span className="min-w-0 flex-1 text-sm font-medium">{item.title}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs", status.className)}>
                      {status.symbol} {t(status.label)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {planning ? (
        <PlanningSkeleton />
      ) : hasSuggestions ? (
        <ChainReview key={campaign.items.filter((i) => i.is_suggestion).map((i) => i.id).join()} projectId={projectId} campaign={campaign} eventDay={eventDay} />
      ) : (
        <div>
          <Button variant={accepted.length ? "outline" : "default"} onClick={onPlan}>
            <SparklesIcon className={accepted.length ? "text-brand" : undefined} />
            {accepted.length ? t("Fill gaps") : t("Plan the chain")}
          </Button>
        </div>
      )}
    </article>
  );
}

function CampaignForm({ projectId, preset, onCreated, onCancel }: { projectId: string; preset?: Preset; onCreated: (id: string, plan: boolean) => void; onCancel: () => void }) {
  const [state, formAction, pending] = useActionState<CreateCampaignState, FormData>(createCampaign.bind(null, projectId), {});
  const [type, setType] = useState<CampaignType>(preset?.type ?? "event");
  const t = useT();
  useEffect(() => {
    if (state.ok && state.id) onCreated(state.id, Boolean(state.plan));
  }, [state, onCreated]);

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field label={t("Name")} htmlFor="c-name">
          <Input id="c-name" name="name" defaultValue={preset?.name ? t(preset.name) : undefined} placeholder={t("e.g. January meetup: AI agents")} maxLength={120} required autoFocus />
        </Field>
        <Field label={t("Type")} hint={t(CAMPAIGN_TYPES[type].hint)}>
          <input type="hidden" name="type" value={type} />
          <ToggleGroup
            variant="outline"
            value={[type]}
            onValueChange={(v) => {
              if (v[0]) setType(v[0] as CampaignType);
            }}
            aria-label={t("Type")}
          >
            {(Object.keys(CAMPAIGN_TYPES) as CampaignType[]).map((key) => (
              <ToggleGroupItem key={key} value={key} className="px-4">
                {t(CAMPAIGN_TYPES[key].label)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <Field label={t("Date")} htmlFor="c-date">
            <DatePicker id="c-date" name="date" required clearable={false} className="w-full" />
          </Field>
          <Field label={t("Time")} htmlFor="c-time">
            <SelectField
              id="c-time"
              name="time"
              defaultValue=""
              placeholder={t("No set time")}
              options={[{ value: "", label: t("No set time") }, ...TIME_SLOTS.map((slot) => ({ value: slot, label: slot }))]}
            />
          </Field>
        </div>
        <Field label={t("Details")} htmlFor="c-details" hint={t("The AI uses only what you write here, so it won't invent speakers or prices.")}>
          <Textarea id="c-details" name="details" rows={4} maxLength={4000} placeholder={t("Place, speakers, topic, how to register. Only what's confirmed.")} />
        </Field>
        <FormError message={state.error} />
      </SheetBody>
      <SheetActions>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("Cancel")}
        </Button>
        <Button type="submit" name="intent" value="create" variant="outline" disabled={pending}>
          {t("Create only")}
        </Button>
        <Button type="submit" name="intent" value="plan" disabled={pending}>
          <SparklesIcon /> {pending ? t("Creating…") : t("Create and plan the chain")}
        </Button>
      </SheetActions>
    </form>
  );
}

export function CampaignsView({ projectId, campaigns, today }: { projectId: string; campaigns: CampaignWithItems[]; today: string }) {
  const [sheet, setSheet] = useState<{ open: boolean; preset?: Preset }>({ open: false });
  const [planning, setPlanning] = useState<Set<string>>(() => new Set());
  const upcoming = campaigns.filter((c) => isUpcoming(c, today)).length;
  const t = useT();

  const plan = useCallback(
    async (id: string) => {
      setPlanning((s) => new Set(s).add(id));
      try {
        const r = await planChain(projectId, id);
        if (r.error) toast.error(r.error);
        else if (r.count === 0) toast(t("The chain already covers every moment"), { description: t("Nothing new to propose.") });
      } finally {
        setPlanning((s) => {
          const next = new Set(s);
          next.delete(id);
          return next;
        });
      }
    },
    [projectId, t],
  );

  const onCreated = useCallback(
    (id: string, withPlan: boolean) => {
      setSheet({ open: false });
      toast.success(withPlan ? t("Campaign created. Planning the chain…") : t("Campaign created"));
      if (withPlan) void plan(id);
    },
    [plan, t],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="rounded-full border bg-card px-3 py-1.5 text-sm">
          <b>{t(campaigns.length === 1 ? "{count} campaign" : "{count} campaigns", { count: campaigns.length })}</b>
          <span className="text-muted-foreground"> · {t("{count} upcoming", { count: upcoming })}</span>
        </p>
        <Button className="ml-auto" onClick={() => setSheet({ open: true })}>
          <PlusIcon /> {t("New campaign")}
        </Button>
      </div>

      {campaigns.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
          <h2 className="font-heading text-lg font-semibold">{t("Got an event coming?")}</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("Add a meetup, workshop or launch. Postbrain plans the chain around it: announce, reminders, the day, recap.")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {CAMPAIGN_PRESETS.map((p) => (
              <Button key={p.label} variant="outline" onClick={() => setSheet({ open: true, preset: { name: p.name, type: p.type } })}>
                {t(p.label)}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {[
            { title: t("Upcoming"), list: campaigns.filter((c) => isUpcoming(c, today)) },
            { title: t("Past"), list: campaigns.filter((c) => !isUpcoming(c, today)).reverse() },
          ].map(({ title, list }) =>
            list.length > 0 ? (
              <section key={title} className="flex flex-col gap-3" aria-label={title}>
                <h2 className="text-sm font-semibold text-muted-foreground">{title}</h2>
                {list.map((c) => (
                  <CampaignCard key={c.id} projectId={projectId} campaign={c} today={today} planning={planning.has(c.id)} onPlan={() => void plan(c.id)} />
                ))}
              </section>
            ) : null,
          )}
        </>
      )}

      <FormSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        title={t("New event or launch")}
        description={t("Postbrain plans the posts around its date.")}
      >
        {sheet.open ? (
          <CampaignForm projectId={projectId} preset={sheet.preset} onCreated={onCreated} onCancel={() => setSheet({ open: false })} />
        ) : null}
      </FormSheet>
    </div>
  );
}
