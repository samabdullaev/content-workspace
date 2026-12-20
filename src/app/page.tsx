import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

const description =
  "A content brain for founders who run several brands. Plan, draft and publish on-brand posts in English and Uzbek.";

// Link previews (Telegram, LinkedIn, X) read these.
export const metadata: Metadata = {
  description,
  alternates: { canonical: "/", languages: { en: "/", uz: "/uz" } },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Postbrain",
    title: "Postbrain: on-brand content, every time",
    description,
    locale: "en_US",
    images: [{ url: "/og/postbrain-en-2.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og/postbrain-en-2.png"] },
};

export default function Home() {
  return <LandingPage locale="en" />;
}
