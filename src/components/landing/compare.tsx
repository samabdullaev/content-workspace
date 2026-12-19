import type { Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";
import { SectionHeading } from "./section-heading";

const ROWS = [
  ["Remembers your brand", "Paste it in every time", "After weeks of briefing", "Always, and learns from edits"],
  ["Plans your month", "No", "Yes", "Yes, from your pillars"],
  ["Uzbek that sounds human", "Hit and miss", "Yes", "Yes, with your own rules"],
  ["Publishes for you", "No", "Yes", "Yes, to Telegram"],
  ["Cost", "About $20 a month", "$300+ a month", "From $0"],
];

export function Compare({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-26 sm:px-6">
      <SectionHeading eyebrow={t("Compare")} title={t("Why not just ChatGPT?")} />
      <div className="overflow-x-auto rounded-[20px] border bg-card">
        <table className="w-full min-w-[640px] border-collapse text-[15px]">
          <thead>
            <tr className="text-left">
              <th className="px-5 py-4" scope="col"><span className="sr-only">{t("Feature")}</span></th>
              <th className="px-5 py-4 font-semibold" scope="col">{t("ChatGPT or Claude")}</th>
              <th className="px-5 py-4 font-semibold" scope="col">{t("Hiring an SMM")}</th>
              <th className="bg-[#fff4ee] px-5 py-4 font-semibold" scope="col">Postbrain</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([feature, chat, smm, us]) => (
              <tr key={feature} className="border-t">
                <th scope="row" className="px-5 py-3.5 text-left font-medium">{t(feature)}</th>
                <td className="px-5 py-3.5 text-muted-foreground">{t(chat)}</td>
                <td className="px-5 py-3.5 text-muted-foreground">{t(smm)}</td>
                <td className="bg-[#fff4ee] px-5 py-3.5 font-medium">{t(us)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
