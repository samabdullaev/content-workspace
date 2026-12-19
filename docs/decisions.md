# Decision log

Newest first. One line per decision, with the reason. Anything not here is still open (see bottom).

## Sat 19 Dec 2026 (hackathon day 2)

- **11:00 · From Postaxis (Sam's trial):** AI agents & API — hashed API keys (shown once, scoped read/write + brands), Postbrain MCP server (`/api/mcp`, 11 tools incl. brand brain and drafting in the brand's voice), signed webhooks with retries and SSRF guard; write-once composer with per-channel preview/custom text and Adapt with AI; starred signatures appended in code; repeat every day / week / 2 weeks / 30 days. Our edge vs Postaxis: they have no built-in AI writing — their AI is "bring your own agent".
- **10:50 · Pitch prep lives in `pitch/`**, separate from the build: deadlines from si-hackathon.uz (final = 4 min + 3 min Q&A; 4 criteria × 5 pts: innovation, technical execution, impact/viability, presentation), talk tracks (1 sentence → 4 min), checkpoint plans, mentor questions, jury Q&A, demo path, speaking style, traction plan. Unknown facts are marked [FILL], never invented.
- **10:30 · From Publer's onboarding/features (Sam's capture):** always-visible New post (Shift+N / C) with quick dialog; in-app notifications bell (all members get in-app notifications; Telegram only for linked users); recurring posts (weekly weekdays × 4/8/12 weeks, "Stop" removes only untouched future ideas); emoji picker. Skipped: spintax, link-in-bio, browser extension, long product tour, visible locked features.
- **10:00 · Onboarding + traction:** one skippable "Tell us about you" screen after sign-up (`/welcome`: role, main goal, how they found us; stored on `profiles`, shown once via `onboarded_at`); optional brand industry (Uzbekistan-adapted list, new-brand dialog + Settings → General) fed into brand context, research and rubric prompts; founder-only `/admin` traction page (aggregate counts only, user ids in env `ADMIN_USER_IDS` (ids, not emails: with email confirmation off an unclaimed email could be registered by anyone), 404 for everyone else). Why: judges count only verifiable users; Publer-style onboarding tells us who signs up and from where.
- **09:30 · Autopilot** (founder's vision: the platform learns by itself; users care about the result, not the process): weekly run per brand, on by default for new and existing brands (Settings → Autopilot to turn off). Steps: log views/reactions of published public Telegram posts from `t.me/s` (source `telegram_preview`, approximate; posts with hand-logged results are left alone) → refresh market research when older than 7 days + a "this week" web scan for news/events/holidays/trends (`market_signals`, shown on Home and Plan) → keep the next 14 days planned as suggestions (code picks counts and days from rubric cadence and posting times; never touches existing posts) → draft posts due in 7 days (same core as the editor's Draft) → "what worked" when ≥3 posts have new results → one bot message a week "N posts ready for your OK". It never publishes. Paid from a per-brand weekly budget (default 12 actions ≈ $1–3/week, global cap 400/day), never from the user's daily 60. Measured: ≈ $0.36 and 56 s for a brand with fresh research, 2 rubrics.
- **09:30 · Market research** (setup step 2 + Brand brain → Market): reads up to 5 competitor/similar public Telegram channels via `t.me/s` (stats computed in code, labelled approximate) + Claude web search (max 5 searches) → cited brief (evidence vs assumption; citations kept only if search actually returned them) stored in `market_briefs`; pillar suggestions and month plans use it. ≈$0.38 and 2 AI actions per run.
- **09:30 · Setup step 1** has "We haven't posted yet" (six questions inline), so founders with no posts never leave setup.
- **08:00 · Feature round from global products** (`research/product/features-{scheduling,ai-writing,collaboration,telegram}.md`): Telegram formatting (sent as entities, one parser for send + preview), buttons, silent, pin, edit after publish; "Mark as posted" for LinkedIn/YouTube so they reach Results; posting times per channel + queue + "Schedule my week" + paste a plan from Sheets; @postbrain_bot hub (link account, capture ideas, notifications with quiet hours 22–08, approve from Telegram); AI rewrite / hook lab / check with brain; Uzbek Latin ↔ Cyrillic ↔ 2026 Latin converter in code (no AI, our own, not `lotin-kirill`); weekly streak; invite links, no-login client review links, comments, activity log.
- **08:00 · AI quick actions** (rewrite, hooks, check) each count as one of the 60 daily actions; brand context is cached across calls.
- **08:00 · Security:** owner role can't be granted through membership changes (DB trigger); invite/review tokens stored only as sha256 hashes; webhook checks Telegram's secret header.
- **05:30 · Guided onboarding at `/projects/[id]/start`:** new brands land there. Steps: about your brand (public Telegram channel read via `t.me/s/<handle>` only, fixed host, or pasted text) → pick a voice → channels → pillars → first post with the edit→rule moment → approve & publish. Progress comes from the database; no new tables.
- **05:30 · Sidebar collapses to an icon rail** (not hidden), with tooltips. Home is full width with Next step / To do today / This week / This month.
- **04:30 · Full marketing loop, without a page per stage** (`research/product/marketing-loop.md`): Understand → Research → Pillars → Schedule → Formats → Create → Publish → Results → Improve. It fits the existing pages plus **Results** (manual metrics + AI "what worked" → proposed rules with evidence, source `results`) and **Library** (v0 text: snippets inserted verbatim, glossary, reference posts; files later). Platform APIs can't give view counts before the freeze (Telegram bots can't read views; LinkedIn analytics needs partner review), so results are logged manually and the arithmetic is done in code, not by the model.
- **04:30 · Multi-platform:** one idea (parent post) → one version per channel (child posts via `parent_id`), adapted by AI from `channels.instructions` + language + platform spec (`src/lib/platform-specs.ts`); YouTube extras in `content_items.platform_fields`. Later: rubric × channel table, channel-scoped rules.
- **04:30 · Keep two levels (All brands → brand pages)** — standard practice (Buffer orgs, Planable workspaces, Vercel team → projects). All brands = brand cards only (Sam: "I liked the card-like design, nothing extra").
- **04:30 · Home = "what do I have to do for this brand today?"** (`research/ux/home-v2.md`); Plan uses one signal per attribute: platform = icon, rubric = colour bar, status = glyph + word (`research/ux/plan-v2.md`).
- **04:30 · UI fixes:** menus grow to fit long text and wrap; Settings full width with side nav; sidebar hide/show button (⌘B); menu items no longer recolour icons; date picker fills its card; palette shortcuts take priority over page shortcuts.
- **03:30 · UX overhaul (Sam: "not demanding attention, speed up work; All brands page too dead; no default dropdowns; hover must never hide items"):** 7 research agents wrote `docs/research/ux/{brands,home,plan,editor,brain,setup-pages,global}.md`; one build agent per page implements its spec, each owning its own files, no schema changes except the editor (rule→post link, publish error).
- **03:30 · Custom controls only:** `src/components/app/controls/` (SelectField, DatePicker with presets, DateTimePicker in brand time). No native `<select>`/date inputs anywhere.
- **03:30 · Hover rule:** hover only adds (soft wash), never fades or hides content; sidebar hover ≠ current page; toasts always light.
- **03:30 · ⌘K palette + shortcuts:** search posts, new post (C), go to pages (G then letter), switch brand (⌘1–9, keeps the current page), `?` for the list.
- **02:15 · Publishing safety in the DB:** users can only move a post to `scheduled` from `approved`, and only server code can mark it `published` (trigger `guard_publish_workflow`); scheduled posts go out via pg_cron → `/api/cron/publish` every minute.
- **02:15 · Home redesign (from research):** Uzbek greeting by time of day, count chips instead of big stat cards, today's queue with one action per row, approve-from-home, hatched empty days in a 7-day strip, month progress bar. Brand time = Tashkent (UTC+5) in one helper `src/lib/dates.ts` until a per-brand timezone setting exists.
- **02:15 · Rules show their evidence:** proposed rules store the edit they came from (`brand_rules.evidence`) and can be accepted/dismissed on Brand brain too.
- **02:15 · Pitch deck v1** drafted as a private Claude artifact (11 slides). Traction numbers and Saydly's one-liner left as placeholders for Sam.
- **02:40 · Working mode:** for the app/dashboard, Claude acts independently (sensible decisions, no approval stops); Sam reviews and leaves feedback afterwards. Dashboard design research running (concepts + real products) → `research/design/dashboard-concepts.md`, `product-dashboards.md`.
- **02:40 · Landing/login feedback done:** bigger buttons and inputs (default 40px, lg 48px), pointer cursor on all clickable items, hero highlight = dark pill + orange underline, logo scrolls to top, new logo mark (dark rounded square, white post bubble, orange spark) + favicon/icon/apple-icon, split login page with product panel.
- **02:40 · Demo account:** `demo@postbrain.test` / `PostbrainDemo2026` (reserved .test domain, no personal data), holds the UzTech demo brand. Shared with Sam for testing.
- **02:40 · Security:** channel→Telegram binding (`channels.external_id`) can only be written by server code after verification (DB trigger); only owners/editors can connect.

- **01:45 · AI model: Claude Opus 5.5** (`claude-opus-5-5`, effort `medium`) for all writing, per Anthropic's current guidance (replaces the earlier Sonnet 5.5 plan). Server-side refusal fallback on (`fallbacks: "default"`). Measured: brand onboarding ≈ 2.3k in / 1.7k out ≈ $0.04. Daily cap 60 AI actions per user (`src/lib/ai/client.ts`); every call logged in `ai_usage`.
- **01:45 · Brand brain shipped:** two onboarding paths (import posts / six questions), editable platform + audience + goals, rules list (never/always/style), voice samples. AI marks guesses with "Suggested:" instead of inventing facts.
- **01:30 · Clock note:** the times logged at "02:45" and "03:30" below were estimates and ran ahead; they happened around 00:45 and 01:10.

- **03:30 · Design v2 approved "for now".** Building it: landing page first, then the app screens.
- **03:30 · Pricing (Claude's recommendation, Sam approved):** Free $0 (1 brand, daily AI limit, Telegram) · Creator $9/mo ≈ 115 000 soʻm (3 brands, unlimited drafts, campaigns, Claude/MCP) · Team $29/mo ≈ 370 000 soʻm (10 brands, teammates, approvals). Anchored to SMMplanner/SmmBox (~$6–7). Free during beta; founding members keep their price. Source of truth: `src/lib/pricing.ts`.
- **03:30 · Landing claims:** live sign-up count shown only from 10 sign-ups up (`signup_count()` DB function); brands row reads "Built with our first brands" until they are actually onboarded.

- **02:45 · Design v1 "Sticker Studio" rejected as too childish.** Sam wants professional with a playful touch. App reference: Tasklify (neutral, crisp, soft status pills). v2 "Studio Pro" on the canvas: Inter Tight + Inter, warm greys, black buttons, orange accent, gradient AI icon. See `design/design-direction.md`.

- **01:20 · Visual directions A/B/C rejected** (Lapis, Paper & Ink, Graphite). New target: **playful but professional, not too formal**, for people who love SMM and design. Broad research running (landing, app UI, components, brand identity; 15–20 references each, incl. Dribbble/Behance/Pinterest) → `research/design/`.
- **01:20 · Landing page needed:** simple, great-looking, shareable, with sign-up. Sam's references: light and airy SaaS pages with floating UI cards, pill badges, bento grids, highlighted headline words, giant footer wordmark; Honk-style playful pastel tiles.
- **01:20 · Structure:** Sam delegates IA to Claude (`design/information-architecture.md` stands).
- **01:20 · Dev AI usage:** the app can't run on the Claude subscription login (Anthropic doesn't allow claude.ai login in your own apps), so localhost also uses the API key. Plan: a separate Console workspace + key for development with a small spend limit, so dev and production costs are tracked apart.

- **00:40 · Design before screens:** no more feature UI until the design phase is done (research → IA/flows → visual direction picked by Sam → wireframes of 4 core screens). Infra so far (deploy, DB, auth, RLS) didn't depend on design. IA draft: `design/information-architecture.md`.
- **00:40 · Sam works through the night** (no sleep block).
- **00:40 · E2E verified on production:** sign-up (no email confirmation) → /projects → create project, desktop and mobile. Known: font falls back to serif (Shadcn `--font-sans` self-reference), fix in the design pass.

## Fri 18 Dec 2026 (hackathon day 1, Tashkent)

- **00:15 · Live URL: https://postbrain-app.vercel.app** (Vercel project `postbrain` on the "Sam" team, auto-deploys from `main`). postbrain.vercel.app belongs to someone else.
- **00:15 · Supabase:** project `postbrain` (ref vdyppvlyezedqwhmlhzc, Frankfurt eu-central-1). Schema in `supabase/migrations/`; types via `npm run db:types`; RLS checks via `npm run test:rls`.
- **00:15 · Auth:** email + password (no magic links: Supabase's built-in mailer allows only a few emails an hour). Email confirmation must be OFF in the dashboard. Google login later if time allows.
- **00:15 · Security:** project owner is immutable, reviewers can only approve or send back, rows can't reference another project's rows, login redirect only accepts same-origin paths (from the automated security review).

- **23:40 · Name: Postbrain.** Clear in one second for judges and Uzbek users. postbrain.io was free on 18 Dec; the live URL is a vercel.app subdomain for now. (A similar AI posting tool, Postbase, exists, so watch for confusion.)
- **23:40 · AI credits:** Sam has Claude Ultra, so the app uses its included $200/month API credits via a linked Console org. Users and judges need no Claude account; a one-click demo account is planned.
- **23:40 · Hosting:** deploy on Sam's *second* Vercel account. The main `devsamandars-projects` team is blocked (fair-use limit).
- **23:40 · Stack:** Next.js 16.5 (App Router, src/, TS strict), Shadcn base-nova (Base UI, `render` prop not `asChild`), Supabase (`@supabase/ssr`), `@anthropic-ai/sdk`, zod. npm.

- **23:00 · AI cost:** use the Claude API with our own key, server-side only, with a Console workspace spend limit and a per-user daily cap. Claude chat subscriptions can't power an app for other users. If Sam's Claude plan is Max/Ultra/Team, its included monthly API credits pay for it. Why: founders won't bring their own keys; cost is about $0.02–0.03 per draft on Sonnet 5.5.
- **23:00 · Uzbek quality:** no separate test. Sam tested Uzbek posts in ChatGPT and they were good.
- **23:00 · Languages:** English and Uzbek are the two priorities (Uzbek Latin first, Cyrillic by code conversion). Russian is optional.
- **23:00 · From-scratch onboarding:** add a "starting from zero" path (brief interview → voice picker → reference brands → starter rubrics by project type) next to "import my posts". Why: new startups have no voice yet.
- **23:00 · Campaigns:** event/launch → content chain is the first Should item (it moves to Must if time allows). Why: UzTech's sheet shows communities run on event chains.
- **23:00 · Course attribution:** the SMM course is by **Edfix** (edfix.uz); Sam studied it, he did not create it. Never pitch it as Sam's course. Sam's credibility is that he applied it to UzTech.
- **23:00 · Direction approved:** spec v2 recommendations accepted "for now" (see `mvp-spec.md`).
- **22:15 · Anti-generic principles:** input-first, 3 options (typical/bold/rare), never-rules, edit → rule loop, no-repeat history, EN+UZ anti-AI-style lists, deterministic checks, optional frameworks. Why: Ruben Hassid's research + YC patterns; the biggest risk is generic output.
- **22:15 · Form factor:** hybrid. The web app is the system of record; MCP server + "export brand brain as Claude Skill" are Should items. Why: custom MCP connectors work on every Claude plan, it answers "why not just Claude", and it fits the Delever partner challenge.
- **22:15 · Publishing:** Telegram (Must) and LinkedIn personal profile (Should) natively; Instagram/YouTube/X get copy + open. Why: only these two have self-serve, no-review posting APIs.
- **22:15 · Cut for the hackathon:** Higgsfield video, thumbnail builder, analytics/reports, gstack, Instagram/X/YouTube APIs, LinkedIn company pages.
- **21:15 · Target:** founders, creators and community founders running 1–3 brands themselves (not SMM freelancers). English UI.
- **21:15 · Team:** Sam is solo, for now.
- **21:15 · First users:** UzTech, Saydly, StarsOl (Telegram Stars marketplace), Sam's personal brand; then hackathon founders and UzTech members.
- **21:00 · Repo:** github.com/samabdullaev/content-workspace; commit after every finished piece; no old code (hackathon rule).

## Open

- Accounts: Supabase, Telegram bot, Anthropic Console, Vercel; LinkedIn developer app later.
- Confirm the UzTech sheet observation (plan has only 3 rows) before using it in the pitch.
