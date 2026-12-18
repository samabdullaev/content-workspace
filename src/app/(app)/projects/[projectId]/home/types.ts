import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

/** One post as Home's list needs it. Built on the server from content_items. */
export type HomeItem = {
  id: string;
  title: string;
  status: Enums["item_status"];
  plannedFor: string | null;
  reason: string;
  hasNotes: boolean;
  optionCount: number;
  hasChosen: boolean;
  rubric: { id: string; name: string; color: Enums["rubric_color"] } | null;
  /** First 600 characters of the body, only for posts in review (Peek). */
  peek: string | null;
};

export type ProposedRule = {
  id: string;
  kind: Enums["rule_kind"];
  text: string;
  evidence: string | null;
};

export type UpcomingDay = { iso: string; items: HomeItem[] };

export type HomeListData = {
  today: string;
  overdue: HomeItem[];
  dueToday: HomeItem[];
  ready: HomeItem[];
  review: HomeItem[];
  upcoming: UpcomingDay[];
  rules: ProposedRule[];
  suggestionCount: number;
  nextPost: string | null;
  hasAnyPost: boolean;
  monthLabel: string;
};
