import type { Database } from "@/lib/supabase/database.types";

export type Profile = Database["public"]["Tables"]["brand_profiles"]["Row"];
export type Rule = Pick<
  Database["public"]["Tables"]["brand_rules"]["Row"],
  "id" | "kind" | "text" | "source" | "status" | "evidence" | "item_id" | "created_at"
>;

// The brand prompt marks unconfirmed AI guesses with this prefix (src/lib/ai/prompts/brand.ts).
// It is stored in the value itself, so the UI reads it rather than tracking guesses separately.
export const GUESS_PREFIX = "Suggested:";

export function isGuess(value: string | null | undefined): value is string {
  return Boolean(value?.trimStart().startsWith(GUESS_PREFIX));
}

export function stripGuess(value: string): string {
  return value.trimStart().slice(GUESS_PREFIX.length).trim();
}

export const TEXT_FIELDS = [
  "message",
  "essence",
  "character",
  "rational_benefits",
  "emotional_benefits",
  "attributes",
  "usp",
  "audience_demographics",
  "audience_psychographics",
  "audience_pains",
  "audience_goals",
  "main_goal",
  "kpi",
  "publishing_rhythm",
] as const;

export type TextField = (typeof TEXT_FIELDS)[number];

export type FieldDef =
  | { kind: "text"; name: TextField; label: string; helper?: string }
  | { kind: "list"; name: "values"; label: string; helper?: string }
  | { kind: "languages"; name: "languages"; label: string; helper?: string };

export type SectionDef = { id: string; title: string; description: string; fields: FieldDef[] };

// Voice comes first: drafts imitate it before anything else. Samples live in their own card.
export const SECTIONS: SectionDef[] = [
  {
    id: "voice",
    title: "Voice",
    description: "How the brand sounds. Every draft follows this first.",
    fields: [{ kind: "text", name: "character", label: "Tone of voice", helper: "3–5 traits, each with what it is and isn't." }],
  },
  {
    id: "audience",
    title: "Audience",
    description: "Who the posts are for.",
    fields: [
      { kind: "text", name: "audience_demographics", label: "Who they are" },
      { kind: "text", name: "audience_psychographics", label: "What they care about" },
      { kind: "text", name: "audience_pains", label: "Their pains" },
      { kind: "text", name: "audience_goals", label: "Their goals" },
    ],
  },
  {
    id: "platform",
    title: "Brand platform",
    description: "What the brand stands for. Drafts use it for angles and facts.",
    fields: [
      { kind: "text", name: "message", label: "Message", helper: "The one idea people should remember." },
      { kind: "text", name: "essence", label: "Essence", helper: "What the brand is, in a sentence." },
      { kind: "text", name: "usp", label: "What makes it different", helper: "True, important to the audience, and not something rivals can say." },
      { kind: "list", name: "values", label: "Values", helper: "3–5 short values." },
      { kind: "text", name: "rational_benefits", label: "Rational benefits", helper: "What they get." },
      { kind: "text", name: "emotional_benefits", label: "Emotional benefits", helper: "How they feel." },
      { kind: "text", name: "attributes", label: "Attributes", helper: "Things you actually run: events, formats, products." },
    ],
  },
  {
    id: "goals",
    title: "Goals and rhythm",
    description: "What the content is for and how often it goes out.",
    fields: [
      { kind: "text", name: "main_goal", label: "Main goal" },
      { kind: "text", name: "kpi", label: "Key number", helper: "The one number that shows content works." },
      { kind: "text", name: "publishing_rhythm", label: "Publishing rhythm" },
    ],
  },
  {
    id: "languages",
    title: "Content languages",
    description: "Drafts are written in these.",
    fields: [{ kind: "languages", name: "languages", label: "Languages" }],
  },
];

export const RULE_SOURCE_LABELS: Record<Rule["source"], string> = {
  onboarding: "From onboarding",
  edit: "Learned from an edit",
  manual: "Added by you",
  results: "Learned from results",
  history: "From your past posts",
  agent: "From your AI assistant",
};

export const RULE_PLACEHOLDERS: Record<Rule["kind"], string> = {
  never: "Never open with a greeting",
  always: "Always end with the meetup time",
  style: "Short paragraphs, max 3 lines",
};

// Fixed time zone so the server render and the browser agree on the day.
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Tashkent" }).format(new Date(iso));
}
