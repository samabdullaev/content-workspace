"use client";

import {
  ArrowRightIcon,
  GlobeIcon,
  MessageCircleQuestionIcon,
  PencilIcon,
  RocketIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { TelegramMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/app/controls/select-field";
import { LANGUAGE_LABELS, RULE_KIND_STYLES } from "@/lib/constants";
import { Constants, type Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { onboardBrand, reviewOnboardingRules } from "../brain/actions";
import { isGuess, stripGuess } from "../brain/fields";
import { SCRATCH_QUESTIONS } from "@/lib/onboarding-questions";
import { ensureFirstChannel, readTelegramChannel, readWebsite } from "./actions";
import { prefetchPillars } from "./pillar-prefetch";
import { ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

type Mode = "telegram" | "website" | "paste" | "questions";
type Language = Database["public"]["Enums"]["content_language"];

const LANGUAGE_OPTIONS = Constants.public.Enums.content_language.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] }));

/** A first guess from the browser; the founder confirms or changes it right there. */
function browserLanguage(): Language {
  if (typeof navigator === "undefined") return "en";
  const tag = (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase();
  if (tag.startsWith("uz")) return tag.includes("cyrl") ? "uz_cyrl" : "uz";
  if (tag.startsWith("ru")) return "ru";
  return "en";
}

// Remembered until "Looks right", which creates the brand's Telegram channel with this handle.
export function telegramHandleKey(projectId: string) {
  return `postbrain:start:telegram:${projectId}`;
}

export function StepBrand({ state }: { state: SetupState }) {
  return state.brand.onboarded ? (
    <BrandSummary state={state} />
  ) : (
    <BrandInput state={state} />
  );
}

function BrandInput({ state }: { state: SetupState }) {
  const { projectId } = state;
  const { refresh } = useStartNav(projectId);
  const t = useT();
  // First question: is this a new brand (six questions) or one that already posts (read its posts)?
  const [mode, setMode] = useState<Mode | null>(null);
  const [language, setLanguage] = useState<Language>(browserLanguage);
  const [handle, setHandle] = useState("");
  const [site, setSite] = useState("");
  const [siteRead, setSiteRead] = useState(false);
  const [found, setFound] = useState<{ title: string; count: number } | null>(
    null,
  );
  const [posts, setPosts] = useState("");
  const [about, setAbout] = useState("");
  const [answers, setAnswers] = useState<string[]>(() =>
    SCRATCH_QUESTIONS.map(() => ""),
  );
  const [error, setError] = useState<string>();
  const [reading, startReading] = useTransition();
  const [building, startBuilding] = useTransition();
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!building) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [building]);

  function read() {
    setError(undefined);
    startReading(async () => {
      const result = await readTelegramChannel(projectId, handle);
      if (result.error || !result.preview)
        return setError(result.error ?? t("Couldn't read that channel."));
      const { preview } = result;
      setPosts(preview.posts.join("\n\n"));
      setAbout([preview.title, preview.description].filter(Boolean).join("\n"));
      setFound({
        title: preview.title || `@${preview.handle}`,
        count: preview.posts.length,
      });
      window.sessionStorage.setItem(
        telegramHandleKey(projectId),
        JSON.stringify({ handle: `@${preview.handle}`, title: preview.title }),
      );
    });
  }

  function readSite() {
    setError(undefined);
    startReading(async () => {
      const result = await readWebsite(projectId, site);
      if (result.error || !result.about) return setError(result.error ?? t("Couldn't read that website."));
      setAbout(result.about);
      setSiteRead(true);
    });
  }

  function build() {
    setError(undefined);
    const fd = new FormData();
    fd.set("language", language);
    if (mode === "questions") {
      fd.set("path", "scratch");
      answers.forEach((answer, i) => fd.set(`q${i}`, answer));
    } else {
      fd.set("path", "import");
      fd.set("about", about);
      fd.set("posts", posts);
    }
    setStartedAt(Date.now());
    setNow(Date.now());
    startBuilding(async () => {
      const result = await onboardBrand(projectId, {}, fd);
      if (result.error) return setError(result.error);
      refresh();
    });
  }

  const answered = answers.filter((a) => a.trim()).length;
  const canBuild =
    mode === null
      ? false
      : mode === "questions"
        ? answered >= 3
        : posts.trim().length + about.trim().length >= 80;
  const existing = mode === "telegram" || mode === "website" || mode === "paste";
  const showMaterial =
    mode === "paste" || (mode === "telegram" && found !== null) || (mode === "website" && siteRead);
  const elapsed = startedAt
    ? Math.max(0, Math.round((now - startedAt) / 1000))
    : 0;

  return (
    <StepFrame
      step="brand"
      title={t("About your brand")}
      description={t("Postbrain drafts your voice, audience and first rules from this. You check them next.")}
      actions={
        <>
          <Button
            type="button"
            onClick={build}
            disabled={!canBuild || building || reading}
          >
            {building ? t("Building your brand brain…") : t("Build brand brain")}
          </Button>
          {building ? (
            <Thinking
              text={
                mode === "questions"
                  ? elapsed >= 10
                    ? t("Reading your answers… {seconds}s · up to a minute", { seconds: elapsed })
                    : t("Reading your answers…")
                  : elapsed >= 10
                    ? t("Reading your posts… {seconds}s · up to a minute", { seconds: elapsed })
                    : t("Reading your posts…")
              }
            />
          ) : !canBuild ? (
            <span className="text-sm text-muted-foreground">
              {mode === null
                ? t("Choose one above.")
                : mode === "telegram"
                ? t("Read a channel first.")
                : mode === "website"
                ? t("Read the website first.")
                : mode === "questions"
                  ? t("Answer at least 3 questions ({answered}/3).", { answered })
                  : t("Paste a few posts or a short description.")}
            </span>
          ) : null}
        </>
      }
    >
      <div
        role="radiogroup"
        aria-label={t("Is this brand new, or does it already post?")}
        className="grid gap-2 sm:grid-cols-2"
      >
        <ModeButton
          checked={mode === "questions"}
          onClick={() => setMode("questions")}
          disabled={building}
        >
          <RocketIcon className="size-4" />
          <span>
            {t("Launching something new")}
            <span className="block text-xs font-normal text-muted-foreground">
              {t("No posts yet. Answer a few questions.")}
            </span>
          </span>
        </ModeButton>
        <ModeButton
          checked={existing}
          onClick={() => setMode("telegram")}
          disabled={building}
        >
          <MessageCircleQuestionIcon className="size-4" />
          <span>
            {t("It already posts")}
            <span className="block text-xs font-normal text-muted-foreground">
              {t("Postbrain learns from your posts.")}
            </span>
          </span>
        </ModeButton>
      </div>

      {existing ? (
        <div
          role="radiogroup"
          aria-label={t("Where should Postbrain read your posts?")}
          className="flex flex-wrap gap-2"
        >
          <ModeButton
            checked={mode === "telegram"}
            onClick={() => setMode("telegram")}
            disabled={building}
          >
            <TelegramMark className="size-5" /> {t("From a Telegram channel")}
          </ModeButton>
          <ModeButton
            checked={mode === "website"}
            onClick={() => setMode("website")}
            disabled={building}
          >
            <GlobeIcon className="size-4" /> {t("From a website")}
          </ModeButton>
          <ModeButton
            checked={mode === "paste"}
            onClick={() => setMode("paste")}
            disabled={building}
          >
            <PencilIcon className="size-4" /> {t("Paste posts or text")}
          </ModeButton>
        </div>
      ) : null}

      {mode !== null ? (
        <div className="flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="start-language">{t("Language you post in")}</Label>
          <SelectField
            id="start-language"
            options={LANGUAGE_OPTIONS}
            value={language}
            onValueChange={(v) => v && setLanguage(v as Language)}
            disabled={building}
          />
        </div>
      ) : null}

      {mode === "questions" ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {t("Six short questions. Plain words are best; answer at least three and skip what you're unsure about.")}
          </p>
          {SCRATCH_QUESTIONS.map((q, i) => (
            <div key={q.question} className="flex flex-col gap-1.5">
              <Label htmlFor={`start-q${i}`}>
                <span className="mr-1.5 text-muted-foreground tabular-nums">
                  {i + 1}.
                </span>
                {t(q.question)}
              </Label>
              <Textarea
                id={`start-q${i}`}
                value={answers[i]}
                onChange={(e) =>
                  setAnswers((prev) =>
                    prev.map((a, j) => (j === i ? e.target.value : a)),
                  )
                }
                maxLength={2000}
                placeholder={t(q.hint)}
                className="min-h-16"
                disabled={building}
              />
            </div>
          ))}
        </div>
      ) : null}

      {mode === "website" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="start-site">{t("Website")}</Label>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (site.trim() && !reading) readSite();
            }}
          >
            <Input
              id="start-site"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              maxLength={300}
              placeholder="yourbrand.uz"
              autoComplete="off"
              inputMode="url"
              className="sm:flex-1"
              disabled={building}
            />
            <Button type="submit" variant="outline" disabled={!site.trim() || reading || building}>
              {reading ? t("Reading…") : t("Read website")}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {t("Postbrain reads the home and About pages, nothing else. Takes up to a minute.")}
          </p>
          {reading ? <Thinking text={t("Reading the website…")} /> : null}
          {siteRead ? (
            <p role="status" className="mt-1 rounded-xl bg-[#e5f6ec] px-3 py-2 text-sm text-[#18794e]">
              {t("Read the website. Check what it found below, add a few posts if you have them, then build.")}
            </p>
          ) : null}
        </div>
      ) : null}

      {mode === "telegram" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="start-handle">{t("Public channel")}</Label>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (handle.trim() && !reading) read();
            }}
          >
            <Input
              id="start-handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              maxLength={200}
              placeholder={t("@yourchannel or t.me/yourchannel")}
              autoComplete="off"
              className="sm:flex-1"
              disabled={building}
            />
            <Button
              type="submit"
              variant="outline"
              disabled={!handle.trim() || reading || building}
            >
              {reading ? t("Reading…") : t("Read posts")}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {t("Postbrain reads the channel's public preview on t.me. Nothing is posted.")}
          </p>
          {found ? (
            <p
              role="status"
              className="mt-1 rounded-xl bg-[#e5f6ec] px-3 py-2 text-sm text-[#18794e]"
            >
              {t(found.count === 1 ? "Found {count} recent post from {title}. Check it below, then build." : "Found {count} recent posts from {title}. Check them below, then build.", { count: found.count, title: found.title })}
            </p>
          ) : null}
        </div>
      ) : null}

      <ErrorLine message={error} />

      {showMaterial ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="start-posts">{t("Posts")}</Label>
            <p className="-mt-0.5 text-xs text-muted-foreground">
              {t("5–10 posts, separated by a blank line. Remove any that don't sound like you.")}
            </p>
            <Textarea
              id="start-posts"
              value={posts}
              onChange={(e) => setPosts(e.target.value)}
              maxLength={30_000}
              placeholder={t("First post…\n\nSecond post…")}
              className="max-h-[40dvh] min-h-40"
              disabled={building}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="start-about">
              {t("About the brand")}{" "}
              <span className="font-normal text-muted-foreground">
                {t("(bio, website text, channel description)")}
              </span>
            </Label>
            <Textarea
              id="start-about"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              maxLength={30_000}
              placeholder={t("What you do, for whom, and anything people should know.")}
              className="min-h-20"
              disabled={building}
            />
          </div>
        </div>
      ) : null}
    </StepFrame>
  );
}

function ModeButton({
  checked,
  onClick,
  disabled,
  children,
}: {
  checked: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
        checked
          ? "border-foreground/40 bg-background ring-1 ring-foreground/20"
          : "hover:border-foreground/25",
      )}
    >
      {children}
    </button>
  );
}

function BrandSummary({ state }: { state: SetupState }) {
  const { projectId, brand } = state;
  const { go } = useStartNav(projectId);
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const rules =
    brand.proposedRules.length > 0 ? brand.proposedRules : brand.activeRules;
  const shown = rules.slice(0, 3);

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      if (brand.proposedRules.length > 0) {
        // Keeps every rule Postbrain proposed; they can be paused or deleted on Brand brain anytime.
        const result = await reviewOnboardingRules(
          projectId,
          brand.proposedRules.map((r) => r.id),
        );
        if (result.error) return setError(result.error);
      }
      const saved = window.sessionStorage.getItem(telegramHandleKey(projectId));
      let handle: string | undefined;
      try {
        handle = saved ? (JSON.parse(saved) as { handle?: string }).handle : undefined;
      } catch {
        handle = undefined;
      }
      // The brand's Telegram channel is created here (no Channels step); its past posts are read in the background.
      const channel = await ensureFirstChannel(projectId, handle);
      if (channel.error) return setError(channel.error);
      window.sessionStorage.removeItem(telegramHandleKey(projectId));
      // Start the slow pillar suggestions now (after the quick saves: Next runs server actions one at a time),
      // so they're on their way while the Pillars step loads.
      prefetchPillars(projectId);
      go("pillars");
    });
  }

  return (
    <StepFrame
      step="brand"
      title={t("Here's how Postbrain sees your brand")}
      description={t("A first draft. If something's off, fix it in Brand brain; every draft follows what's there.")}
      actions={
        <>
          <Button type="button" onClick={confirm} disabled={pending}>
            {pending ? t("Saving…") : t("Looks right")}
            <ArrowRightIcon />
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/projects/${projectId}/brain`} />}
          >
            {t("Edit in Brand brain")}
          </Button>
        </>
      }
    >
      <dl className="grid gap-3 md:grid-cols-2">
        <SummaryRow label={t("Voice")} value={brand.character} />
        <SummaryRow label={t("Audience")} value={brand.audience} />
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">
          {t("Rules every draft follows")}
          {rules.length > shown.length ? (
            <span className="font-normal text-muted-foreground">
              {" "}
              · {t("{count} more in Brand brain", { count: rules.length - shown.length })}
            </span>
          ) : null}
        </h3>
        {shown.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {shown.map((rule) => (
              <li
                key={rule.id}
                className="flex items-start gap-2 rounded-xl border bg-panel px-3 py-2 text-sm"
              >
                <span
                  className={cn(
                    "mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                    RULE_KIND_STYLES[rule.kind].className,
                  )}
                >
                  {t(RULE_KIND_STYLES[rule.kind].label)}
                </span>
                <span className="min-w-0 break-words">{rule.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("No rules yet. Postbrain learns them from your edits.")}
          </p>
        )}
      </div>
      <ErrorLine message={error} />
    </StepFrame>
  );
}

function SummaryRow({ label, value }: { label: string; value: string | null }) {
  const t = useT();
  const guess = isGuess(value);
  const text = value ? (guess ? stripGuess(value) : value) : null;
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-panel p-3">
      <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {label}
        {guess ? (
          <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] text-brand-ink">
            {t("Guess")}
          </span>
        ) : null}
      </dt>
      <dd
        className={cn(
          "line-clamp-5 text-sm break-words whitespace-pre-line",
          !text && "text-muted-foreground",
        )}
      >
        {text || t("Not set yet")}
      </dd>
    </div>
  );
}
