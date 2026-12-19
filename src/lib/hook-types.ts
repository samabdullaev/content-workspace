// Opening and ending types for the Hook lab. content_items.headline_type stores the opening type
// (free text in the DB, constrained here so the list can evolve without a migration).
// Sources: docs/research/product/features-ai-writing.md #3, skills-and-tools.md, ruben-substack.md #2.

export const HOOK_TYPES = ["number", "contrarian", "story", "question", "admission", "announcement", "how_to", "curiosity"] as const;
export type HookType = (typeof HOOK_TYPES)[number];

export const HOOK_TYPE_LABELS: Record<HookType, { label: string; hint: string }> = {
  number: { label: "Number-led", hint: "Opens with the strongest number or fact" },
  contrarian: { label: "Contrarian", hint: "Pushes against a common belief" },
  story: { label: "Story", hint: "Drops the reader into a moment" },
  question: { label: "Question", hint: "Asks what the reader is already wondering" },
  admission: { label: "Admission", hint: "Admits a mistake or a hard truth" },
  announcement: { label: "Announcement", hint: "Says what's new, plainly" },
  how_to: { label: "How-to", hint: "Promises a concrete result" },
  curiosity: { label: "Curiosity", hint: "Opens a gap the post closes" },
};

export const ENDING_TYPES = ["call_to_action", "question", "takeaway", "callback"] as const;
export type EndingType = (typeof ENDING_TYPES)[number];

export const ENDING_TYPE_LABELS: Record<EndingType, string> = {
  call_to_action: "Call to action",
  question: "Question",
  takeaway: "Takeaway",
  callback: "Callback",
};

export function isHookType(value: string | null | undefined): value is HookType {
  return (HOOK_TYPES as readonly string[]).includes(value ?? "");
}
