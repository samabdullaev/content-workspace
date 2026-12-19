import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";

export function FinalCta({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-18 sm:px-6">
      <div className="rounded-[28px] bg-[radial-gradient(70%_90%_at_50%_0%,#3a2218_0%,#111_70%)] px-8 py-16 text-center text-white">
        <h2 className="mx-auto max-w-2xl font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
          {t("Your next month of posts, planned tonight")}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-[#cfcbc4]">
          {t("Set up your first brand in about five minutes. Free while we're in beta.")}
        </p>
        <Button size="lg" variant="secondary" className="mt-7" nativeButton={false} render={<Link href="/login" />}>
          {t("Start free")} ↘
        </Button>
      </div>
    </section>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <footer className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t py-6 text-sm text-muted-foreground">
        <Logo className="text-foreground" />
        <div className="flex gap-6">
          <a href="#features">{t("Features")}</a>
          <a href="#pricing">{t("Pricing")}</a>
          <a href="#faq">{t("FAQ")}</a>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="bg-linear-to-b from-[#e3e0da] to-background bg-clip-text text-center font-heading text-[min(20vw,240px)] leading-[0.85] font-bold tracking-[-0.05em] text-transparent select-none"
      >
        Postbrain
      </div>
      <p className="pt-2 text-center text-[13px] text-muted-foreground">{t("Made in Tashkent, 2026")}</p>
    </footer>
  );
}
