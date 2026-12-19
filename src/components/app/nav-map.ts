/**
 * The app's navigation map, in one place: the sidebar and the ⌘K palette read it.
 * Two levels at most: a group label, then pages. No page has section tabs.
 */
export const NAV_GROUPS = [
  {
    id: "plan",
    label: "Plan",
    items: [
      { key: "plan", label: "Calendar", path: "plan", hint: "Every post for the month" },
      { key: "campaigns", label: "Campaigns", path: "campaigns", hint: "Events and launches" },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    items: [
      { key: "results", label: "Results", path: "results", hint: "How your posts did" },
      { key: "market", label: "Market", path: "market", hint: "What works in your niche" },
    ],
  },
  {
    id: "brand",
    label: "Brand",
    items: [
      { key: "brain", label: "Brain", path: "brain", hint: "Voice, audience and rules" },
      { key: "rubrics", label: "Pillars", path: "rubrics", hint: "Your recurring topics" },
      { key: "channels", label: "Channels", path: "channels", hint: "Where you post" },
      { key: "library", label: "Library", path: "library", hint: "Snippets and terms" },
    ],
  },
  {
    // Settings pages people use often enough to sit in the sidebar (they stay in the Settings hub too).
    id: "automate",
    label: "Automate",
    items: [
      { key: "autopilot", label: "Autopilot", path: "settings/autopilot", hint: "What Postbrain does by itself" },
      { key: "agents", label: "AI agents", path: "settings/agents", hint: "Connect Claude, ChatGPT or Cursor" },
    ],
  },
] as const;

export type NavKey = (typeof NAV_GROUPS)[number]["items"][number]["key"];
export type NavPlace = NavKey | "settings" | "setup";

const KEYS = new Set<string>(NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key)));

/** Which sidebar item owns this URL. The post editor belongs to Calendar; account pages to Settings. */
export function placeOf(pathname: string): NavPlace | null {
  const parts = pathname.split("/");
  if (parts[1] === "account") return "settings";
  const segment = parts[3];
  if (!segment) return null;
  if (segment === "items") return "plan";
  if (segment === "settings") return parts[4] === "autopilot" ? "autopilot" : parts[4] === "agents" ? "agents" : "settings";
  if (segment === "start") return "setup";
  return KEYS.has(segment) ? (segment as NavKey) : null;
}
