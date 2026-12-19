import { createMcpHandler } from "@modelcontextprotocol/server";
import { authenticate } from "@/lib/agents/auth";
import { buildMcpServer } from "@/lib/agents/tools";

// Postbrain MCP server (Streamable HTTP), for Claude Code, Cursor, Claude Desktop and any MCP client.
// Auth: Authorization: Bearer pb_live_… (Account → AI agents & API). Stateless: every request is checked
// against the key and the user's current memberships, then served by a fresh server bound to that key.
// Serves both the 2026-07-28 protocol and 2025-era clients (the SDK's stateless legacy fallback).
// Tools and payloads: docs/api.md.

// write_drafts runs one AI call (up to about a minute).
export const maxDuration = 120;

async function handle(request: Request): Promise<Response> {
  const auth = await authenticate(request.headers.get("authorization"));
  if (!auth.ok) {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: auth.error } },
      {
        status: auth.status,
        headers: auth.status === 401 ? { "WWW-Authenticate": 'Bearer realm="postbrain"' } : { "Retry-After": "60" },
      },
    );
  }
  const handler = createMcpHandler(() => buildMcpServer(auth.principal), {
    responseMode: "json",
    maxRequestBodySize: 256 * 1024,
    onerror: (error) => console.error("mcp error", error.message),
  });
  return handler.fetch(request);
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
