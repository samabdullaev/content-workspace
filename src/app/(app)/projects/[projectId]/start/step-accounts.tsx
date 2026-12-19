"use client";

import { useRouter } from "next/navigation";
import { ArrowRightIcon, PlusIcon, RefreshCwIcon, XIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { PlatformMark } from "@/components/app/platform-mark";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { HistoryRunView } from "@/lib/history/insights";
import { Field } from "../_setup/form-sheet";
import { startHistoryImport } from "./history-actions";
import { AccountIcon, LearnedCard, RunProgress, hasInsights, isActive, useHistoryRun } from "./history-panel";
import { telegramHandleKey } from "./step-brand";
import { ErrorLine, StepFrame, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

type PastePlatform = "instagram" | "linkedin" | "x";
const PASTE: { id: PastePlatform; label: string; placeholder: string }[] = [
  { id: "instagram", label: "Instagram", placeholder: "@yourbrand" },
  { id: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/company/yourbrand" },
  { id: "x", label: "X", placeholder: "@yourbrand" },
];
const MAX_PASTE = 5;

export function StepAccounts({ state }: { state: SetupState }) {
  const { projectId } = state;
  const { refresh } = useStartNav(projectId);
  const t = useT();
  const router = useRouter();
  // Reached from Channels → "Import history" (it isn't a setup step any more), so it returns there.
  const backToChannels = () => router.push(`/projects/${projectId}/channels`);
  const [run, setRun] = useHistoryRun(projectId, state.history.latest, () => refresh());
  const fallback = state.history.learned;
  const learned = hasInsights(run) ? run : hasInsights(fallback) ? fallback : null;
  const [formOpen, setFormOpen] = useState(!run);

  function started(next: HistoryRunView | null) {
    setFormOpen(false);
    if (next) setRun(next);
    else refresh();
  }

  return (
    <StepFrame
      step="accounts"
      title={t("Do you already post somewhere?")}
      description={t("Add your accounts and Postbrain reads your last 12 months of posts: what you post, how you write, and what gets the most views. Drafts then sound like you from day one.")}
      onSkip={run ? undefined : () => backToChannels()}
      actions={
        run && !formOpen ? (
          <>
            <Button type="button" onClick={() => backToChannels()} disabled={isActive(run)}>
              {t("Continue")}
              <ArrowRightIcon />
            </Button>
            {!isActive(run) ? (
              <Button type="button" variant="ghost" onClick={() => setFormOpen(true)}>
                <RefreshCwIcon /> {t("Add or re-read accounts")}
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={() => backToChannels()}>
                {t("Continue while it reads")}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {formOpen ? <AccountsForm state={state} onStarted={started} onCancel={run ? () => setFormOpen(false) : undefined} /> : null}
      {run && !formOpen ? <RunProgress run={run} /> : null}
      {learned && !formOpen && !isActive(run) ? <LearnedCard projectId={projectId} run={learned} savedSnippets={state.history.savedSnippets} /> : null}
    </StepFrame>
  );
}

function AccountsForm({ state, onStarted, onCancel }: { state: SetupState; onStarted: (run: HistoryRunView | null) => void; onCancel?: () => void }) {
  const { projectId } = state;
  const existing = (p: string) => state.channels.find((c) => c.platform === p && c.handle)?.handle ?? "";
  const [telegram, setTelegram] = useState(existing("telegram"));
  const [youtube, setYoutube] = useState(existing("youtube"));
  const [website, setWebsite] = useState("");
  const [profiles, setProfiles] = useState<Record<PastePlatform, string>>({ instagram: existing("instagram"), linkedin: existing("linkedin"), x: existing("x") });
  const [pasted, setPasted] = useState<Record<PastePlatform, string[]>>({ instagram: [], linkedin: [], x: [] });
  const [open, setOpen] = useState<Record<PastePlatform, boolean>>({
    instagram: Boolean(existing("instagram")),
    linkedin: Boolean(existing("linkedin")),
    x: Boolean(existing("x")),
  });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const t = useT();

  // Pre-fill the Telegram channel read in "About your brand" (kept in this tab's storage).
  useEffect(() => {
    if (telegram) return;
    const raw = window.sessionStorage.getItem(telegramHandleKey(projectId));
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { handle?: string };
      // Restoring from browser storage is a sync with an external system, so it belongs in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved.handle) setTelegram(saved.handle);
    } catch {
      // Unreadable storage: leave the field empty.
    }
    // Only on first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  function submit() {
    setError(undefined);
    startTransition(async () => {
      const res = await startHistoryImport(projectId, {
        telegram,
        youtube,
        website,
        ...profiles,
        pasted: {
          instagram: pasted.instagram.filter((p) => p.trim()),
          linkedin: pasted.linkedin.filter((p) => p.trim()),
          x: pasted.x.filter((p) => p.trim()),
        },
      });
      if (res.error) return setError(res.error);
      onStarted(res.run ?? null);
    });
  }

  const hasAny = [telegram, youtube, website, ...Object.values(profiles)].some((v) => v.trim()) || Object.values(pasted).some((l) => l.some((p) => p.trim()));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending) submit();
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t("Telegram channel")} htmlFor="acc-telegram" hint={t("Public channel. We read up to 12 months (600 posts).")}>
          <div className="flex items-center gap-2">
            <PlatformMark platform="telegram" size={22} />
            <Input id="acc-telegram" value={telegram} onChange={(e) => setTelegram(e.target.value)} maxLength={200} placeholder="@yourchannel" autoComplete="off" />
          </div>
        </Field>
        <Field label={t("YouTube channel")} htmlFor="acc-youtube" hint={t("youtube.com/@name or youtube.com/channel/UC…")}>
          <div className="flex items-center gap-2">
            <PlatformMark platform="youtube" size={22} />
            <Input id="acc-youtube" value={youtube} onChange={(e) => setYoutube(e.target.value)} maxLength={300} placeholder="youtube.com/@yourbrand" autoComplete="off" />
          </div>
        </Field>
        <Field label={t("Website")} htmlFor="acc-website" hint={t("We read the home and About pages to learn what you offer.")}>
          <div className="flex items-center gap-2">
            <AccountIcon platform="website" size={22} />
            <Input id="acc-website" value={website} onChange={(e) => setWebsite(e.target.value)} maxLength={300} placeholder="yourbrand.uz" autoComplete="off" inputMode="url" />
          </div>
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{t("Instagram, LinkedIn or X?")}</p>
          <p className="text-xs text-muted-foreground">
            {t("These platforms don't let apps read posts without their approval, so we can't import them. Paste 3–5 of your best posts instead and we'll learn from those.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {PASTE.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={open[p.id]}
              onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}
              className={open[p.id] ? "ring-1 ring-foreground/20" : undefined}
            >
              <PlatformMark platform={p.id} size={16} />
              {p.label}
            </Button>
          ))}
        </div>
        {PASTE.filter((p) => open[p.id]).map((p) => (
          <fieldset key={p.id} className="flex flex-col gap-3 rounded-xl border p-3">
            <legend className="px-1 text-sm font-medium">{p.label}</legend>
            <Field label={t("Handle or link")} htmlFor={`acc-${p.id}`} hint={t("Optional. Adds it to your channels.")}>
              <Input
                id={`acc-${p.id}`}
                value={profiles[p.id]}
                onChange={(e) => setProfiles((v) => ({ ...v, [p.id]: e.target.value }))}
                maxLength={200}
                placeholder={p.placeholder}
                autoComplete="off"
              />
            </Field>
            {pasted[p.id].map((text, n) => (
              <div key={n} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`acc-${p.id}-post-${n}`} className="text-sm">
                    {t("Post {number}", { number: n + 1 })}
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("Remove post {number}", { number: n + 1 })}
                    onClick={() => setPasted((v) => ({ ...v, [p.id]: v[p.id].filter((_, k) => k !== n) }))}
                  >
                    <XIcon />
                  </Button>
                </div>
                <Textarea
                  id={`acc-${p.id}-post-${n}`}
                  value={text}
                  onChange={(e) => setPasted((v) => ({ ...v, [p.id]: v[p.id].map((post, k) => (k === n ? e.target.value : post)) }))}
                  maxLength={4000}
                  className="min-h-24"
                  placeholder={t("Paste the full post text")}
                />
              </div>
            ))}
            {pasted[p.id].length < MAX_PASTE ? (
              <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setPasted((v) => ({ ...v, [p.id]: [...v[p.id], ""] }))}>
                <PlusIcon /> {pasted[p.id].length > 0 ? t("Paste another post") : t("Paste a post")}
              </Button>
            ) : null}
          </fieldset>
        ))}
      </div>

      <ErrorLine message={error} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending || !hasAny}>
          {pending ? t("Starting…") : t("Read my accounts")}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            {t("Cancel")}
          </Button>
        ) : null}
        <p className="text-xs text-muted-foreground">{t("Takes about a minute. Uses AI credits from your plan.")}</p>
      </div>
    </form>
  );
}
