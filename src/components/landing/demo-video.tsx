import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";

/**
 * The product, shown right under the hero buttons: a 70-second real run on the live site (scripts/demo-video),
 * AI waits sped up and labelled. English on /, Uzbek on /uz. Plays muted on a loop, like a product screen;
 * the controls let a visitor pause, scrub or go full screen.
 */
export function HeroVideo({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <div id="demo" className="mx-auto mt-16 max-w-5xl scroll-mt-24 rounded-3xl border bg-[#eceae5] p-2.5 shadow-[0_20px_50px_rgba(17,17,17,0.08)]">
      <video
        className="aspect-[8/5] w-full rounded-2xl bg-black"
        aria-label={t("Watch it work in 70 seconds")}
        autoPlay
        muted
        loop
        playsInline
        controls
        preload="metadata"
        poster={`/demo/postbrain-demo-${locale}.jpg`}
      >
        <source src={`/demo/postbrain-demo-${locale}.mp4`} type="video/mp4" />
      </video>
    </div>
  );
}
