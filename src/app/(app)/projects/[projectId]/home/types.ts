import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

/** One post as Home needs it. Built on the server from content_items. */
export type HomeItem = {
  id: string;
  title: string;
  status: Enums["item_status"];
  plannedFor: string | null;
  /** The brand day the post sits on: scheduled posts on their send day (Plan's `dayOf`). */
  day: string | null;
  reason: string;
  hasNotes: boolean;
  optionCount: number;
  hasChosen: boolean;
  rubric: { id: string; name: string; color: Enums["rubric_color"] } | null;
  /** Null when the post has no channel yet (it can't publish). */
  channel: { platform: Enums["platform"]; name: string } | null;
  body: string | null;
};

export type ProposedRule = {
  id: string;
  kind: Enums["rule_kind"];
  text: string;
  evidence: string | null;
  source: Enums["rule_source"];
};

/** "To do today" groups are disjoint: a post shows (and counts) once. */
export type NeedsYou = {
  late: HomeItem[];
  today: HomeItem[];
  review: HomeItem[];
  ready: HomeItem[];
  rules: ProposedRule[];
};

export type WeekCampaign = { id: string; name: string };

/** One day of "This week" (today … today + 6). Empty days are kept so they can be filled. */
export type WeekDay = { iso: string; items: HomeItem[]; campaigns: WeekCampaign[] };

/** The brand's setup journey, computed from existing data. */
export type SetupStep = { key: string; done: boolean; label: string; sentence: string };

export type MonthStats = {
  monthLabel: string;
  planned: number;
  /** Sum of active rubrics' per_month (same as Plan's "X of Y planned"). 0 = no goal set. */
  target: number;
  /** Same numbers as the Results page (published_at in this brand month). */
  published: number;
  withResults: number;
  /** Active rules that came from edits or results, created this month. */
  rulesLearned: number;
};
