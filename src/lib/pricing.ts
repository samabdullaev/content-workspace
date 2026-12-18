// Pricing hypothesis (docs/decisions.md, 19 Dec): anchored to SMMplanner/SmmBox (~$6–7/mo) in the CIS market.
export type Plan = {
  id: "free" | "creator" | "team";
  name: string;
  priceUsd: number;
  priceUzs: string | null;
  description: string;
  features: string[];
  cta: string;
  highlighted: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    priceUsd: 0,
    priceUzs: null,
    description: "Try Postbrain with one brand.",
    features: ["1 brand", "AI drafts with a daily limit", "Telegram publishing"],
    cta: "Start free",
    highlighted: false,
  },
  {
    id: "creator",
    name: "Creator",
    priceUsd: 9,
    priceUzs: "≈ 115 000 soʻm",
    description: "For founders running a personal brand, a startup and a community.",
    features: ["3 brands", "Unlimited drafts", "Campaigns for events and launches", "Use your brand brain from Claude"],
    cta: "Reserve founding price",
    highlighted: true,
  },
  {
    id: "team",
    name: "Team",
    priceUsd: 29,
    priceUzs: "≈ 370 000 soʻm",
    description: "For small teams and agencies.",
    features: ["10 brands", "Teammates and approvals", "Priority support"],
    cta: "Join the waitlist",
    highlighted: false,
  },
];
