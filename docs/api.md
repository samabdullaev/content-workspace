# Postbrain API: AI agents (MCP) and webhooks

Set up in the app: **Account → AI agents & API** (`/account/agents`, also in the user menu and ⌘K).

## Auth: API keys

- Create a key in the **API keys** tab. The key (`pb_live_` + 43 characters) is shown **once**; only its sha256 is stored.
- Send it on every request: `Authorization: Bearer pb_live_…`
- A key acts as **you**, limited by your role on each brand (read live on every request):
  - **Read only** keys never change anything.
  - **Read and write** keys can change posts only on brands where you are an **owner or editor**. On brands where you're a reviewer they stay read-only.
  - A key can be limited to some brands; by default it reaches all your brands, including ones you join later.
- Limits: 10 active keys per user, 60 requests a minute per key (HTTP 429 after that). Revoking a key stops it at once.
- AI drafting through a key counts toward the same daily AI actions as the app (60 a day per user, reset at midnight UTC).

## MCP server

URL: `https://postbrain-app.vercel.app/api/mcp` (Streamable HTTP, stateless; MCP 2025-era and 2026-07-28 clients).

**Claude Code**

```bash
claude mcp add --transport http postbrain https://postbrain-app.vercel.app/api/mcp --header "Authorization: Bearer <key>"
```

**Cursor** (`~/.cursor/mcp.json`)

```json
{ "mcpServers": { "postbrain": { "url": "https://postbrain-app.vercel.app/api/mcp", "headers": { "Authorization": "Bearer <key>" } } } }
```

**Claude Desktop** (`claude_desktop_config.json`, via the `mcp-remote` bridge, needs Node.js)

```json
{
  "mcpServers": {
    "postbrain": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://postbrain-app.vercel.app/api/mcp", "--header", "Authorization:${POSTBRAIN_AUTH}"],
      "env": { "POSTBRAIN_AUTH": "Bearer <key>" }
    }
  }
}
```

### How agents should work with Postbrain

Your assistant writes with **your own tokens**; Postbrain keeps the brand brain and learns from your corrections. **We never read your chats**: the assistant only sends a proposed rule (with your words as evidence) or a finished draft.

The server's `instructions` (sent at `initialize`) and the tool descriptions tell every agent to:

1. Call `get_brand_brain` before writing, and follow its rules exactly.
2. Write in the brand's / channel's language.
3. Never invent facts: leave visible `[slots]` for anything missing.
4. Prefer writing itself + `submit_draft` over `write_drafts` (saves your Postbrain credits), and fix what the returned checks flag.
5. When you correct it or state a lasting preference ("don't use hype words"), call `propose_rule` with your words as evidence. You accept or dismiss it in Postbrain (Brain → Rules or Home, labelled **From your AI assistant**).

Prompt: `brand_brief` (`brand`) loads those rules plus the brand brain into the conversation (clients that support MCP prompts, e.g. as a slash command).

### Tools

`brand` is a brand id or its exact name (from `list_brands`). `post` is a post id. Write tools need a read-and-write key and an owner/editor role on the brand.

| Tool | Input | What it does |
| --- | --- | --- |
| `list_brands` | none | Brands the key reaches, your role, and `can_write`. |
| `get_brand_brain` | `brand` | The full brand context every Postbrain AI call uses: positioning, audience, tone, active rules, voice samples, channels, pillars, glossary, reference posts, latest market research. |
| `get_market_brief` | `brand` | Latest market research (audience, pillars, competitors, opportunities, avoid) with sources. |
| `list_channels` | `brand` | Channels with platform, language, role and `auto_publish` (Telegram connected). |
| `list_posts` | `brand`, `status?`, `from?`, `to?` (YYYY-MM-DD, planned date), `limit?` (≤100) | Posts, newest planned date first. |
| `get_post` | `post` | Title, notes, text, status, dates, channel, publish result, draft options, app link. |
| `create_post` (write) | `brand`, `title`, `notes?`, `date?`, `channel?` | Adds an idea (source `mcp`). |
| `write_drafts` (write) | `post`, `notes?` | Postbrain's AI writes three options (typical, bold, rare) in the brand's voice. Ideas and drafts only. Uses 1 daily AI action; agents are told to prefer `submit_draft`. |
| `submit_draft` (write) | `post`, `text`, `agent_name?` (≤40) | Saves a draft the agent wrote as the post's chosen draft option (label `agent`, shown as "Your AI"; a new submission replaces the last one, Postbrain's own options stay unpicked), sets the post text and moves idea / in review → drafting. Appends the starred signature if missing. Returns Postbrain's deterministic checks: `blocks_approval` (empty slots, Telegram limits/buttons, same rule as approve/schedule), `empty_slots`, `ai_sounding_phrases`, `platform` warnings, `language_notes` (Uzbek script vs channel), `all_clear`. No AI credits. When you edit and the post leaves editing in Postbrain, learn-from-edit compares your text with this draft and proposes rules. |
| `propose_rule` (write) | `brand`, `kind` (never/always/style), `text` (3–500), `evidence` (≤600, the user's words), `post?` | Adds a **proposed** rule, source `agent`. Duplicates of any existing rule on the brand (active, proposed or dismissed; compared ignoring case, spacing and punctuation) are not added: the result says `duplicate` and the existing status. Limits per brand: 10 assistant proposals an hour, 20 waiting for an answer. |
| `update_post_text` (write) | `post`, `body` | Saves the post text. Before approval only (idea, drafting, in review). |
| `send_for_review` (write) | `post` | Idea/drafting → in review (needs text). |
| `schedule_post` (write) | `post`, `at` (ISO 8601 with offset) | Approved posts only, with a connected Telegram channel, same checks as the editor. Approval itself is always done by a person in Postbrain. |

Errors a tool can explain (no access, wrong status, daily cap) come back as tool results with `isError: true`. Bad or revoked keys get HTTP 401; too many requests get 429.

Example prompts: "Plan next week's posts for UzTech and draft them in our voice." · "UzTech uchun keyingi haftaga postlar rejasini tuz va ularni bizning uslubimizda yoz."

## Webhooks

Per brand, owners and editors: **Webhooks** tab → endpoint URL + events. The signing secret (`whsec_…`) is shown **once**. Up to 5 per brand.

URL rules (checked when saving **and** before every send): `https://` only, port 443, no user/password, the host must resolve only to public addresses (private, loopback, link-local, CGNAT, cloud-metadata and other special IPv4/IPv6 ranges are refused), and the connection goes to the address that was checked. Redirects are not followed, the timeout is 5 seconds, the response body is ignored. Any 2xx is success.

Retries: after 1, 5, 30 and 120 minutes, then the delivery is marked failed. Recent deliveries and their status show in the tab.

### Events

| Event | When | `data` |
| --- | --- | --- |
| `post.published` | A post was published (or marked as posted). | `post` |
| `post.failed` | Publishing failed. | `post`, `error` |
| `review.approved` | A post in review was approved (team or client link). | `post`, `reviewer`, `via_review_link` |
| `review.changes_requested` | A "changes requested" comment (team or client link). | `post`, `reviewer`, `via_review_link`, `comment` |
| `autopilot.ready` | A finished weekly Autopilot run left posts waiting (once per week). | `week`, `ready_for_review`, `ideas_planned`, `drafts_written` |
| `ping` | "Send test event" button (sent once, no retries). | `message` |

### Request

```http
POST <your url>
Content-Type: application/json
User-Agent: Postbrain-Webhooks/1.0
X-Postbrain-Event: post.published
X-Postbrain-Signature: t=1766221200,v1=5f2c…
```

```json
{
  "id": "6f1c2c7e-…",
  "type": "post.published",
  "created_at": "2026-12-20T09:00:03.120Z",
  "brand": { "id": "61b3…", "name": "UzTech" },
  "data": {
    "post": {
      "id": "0786…",
      "title": "Friday meetup recap",
      "status": "published",
      "channel_id": "b72c…",
      "planned_for": "2026-12-20",
      "scheduled_at": "2026-12-20T09:00:00+00:00",
      "published_at": "2026-12-20T09:00:02+00:00",
      "published_url": null,
      "app_url": "https://postbrain-app.vercel.app/projects/61b3…/items/0786…"
    }
  }
}
```

`id` stays the same across retries: use it to ignore duplicates.

### Verify the signature

`v1` = hex HMAC-SHA256 of `t + "." + raw body` with your signing secret. Reject old timestamps (e.g. older than 5 minutes) to stop replays.

```js
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyPostbrain(rawBody, header, secret, toleranceSeconds = 300) {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=")));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const given = Buffer.from(parts.v1 ?? "", "hex");
  return given.length === 32 && timingSafeEqual(given, Buffer.from(expected, "hex"));
}
```

Use the raw request body exactly as received (before JSON parsing).

## Internals

- Migration: `supabase/migrations/20261220003000_agents_api.sql` (tables `api_keys`, `webhooks`, `webhook_deliveries`; key/secret creation, key resolution and delivery claiming are database functions).
- MCP: `src/app/api/mcp/route.ts`, `src/lib/agents/{auth,tools}.ts` (official SDK `@modelcontextprotocol/server`).
- Webhooks: triggers fill the `webhook_deliveries` outbox; pg_cron calls `src/app/api/cron/webhooks/route.ts` every minute when something is due (Vault secrets `webhooks_cron_url` and `publish_cron_secret`). Sender: `src/lib/webhooks/{ssrf,deliver}.ts`.
- Learning from agents: `supabase/migrations/20261220020000_agent_learning_enums.sql` (`rule_source` / `option_label` value `agent`) and `20261220020100_agent_learning.sql` (`draft_options.agent_name`, `rule_text_key()`, server-only `agent_propose_rule()` / `agent_submit_draft()`, which re-check the key's brand access in the same transaction). Tools: `src/lib/agents/learning.ts`.
- Tests: `npm run test:rls` (`tests/rls-agents.mjs`, `tests/rls-agent-learning.mjs`), `npm run test:webhooks` (SSRF guard and signature). Live MCP check against a running app (temporary demo key, cleaned up): `node --env-file=.env.local tests/mcp-learning.smoke.mjs http://localhost:3100`.
