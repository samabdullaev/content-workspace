# Content Workspace — MVP spec (hackathon draft)

Status: **draft, waiting for Sam's sign-off** · Written Fri 18 Dec 2026, 21:30 Tashkent · Code freeze Sun 20 Dec, 14:00

## 1. One line

The SMM methodology as software: each project gets a **brand brain** and **rubrics**. AI turns them into a content plan, drafts each post in the brand's voice with a proven framework, and publishes approved posts straight to Telegram.

## 2. Problem

Building products got cheap with AI; marketing them did not. Founders and community leads (UzTech, Saydly, StarsOl) know they should post regularly, but:

- Strategy lives in a dozen Google Sheets (content plans, rubric tables, production checklists, reports). The SMM course itself teaches 9+ separate sheet templates.
- Every ChatGPT/Claude session starts from zero: they re-paste the brand, the audience and the tone each time, and the output sounds generic.
- Work across several projects (personal brand + startup + community) gets mixed up.
- Posting to Telegram, the main channel in Uzbekistan, is manual. Most Western schedulers don't support it (see `research/competitors.md`).

## 3. Target user (MVP)

**Founders and creators who run 1–3 brands themselves**: a personal brand, a startup and a community. They usually have no SMM team, or 1–2 helpers. English UI. Content can be written in English, Uzbek (Latin/Cyrillic) or Russian.

First users: **UzTech** (community), **Saydly** (startup), **StarsOl** (Telegram Stars marketplace, Uzbek), and Sam's personal brand.

## 4. Positioning

| | Generic AI chat | Schedulers (Buffer, SMMplanner) | **Us** |
|---|---|---|---|
| Knows your brand every time | ✗ (re-paste) | partial / none | ✓ brand brain on every AI call |
| Strategy → plan (rubrics) | ✗ | ✗ | ✓ rubric-based plan generator |
| Copy frameworks (AIDA, PMHS…) | only if you ask | ✗ | ✓ built in |
| Uzbek Latin ↔ Cyrillic, Russian | ok-ish | ✗ | ✓ adapt per channel/language |
| Telegram publishing | ✗ | SMMplanner ✓, Buffer ✗ | ✓ |

The pitch line: **"Not another AI writer. A workspace that knows your brand and runs your content workflow, with AI doing the work at each step."**

## 5. Core workflow (taken from the course)

```
Brand brain ──► Rubrics ──► Monthly plan ──► Draft ──► Review ──► Publish ──► Report
 (who we are)   (series)     (calendar)     (AI+framework) (check)  (Telegram)  (later)
```

The **rubric** (*rubrikator*) is the key idea that generic tools lack: a recurring content series with a goal, format, channel and monthly frequency (e.g. "FAQ – carousel – Instagram – 4/month – goal: educate"). The plan is generated from rubrics, so every post serves the strategy.

## 6. Scope

### Must (the demo loop)
1. **Auth + projects**: sign up, create several projects, switch between them.
2. **Brand brain** (per project), modelled on the course's brand platform:
   - message, essence, character (tone of voice), values, rational and emotional benefits, attributes, USP
   - audience portrait: demographics, psychographics, pains, goals
   - do / don't rules, example posts (good voice samples), content languages
   - **AI onboarding**: paste a website URL or bio and a few old posts, and AI fills a first draft of the brand brain for the user to edit.
3. **Channels**: add the project's channels (Telegram, Instagram, LinkedIn, YouTube, TikTok…) with language and handle.
4. **Rubrics**: name, goal (inform / engage / educate / sell / brand), format, channel, posts per month, description, default framework, reference links. **AI suggests rubrics** from the brand brain.
5. **Content plan**: a calendar (month) and a board by status. **AI generates a month** from rubrics × frequency, as idea cards with titles and angles.
6. **Draft editor**: pick a framework (AIDA, PMHS, PAS, storytelling, article structure) and a headline type (how-to, mistakes, numbers, mystery…), then **AI drafts** using the brand brain, rubric and channel rules. The draft is fully editable.
7. **Adapt**: one click makes a version for another channel or language (Uzbek Latin ↔ Cyrillic, Russian, English). It's stored as a linked item.
8. **Status workflow**: idea → drafting → in review → approved → scheduled → published, plus the course's production checklist (text / media / design).
9. **Telegram publishing**: connect a channel through our bot, then publish now or schedule. Sam's demo moment: press publish and the post appears in the real UzTech channel.

### Should (if time allows, in this order)
10. **Brand check**: AI reviews a draft against the brand brain (tone, don'ts, CTA, length) before approval and lists concrete fixes.
11. Invite a teammate as editor or reviewer, and leave comments on an item.
12. Asset upload (cover image attached to a post; Telegram sends it as a photo post).
13. Copy-ready export for non-Telegram channels (copy text + specs: 1080×1350, 9:16, etc.).

### Won't (after the hackathon)
Thumbnail/cover builder, Instagram/LinkedIn API publishing (app review takes weeks), analytics and reports, org-structure/roles chart, video guides, payments in-app, Uzbek UI.

## 7. AI touchpoints

All of them are **structured actions on a screen** (buttons that fill fields), never a chat box. Every call gets the same assembled context: brand brain + channel rules + rubric + framework.

| Action | Input | Output |
|---|---|---|
| Brand onboarding | URL / bio / sample posts | brand brain fields (JSON) |
| Suggest rubrics | brand brain, channels | 4–6 rubrics (JSON) |
| Generate month | rubrics, month, existing items | idea cards with dates (JSON) |
| Draft | item + rubric + framework + headline type | title + body |
| Adapt | item + target channel/language | new body |
| Brand check | draft + brand brain | score + list of issues/fixes |

Model: Claude. The exact model is chosen after a quick Uzbek-quality test tonight (see risks).

## 8. Data model (Supabase Postgres, RLS on every table)

```
profiles          id (= auth.users.id), full_name, created_at
projects          id, owner_id → profiles, name, type (personal|startup|community|other), created_at
project_members   project_id, user_id, role (owner|editor|reviewer)            -- should
brand_profiles    project_id (PK, 1:1), message, essence, character, values text[],
                  rational_benefits, emotional_benefits, attributes, usp,
                  audience_demographics, audience_psychographics, audience_pains, audience_goals,
                  dos text[], donts text[], example_posts text[], languages text[], updated_at
channels          id, project_id, platform (telegram|instagram|linkedin|youtube|tiktok|facebook|x),
                  name, handle, language, telegram_chat_id (nullable), created_at
rubrics           id, project_id, channel_id, name, goal, format, per_month int,
                  description, default_framework, reference_urls text[], created_at
content_items     id, project_id, rubric_id?, channel_id?, parent_id? (adaptation of),
                  title, angle, body, language, framework, headline_type,
                  status, scheduled_at?, published_at?, telegram_message_id?,
                  check_text bool, check_media bool, check_design bool,
                  assignee_id?, created_by, created_at, updated_at
comments          id, item_id, user_id, body, created_at                       -- should
assets            id, project_id, item_id?, storage_path, mime, created_at      -- should
```

Frameworks, headline types, goals, formats and platform specs are **code constants** (one file, one source of truth), not tables. Their content comes from the course notes.

## 9. Stack

- **Next.js 16** (App Router, TypeScript strict) + **Shadcn** primitives, npm
- **Supabase**: auth (email magic link + Google), Postgres with RLS, storage
- **Claude API** for all AI actions (structured outputs)
- **Telegram Bot API**: one bot of ours. The user adds it as an admin of their channel and we post via `sendMessage` / `sendPhoto`
- Scheduled publishing: a Supabase `pg_cron` job calls a protected `/api/cron/publish` route every minute (Vercel Hobby cron runs only daily)
- **Vercel** hosting + Vercel Analytics. Sign-ups are verifiable from the `profiles` table.

## 10. Timeline (Tashkent time)

| When | Goal |
|---|---|
| Fri 21:30–01:00 | Spec signed off · scaffold · auth · Supabase schema · **deployed skeleton live** |
| Sat 01:00–03:00 | Projects + brand brain form + AI brand onboarding |
| Sat 09:00–13:30 | Channels, rubrics (+AI suggest), content board/calendar, AI month plan, AI draft |
| **Sat 14:00** | **Checkpoint 1**: show brand brain → plan → draft, with UzTech data |
| Sat 14:30–20:00 | Onboard UzTech/Saydly/StarsOl · Telegram connect + publish + schedule · adapt |
| Sat 20:00–01:00 | Brand check · statuses/checklist polish · bug fixes from real users |
| Sun 08:00–12:00 | Pitch deck · backup demo video · final fixes |
| **Sun 13:30** | Last commit (freeze 14:00) · submit form (repo + deck + live URL) |

## 11. Getting verifiable users

- Sam's 3 projects + teammates of each (separate accounts).
- A post in the UzTech Telegram channel: "free for community founders during beta" with the sign-up link.
- Other hackathon teams: they all need launch posts on Sunday. Offer it to them on Saturday evening.
- Optional strong signal: a "founding member" pre-order link (Payme/Click). One real payment beats 50 sign-ups.

## 12. Risks

1. **Uzbek quality**, especially Cyrillic. Test tonight with 3 real UzTech posts. If it's weak, pitch English/Russian + Uzbek Latin only.
2. **Scope**: protect the Must loop. Nothing from Should starts before Telegram publishing works.
3. **Telegram setup friction**: the user must add our bot as channel admin. Write a 3-step guide in the UI.
4. **SMMplanner** already has AI + Telegram + approvals. Our answer is the brand brain + rubric plan + Uzbek + founder focus. Be ready for that question in Q&A.

## 13. Open decisions for Sam

- Product name (working name: Content Workspace).
- Sign-off on the Must list above.
- Accounts to create: Supabase project, Telegram bot (@BotFather), Anthropic API key, Vercel project.
