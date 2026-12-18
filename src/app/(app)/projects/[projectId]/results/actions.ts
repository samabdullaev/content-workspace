"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { RESULTS_SYSTEM, resultsReviewSchema } from "@/lib/ai/prompts/results";
import { FORMAT_LABELS, PLATFORMS } from "@/lib/constants";
import { dayLabel } from "@/lib/data/brand-pulse";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { loadResults, type ResultsData } from "./data";
import { formatPercent, METRIC_KEYS, MIN_POSTS, monthLabel } from "./stats";

type Result = { error?: string };

const uuid = z.string().uuid();
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const count = z.number().int("Whole numbers only.").min(0, "Numbers can't be negative.").max(1_000_000_000, "That number is too big.").nullable();

const resultsSchema = z.object({
  views: count,
  reactions: count,
  shares: count,
  comments: count,
  clicks: count,
  leads: count,
  felt_right: z.boolean().nullable(),
  note: z.string().trim().max(500, "Keep the note under 500 characters.").nullable(),
});
export type ResultsInput = z.input<typeof resultsSchema>;

async function editor(projectId: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return { error: "Your session expired. Sign in again." } as const;
  const { data: member, error } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { error: error.message } as const;
  if (member?.role !== "owner" && member?.role !== "editor") return { error: "Only owners and editors can log results." } as const;
  return { supabase, userId } as const;
}

function refresh(projectId: string) {
  revalidatePath(`/projects/${projectId}/results`);
}

/** Adds one capture for a published post. Rows, not updates: earlier captures stay as history. */
export async function logResults(projectId: string, itemId: string, input: ResultsInput): Promise<Result> {
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: "Invalid post." };
  const parsed = resultsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const values = parsed.data;
  const note = values.note || null;
  if (METRIC_KEYS.every((k) => values[k] === null) && values.felt_right === null && !note) {
    return { error: "Enter at least one number." };
  }

  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { data: item, error: itemError } = await auth.supabase
    .from("content_items")
    .select("status")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (itemError) return { error: itemError.message };
  if (!item) return { error: "Post not found." };
  if (item.status !== "published") return { error: "Only published posts have results." };

  const { error } = await auth.supabase.from("post_metrics").insert({ project_id: projectId, item_id: itemId, ...values, note });
  if (error) return { error: error.message };
  refresh(projectId);
  return {};
}

const subscribersSchema = z.number().int("Whole numbers only.").min(0, "Can't be negative.").max(1_000_000_000, "That number is too big.");

/** Today's channel size. One row per channel per day; logging again the same day corrects it. */
export async function saveSubscribers(projectId: string, channelId: string, subscribers: number): Promise<Result> {
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(channelId).success) return { error: "Invalid channel." };
  const parsed = subscribersSchema.safeParse(subscribers);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { error } = await auth.supabase
    .from("channel_snapshots")
    .upsert({ project_id: projectId, channel_id: channelId, captured_on: brandToday(), subscribers: parsed.data }, { onConflict: "channel_id,captured_on" });
  if (error) return { error: error.message };
  refresh(projectId);
  return {};
}

// ---------- "What worked" ----------

export type Observation = { text: string; evidence: string; strength: "weak" | "moderate" };

const normaliseRule = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function firstLine(body: string | null) {
  return (body ?? "").split("\n").map((l) => l.trim()).find(Boolean)?.slice(0, 200) ?? "";
}

// The facts block: one line per post with results, plus the code-computed summary.
function factsPrompt(data: ResultsData, month: string, refs: Map<string, string>) {
  const rubricOf = new Map(data.rubrics.map((r) => [r.id, r]));
  const channelOf = new Map(data.channels.map((c) => [c.id, c]));
  const rubricName = (id: string | null) => (id ? (rubricOf.get(id)?.name ?? "No rubric") : "No rubric");
  const s = data.summary;

  const posts = data.posts
    .filter((p) => p.latest)
    .map((p) => {
      const extra = data.extras.get(p.id)!;
      const rubric = p.rubricId ? rubricOf.get(p.rubricId) : undefined;
      const channel = p.channelId ? channelOf.get(p.channelId) : undefined;
      const m = p.latest!;
      const numbers = METRIC_KEYS.filter((k) => m[k] !== null).map((k) => `${k} ${m[k]}`);
      return [
        `${refs.get(p.id)} "${p.title}"`,
        `rubric: ${rubricName(p.rubricId)}${rubric ? ` (${FORMAT_LABELS[rubric.format]})` : ""}`,
        channel ? `channel: ${channel.name} (${PLATFORMS[channel.platform].label})` : null,
        `published: ${dayLabel(extra.publishedDay, { weekday: "long" })} ${extra.publishedTime}`,
        `length: ${(extra.body ?? "").length} characters`,
        extra.headlineType ? `headline type: ${extra.headlineType}` : null,
        `hook: "${firstLine(extra.body)}"`,
        `results: ${numbers.join(", ") || "none"}`,
        p.reach !== null ? `views per subscriber: ${formatPercent(p.reach)}` : null,
        m.felt_right !== null ? `felt right: ${m.felt_right ? "yes" : "no"}` : null,
        m.note ? `note: "${m.note}"` : null,
      ]
        .filter(Boolean)
        .join("\n  ");
    });

  const rubricLines = s.rubrics.map(
    (r) =>
      `- ${rubricName(r.rubricId)}: ${r.posts} published, ${r.withViews} with views, ` +
      (r.medianViews === null ? `median views: not enough data (needs ${MIN_POSTS})` : `median views ${r.medianViews}`),
  );

  return `<summary>
Month: ${monthLabel(month)}
Published: ${s.published}; with results: ${s.withResults}
Totals: ${METRIC_KEYS.map((k) => `${k} ${s.totals[k]}`).join(", ")}
Median views (all posts with views): ${s.medianViews ?? "not enough data"}
Median views per subscriber: ${s.medianReach === null ? "not enough data" : formatPercent(s.medianReach)}
Best post by views: ${s.best ? `${refs.get(s.best.id)} (${s.best.latest!.views})` : "n/a"}
Worst post by views: ${s.worst ? `${refs.get(s.worst.id)} (${s.worst.latest!.views})` : "n/a"}
Felt right: ${s.feltRight.up} yes, ${s.feltRight.down} no
By rubric:
${rubricLines.join("\n")}
</summary>

<facts>
${posts.join("\n\n")}
</facts>`;
}

/** Sends the computed facts to Claude, returns observations, and files proposed rules for Brand brain. */
export async function reviewWhatWorked(
  projectId: string,
  month: string,
): Promise<Result & { observations?: Observation[]; proposed?: number }> {
  if (!uuid.safeParse(projectId).success || !monthSchema.safeParse(month).success) return { error: "Invalid month." };
  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };

  try {
    const data = await loadResults(projectId, month);
    // No AI call on too little data: the answer would be a guess.
    if (data.summary.withResults < MIN_POSTS) {
      return { error: `Log results for at least ${MIN_POSTS} posts first (${data.summary.withResults} so far).` };
    }

    const { data: rules, error: rulesError } = await auth.supabase.from("brand_rules").select("kind, text, status").eq("project_id", projectId);
    if (rulesError) return { error: rulesError.message };
    const kept = rules.filter((r) => r.status !== "dismissed");
    const rejected = rules.filter((r) => r.status === "dismissed");

    const refs = new Map(data.posts.filter((p) => p.latest).map((p, i) => [p.id, `P${i + 1}`]));
    const result = await generate({
      action: "results_review",
      userId: auth.userId,
      projectId,
      system: RESULTS_SYSTEM,
      effort: "medium",
      maxTokens: 8000,
      prompt: `<rules>
${kept.map((r) => `- [${r.kind}] ${r.text}`).join("\n") || "(none)"}
</rules>

<rejected_rules>
${rejected.map((r) => `- [${r.kind}] ${r.text}`).join("\n") || "(none)"}
</rejected_rules>

${factsPrompt(data, month, refs)}`,
      schema: resultsReviewSchema,
    });

    const byRef = new Map([...refs.entries()].map(([id, ref]) => [ref, id]));
    const known = new Set(rules.map((r) => normaliseRule(r.text)));
    const fresh = result.rules
      .filter((r) => {
        const key = normaliseRule(r.text);
        if (!key || known.has(key)) return false;
        known.add(key);
        return true;
      })
      .slice(0, 3);
    if (fresh.length > 0) {
      const { error } = await auth.supabase.from("brand_rules").insert(
        fresh.map((r) => ({
          project_id: projectId,
          item_id: byRef.get(r.post.trim()) ?? null,
          kind: r.kind,
          text: r.text.slice(0, 500),
          evidence: r.evidence.slice(0, 600),
          source: "results" as const,
          status: "proposed" as const,
        })),
      );
      if (error) return { error: error.message };
      revalidatePath(`/projects/${projectId}/brain`);
      revalidatePath(`/projects/${projectId}/home`);
    }
    return { observations: result.observations.slice(0, 5), proposed: fresh.length };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}
