"use client";

import { useMemo, useState } from "react";
import { AiMark, TelegramMark } from "@/components/brand/logo";
import type { Locale } from "@/lib/i18n/config";
import { makeT, type T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const STEP_MS = 5000;

const STEPS = [
  {
    title: "Teach it your brand",
    text: "Point it at your Telegram channel or website, or paste a few posts. Launching something new? Answer a few questions instead.",
  },
  {
    title: "Plan the month",
    text: "Pick your pillars, like meetup recaps, tips or launches, and how often they run. Postbrain suggests them for you.",
  },
  {
    title: "Draft, edit and approve",
    text: "Drop your raw notes and pick one of three drafts. Your edits become rules, so the next draft is closer.",
  },
  {
    title: "Publish",
    text: "Schedule to Telegram, or copy ready-made text for LinkedIn, Instagram, YouTube and X.",
  },
];

function BrandVisual({ t }: { t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="text-sm font-semibold">Kodchilar Hub · {t("Brand brain")}</div>
      {[
        ["Message", "Tashkent developers, learning AI together"],
        ["Tone", "Warm, humble, always “we”"],
        ["Audience", "Students, engineers, career switchers"],
      ].map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 rounded-xl border bg-card px-3.5 py-2.5 text-[13px]">
          <span className="text-muted-foreground">{t(k)}</span>
          <span className="text-right font-medium">{t(v)}</span>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {["Never: clickbait", "Never: “guarantee”", "Never: politics"].map((rule) => (
          <span key={rule} className="rounded-full bg-[#ffe9ee] px-2.5 py-1 text-xs text-[#a8264b]">
            {t(rule)}
          </span>
        ))}
      </div>
    </div>
  );
}

function PlanVisual({ t }: { t: T }) {
  const cells = ["#fff4d6", "#fff", "#e6f0ff", "#fff", "#efeafe", "#ffe9ee", "#fff", "#fff", "#e5f6ec", "#fff", "#fff4d6", "#fff", "#ffede5", "#fff", "#e6f0ff", "#fff", "#fff", "#efeafe", "#fff", "#fff4d6", "#fff"];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5 rounded-xl bg-[#efede9] px-3 py-2 text-[13px]">
        <AiMark />
        <span>
          <b>{t("5 new ideas")}</b> <span className="text-muted-foreground">{t("for December")}</span>
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((color, i) => (
          <span key={i} className="h-9 rounded-lg border border-[#eeece7]" style={{ background: color }} />
        ))}
      </div>
      <div className="flex gap-1.5 text-xs">
        <span className="rounded-full bg-[#fff4d6] px-2.5 py-1 text-[#7a5600]">{t("Recap")} ×4</span>
        <span className="rounded-full bg-[#e6f0ff] px-2.5 py-1 text-[#1f57b8]">{t("Events")} ×4</span>
        <span className="rounded-full bg-[#efeafe] px-2.5 py-1 text-[#5b3fc4]">{t("Article")} ×4</span>
      </div>
    </div>
  );
}

function DraftVisual({ t }: { t: T }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-3 gap-2 text-xs">
        <span className="rounded-xl border bg-card p-2.5 text-muted-foreground">{t("Typical")}</span>
        <span className="rounded-xl border-[1.5px] border-foreground bg-card p-2.5 font-medium">{t("Bold")} ✓</span>
        <span className="rounded-xl border bg-card p-2.5 text-muted-foreground">{t("Rare")}</span>
      </div>
      <p className="rounded-xl border bg-card p-3.5 text-[13.5px] leading-relaxed">
        40 kishi. 3 soat. Stullar yetmadi. Eng yaxshi savolni hech qachon kod yozmagan qatnashchi berdi.
      </p>
      <div className="rounded-xl border border-[#ffd3bf] bg-[#fff4ee] p-3 text-[13px]">
        <div className="text-xs font-semibold text-brand-ink">{t("New voice rule from your edit")}</div>
        <div className="mt-1 font-medium">{t("Never open with a greeting. Start with the number.")}</div>
      </div>
    </div>
  );
}

function PublishVisual({ t }: { t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-[#dce8f2] p-3.5">
        <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-3">
          <div className="text-[13px] font-semibold text-[#2481cc]">Kodchilar Hub</div>
          <p className="mt-1 text-[13.5px] leading-relaxed">40 kishi. 3 soat. Stullar yetmadi.</p>
          <div className="mt-1 text-right text-[11px] text-[#7d8d99]">10:00</div>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border bg-card px-3.5 py-2.5 text-[13px]">
        <TelegramMark />
        <span className="flex-1">
          <b>@kodchilarhub</b> <span className="text-muted-foreground">· {t("Mon 10:00")}</span>
        </span>
        <span className="rounded-full bg-[#e5f6ec] px-2.5 py-0.5 text-xs font-medium text-[#18794e]">✓ {t("Scheduled")}</span>
      </div>
    </div>
  );
}

const VISUALS = [BrandVisual, PlanVisual, DraftVisual, PublishVisual];

export function HowItWorks({ locale }: { locale: Locale }) {
  const t = useMemo(() => makeT(locale), [locale]);
  const [active, setActive] = useState(0);
  const Visual = VISUALS[active];

  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading
        eyebrow={t("How it works")}
        title={t("From scattered notes to a month of posts")}
        description={t("No blank prompt box. You bring what actually happened. Postbrain turns it into posts that sound like you.")}
      />
      <div className="group grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
        <ol className="flex flex-col gap-2">
          {STEPS.map((step, i) => {
            const isActive = i === active;
            return (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "relative flex w-full gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-colors",
                    isActive ? "bg-card" : "border-transparent hover:bg-card/60",
                  )}
                >
                  <span className={cn("font-heading text-[15px] font-semibold", isActive ? "text-brand" : "text-muted-foreground")}>
                    0{i + 1}
                  </span>
                  <span className="flex-1">
                    <span className={cn("block font-heading text-lg font-semibold", !isActive && "text-muted-foreground")}>{t(step.title)}</span>
                    <span
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none",
                        isActive ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block pt-1.5 text-[15px] leading-relaxed text-muted-foreground">{t(step.text)}</span>
                      </span>
                    </span>
                  </span>
                  {isActive ? (
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-border">
                      {/* The bar's animation end advances the step: hover pauses it, reduced motion removes it. */}
                      <span
                        key={active}
                        onAnimationEnd={() => setActive((active + 1) % STEPS.length)}
                        className="block h-full origin-left bg-brand motion-safe:animate-[step-progress_linear_forwards] group-hover:[animation-play-state:paused] motion-reduce:hidden"
                        style={{ animationDuration: `${STEP_MS}ms` }}
                      />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="rounded-3xl border bg-[#eceae5] p-2.5">
          <div
            key={active}
            className="min-h-80 rounded-2xl border bg-panel p-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300"
          >
            <Visual t={t} />
          </div>
        </div>
      </div>
    </section>
  );
}
