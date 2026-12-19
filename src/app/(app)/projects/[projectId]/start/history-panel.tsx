"use client";

import { CheckIcon, GlobeIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { PlatformMark } from "@/components/app/platform-mark";
import { Button } from "@/components/ui/button";
import { PLATFORMS } from "@/lib/constants";
import type { HistoryImportView, HistoryRunView, StoredInsights } from "@/lib/history/insights";
import { cn } from "@/lib/utils";
import { saveAsset } from "../library/actions";
import { getHistoryRun } from "./history-actions";
import { ErrorLine, Thinking } from "./step-frame";

// Shared by "Your accounts" (setup) and the Channels page: live progress of a history run, and the
// "What we learned" card. Every number shown comes from code (history_runs.insights.accounts).

const POLL_MS = 2000;
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const monthYear = (iso: string | null) => (iso ? MONTH.format(new Date(iso)) : "");
const num = (n: number | null) => (n === null ? "—" : n.toLocaleString("en-US"));

export const isActive = (run: HistoryRunView | null) => run?.status === "running" || run?.status === "learning";

/** Polls the run while it's going; calls onFinished once when it ends. */
export function useHistoryRun(projectId: string, initial: HistoryRunView | null, onFinished?: (run: HistoryRunView) => void) {
  const [run, setRun] = useState(initial);
  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  }, [onFinished]);
  const active = isActive(run);
  const runId = run?.id;

  useEffect(() => {
    if (!active || !runId) return;
    let stopped = false;
    let timer: number;
    const tick = async () => {
      const res = await getHistoryRun(projectId, runId).catch(() => null);
      if (stopped) return;
      if (res?.run) {
        setRun(res.run);
        if (!isActive(res.run)) return finished.current?.(res.run);
      }
      timer = window.setTimeout(tick, POLL_MS);
    };
    timer = window.setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [active, runId, projectId]);

  return [run, setRun] as const;
}

function platformLabel(platform: string) {
  return platform === "website" ? "Website" : (PLATFORMS[platform as keyof typeof PLATFORMS]?.label ?? platform);
}

export function AccountIcon({ platform, size = 20 }: { platform: string; size?: number }) {
  if (platform in PLATFORMS) return <PlatformMark platform={platform as keyof typeof PLATFORMS} size={size} />;
  return (
    <span role="img" aria-label="Website" className="flex shrink-0 items-center justify-center rounded-full bg-foreground text-background" style={{ width: size, height: size }}>
      <GlobeIcon className="size-3" />
    </span>
  );
}

function importLine(i: HistoryImportView): string {
  if (i.status === "queued") return "Waiting…";
  if (i.status === "running") {
    if (i.platform === "website") return "Reading your site…";
    if (i.platform === "youtube") return "Reading your videos…";
    return `Reading the last 12 months… ${i.postsFound} posts${i.oldestAt ? `, back to ${monthYear(i.oldestAt)}` : ""}`;
  }
  if (i.status === "failed") return i.message ?? "Couldn't read this account.";
  if (i.platform === "website") return i.message ?? "Read";
  const what = i.platform === "youtube" ? "video" : "post";
  const range = i.oldestAt && i.finishedAt ? ` since ${monthYear(i.oldestAt)}` : "";
  return `${i.postsFound} ${what}${i.postsFound === 1 ? "" : "s"}${range}${i.message ? ` · ${i.message}` : ""}`;
}

/** One row per account with its live status, then the learning step. */
export function RunProgress({ run }: { run: HistoryRunView }) {
  const total = run.imports.filter((i) => i.platform !== "website").reduce((s, i) => s + i.postsFound, 0);
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <ul className="flex flex-col gap-2">
        {run.imports.map((i) => (
          <li key={i.id} className="flex items-start gap-3 rounded-xl border bg-panel px-3 py-2.5">
            <AccountIcon platform={i.platform} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">
                {platformLabel(i.platform)} · <span className="font-normal text-muted-foreground">{i.account}</span>
              </span>
              <span className={cn("text-xs break-words", i.status === "failed" ? "text-destructive" : "text-muted-foreground")}>{importLine(i)}</span>
            </span>
            {i.status === "done" ? <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#18794e]" aria-label="Done" /> : null}
            {i.status === "running" ? <span className="mt-1 size-2 shrink-0 animate-pulse rounded-full bg-brand" aria-label="Reading" /> : null}
          </li>
        ))}
      </ul>
      {run.status === "learning" ? <Thinking text={`Learning your style from ${total.toLocaleString("en-US")} posts…`} /> : null}
      {run.status === "running" ? <p className="text-xs text-muted-foreground">You can leave this page: reading continues, and the result appears here and on Channels.</p> : null}
      {run.status === "failed" ? <ErrorLine message={run.message ?? "The import stopped. Try again."} /> : null}
    </div>
  );
}

function Numbers({ a }: { a: StoredInsights["accounts"][number] }) {
  const rows: [string, string][] = [
    ["Posts read", a.postsRead > 0 ? `${a.postsRead}${a.firstPostAt ? ` · ${monthYear(a.firstPostAt)}–${monthYear(a.lastPostAt)}` : ""}` : "None"],
    ["Posts per week", num(a.postsPerWeek)],
    ["Median views", num(a.medianViews)],
    ["Best day", a.bestWeekday ?? "No clear winner"],
    ["Best hour (UTC+5)", a.bestHour ?? "No clear winner"],
    ["Best format", a.bestFormat ?? "No clear winner"],
  ];
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <AccountIcon platform={a.platform} size={18} />
        <span className="min-w-0 truncate">
          {a.title || a.account} <span className="font-normal text-muted-foreground">{a.title ? a.account : ""}</span>
        </span>
      </p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium tabular-nums break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">{a.source}. &ldquo;Best&rdquo; compares posts older than 3 days, in groups of at least 3 posts.</p>
    </div>
  );
}

function SnippetSuggestion({ projectId, snippet, saved }: { projectId: string; snippet: StoredInsights["snippets"][number]; saved: boolean }) {
  const [done, setDone] = useState(saved);
  const [pending, startTransition] = useTransition();
  return (
    <li className="flex flex-col gap-2 rounded-xl border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{snippet.name}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {snippet.kind === "header" ? "Header" : "Footer"} · in {snippet.count} posts
        </span>
      </div>
      <pre className="rounded-lg bg-panel p-2 font-sans text-sm whitespace-pre-wrap break-words">{snippet.text}</pre>
      {snippet.why ? <p className="text-xs text-muted-foreground">{snippet.why}</p> : null}
      <Button
        type="button"
        size="sm"
        variant={done ? "ghost" : "outline"}
        className="self-start"
        disabled={done || pending}
        onClick={() =>
          startTransition(async () => {
            const res = await saveAsset(projectId, null, { kind: "snippet", name: snippet.name, text: snippet.text, channelId: snippet.channelId });
            if (res.error) toast.error(res.error);
            else {
              setDone(true);
              toast.success(`Saved “${snippet.name}” to Library`);
            }
          })
        }
      >
        {done ? (
          <>
            <CheckIcon /> In your Library
          </>
        ) : pending ? (
          "Saving…"
        ) : (
          "Save to Library"
        )}
      </Button>
    </li>
  );
}

/** "What we learned from your accounts": plain findings, the numbers, the style, and what was applied. */
export function LearnedCard({ projectId, run, savedSnippets }: { projectId: string; run: HistoryRunView & { insights: StoredInsights }; savedSnippets: string[] }) {
  const i = run.insights;
  const brain = `/projects/${projectId}/brain`;
  return (
    <section aria-labelledby="learned-title" className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h3 id="learned-title" className="font-heading text-lg font-semibold tracking-tight">
          What we learned from your accounts
        </h3>
        <p className="text-xs text-muted-foreground">Read {DAY.format(new Date(run.finishedAt ?? run.createdAt))}</p>
      </div>

      {i.findings.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {i.findings.map((f, n) => (
            <li key={n} className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand-ink">
                {n + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium break-words">{f.headline}</span>
                <span className="text-sm text-muted-foreground break-words">{f.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      {i.accounts.filter((a) => a.postsRead > 0).map((a) => (
        <Numbers key={`${a.platform}:${a.account}`} a={a} />
      ))}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground uppercase">How you write</p>
          <p className="text-sm break-words">{i.style.tone}</p>
          {i.style.signaturePhrases.length > 0 ? (
            <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Phrases you repeat">
              {i.style.signaturePhrases.map((p) => (
                <li key={p} className="max-w-full rounded-full border px-2 py-0.5 text-xs break-words">
                  {p}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {i.style.formats.length > 0 ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-muted-foreground uppercase">Your recurring posts</p>
            <ul className="flex list-disc flex-col gap-1 pl-4 text-sm">
              {i.style.formats.map((f) => (
                <li key={f} className="break-words">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {i.websiteSummary ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground uppercase">From your website</p>
          <p className="text-sm whitespace-pre-line break-words">{i.websiteSummary.text}</p>
        </div>
      ) : null}

      <ul className="flex flex-col gap-1.5 rounded-xl bg-panel p-3 text-sm">
        <li>
          {i.voiceSamplesAdded > 0
            ? `Added ${i.voiceSamplesAdded} of your best real posts as voice samples, so drafts sound like you.`
            : "Your voice samples were already full or covered; nothing added."}{" "}
          <Link href={brain} className="font-medium underline-offset-4 hover:underline">
            See Brand brain
          </Link>
        </li>
        {i.rulesProposed > 0 ? (
          <li>
            Suggested {i.rulesProposed} writing rule{i.rulesProposed === 1 ? "" : "s"} from your history.{" "}
            <Link href={brain} className="font-medium underline-offset-4 hover:underline">
              Review them
            </Link>
          </li>
        ) : null}
        {i.pastedPosts > 0 ? <li>Used {i.pastedPosts} post{i.pastedPosts === 1 ? "" : "s"} you pasted.</li> : null}
      </ul>

      {i.snippets.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Headers and footers you reuse</p>
          <p className="text-xs text-muted-foreground">Save them to the Library to insert with one click in the editor.</p>
          <ul className="grid gap-2 md:grid-cols-2">
            {i.snippets.map((s) => (
              <SnippetSuggestion key={s.text} projectId={projectId} snippet={s} saved={savedSnippets.includes(s.text)} />
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export const hasInsights = (run: HistoryRunView | null): run is HistoryRunView & { insights: StoredInsights } => Boolean(run?.insights);
