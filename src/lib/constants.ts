import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

// Labels for database enums. The enum values themselves live in the database schema.
export const PROJECT_TYPE_LABELS: Record<Enums["project_type"], string> = {
  personal: "Personal brand",
  startup: "Startup",
  community: "Community",
  other: "Other",
};

// Status pill styles. Keys are the item_status enum from the database.
export const STATUS_STYLES: Record<Enums["item_status"], { label: string; symbol: string; className: string }> = {
  idea: { label: "Idea", symbol: "○", className: "bg-[#f1f0ed] text-[#4a4945]" },
  drafting: { label: "Drafting", symbol: "◔", className: "bg-[#efeafe] text-[#5b3fc4]" },
  in_review: { label: "In review", symbol: "◑", className: "bg-[#ffede5] text-[#b23d0c]" },
  approved: { label: "Approved", symbol: "◕", className: "bg-[#fff4d6] text-[#7a5600]" },
  scheduled: { label: "Scheduled", symbol: "◕", className: "bg-[#e6f0ff] text-[#1f57b8]" },
  published: { label: "Published", symbol: "●", className: "bg-[#e5f6ec] text-[#18794e]" },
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
