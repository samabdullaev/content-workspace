"use client";

import { brandDateTimeToIso, DateTimePicker } from "@/components/app/controls/date-time-picker";
import Link from "next/link";
import { useState, useTransition } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { findAiPhrases } from "@/lib/ai/style";
import { LANGUAGE_LABELS, PLATFORMS, RUBRIC_COLOR_STYLES, RULE_KIND_STYLES, STATUS_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { cancelSchedule, chooseOption, draftOptions, publishNow, resolveRule, saveAndLearn, schedulePost, updateItem } from "./actions";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];
export type EditorItem = Pick<
  Tables["content_items"]["Row"],
  "id" | "title" | "raw_input" | "body" | "language" | "status" | "planned_for" | "scheduled_at" | "check_text" | "check_media" | "check_design"
>;
type Option = Pick<Tables["draft_options"]["Row"], "id" | "label" | "body" | "chosen">;
type Rule = Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text" | "evidence">;
type Rubric = Pick<Tables["rubrics"]["Row"], "name" | "color"> | null;
type Channel = Pick<Tables["channels"]["Row"], "name" | "handle" | "platform" | "external_id"> | null;

const OPTION_LABELS: Record<Enums["option_label"], string> = { typical: "Typical", bold: "Bold", rare: "Rare" };

function CharRing({ used, max }: { used: number; max: number }) {
  const ratio = Math.min(used / max, 1);
  const r = 8;
  const c = 2 * Math.PI * r;
  const color = ratio >= 0.95 ? "#c2362b" : ratio >= 0.8 ? "#d98a00" : "#a3a09a";
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" title={`${used} of ${max} characters`}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r={r} fill="none" stroke="#e7e5e0" strokeWidth="2.5" />
        <circle
          cx="10"
          cy="10"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          transform="rotate(-90 10 10)"
        />
      </svg>
      {max - used}
    </span>
  );
}

function Checks({ body, platform }: { body: string; platform: Enums["platform"] }) {
  const max = PLATFORMS[platform].maxChars;
  const phrases = findAiPhrases(body);
  const slots = body.match(/\[[^\]\n]{1,40}\]/g) ?? [];
  const rows = [
    { label: "Length", ok: body.length <= max, value: `${body.length} / ${max}` },
    { label: "AI-sounding phrases", ok: phrases.length === 0, value: phrases.length ? phrases.join(", ") : "None" },
    { label: "Empty slots to fill", ok: slots.length === 0, value: slots.length ? slots.join(" ") : "None" },
  ];
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex justify-between gap-3">
          <span className="text-muted-foreground">{row.label}</span>
          <span className={cn("text-right", row.ok ? "text-[#18794e]" : "text-[#b23d0c]")}>
            {row.value} {row.ok ? "✓" : "!"}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ItemEditor({
  projectId,
  item,
  options,
  proposedRules,
  rubric,
  channel,
}: {
  projectId: string;
  item: EditorItem;
  options: Option[];
  proposedRules: Rule[];
  rubric: Rubric;
  channel: Channel;
}) {
  const [notes, setNotes] = useState(item.raw_input ?? "");
  const [body, setBody] = useState(item.body ?? "");
  const [title, setTitle] = useState(item.title);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [postUrl, setPostUrl] = useState<string>();
  const [when, setWhen] = useState<string | null>(() => (item.planned_for ? brandDateTimeToIso(item.planned_for, "10:00") : null));
  const [action, setAction] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const platform = channel?.platform ?? "telegram";
  const status = STATUS_STYLES[item.status];

  function run(
    name: string,
    fn: () => Promise<{ error?: string; proposed?: number; url?: string }>,
    onDone?: (r: { proposed?: number; url?: string }) => void,
  ) {
    setError(undefined);
    setMessage(undefined);
    setAction(name);
    startTransition(async () => {
      const result = await fn();
      setAction(null);
      if (result.error) setError(result.error);
      else onDone?.(result);
    });
  }

  const busy = action !== null;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Link href={`/projects/${projectId}/plan`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to plan
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {rubric ? (
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase", RUBRIC_COLOR_STYLES[rubric.color].className)}>{rubric.name}</span>
          ) : null}
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", status.className)}>
            {status.symbol} {status.label}
          </span>
        </div>
        <Input
          aria-label="Post title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title !== item.title && run("title", () => updateItem(projectId, item.id, { title }))}
          className="h-auto border-transparent bg-transparent px-0 font-heading text-2xl font-semibold md:text-2xl tracking-tight shadow-none focus-visible:border-input focus-visible:bg-card focus-visible:px-2"
          maxLength={200}
        />

        <section className="rounded-2xl border bg-card p-4">
          <label htmlFor="notes" className="text-sm font-semibold">
            Your raw notes
          </label>
          <p className="text-xs text-muted-foreground">What actually happened: facts, numbers, quotes, links. Postbrain writes from these.</p>
          <Textarea id="notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-2" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button disabled={busy} onClick={() => run("draft", () => draftOptions(projectId, item.id, notes))}>
              {action === "draft" ? "Writing 3 drafts…" : options.length ? "Write 3 new drafts" : "Write 3 drafts"}
            </Button>
            {action === "draft" ? (
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <AiMark className="size-6 motion-safe:animate-pulse" /> Reading your brand brain, rules and recent posts…
              </span>
            ) : null}
          </div>
        </section>

        {options.length > 0 ? (
          <div className="grid gap-3 lg:grid-cols-3">
            {options.map((option) => (
              <div
                key={option.id}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border bg-card p-4",
                  option.chosen && "border-[1.5px] border-foreground shadow-[0_10px_24px_rgba(17,17,17,0.10)]",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{OPTION_LABELS[option.label]}</span>
                  {option.chosen ? <span className="ml-auto rounded-full bg-foreground px-2 py-0.5 text-xs text-white">Picked ✓</span> : null}
                </div>
                <p className="max-h-72 overflow-y-auto text-sm leading-relaxed whitespace-pre-line">{option.body}</p>
                <span className="mt-auto text-xs text-muted-foreground">{option.body.length} characters</span>
                {!option.chosen ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => run("choose", () => chooseOption(projectId, item.id, option.id), () => setBody(option.body))}
                  >
                    Use this one
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}

        {proposedRules.length > 0 ? (
          <section className="flex flex-col gap-2">
            {proposedRules.map((rule) => (
              <div key={rule.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ffd3bf] bg-[#fff4ee] p-4">
                <AiMark />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-brand-ink">New voice rule from your edit</div>
                  <div className="mt-0.5 text-sm">
                    <span className={cn("mr-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", RULE_KIND_STYLES[rule.kind].className)}>
                      {RULE_KIND_STYLES[rule.kind].label}
                    </span>
                    <b>{rule.text}</b>
                  </div>
                  {rule.evidence ? <div className="mt-1 text-xs text-muted-foreground">Because you changed: {rule.evidence}</div> : null}
                </div>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run("rule", () => resolveRule(projectId, item.id, rule.id, false))}>
                  Dismiss
                </Button>
                <Button size="sm" disabled={busy} onClick={() => run("rule", () => resolveRule(projectId, item.id, rule.id, true))}>
                  Save rule
                </Button>
              </div>
            ))}
          </section>
        ) : null}

        {options.some((o) => o.chosen) || body ? (
          <section className="rounded-2xl border bg-card p-4">
            <label htmlFor="body" className="text-sm font-semibold">
              Final post
            </label>
            <p className="text-xs text-muted-foreground">Edit freely. When you save, Postbrain looks at what you changed and suggests rules for next time.</p>
            <Textarea id="body" rows={10} value={body} onChange={(e) => setBody(e.target.value)} className="mt-2 font-[inherit] leading-relaxed" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                disabled={busy}
                onClick={() =>
                  run("save", () => saveAndLearn(projectId, item.id, body), (r) =>
                    setMessage(r.proposed ? `Saved. ${r.proposed} new rule${r.proposed > 1 ? "s" : ""} to review above.` : "Saved."),
                  )
                }
              >
                {action === "save" ? "Saving and learning…" : "Save"}
              </Button>
              <Button
                variant="outline"
                disabled={busy || !body}
                onClick={() => run("status", () => updateItem(projectId, item.id, { status: "in_review" }))}
              >
                Send for review
              </Button>
              <Button
                variant="outline"
                disabled={busy || !body}
                onClick={() => run("status", () => updateItem(projectId, item.id, { status: "approved", check_text: true }))}
              >
                Approve
              </Button>
              {item.status === "approved" && channel?.platform === "telegram" ? (
                <Button
                  className="ml-auto"
                  disabled={busy || !channel.external_id}
                  title={channel.external_id ? undefined : "Connect the Telegram channel on the Channels page first"}
                  onClick={() => run("publish", () => publishNow(projectId, item.id), (r) => setPostUrl(r.url))}
                >
                  {action === "publish" ? "Publishing…" : "Publish to Telegram"}
                </Button>
              ) : null}
              {item.status === "approved" && channel?.platform === "telegram" && channel.external_id ? (
                <span className="flex basis-full flex-wrap items-center gap-2 border-t pt-3">
                  <span className="text-sm text-muted-foreground">Or schedule for</span>
                  <DateTimePicker defaultDate={item.planned_for ?? ""} onChange={setWhen} />
                  <Button
                    variant="outline"
                    disabled={busy || !when}
                    onClick={() => run("schedule", () => schedulePost(projectId, item.id, when!))}
                  >
                    {action === "schedule" ? "Scheduling…" : "Schedule"}
                  </Button>
                </span>
              ) : null}
              {item.status === "scheduled" && item.scheduled_at ? (
                <span className="flex basis-full items-center gap-3 rounded-xl bg-[#e6f0ff] px-3 py-2 text-sm text-[#1f57b8]">
                  ◕ Scheduled for{" "}
                  {new Date(item.scheduled_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  <Button variant="ghost" size="sm" className="ml-auto" disabled={busy} onClick={() => run("cancel", () => cancelSchedule(projectId, item.id))}>
                    Cancel
                  </Button>
                </span>
              ) : null}
              {message ? <span className="text-sm text-muted-foreground">{message}</span> : null}
              {postUrl || item.status === "published" ? (
                <span className="basis-full text-sm font-medium text-[#18794e]">
                  ✓ Published{postUrl ? <> · <a href={postUrl} target="_blank" rel="noreferrer" className="underline">View on Telegram</a></> : null}
                </span>
              ) : null}
            </div>
          </section>
        ) : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-5">
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-2 text-sm font-semibold">Details</h2>
          <dl className="flex flex-col divide-y text-sm">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Channel</dt>
              <dd>{channel ? `${PLATFORMS[channel.platform].label} · ${channel.handle ?? channel.name}` : "Not set"}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Language</dt>
              <dd>{LANGUAGE_LABELS[item.language]}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Planned for</dt>
              <dd>{item.planned_for ?? "No date"}</dd>
            </div>
          </dl>
          <h3 className="mt-3 mb-2 text-sm font-semibold">Production</h3>
          {(
            [
              ["check_text", "Text"],
              ["check_media", "Photos or video"],
              ["check_design", "Design"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="flex items-center gap-2 py-1 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-foreground"
                defaultChecked={item[field]}
                onChange={(e) => run("check", () => updateItem(projectId, item.id, { [field]: e.target.checked }))}
              />
              {label}
            </label>
          ))}
        </section>
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 flex items-center justify-between text-sm font-semibold">
            {PLATFORMS[platform].label} preview
            <CharRing used={body.length} max={PLATFORMS[platform].maxChars} />
          </h2>
          <div className="rounded-2xl bg-[#dce8f2] p-3">
            <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-3">
              <div className="text-[13px] font-semibold text-[#2481cc]">{channel?.name ?? "Your channel"}</div>
              <p className="mt-1 text-[13.5px] leading-relaxed whitespace-pre-line">{body || "Your post will appear here."}</p>
            </div>
          </div>
          <h3 className="mt-4 mb-2 text-sm font-semibold">Checks</h3>
          <Checks body={body} platform={platform} />
        </section>
      </aside>
    </div>
  );
}
