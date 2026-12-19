"use client";

import { Loader2Icon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/components/i18n/i18n-provider";
import { PLATFORMS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { logResults } from "./actions";
import { formatCount, formatPercent, METRIC_KEYS, METRIC_LABELS, type MetricKey, type ResultsChannel, type ResultsPost, type ResultsRubric } from "./stats";

/** "1 240", "1,240" → 1240. Empty → null. Anything else → NaN (shown as an error). */
export function parseCount(raw: string): number | null {
  const clean = raw.replace(/[\s,_']/g, "");
  if (clean === "") return null;
  return /^\d{1,10}$/.test(clean) ? Number(clean) : Number.NaN;
}

function fromLatest(post: ResultsPost) {
  return Object.fromEntries(METRIC_KEYS.map((k) => [k, post.latest?.[k] == null ? "" : String(post.latest[k])])) as Record<MetricKey, string>;
}

/** Moves focus to the first field of the next post, so a month can be logged without the mouse. */
function focusNextRow(from: HTMLElement | null) {
  const rows = [...document.querySelectorAll<HTMLInputElement>("[data-results-first]")];
  const index = rows.findIndex((el) => from?.contains(el));
  rows[index + 1]?.focus();
}

export function LogRow({
  projectId,
  post,
  publishedLabel,
  rubric,
  channel,
  canEdit,
  capturedLabel,
}: {
  projectId: string;
  post: ResultsPost;
  publishedLabel: string;
  rubric: ResultsRubric | null;
  channel: ResultsChannel | null;
  canEdit: boolean;
  capturedLabel: string | null;
}) {
  const t = useT();
  const [values, setValues] = useState(() => fromLatest(post));
  const [felt, setFelt] = useState<boolean | null>(post.latest?.felt_right ?? null);
  const [note, setNote] = useState(post.latest?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const initial = fromLatest(post);
  const dirty =
    METRIC_KEYS.some((k) => values[k].trim() !== initial[k]) ||
    felt !== (post.latest?.felt_right ?? null) ||
    note.trim() !== (post.latest?.note ?? "");
  const invalid = METRIC_KEYS.filter((k) => Number.isNaN(parseCount(values[k])));

  function submit(event: React.SyntheticEvent) {
    event.preventDefault();
    if (pending) return;
    if (!dirty) {
      focusNextRow(formRef.current);
      return;
    }
    if (invalid.length) {
      setError(t("Numbers only: {fields}.", { fields: invalid.map((k) => t(METRIC_LABELS[k])).join(", ") }));
      return;
    }
    setError(null);
    const input = {
      ...(Object.fromEntries(METRIC_KEYS.map((k) => [k, parseCount(values[k])])) as Record<MetricKey, number | null>),
      felt_right: felt,
      note: note.trim() || null,
    };
    const form = formRef.current;
    startTransition(async () => {
      const res = await logResults(projectId, post.id, input);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      focusNextRow(form);
    });
  }

  const rubricDot = rubric ? RUBRIC_COLOR_STYLES[rubric.color].bar : undefined;

  return (
    <li className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1">
          <Link
            href={`/projects/${projectId}/items/${post.id}`}
            className="font-medium break-words underline-offset-4 hover:underline focus-visible:underline"
          >
            {post.title}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>{publishedLabel}</span>
            {rubric ? (
              <span className="inline-flex items-center gap-1">
                <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: rubricDot }} />
                {rubric.name}
              </span>
            ) : (
              <span>{t("No pillar")}</span>
            )}
            {channel ? <span>{`${channel.name} · ${PLATFORMS[channel.platform].label}`}</span> : null}
          </p>
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {post.captures === 0 ? (
            <span className="rounded-full bg-[#ffede5] px-2 py-0.5 font-medium text-[#b23d0c]">{t("No results yet")}</span>
          ) : (
            <>
              {post.reach !== null ? <span className="mr-2 font-medium text-foreground">{t("{percent} of subscribers", { percent: formatPercent(post.reach) })}</span> : null}
              {t(post.captures === 1 ? "{count} capture" : "{count} captures", { count: post.captures })}
              {capturedLabel ? ` · ${t("last {date}", { date: capturedLabel })}` : ""}
              {post.latest?.source === "telegram_preview" ? (
                <span title={t("Autopilot read these from the channel's public preview. Telegram rounds counters, so they're approximate.")}>
                  {` · ${t("auto from Telegram, approximate")}`}
                </span>
              ) : null}
            </>
          )}
        </p>
      </div>

      {canEdit ? (
        <form
          ref={formRef}
          onSubmit={submit}
          // Enter in any field saves (and moves on), even when nothing changed and Save is disabled.
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) submit(e);
          }}
          className="flex flex-col gap-2" aria-label={t("Log results for {title}", { title: post.title })}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {METRIC_KEYS.map((k, i) => (
              <label key={k} className="flex min-w-0 flex-col gap-1">
                <span className="text-[11px] font-medium text-muted-foreground">{t(METRIC_LABELS[k])}</span>
                <Input
                  data-results-first={i === 0 ? "" : undefined}
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder="–"
                  value={values[k]}
                  aria-invalid={invalid.includes(k) || undefined}
                  onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                  className="h-9 text-right font-mono tabular-nums"
                />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={t("Felt right?")} className="flex gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t("Felt right")}
                aria-pressed={felt === true}
                onClick={() => setFelt((f) => (f === true ? null : true))}
                className={cn(felt === true && "border-[#18794e]/40 bg-[#e5f6ec] text-[#18794e] hover:bg-[#e5f6ec]")}
              >
                <ThumbsUpIcon />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t("Felt off")}
                aria-pressed={felt === false}
                onClick={() => setFelt((f) => (f === false ? null : false))}
                className={cn(felt === false && "border-[#a8264b]/40 bg-[#ffe9ee] text-[#a8264b] hover:bg-[#ffe9ee]")}
              >
                <ThumbsDownIcon />
              </Button>
            </div>
            <Input
              aria-label={t("Note")}
              placeholder={t("Note (optional): what happened?")}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-8 min-w-0 flex-1 basis-48"
            />
            <Button type="submit" size="sm" disabled={pending || !dirty} className="min-w-20">
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              {pending ? t("Saving…") : post.captures ? t("Update") : t("Save")}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}
        </form>
      ) : post.latest ? (
        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {METRIC_KEYS.map((k) => (
            <div key={k} className="flex flex-col">
              <dt className="text-[11px] font-medium text-muted-foreground">{t(METRIC_LABELS[k])}</dt>
              <dd className="font-mono text-sm tabular-nums">{post.latest![k] == null ? "–" : formatCount(post.latest![k]!)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}
