// The brand's setup progress, defined once. The guided setup (/start), the sidebar's "Finish setup · 2/5" and the
// Calendar's "Next step" card all count these same checks, so they can never disagree.
// Every check is read from data that already exists; no progress is stored.

export type SetupFacts = {
  /** The brand brain is built (brand_profiles.onboarding_path is set)… */
  brainBuilt: boolean;
  /** …and no onboarding rules are still waiting for "Looks right". */
  onboardingRulesWaiting: number;
  /** Active pillars (rubrics). */
  pillars: number;
  /** Posts sent for review or further (in_review, approved, scheduled, published). */
  reviewed: number;
  /** Posts approved or further (approved, scheduled, published). */
  approved: number;
  /** AI month-plan ideas waiting on the Calendar (content_items: source ai_plan, is_suggestion). */
  planSuggestions: number;
  /** Autopilot has run at least once for this brand (it plans the next two weeks). */
  autopilotHasRun: boolean;
};

export const SETUP_CHECK_KEYS = ["brand", "pillars", "post", "publish", "month"] as const;
export type SetupCheckKey = (typeof SETUP_CHECK_KEYS)[number];

export type SetupCheck = { key: SetupCheckKey; done: boolean; label: string; sentence: string };

const COPY: Record<SetupCheckKey, { label: string; sentence: string }> = {
  brand: { label: "Teach Postbrain your brand", sentence: "Tell Postbrain about your brand so its drafts sound like you." },
  pillars: { label: "Choose your pillars", sentence: "Pick the recurring series you post, so Postbrain can plan around them." },
  post: { label: "Write your first post", sentence: "Turn a real detail into three drafts, then edit the one closest to you." },
  publish: { label: "Approve your first post", sentence: "Approve it, then publish to Telegram or copy it to your other channels." },
  month: { label: "Plan your first month", sentence: "Let Postbrain plan the month and start Autopilot." },
};

export function setupChecks(f: SetupFacts): SetupCheck[] {
  const done: Record<SetupCheckKey, boolean> = {
    brand: f.brainBuilt && f.onboardingRulesWaiting === 0,
    pillars: f.pillars > 0,
    post: f.reviewed > 0,
    publish: f.approved > 0,
    // The first post's ideas are AI-made too, so only a real month plan (waiting suggestions) or an Autopilot run counts.
    month: f.planSuggestions > 0 || f.autopilotHasRun,
  };
  return SETUP_CHECK_KEYS.map((key) => ({ key, done: done[key], ...COPY[key] }));
}
