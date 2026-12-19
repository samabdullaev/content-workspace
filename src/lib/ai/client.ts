import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export const AI_MODEL = "claude-opus-5-5";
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

type GenerateArgs<T extends z.ZodType> = Payer & {
  action: string;
  projectId: string;
  system: string;
  /**
   * Optional brand context (loadBrandContext().text). Sent ahead of `prompt` as a cached block,
   * so repeated calls of the same action within 5 minutes read it from the prompt cache.
   */
  context?: string;
  prompt: string;
  schema: T;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
};

// One structured AI call: daily cap → Claude (with refusal fallback) → usage log → schema-checked result.
export async function generate<T extends z.ZodType>(args: GenerateArgs<T>): Promise<z.infer<T>> {
  const { action, projectId, system, context, prompt, schema, effort = "medium", maxTokens = 16000 } = args;
  const usageId = await reserveFor(args, projectId, action);

  let response;
  try {
    response = await anthropic().beta.messages.parse({
      model: AI_MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [
        {
          role: "user",
          content: context
            ? [
                { type: "text", text: context, cache_control: { type: "ephemeral" } },
                { type: "text", text: prompt },
              ]
            : prompt,
        },
      ],
      output_config: { effort, format: betaZodOutputFormat(schema) },
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) throw new AiError("The AI is busy right now. Try again in a minute.");
    if (error instanceof Anthropic.APIError) throw new AiError("The AI service had a problem. Please try again.");
    throw error;
  }

  // The reserved row already counts toward the cap; fill in what the call actually used.
  const { error: logError } = await createAdminClient()
    .from("ai_usage")
    .update({ model: response.model, input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens })
    .eq("id", usageId);
  if (logError) console.error("ai_usage update failed:", logError.message);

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
