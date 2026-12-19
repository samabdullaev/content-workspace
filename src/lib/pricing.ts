import { autopilotLabel, type PlanId } from "@/lib/credits";

// Founder-approved pricing (docs/decisions.md, 20 Dec). Prices and marketing copy live here; limits
// (credits, brands, Autopilot cadence) live in the database (public.plans) and are passed in.
export type Plan = {
  id: PlanId;
  name: string;
  priceUsd: number;
  priceUzs: string | null;
  description: string;
  /** Features beyond the limits, shown after them. */
  extras: string[];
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
    extras: ["Telegram publishing"],
    cta: "Start free",
    highlighted: false,
  },
  {
    id: "creator",
    name: "Creator",
    priceUsd: 9,
    priceUzs: "≈ 115 000 soʻm",
    description: "For founders running a personal brand, a startup and a community.",
    extras: ["Campaigns for events and launches", "Telegram publishing"],
    cta: "Start free during beta",
    highlighted: true,
  },
  {
    id: "team",
    name: "Team",
    priceUsd: 29,
    priceUzs: "≈ 370 000 soʻm",
    description: "For small teams and agencies.",
    extras: ["Team & client review", "Priority support"],
    cta: "Join the waitlist",
    highlighted: false,
  },
];

export type PlanLimitsView = { monthlyCredits: number; maxBrands: number; autopilotEveryDays: number | null };

/** The plan's feature list: limits from the database first, then the copy above. */
export function planFeatures(plan: Plan, limits: PlanLimitsView): string[] {
  return [
    `${limits.maxBrands} brand${limits.maxBrands === 1 ? "" : "s"}`,
    `${limits.monthlyCredits.toLocaleString("en-US")} built-in AI credits / month`,
    "Your own agent (MCP): unlimited",
    limits.autopilotEveryDays === null ? "No Autopilot" : `Autopilot: ${autopilotLabel(limits.autopilotEveryDays).toLowerCase()}`,
    ...plan.extras,
  ];
}

/** Top-up credit packs: not on sale yet (no payments). */
export const TOP_UPS_NOTE = "Top-up credit packs are coming soon.";
