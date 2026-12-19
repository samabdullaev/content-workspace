import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "Postbrain",
  description:
    "Bir nechta brend yurituvchi asoschilar uchun kontent miyasi. Brendingiz ovozidagi postlarni oʻzbek va ingliz tillarida rejalashtiring, yozing va joylang.",
};

export default function UzbekHome() {
  return <LandingPage locale="uz" />;
}
