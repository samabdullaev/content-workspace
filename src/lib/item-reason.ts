import type { Database } from "@/lib/supabase/database.types";

type Item = Pick<Database["public"]["Tables"]["content_items"]["Row"], "status" | "raw_input" | "scheduled_at"> & {
  draft_options?: { chosen: boolean }[];
};

// One short line saying what a post needs next (Linear-style reason line).
export function itemReason(item: Item): string {
  const options = item.draft_options ?? [];
  switch (item.status) {
    case "idea":
      return item.raw_input?.trim() ? "Notes ready · write drafts" : "Add raw notes to start";
    case "drafting":
      if (options.length > 0 && !options.some((o) => o.chosen)) return `${options.length} drafts ready · pick one`;
      return options.some((o) => o.chosen) ? "Editing the final post" : "Write drafts";
    case "in_review":
      return "Waiting for review";
    case "approved":
      return "Ready to publish";
    case "scheduled":
      return item.scheduled_at
        ? `Goes out ${new Date(item.scheduled_at).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`
        : "Publishing now";
    case "published":
      return "Published";
    case "archived":
      return "Archived";
  }
}
