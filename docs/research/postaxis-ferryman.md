# PostAxis and Ferryman: competitor research

Researched 18 Dec 2026 (public pages, `llms.txt`, sitemaps, headers, PostAxis app bundle; no signup). **[F]** = read on site, **[I]** = inference.

## 1. PostAxis (postaxis.io)

**What it is [F]:** It calls itself an "agentic social media scheduler for AI agents". You connect your own AI agent (ChatGPT, Claude, Cursor, Codex, n8n; 32 clients listed) to its MCP server; the agent plans, writes and schedules posts, and people review them in a calendar.

**Target user [F]:** founders and builders marketing a product, creators with several accounts, and agencies.

**Features [F]:** 8 platforms (Instagram posts, Reels and carousels; TikTok; YouTube Shorts; X; LinkedIn; Facebook Pages; Threads; Telegram channels). Also:
- multiple accounts per platform, drag-and-drop calendar, queue, drafts, per-account captions, caption templates, X threads, bulk video
- **client approval links**; email alerts when a post fails
- team workspaces with roles (Owner, Admin, Member) and access to only some accounts
- media format/length/aspect checks
- REST API, webhooks, MCP on every plan (Zapier/Make/n8n via HTTP); 8 free SEO "tools". Neither site mentions a browser extension or Notion.

**MCP [F]:** `https://postaxis.io/api/mcp`, Streamable HTTP, sign-in by OAuth 2.1 or a `px_live_` API key. 14 tools, including:
- `get_platform_rules`
- `render_images`: the agent sends SVG and the server renders PNG carousels
- `request_media_upload`: an upload box inside the chat
- `create_posts_bulk`: up to 50 posts, for example a 30-day calendar, with a preview-only mode
- `delete_post`: the agent must confirm with you first

Ships a Claude **skill/plugin** teaching the safe workflow. Over-limit captions are rejected, not truncated.

**Onboarding [F]:** connect accounts (OAuth) → connect agent → ask, review. Email/password or Google sign-in.

**Pricing [F]:** 7-day trial (card required), then Starter $29 (5 accounts), Growth $39 (15 accounts, team invites) or Pro $49 (100 accounts). Yearly billing saves up to 21%. Payments go through Polar.

**AI providers [F]:** **no built-in LLM**; bring your own agent (OpenAI/Anthropic appear in the bundle only as logos).

**Brand voice [I]:** nothing stored in the product; "your own voice" (blog) comes from the user's chat context.

**Publishing [F]:** native per-platform OAuth (bundle shows Supabase edge functions `*-oauth-start`, `telegram-connect`, `publish-post`); Telegram via Bot API with **shared bot or your own bot token**; no unified posting API.

**Stack [F]:** site is Next.js behind Cloudflare; app is a Vite + React Router + Radix SPA; privacy policy names Supabase, Vercel, Polar; GA4; `llms.txt`.

**Who's behind it:** analytics loads from `analytics.dovudhusan.uz`, support is a Gmail address, MCP example uses "Asia/Tashkent", no company in terms [F]. **Very likely a solo Uzbek developer (Dovud Husan).** [I]

## 2. Ferryman (ferryman.io)

**What it is [F]:** A cross-posting and scheduling tool for creators. The main feature is **automatic sync**: you keep posting on an "origin" platform (X, Bluesky, Threads, YouTube, Twitch clips, and others). Ferryman republishes eligible posts to destinations. It also has direct Create, a Planner and scheduling, bulk short-video backfill, analytics, AI tools, team workspaces and MCP.

**Target user [F]:** individual creators/tech influencers.

**Platforms [F]:** 17 in total: X, Bluesky, Threads, Mastodon, LinkedIn, Instagram, Facebook, Substack, YouTube, TikTok and Twitch (as an origin), plus Discord, Slack, Pinterest, Telegram, Tumblr and Dev.to (as destinations only). Telegram works by making `@FerrymanAppBot` an admin of your channel.

**Pricing [F]:** 7-day trial.
- Creator $30: 3 sync flows, 10 auto-syncs a day, 15 accounts
- Pro $60: 6 flows, 25 auto-syncs a day, 30 accounts, team workspaces with 5 seats
- Max $100: unlimited

**AI [F]:**
- The privacy policy says content, conversation history and **"writing-avatar context derived from your post history and performance patterns"** are sent to **Anthropic** for drafting, planning, rewriting, polishing and splitting long posts.
- Features include conversational drafting, "Creator context" (your writing style), **Plan Mode**, AI content filters and "private skip phrases".
- Each destination can have its own **prompt**.
- Nothing publishes without review.

**MCP and API [F]:**
- MCP lives at `https://ferryman.io/api/mcp`, with OAuth 2.1 and dynamic client registration, or `fky_live_` API keys. It has 12 tools.
- Posting tools return a **preview by default** and need `confirm: true` to actually post.
- "Platform groups" have weekly posting slots.
- REST API (OpenAPI spec), signed webhooks, 120 req/min. Payments via Stripe.

**Onboarding [F]:** sign in with X or Google → connect destinations → pick origin and targets → keep posting.

**Stack [F]:** Next.js App Router on Vercel, PostHog (session recordings), Meta CAPI, Google Ads; Drive/Dropbox video backup; `llms.txt`; heavy programmatic SEO (174 `/creators/*`, 67 cross-post guides).

**Who [F]:** Kevin Naughton Jr., who calls it "a one-person project". The company is SWEEKLY LLC (Delaware). [I] He has a large software-engineering audience, so he gets distribution from his own following.

## 3. What this means for us

| | PostAxis | Ferryman | Us |
|---|---|---|---|
| Strategy layer (brand brain, rubrics, monthly plan) | none | light (Plan Mode, writing avatar) | **core** |
| Built-in AI | none (bring your own agent) | Anthropic | ours |
| Telegram | yes (shared bot or own bot) | yes (their bot) | first-class |
| Uzbek UI | no sign [I] | no | yes |
| Price | $29–49 | $30–100 | — |

**PostAxis: a direct local competitor on the publishing side, and an inspiration for how agents work with the product.** [I] It is very likely built in Uzbekistan, already supports Telegram and is aimed at founders. Judges may know it. It does nothing on strategy: no brand context, no content series, no frameworks, no review statuses beyond drafts and approval links.

Pitch: **"They move posts; we decide what to say."** PostAxis could later be a *publishing integration* (REST/MCP), not for this hackathon.

**Ferryman: an inspiration more than a competitor.** Built for English-speaking X/Bluesky repurposing. Its AI pieces (writing avatar, a prompt for each destination, Plan Mode with approval) are the closest thing to ours.

### Copy
1. **Preview first, then confirm** (Ferryman's `confirm: true`), and review before anything is scheduled.
2. **A rewrite instruction for each destination, stored on the channel** (Ferryman), with platform rules checked before writing (PostAxis `get_platform_rules`). Reject over-length text; don't cut it off.
3. **Telegram connection:** a shared bot added as channel admin, with an optional own-bot token (PostAxis). Quickest demo flow.
4. **A bulk plan with a preview-only mode** (`create_posts_bulk`). Maps to our monthly plan → approve → schedule.
5. **A voice drawn from post history** (Ferryman's writing avatar). Feed the brand brain: paste 10 past posts → voice notes.
6. Later: an MCP endpoint plus `llms.txt` so Claude or ChatGPT can drive our workspace.

### Avoid
1. Positioning as "yet another scheduler"; both do that cheaply and well.
2. Auto-sync/origin watching: expensive, X-API dependent.
3. Long platform lists in 48h. Telegram end-to-end; others "coming soon".
4. Bring-your-own-agent only: our users need the brand brain in-product.
5. Recording drafts in analytics; keep brand data private.

## Sources
- https://postaxis.io/ ; /pricing ; /mcp ; /guide ; /platforms/telegram-channel-scheduler ; /privacy ; /terms ; /llms.txt ; /llms-full.txt ; /sitemap.xml ; https://app.postaxis.io/login (with its JS bundle)
- https://ferryman.io/ ; /features ; /features/ai-content-tools ; /features/automatic-cross-posting ; /features/team-workspaces ; /pricing ; /about ; /developers ; /help ; /integrations/telegram ; /privacy-policy ; /terms-of-service ; /llms.txt ; /robots.txt ; /sitemap.xml
- Response headers: PostAxis sends `x-powered-by: Next.js` and `server: cloudflare`; Ferryman sends `server: Vercel` with `/_next/` assets.
