# The marketing loop: from "understand the business" to "learn what worked"

Sat 19 Dec 2026, ~04:00 Tashkent. Answers Sam's seven questions (full loop, Composio article, competitor features, multi-platform rubrics, 2-level hierarchy, onboarding, resources tab). Inputs: `mvp-spec.md`, `decisions.md`, every file in `research/` and `research/telegram/`, the current pages under `src/app/(app)/projects/**`, `src/lib/ai/context.ts`, and the migrations in `supabase/migrations/`. Facts from the web carry a URL. **[I]** marks inference.

**Bottom line.** Yes, Postbrain should run the whole loop. But it should not add one page per stage. The stages map onto the pages we already have plus **one new page (Results)** and **one new tab (Library)**. The loop becomes visible through a **setup journey** (this extends the existing `SetupStrip` on Home) and a **monthly review** that feeds results back into the brain. Before the freeze, the cheapest move that closes the loop is manual results entry plus an AI "what worked" pass that proposes rules. It reuses the edit → rule machinery we already have.

---

## 1. The loop, stage by stage

The Edfix course frames marketing as *research → value → communication → sales*, and strategy as *research → positioning → strategy → communication*. Its content-strategy questions are who / why / what / when / how / where, and its report templates cover counts, the network report and the sales report (`course-notes-summary.md`). The Composio article orders its 29 skills as **research → strategy → content → design → publishing → measurement → iteration**, but it is a catalogue, not a workflow. It never says "start from product context" (https://composio.dev/content/best-marketing-skills). Our loop puts these together and adds what neither has: memory per brand.

| # | Stage | User gives | AI does | Data produced | Feeds next stage | Today |
|---|---|---|---|---|---|---|
| 1 | **Understand the business** | Pasted website/bio text + 5–10 past posts, or the 6-question interview | Drafts the brand platform; marks guesses "Suggested:"; proposes never-rules | `brand_profiles` (message, essence, character, USP, benefits…), `brand_rules` (source `onboarding`) | Voice and claims for every later call (`loadBrandContext`) | **Exists** (`onboardBrand`, `testVoice`). Missing: fetching a URL (`onboardBrand` takes only pasted text) |
| 2 | **Market & audience research** | 2–3 competitors / "brands you admire" (handles or pasted posts), a few customer quotes or DMs | Builds the audience portrait (pains, goals, objections) and a competitor snapshot: what they post, what nobody covers, positioning gap (course: POP/POD, UTP = important to the client + competitors lack it + fits the business) | Audience fields exist. **Missing:** `competitors` / reference brands, `audience_objections`, `positioning_gap` | Pillar choice and "angles nobody else uses" | **Partial**: audience fields exist; no competitor or market step |
| 3 | **Pillars (rubrics)** | Accept / edit / reject | Suggests 4–6 rubrics from brain + goal + project type; sets a goal mix (value : soft promo : hard sell; Telegram research observed roughly 4 : 1 : 0.5 for experts, `creators-experts.md`) | `rubrics` (goal, format, per_month, colour, active) | What gets planned | **Exists** (`suggestRubrics`). Missing: the goal-mix view; rubric × platform variants (§3) |
| 4 | **Schedule** | Rhythm ("Mon recap, Wed announce"), breaks (Ramadan, exams), events | Proposes the month; event chains (T-7 … T+2); warns on over-volume | `content_items` (status `idea`, `planned_for`, `is_suggestion`), `campaigns` | Dated slots to fill | **Exists** (`proposeMonth`, `planRestOfMonth`, `planChain`). `publishing_rhythm` is free text, so the AI reads it but code can't. Missing: breaks/seasonality, per-channel best times |
| 5 | **Formats** | Which channels are active and their role | Picks format per channel (Telegram post, LinkedIn text/PDF, YouTube video + Shorts) and outputs a format spec (length, media, title/description/thumbnail brief) | `rubrics.format` (one only), `PLATFORMS.maxChars` constant | Draft constraints | **Partial**: one format per rubric, one channel per rubric; no YouTube fields |
| 6 | **Create** | Raw material (notes, voice memo text, numbers, photos) | 3 options (typical / bold / rare) → user edits → AI proposes rules | `draft_options`, `content_items.body`, `brand_rules` (source `edit`, `evidence`, `item_id`) | Approved post | **Exists**; this is the core demo. Missing: **Adapt** (no adapt action exists in code despite spec item 8), media attached to a post |
| 7 | **Publish** | Approve | Checks limits; schedules; publishes | `scheduled_at`, `published_at`, `external_post_id`, `publish_error` | A post with an external ID | **Exists** for Telegram (pg_cron + guard trigger). Copy + open for others is spec'd but not built |
| 8 | **Analyze** | Numbers per post (views, reactions, forwards/shares, comments, clicks, leads) | Normalises (views ÷ subscribers), ranks by rubric / hook type / format / weekday | **Missing:** `post_metrics`, `channel_snapshots` | Evidence for "what worked" | **Missing** (explicitly cut in `decisions.md` 22:15) |
| 9 | **Improve** | Accept / dismiss | Monthly review: "recaps got 2× your median; question openers underperform on LinkedIn" → proposes rules, rubric changes (raise/lower `per_month`, retire a rubric), next month's plan | `brand_rules` with source `results`; rubric edits; the next plan | Back to 3–4 | **Half exists**: edit → rule. Missing: results → rule |

**What changes for the user.** Stages 1–5 are "strategy" and happen once, then about monthly. Stages 6–7 happen every day. Stages 8–9 happen weekly or monthly. The IA in §4 follows exactly these three rhythms.

**Why not one page per stage.** Ruben Hassid's caution applies: "never automate taste", and auto-generated plans risk slop (`ruben-substack.md` §5). Each stage must stay a *proposal the user accepts*, and that already holds today (`is_suggestion`, `acceptSuggestion`). Nine pages would turn a 1–3 brand founder's tool into Hootsuite.

---

## 2. Competitor feature matrix

Prices are the cheapest paid plan on the vendor's page, fetched 18–19 Dec 2026.

| Product | Signature features | Why it wins / what is unique | Cheapest paid |
|---|---|---|---|
| **Buffer** | Queue scheduling, "Customize for each network" edit box per network (each becomes its own post), AI Assistant with tone/style guidelines, idea board ([support](https://support.buffer.com/article/642-scheduling-posts), [AI](https://buffer.com/ai-assistant)) | Simplicity; per-channel pricing; organizations a user switches between | $5/channel ([pricing](https://buffer.com/pricing)) |
| **Later** | Visual IG/TikTok calendar, link in bio, best time to post; approvals from Growth; competitive benchmarking on Scale | Visual-first planning for creators | $18.75 yearly ([pricing](https://later.com/pricing/)) |
| **Hootsuite** | Per-network tabs in composer (edits don't touch other networks; per-network media), OwlyWriter brand voice **per social profile learned from past posts** (beta) ([per-network](https://www.hootsuite.com/whats-new/mobile-per-network-editing), [voice](https://www.hootsuite.com/whats-new/personalize-owlygpt-responses-with-your-brand-voice-beta)) | Enterprise breadth; organization > teams > accounts permissions | $69/user annual ([plans](https://www.hootsuite.com/plans)) |
| **Planable** | **Sync toggle**: one post synced to all pages, switch off to customise per page; approval modes None/Optional/Required/multi-level; "universal content" for non-social items ([help](https://help.planable.io/hc/articles/21715379593756)) | Feels like Google Docs for posts; one workspace per client | $33/workspace, unlimited users ([pricing](https://planable.io/pricing/)) |
| **Typefully** | Distraction-free writer for X/LinkedIn/Threads/Bluesky; analytics; public API, MCP and Agent Skills ([site](https://typefully.com)) | Writing experience first, scheduler second | Unverified (page shows no prices) |
| **Taplio** | LinkedIn only: AI learning voice from posts **and edits**, viral post feed (5M+), engage feed, carousels, lead finder ([site](https://taplio.com)) | Deep in one platform; "inspiration feed" | $39 ([pricing](https://taplio.com/pricing)) |
| **Jasper** | Jasper IQ: Brand Voice **from a URL crawl**, Audiences, Knowledge; test output with vs without voice ([help](https://help.jasper.ai/hc/en-us/articles/18618693085339-Brand-Voice)) | Brand governance for marketing teams | $59/seat yearly ([pricing](https://www.jasper.ai/pricing)) |
| **Copy.ai** | Chat, Brand Voice, Infobase; GTM workflows from $1,000/mo | Workflow automation for sales + marketing | $24 annual ([prices](https://www.copy.ai/prices)) |
| **Ocoya** | Brand voice "set once", **Campaigns: one idea → weeks of content**, Design Studio, Telegram publishing | Cheap all-in-one with design | $29 ([pricing](https://www.ocoya.com/pricing)) |
| **Predis.ai** | Brand kit (logo, colours, tone, messaging), post generation from a URL, visuals ([branded content](https://predis.ai/ai-branded-content-generator/)) | Generates finished visuals, not only text | $19, 1 brand ([pricing](https://predis.ai/pricing/)) |
| **Render (YC)** | Chat-made video/image ads, multi-business Brand Kit, per-platform captions, **Autopilot pauses losers / scales winners**, MCP + API ([site](https://tryrender.ai)) | "Makes *and runs*": closes the loop with performance data | $99 (page also shows conflicting prices) |
| **Pomelli (Google Labs)** | Scans your website to build a **"Business DNA"** (tone, colours, fonts, imagery) → campaign ideas → editable assets ([Google blog](https://blog.google/technology/google-labs/pomelli/)) | Zero-input onboarding: a URL is enough. Beta, English-only, US/CA/AU/NZ ([SEJ](https://www.searchenginejournal.com/google-labs-deepmind-launch-pomelli-ai-marketing-tool/559569/)) | Free experiment |
| **PostAxis** (likely Uzbek, solo) | MCP-first scheduler for AI agents, 8 platforms incl. Telegram, `get_platform_rules`, client approval links, bulk 30-day plans (`postaxis-ferryman.md`) | Agent-native; local | $29 |
| **Ferryman** | Auto cross-post from an origin platform, **per-destination prompt**, writing avatar from post history *and performance*, preview-then-confirm (`postaxis-ferryman.md`) | One-person product with built-in distribution | $30 |
| **Averi / Simplified** | Brand Core / Brand Brain → Strategy Map → drafts → review → publish → analytics (`yc-and-startups.md`, `competitors.md`) | Closest to our full loop (blog/SEO focus) | — |
| **SMMplanner** (RU) | Telegram via official API, AI that "adapts to style", monthly plan, multi-stage approvals (`competitors.md`) | Local incumbent; Telegram-native | from 660 ₽ |

### What we borrow, tailored for 1–3 brands in Uzbekistan

1. **Brand from a link (Pomelli, Jasper):** "Paste your website or Telegram channel" as the first onboarding input. For us, the Telegram channel matters more than the website. Most local brands live in a channel, and `t.me/s/<handle>` gives the last ~20 posts as voice samples. Telegram research already used that source (`telegram/communities.md`). It needs a ToS check (§7).
2. **Planable's Sync toggle and Buffer/Hootsuite per-network edits** become **one idea → per-channel variants**, created with Adapt and kept linked (§3). Leave sync on by default and let users break it per channel.
3. **Ferryman's per-destination prompt:** an `instructions` field on each channel ("LinkedIn: English, no emoji, first line ≤ 55 chars").
4. **Hootsuite's voice per profile:** voice tweaks per channel on top of the brand voice, not separate brains.
5. **Ocoya/our campaigns:** one event → a chain. This already exists and is the community killer feature (`telegram/communities.md` #1).
6. **Render's closed loop**, scaled down honestly: no autopilot. Instead, a monthly "what worked" pass whose proposals the user accepts.
7. **Predis/Render brand kit:** logo, colours and fonts in a Library tab (§6), but used as *context and attachments*, not for design generation.
8. **PostAxis `get_platform_rules`:** platform specs as one code constant, checked before and after writing.
9. **Taplio's "learns from edits"**, which we already have and should make louder.

### What we deliberately skip

- **Design generation, video and ads** (Predis, Render, Pomelli). Others do this better; we produce *briefs* for images and thumbnails instead.
- **Social inbox, engage feeds, lead-finding/auto-DM** (Later, Taplio). These are out of scope, and auto-DM is a ToS risk.
- **Viral-post feeds built by scraping other people's content.** They cost money, create ToS risk, and push users towards "the same 7".
- **Multi-level enterprise approvals and seat-based billing.** Our user is the founder; one reviewer role is enough.
- **Auto cross-posting** (Ferryman). It is X-API-dependent and turns the product into a pipe.
- **Best-time-to-post algorithms.** We don't have the data. Store a per-channel "usual hours" setting instead.

---

## 3. Multi-platform model (UzTech: Telegram + LinkedIn + YouTube)

**The problem in today's schema.** `rubrics.channel_id` is a single nullable FK and `rubrics.format` is a single enum. So "Meetup recap" can't be *a Telegram post + a LinkedIn text post + a YouTube recording*. `content_items.parent_id` exists, but nothing creates children (no Adapt action), and the Home/Plan queries filter `parent_id is null`. The UzTech sheet already shows the need: each plan row carries a per-channel format ("Telegram: Post + Stories, Instagram: Post, YouTube: Shorts", `uztech-smm-sheet.md`).

**Model: rubric = the *what* (series and goal); rubric × channel = the *how* (format and spec); idea = the parent item; per-channel posts = child items.**

```
rubric "Meetup recap" (goal: trust, 2/month)
 ├─ rubric_channels: Telegram  → format post,  instructions "Uzbek, warm, photo + 3 takeaways"
 ├─ rubric_channels: LinkedIn  → format post,  instructions "English, lessons, tag speakers"
 └─ rubric_channels: YouTube   → format video, instructions "full recording, chapters"
idea "AI Dars #7 recap" (parent content_item, channel_id null)
 ├─ child item → Telegram (uz)   status approved → published
 ├─ child item → LinkedIn (en)   status drafting
 └─ child item → YouTube (uz)    status idea   + youtube fields
```

### Schema proposal (against current migrations)

```sql
-- 1. Per-channel instructions and posting hours (Ferryman per-destination prompt)
alter table channels add column instructions text check (char_length(instructions) <= 1000);
alter table channels add column usual_hours text[] not null default '{}';   -- e.g. {'09:00','19:30'}

-- 2. Rubric × channel variants (replaces rubrics.channel_id + rubrics.format over time)
create table rubric_channels (
  rubric_id   uuid not null references rubrics(id) on delete cascade,
  channel_id  uuid not null references channels(id) on delete cascade,
  format      content_format not null,
  per_month   int check (per_month between 0 and 60),   -- null = inherit rubric.per_month
  instructions text check (char_length(instructions) <= 1000),
  primary key (rubric_id, channel_id)
);
-- migrate: insert one row per rubric that has channel_id; keep rubrics.channel_id until the UI moves, then drop it
-- (one source of truth: don't keep both columns long-term)

-- 3. Platform-specific fields on the post itself
alter table content_items add column platform_fields jsonb not null default '{}';
-- validated in code by a zod schema per platform, e.g. youtube:
-- { title, description, chapters[], tags[], thumbnail_brief, shorts_cut_brief }
```

RLS follows the existing pattern (`is_project_member` via the parent rubric/channel), plus a same-project check like `brand_rules_item_same_project_fkey`.

**Why `jsonb` for platform fields rather than columns.** Only YouTube (and later Instagram) has structured extras. Five YouTube columns on every Telegram row would be noise. A zod schema per platform in `src/lib/constants.ts` keeps it typed and gives one source of truth. **[I]**

### Platform specs: one constant, checked in code

Extend `PLATFORMS` in `src/lib/constants.ts` (today: `{ label, maxChars, publishes }`):

| Platform | Text limit | Media-caption limit | Extra fields | Source |
|---|---|---|---|---|
| Telegram | 4,096 | **1,024** when the post has a photo/video | buttons, reply-to (chain) | Bot API https://core.telegram.org/bots/api (limit cited in `competitors.md`) |
| LinkedIn | 3,000 (current constant) | — | first ~2 lines are the hook (`ruben-substack.md` #12) | constant in repo |
| YouTube | title **100**, description **5,000**, tags **500 total** | — | thumbnail brief, chapters, Shorts cut | https://developers.google.com/youtube/v3/docs/videos |

The 1,024 caption limit matters as soon as Library images get attached to Telegram posts (§6).

### Adapt: "one idea → each platform"

- An **Adapt** button on the editor creates a child per selected channel from the parent's approved text plus `rubric_channels.instructions` plus `channels.instructions` plus the platform spec. For YouTube it fills `platform_fields` (title options, description with timestamps placeholder, thumbnail brief: subject / text ≤ 4 words / emotion).
- Language is per channel (`channels.language` exists), so UZ → EN is part of adapting, not a separate step.
- The Plan calendar shows the parent with platform dots (●TG ●LI ○YT). Home's queue lists children, because each one gets published separately.
- Rules can be scoped. Add `brand_rules.channel_id uuid null`: null applies everywhere; set means "only on LinkedIn". This is how "platform-specific rubrics if they want" stays opt-in.

---

## 4. Information architecture

### Is "All brands → brand pages" a global practice? Yes.

Two levels (container → workspace) is the norm wherever one person manages several separate contexts:
- **Buffer:** organizations, each with its own channels, members and billing, and a switcher ([Buffer](https://support.buffer.com/article/873-switching-organizations-on-the-web)).
- **Planable:** one workspace per client/brand, each with its own pages, approval mode and templates ([Planable](https://help.planable.io/hc/en-us/articles/21715390472348-Setting-up-accounts-for-multiple-clients)).
- **Vercel:** team → projects ([Vercel](https://vercel.com/docs/teams-and-accounts)).
- **Notion:** workspace → teamspaces ([Notion](https://www.notion.com/en-gb/help/intro-to-teamspaces)).
- **Linear:** workspace → teams, with sub-teams up to 5 levels on Enterprise ([Linear](https://linear.app/docs/sub-teams)).
- **Hootsuite:** organization → teams → accounts ([Hootsuite](https://education.hootsuite.com/pages/hootsuite-organizations-and-permissions)).

**Recommendation: keep it, and keep it at exactly two levels.** The top level ("All brands") is a cross-brand *today* view: what needs me across UzTech, Saydly and StarsOl. The brand level is where the work happens. We don't need an org/team level above it. Our user is one founder, and teammates are invited per brand (`project_members`), as in Planable. The UX work already in progress (`research/ux/brands.md`) makes All brands a live page. It must not become a settings list. Use **Brand** in the UI and keep `project` in code (`ux/global.md` S6).

### Navigation that covers the loop without confusing anyone

Group the brand sidebar by **rhythm**, not by loop stage. Users think "what do I do today", not "which marketing stage am I in".

```
[UzTech ▾]                 ← switcher (⌘1–3), "All brands" inside it
TODAY
  Home                     daily queue + setup journey (until done) + monthly review card
CONTENT
  Plan                     month calendar / board
  Campaigns                events & launches → chains
RESULTS                    ← new
  Results                  numbers per post, "what worked", monthly review
BRAND                      (was "Setup")
  Brand brain              tabs: Business · Audience & market · Voice & rules
  Pillars (Rubrics)        rubric × channel variants
  Channels                 connect, per-channel instructions, usual hours
  Library                  ← new: logos, colours, photos, snippets, files
Settings (user menu)
```

- **Market research lives inside Brand brain** as a tab ("Audience & market"), not as its own page. It is used during onboarding and in quarterly refreshes.
- **"Pillars"** is the word founders know (Buffer's glossary uses it, https://buffer.com/social-media-terms/content-pillars). Keep "Rubrics" as the subtitle for course alumni. The route name stays.
- **Formats** are not a page. They live in rubric × channel rows and in the platform spec.
- **The loop becomes visible in two places only:**
  - the **setup journey** on Home (first week);
  - the **monthly review** card on Home (each month: "December: 14 posts, recaps did best → 3 suggestions"). It links to Results and offers "Plan January with these learnings".
- Sidebar badges only where action is needed (`ux/global.md` S9): Plan (in review), Brand brain (proposed rules), Results (posts missing numbers).

---

## 5. Client onboarding: first 10 minutes to first approved post

**Principle:** the first approved post is the activation event, not "brain filled". Today's `SetupStrip` has 5 steps (brain → Telegram → rubrics → plan → publish), and it leads with setup. Turn it around: get to a post fast, and let setup fill in behind it.

| Min | Step | User gives | AI generates | Notes / precedent |
|---|---|---|---|---|
| 0–1 | **Name + type + one link** | Brand name, type (personal/startup/community), *one* of: Telegram channel handle, website URL, or "starting from zero" | — | Pomelli/Jasper start from a URL |
| 1–3 | **Brand brain draft** | Nothing extra (or the 6 questions on the scratch path) | Brain fields + 3–5 never-rules, each marked "Suggested:"; for import, the voice comes from real posts | Exists (`onboardBrand`). Add URL / `t.me/s` fetch |
| 3–4 | **Voice check** | Pick 1 of 3 voices; say what you dislike in the others | Dislikes → never-rules | Exists (`testVoice`) |
| 4–5 | **Channels** | Tick platforms (TG / LinkedIn / YouTube…), one-line role each | Per-channel instructions draft | Connect Telegram later; don't block here |
| 5–6 | **Pillars** | Accept 4–6 | Rubrics by project type + goal mix | Exists (`suggestRubrics`) |
| 6–9 | **First post** | One raw note ("what happened this week?") on the AI's top idea for this week | 3 options → user edits a line → **a rule is proposed** (the "aha") | Exists (`writeDrafts`, `learnFromEdit`) |
| 9–10 | **Approve + test publish** | Approve; connect Telegram with the 3-step wizard, or "copy" | Test post to their channel | Exists (`telegram-wizard`, `sendTestMessage`) |

**After minute 10: the journey keeps going** as a checklist on Home that collapses into a progress pill once it's done. It reuses the `SetupStrip` steps, reordered, and adds:
1. Plan the rest of the month (exists).
2. Add 3 Library items (logo, header/footer snippet, 5 photos).
3. Add a second channel and Adapt one post.
4. Log results for your first 3 published posts.
5. Run your first monthly review.

Each step deep-links to the exact place. Completion is computed from DB state, never from a stored flag (as `home/page.tsx` already does).

**What to ask, and what not to.** Ask for raw material and taste ("what do you never post?"). Don't ask for brand-platform jargon (essence, attributes); the AI drafts those and the user corrects them. Ruben: "taste is what you reject"; voice comes from edits, not self-description (`ruben-substack.md` #3, #5).

**For the demo:** the `demo@postbrain.test` account already holds UzTech. Add a "Start a new brand from a Telegram channel" path so judges can try it with their own channel.

---

## 6. Resources / asset library

**Should it exist?** Yes, as a **Library tab under Brand**, not as a heavy DAM. Every competitor with a brand kit (Predis, Render, Pomelli, Jasper visual guidelines) keeps assets next to voice. The UZ research shows *text* assets matter most for us: fixed headers, salutations, emoji event blocks and footers are "identity" and must be "applied automatically, never improvised" (`telegram/communities.md` #5). The UzTech brief also lists brand colours, fonts and assets (`uztech-smm-sheet.md`).

**What it holds**

| Kind | Example | How AI uses it |
|---|---|---|
| `snippet` (text) | `🇺🇿 UzTech - IT Hamjamiyati 🇬🇧` header, footer `📱 @UzTechUK…`, event block 🗓 🕕 📍 | Inserted verbatim by code at draft time; the AI is told "do not write a header/footer" |
| `glossary` (text) | Keep in English: AI, meetup, Claude Code; apostrophe ʻ | Into brand context; normaliser in code |
| `logo`, `colour`, `font` | SVG/PNG logo; `#FF6A00`; Inter | Thumbnail/image briefs reference them; Telegram link preview later |
| `photo` | Event photos, founder headshots | Attached to a post (Telegram `sendPhoto`, so the 1,024 caption limit applies); recap drafts ask "use these 3 photos?" |
| `template` | Canva link, carousel template | Linked in design briefs |
| `document` | Pitch deck, one-pager, price list (PDF) | Later: extract text into the brain (Jasper "knowledge assets") |
| `reference_post` | A past post they love, a competitor post | Style reference ("style only, never copied", spec §7.2) |

**Storage.** A Supabase Storage private bucket `brand-assets` with path `${project_id}/${asset_id}.${ext}`. Storage RLS policies on `storage.objects` check `is_project_member((storage.foldername(name))[1]::uuid)`. Serve files through signed URLs, plus a 10 MB per-file cap and an image/PDF MIME allowlist.

```sql
create type asset_kind as enum ('snippet','glossary','logo','colour','font','photo','template','document','reference_post');
create table assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  kind asset_kind not null,
  name text not null check (char_length(name) between 1 and 120),
  text_value text check (char_length(text_value) <= 4000),   -- snippets, glossary, colour hex, reference text
  storage_path text,                                         -- files
  mime_type text, size_bytes int,
  channel_id uuid references channels(id) on delete set null, -- e.g. a Telegram-only footer
  created_by uuid references profiles(id), created_at timestamptz not null default now(),
  check ((storage_path is null) <> (text_value is null))
);
create table item_assets (item_id uuid references content_items(id) on delete cascade,
                          asset_id uuid references assets(id) on delete cascade, primary key (item_id, asset_id));
```

**Minimal viable version (before the freeze):** snippets plus glossary (text only, no Storage), used in `loadBrandContext` and inserted by code. Next, photo upload plus attach-to-post plus Telegram `sendPhoto`. Logo, colours and documents come later.

---

## 7. Analytics: what is actually feasible

| Platform | What an app can read | Access | Feasible before freeze? |
|---|---|---|---|
| **Telegram (Bot API)** | **No view counts.** The Message object has no views field and there is no stats method. A channel-admin bot can receive `message_reaction_count` updates (grouped, up to a few minutes late) | Bot already in place | Reactions: maybe (M). Views: **no** ([Bot API](https://core.telegram.org/bots/api)) |
| **Telegram (MTProto)** | `message.views/forwards/replies/reactions`; `messages.getMessagesViews` ("only users can use this method"); `stats.getBroadcastStats` needs admin rights and `can_view_stats`, and the threshold is "a server-side config" ([constructor](https://core.telegram.org/constructor/message), [views](https://core.telegram.org/method/messages.getMessagesViews), [stats](https://core.telegram.org/api/stats)) | The user must log in a *user account* to our server | **No.** A user session on our server is a security liability, and API Terms §1.4 require knowledge and consent. §1.5 also bans using Telegram data for AI/ML aggregation ([API terms](https://core.telegram.org/api/terms)), which needs a legal read before we feed metrics to Claude |
| **Telegram public preview** `t.me/s/<handle>` | Per-post views as rendered HTML ([example](https://t.me/s/telegram)) | None; public channels only | Technically yes (S–M). Risks: undocumented HTML can break any day; the ToS doesn't address scraping directly (unverified either way); the API Terms' AI/ML clause may apply in spirit. **Use only as an opt-in, user-triggered "refresh views" on the user's own channel, label it "estimated", and never as the only source** |
| **LinkedIn personal** | `memberCreatorPostAnalytics` (impressions, reach, reactions, comments, reshares, saves, link clicks, followers gained) needs `r_member_postAnalytics` from the **Community Management API**, a vetted product ([docs](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/members/post-statistics)) | Application + review; Development tier only on a fresh app with no other products ([overview](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview)) | **No.** Posting (`w_member_social`) is self-serve; analytics is not |
| **LinkedIn company page** | `organizationalEntityShareStatistics`, organic, 12-month window, user must be page ADMINISTRATOR ([docs](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/organizations/share-statistics)) | Same vetted product | No |
| **YouTube** | `videos.list` statistics: viewCount, likeCount, commentCount ([docs](https://developers.google.com/youtube/v3/docs/videos)); Analytics API for the owner via OAuth: views, estimatedMinutesWatched, averageViewDuration, subscribersGained/Lost, likes, comments, shares ([metrics](https://developers.google.com/youtube/analytics/metrics)). Default quota 10,000 units/day ([quota](https://developers.google.com/youtube/v3/determine_quota_cost)) | Google OAuth; sensitive scopes need app verification | Public stats by video ID: plausible later (S–M). Not before freeze. Note: sources conflict on whether uploads from unverified projects are forced private (`platforms-and-form-factor.md` vs the audit page) |

### The minimal "Results" stage that still closes the loop

1. **Manual entry, done fast.** On every published item, a "Log results" row: views, reactions, forwards/shares, comments, plus an optional "leads/sign-ups" and a 👍/👎 "felt right". The fields come from the course's network report and the UzTech monthly-report sheet (32 metrics, best/worst post). Home nudges 48h after publishing. Keyboard-first entry takes about 10 seconds per post.
2. **Channel size snapshot.** Monthly subscriber count per channel, so views ÷ subscribers can be compared across brands (the Telegram research uses that ratio).
3. **"What worked" (AI, monthly or on demand).** Input: the posts with results plus their rubric, format, hook/headline type, weekday/hour and length. Output: 3–5 *observations with evidence* ("Recaps: median 1.9k views vs 1.1k overall, n=4") and **proposed** rules or rubric changes. They go into the existing `brand_rules` proposed flow with `source = 'results'` and `evidence` filled. Arithmetic is computed in SQL/TS; the model only explains and proposes. That follows "never let the model judge" (`ruben-substack.md` #6, #7).
4. **Honest small-n.** Below 3 posts per rubric, say "not enough data yet" rather than invent a trend.

```sql
create type metric_source as enum ('manual','telegram_preview','telegram_reactions','youtube_api','linkedin_api');
create table post_metrics (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references content_items(id) on delete cascade,
  captured_at timestamptz not null default now(),
  views int, reactions int, shares int, comments int, clicks int, leads int,
  felt_right boolean, note text check (char_length(note) <= 500),
  source metric_source not null default 'manual',
  created_by uuid references profiles(id)
);
create table channel_snapshots (channel_id uuid references channels(id) on delete cascade,
  captured_on date not null, subscribers int not null, primary key (channel_id, captured_on));
alter type rule_source add value 'results';
```

Keep metrics as time-stamped rows, not columns on `content_items`, so repeated captures (24h, 7d) don't overwrite each other. "Latest" is a query, not a duplicated field.

---

## 8. Prioritised build plan (now → Sun 14:00)

The Should list in `mvp-spec.md` (LinkedIn → capture bot → MCP) still competes for this time. This plan suggests where loop features beat them **[I]**. The 8–9 stage is what makes the pitch "start to end", and Render's lesson is that closing the loop is the story.

### Build now (Sat, after Checkpoint 1)

| # | Item | Effort | Schema |
|---|---|---|---|
| 1 | **Results v0**: `post_metrics` + "Log results" on published items + Home nudge | M | `post_metrics`, `channel_snapshots` |
| 2 | **"What worked" monthly review** → proposed rules (`source='results'`) shown in the existing rules review; card on Home | M | `rule_source += 'results'` |
| 3 | **Adapt to channel** (parent → child per channel, language switch, platform spec) | M | `channels.instructions`; uses existing `parent_id` |
| 4 | **Sidebar regroup** Today / Content / Results / Brand + "Pillars" label | S | none |
| 5 | **Setup journey reorder** (first post before full setup) + post-setup steps | S | none (computed) |
| 6 | **Library v0: snippets + glossary** (text only), injected into `loadBrandContext`, header/footer inserted by code | S–M | `assets` (text kinds only) |
| 7 | **Platform specs constant** (Telegram 1,024 caption, YouTube title 100 / description 5,000 / tags 500) + deterministic check | S | none |

### Demo with an honest empty state (no fake data)

- **Results page** with no rows: "Publish a post, then log its numbers. Postbrain will tell you what works after 3 posts per pillar." Its seeded data is *real* UzTech numbers only if Sam enters them from the channel.
- **Audience & market tab:** a form for 2–3 reference brands + "Analyse" button, wired to a prompt over *pasted* posts (no scraping). If not built, show "Coming next: competitor snapshot" with no fake output.
- **YouTube variant:** Adapt fills title options, description and thumbnail brief into `platform_fields`; publishing is "Copy + open YouTube Studio".
- **Library photos:** an upload area disabled with "Photos and logos: next week". Snippets work.

### Later (after the hackathon)

- `rubric_channels` table and migrating off `rubrics.channel_id` (M–L; touches Rubrics, Plan and AI prompts).
- `brand_rules.channel_id` (rule scope per platform).
- Storage bucket + photo attach + Telegram `sendPhoto`; documents → brain extraction.
- Onboarding from URL / `t.me/s` import (after a ToS read); opt-in "refresh views" from the public preview.
- Telegram reaction counts via `message_reaction_count` updates.
- YouTube public stats by video ID; LinkedIn analytics only after Community Management API approval.
- Seasonality/breaks in the plan, per-channel usual hours, value-to-sales meter.

---

## Sources

Web sources are linked inline where they are used (fetched 18–19 Dec 2026).

Repo sources: `docs/mvp-spec.md`, `docs/decisions.md`, `docs/research/{competitors,yc-and-startups,postaxis-ferryman,ruben-substack,skills-and-tools,platforms-and-form-factor,course-notes-summary,uztech-smm-sheet}.md`, `docs/research/telegram/*.md`, `docs/research/ux/{brands,global}.md`, `src/lib/ai/context.ts`, `src/lib/constants.ts`, `src/app/(app)/projects/[projectId]/home/page.tsx`, `supabase/migrations/*.sql`.
