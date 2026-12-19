import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AI_MODEL, AiError, anthropic, reserveUsage } from "@/lib/ai/client";
import { createAdminClient } from "@/lib/supabase/admin";

// Website summary. Our server never fetches the site (SSRF): Claude's server-side web fetch tool does,
// limited to the site's own domain, in one call. Code checks which pages were really fetched and
// stores those URLs as the citation.

const MAX_FETCHES = 3;
const DEADLINE_MS = 120_000;

export const websiteSummarySchema = z.object({
  business: z.string().describe("One or two sentences: what the business does and for whom, from the pages only."),
  offers: z.array(z.string()).describe("Products or services named on the pages, up to 6, short."),
  audience: z.string().describe("Who the site speaks to, from the pages. Empty if unclear."),
  tone: z.string().describe("How the site sounds: formal/casual, word choices, recurring phrases. One or two sentences."),
  phrases: z.array(z.string()).describe("Up to 5 short phrases or slogans copied word for word from the pages."),
  readable: z.boolean().describe("False if the pages couldn't be read or had no real content."),
});
export type WebsiteSummary = z.infer<typeof websiteSummarySchema> & { pages: string[] };

const SYSTEM = `You read a business's own website and summarise it for its content team.
Fetch the URL you are given. If the home page links to an About page on the same site, fetch it too. Do not fetch other sites.
Use only what the pages say. Never invent offers, numbers or claims. Keep the summary in English, but copy phrases in their original language.
If the pages can't be read, set readable to false and leave the other fields short.`;

function fetchedUrls(responses: Anthropic.Beta.BetaMessage[]): string[] {
  const urls = new Set<string>();
  for (const res of responses) {
    for (const block of res.content) {
      if (block.type === "web_fetch_tool_result" && block.content.type === "web_fetch_result") urls.add(block.content.url);
    }
  }
  return [...urls];
}

export async function summariseWebsite(url: URL, userId: string, projectId: string): Promise<WebsiteSummary> {
  const started = Date.now();
  const usageId = await reserveUsage(userId, projectId, "history_website");
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: "user", content: `Summarise this website: ${url.toString()}` }];
  const responses: Anthropic.Beta.BetaMessage[] = [];
  let response: Anthropic.Beta.BetaMessage | null = null;

  try {
    for (let turn = 0; turn < 3; turn += 1) {
      const remaining = DEADLINE_MS - (Date.now() - started);
      if (remaining < 15_000) break;
      response = await anthropic().beta.messages.create(
        {
          model: AI_MODEL,
          max_tokens: 4000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: SYSTEM,
          messages,
          tools: [
            {
              type: "web_fetch_20260318",
              name: "web_fetch",
              max_uses: MAX_FETCHES,
              allowed_domains: [url.hostname],
              max_content_tokens: 8_000,
            },
          ],
          output_config: { effort: "low", format: betaZodOutputFormat(websiteSummarySchema) },
        },
        { timeout: remaining, maxRetries: 0 },
      );
      responses.push(response);
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
    }
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError || error instanceof Anthropic.APIUserAbortError) {
      throw new AiError("Reading the website took too long.");
    }
    if (error instanceof Anthropic.RateLimitError) throw new AiError("The AI is busy right now. Try again in a minute.");
    if (error instanceof Anthropic.APIError) throw new AiError("The AI service had a problem reading the website.");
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

  if (!response || response.stop_reason === "pause_turn") throw new AiError("Reading the website took too long.");
  if (response.stop_reason === "refusal") throw new AiError("The AI declined to read this website.");
  const text = response.content.findLast((b) => b.type === "text");
  let parsed: z.infer<typeof websiteSummarySchema>;
  try {
    parsed = websiteSummarySchema.parse(JSON.parse(text?.type === "text" ? text.text : ""));
  } catch {
    throw new AiError("The AI returned an unexpected format for the website.");
  }
  const pages = fetchedUrls(responses);
  // No page actually fetched means the summary can't be grounded: don't store a guess.
  if (pages.length === 0 || !parsed.readable) throw new AiError("Couldn't read that website. Check the address, or skip it.");
  return {
    business: parsed.business.slice(0, 600),
    offers: parsed.offers.slice(0, 6).map((o) => o.slice(0, 160)),
    audience: parsed.audience.slice(0, 400),
    tone: parsed.tone.slice(0, 400),
    phrases: parsed.phrases.slice(0, 5).map((p) => p.slice(0, 160)),
    readable: true,
    pages,
  };
}

/** The summary as stored in imported_posts.text (plain text the learning prompt and UI both read). */
export function websiteSummaryText(s: WebsiteSummary): string {
  return [
    `What it does: ${s.business}`,
    s.offers.length > 0 ? `Offers: ${s.offers.join("; ")}` : "",
    s.audience ? `Audience: ${s.audience}` : "",
    `Tone: ${s.tone}`,
    s.phrases.length > 0 ? `Phrases from the site: ${s.phrases.map((p) => `"${p}"`).join("; ")}` : "",
    `Pages read: ${s.pages.join(", ")}`,
  ]
    .filter(Boolean)
    .join("\n");
}
