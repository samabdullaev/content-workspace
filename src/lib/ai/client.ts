import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { AI_MODEL, supportsServerFallback, type AiModel } from "./models";

export { AI_MODEL, HAIKU, OPUS, SONNET, type AiModel } from "./models";
// Free-plan fair-use cap (docs/decisions.md). Counted across all AI actions, per user, per UTC day.
export const DAILY_AI_LIMIT = 60;

export class AiError extends Error {}

let client: Anthropic | null = null;
export function anthropic() {
  // Reads ANTHROPIC_API_KEY from the server environment; never exposed to the browser.
  client ??= new Anthropic();
  return client;
}

// Reserve one action atomically (DB function locks per user), so parallel requests can't exceed the cap.
// Exported for calls generate() can't make (server tools: market research).
export async function reserveUsage(userId: string, projectId: string, action: string): Promise<number> {
  const { data, error } = await createAdminClient().rpc("reserve_ai_usage", {
    p_user_id: userId,
    p_project_id: projectId,
    p_action: action,
    p_model: AI_MODEL,
    p_daily_limit: DAILY_AI_LIMIT,
  });
  if (error) {
    if (error.message.includes("daily_ai_limit_reached")) {
      throw new AiError(`You've used today's ${DAILY_AI_LIMIT} AI actions. They reset at midnight UTC.`);
    }
    // Monthly credits (plans migration): the database writes the user-facing message.
    if (error.hint === "out_of_credits") throw new AiError(error.message);
    throw new Error(`reserve_ai_usage failed: ${error.message}`);
  }
  return data;
}

/**
 * Reserves one AI action and returns its ai_usage row id. The default is the signed-in user's daily cap
 * (reserveUsage); Autopilot passes its own per-brand weekly budget (src/lib/autopilot/budget.ts).
 */
export type UsageReserver = (action: string) => Promise<number>;

/** Who pays for a call: a user's daily cap, or a system budget. */
export type Payer = { userId: string; reserve?: undefined } | { userId?: undefined; reserve: UsageReserver };

/** Reserve one action for whoever pays. */
export function reserveFor(payer: Payer, projectId: string, action: string): Promise<number> {
  return payer.reserve ? payer.reserve(action) : reserveUsage(payer.userId, projectId, action);
}

export type Effort = "low" | "medium" | "high";

/** What one structured call sends; generate() and the Autopilot batch build their requests from this. */
export type CallSpec = {
  system: string;
  /**
   * Brand context (loadBrandContext().text, or a slimmer brand block). Sent as its own block ahead of `prompt`
   * with a cache breakpoint, so the stable prefix (system + context) is read from the prompt cache when the
   * same action runs again for the brand within 5 minutes (cache reads cost 5% of input on Opus 5.5).
   * Keep anything that changes per call (dates, notes, the post) in `prompt`, never here.
   */
  context?: string;
  prompt: string;
  /** Opus 5.5 by default. Pass HAIKU only for small classification/extraction jobs. */
  model?: AiModel;
  effort?: Effort;
  maxTokens?: number;
};

/** model, max_tokens, system and messages for a call (no output format, no fallbacks). */
export function requestBase({ system, context, prompt, model = AI_MODEL, maxTokens = 16000 }: CallSpec) {
  return {
    model,
    max_tokens: maxTokens,
    system,
    messages: [
      {
        role: "user" as const,
        content: context
          ? [
              { type: "text" as const, text: context, cache_control: { type: "ephemeral" as const } },
              { type: "text" as const, text: prompt },
            ]
          : prompt,
      },
    ],
  };
}

/** A Message Batches request for the same call (no refusal fallbacks: the Batches API rejects them). */
export function batchParams<T extends z.ZodType>(spec: CallSpec & { schema: T }): Anthropic.Messages.MessageCreateParamsNonStreaming {
  return { ...requestBase(spec), output_config: { effort: spec.effort ?? "medium", format: zodOutputFormat(spec.schema) } };
}

type UsageLike = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

/**
 * Fill in a reserved ai_usage row with what the call(s) used. input_tokens is uncached input only;
 * cache reads and writes have their own columns, so cost is priced right (src/lib/ai/models.ts usageCostUsd).
 */
export async function logUsage(usageId: number, model: string, usages: UsageLike[], opts: { batch?: boolean } = {}) {
  if (usages.length === 0) return;
  const sum = (f: (u: UsageLike) => number | null | undefined) => usages.reduce((s, u) => s + (f(u) ?? 0), 0);
  const { error } = await createAdminClient()
    .from("ai_usage")
    .update({
      model,
      input_tokens: sum((u) => u.input_tokens),
      output_tokens: sum((u) => u.output_tokens),
      cache_read_tokens: sum((u) => u.cache_read_input_tokens),
      cache_write_tokens: sum((u) => u.cache_creation_input_tokens),
      batch: opts.batch ?? false,
    })
    .eq("id", usageId);
  if (error) console.error("ai_usage update failed:", error.message);
}

/** Checks a finished message and returns its schema-checked JSON (used for batch results; generate() parses via the SDK). */
export function parseStructured<T extends z.ZodType>(message: Anthropic.Messages.Message, schema: T): z.infer<T> {
  if (message.stop_reason === "refusal") throw new AiError("The AI declined this request. Try rewording your notes.");
  if (message.stop_reason === "max_tokens") throw new AiError("The AI response was cut off. Try with shorter input.");
  const text = message.content.findLast((b) => b.type === "text");
  try {
    return schema.parse(JSON.parse(text?.type === "text" ? text.text : ""));
  } catch {
    throw new AiError("The AI returned an unexpected format. Please try again.");
  }
}

type GenerateArgs<T extends z.ZodType> = Payer &
  CallSpec & {
    action: string;
    projectId: string;
    schema: T;
    /** An ai_usage row already reserved for this call (e.g. a batch request retried synchronously). */
    usageId?: number;
  };

// One structured AI call: cap → Claude (refusal fallback where the model has one) → usage log → schema-checked result.
export async function generate<T extends z.ZodType>(args: GenerateArgs<T>): Promise<z.infer<T>> {
  const { action, projectId, schema, effort = "medium" } = args;
  const model = args.model ?? AI_MODEL;
  const usageId = args.usageId ?? (await reserveFor(args, projectId, action));

  let response;
  try {
    response = await anthropic().beta.messages.parse({
      ...requestBase(args),
      // Server-side fallback reroutes a refused request inside the same call. Haiku 5.5 has none.
      ...(supportsServerFallback(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      output_config: { effort, format: betaZodOutputFormat(schema) },
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) throw new AiError("The AI is busy right now. Try again in a minute.");
    if (error instanceof Anthropic.APIError) throw new AiError("The AI service had a problem. Please try again.");
    throw error;
  }

  // The reserved row already counts toward the cap; fill in what the call actually used.
  await logUsage(usageId, response.model, [response.usage]);

  if (response.stop_reason === "refusal") {
    throw new AiError("The AI declined this request. Try rewording your notes.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new AiError("The AI response was cut off. Try with shorter input.");
  }
  if (!response.parsed_output) {
    throw new AiError("The AI returned an unexpected format. Please try again.");
  }
  return response.parsed_output as z.infer<T>;
}
