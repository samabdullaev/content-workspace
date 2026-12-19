import "server-only";
import { z } from "zod";
import { loadLatestHistory } from "@/lib/history/data";
import { loadLatestBrief } from "@/lib/research/brief";
import { setupChecks } from "@/lib/setup-checks";
import { createClient } from "@/lib/supabase/server";
import { botAdminLink, getBot, verificationCode } from "@/lib/telegram";
import { STEP_IDS, type SetupState, type StepId } from "./steps";

// Everything the setup journey shows is read from the database here; no progress is stored anywhere.

const ITEM_COLUMNS = "id, title, raw_input, body, status, channel_id, rubric_id, updated_at";
const WORKING = ["drafting", "in_review", "approved"] as const;

export async function loadSetupState(projectId: string, requestedItem: string | null): Promise<SetupState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub ?? "";

  const items = () => supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("is_suggestion", false);
  const itemId = requestedItem && z.uuid().safeParse(requestedItem).success ? requestedItem : null;

  const [project, membership, profile, rules, channels, rubrics, reviewed, approved, published, latest, requested, market, history, planSuggestions, autopilot, cadence] = await Promise.all([
    supabase.from("projects").select("name").eq("id", projectId).single(),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
    supabase.from("brand_profiles").select("onboarding_path, character, audience_demographics, languages").eq("project_id", projectId).single(),
    supabase
      .from("brand_rules")
      .select("id, kind, text, source, status")
      .eq("project_id", projectId)
      .in("status", ["proposed", "active"])
      .order("created_at", { ascending: true }),
    supabase.from("channels").select("id, platform, name, handle, language, external_id").eq("project_id", projectId).order("created_at"),
    supabase.from("rubrics").select("id, name, color, channel_id").eq("project_id", projectId).eq("active", true).order("created_at"),
    items().in("status", ["in_review", "approved", "scheduled", "published"]),
    items().in("status", ["approved", "scheduled", "published"]),
    items().in("status", ["scheduled", "published"]),
    // The post the journey works on: the one in the URL, else the most recently touched unfinished post.
    supabase
      .from("content_items")
      .select(ITEM_COLUMNS)
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .in("status", [...WORKING])
      .order("updated_at", { ascending: false })
      .limit(1),
    itemId
      ? supabase.from("content_items").select(ITEM_COLUMNS).eq("project_id", projectId).eq("is_suggestion", false).eq("id", itemId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    loadLatestBrief(projectId),
    loadLatestHistory(projectId),
    // Month-plan ideas waiting on the Calendar (Plan with AI or Autopilot). The first post's own ideas don't count.
    supabase.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("source", "ai_plan").eq("is_suggestion", true),
    supabase.from("brand_autopilot").select("enabled, last_run_at, next_run_at, running_since").eq("project_id", projectId).maybeSingle(),
    supabase.rpc("project_autopilot_every_days", { p_project_id: projectId }),
  ]);
  // Snippet texts already in the Library, so suggested headers/footers show as saved.
  const snippets = await supabase.from("assets").select("text_value").eq("project_id", projectId).eq("kind", "snippet");
  if (snippets.error) throw new Error(snippets.error.message);
  for (const res of [project, membership, profile, rules, channels, rubrics, reviewed, approved, published, latest, requested, planSuggestions, autopilot, cadence]) {
    if (res.error) throw new Error(res.error.message);
  }

  const focus = requested.data ?? latest.data?.[0] ?? null;
  const [options, itemRules] = focus
    ? await Promise.all([
        supabase.from("draft_options").select("id, label, body, chosen").eq("item_id", focus.id).order("created_at"),
        supabase.from("brand_rules").select("id, kind, text, evidence, status").eq("project_id", projectId).eq("item_id", focus.id),
      ])
    : [null, null];
  if (options?.error) throw new Error(options.error.message);
  if (itemRules?.error) throw new Error(itemRules.error.message);

  const allRules = rules.data!;
  const p = profile.data!;
  const telegramChannels = channels.data!.filter((c) => c.platform === "telegram");

  return {
    projectId,
    projectName: project.data!.name,
    canEdit: membership.data?.role === "owner" || membership.data?.role === "editor",
    brand: {
      onboarded: Boolean(p.onboarding_path),
      character: p.character,
      audience: p.audience_demographics,
      language: p.languages[0] ?? "en",
      proposedRules: allRules.filter((r) => r.status === "proposed" && r.source === "onboarding").map(({ id, kind, text }) => ({ id, kind, text })),
      activeRules: allRules.filter((r) => r.status === "active").map(({ id, kind, text }) => ({ id, kind, text })),
    },
    channels: channels.data!,
    rubrics: rubrics.data!,
    counts: { reviewed: reviewed.count ?? 0, approved: approved.count ?? 0, published: published.count ?? 0 },
    market,
    history: { ...history, savedSnippets: snippets.data.map((a) => a.text_value ?? "") },
    post: focus
      ? {
          ...focus,
          options: options?.data ?? [],
          rules: (itemRules?.data ?? []).map(({ id, kind, text, evidence, status }) => ({ id, kind, text, evidence, status })),
        }
      : null,
    telegram: await telegramSetup(telegramChannels.map((c) => c.id)),
    month: {
      planSuggestions: planSuggestions.count ?? 0,
      autopilot: {
        enabled: autopilot.data?.enabled ?? false,
        everyDays: cadence.data,
        lastRunAt: autopilot.data?.last_run_at ?? null,
        nextRunAt: autopilot.data?.next_run_at ?? null,
        // Same 10-minute window as loadAutopilotStatus.
        running: Boolean(autopilot.data?.running_since && Date.parse(autopilot.data.running_since) > Date.now() - 10 * 60_000),
      },
    },
  };
}

// The connect wizard needs the bot's username and each channel's ownership code (as on the Channels page).
async function telegramSetup(channelIds: string[]): Promise<SetupState["telegram"]> {
  try {
    const bot = await getBot();
    return {
      botUsername: bot.username,
      botAdminUrl: botAdminLink(bot.username),
      codes: Object.fromEntries(channelIds.map((id) => [id, verificationCode(id)])),
    };
  } catch (error) {
    // The rest of the setup works without Telegram; the UI says connecting is unavailable right now.
    console.error("start: Telegram bot lookup failed", error);
    return null;
  }
}

/**
 * Where the journey resumes: the first step whose data isn't there yet. Optional steps don't block later progress.
 * Accounts, market research and voice are optional extras (one costs two AI actions), so resuming never sends you back to them.
 */
export function resumeStep(state: SetupState): StepId {
  const done = stepDone(state);
  const pastSetup = Boolean(state.post) || done.post;
  if (!done.brand) return "brand";
  // Asked once, right after the brand: skipping it moves on, and adding channels counts as moving past it.
  if (!done.accounts && !done.channels && !pastSetup) return "accounts";
  if (!done.channels && !pastSetup) return "channels";
  if (!done.pillars && !pastSetup) return "pillars";
  if (!done.post) return "post";
  if (!done.publish) return "publish";
  if (!done.month) return "month";
  return "done";
}

export function stepDone(state: SetupState): Record<StepId, boolean> {
  // The tracked steps come from the one shared definition (also used by the sidebar and the Calendar card).
  const checks = Object.fromEntries(
    setupChecks({
      brainBuilt: state.brand.onboarded,
      onboardingRulesWaiting: state.brand.proposedRules.length,
      pillars: state.rubrics.length,
      reviewed: state.counts.reviewed,
      approved: state.counts.approved,
      planSuggestions: state.month.planSuggestions,
      autopilotHasRun: state.month.autopilot.lastRunAt !== null,
    }).map((c) => [c.key, c.done]),
  ) as Record<"brand" | "pillars" | "post" | "publish" | "month", boolean>;
  return {
    ...checks,
    accounts: state.history.latest !== null,
    market: state.market !== null,
    voice: false,
    channels: state.channels.length > 0,
    done: checks.brand && checks.publish,
  };
}

export function parseStep(value: unknown): StepId | null {
  return typeof value === "string" && (STEP_IDS as readonly string[]).includes(value) ? (value as StepId) : null;
}
