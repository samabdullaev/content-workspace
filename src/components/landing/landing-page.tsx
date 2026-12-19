import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";
import { Compare } from "./compare";
import { DemoVideo } from "./demo-video";
import { Faq } from "./faq";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Pricing } from "./pricing";
import { FinalCta, SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";

// The landing page is static: the language comes from the route (/ is English, /uz is Uzbek), never a cookie.
export function LandingPage({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    // overflow-x-clip (not hidden) keeps the sticky navbar working.
    <main id="top" lang={locale} className="overflow-x-clip">
      <SiteNav locale={locale} />
      <div className="-mt-20 bg-[radial-gradient(60%_50%_at_50%_0%,#ffe1d2_0%,rgba(246,245,242,0)_100%)] pt-20">
        <Hero locale={locale} />
      </div>
      <section className="mx-auto max-w-6xl px-4 pb-24 text-center sm:px-6">
        <p className="mb-4 text-sm text-muted-foreground">{t("Built with our first brands")}</p>
        <div className="flex flex-wrap justify-center gap-x-12 gap-y-3 font-heading text-[22px] font-semibold text-[#a3a09a]">
          <span>UzTech</span>
          <span>Saydly</span>
          <span>StarsOl</span>
        </div>
      </section>
      <DemoVideo locale={locale} />
      <Features locale={locale} />
      <HowItWorks locale={locale} />
      <Compare locale={locale} />
      <Pricing locale={locale} />
      <Faq locale={locale} />
      <FinalCta locale={locale} />
      <SiteFooter locale={locale} />
    </main>
  );
}
