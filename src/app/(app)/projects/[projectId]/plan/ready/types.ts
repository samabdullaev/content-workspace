import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

/** One post as the "Ready for you" strip needs it. Built on the server from content_items. */
export type ReadyItem = {
  id: string;
  title: string;
  status: Enums["item_status"];
  plannedFor: string | null;
  reason: string;
  hasNotes: boolean;
  optionCount: number;
  hasChosen: boolean;
  rubric: { id: string; name: string; color: Enums["rubric_color"] } | null;
  /** Null when the post has no channel yet (it can't publish). */
  channel: { platform: Enums["platform"]; name: string } | null;
  body: string | null;
};

/** The strip's groups are disjoint: a post shows (and counts) once. */
export type ReadyGroups = {
  late: ReadyItem[];
  review: ReadyItem[];
  drafts: ReadyItem[];
};
