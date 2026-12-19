# Postaxis app walkthrough (Sam's trial, 19 Dec 2026)

Viewed only: no posts, connections, keys or settings were created or changed. Screenshots: `/Users/samabdullaev/projects/.playwright-mcp/pa-*.png`.

## Structure
- Sidebar: **Create post** (primary), Posts (Calendar · All · Scheduled · Posted · Drafts · Analytics beta), Workspace (Connections · Teams), Configuration (Settings · AI agents · API keys · Billing), Share feedback, user menu. Workspace switcher at the top; notifications bell next to the logo; support chat bubble.
- Calendar: Month/Week, filters All/Posted/Scheduled, "All platforms", legend (Scheduled · Posted · Failed · Event), drag to reschedule, per-day **Add event** and **Schedule post**, **Posting times** (timezone + slots, "Add to queue" fills the next free slot).

## Composer ("Create post" modal)
- "Write once for every account, then customize any account you want." Left: editor (Insert media, Templates), **Add comment / post** (threads and first comments). Right: **Post Preview** with **Global Edit** and per-account tabs once accounts are connected.
- Footer: **Repeat post every…** (day / week / 2 weeks / 30 days), date + time, Clear, Save as draft, **Add to calendar** (split button).
- **Templates** (caption + accounts + settings) and **Signatures** (reusable text like hashtags or sign-off; **star one to add it to every new post**).

## Connections
- 8 platforms (X, Instagram, Threads, Facebook, LinkedIn, TikTok, Telegram, YouTube); plan limit "0 of 5 accounts".
- Telegram: Option A add **@postaxisbot** as admin + enter channel id/@username; Option B **your own bot** (BotFather token) — white-label.

## AI agents (MCP) and API
- "Let Claude, ChatGPT or your own agent write, schedule and publish posts for you." MCP signs in with the PostAxis account (OAuth), one click from the Claude connector directory; guides for ChatGPT, Grok, OpenClaw, Hermes, Cursor, Codex, Gemini CLI, CLI/API, any MCP client. Example prompt: "Post 'hello from my agent' to my connected accounts tomorrow at 9am".
- API keys for the REST API (secret shown once). **Webhooks** to n8n / Make / Zapier / own server: signed JSON POST; events Post published (per platform, with link), Post failed (after retries), Client approval (approved / changes requested); retries after 1, 5, 30, 120 min.

## Analytics (beta)
- Refresh every 6 hours; 7/30/90 days; views, likes, comments, avg views/post, engagement rate, views by platform, views per day, followers (Instagram, Threads, Facebook, X, YouTube, Telegram), top posts. "LinkedIn doesn't share personal-post analytics with apps."

## Teams, billing, plans
- Teams need Growth/Pro. Email alerts when a post fails (bell always). 7-day trial.
- Plans: **Starter $29** (5 accounts), **Growth $39** (15, team invites), **Pro $49** (100). All include unlimited posts, queue, client approval links, caption templates, AI agents via MCP, REST API & webhooks. Paid via Polar.

## Takeaways for Postbrain
- **No built-in AI writing, brand voice, planning or research.** Their AI story is "bring your own agent" through MCP. Postbrain's brand brain, rules from edits, market research and autopilot are the difference; we're also cheaper ($9 / $29).
- Worth borrowing: an MCP server + API keys + webhooks; write-once composer with per-channel tabs and preview; starred signature auto-added; per-brand timezone for posting times; bring-your-own Telegram bot (later).
