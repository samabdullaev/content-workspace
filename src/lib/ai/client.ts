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
function anthropic() {
  // Reads ANTHROPIC_API_KEY from the server environment; never exposed to the browser.
  client ??= new Anthropic();
  return client;
}

async function assertUnderDailyLimit(userId: string) {
  const admin = createAdminClient();
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count, error } = await admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());
  if (error) throw new Error(`ai_usage count failed: ${error.message}`);
  if ((count ?? 0) >= DAILY_AI_LIMIT) {
    throw new AiError(`You've used today's ${DAILY_AI_LIMIT} AI actions. They reset at midnight UTC.`);
  }
}

type GenerateArgs<T extends z.ZodType> = {
  action: string;
  userId: string;
  projectId: string | null;
  system: string;
  prompt: string;
  schema: T;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
};

// One structured AI call: daily cap → Claude (with refusal fallback) → usage log → schema-checked result.
export async function generate<T extends z.ZodType>({
  action,
  userId,
  projectId,
  system,
  prompt,
  schema,
  effort = "medium",
  maxTokens = 16000,
}: GenerateArgs<T>): Promise<z.infer<T>> {
  await assertUnderDailyLimit(userId);

  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: prompt }],
    output_config: { effort, format: betaZodOutputFormat(schema) },
  });

  const { error: logError } = await createAdminClient()
    .from("ai_usage")
    .insert({
      user_id: userId,
      project_id: projectId,
      action,
      model: response.model,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
    });
  if (logError) console.error("ai_usage insert failed:", logError.message);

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
