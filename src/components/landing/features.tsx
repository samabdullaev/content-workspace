import { TelegramMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

function Tile({ title, text, className, children }: { title: string; text: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-5 rounded-[22px] border bg-card p-6", className)}>
      <div>
        <h3 className="font-heading text-xl font-semibold">{title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{text}</p>
      </div>
      <div className="mt-auto rounded-2xl border border-[#eeece7] bg-background p-4">{children}</div>
    </div>
  );
}

const CALENDAR = ["#fff4d6", "#fff", "#e6f0ff", "#fff", "#efeafe", "#ffe9ee", "#fff", "#fff", "#e5f6ec", "#fff", "#fff4d6", "#fff", "#ffede5", "#fff"];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading
        eyebrow="Features"
        title="One workspace for every brand you run"
        description="Your personal brand, your startup and your community. Each with its own voice, plan and channels."
      />
      <div className="grid gap-4 md:grid-cols-6">
        <Tile className="md:col-span-2" title="Brand brain" text="Mission, audience, tone and the things you never say. Every draft reads it first.">
          <dl className="flex flex-col gap-2 text-[13px]">
            {[
              ["Tone", "Warm, humble, “we”"],
              ["Never", "Clickbait, “guarantee”"],
              ["Language", "Oʻzbek · English"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Tile>
        <Tile className="md:col-span-2" title="A month, planned" text="Set your rubrics once. Postbrain proposes the month and you accept what you like.">
          <div aria-hidden="true" className="grid grid-cols-7 gap-1">
            {CALENDAR.map((color, i) => (
              <span key={i} className="h-5 rounded-[5px] border border-[#eeece7]" style={{ background: color }} />
            ))}
          </div>
        </Tile>
        <Tile className="md:col-span-2" title="Three drafts, not one" text="Typical, bold and rare, side by side. Your taste picks, so nobody else gets your post.">
          <div className="flex gap-1.5 text-xs">
            <span className="flex-1 rounded-lg border bg-card p-2">Typical</span>
            <span className="flex-1 rounded-lg bg-foreground p-2 text-white">Bold ✓</span>
            <span className="flex-1 rounded-lg border bg-card p-2">Rare</span>
          </div>
        </Tile>
        <Tile
          className="md:col-span-3"
          title="Learns from every edit"
          text="Change a line and Postbrain asks if it should become a rule. One click, and every future draft follows it."
        >
          <p className="text-[13.5px] leading-relaxed">
            <s className="text-muted-foreground">Assalomu alaykum, aziz obunachilar!</s>
            <br />
            <b>40 kishi keldi.</b>{" "}
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-ink">New rule saved</span>
          </p>
        </Tile>
        <Tile
          className="md:col-span-3"
          title="Publishes to Telegram"
          text="Approve and schedule. LinkedIn, Instagram, YouTube and X get copy-ready text with the right specs."
        >
          <div className="flex items-center gap-2.5 text-[13px]">
            <TelegramMark />
            <span className="flex-1">
              <b>@UzTechUK</b>
              <br />
              <span className="text-muted-foreground">Scheduled for Mon 10:00</span>
            </span>
            <span className="rounded-full bg-[#e5f6ec] px-2.5 py-0.5 text-xs font-medium text-[#18794e]">✓ Approved</span>
          </div>
        </Tile>
      </div>
    </section>
  );
}
