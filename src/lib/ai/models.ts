// Claude models Postbrain uses and their list prices: the one place to change either.
// Pure module (no server-only, no path aliases) so scripts/eval-drafts.mjs can import it too.

export const OPUS = "claude-opus-5-5";
export const SONNET = "claude-sonnet-5-5";
export const HAIKU = "claude-haiku-5-5";
export type AiModel = typeof OPUS | typeof SONNET | typeof HAIKU;

/** Default for writing, research and onboarding. Small jobs (rule from edit, check) pass HAIKU. */
export const AI_MODEL: AiModel = OPUS;

/**
 * USD per million tokens. Cache writes (5-minute TTL) cost 1.25x input. Batch requests cost half of every rate.
 * Haiku 5.5 prices hold for prompts up to 100K tokens; ours are far below that.
 */
export const MODEL_PRICES: Record<AiModel, { input: number; output: number; cacheRead: number }> = {
  [OPUS]: { input: 4, output: 20, cacheRead: 0.2 },
  [SONNET]: { input: 2, output: 10, cacheRead: 0.1 },
  [HAIKU]: { input: 0.1, output: 0.5, cacheRead: 0.01 },
};
export const CACHE_WRITE_MULTIPLIER = 1.25;
export const BATCH_DISCOUNT = 0.5;
/** Server-side web search, per search. */
export const PER_WEB_SEARCH_USD = 0.01;

/** Haiku has no server-side refusal fallback: never send the fallbacks beta/param to it. */
export function supportsServerFallback(model: string): boolean {
  return model !== HAIKU;
}

export type TokenUsage = {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens?: number | null;
  cache_write_tokens?: number | null;
  batch?: boolean | null;
};

/** Cost of one logged call (an ai_usage row). Unknown models are priced as Opus, the most expensive we use. */
export function usageCostUsd(u: TokenUsage): number {
  const price = MODEL_PRICES[u.model as AiModel] ?? MODEL_PRICES[OPUS];
  const usd =
    (u.input_tokens * price.input +
      (u.cache_write_tokens ?? 0) * price.input * CACHE_WRITE_MULTIPLIER +
      (u.cache_read_tokens ?? 0) * price.cacheRead +
      u.output_tokens * price.output) /
    1_000_000;
  return u.batch ? usd * BATCH_DISCOUNT : usd;
}
