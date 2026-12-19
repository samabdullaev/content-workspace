"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { AutopilotSummary } from "@/lib/autopilot/types";
import { useT } from "@/components/i18n/i18n-provider";
import { runAutopilotNow, updateAutopilot } from "./autopilot-actions";

// Settings → Autopilot: on/off, weekly budget, what it does, the last run, Run now.

export type AutopilotSettingsData = {
  enabled: boolean;
  weeklyBudget: number;
  /** Days between runs on the owner's plan; null = not in the plan (Free). */
  everyDays: number | null;
  lastRunAt: string | null;
  lastRunLabel: string | null;
  nextRunLabel: string | null;
  running: boolean;
  onboarded: boolean;
  summary: AutopilotSummary | null;
};

const STEPS = [
  "Logs views and reactions of your published Telegram posts (public channels, approximate).",
  "Refreshes your market research every 7 days and scans this week's news, events, holidays and niche trends.",
  "Keeps the next 14 days planned from your pillars and posting times, as ideas you accept or skip.",
  "Drafts posts due in the next 7 days, so you only pick one, tweak it and approve.",
  "Once 3 or more posts have new results, reviews what worked and proposes rules for the brand brain.",
  "Sends one Telegram message a week when posts are ready for your OK. It never publishes anything.",
];

const BUDGETS = [
  { value: "6", label: "Light: 6 AI calls a week", description: "Fewer drafts ahead" },
  { value: "12", label: "Standard: 12 a week", description: "Plans and drafts the week" },
  { value: "20", label: "Busy: 20 a week", description: "More drafts ahead" },
];

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="grid gap-1 px-5 py-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6">
      <p className="text-sm font-medium">{t(label)}</p>
      <div className="min-w-0 text-sm">{children}</div>
    </div>
  );
}

function SummaryFacts({ s }: { s: AutopilotSummary }) {
  const t = useT();
  const facts = [
    ["Results logged", s.results_logged],
    ["Ideas planned", s.ideas_planned],
    ["Posts drafted", s.drafts_written],
    ["Rules proposed", s.rules_proposed],
    ["Opportunities found", s.opportunities],
    ["Ready for you", s.ready_for_you],
  ] as const;
  return (
    <div className="flex flex-col gap-2">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
        {facts.map(([label, n]) => (
          <div key={label} className="flex items-baseline justify-between gap-2">
            <dt className="text-muted-foreground">{t(label)}</dt>
            <dd className="font-medium tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
      {s.top_opportunity ? (
        <p className="text-muted-foreground">
          {t("Top opportunity:")} <span className="text-foreground">{s.top_opportunity.title}</span>
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {s.research_refreshed ? `${t("Market research refreshed.")} ` : ""}
        {t(
          s.actions_used === 1
            ? "{count} AI call from this week's budget. Credits are charged once per run, not per call."
            : "{count} AI calls from this week's budget. Credits are charged once per run, not per call.",
          { count: s.actions_used },
        )}
        {s.complete ? "" : ` ${t("Part of the run continues within the hour.")}`}
      </p>
      {s.notes.length > 0 ? (
        <ul className="list-disc pl-5 text-xs text-muted-foreground">
          {s.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function AutopilotSettings({ projectId, data, canEdit }: { projectId: string; data: AutopilotSettingsData; canEdit: boolean }) {
  const router = useRouter();
  const t = useT();
  const [pending, startTransition] = useTransition();

  const save = (changes: Parameters<typeof updateAutopilot>[1], done: string) =>
    startTransition(async () => {
      const r = await updateAutopilot(projectId, changes);
      if (r.error) toast.error(r.error);
      else toast.success(done);
    });

  const runNow = () =>
    startTransition(async () => {
      const r = await runAutopilotNow(projectId);
      if (r.error) toast.error(r.error);
      else {
        toast.success(r.message ?? t("Autopilot started."));
        router.refresh();
      }
    });

  return (
    <>
      <Line label="Autopilot">
        <div className="flex flex-wrap items-center gap-3">
          <Switch
            checked={data.enabled}
            disabled={!canEdit || pending || (data.everyDays === null && !data.enabled)}
            onCheckedChange={(on) => save({ enabled: on }, on ? t("Autopilot is on.") : t("Autopilot is off."))}
            aria-label={t("Autopilot on or off")}
          />
          <span className="text-muted-foreground">
            {data.everyDays === null
              ? t("Not included in the Free plan.")
              : data.enabled
                ? data.everyDays === 7
                  ? t("On. Runs once a week by itself; each run uses AI credits from the owner's plan.")
                  : t("On. Runs every {days} days by itself; each run uses AI credits from the owner's plan.", { days: data.everyDays })
                : t("Off. Nothing runs until you turn it back on.")}
          </span>
        </div>
      </Line>
      <Line label="What it does">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
          {STEPS.map((s) => (
            <li key={s}>{t(s)}</li>
          ))}
        </ul>
      </Line>
      <Line label="Weekly budget">
        <div className="flex flex-col gap-1">
          <SelectField
            aria-label={t("Weekly Autopilot budget")}
            value={String(data.weeklyBudget)}
            disabled={!canEdit || pending}
            onValueChange={(v) => save({ weekly_budget_actions: Number(v) }, t("Budget saved."))}
            options={[
              ...BUDGETS.map((b) => ({ ...b, label: t(b.label), description: t(b.description) })),
              ...(BUDGETS.some((b) => Number(b.value) === data.weeklyBudget)
                ? []
                : [{ value: String(data.weeklyBudget), label: t("{count} a week", { count: data.weeklyBudget }) }]),
            ]}
            className="w-full max-w-72"
          />
          <p className="text-xs text-muted-foreground">{t("A safety cap on Autopilot's AI calls over 7 days. When it runs out, Autopilot waits for its next run.")}</p>
        </div>
      </Line>
      <Line label="Last run">
        <div className="flex flex-col gap-3">
          {!data.onboarded ? (
            <p className="text-muted-foreground">{t("Starts once the brand brain is set up.")}</p>
          ) : data.running ? (
            <p className="text-muted-foreground">{t("Running now…")}</p>
          ) : data.summary && data.lastRunLabel ? (
            <>
              <p>{data.lastRunLabel}</p>
              <SummaryFacts s={data.summary} />
            </>
          ) : (
            <p className="text-muted-foreground">{t("Not run yet.")}</p>
          )}
          {data.enabled && data.nextRunLabel ? <p className="text-xs text-muted-foreground">{t("Next run: {when}", { when: data.nextRunLabel })}</p> : null}
          {canEdit ? (
            <div>
              <Button variant="outline" disabled={pending || !data.enabled || data.running || !data.onboarded} onClick={runNow}>
                {pending ? t("Starting…") : t("Run now")}
              </Button>
            </div>
          ) : null}
        </div>
      </Line>
    </>
  );
}
