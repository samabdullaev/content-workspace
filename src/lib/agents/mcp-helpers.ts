import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { z } from "zod";
import { AiError } from "@/lib/ai/client";
import { AgentError } from "./auth";

// Shared by the MCP tool modules (tools.ts, learning.ts): argument schemas, result shapes, error handling.

export const MAX_BODY = 20_000;
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");
export const brandArg = z.string().trim().min(1).max(200).describe("Brand id (UUID) or exact brand name, from list_brands.");
export const postArg = z.string().trim().min(1).max(64).describe("Post id (UUID), from list_posts or create_post.");

export type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

export function ok(value: unknown): ToolResult {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] };
}

/** Expected problems (bad input, no access, AI cap) go back to the agent as tool errors it can act on. */
export async function run(fn: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof AgentError || err instanceof AiError) {
      return { content: [{ type: "text", text: err.message }], isError: true };
    }
    console.error("mcp tool failed", err);
    return { content: [{ type: "text", text: "Something went wrong on Postbrain's side. Try again in a moment." }], isError: true };
  }
}

// SQLSTATEs the agent_* database functions raise with a message written for the agent
// (supabase/migrations/20261220020100_agent_learning.sql): not found, no right, bad input, limit reached.
const AGENT_FACING_CODES = new Set(["P0002", "42501", "22023", "54000"]);

/** Turns a database function error into an AgentError when its message is meant for the agent. */
export function rpcError(error: PostgrestError): Error {
  return AGENT_FACING_CODES.has(error.code) ? new AgentError(error.message) : new Error(error.message);
}
