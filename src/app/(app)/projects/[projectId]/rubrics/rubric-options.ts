import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

// One-line hints for the Goal select in the rubric form. Keys are the content_goal enum.
export const GOAL_HINTS: Record<Enums["content_goal"], string> = {
  awareness: "People learn the brand exists",
  reach: "Gets shared and seen beyond followers",
  engagement: "Sparks replies, votes and reactions",
  trust: "Shows proof, results and the people behind it",
  value: "Teaches something useful",
  traffic: "Sends people to a link or event page",
  sales: "Asks for the sign-up or purchase",
  community_growth: "Brings new members in",
};

export const PER_MONTH_PRESETS = [2, 4, 8, 12] as const;
