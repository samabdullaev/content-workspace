import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AiMark, TelegramMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { STATUS_STYLES } from "@/lib/constants";
import type { Locale } from "@/lib/i18n/config";
import { makeT, type T } from "@/lib/i18n/translate";
import { createAnonClient } from "@/lib/supabase/anon";
import { cn } from "@/lib/utils";

function Check({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-[#3a3935]">
      <span aria-hidden="true" className="flex size-[18px] items-center justify-center rounded-full bg-brand-soft">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ff5a1f" strokeWidth="3" strokeLinecap="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
      {children}
    </span>
  );
}

function FloatCard({ className, children, wide = false }: { className: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute hidden rounded-2xl border bg-card p-3.5 text-left shadow-[0_20px_50px_rgba(17,17,17,0.08)]",
        // Cards beside the headline need a wide screen; the lower ones fit from xl.
        wide ? "min-[1440px]:block" : "xl:block",
        className,
      )}
    >
      {children}
    </div>
  );
}

async function SignupCount({ locale }: { locale: Locale }) {
  // The count changes with every sign-up, so it is read per request, not at build time.
  await connection();
  const supabase = createAnonClient();
  const { data, error } = await supabase.rpc("signup_count");
  if (error) {
    // The count is decorative: log the failure and render the page without it.
    console.error("signup_count failed:", error.message);
    return null;
  }
  // Below 10 the number reads as weak social proof, so it stays hidden.
  if (data < 10) return null;
  return <> · {makeT(locale)("{count} founders already signed up", { count: data })}</>;
}

const BOARD = [
  { status: "idea", rubric: "TECH EVENTS", rubricClass: "bg-[#e6f0ff] text-[#1f57b8]", title: "Week 51 tech events", date: "Dec 21" },
  { status: "drafting", rubric: "TOOLS", rubricClass: "bg-[#e5f6ec] text-[#18794e]", title: "Bunker generator: how it works", date: "Dec 22" },
  { status: "in_review", rubric: "ARTICLE", rubricClass: "bg-[#efeafe] text-[#5b3fc4]", title: "Claude Code in Uzbek, part 3", date: "Dec 22" },
  { status: "scheduled", rubric: "RECAP", rubricClass: "bg-[#fff4d6] text-[#7a5600]", title: "AI agents night: what we learned", date: "Mon 10:00" },
] as const;

function ProductShot({ t }: { t: T }) {
  return (
    <div className="mx-auto mt-16 max-w-5xl rounded-3xl border bg-[#eceae5] p-2.5">
      <div className="flex overflow-hidden rounded-2xl bg-frame text-left">
        <div className="hidden w-44 shrink-0 flex-col gap-1 p-3 text-[13px] sm:flex">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-br from-[#ffb547] to-brand font-bold text-white">U</span>
            <b>UzTech</b>
          </div>
          {["Calendar", "Campaigns", "Results", "Brain", "Pillars"].map((item) => (
            <span key={item} className={cn("rounded-lg px-2 py-1.5", item === "Calendar" ? "bg-white font-semibold" : "text-[#3a3935]")}>
              {t(item)}
            </span>
          ))}
        </div>
        <div className="m-2.5 flex min-w-0 flex-1 flex-col gap-3.5 rounded-xl border bg-panel p-4 sm:ml-0">
          <div className="font-heading text-lg font-semibold">{t("December plan")}</div>
          <div className="flex items-center gap-2.5 rounded-lg bg-[#efede9] px-2.5 py-2 text-[13px]">
            <AiMark />
            <span>
              <b>{t("5 new ideas")}</b> <span className="text-muted-foreground">{t("from your pillars")}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {BOARD.map((card) => {
              const status = STATUS_STYLES[card.status];
              return (
                <div key={card.title} className="flex min-w-0 flex-col gap-2">
                  <span className={cn("self-start rounded-full px-2.5 py-0.5 text-xs font-medium", status.className)}>
                    {status.symbol} {t(status.label)}
                  </span>
                  <div className="flex flex-col gap-1.5 rounded-lg border bg-card p-2.5">
                    <span className={cn("self-start rounded-full px-2 py-0.5 text-[11px] font-medium", card.rubricClass)}>{card.rubric}</span>
                    <span className="text-[12.5px] font-semibold">{card.title}</span>
                    <span className="text-[11px] text-muted-foreground">{t(card.date)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <section className="relative mx-auto max-w-6xl px-4 pt-20 pb-24 text-center sm:px-6">
      <FloatCard wide className="top-32 -left-16 w-56">
        <div className="flex items-center gap-2">
          <TelegramMark />
          <div>
            <div className="text-[13px] font-semibold">UzTech UK</div>
            <div className="text-[11.5px] text-muted-foreground">{t("Posted · Mon 10:00")}</div>
          </div>
        </div>
        <p className="mt-2.5 text-[13px] leading-snug">40 kishi. 3 soat. Stullar yetmadi.</p>
      </FloatCard>
      <FloatCard wide className="top-28 -right-16 w-56">
        <div className="flex items-center gap-2 text-xs font-semibold text-brand-ink">
          <AiMark />
          {t("New voice rule")}
        </div>
        <p className="mt-2.5 mb-3 text-[13.5px] leading-snug font-medium">{t("Never open with a greeting. Start with the number.")}</p>
        <div className="flex gap-1.5 text-xs">
          <span className="flex-1 rounded-lg bg-foreground py-1.5 text-center text-white">{t("Save rule")}</span>
          <span className="flex-1 rounded-lg border py-1.5 text-center">{t("Dismiss")}</span>
        </div>
      </FloatCard>
      <FloatCard className="top-[21rem] left-10 w-48">
        <div className="text-xs text-muted-foreground">{t("December")}</div>
        <div className="font-heading text-2xl font-semibold">{t("{count} posts", { count: 18 })}</div>
        <div className="mt-2 flex flex-wrap gap-1">
          <span className="rounded-full bg-[#fff4d6] px-2 py-0.5 text-[11px] text-[#7a5600]">{t("Recap")} ×4</span>
          <span className="rounded-full bg-[#e6f0ff] px-2 py-0.5 text-[11px] text-[#1f57b8]">{t("Events")} ×4</span>
        </div>
      </FloatCard>
      <FloatCard className="top-[21rem] right-10 w-48">
        <div className="text-xs text-muted-foreground">{t("{count} drafts ready", { count: 3 })}</div>
        <div className="mt-2 flex flex-col gap-1 text-[12.5px]">
          <span className="rounded-md bg-background px-2 py-1">{t("Typical")}</span>
          <span className="rounded-md bg-foreground px-2 py-1 text-white">{t("Bold")} ✓</span>
          <span className="rounded-md bg-background px-2 py-1">{t("Rare")}</span>
        </div>
      </FloatCard>

      <span className="inline-flex items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-[13px] text-[#3a3935]">
        <span className="rounded-full bg-foreground px-2 py-0.5 text-xs text-white">{t("New")}</span>
        {t("Writes in English and Oʻzbekcha")}
      </span>
      <h1 className="mx-auto mt-5 max-w-3xl font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
        {t("Content that sounds like your brand,")}{" "}
        <span className="relative inline-block whitespace-nowrap">
          <span className="relative z-10 rounded-2xl bg-foreground px-3.5 text-white">{t("every time")}</span>
          <svg aria-hidden="true" viewBox="0 0 220 18" preserveAspectRatio="none" className="absolute -bottom-4 left-2 h-4 w-[calc(100%-1rem)] text-brand">
            <path d="M3 12 C 50 3, 100 16, 150 7 S 205 5, 217 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </span>
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        {t("Postbrain plans your month, drafts each post in your brand's voice and learns from every edit you make. Then it publishes to Telegram.")}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-4">
        <Check>{t("Learns from your edits")}</Check>
        <Check>{t("English and Uzbek")}</Check>
        <Check>{t("Posts to Telegram")}</Check>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-2.5">
        <Button size="lg" nativeButton={false} render={<Link href="/login" />}>
          {t("Start free")} ↘
        </Button>
        <Button size="lg" variant="outline" nativeButton={false} render={<a href="#demo" />}>
          {t("See how it works")}
        </Button>
      </div>
      <p className="mt-3.5 text-[13px] text-muted-foreground">
        {t("Free during beta. No card needed")}
        <Suspense fallback={null}>
          <SignupCount locale={locale} />
        </Suspense>
        .
      </p>
      <ProductShot t={t} />
    </section>
  );
}
