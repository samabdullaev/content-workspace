import type { Database } from "@/lib/supabase/database.types";

type CampaignType = Database["public"]["Enums"]["campaign_type"];

// Labels for the campaign_type enum (values live in the database).
export const CAMPAIGN_TYPES: Record<CampaignType, { label: string; hint: string }> = {
  event: { label: "Event", hint: "Meetup, workshop, webinar" },
  launch: { label: "Launch", hint: "Product, feature or season" },
  other: { label: "Other", hint: "Anything with a date" },
};

// Starting points for the empty state. They only prefill the form.
export const CAMPAIGN_PRESETS: { label: string; name: string; type: CampaignType }[] = [
  { label: "Meetup", name: "Monthly meetup", type: "event" },
  { label: "Product launch", name: "Product launch", type: "launch" },
  { label: "Workshop", name: "Workshop", type: "event" },
];

/** Chain offsets a proposal can move to: two weeks before to a week after (planChain keeps the same range). */
export const MIN_OFFSET = -14;
export const MAX_OFFSET = 7;

/** "No set time" first, then every 15 minutes. */
export const TIME_SLOTS = Array.from({ length: 96 }, (_, i) => {
  const t = `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`;
  return t;
});

export function offsetLabel(offset: number) {
  return offset === 0 ? "T0" : offset > 0 ? `T+${offset}` : `T${offset}`;
}

/** Whole days from the event day to `planned` (both YYYY-MM-DD). */
export function dayOffset(eventDay: string, planned: string) {
  return Math.round((Date.parse(`${planned}T00:00:00Z`) - Date.parse(`${eventDay}T00:00:00Z`)) / 86_400_000);
}

export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
