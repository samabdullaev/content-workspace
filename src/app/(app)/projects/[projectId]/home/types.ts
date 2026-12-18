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
};

export type WeekDay = { iso: string; items: HomeItem[] };

export type WeekCampaign = { id: string; name: string; day: string };

/** Section 1 groups are disjoint: a post shows (and counts) once. */
export type NeedsYou = {
  late: HomeItem[];
  today: HomeItem[];
  review: HomeItem[];
  ready: HomeItem[];
  rules: ProposedRule[];
};

export type ThisWeek = {
  /** Only the days (tomorrow … +7) that have posts. */
  days: WeekDay[];
  emptyDays: string[];
  campaigns: WeekCampaign[];
};
