import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

const description =
  "Bir nechta brend yurituvchi asoschilar uchun kontent miyasi. Brendingiz ovozidagi postlarni oʻzbek va ingliz tillarida rejalashtiring, yozing va joylang.";

// Link previews (Telegram, LinkedIn, X) read these.
export const metadata: Metadata = {
  title: "Postbrain",
  description,
  alternates: { canonical: "/uz", languages: { en: "/", uz: "/uz" } },
  openGraph: {
    type: "website",
    url: "/uz",
    siteName: "Postbrain",
    title: "Postbrain: kontent brendingiz ovozida, har doim",
    description,
    locale: "uz_UZ",
    images: [{ url: "/og/postbrain-uz-2.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og/postbrain-uz-2.png"] },
};

export default function UzbekHome() {
  return <LandingPage locale="uz" />;
}
