import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const STEPS = [
  {
    title: "Teach it your brand",
    text: "Paste your website and a few past posts. Starting from zero? Answer six questions and pick the voice that feels like you.",
  },
  {
    title: "Plan the month",
    text: "Choose your rubrics, like meetup recaps, tips or launches, and how often they run. Accept the ideas you like.",
  },
  {
    title: "Draft, edit and approve",
    text: "Drop your raw notes and pick one of three drafts. Your edits become rules, so the next draft is closer.",
  },
  { title: "Publish", text: "Schedule to Telegram, or copy ready-made text for LinkedIn, Instagram, YouTube and X." },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 pb-26 sm:px-6">
      <div className="flex flex-wrap gap-12">
        <div className="flex-[1_1_360px]">
          <SectionHeading
            align="left"
            eyebrow="How it works"
            title="From scattered notes to a month of posts"
            description="No blank prompt box. You bring what actually happened. Postbrain turns it into posts that sound like you."
          />
        </div>
        <ol className="flex flex-[1_1_480px] flex-col">
          {STEPS.map((step, i) => (
            <li key={step.title} className={cn("flex gap-4 border-l-2 py-5 pl-5", i === 0 ? "border-brand" : "border-border")}>
              <span className="font-heading text-[15px] font-semibold text-brand">0{i + 1}</span>
              <div>
                <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
