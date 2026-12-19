import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

export type EditorItem = Pick<
  Tables["content_items"]["Row"],
  | "id"
  | "title"
  | "raw_input"
  | "angle"
  | "body"
  | "channel_id"
  | "language"
  | "status"
  | "planned_for"
  | "scheduled_at"
  | "published_at"
  | "external_post_id"
  | "publish_error"
  | "check_text"
  | "check_media"
  | "check_design"
  | "parent_id"
  | "platform_fields"
  | "published_url"
  | "published_body"
  | "published_buttons"
  | "created_at"
  | "updated_at"
  | "recurrence_id"
>;
export type Option = Pick<Tables["draft_options"]["Row"], "id" | "label" | "body" | "chosen">;
export type Rule = Pick<Tables["brand_rules"]["Row"], "id" | "kind" | "text" | "evidence"> &
  Partial<Pick<Tables["brand_rules"]["Row"], "source">>;
export type Rubric = Pick<Tables["rubrics"]["Row"], "name" | "color"> | null;
export type Channel = Pick<Tables["channels"]["Row"], "name" | "handle" | "platform" | "external_id"> | null;
export type Status = Enums["item_status"];
export type BrandChannel = Pick<Tables["channels"]["Row"], "id" | "platform" | "name" | "language">;
type VersionRef = Pick<Tables["content_items"]["Row"], "id" | "channel_id" | "status">;
/** The original post and its per-channel versions (children). `parent` is set when this item is a version. */
export type Versions = {
  parent: Pick<Tables["content_items"]["Row"], "id" | "title"> | null;
  original: VersionRef;
  children: VersionRef[];
};

export const OPTION_STYLES: Record<Enums["option_label"], { label: string; className: string }> = {
  typical: { label: "Typical", className: "bg-[#f1f0ed] text-[#4a4945]" },
  bold: { label: "Bold", className: "bg-[#ffede5] text-[#b23d0c]" },
  rare: { label: "Rare", className: "bg-[#efeafe] text-[#5b3fc4]" },
  // Written by the user's own assistant and sent through MCP submit_draft (src/lib/agents/tools.ts).
  agent: { label: "Your AI", className: "bg-[#e8f3ec] text-[#2f6b45]" },
};

export const STEPS = ["Notes", "Drafts", "Edit", "Review", "Publish"] as const;

/** Index into STEPS of the step the post is on; STEPS.length means everything is done. */
export function currentStep(status: Status, options: Option[], body: string): number {
  switch (status) {
    case "published":
      return STEPS.length;
    case "approved":
    case "scheduled":
      return 4;
    case "in_review":
      return 3;
    default:
      if (body.trim() || options.some((o) => o.chosen)) return 2;
      return options.length > 0 ? 1 : 0;
  }
}

function brandShifted(iso: string) {
  return new Date(Date.parse(iso) + BRAND_UTC_OFFSET_HOURS * 3_600_000);
}

/** "Sat 19 Dec, 10:00" in the brand's timezone, the same on server and client. */
export function formatBrandDateTime(iso: string) {
  return brandShifted(iso).toLocaleString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBrandTime(iso: string) {
  return brandShifted(iso).toLocaleTimeString("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
}

/** Public t.me link for a published post, rebuilt from the channel handle and the stored message id. */
export function telegramPostUrl(channel: Channel, externalPostId: string | null) {
  const username = channel?.handle?.trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "");
  if (!username || !externalPostId || channel?.platform !== "telegram") return null;
  return `https://t.me/${username}/${externalPostId}`;
}

/** Splits rule evidence written as "before" → "after" into its two sides (see RULE_FROM_EDIT_SYSTEM). */
export function splitEvidence(evidence: string): { before: string; after: string } | null {
  const parts = evidence.split(/\s*(?:→|->)\s*/);
  if (parts.length !== 2) return null;
  const clean = (s: string) => s.trim().replace(/^["“'«]+|["”'»]+$/g, "");
  return { before: clean(parts[0]), after: clean(parts[1]) };
}

/** Selects a range in a text field and brings it into view, so typing replaces it. */
export function selectInField(field: HTMLTextAreaElement | null, index: number, length: number) {
  if (!field) return;
  field.focus({ preventScroll: true });
  field.setSelectionRange(index, index + length);
  field.scrollIntoView({ block: "center", behavior: "smooth" });
}
