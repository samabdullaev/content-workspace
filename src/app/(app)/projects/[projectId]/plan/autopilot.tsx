import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { formatBrandTime } from "@/lib/item-reason";
import { loadAutopilotStatus, type AutopilotStatus } from "@/lib/autopilot/status";
import { SIGNAL_KIND_LABELS, type SignalsRow } from "@/lib/autopilot/types";

// Plan: Autopilot's one-line summary (in the "Ready for you" strip) and this week's opportunities.
// Settings → Autopilot has the on/off switch and "Run now".

function plural(t: T, n: number, one: string, many: string) {
  return t(n === 1 ? one : many, { count: n });
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export function autopilotLine(status: AutopilotStatus, t: T): string {
  if (!status.enabled) return t("Autopilot is off. Turn it on in Settings and it plans, drafts and learns for you.");
  if (!status.onboarded) return t("Autopilot starts once the brand brain is set up.");
  if (status.running) return t("Autopilot is working on this week right now.");
  const s = status.summary;
  if (!s || !status.lastRunAt) {
    return status.nextRunAt ? t("First weekly run: {time}.", { time: formatBrandTime(status.nextRunAt) }) : t("Autopilot runs once a week.");
  }
  const did = [
    s.results_logged > 0 && plural(t, s.results_logged, "{count} result logged", "{count} results logged"),
    s.ideas_planned > 0 && plural(t, s.ideas_planned, "{count} idea planned", "{count} ideas planned"),
    s.drafts_written > 0 && plural(t, s.drafts_written, "{count} post drafted", "{count} posts drafted"),
    s.rules_proposed > 0 && plural(t, s.rules_proposed, "{count} rule proposed", "{count} rules proposed"),
    s.research_refreshed && t("market research refreshed"),
  ].filter(Boolean);
  return t("Last run {time}: {summary}.", {
    time: formatBrandTime(status.lastRunAt),
    summary: did.length ? did.join(" · ") : t("nothing needed doing"),
  });
}

/** "This week's opportunities" list. */
export function OpportunitiesList({ signals, limit = 3, t }: { signals: SignalsRow; limit?: number; t: T }) {
  return (
    <ul className="flex flex-col gap-2">
      {signals.items.slice(0, limit).map((item) => (
        <li key={`${item.kind}:${item.title}`} className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant="outline">{t(SIGNAL_KIND_LABELS[item.kind])}</Badge>
            <span className="text-sm font-medium">{item.title}</span>
            {item.date ? <span className="text-xs text-muted-foreground tabular-nums">{shortDate(item.date)}</span> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {item.post_idea}
            {item.source_urls[0] ? (
              <>
                {" "}
                <a href={item.source_urls[0]} target="_blank" rel="noopener noreferrer" className="text-xs underline underline-offset-2 hover:text-foreground">
                  {t("Source")}
                </a>
              </>
            ) : (
              <span className="text-xs"> · {t("unverified")}</span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Plan: this week's opportunities under the calendar, so ideas can be dragged in with the hooks in view. */
export async function PlanOpportunities({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const [status, t] = await Promise.all([loadAutopilotStatus(projectId), getT()]);
  if (!status.signals || status.signals.items.length === 0) return null;
  return (
    <section aria-labelledby="opportunities" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h2 id="opportunities" className="text-sm font-semibold">
          {status.signalsThisWeek ? t("This week's opportunities") : t("Last week's opportunities")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("Found by Autopilot's weekly scan of news, events, holidays and trends. Check facts before posting.")}</p>
      </div>
      <OpportunitiesList signals={status.signals} limit={6} t={t} />
    </section>
  );
}
