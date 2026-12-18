# MVP spec v3 (product name pending)

Status: **v3, direction approved by Sam (Fri 18 Dec, 23:00)** · Name pending · Tashkent · Code freeze **Sun 20 Dec, 14:00**
v2 drew on all research in `research/`. v3 adds the from-scratch onboarding path, event/launch campaigns from the UzTech sheet (`research/uztech-smm-sheet.md`), AI cost figures, and fixes the course attribution (Edfix course, studied by Sam). Decisions are logged in `decisions.md`.

## 1. One line

**A content brain for founders who run several brands.** Their raw material (notes, voice memos, links, past posts) becomes on-brand drafts for Telegram, LinkedIn, Instagram, YouTube and X, in English and Uzbek. It's planned by rubrics, approved by a human, and the brain learns from every edit.

Pitch line: *"Typa and Imagine (YC) proved founders pay for AI that writes in their voice. Nobody does it in Uzbek, on Telegram, across multiple brands, and none of them plans your month."*

## 2. Problem

- Building got cheap with AI; marketing didn't. Founders around Sam (UzTech, Saydly, StarsOl) are stuck on content.
- Generic AI gives everyone the same answer (Ruben: "everyone gets the same 7"), and every chat starts from zero.
- The SMM method (brand platform → rubrics → plan → production → report) lives in 9+ Google Sheets.
- Publishing is manual and spread across 5 platforms; Western tools ignore Telegram and Uzbek.

## 3. Target user

Founders, creators and community founders running **1–3 brands themselves** (personal brand + startup + community), with no SMM team. English UI; content in **English and Uzbek** (Latin, with Cyrillic conversion); Russian optional.

First users: UzTech (community), Saydly (startup), StarsOl (Telegram Stars marketplace), Sam's personal brand, then other hackathon founders and UzTech members.

## 4. Positioning vs the field

| | ChatGPT/Claude + prompts | PostAxis / Ferryman / Buffer | Typa / Imagine (YC) | SMMplanner | **Us** |
|---|---|---|---|---|---|
| Remembers brand + what was posted | ✗ (re-paste) | ✗ / partial | ✓ | partial | ✓ |
| Learns from your edits | ✗ | ✗ | partial | ✗ | ✓ edit → rule |
| Plans the month (rubrics) | ✗ | ✗ | ✗ | partial | ✓ |
| Several brands | manual | ✓ | limited | ✓ | ✓ |
| Uzbek | weak, generic | ✗ | ✗ | ✗ | ✓ incl. anti-AI-style rules |
| Telegram | ✗ | ✓ | ✗ | ✓ | ✓ publish + capture bot |
| Works inside Claude (MCP) | — | PostAxis ✓ | ✗ | ✗ | ✓ (should) |

**Why pay when prompts are free:** prompts are free; the system isn't. You pay for not re-pasting context, a brain that improves every week from your edits, a month planned for you, and one-click publishing. ("No magic prompt": results come from context plus a feedback loop.)

**Honest moat:** not the code. It's distribution (UzTech, Sam's audience, the SMM course), the method (Sam studied it at Edfix and applied it to UzTech as a 10-sheet system, so he knows where it breaks), local fit (Uzbek, Telegram, Payme/Click, local pricing), and over time each brand's learned rules and history.

## 5. Core loop

```
Capture ──► Brand brain ──► Rubrics ──► Plan ──► Draft options ──► Edit ──► Approve ──► Publish
(raw input)  (who we are,     (series)   (month)  (typical → rare)   │       (human)    (Telegram, LinkedIn,
              never-rules)                                           ▼                   copy+open others)
                                                      edit → proposed rule → brain
```

## 6. Anti-generic principles (built into every AI call)

1. **Input-first:** a draft starts from the user's raw material (note, voice memo, link, story, data). If there's none, the AI asks one question rather than inventing.
2. **Options, not one answer:** return 3 options labelled *typical → bold → rare*. The user picks; taste stays human.
3. **Never-rules:** the brand brain is mostly what the brand *never* does (words, shapes, claims), plus voice samples.
4. **Edit → rule:** when the user edits or rejects a draft, the AI proposes a voice rule ("never open with a question"). One click saves it to the brain.
5. **No repeats:** the last 10 posts of the project go into context as "don't reuse these hooks or structures"; suggest angles the last 3 didn't use.
6. **Anti-AI-style list per language:** banned words and shapes (e.g. "it's not X, it's Y", em-dash chains), in English **and Uzbek**. No public Uzbek list exists, which makes ours a unique asset.
7. **Deterministic checks:** channel length limits, hashtag counts and banned words are checked in code; violations are sent back to the model to fix. We don't let the AI grade its own writing quality.
8. **Frameworks are optional tools** (AIDA, PMHS, PAS, storytelling, article structure, headline types from the course). The default is "brand voice, no framework".

## 7. Scope

### Must: the demo loop (ship by Sat 22:00)
1. **Auth + projects**: sign up, multiple projects, switcher.
2. **Brand brain**: course brand platform (message, essence, character, values, rational/emotional benefits, attributes, USP), audience portrait, **never-rules**, voice samples, languages. **AI onboarding**: paste website/bio + 5–10 past posts → a brain draft to edit.
   - **Two onboarding paths.** *"I already post"*: import website/bio + past posts. *"Starting from zero"* (new startups with no voice yet):
     a short brief interview (what you do, for whom, their pains, why you vs alternatives, what you never do, main goal; modelled on the UzTech Brief sheet and the course's strategy skeleton) →
     **voice picker**: AI writes the same post in 3 contrasting voices (e.g. expert, friendly, bold), the user picks one and says what they dislike in the others → those become the first never-rules →
     optional "brands you admire": paste 2–3 posts as style references (style only, never copied) →
     **starter rubrics by project type** (community: event announce, reminder, recap, member spotlight; startup: build-in-public, launch, customer story, product tip, founder story; personal: lessons, opinions, behind the scenes).
     From then on, the edit → rule loop grows the voice.
   - Also from the UzTech sheet: main goal + KPI, publishing rhythm (e.g. Mon recap, Wed announce, Thu reminder), approver.
3. **Channels**: Telegram, LinkedIn, Instagram, YouTube, X, each with language, handle and **role** (e.g. Telegram = community core and where every CTA points, Instagram = showcase, YouTube = archive, LinkedIn = professional face).
4. **Rubrics**: goal, format, channel, posts/month, description, default framework, references. **AI suggests rubrics.**
5. **Plan**: month calendar + status board. **AI proposes the month** from rubrics × frequency as idea cards; the user accepts or rejects each.
6. **Capture + draft**: drop raw material on an idea → **3 draft options** (typical/bold/rare) with optional framework and headline type → editable.
7. **Edit → rule loop** (principle 4). This is the main demo moment.
8. **Adapt**: one click makes another channel or language version (EN ↔ UZ, Latin ↔ Cyrillic) as a linked item.
9. **Workflow**: idea → drafting → in review → approved → scheduled → published, + production checklist (text / media / design).
10. **Telegram publishing**: connect a channel via our bot (3-step guide), publish now or schedule.

### Should, first: campaigns (events and launches)
10b. **Campaign → content chain**: create an event or launch with a date (meetup, product launch, trip) → AI proposes the chain around it (announce T-7, reminder T-1 and T-2h, live T0, recap T+1, materials T+2, vibes reel), each item linked to the right rubric and channel. This is how UzTech actually works (the sheet's rubrics R01–R09 are one meetup chain) and how startups launch. If Must goes fast, this moves into Must.

### Should (in this order, from Sat 22:00)
11. **LinkedIn publishing** to a personal profile (self-serve `w_member_social`, no review).
12. **Telegram capture bot**: send a voice note or text to our bot → it picks the project → a draft appears in the app.
13. **MCP server** (4–6 tools: list projects, get brand brain, get plan, create draft, set status) + **"Export brand brain as a Claude Skill"**. Demo: ask Claude for drafts, they land in the review queue, approve, publish.
14. **Copy + open** for Instagram/YouTube/X: copy-ready text + specs (1080×1350, 9:16, caption limits).
15. Teammate invite (editor/reviewer) + comments.

### Won't (after the hackathon)
Instagram/X/YouTube API publishing (Meta review, X pay-per-post, Google verification; Zernio free tier is an option later), LinkedIn company pages, Higgsfield video (b-roll), thumbnail/cover builder, analytics/reports, payments in-app, Uzbek UI.

## 8. AI actions

| Action | Input | Output (structured) |
|---|---|---|
| Brand onboarding | URL/bio + past posts | brain fields + never-rules |
| Suggest rubrics | brain, channels | 4–6 rubrics |
| Propose month | rubrics, month, history | idea cards with dates |
| Draft | raw material + item + rubric + framework | 3 options with labels |
| Adapt | item + target channel/language | new body |
| Edit → rule | original vs edited text | 0–3 proposed rules |
| Capture (bot) | voice transcript/text | project guess + idea/draft |

Every call gets the same assembled context: brain + never-rules + anti-AI list (language) + channel rules + rubric + last 10 posts. Model: Claude Sonnet 5.5 for writing ($2 in / $10 out per million tokens, about $0.02–0.03 per draft action); Haiku 5.5 for cheap classification. Latin ↔ Cyrillic conversion is plain code, not AI. The brand brain is prompt-cached.

## 9. Data model (Supabase Postgres, RLS on every table)

```
profiles          id (= auth.users.id), full_name, created_at
projects          id, owner_id, name, type (personal|startup|community|other), created_at
project_members   project_id, user_id, role (owner|editor|reviewer)
brand_profiles    project_id (1:1), message, essence, character, values[], rational_benefits,
                  emotional_benefits, attributes, usp, audience_demographics, audience_psychographics,
                  audience_pains, audience_goals, voice_samples[], languages[], main_goal, kpi,
                  publishing_rhythm, onboarding_path (import|scratch), updated_at
brand_rules       id, project_id, kind (never|always|style), text, source (onboarding|edit|manual),
                  status (proposed|active|dismissed), created_at
channels          id, project_id, platform (telegram|linkedin|instagram|youtube|x), name, handle,
                  language, role, external_id (telegram chat id / linkedin urn), created_at
rubrics           id, project_id, channel_id, name, goal, format, per_month, description,
                  default_framework, reference_urls[], created_at
campaigns         id, project_id, name, type (event|launch|other), starts_at, details, status, created_at
content_items     id, project_id, rubric_id?, channel_id?, campaign_id?, parent_id?, title, raw_input, source, body,
                  language, framework?, headline_type?, status, scheduled_at?, published_at?,
                  external_post_id?, check_text, check_media, check_design, assignee_id?,
                  created_by, created_at, updated_at
draft_options     id, item_id, label (typical|bold|rare), body, chosen bool, created_at
linkedin_tokens   user_id, access_token (encrypted), expires_at            -- should
comments          id, item_id, user_id, body, created_at                    -- should
```

Code constants (one file each, a single source of truth): frameworks, headline types, goals, formats, platform limits/specs, anti-AI-style lists (EN, UZ).

## 10. Stack

Next.js 16 (App Router, TS strict) + Shadcn · Supabase (auth, Postgres + RLS, storage, `pg_cron` for scheduled publishing) · Claude API · Telegram Bot API · LinkedIn API (should) · MCP server as a Next.js route (should) · Vercel + Vercel Analytics. No gstack during the hackathon (see `research/skills-and-tools.md`).

## 11. Pricing hypothesis (to test this weekend)

- **Free**: 1 project, limited AI, Telegram publishing.
- **Creator ~$8–10/mo** (local UZS price): 3 projects, full AI, all channels, MCP.
- **Team ~$25–30/mo**: 10 projects, teammates, approvals.
- AI is included with a fair-use cap; BYOK later for agencies.
- Hackathon test: a "founding member" pre-order link (Payme/Click). One real payment beats 50 sign-ups.

## 12. Timeline (Tashkent)

| When | Goal |
|---|---|
| Fri 22:30–02:00 | Sign-off · scaffold · auth · schema · **live deploy** · projects + brand brain form |
| Sat 08:30–13:30 | AI onboarding · rubrics · plan · capture + 3 options · edit → rule |
| **Sat 14:00** | **Checkpoint 1**: UzTech brain → month plan → draft options → edit becomes a rule |
| Sat 14:30–22:00 | Telegram publish/schedule · adapt · workflow · onboard UzTech/Saydly/StarsOl + hackathon founders |
| Sat 22:00–02:00 | Should list in order (LinkedIn → capture bot → MCP) |
| Sun 08:00–12:30 | Pitch deck · backup demo video · fixes |
| **Sun 13:30** | Final commit · submit (repo + deck + live URL) |

## 13. Risks

1. **Uzbek quality**: Sam tested Uzbek posts in ChatGPT and found them good, so no separate test. The UZ anti-AI list is built from real UzTech edits.
2. **Scope**: nothing from Should starts before Telegram publishing works end to end.
3. **Telegram setup friction** → a 3-step in-app guide + a "test post" button.
4. **"How are you different from PostAxis / SMMplanner / Claude Projects?"** → they move posts or start from zero; we plan the month and learn the brand from your edits, in Uzbek. See §4.
5. **Generic output** → §6 principles; demo the "same 7" contrast live.

## 14. Open decisions for Sam

- Product name.
- Sign-off on Must and Should order.
- Accounts: Supabase project, Telegram bot (@BotFather), Anthropic API key, Vercel; LinkedIn developer app (for Should 11).
