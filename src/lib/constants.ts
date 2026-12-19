import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

// Labels for database enums. The enum values themselves live in the database schema.
export const PROJECT_TYPE_LABELS: Record<Enums["project_type"], string> = {
  personal: "Personal brand",
  startup: "Startup",
  business: "Business",
  community: "Community",
  other: "Other",
};

// Status pill styles. Keys are the item_status enum from the database.
export const STATUS_STYLES: Record<Enums["item_status"], { label: string; symbol: string; className: string }> = {
  idea: { label: "Idea", symbol: "○", className: "bg-[#f1f0ed] text-[#4a4945]" },
  drafting: { label: "Drafting", symbol: "◔", className: "bg-[#efeafe] text-[#5b3fc4]" },
  in_review: { label: "In review", symbol: "◑", className: "bg-[#ffede5] text-[#b23d0c]" },
  approved: { label: "Approved", symbol: "◕", className: "bg-[#e2f4f1] text-[#0f6b5f]" },
  scheduled: { label: "Scheduled", symbol: "◷", className: "bg-[#e6f0ff] text-[#1f57b8]" },
  published: { label: "Published", symbol: "✓", className: "bg-[#e5f6ec] text-[#18794e]" },
  archived: { label: "Archived", symbol: "–", className: "bg-[#f1f0ed] text-[#6b6a66]" },
};

export const LANGUAGE_LABELS: Record<Enums["content_language"], string> = {
  en: "English",
  uz: "Oʻzbek (Latin)",
  uz_cyrl: "Ўзбек (Cyrillic)",
  ru: "Русский",
};

export const RULE_KIND_STYLES: Record<Enums["rule_kind"], { label: string; className: string }> = {
  never: { label: "Never", className: "bg-[#ffe9ee] text-[#a8264b]" },
  always: { label: "Always", className: "bg-[#e5f6ec] text-[#18794e]" },
  style: { label: "Style", className: "bg-[#efeafe] text-[#5b3fc4]" },
};

export const RUBRIC_COLOR_STYLES: Record<Enums["rubric_color"], { label: string; className: string; swatch: string; bar: string }> = {
  butter: { label: "Butter", className: "bg-[#fff4d6] text-[#7a5600]", swatch: "#fff4d6", bar: "#D99A00" },
  rose: { label: "Rose", className: "bg-[#ffe9ee] text-[#a8264b]", swatch: "#ffe9ee", bar: "#D6336C" },
  sky: { label: "Sky", className: "bg-[#e6f0ff] text-[#1f57b8]", swatch: "#e6f0ff", bar: "#2F6FE0" },
  lilac: { label: "Lilac", className: "bg-[#efeafe] text-[#5b3fc4]", swatch: "#efeafe", bar: "#7B5CE6" },
  peach: { label: "Peach", className: "bg-[#ffede5] text-[#b23d0c]", swatch: "#ffede5", bar: "#E8743B" },
  mint: { label: "Mint", className: "bg-[#e5f6ec] text-[#18794e]", swatch: "#e5f6ec", bar: "#23A363" },
};

export const GOAL_LABELS: Record<Enums["content_goal"], string> = {
  awareness: "Awareness",
  reach: "Reach",
  engagement: "Engagement",
  trust: "Trust",
  value: "Value",
  traffic: "Traffic",
  sales: "Sales",
  community_growth: "Community growth",
};

export const FORMAT_LABELS: Record<Enums["content_format"], string> = {
  post: "Post",
  carousel: "Carousel",
  reels: "Reels",
  stories: "Stories",
  video: "Video",
  shorts: "Shorts",
  article: "Article",
  poll: "Poll",
  poster: "Poster",
  photo_dump: "Photo dump",
  live: "Live",
  forward: "Forward",
};

// Platform facts used for display and for deterministic draft checks.
export const PLATFORMS: Record<Enums["platform"], { label: string; maxChars: number; publishes: boolean; color: string }> = {
  telegram: { label: "Telegram", maxChars: 4096, publishes: true, color: "#1C8AC4" },
  linkedin: { label: "LinkedIn", maxChars: 3000, publishes: false, color: "#0A66C2" },
  instagram: { label: "Instagram", maxChars: 2200, publishes: false, color: "#D62976" },
  youtube: { label: "YouTube", maxChars: 5000, publishes: false, color: "#E00000" },
  x: { label: "X", maxChars: 280, publishes: false, color: "#111111" },
};
