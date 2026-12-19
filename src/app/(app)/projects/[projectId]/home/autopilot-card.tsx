import { SparklesIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatBrandTime } from "@/lib/item-reason";
import { loadAutopilotStatus, type AutopilotStatus } from "@/lib/autopilot/status";
import { SIGNAL_KIND_LABELS, type SignalsRow } from "@/lib/autopilot/types";

// Home: one compact Autopilot card. What it did last, how many drafts wait for a pick, and this week's
// opportunities. Settings has the on/off switch and "Run now".

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function lastRunLine(status: AutopilotStatus): string {
  if (!status.enabled) return "Autopilot is off. Turn it on in Settings and it will plan, draft and learn every week.";
  if (!status.onboarded) return "Autopilot starts once the brand brain is set up.";
  if (status.running) return "Autopilot is working on this week right now.";
  const s = status.summary;
  if (!s || !status.lastRunAt) {
    return status.nextRunAt ? `First weekly run: ${formatBrandTime(status.nextRunAt)}.` : "Autopilot runs once a week.";
  }
  const did = [
    s.results_logged > 0 && plural(s.results_logged, "result logged", "results logged"),
    s.ideas_planned > 0 && plural(s.ideas_planned, "idea planned", "ideas planned"),
    s.drafts_written > 0 && plural(s.drafts_written, "post drafted", "posts drafted"),
    s.rules_proposed > 0 && plural(s.rules_proposed, "rule proposed", "rules proposed"),
    s.research_refreshed && "market research refreshed",
  ].filter(Boolean);
  return `Last run ${formatBrandTime(status.lastRunAt)}: ${did.length ? did.join(" · ") : "nothing needed doing"}.`;
}

/** "This week's opportunities": shared by Home and Plan. */
export function OpportunitiesList({ signals, limit = 3 }: { signals: SignalsRow; limit?: number }) {
  return (
    <ul className="flex flex-col gap-2">
      {signals.items.slice(0, limit).map((item) => (
        <li key={`${item.kind}:${item.title}`} className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant="outline">{SIGNAL_KIND_LABELS[item.kind]}</Badge>
            <span className="text-sm font-medium">{item.title}</span>
            {item.date ? <span className="text-xs text-muted-foreground tabular-nums">{shortDate(item.date)}</span> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {item.post_idea}
            {item.source_urls[0] ? (
              <>
                {" "}
                <a href={item.source_urls[0]} target="_blank" rel="noopener noreferrer" className="text-xs underline underline-offset-2 hover:text-foreground">
                  Source
                </a>
              </>
            ) : (
              <span className="text-xs"> · unverified</span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

export async function AutopilotCard({ projectId }: { projectId: string }) {
  const status = await loadAutopilotStatus(projectId);
  const signals = status.signals && status.signals.items.length > 0 ? status.signals : null;

  return (
    <section aria-labelledby="autopilot" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <SparklesIcon aria-hidden className="size-4 text-muted-foreground" />
            <h2 id="autopilot" className="text-sm font-semibold">
              Autopilot
            </h2>
            <Badge variant={status.enabled ? "secondary" : "outline"}>{status.enabled ? "On" : "Off"}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{lastRunLine(status)}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {status.ready > 0 ? (
            <Link href={`/projects/${projectId}/plan`} className="font-medium underline-offset-4 hover:underline">
              {plural(status.ready, "post", "posts")} ready for your OK →
            </Link>
          ) : null}
          <Link href={`/projects/${projectId}/settings#autopilot`} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Settings
          </Link>
        </div>
      </div>
      {signals ? (
        <div className="flex flex-col gap-2 border-t pt-3">
          <h3 className="text-xs font-medium text-muted-foreground">{status.signalsThisWeek ? "This week's opportunities" : "Last week's opportunities"}</h3>
          <OpportunitiesList signals={signals} />
        </div>
      ) : null}
    </section>
  );
}

/** Plan: this week's opportunities under the calendar, so ideas can be dragged in with the hooks in view. */
export async function PlanOpportunities({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const status = await loadAutopilotStatus(projectId);
  if (!status.signals || status.signals.items.length === 0) return null;
  return (
    <section aria-labelledby="opportunities" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h2 id="opportunities" className="text-sm font-semibold">
          {status.signalsThisWeek ? "This week's opportunities" : "Last week's opportunities"}
        </h2>
        <p className="text-sm text-muted-foreground">Found by Autopilot&apos;s weekly scan of news, events, holidays and trends. Check facts before posting.</p>
      </div>
      <OpportunitiesList signals={status.signals} limit={6} />
    </section>
  );
}
