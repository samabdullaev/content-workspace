import "server-only";
import { z } from "zod";
import { marketBriefSchema, type MarketBriefOutput } from "@/lib/ai/prompts/research";
import type { ChannelStats } from "@/lib/research/channel-stats";
import type { Db } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Market briefs: one row per research run in market_briefs; the newest row is the current brief.

/** What market_briefs.brief holds: the model's brief after code checked every citation (src/lib/ai/research.ts). */
export type MarketBrief = Omit<MarketBriefOutput, "sources"> & { web_searches: number };
export type BriefSource = { title: string; url: string; kind: "web" | "telegram" };
export type ResearchInputs = { handles: string[]; notes: string };
export type ChannelFailure = { handle: string; error: string };

export type MarketBriefRow = {
  id: string;
  created_at: string;
  brief: MarketBrief;
  sources: BriefSource[];
  channel_stats: ChannelStats[];
  inputs: ResearchInputs & { failed?: ChannelFailure[] };
};

const storedRow = z.object({
  id: z.string(),
  created_at: z.string(),
  brief: marketBriefSchema.omit({ sources: true }).extend({ web_searches: z.number() }),
  sources: z.array(z.object({ title: z.string(), url: z.string(), kind: z.enum(["web", "telegram"]) })),
  channel_stats: z.array(z.object({ handle: z.string(), url: z.string(), title: z.string() }).passthrough()),
  inputs: z.object({ handles: z.array(z.string()), notes: z.string() }).passthrough(),
});

export async function loadLatestBrief(projectId: string, db?: Db): Promise<MarketBriefRow | null> {
  const supabase = db ?? (await createClient());
  const { data, error } = await supabase
    .from("market_briefs")
    .select("id, created_at, brief, sources, channel_stats, inputs")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  // Rows are written only by runMarketResearch (server-only), but stored JSON is still checked
  // before use so a bad row degrades to "no brief" instead of breaking pages and AI context.
  const parsed = storedRow.safeParse(data);
  return parsed.success ? (data as unknown as MarketBriefRow) : null;
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Compact brief for every AI call's brand context. Labels evidence vs assumption so the model weighs them. */
export function briefForPrompt(row: MarketBriefRow): string {
  const b = row.brief;
  const tag = (basis: string) => (basis === "evidence" ? "[evidence]" : "[assumption]");
  const lines = [
    `Market research from ${row.created_at.slice(0, 10)}. [evidence] items cite sources or public Telegram previews (numbers approximate); [assumption] items are unverified.`,
    `Summary: ${cut(b.market_summary, 450)}`,
    "Audience:",
    ...b.audience_insights.slice(0, 4).map((a) => `- ${tag(a.basis)} ${cut(a.insight, 180)}`),
    "Recommended pillars:",
    ...b.recommended_pillars.map((p) => `- ${p.name} (${p.goal}, ${p.format}, ${p.per_month}/month): ${cut(p.description, 160)} Why: ${cut(p.why, 180)} ${tag(p.basis)}`),
    "Competitor signals:",
    ...b.competitors.slice(0, 4).map((c) => `- ${c.name}: ${cut(c.what_seems_to_work, 180)} ${tag(c.basis)}`),
    "Opportunities:",
    ...b.opportunities.slice(0, 3).map((o) => `- ${cut(o.opportunity, 160)} ${tag(o.basis)}`),
    "Avoid:",
    ...b.avoid.slice(0, 3).map((a) => `- ${cut(a.point, 160)}`),
  ];
  return `<market_brief>
${lines.join("\n")}
</market_brief>`;
}
