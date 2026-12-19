import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { makeT, type T } from "@/lib/i18n/translate";
import type { Database } from "@/lib/supabase/database.types";

type Item = Pick<Database["public"]["Tables"]["content_items"]["Row"], "status" | "raw_input" | "scheduled_at"> & {
  draft_options?: { chosen: boolean }[];
};

/** A UTC timestamp shown as the brand's wall-clock time, e.g. "Mon 21 · 09:00". */
export function formatBrandTime(utcIso: string): string {
  // Shift into brand time, then format as UTC so the server's and browser's zones never leak in.
  const shifted = new Date(Date.parse(utcIso) + BRAND_UTC_OFFSET_HOURS * 3_600_000);
  const day = shifted.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
  const time = shifted.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
  return `${day} · ${time}`;
}

// One short line saying what a post needs next (Linear-style reason line).
// Kept to a few words: the row's action button carries the verb.
// Pass the UI's `t` to get the line in the user's language (English when omitted).
export function itemReason(item: Item, t: T = makeT("en")): string {
  const options = item.draft_options ?? [];
  switch (item.status) {
    case "idea":
      return item.raw_input?.trim() ? t("Notes ready") : t("Add your notes");
    case "drafting":
      if (options.length > 0 && !options.some((o) => o.chosen)) return t("{count} drafts · pick one", { count: options.length });
      return options.some((o) => o.chosen) ? t("Editing the final post") : t("No drafts yet");
    case "in_review":
      return t("Waiting for review");
    case "approved":
      return t("Ready to publish");
    case "scheduled":
      return item.scheduled_at ? t("Goes out {time}", { time: formatBrandTime(item.scheduled_at) }) : t("Publishing now");
    case "published":
      return t("Published");
    case "archived":
      return t("Archived");
  }
}
