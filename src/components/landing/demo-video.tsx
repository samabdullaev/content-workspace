import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";

/**
 * The 70-second demo: a real run on the live site (scripts/demo-video), AI waits sped up and labelled.
 * English on /, Uzbek on /uz. Plays only when asked (no autoplay, no sound track).
 */
export function DemoVideo({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <section id="demo" className="mx-auto max-w-5xl scroll-mt-24 px-4 pb-24 sm:px-6">
      <div className="mb-6 text-center">
        <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{t("Watch it work in 70 seconds")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          {t("A real run, nothing staged: a new brand, its first post, a rule learned from one edit, the month planned. The AI waits are sped up.")}
        </p>
      </div>
      <div className="overflow-hidden rounded-3xl border bg-[#eceae5] p-2.5 shadow-[0_20px_50px_rgba(17,17,17,0.08)]">
        <video
          className="aspect-[8/5] w-full rounded-2xl bg-black"
          controls
          preload="metadata"
          playsInline
          poster={`/demo/postbrain-demo-${locale}.jpg`}
        >
          <source src={`/demo/postbrain-demo-${locale}.mp4`} type="video/mp4" />
        </video>
      </div>
    </section>
  );
}
