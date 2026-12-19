// Allowed values for profiles.role / goal / referral_source and projects.industry.
// The database enforces the same lists with check constraints
// (supabase/migrations/20261219231500_onboarding_profile_industry.sql); keep both in sync.

export const ROLE_LABELS = {
  founder: "Founder",
  freelance_creator: "Freelance creator",
  community_organiser: "Community organiser",
  small_business: "Small business owner",
  smm_specialist: "SMM / marketing specialist",
  agency: "Agency",
  other: "Other",
} as const;

export const GOAL_LABELS = {
  post_regularly: "Post regularly without the stress",
  grow_followers: "Grow followers",
  plan_strategy: "Plan a content strategy",
  cross_post: "Post to several platforms at once",
  understand_results: "Understand what works",
  other: "Other",
} as const;

export const REFERRAL_LABELS = {
  telegram: "Telegram",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  friend: "Friend or colleague",
  event: "Event / hackathon",
  google: "Google",
  ai_assistant: "ChatGPT / AI assistant",
  other: "Other",
} as const;

export const INDUSTRY_LABELS = {
  technology: "Technology / IT",
  education: "Education",
  community: "Community / non-profit",
  ecommerce: "E-commerce / retail",
  food_beverage: "Food & beverage",
  health_beauty: "Health & beauty",
  finance: "Finance",
  real_estate: "Real estate",
  travel_hospitality: "Travel & hospitality",
  media_entertainment: "Media & entertainment",
  professional_services: "Professional services",
  manufacturing: "Manufacturing",
  government: "Government",
  other: "Other",
} as const;

export type Role = keyof typeof ROLE_LABELS;
export type Goal = keyof typeof GOAL_LABELS;
export type ReferralSource = keyof typeof REFERRAL_LABELS;
export type Industry = keyof typeof INDUSTRY_LABELS;

export function keysOf<T extends Record<string, string>>(labels: T) {
  return Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]];
}

export function optionsOf<T extends Record<string, string>>(labels: T) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

export function isIndustry(value: string | null | undefined): value is Industry {
  return typeof value === "string" && Object.hasOwn(INDUSTRY_LABELS, value);
}
