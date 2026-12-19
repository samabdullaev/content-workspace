import "server-only";
import { generate, type Payer } from "@/lib/ai/client";
import { RESULTS_SYSTEM, resultsReviewSchema } from "@/lib/ai/prompts/results";
import { FORMAT_LABELS, PLATFORMS } from "@/lib/constants";
import { dayLabel } from "@/lib/data/brand-pulse";
import type { Db } from "@/lib/supabase/admin";
import { loadResults, type ResultsData } from "./data";
import { formatPercent, METRIC_KEYS, MIN_POSTS, monthLabel } from "./stats";

// "What worked": the one review core. Called by the Results page action (user's session and daily cap)
// and by Autopilot (admin client and its weekly budget). Callers check who may run it.

export type Observation = { text: string; evidence: string; strength: "weak" | "moderate" };

export type ReviewOutcome = { error: string } | { observations: Observation[]; proposed: number; withResults: number };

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
export async function runResultsReview({ db, projectId, month, payer }: { db: Db; projectId: string; month: string; payer: Payer }): Promise<ReviewOutcome> {
  const data = await loadResults(projectId, month, db);
  // No AI call on too little data: the answer would be a guess.
  if (data.summary.withResults < MIN_POSTS) {
    return { error: `Log results for at least ${MIN_POSTS} posts first (${data.summary.withResults} so far).` };
  }

  const { data: rules, error: rulesError } = await db.from("brand_rules").select("kind, text, status").eq("project_id", projectId);
  if (rulesError) return { error: rulesError.message };
  const kept = rules.filter((r) => r.status !== "dismissed");
  const rejected = rules.filter((r) => r.status === "dismissed");

  const refs = new Map(data.posts.filter((p) => p.latest).map((p, i) => [p.id, `P${i + 1}`]));
  const result = await generate({
    ...payer,
    action: "results_review",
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
    const { error } = await db.from("brand_rules").insert(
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
  }
  return { observations: result.observations.slice(0, 5), proposed: fresh.length, withResults: data.summary.withResults };
}
