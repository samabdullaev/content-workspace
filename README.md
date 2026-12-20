# Postbrain

**An AI content assistant for brands on Telegram.** It plans your month, writes posts in your brand's voice in Uzbek and English, turns every edit you make into a rule it follows next time, and publishes to your Telegram channel.

- **Live:** [postbrain-app.vercel.app](https://postbrain-app.vercel.app) (Uzbek: [/uz](https://postbrain-app.vercel.app/uz)). Free during the beta.
- **Demo video (about a minute):** on the landing page, or [English](https://postbrain-app.vercel.app/demo/postbrain-demo-en.mp4) · [Uzbek](https://postbrain-app.vercel.app/demo/postbrain-demo-uz.mp4).
- **Built by:** Sam Abdullaev, solo, at the Zero to One 48h AI Hackathon (Tashkent, 18–20 Dec 2026). Every commit in this repo is from the hackathon.

## The problem

Founders and small teams market themselves on Telegram, mostly without an SMM team. They use AI chat, but every week they paste the brand in again, fix the same tone again and copy the post into Telegram by hand. The chat forgets the brand and every correction.

## What it does, start to finish

1. **Brand brain.** Answer six questions, or let it read your Telegram channel or website. It writes the brand's voice, audience and rules ("never use hype words…").
2. **Pillars.** It suggests the recurring kinds of posts that fit the brand's goal, backed by web market research with cited sources.
3. **Month plan.** Post ideas on a calendar (month and board views). Keep, move or skip them.
4. **Three drafts.** From your notes, in the brand's voice, in Uzbek (Latin or Cyrillic) or English. Missing facts are marked as `[slots]`, never invented.
5. **Edit → rule.** Fix a draft and Postbrain compares it with the original and proposes a rule. Keep it, and every future draft follows it.
6. **Approve and publish.** Post to a Telegram channel now or on a schedule, with buttons, link previews and pinning. Copy-ready text for LinkedIn, Instagram, YouTube and X.

Then it keeps going: **Autopilot** keeps the next two weeks planned and drafted, reads how published posts did, and refreshes market research.

Also in the MVP:
- **Campaigns:** one event becomes a chain of posts (announce, reminder, day-of, recap).
- **Check with brain:** flags lines that break the brand's rules, with one-click fixes.
- **Several brands per account,** each with its own voice. Team roles and client review links.
- **AI agents (MCP):** connect Claude or another agent with an API key. It can read the brand brain, draft in the brand's voice and propose rules.
- **Interface in Uzbek and English,** with the brand's notes written in its own language.

## How it's built

- **Next.js 16** (App Router, React Server Components, Server Actions) on **Vercel**.
- **Supabase** (Postgres, Auth). Row-level security on every table; publishing and permission rules live in the database. Migrations in `supabase/migrations/`.
- **Claude API** (Opus 5.5 for writing and research, Haiku 5.5 for small checks), **server-side only**. Prompt caching, batch runs for Autopilot, and per-action cost logging (`docs/research/ai-costs.md`).
- **Telegram Bot API** for publishing, channel ownership checks and notifications. Scheduled posts go out from a database cron job every minute.
- **Credits:** each plan has monthly AI credits, enforced in the database, so AI cost stays below the price.

### Repo map

| Path | What's there |
|---|---|
| `src/app/` | Pages and server actions (landing, setup, calendar, editor, brain, settings, admin) |
| `src/app/api/` | Telegram webhook, cron (publishing, Autopilot), MCP server for AI agents |
| `src/lib/ai/` | Prompts, brand context, draft options, style rules, cost accounting |
| `src/lib/autopilot/` | Planning, batch drafting, results learning |
| `src/lib/i18n/` | Uzbek and English interface |
| `supabase/migrations/` | Schema, RLS policies, database functions |
| `tests/` | Unit tests and RLS integration tests |
| `docs/` | Spec (`mvp-spec.md`), decision log (`decisions.md`), research |
| `scripts/demo-video/` | Records and cuts the demo video from a real run on the live site |

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase, Anthropic and Telegram keys
npm run db:apply             # applies migrations to your Supabase project
npm run dev
```

Tests: `npm run test:setup`, `test:slots`, `test:credits`, `test:autopilot` and the other `test:*` scripts in `package.json`. `npm run test:rls` runs the row-level security tests against a real Supabase project.

## Business model

Free for one brand. Creator: 115,000 soʻm (≈ $9.50) a month. Team: 370,000 soʻm. Everyone gets Creator free until 31 January 2027.
