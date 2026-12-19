"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SCRATCH_QUESTIONS } from "@/lib/onboarding-questions";
import { cn } from "@/lib/utils";
import { onboardBrand, type ActionState } from "./actions";

type Path = "import" | "scratch";
type Answers = { path: Path; about: string; posts: string; answers: string[]; step: number };

const EMPTY: Answers = { path: "import", about: "", posts: "", answers: SCRATCH_QUESTIONS.map(() => ""), step: 0 };
const ENOUGH_WORDS = 300;
const MIN_ANSWERS = 3;

const PATHS: { value: Path; title: string; text: string }[] = [
  { value: "import", title: "I already post", text: "Paste a few posts. Postbrain reads your voice from them." },
  { value: "scratch", title: "Starting from zero", text: "Answer six short questions. No posts needed." },
];

function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function countPosts(text: string) {
  return text.split(/\n\s*\n/).filter((p) => p.trim()).length;
}

// Inputs are controlled and mirrored to sessionStorage, so an error or a refresh never wipes them.
function useStoredAnswers(projectId: string) {
  const key = `postbrain:onboarding:${projectId}`;
  const [data, setData] = useState<Answers>(EMPTY);
  const loaded = useRef(false);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(key);
    if (raw) {
      try {
        const saved = JSON.parse(raw) as Partial<Answers>;
        // Restoring from browser storage is a sync with an external system, so it belongs in an effect.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData({ ...EMPTY, ...saved, answers: SCRATCH_QUESTIONS.map((_, i) => saved.answers?.[i] ?? "") });
      } catch {
        window.sessionStorage.removeItem(key);
      }
    }
    loaded.current = true;
  }, [key]);

  useEffect(() => {
    if (loaded.current) window.sessionStorage.setItem(key, JSON.stringify(data));
  }, [key, data]);

  return [data, setData, () => window.sessionStorage.removeItem(key)] as const;
}

export function BrandOnboarding({ projectId }: { projectId: string }) {
  const t = useT();
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(onboardBrand.bind(null, projectId), {});
  const [data, setData, clearStored] = useStoredAnswers(projectId);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (state.ok) clearStored();
  }, [state.ok, clearStored]);

  useEffect(() => {
    if (!pending) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [pending]);

  const update = (patch: Partial<Answers>) => setData((d) => ({ ...d, ...patch }));
  const answered = data.answers.filter((a) => a.trim()).length;
  const words = countWords(data.posts) + countWords(data.about);
  const posts = countPosts(data.posts);
  const canBuild = data.path === "import" ? data.posts.trim().length + data.about.trim().length >= 80 : answered >= MIN_ANSWERS;

  function build() {
    if (pending) return;
    const fd = new FormData();
    fd.set("path", data.path);
    if (data.path === "import") {
      fd.set("about", data.about);
      fd.set("posts", data.posts);
    } else {
      data.answers.forEach((a, i) => fd.set(`q${i}`, a));
    }
    setStartedAt(Date.now());
    setNow(Date.now());
    startTransition(() => dispatch(fd));
  }

  const elapsed = startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0;
  const reading =
    data.path === "import"
      ? data.about.trim()
        ? t(posts === 1 ? "Reading {count} post and your bio…" : "Reading {count} posts and your bio…", { count: posts })
        : t(posts === 1 ? "Reading {count} post…" : "Reading {count} posts…", { count: posts })
      : t("Reading your {count} answers…", { count: answered });

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-semibold">{t("Teach Postbrain this brand")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("About two minutes. Postbrain drafts the brain; you review and edit everything after.")}</p>
        </div>

        <PathPicker value={data.path} onChange={(path) => update({ path })} disabled={pending} />

        {data.path === "import" ? (
          <ImportStep data={data} update={update} posts={posts} words={words} />
        ) : (
          <ScratchStep data={data} update={update} onFinish={() => canBuild && build()} />
        )}

        {state.error && !pending ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            <span className="mr-auto">{state.error} {t("Your answers are still here.")}</span>
            {data.path === "scratch" ? (
              <Button type="button" size="sm" variant="outline" onClick={() => update({ step: 0 })}>
                {t("Edit answers")}
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          <Button type="button" onClick={build} disabled={pending || !canBuild}>
            {pending ? t("Building your brand brain…") : state.error ? t("Try again") : t("Build brand brain")}
          </Button>
          {pending ? (
            <span role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <AiMark className="size-6 motion-safe:animate-pulse" />
              {reading}
              {elapsed >= 10 ? <span className="tabular-nums">{t("{seconds}s · up to a minute", { seconds: elapsed })}</span> : null}
            </span>
          ) : !canBuild ? (
            <span className="text-sm text-muted-foreground">
              {data.path === "import"
                ? t("Paste a few posts or a short description first.")
                : t("Answer at least {min} questions ({answered}/{min}).", { min: MIN_ANSWERS, answered })}
            </span>
          ) : null}
        </div>
      </section>

      <BrainPreview data={data} posts={posts} words={words} />
    </div>
  );
}

function PathPicker({ value, onChange, disabled }: { value: Path; onChange: (p: Path) => void; disabled: boolean }) {
  const t = useT();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: React.KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const next = PATHS[(PATHS.findIndex((p) => p.value === value) + 1) % PATHS.length];
    onChange(next.value);
    refs.current[PATHS.indexOf(next)]?.focus();
  }
  return (
    <div role="radiogroup" aria-label={t("How do you want to start?")} className="grid gap-2 sm:grid-cols-2" onKeyDown={onKeyDown}>
      {PATHS.map((p, i) => {
        const checked = p.value === value;
        return (
          <button
            key={p.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(p.value)}
            className={cn(
              "flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
              checked ? "border-foreground/40 bg-background ring-1 ring-foreground/20" : "hover:border-foreground/20",
            )}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn("flex size-4 items-center justify-center rounded-full border", checked && "border-foreground")}
              >
                {checked ? <span className="size-2 rounded-full bg-foreground" /> : null}
              </span>
              <span className="text-sm font-semibold">{t(p.title)}</span>
              <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">{t("~2 min")}</span>
            </span>
            <span className="pl-6 text-xs text-muted-foreground">{t(p.text)}</span>
          </button>
        );
      })}
    </div>
  );
}

function ImportStep({ data, update, posts, words }: { data: Answers; update: (p: Partial<Answers>) => void; posts: number; words: number }) {
  const t = useT();
  const enough = words >= ENOUGH_WORDS;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="posts">{t("Your posts")}</Label>
        <p className="-mt-0.5 text-xs text-muted-foreground">{t("5–10 posts you're proud of, separated by a blank line. Uzbek, English or Russian.")}</p>
        <Textarea
          id="posts"
          value={data.posts}
          onChange={(e) => update({ posts: e.target.value })}
          maxLength={30_000}
          placeholder={t("First post…\n\nSecond post…")}
          className="max-h-[50dvh] min-h-48"
        />
        <div className="flex items-center gap-2 text-xs">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className={cn("h-full rounded-full transition-all", enough ? "bg-[#18794e]" : "bg-brand")}
              style={{ width: `${Math.min(100, (words / ENOUGH_WORDS) * 100)}%` }}
            />
          </div>
          <span className={enough ? "text-[#18794e]" : "text-muted-foreground"}>
            {t(posts === 1 ? "{count} post" : "{count} posts", { count: posts })} · {t("~{words} words", { words })} ·{" "}
            {enough ? t("enough") : t("aim for {target}+", { target: ENOUGH_WORDS })}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="about">
          {t("About the brand")} <span className="font-normal text-muted-foreground">{t("(optional with enough posts)")}</span>
        </Label>
        <Textarea
          id="about"
          value={data.about}
          onChange={(e) => update({ about: e.target.value })}
          maxLength={30_000}
          placeholder={t("Your bio, website text or channel description.")}
          className="min-h-20"
        />
      </div>
    </div>
  );
}

function ScratchStep({ data, update, onFinish }: { data: Answers; update: (p: Partial<Answers>) => void; onFinish: () => void }) {
  const t = useT();
  const step = Math.min(data.step, SCRATCH_QUESTIONS.length - 1);
  const q = SCRATCH_QUESTIONS[step];
  const last = step === SCRATCH_QUESTIONS.length - 1;
  const go = (to: number) => update({ step: Math.max(0, Math.min(SCRATCH_QUESTIONS.length - 1, to)) });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1.5" aria-label={t("Question {number} of {total}", { number: step + 1, total: SCRATCH_QUESTIONS.length })}>
        {SCRATCH_QUESTIONS.map((sq, i) => (
          <button
            key={sq.question}
            type="button"
            aria-label={t(data.answers[i].trim() ? "Question {number}, answered" : "Question {number}", { number: i + 1 })}
            aria-current={i === step ? "step" : undefined}
            onClick={() => go(i)}
            className="flex h-6 items-center"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-all",
                i === step ? "w-6 bg-foreground" : data.answers[i].trim() ? "w-3 bg-foreground/50" : "w-3 bg-foreground/15",
              )}
            />
          </button>
        ))}
        <span className="ml-2 text-xs text-muted-foreground tabular-nums">
          {step + 1} / {SCRATCH_QUESTIONS.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`q${step}`} className="font-heading text-lg leading-snug font-semibold sm:text-xl">
          {t(q.question)}
        </Label>
        <p className="text-sm text-muted-foreground">{t(q.hint)}</p>
        <Textarea
          key={step}
          id={`q${step}`}
          autoFocus
          value={data.answers[step]}
          maxLength={2000}
          onChange={(e) => update({ answers: data.answers.map((a, i) => (i === step ? e.target.value : a)) })}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (last) onFinish();
              else go(step + 1);
            }
          }}
          className="min-h-24 text-base"
        />
        <p className="text-xs text-muted-foreground">{t("Enter to continue · Shift + Enter for a new line")}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => go(step - 1)} disabled={step === 0}>
          <ArrowLeftIcon />
          {t("Back")}
        </Button>
        {!last ? (
          <>
            <Button type="button" variant="link" size="sm" className="ml-auto text-muted-foreground" onClick={() => go(step + 1)}>
              {t("Skip")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => go(step + 1)}>
              {t("Next")}
              <ArrowRightIcon />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function BrainPreview({ data, posts, words }: { data: Answers; posts: number; words: number }) {
  const t = useT();
  const rows =
    data.path === "import"
      ? [
          {
            label: t("Voice samples"),
            value: posts ? `${t(posts === 1 ? "{count} post" : "{count} posts", { count: posts })} · ${t("~{words} words", { words })}` : "",
          },
          { label: t("About"), value: data.about.trim() },
        ]
      : SCRATCH_QUESTIONS.map((q, i) => ({ label: t(q.previewLabel), value: data.answers[i].trim(), current: i === data.step }));
  const filled = rows.filter((r) => r.value).length;

  return (
    <aside aria-label={t("Brain preview")} className="rounded-2xl border bg-panel p-4 sm:p-5 lg:sticky lg:top-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-semibold">{t("Brain preview")}</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filled}/{rows.length}
        </span>
      </div>
      <dl className="mt-3 flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className={cn(
              "rounded-xl border bg-card p-3 transition-colors",
              !row.value && "border-dashed bg-transparent",
              "current" in row && row.current && "ring-1 ring-foreground/20",
            )}
          >
            <dt className="text-xs font-medium text-muted-foreground">{row.label}</dt>
            <dd className={cn("mt-0.5 line-clamp-3 text-sm break-words", !row.value && "text-muted-foreground/70")}>{row.value || t("Not yet")}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
        {t("From this, Postbrain drafts your voice, audience, brand platform and a first set of rules. Anything it isn't sure about is marked as a guess.")}
      </p>
    </aside>
  );
}
