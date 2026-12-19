import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AI_MODEL, AiError, anthropic, reserveFor, type Payer } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { RESEARCH_SYSTEM, marketBriefSchema, type MarketBriefOutput } from "@/lib/ai/prompts/research";
import { TelegramPreviewError, fetchChannelPage } from "@/lib/onboarding/telegram-preview";
import { computeChannelStats, statsForPrompt, type ChannelStats } from "@/lib/research/channel-stats";
import { createAdminClient, type Db } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { BriefSource, ChannelFailure, MarketBrief, MarketBriefRow, ResearchInputs } from "@/lib/research/brief";

// Market research: read named Telegram channels (code computes the numbers), then one Claude call with
// Anthropic's server-side web search returns a structured brief. Our server fetches only t.me/s/<handle>;
// all other web access happens inside Claude's web search tool. Counted as 2 AI actions (it costs ~10 drafts).

const MAX_SEARCHES = 5;
const MAX_CONTINUATIONS = 2;
// The page sets maxDuration = 300; leave room for the Telegram reads and the database write.
const DEADLINE_MS = 270_000;

async function readChannels(handles: string[]) {
  const results = await Promise.allSettled(handles.map((h) => fetchChannelPage(h)));
  const stats: ChannelStats[] = [];
  const failed: ChannelFailure[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && r.value.posts.length > 0) stats.push(computeChannelStats(r.value, { utcOffsetHours: BRAND_UTC_OFFSET_HOURS }));
    else if (r.status === "fulfilled") failed.push({ handle: handles[i], error: "No posts in the public preview." });
    else failed.push({ handle: handles[i], error: r.reason instanceof TelegramPreviewError ? r.reason.message : "Couldn't read this channel." });
  });
  return { stats, failed };
}

export function normaliseUrl(url: string) {
  try {
    const u = new URL(url.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** Every URL web search actually returned in this run, with its title. Citations are checked against these. */
export function searchedUrls(responses: Anthropic.Beta.BetaMessage[]) {
  const urls = new Map<string, string>();
  for (const res of responses) {
    for (const block of res.content) {
      if (block.type !== "web_search_tool_result" || !Array.isArray(block.content)) continue;
      for (const r of block.content) {
        const key = normaliseUrl(r.url);
        if (key) urls.set(key, r.title);
      }
    }
  }
  return urls;
}

/**
 * Keeps only citations that are real (returned by web search, or a channel we read), and downgrades
 * "evidence" with no remaining citation to "assumption". The model can't launder a guess into a fact.
 */
function verify(output: MarketBriefOutput, web: Map<string, string>, channels: ChannelStats[], searches: number) {
  const telegram = new Map(channels.map((c) => [normaliseUrl(c.url)!, c.title || `@${c.handle}`]));
  const used = new Map<string, BriefSource>();

  const known = (url: string) => {
    const key = normaliseUrl(url);
    if (!key) return null;
    // A post link (t.me/handle/123) counts as the channel's own data.
    const channelKey = key.replace(/^(https:\/\/t\.me\/[A-Za-z0-9_]+)\/\d+$/, "$1");
    if (web.has(key)) return { key, source: { title: web.get(key) || key, url: key, kind: "web" as const } };
    if (telegram.has(channelKey)) return { key, source: { title: telegram.get(channelKey)!, url: key, kind: "telegram" as const } };
    return null;
  };

  function check<T extends { basis: "evidence" | "assumption"; source_urls: string[] }>(item: T): T {
    const urls = [...new Set(item.source_urls.map(known).filter((k) => k !== null).map((k) => k.key))];
    for (const url of urls) used.set(url, known(url)!.source);
    return { ...item, source_urls: urls, basis: item.basis === "evidence" && urls.length > 0 ? "evidence" : "assumption" };
  }

  for (const s of output.sources) {
    const k = known(s.url);
    if (k) used.set(k.key, k.source);
  }

  const { sources: _ignored, ...rest } = output;
  void _ignored;
  const brief: MarketBrief = {
    ...rest,
    audience_insights: output.audience_insights.map(check),
    competitors: output.competitors.map(check),
    opportunities: output.opportunities.map(check),
    recommended_pillars: output.recommended_pillars.slice(0, 5).map((p) => ({ ...check(p), per_month: Math.min(12, Math.max(1, Math.round(p.per_month))) })),
    avoid: output.avoid.map(check),
    web_searches: searches,
  };
  return { brief, sources: [...used.values()] };
}

function userPrompt(contextText: string, stats: ChannelStats[], failed: ChannelFailure[], notes: string) {
  const channelData =
    stats.length > 0
      ? stats.map(statsForPrompt).join("\n\n")
      : "(No competitor channels were given or readable. Find comparable brands through web search.)";
  const failures = failed.length > 0 ? `\nCould not read: ${failed.map((f) => `@${f.handle}`).join(", ")}. Don't guess their numbers.` : "";
  return `${contextText}

<channel_data>
${channelData}${failures}
</channel_data>

<founder_notes>
${notes || "(none)"}
</founder_notes>

Research this brand's market and write the brief. If the brand brain doesn't say which country or language market it serves, assume Uzbekistan and say so in limits.`;
}

type Created = Anthropic.Beta.Messages.BetaMessage;

type ResearchOptions = {
  /** Who pays: the signed-in user (default) or Autopilot's weekly budget. */
  payer?: Payer;
  /** Client for reading brand context; the user's session by default. */
  db?: Db;
  /** Wall-clock limit for the Claude turns; Autopilot runs research next to other steps. */
  deadlineMs?: number;
};

/**
 * One research run, stored as a new market_briefs row (the newest row is the current brief).
 * userId is the person who asked; null for Autopilot runs (no member check, no author).
 */
export async function runMarketResearch(
  projectId: string,
  userId: string | null,
  inputs: ResearchInputs,
  options: ResearchOptions = {},
): Promise<MarketBriefRow> {
  const started = Date.now();
  const deadline = options.deadlineMs ?? DEADLINE_MS;
  const payer: Payer | null = options.payer ?? (userId ? { userId } : null);
  if (!payer) throw new Error("runMarketResearch needs a user or a payer.");
  const context = await loadBrandContext(projectId, options.db);
  if (!context.onboarded) throw new AiError("Build the brand brain first, so research fits this brand.");

  const { stats, failed } = await readChannels(inputs.handles);

  // Two actions against the daily cap; a run costs about as much as ten drafts.
  const usageId = await reserveFor(payer, projectId, "market_research");
  await reserveFor(payer, projectId, "market_research_web");

  const format = betaZodOutputFormat(marketBriefSchema);
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        { type: "text", text: userPrompt(context.text, stats, failed, inputs.notes) },
      ],
    },
  ];
  const responses: Created[] = [];
  let response: Created | null = null;

  try {
    for (let turn = 0; turn <= MAX_CONTINUATIONS; turn += 1) {
      const remaining = deadline - (Date.now() - started);
      if (remaining < 15_000) break;
      response = await anthropic().beta.messages.create(
        {
          model: AI_MODEL,
          max_tokens: 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: RESEARCH_SYSTEM,
          messages,
          tools: [{ type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES }],
          output_config: { effort: "medium", format },
        },
        { timeout: remaining, maxRetries: 0 },
      );
      responses.push(response);
      if (response.stop_reason !== "pause_turn") break;
      // A paused server-tool turn continues when the assistant content is sent back unchanged.
      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
    }
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError || error instanceof Anthropic.APIUserAbortError) {
      throw new AiError("Research took too long and was stopped. Try again with fewer channels.");
    }
    if (error instanceof Anthropic.RateLimitError) throw new AiError("The AI is busy right now. Try again in a minute.");
    if (error instanceof Anthropic.APIError) throw new AiError("The AI service had a problem. Please try again.");
    throw error;
  } finally {
    // Log what the call actually used, even when it failed halfway.
    const input = responses.reduce((sum, r) => sum + r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0) + (r.usage.cache_creation_input_tokens ?? 0), 0);
    const output = responses.reduce((sum, r) => sum + r.usage.output_tokens, 0);
    if (responses.length > 0) {
      const { error: logError } = await createAdminClient()
        .from("ai_usage")
        .update({ model: responses[responses.length - 1].model, input_tokens: input, output_tokens: output })
        .eq("id", usageId);
      if (logError) console.error("ai_usage update failed:", logError.message);
    }
  }

  if (!response || response.stop_reason === "pause_turn") throw new AiError("Research took too long and was stopped. Try again with fewer channels.");
  if (response.stop_reason === "refusal") throw new AiError("The AI declined this research. Try different notes or channels.");
  if (response.stop_reason === "max_tokens") throw new AiError("The research brief was cut off. Please try again.");

  const text = response.content.findLast((b) => b.type === "text");
  let parsed: MarketBriefOutput;
  try {
    parsed = marketBriefSchema.parse(JSON.parse(text?.type === "text" ? text.text : ""));
  } catch {
    throw new AiError("The AI returned an unexpected format. Please try again.");
  }

  const searches = responses.reduce((sum, r) => sum + (r.usage.server_tool_use?.web_search_requests ?? 0), 0);
  const { brief, sources } = verify(parsed, searchedUrls(responses), stats, searches);

  // Server-only write (no insert policy for users). A run takes about a minute, so re-check
  // owner/editor right before saving in case the user's access changed meanwhile.
  const admin = createAdminClient();
  if (userId) {
    const { data: member } = await admin
      .from("project_members")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!member || member.role === "reviewer") throw new AiError("You no longer have edit access to this brand.");
  }
  const { data, error } = await admin
    .from("market_briefs")
    .insert({
      project_id: projectId,
      created_by: userId,
      brief: brief as unknown as NonNullable<Json>,
      sources: sources as unknown as NonNullable<Json>,
      channel_stats: stats as unknown as NonNullable<Json>,
      inputs: { ...inputs, failed } as unknown as NonNullable<Json>,
    })
    .select("id, created_at")
    .single();
  if (error) throw new Error(`market_briefs insert failed: ${error.message}`);

  return { id: data.id, created_at: data.created_at, brief, sources, channel_stats: stats, inputs: { ...inputs, failed } };
}
