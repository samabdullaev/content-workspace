"use client";

import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/components/i18n/i18n-provider";
import { PLATFORMS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { saveSubscribers } from "./actions";
import { LogRow, parseCount } from "./log-row";
import {
  formatBrandMoment,
  formatCount,
  formatPercent,
  MIN_POSTS,
  type ResultsChannel,
  type ResultsPost,
  type ResultsRubric,
  type ResultsSummary,
} from "./stats";
import { WhatWorked } from "./what-worked";

export type ChannelSize = {
  channel: ResultsChannel;
  subscribers: number | null;
  capturedLabel: string | null;
  loggedThisMonth: boolean;
};

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const t = useT();
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl border bg-card p-4">
      <span className="text-xs font-medium text-muted-foreground">{t(label)}</span>
      <span className="font-heading text-xl font-semibold tabular-nums">{value}</span>
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

const NOT_ENOUGH = "Not enough data yet";

function Summary({ summary, rubricOf }: { summary: ResultsSummary; rubricOf: Map<string, ResultsRubric> }) {
  const t = useT();
  const s = summary;
  const viewsPosts = s.rubrics.reduce((n, r) => n + r.withViews, 0);
  return (
    <section aria-label={t("Summary")} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Views" value={formatCount(s.totals.views)} hint={t("{reactions} reactions · {shares} shares", { reactions: s.totals.reactions, shares: s.totals.shares })} />
        <Stat
          label="Median views"
          value={s.medianViews === null ? "–" : formatCount(s.medianViews)}
          hint={
            s.medianViews === null
              ? `${t(NOT_ENOUGH)} (${t("{count}/{min} posts", { count: viewsPosts, min: MIN_POSTS })})`
              : t("across {count} posts", { count: viewsPosts })
          }
        />
        <Stat
          label="Views ÷ subscribers"
          value={s.medianReach === null ? "–" : formatPercent(s.medianReach)}
          hint={s.medianReach === null ? t("Needs {min} posts and a channel size", { min: MIN_POSTS }) : t("median per post")}
        />
        <Stat label="Felt right" value={`${s.feltRight.up} · ${s.feltRight.down}`} hint={t("yes · no")} />
      </div>

      {s.best && s.worst ? (
        <div className="grid gap-3 md:grid-cols-2">
          <p className="min-w-0 rounded-2xl border bg-card p-4 text-sm">
            <span className="block text-xs font-medium text-muted-foreground">{t("Best post")}</span>
            <span className="break-words">{s.best.title}</span>{" "}
            <span className="font-mono text-muted-foreground tabular-nums">{t("{count} views", { count: formatCount(s.best.latest!.views!) })}</span>
          </p>
          <p className="min-w-0 rounded-2xl border bg-card p-4 text-sm">
            <span className="block text-xs font-medium text-muted-foreground">{t("Lowest post")}</span>
            <span className="break-words">{s.worst.title}</span>{" "}
            <span className="font-mono text-muted-foreground tabular-nums">{t("{count} views", { count: formatCount(s.worst.latest!.views!) })}</span>
          </p>
        </div>
      ) : null}

      {s.rubrics.length > 0 ? (
        <div className="rounded-2xl border bg-card p-4">
          <h2 className="text-xs font-medium text-muted-foreground">{t("Median views by pillar")}</h2>
          <ul className="mt-2 flex flex-col divide-y">
            {s.rubrics.map((r) => {
              const rubric = r.rubricId ? rubricOf.get(r.rubricId) : undefined;
              return (
                <li key={r.rubricId ?? "none"} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2 text-sm">
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
                      style={rubric ? { backgroundColor: RUBRIC_COLOR_STYLES[rubric.color].bar } : undefined}
                    />
                    <span className="truncate">{rubric?.name ?? t("No rubric")}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{t("{count} published", { count: r.posts })}</span>
                  <span className="w-full text-right font-mono tabular-nums sm:w-auto sm:min-w-40">
                    {r.medianViews === null ? (
                      <span className="font-sans text-xs text-muted-foreground">
                        {t(NOT_ENOUGH)} ({r.withViews}/{MIN_POSTS})
                      </span>
                    ) : (
                      formatCount(r.medianViews)
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function ChannelSizeRow({ projectId, size, editable }: { projectId: string; size: ChannelSize; editable: boolean }) {
  const t = useT();
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const { channel } = size;

  function save(event: React.FormEvent) {
    event.preventDefault();
    const n = parseCount(value);
    if (n === null || Number.isNaN(n)) {
      toast.error(t("Enter the subscriber count as a whole number."));
      return;
    }
    startTransition(async () => {
      const res = await saveSubscribers(projectId, channel.id, n);
      if (res.error) toast.error(res.error);
      else setValue("");
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{channel.name}</p>
        <p className="text-xs text-muted-foreground">
          {PLATFORMS[channel.platform].label}
          {size.subscribers === null
            ? ` · ${t("size not logged yet")}`
            : ` · ${t("{count} subscribers ({date})", { count: size.subscribers.toLocaleString("en-GB"), date: size.capturedLabel ?? "" })}`}
        </p>
      </div>
      {editable ? (
        <form onSubmit={save} className="flex gap-2">
          <Input
            aria-label={t("Subscribers of {name} today", { name: channel.name })}
            inputMode="numeric"
            autoComplete="off"
            placeholder={size.loggedThisMonth ? t("Correct") : t("Subscribers")}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="h-8 w-40 text-right font-mono tabular-nums"
          />
          <Button type="submit" size="sm" variant={size.loggedThisMonth ? "outline" : "default"} disabled={pending || !value.trim()}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {t("Save")}
          </Button>
        </form>
      ) : null}
    </li>
  );
}

export function ResultsView({
  projectId,
  month,
  isCurrentMonth,
  canEdit,
  posts,
  publishedLabels,
  summary,
  rubrics,
  channels,
  channelSizes,
  dailyLimit,
}: {
  projectId: string;
  month: string;
  isCurrentMonth: boolean;
  canEdit: boolean;
  posts: ResultsPost[];
  publishedLabels: Record<string, string>;
  summary: ResultsSummary;
  rubrics: ResultsRubric[];
  channels: ResultsChannel[];
  channelSizes: ChannelSize[];
  dailyLimit: number;
}) {
  const t = useT();
  const rubricOf = new Map(rubrics.map((r) => [r.id, r]));
  const channelOf = new Map(channels.map((c) => [c.id, c]));
  const newestFirst = [...posts].reverse();
  const missing = posts.filter((p) => p.captures === 0).length;
  const needsSize = isCurrentMonth && canEdit && channelSizes.some((c) => !c.loggedThisMonth);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {posts.length === 0 ? (
        <EmptyState
          title={isCurrentMonth ? t("Nothing published this month yet") : t("Nothing was published this month")}
          text={t("Publish a post, then log its numbers here. Postbrain tells you what works once {min} posts have results.", { min: MIN_POSTS })}
          action={
            <Button variant="outline" nativeButton={false} render={<Link href={`/projects/${projectId}/plan`} />}>
              {t("Open the plan")}
            </Button>
          }
        />
      ) : (
        <>
          <Summary summary={summary} rubricOf={rubricOf} />
          <WhatWorked projectId={projectId} month={month} withResults={summary.withResults} canEdit={canEdit} dailyLimit={dailyLimit} />
          <section aria-labelledby="posts-heading" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="posts-heading" className="font-heading text-base font-semibold">
                {t("Published posts")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {missing > 0 ? `${t("{count} without results", { count: missing })} · ` : ""}
                {canEdit ? t("Enter saves and moves to the next post") : t("Only owners and editors can log results")}
              </p>
            </div>
            <ul className="flex flex-col gap-3">
              {newestFirst.map((post) => (
                <LogRow
                  key={`${post.id}:${post.latest?.id ?? "none"}`}
                  projectId={projectId}
                  post={post}
                  publishedLabel={publishedLabels[post.id]}
                  rubric={post.rubricId ? (rubricOf.get(post.rubricId) ?? null) : null}
                  channel={post.channelId ? (channelOf.get(post.channelId) ?? null) : null}
                  canEdit={canEdit}
                  capturedLabel={post.latest ? formatBrandMoment(post.latest.captured_at) : null}
                />
              ))}
            </ul>
          </section>
        </>
      )}

      {channelSizes.length > 0 ? (
        <section aria-labelledby="sizes-heading" className="rounded-2xl border bg-card p-4">
          <h2 id="sizes-heading" className="font-heading text-base font-semibold">
            {t("Channel size")}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {needsSize
              ? t("Log each channel's subscribers once a month, so views can be compared with audience size.")
              : t("Views are compared with the channel size logged closest to this month.")}
          </p>
          <ul className="mt-2 flex flex-col divide-y">
            {channelSizes.map((size) => (
              <ChannelSizeRow key={size.channel.id} projectId={projectId} size={size} editable={canEdit && isCurrentMonth} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
