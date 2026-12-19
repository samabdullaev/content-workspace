"use client";

import { MoreHorizontalIcon, PencilIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { useActionState, useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup } from "@/components/ui/radio-group";
import { Radio } from "@base-ui/react/radio";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useT } from "@/components/i18n/i18n-provider";
import { FORMAT_LABELS, GOAL_LABELS, PLATFORMS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import type { T } from "@/lib/i18n/translate";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { Field, FormError, FormSheet, SheetActions, SheetBody } from "../_setup/form-sheet";
import { Stepper } from "../_setup/stepper";
import {
  acceptAllSuggestions,
  acceptSuggestion,
  createRubric,
  deleteRubric,
  duplicateRubric,
  fillRubric,
  restoreRubric,
  setRubricActive,
  suggestRubrics,
  updateRubric,
  type ActionState,
  type RubricSuggestion,
} from "./actions";
import { GOAL_HINTS, PER_MONTH_PRESETS } from "./rubric-options";

type Tables = Database["public"]["Tables"];
type Rubric = Pick<
  Tables["rubrics"]["Row"],
  "id" | "name" | "goal" | "format" | "per_month" | "description" | "channel_id" | "color" | "active"
>;
type Channel = Pick<Tables["channels"]["Row"], "id" | "name" | "platform">;
export type RubricHealth = { planned: number; published: number };

type SheetState = { mode: "closed" } | { mode: "new" } | { mode: "edit"; rubric: Rubric };

function channelLabel(channels: Channel[], channelId: string | null, t: T) {
  const channel = channels.find((c) => c.id === channelId);
  return channel ? `${PLATFORMS[channel.platform].label} · ${channel.name}` : t("Any channel");
}

function Meta({ rubric, channels }: { rubric: Pick<Rubric, "goal" | "format" | "channel_id">; channels: Channel[] }) {
  const t = useT();
  const rows = [
    [t("Goal"), t(GOAL_LABELS[rubric.goal])],
    [t("Format"), t(FORMAT_LABELS[rubric.format])],
    [t("Channel"), channelLabel(channels, rubric.channel_id, t)],
  ];
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="truncate font-medium" title={value}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Description({ text }: { text: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const long = text.length > 110;
  return (
    <div className="text-sm leading-relaxed">
      <p className={cn(!open && "line-clamp-2")}>{text}</p>
      {long ? (
        <button type="button" className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => setOpen((v) => !v)}>
          {open ? t("less") : t("more")}
        </button>
      ) : null}
    </div>
  );
}

// "3 of 4 this month": filled dot = published, outline = planned, hatched = still unplanned.
function Health({
  projectId,
  rubric,
  health,
  pastMidMonth,
}: {
  projectId: string;
  rubric: Rubric;
  health: RubricHealth;
  pastMidMonth: boolean;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const gap = Math.max(0, rubric.per_month - health.planned);
  const behind = gap > 0 && pastMidMonth && rubric.active;
  const shown = Math.min(Math.max(rubric.per_month, health.planned), 16);
  const dots = Array.from({ length: shown }, (_, i) =>
    i < health.published ? "published" : i < health.planned ? "planned" : "unplanned",
  );
  if (rubric.per_month === 0) return <p className="text-xs text-muted-foreground">{t("No posts per month set.")}</p>;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-2.5 py-2", behind ? "bg-brand-soft/60" : "bg-panel")}>
      <span className={cn("text-xs font-medium", behind && "text-brand-ink")}>
        {t("{planned} of {total} this month", { planned: health.planned, total: rubric.per_month })}
      </span>
      <span className="flex flex-wrap gap-1" aria-hidden="true">
        {dots.map((kind, i) => (
          <span
            key={i}
            className={cn(
              "size-2 rounded-full",
              kind === "published" && "bg-foreground",
              kind === "planned" && "border-[1.5px] border-foreground",
              kind === "unplanned" && "border border-dashed border-muted-foreground/70 bg-[repeating-linear-gradient(45deg,transparent_0_2px,var(--muted-foreground)_2px_3px)] opacity-60",
            )}
          />
        ))}
      </span>
      {gap > 0 ? (
        <Button
          size="xs"
          variant="outline"
          className={cn("ml-auto", behind && "border-brand/40 text-brand-ink")}
          disabled={pending}
          title={t(gap === 1 ? "Create {count} idea for {name} in the rest of this month" : "Create {count} ideas for {name} in the rest of this month", { count: gap, name: rubric.name })}
          onClick={() =>
            startTransition(async () => {
              const r = await fillRubric(projectId, rubric.id);
              if (r.error) toast.error(r.error);
              else if (r.count) toast.success(t(r.count === 1 ? "Added {count} idea to the plan" : "Added {count} ideas to the plan", { count: r.count }), { description: rubric.name });
            })
          }
        >
          <PlusIcon /> {pending ? t("Filling…") : t("Fill {count}", { count: gap })}
        </Button>
      ) : (
        <span className="ml-auto text-xs text-muted-foreground">{t("On track")}</span>
      )}
    </div>
  );
}

function RubricCard({
  projectId,
  rubric,
  channels,
  health,
  pastMidMonth,
  onEdit,
}: {
  projectId: string;
  rubric: Rubric;
  channels: Channel[];
  health: RubricHealth;
  pastMidMonth: boolean;
  onEdit: () => void;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useOptimistic(rubric.active);
  const style = RUBRIC_COLOR_STYLES[rubric.color];

  const remove = () =>
    startTransition(async () => {
      const r = await deleteRubric(projectId, rubric.id);
      if (r.error || !r.snapshot) {
        toast.error(r.error ?? t("Couldn't delete the pillar."));
        return;
      }
      const snapshot = r.snapshot;
      toast(t("Deleted {name}", { name: rubric.name }), {
        description: snapshot.itemIds.length
          ? t(snapshot.itemIds.length === 1 ? "{count} post is kept without a pillar." : "{count} posts are kept without a pillar.", { count: snapshot.itemIds.length })
          : undefined,
        duration: 8000,
        action: {
          label: t("Undo"),
          onClick: async () => {
            const res = await restoreRubric(projectId, snapshot);
            if (res.error) toast.error(res.error);
            else toast.success(t("{name} is back", { name: rubric.name }));
          },
        },
      });
    });

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-foreground/20",
        pending && "opacity-60",
      )}
    >
      <div className="h-1.5" style={{ background: style.swatch }} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.className)}>{rubric.name}</span>
          {!active ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t("Paused")}</span> : null}
          <span className="ml-auto font-mono text-xs text-muted-foreground">{t("{count}/mo", { count: rubric.per_month })}</span>
        </div>
        {rubric.description ? <Description text={rubric.description} /> : null}
        <Meta rubric={rubric} channels={channels} />
        <div className="mt-auto">
          <Health projectId={projectId} rubric={{ ...rubric, active }} health={health} pastMidMonth={pastMidMonth} />
        </div>
      </div>
      <footer className="flex items-center gap-1 border-t px-3 py-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <Switch
            checked={active}
            aria-label={t("{name} active", { name: rubric.name })}
            onCheckedChange={(next) =>
              startTransition(async () => {
                setActive(next);
                const r = await setRubricActive(projectId, rubric.id, next);
                if (r.error) toast.error(r.error);
                else
                  toast(next ? t("{name} is active", { name: rubric.name }) : t("{name} is paused", { name: rubric.name }), {
                    description: next ? undefined : t("The month plan skips it until you turn it back on."),
                  });
              })
            }
          />
          {t("Active")}
        </label>
        <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={onEdit}>
          <PencilIcon /> {t("Edit")}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={t("More for {name}", { name: rubric.name })} />}>
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem
              onClick={() =>
                startTransition(async () => {
                  const r = await duplicateRubric(projectId, rubric.id);
                  if (r.error) toast.error(r.error);
                })
              }
            >
              {t("Duplicate")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={remove}>
              {t("Delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </footer>
    </article>
  );
}

function ColourPicker({ defaultValue }: { defaultValue: Rubric["color"] }) {
  const t = useT();
  return (
    <RadioGroup name="color" defaultValue={defaultValue} aria-label={t("Colour")} className="flex flex-wrap gap-2">
      {Object.entries(RUBRIC_COLOR_STYLES).map(([value, style]) => (
        <Radio.Root
          key={value}
          value={value}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-full border bg-card py-1 pr-2.5 pl-1 text-xs outline-none hover:border-foreground/25",
            "focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-foreground data-checked:ring-1 data-checked:ring-foreground",
          )}
        >
          <span className="size-5 rounded-full border" style={{ background: style.swatch }} aria-hidden="true" />
          {t(style.label)}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

function RubricForm({
  projectId,
  channels,
  rubric,
  onDone,
}: {
  projectId: string;
  channels: Channel[];
  rubric?: Rubric;
  onDone: () => void;
}) {
  const t = useT();
  const action = rubric ? updateRubric.bind(null, projectId, rubric.id) : createRubric.bind(null, projectId);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  const [perMonth, setPerMonth] = useState(rubric?.per_month ?? 4);
  useEffect(() => {
    if (state.ok) {
      toast.success(rubric ? t("Pillar saved") : t("Pillar added"));
      onDone();
    }
  }, [state, rubric, onDone, t]);

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field label={t("Name")} htmlFor="r-name">
          <Input id="r-name" name="name" defaultValue={rubric?.name} placeholder={t("e.g. Meetup recap")} maxLength={80} required autoFocus />
        </Field>
        <Field label={t("Goal")} htmlFor="r-goal">
          <SelectField
            id="r-goal"
            name="goal"
            defaultValue={rubric?.goal ?? "trust"}
            options={Object.entries(GOAL_LABELS).map(([value, label]) => ({ value, label: t(label), description: t(GOAL_HINTS[value as Rubric["goal"]]) }))}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Format")} htmlFor="r-format">
            <SelectField
              id="r-format"
              name="format"
              defaultValue={rubric?.format ?? "post"}
              options={Object.entries(FORMAT_LABELS).map(([value, label]) => ({ value, label: t(label) }))}
            />
          </Field>
          <Field label={t("Channel")} htmlFor="r-channel">
            <SelectField
              id="r-channel"
              name="channel_id"
              defaultValue={rubric?.channel_id ?? ""}
              placeholder={t("Any channel")}
              options={[
                { value: "", label: t("Any channel") },
                ...channels.map((c) => ({ value: c.id, label: c.name, description: PLATFORMS[c.platform].label })),
              ]}
            />
          </Field>
        </div>
        <Field label={t("Posts per month")} htmlFor="r-per">
          <div className="flex flex-wrap items-center gap-3">
            <Stepper id="r-per" name="per_month" label={t("Posts per month")} value={perMonth} onChange={setPerMonth} min={0} max={60} />
            <ToggleGroup
              variant="outline"
              size="sm"
              value={PER_MONTH_PRESETS.includes(perMonth as (typeof PER_MONTH_PRESETS)[number]) ? [String(perMonth)] : []}
              onValueChange={(v) => {
                if (v[0]) setPerMonth(Number(v[0]));
              }}
              aria-label={t("Presets")}
            >
              {PER_MONTH_PRESETS.map((n) => (
                <ToggleGroupItem key={n} value={String(n)} className="font-mono">
                  {n}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </Field>
        <Field label={t("What goes in it")} htmlFor="r-desc">
          <Textarea id="r-desc" name="description" defaultValue={rubric?.description ?? ""} rows={3} maxLength={1000} placeholder={t("What a post in this series contains.")} />
        </Field>
        <Field label={t("Colour")}>
          <ColourPicker defaultValue={rubric?.color ?? "butter"} />
        </Field>
        <FormError message={state.error ? t(state.error) : undefined} />
      </SheetBody>
      <SheetActions>
        <Button type="button" variant="outline" onClick={onDone}>
          {t("Cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("Saving…") : rubric ? t("Save changes") : t("Add pillar")}
        </Button>
      </SheetActions>
    </form>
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
  const t = useT();
  const [pending, startTransition] = useTransition();
  const style = RUBRIC_COLOR_STYLES[suggestion.color];
  return (
    <div className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-dashed border-brand/40 bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.className)}>{suggestion.name}</span>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{t("{count}/mo", { count: suggestion.per_month })}</span>
      </div>
      {suggestion.why ? <p className="text-xs font-medium text-brand-ink">{suggestion.why}</p> : null}
      <p className="text-sm leading-relaxed">{suggestion.description}</p>
      <p className="text-xs text-muted-foreground">{t("e.g. “{example}”", { example: suggestion.example })}</p>
      <Meta rubric={suggestion} channels={channels} />
      <div className="mt-auto flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await acceptSuggestion(projectId, suggestion);
              if (result.error) toast.error(result.error);
              else {
                toast.success(t("Added {name}", { name: suggestion.name }));
                onDone();
              }
            })
          }
        >
          {pending ? t("Adding…") : t("Add")}
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={onDone} aria-label={t("Skip {name}", { name: suggestion.name })}>
          {t("Skip")}
        </Button>
      </div>
    </div>
  );
}

function SuggestionTray({
  projectId,
  suggestions,
  channels,
  onRemove,
  onClear,
  marketBriefDate,
}: {
  projectId: string;
  suggestions: RubricSuggestion[];
  channels: Channel[];
  marketBriefDate: string | null;
  onRemove: (s: RubricSuggestion) => void;
  onClear: () => void;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-brand-soft/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <AiMark className="size-6" />
        <h2 className="text-sm font-semibold">
          {t("Postbrain suggests {count} pillars", { count: suggestions.length })}
          {marketBriefDate ? (
            <span className="font-normal text-muted-foreground"> · {t("using your market brief from {date}", { date: marketBriefDate })}</span>
          ) : null}
        </h2>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={onClear} disabled={pending}>
            {t("Dismiss all")}
          </Button>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await acceptAllSuggestions(projectId, suggestions);
                if (r.error) toast.error(r.error);
                else {
                  toast.success(t("Added {count} pillars", { count: suggestions.length }));
                  onClear();
                }
              })
            }
          >
            {pending ? t("Adding…") : t("Add all")}
          </Button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((s, i) => (
          <SuggestionCard key={`${s.name}-${i}`} projectId={projectId} suggestion={s} channels={channels} onDone={() => onRemove(s)} />
        ))}
      </div>
    </section>
  );
}

export function RubricsView({
  projectId,
  rubrics,
  channels,
  health,
  monthLabel,
  pastMidMonth,
  marketBriefDate,
}: {
  projectId: string;
  rubrics: Rubric[];
  channels: Channel[];
  health: Record<string, RubricHealth>;
  monthLabel: string;
  pastMidMonth: boolean;
  /** Date of the latest market brief (suggestions read it through the brand context), or null. */
  marketBriefDate: string | null;
}) {
  const t = useT();
  const [suggestions, setSuggestions] = useState<RubricSuggestion[]>([]);
  const [error, setError] = useState<{ message: string; needsBrain?: boolean }>();
  const [thinking, startThinking] = useTransition();
  const [sheet, setSheet] = useState<SheetState>({ mode: "closed" });
  const active = rubrics.filter((r) => r.active);
  const perMonth = active.reduce((sum, r) => sum + r.per_month, 0);
  const planned = active.reduce((sum, r) => sum + (health[r.id]?.planned ?? 0), 0);

  const suggest = () =>
    startThinking(async () => {
      setError(undefined);
      const result = await suggestRubrics(projectId);
      if (result.error) setError({ message: result.error, needsBrain: result.needsBrain });
      else setSuggestions(result.suggestions ?? []);
    });

  // Key: N = new rubric (ignored while typing or with a sheet open).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || sheet.mode !== "closed") return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable], [role=dialog], [role=menu]")) return;
      if (e.key === "n") {
        e.preventDefault();
        setSheet({ mode: "new" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet.mode]);

  const close = useCallback(() => setSheet({ mode: "closed" }), []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="rounded-full border bg-card px-3 py-1.5 text-sm">
          <b>{t("{count} rubrics", { count: rubrics.length })}</b>
          <span className="text-muted-foreground">
            {" "}
            · {t("{count} posts/month", { count: perMonth })} · {t("{count} planned in {month}", { count: planned, month: monthLabel })}
          </span>
        </p>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={suggest} disabled={thinking} aria-label={t("Suggest pillars")}>
            <SparklesIcon className="text-brand" />
            <span className="max-sm:sr-only">{thinking ? t("Thinking…") : t("Suggest")}</span>
          </Button>
          <Button onClick={() => setSheet({ mode: "new" })} aria-label={t("New pillar")}>
            <PlusIcon />
            <span className="max-sm:sr-only">{t("New pillar")}</span>
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error.message}
          {error.needsBrain ? (
            <a href={`/projects/${projectId}/brain`} className="font-medium underline underline-offset-2">
              {t("Open Brand brain")}
            </a>
          ) : (
            <button type="button" className="cursor-pointer font-medium underline underline-offset-2" onClick={suggest}>
              {t("Retry")}
            </button>
          )}
        </div>
      ) : null}

      {thinking ? (
        <section className="flex flex-col gap-3 rounded-2xl bg-brand-soft/40 p-4" aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <AiMark className="size-6" />{" "}
            {marketBriefDate ? t("Reading the brand brain and market brief · checking your pillars…") : t("Reading the brand brain · checking your pillars…")}
          </p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-2xl border-[1.5px] border-dashed border-brand/30 bg-card" />
            ))}
          </div>
        </section>
      ) : suggestions.length > 0 ? (
        <SuggestionTray
          projectId={projectId}
          suggestions={suggestions}
          channels={channels}
          onRemove={(s) => setSuggestions((list) => list.filter((x) => x !== s))}
          onClear={() => setSuggestions([])}
          marketBriefDate={marketBriefDate}
        />
      ) : null}

      {rubrics.length === 0 && suggestions.length === 0 && !thinking ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
          <h2 className="font-heading text-lg font-semibold">{t("Pillars are the topics your month is built from")}</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("A weekly recap, a Friday tool tip, a monthly member spotlight. Let Postbrain suggest a set, or add your own.")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={suggest}>
              <SparklesIcon /> {t("Suggest pillars")}
            </Button>
            <Button variant="outline" onClick={() => setSheet({ mode: "new" })}>
              {t("Add my own")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rubrics.map((r) => (
            <RubricCard
              key={r.id}
              projectId={projectId}
              rubric={r}
              channels={channels}
              health={health[r.id] ?? { planned: 0, published: 0 }}
              pastMidMonth={pastMidMonth}
              onEdit={() => setSheet({ mode: "edit", rubric: r })}
            />
          ))}
        </div>
      )}

      <FormSheet
        open={sheet.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={sheet.mode === "edit" ? t("Edit {name}", { name: sheet.rubric.name }) : t("New pillar")}
        description={t("A recurring series: one goal, one format, a set number of posts a month.")}
      >
        {sheet.mode !== "closed" ? (
          <RubricForm
            key={sheet.mode === "edit" ? sheet.rubric.id : "new"}
            projectId={projectId}
            channels={channels}
            rubric={sheet.mode === "edit" ? sheet.rubric : undefined}
            onDone={close}
          />
        ) : null}
      </FormSheet>
    </div>
  );
}
