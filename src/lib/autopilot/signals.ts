import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AI_MODEL, AiError, anthropic, reserveFor, type Payer } from "@/lib/ai/client";
import type { BrandContext } from "@/lib/ai/draft-options";
import { normaliseUrl, searchedUrls } from "@/lib/ai/research";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { SIGNALS_SYSTEM, signalsSchema } from "./prompts";
import { addDays, type SignalItem, type SignalSource, type SignalsRow } from "./types";

// "This week" scan: one Claude call with web search for timely hooks (news, events, holidays, niche trends),
// citations checked in code against what the search actually returned, stored in market_signals.
// Two actions from the Autopilot budget (it costs about as much as research per search).

const MAX_SEARCHES = 4;
const MAX_CONTINUATIONS = 2;
const MAX_ITEMS = 6;

export type SignalsOutcome = { row: SignalsRow; searches: number };

export async function scanWeek({
  projectId,
  context,
  week,
  today,
  payer,
  deadlineMs,
}: {
  projectId: string;
  context: BrandContext;
  week: string;
  today: string;
  payer: Payer;
  deadlineMs: number;
}): Promise<SignalsOutcome> {
  const started = Date.now();
  const usageId = await reserveFor(payer, projectId, "week_scan");
  await reserveFor(payer, projectId, "week_scan_web");

  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    {
      role: "user",
      content: `${context.text}

Today is ${today}. Find timely hooks for ${today} to ${addDays(today, 13)} (inclusive). If the brand brain doesn't say which country or language market it serves, assume Uzbekistan.`,
    },
  ];
  const responses: Anthropic.Beta.Messages.BetaMessage[] = [];
  let response: Anthropic.Beta.Messages.BetaMessage | null = null;
  try {
    for (let turn = 0; turn <= MAX_CONTINUATIONS; turn += 1) {
      const remaining = deadlineMs - (Date.now() - started);
      if (remaining < 15_000) break;
      response = await anthropic().beta.messages.create(
        {
          model: AI_MODEL,
          max_tokens: 8000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: SIGNALS_SYSTEM,
          messages,
          tools: [{ type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES }],
          output_config: { effort: "low", format: betaZodOutputFormat(signalsSchema) },
        },
        { timeout: remaining, maxRetries: 0 },
      );
      responses.push(response);
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
    }
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError || error instanceof Anthropic.APIUserAbortError) throw new AiError("The weekly scan took too long.");
    if (error instanceof Anthropic.APIError) throw new AiError(`The AI service had a problem (${error.status ?? "network"}).`);
    throw error;
  } finally {
    if (responses.length > 0) {
      const input = responses.reduce((s, r) => s + r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0) + (r.usage.cache_creation_input_tokens ?? 0), 0);
      const output = responses.reduce((s, r) => s + r.usage.output_tokens, 0);
      const { error: logError } = await createAdminClient()
        .from("ai_usage")
        .update({ model: responses[responses.length - 1].model, input_tokens: input, output_tokens: output })
        .eq("id", usageId);
      if (logError) console.error("ai_usage update failed:", logError.message);
    }
  }

  const searches = responses.reduce((s, r) => s + (r.usage.server_tool_use?.web_search_requests ?? 0), 0);
  if (!response || response.stop_reason === "pause_turn") throw new AiError("The weekly scan took too long.");
  if (response.stop_reason === "refusal") throw new AiError("The AI declined the weekly scan.");
  if (response.stop_reason === "max_tokens") throw new AiError("The weekly scan was cut off.");
  const text = response.content.findLast((b) => b.type === "text");
  let parsed;
  try {
    parsed = signalsSchema.parse(JSON.parse(text?.type === "text" ? text.text : ""));
  } catch {
    throw new AiError("The weekly scan returned an unexpected format.");
  }

  // Keep only citations web search really returned; uncited "evidence" becomes an assumption.
  const web = searchedUrls(responses);
  const used = new Map<string, SignalSource>();
  const items: SignalItem[] = parsed.items.slice(0, MAX_ITEMS).map((item) => {
    const urls = [...new Set(item.source_urls.map(normaliseUrl).filter((u): u is string => u !== null && web.has(u)))];
    for (const url of urls) used.set(url, { title: web.get(url) || url, url });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : "";
    return { ...item, date, source_urls: urls, basis: item.basis === "evidence" && urls.length > 0 ? "evidence" : "assumption" };
  });
  const sources = [...used.values()];

  const { data, error } = await createAdminClient()
    .from("market_signals")
    .upsert(
      { project_id: projectId, week, items: items as unknown as NonNullable<Json>, sources: sources as unknown as NonNullable<Json>, created_at: new Date().toISOString() },
      { onConflict: "project_id,week" },
    )
    .select("week, created_at")
    .single();
  if (error) throw new Error(`market_signals write failed: ${error.message}`);
  return { row: { week: data.week, created_at: data.created_at, items, sources }, searches };
}

/** Compact block for the planning prompt. */
export function signalsForPrompt(row: SignalsRow | null): string {
  if (!row || row.items.length === 0) return "<this_week>\n(none found)\n</this_week>";
  const lines = row.items.map(
    (i) => `- [${i.kind}${i.date ? `, ${i.date}` : ""}] ${i.title}: ${i.why_it_matters} Idea: ${i.post_idea} [${i.basis}]`,
  );
  return `<this_week>\n${lines.join("\n")}\n</this_week>`;
}
