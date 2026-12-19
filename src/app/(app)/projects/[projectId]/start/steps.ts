import type { HistoryRunView } from "@/lib/history/insights";
import type { MarketBriefRow } from "@/lib/research/brief";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

export const STEP_IDS = ["brand", "accounts", "market", "voice", "channels", "pillars", "post", "publish", "month", "done"] as const;
export type StepId = (typeof STEP_IDS)[number];

export type StepMeta = { id: Exclude<StepId, "done">; title: string; hint: string; minutes: number; optional: boolean };

export const STEPS: StepMeta[] = [
  { id: "brand", title: "About your brand", hint: "Postbrain reads how you write", minutes: 2, optional: false },
  { id: "accounts", title: "Your accounts", hint: "Learn from your past posts", minutes: 2, optional: true },
  { id: "market", title: "Market research", hint: "What works in your niche", minutes: 2, optional: true },
  { id: "voice", title: "Pick a voice", hint: "Three tones, choose one", minutes: 1, optional: true },
  { id: "channels", title: "Channels", hint: "Where you post", minutes: 1, optional: true },
  { id: "pillars", title: "Pillars", hint: "Your recurring series", minutes: 1, optional: true },
  { id: "post", title: "First post", hint: "Idea → drafts → your edit", minutes: 4, optional: false },
  { id: "publish", title: "Approve & publish", hint: "Ship it, or schedule it", minutes: 1, optional: false },
  { id: "month", title: "Plan your first month", hint: "AI plans it, Autopilot starts", minutes: 1, optional: false },
];

export type RuleLite = Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text">;

export type SetupState = {
  projectId: string;
  projectName: string;
  canEdit: boolean;
  brand: {
    onboarded: boolean;
    character: string | null;
    audience: string | null;
    language: Enums["content_language"];
    proposedRules: RuleLite[];
    activeRules: RuleLite[];
  };
  channels: Pick<Tables["channels"]["Row"], "id" | "platform" | "name" | "handle" | "language" | "external_id">[];
  rubrics: Pick<Tables["rubrics"]["Row"], "id" | "name" | "color" | "channel_id">[];
  counts: { reviewed: number; approved: number; published: number };
  /** Newest market brief, or null before the first research run. */
  market: MarketBriefRow | null;
  /** History import: the newest run, and the newest run that learned something. */
  history: { latest: HistoryRunView | null; learned: HistoryRunView | null; savedSnippets: string[] };
  post:
    | (Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "body" | "status" | "channel_id" | "rubric_id" | "updated_at"> & {
        options: Pick<Tables["draft_options"]["Row"], "id" | "label" | "body" | "chosen">[];
        rules: (Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text" | "evidence" | "status">)[];
      })
    | null;
  telegram: { botUsername: string; botAdminUrl: string; codes: Record<string, string> } | null;
  /** "Plan your first month": month-plan ideas waiting on the Calendar, and Autopilot's state. */
  month: {
    planSuggestions: number;
    autopilot: { enabled: boolean; everyDays: number | null; lastRunAt: string | null; nextRunAt: string | null; running: boolean };
  };
};

export function startHref(projectId: string, step: StepId, itemId?: string) {
  const params = new URLSearchParams({ step });
  if (itemId) params.set("item", itemId);
  return `/projects/${projectId}/start?${params.toString()}`;
}
