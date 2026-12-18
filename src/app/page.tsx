import { Compare } from "@/components/landing/compare";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Pricing } from "@/components/landing/pricing";
import { FinalCta, SiteFooter } from "@/components/landing/site-footer";
import { SiteNav } from "@/components/landing/site-nav";

export default function Home() {
  return (
    <main className="overflow-hidden">
      <div className="bg-[radial-gradient(60%_50%_at_50%_0%,#ffe1d2_0%,rgba(246,245,242,0)_100%)]">
        <SiteNav />
        <Hero />
      </div>
      <section className="mx-auto max-w-6xl px-4 pb-24 text-center sm:px-6">
        <p className="mb-4 text-sm text-muted-foreground">Built with our first brands</p>
        <div className="flex flex-wrap justify-center gap-x-12 gap-y-3 font-heading text-[22px] font-semibold text-[#a3a09a]">
          <span>UzTech</span>
          <span>Saydly</span>
          <span>StarsOl</span>
        </div>
      </section>
      <Features />
      <HowItWorks />
      <Compare />
      <Pricing />
      <Faq />
      <FinalCta />
      <SiteFooter />
    </main>
  );
}
