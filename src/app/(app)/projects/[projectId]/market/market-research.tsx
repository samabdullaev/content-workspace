"use client";

import { ExternalLinkIcon, PlusIcon, XIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FORMAT_LABELS, GOAL_LABELS, PLATFORMS } from "@/lib/constants";
import type { MarketBriefRow } from "@/lib/research/brief";
import type { ChannelStats } from "@/lib/research/channel-stats";
import { cn } from "@/lib/utils";
import { runResearch } from "./market-actions";

// Market research UI shared by Brand brain → Market and the guided setup step.

const MAX_CHANNELS = 5;
const MAX_NOTES = 2000;

type Basis = "evidence" | "assumption";

/** Evidence vs assumption, always as visible text (never colour or hover alone). */
export function BasisTag({ basis }: { basis: Basis }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
        basis === "evidence" ? "bg-[#e5f6ec] text-[#18794e]" : "bg-muted text-muted-foreground",
      )}
    >
      {basis === "evidence" ? "Evidence" : "Assumption"}
    </span>
  );
}

function hostLabel(url: string) {
  try {
    const u = new URL(url);
    return u.hostname === "t.me" ? `t.me${u.pathname}` : u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Numbered source links for one claim; numbers point into the Sources list. */
function Cites({ urls, index }: { urls: string[]; index: Map<string, number> }) {
  if (urls.length === 0) return null;
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1 align-baseline">
      {urls.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-brand-ink underline-offset-2 hover:underline"
          aria-label={`Source: ${hostLabel(url)}`}
        >
          [{index.get(url) ?? "↗"}]
        </a>
      ))}
    </span>
  );
}

const nf = (n: number | null, suffix = "") => (n === null ? "not shown" : `${n.toLocaleString("en-US")}${suffix}`);

function ChannelStatsCard({ stats }: { stats: ChannelStats }) {
  const c = stats.counts;
  const n = stats.postsRead;
  const rows: [string, string][] = [
    ["Subscribers", nf(stats.subscribers)],
    ["Posts per week", nf(stats.postsPerWeek)],
    ["Median views", nf(stats.medianViews)],
    ["Median reach", nf(stats.medianReachPct, "% of subscribers")],
    ["Median reactions", nf(stats.medianReactions)],
    ["Median length", nf(stats.medianChars, " characters")],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <a href={stats.url} target="_blank" rel="noopener noreferrer" className="font-medium break-all underline-offset-2 hover:underline">
          @{stats.handle}
        </a>
        <span className="min-w-0 text-xs break-words text-muted-foreground">{stats.title}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Last {n} posts: {c.textOnly} text only, {c.photo} photo, {c.video} video, {c.poll} poll, {c.forwarded} forwarded; {c.boldOpening} open with a
        bold header, {c.withEmoji} use emoji.
        {stats.busiestWeekdays.length > 0 ? ` Posts most on ${stats.busiestWeekdays.join(" and ")}.` : ""}
      </p>
      {stats.topPosts.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium">Top posts by views</p>
          <ol className="flex flex-col gap-1.5">
            {stats.topPosts.map((p, i) => (
              <li key={p.url ?? i} className="rounded-lg bg-panel p-2 text-xs">
                <span className="font-medium tabular-nums">{p.views.toLocaleString("en-US")} views</span>
                {p.reactions !== null ? <span className="text-muted-foreground"> · {p.reactions} reactions</span> : null}
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="ml-1 text-brand-ink underline-offset-2 hover:underline">
                    open
                  </a>
                ) : null}
                <p className="mt-1 line-clamp-3 break-words whitespace-pre-line text-muted-foreground">{p.excerpt}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      <p className="text-[11px] text-muted-foreground">{stats.source}. Newer posts have had less time to collect views.</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

/** The brief. "summary" (setup step): insights, pillars, sources. "full" (Brand brain): everything. */
export function BriefView({ row, variant }: { row: MarketBriefRow; variant: "summary" | "full" }) {
  const { brief, sources, channel_stats: stats } = row;
  const index = new Map(sources.map((s, i) => [s.url, i + 1]));
  const failed = row.inputs.failed ?? [];
  const insights = variant === "summary" ? brief.audience_insights.slice(0, 3) : brief.audience_insights;
  const trim = (url: string) => url.trim().replace(/\/$/, "");
  const verifiedUrls = new Set([...sources.map((s) => trim(s.url)), ...stats.map((s) => trim(s.url))]);
  const isVerified = (url: string) => verifiedUrls.has(trim(url));

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <p className="text-sm leading-relaxed break-words">{brief.market_summary}</p>

      <Section title={variant === "summary" ? "Top insights" : "Audience"}>
        <ul className="flex flex-col gap-2">
          {insights.map((a, i) => (
            <li key={i} className="flex flex-col items-start gap-1 text-sm break-words sm:flex-row sm:gap-2">
              <BasisTag basis={a.basis} />
              <span>
                {a.insight}
                <Cites urls={a.source_urls} index={index} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Recommended pillars">
        <ul className="grid gap-3 md:grid-cols-2">
          {brief.recommended_pillars.map((p) => (
            <li key={p.name} className="flex min-w-0 flex-col gap-2 rounded-xl border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium break-words">{p.name}</span>
                <BasisTag basis={p.basis} />
                <span className="ml-auto font-mono text-xs text-muted-foreground">{p.per_month}/mo</span>
              </div>
              <p className="text-sm break-words">{p.description}</p>
              <p className="text-xs break-words text-brand-ink">
                Why: {p.why}
                <Cites urls={p.source_urls} index={index} />
              </p>
              <p className="text-xs break-words text-muted-foreground">
                {GOAL_LABELS[p.goal]} · {FORMAT_LABELS[p.format]} · e.g. “{p.example}”
              </p>
              {p.best_format_by_platform.length > 0 ? (
                <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                  {p.best_format_by_platform.map((f) => (
                    <li key={f.platform} className="break-words">
                      <span className="font-medium text-foreground">{PLATFORMS[f.platform].label}:</span> {f.format}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      {variant === "full" ? (
        <>
          {stats.length > 0 ? (
            <Section title="Channels we read">
              <div className="grid gap-3 md:grid-cols-2">
                {stats.map((s) => (
                  <ChannelStatsCard key={s.handle} stats={s} />
                ))}
              </div>
            </Section>
          ) : null}
          {failed.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Couldn&apos;t read: {failed.map((f) => `@${f.handle} (${f.error})`).join("; ")}
            </p>
          ) : null}

          <Section title="Competitors and similar brands">
            <ul className="flex flex-col gap-3">
              {brief.competitors.map((c, i) => (
                <li key={`${c.name}-${i}`} className="flex flex-col gap-1 rounded-xl border p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{c.name}</span>
                    <BasisTag basis={c.basis} />
                    {isVerified(c.channel_or_url) ? (
                      <a
                        href={c.channel_or_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs break-all text-brand-ink underline-offset-2 hover:underline"
                      >
                        {hostLabel(c.channel_or_url)} <ExternalLinkIcon className="size-3" />
                      </a>
                    ) : c.channel_or_url ? (
                      // Not returned by search or read by us: shown as text, not as a link.
                      <span className="text-xs break-all text-muted-foreground">{c.channel_or_url}</span>
                    ) : null}
                  </div>
                  <p className="break-words">
                    <span className="text-muted-foreground">Posts: </span>
                    {c.what_they_post}
                  </p>
                  <p className="break-words">
                    <span className="text-muted-foreground">What seems to work: </span>
                    {c.what_seems_to_work}
                    <Cites urls={c.source_urls} index={index} />
                  </p>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Opportunities">
            <ul className="flex flex-col gap-2">
              {brief.opportunities.map((o, i) => (
                <li key={i} className="flex flex-col items-start gap-1 text-sm break-words sm:flex-row sm:gap-2">
                  <BasisTag basis={o.basis} />
                  <span>
                    <span className="font-medium">{o.opportunity}</span> {o.why}
                    <Cites urls={o.source_urls} index={index} />
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Avoid">
            <ul className="flex flex-col gap-2">
              {brief.avoid.map((a, i) => (
                <li key={i} className="flex flex-col items-start gap-1 text-sm break-words sm:flex-row sm:gap-2">
                  <BasisTag basis={a.basis} />
                  <span>
                    <span className="font-medium">{a.point}</span> {a.why}
                    <Cites urls={a.source_urls} index={index} />
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {brief.limits ? (
            <p className="rounded-xl bg-panel p-3 text-xs break-words text-muted-foreground">
              <span className="font-medium text-foreground">Limits: </span>
              {brief.limits}
            </p>
          ) : null}
        </>
      ) : null}

      <Section title={`Sources (${sources.length})`}>
        {sources.length > 0 ? (
          <ol className="flex flex-col gap-1 text-xs">
            {sources.map((s, i) => (
              <li key={s.url} className="flex min-w-0 gap-1.5">
                <span className="shrink-0 text-muted-foreground tabular-nums">[{i + 1}]</span>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="min-w-0 break-words underline-offset-2 hover:underline">
                  {s.title} <span className="text-muted-foreground">· {hostLabel(s.url)}</span>
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-muted-foreground">No sources could be verified; treat every point as an assumption.</p>
        )}
        <p className="text-[11px] text-muted-foreground">
          Postbrain keeps a link only if web search actually returned it or it&apos;s a channel we read; anything else is marked as an assumption.
        </p>
      </Section>
    </div>
  );
}

const STAGES = [
  { from: 0, text: "Reading the Telegram channels…" },
  { from: 8, text: "Searching the web for your market and competitors…" },
  { from: 55, text: "Writing the brief and checking sources…" },
];

/** Shown while a run is in progress. Stages are typical timings, not live status. */
function ResearchProgress() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  const stage = [...STAGES].reverse().find((s) => seconds >= s.from) ?? STAGES[0];
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-brand-soft/40 p-3 text-sm">
      <p className="flex items-center gap-2">
        <AiMark className="size-6 motion-safe:animate-pulse" />
        <span>{stage.text}</span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{seconds}s</span>
      </p>
      <p className="text-xs text-muted-foreground">This usually takes 1–2 minutes. Keep this tab open.</p>
    </div>
  );
}

/** Competitor channels (up to 5) + notes + Run. Calls onDone with the stored brief. */
export function ResearchForm({
  projectId,
  initial,
  onDone,
  onCancel,
  submitLabel = "Run research",
}: {
  projectId: string;
  initial?: { handles: string[]; notes: string };
  onDone: (row: MarketBriefRow) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [channels, setChannels] = useState<string[]>(() => {
    const start = (initial?.handles ?? []).map((h) => `@${h}`);
    return start.length > 0 ? start : [""];
  });
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string>();
  const [running, startRunning] = useTransition();

  function run(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    startRunning(async () => {
      const result = await runResearch({ projectId, channels: channels.map((c) => c.trim()).filter(Boolean), notes });
      if (result.error || !result.brief) return setError(result.error ?? "No brief came back. Try again.");
      onDone(result.brief);
    });
  }

  return (
    <form onSubmit={run} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2" disabled={running}>
        <legend className="mb-1 text-sm font-medium">Competitor or similar Telegram channels (optional)</legend>
        <p className="text-xs text-muted-foreground">
          Public channels only, up to {MAX_CHANNELS}. Postbrain reads their recent posts from Telegram&apos;s public preview and counts views and formats.
        </p>
        {channels.map((value, i) => (
          <div key={i} className="flex items-center gap-2">
            <Label htmlFor={`market-channel-${i}`} className="sr-only">
              Channel {i + 1}
            </Label>
            <Input
              id={`market-channel-${i}`}
              value={value}
              onChange={(e) => setChannels((list) => list.map((v, j) => (j === i ? e.target.value : v)))}
              placeholder="@channel or t.me/channel"
              autoComplete="off"
              maxLength={200}
            />
            {channels.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove channel ${i + 1}`}
                onClick={() => setChannels((list) => list.filter((_, j) => j !== i))}
              >
                <XIcon />
              </Button>
            ) : null}
          </div>
        ))}
        {channels.length < MAX_CHANNELS ? (
          <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setChannels((list) => [...list, ""])}>
            <PlusIcon /> Add channel
          </Button>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="market-notes">Website or market notes (optional)</Label>
        <Textarea
          id="market-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Your website, country, who you compete with, what you've seen work…"
          maxLength={MAX_NOTES}
          disabled={running}
          rows={3}
        />
        <p className="text-xs text-muted-foreground">
          Postbrain searches the web through Claude (up to 5 searches) and cites what it finds. Uses AI credits from your plan.
        </p>
      </div>

      {running ? <ResearchProgress /> : null}
      {error ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={running}>
          {running ? "Researching…" : submitLabel}
        </Button>
        {onCancel && !running ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
