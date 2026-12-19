import type { HistoryRunView } from "@/lib/history/insights";
import type { MarketBriefRow } from "@/lib/research/brief";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

// The five setup steps (see docs/decisions.md, Sat 17:10). "accounts" (history import) stays reachable from the
// Channels page but isn't part of the journey; voice and market research live on Brand brain and Market.
export const STEP_IDS = ["brand", "pillars", "post", "publish", "month", "accounts", "done"] as const;
export type StepId = (typeof STEP_IDS)[number];

export type StepMeta = { id: Exclude<StepId, "done" | "accounts">; title: string; hint: string; minutes: number; optional: boolean };

export const STEPS: StepMeta[] = [
  { id: "brand", title: "About your brand", hint: "New or already posting, and your language", minutes: 2, optional: false },
  { id: "pillars", title: "Pillars", hint: "Your recurring series", minutes: 1, optional: false },
  { id: "post", title: "First post", hint: "Idea → drafts → your edit", minutes: 1, optional: false },
  { id: "publish", title: "Approve & publish", hint: "Connect Telegram, then publish", minutes: 1, optional: false },
  { id: "month", title: "Your first month", hint: "Planned for you, Autopilot starts", minutes: 0, optional: false },
];

export type RuleLite = Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text">;

export type SetupState = {
  projectId: string;
  projectName: string;
  canEdit: boolean;
  brand: {
    onboarded: boolean;
    /** Built from the six questions ("Launching something new"): no posts yet, so the first post introduces the brand. */
    startingFresh: boolean;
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
    | (Pick<Tables["content_items"]["Row"], "id" | "title" | "raw_input" | "body" | "status" | "channel_id" | "rubric_id" | "updated_at" | "learned_at"> & {
        options: Pick<Tables["draft_options"]["Row"], "id" | "label" | "body" | "chosen">[];
        rules: (Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text" | "evidence" | "status">)[];
      })
    | null;
  telegram: { botUsername: string; botAdminUrl: string; codes: Record<string, string> } | null;
  /** "Plan your first month": month-plan ideas waiting on the Calendar, and Autopilot's state. */
  month: {
    /** projects.month_planned_at is set: the month was planned with AI. */
    planned: boolean;
    planSuggestions: number;
    autopilot: { enabled: boolean; everyDays: number | null; lastRunAt: string | null; nextRunAt: string | null; running: boolean };
  };
};

export function startHref(projectId: string, step: StepId, itemId?: string) {
  const params = new URLSearchParams({ step });
  if (itemId) params.set("item", itemId);
  return `/projects/${projectId}/start?${params.toString()}`;
}
