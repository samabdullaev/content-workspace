import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SectionHeading } from "./section-heading";

const FAQ = [
  ["Do I need a Claude or ChatGPT account?", "No. The AI is included. Just sign up."],
  ["Does it write good Uzbek?", "It writes from your own posts and rules, and avoids the phrases that make text sound machine-made."],
  ["Which platforms can it post to?", "Telegram today, LinkedIn next. Instagram, YouTube and X get copy-ready text with the right specs."],
  ["I don't have a brand voice yet. Can I still use it?", "Yes. Answer a few questions and Postbrain drafts your voice. It sharpens with every edit you make."],
  ["Will it post without asking me?", "Never. Every post waits for your approval."],
  ["Can my team use it?", "Yes. Invite editors and reviewers to each brand."],
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-26 sm:px-6">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      <Accordion className="mx-auto grid max-w-3xl gap-2.5">
        {FAQ.map(([q, a]) => (
          <AccordionItem key={q} value={q} className="rounded-2xl border bg-card px-5">
            <AccordionTrigger className="text-[15px] font-semibold">{q}</AccordionTrigger>
            <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
