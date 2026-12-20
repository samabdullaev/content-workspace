"use client";

import { Volume2Icon, VolumeXIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";

/**
 * The product, shown right under the hero buttons: a ~65-second real run on the live site (scripts/demo-video),
 * AI waits sped up and labelled, with a music bed (Mixkit "Motivating Mornings", free license). English on /,
 * Uzbek on /uz. Browsers only autoplay muted, so it starts muted on a loop and the corner button turns the
 * sound on; the native controls (pause, scrub, full screen, volume) stay in sync with it.
 */
export function HeroVideo({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  function toggleSound() {
    const el = video.current;
    if (!el) return;
    el.muted = !el.muted;
    // Turning the sound on starts the video over and plays it, so the music begins with the story.
    if (!el.muted) {
      el.currentTime = 0;
      void el.play();
    }
  }

  return (
    <div id="demo" className="relative mx-auto mt-16 max-w-5xl scroll-mt-24 rounded-3xl border bg-[#eceae5] p-2.5 shadow-[0_20px_50px_rgba(17,17,17,0.08)]">
      <video
        ref={video}
        className="aspect-[8/5] w-full rounded-2xl bg-black"
        aria-label={t("Watch it work in 70 seconds")}
        autoPlay
        muted
        loop
        playsInline
        controls
        preload="metadata"
        poster={`/demo/postbrain-demo-${locale}.jpg`}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      >
        <source src={`/demo/postbrain-demo-${locale}.mp4`} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={!muted}
        className="absolute top-4 right-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-foreground/80 px-2.5 py-1.5 text-xs font-medium sm:top-5 sm:right-5 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm text-white backdrop-blur transition hover:bg-foreground"
      >
        {muted ? <VolumeXIcon className="size-3.5 sm:size-4" /> : <Volume2Icon className="size-3.5 sm:size-4" />}
        {muted ? t("Sound on") : t("Sound off")}
      </button>
    </div>
  );
}
