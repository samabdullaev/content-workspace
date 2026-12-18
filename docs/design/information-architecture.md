# Postbrain: information architecture and key flows

Draft for review · Sat 19 Dec 2026, 00:40. Visual design comes after `research/design-references.md`.

## App shell

```
┌──────────────┬─────────────────────────────────────────────┐
│ [UzTech   ▾] │  Page title                    [primary CTA] │
│  (switcher)  │                                              │
│              │                                              │
│ ✦ Capture    │                                              │
│ ▦ Plan       │                  page content                │
│ ✎ Drafts     │                                              │
│ ⚑ Campaigns  │                                              │
│ ─────────    │                                              │
│ ◉ Brand brain│                                              │
│ ≡ Rubrics    │                                              │
│ ⇄ Channels   │                                              │
│ ─────────    │                                              │
│ ⚙ Settings   │                                              │
│ (avatar)     │                                              │
└──────────────┴─────────────────────────────────────────────┘
```

- **Project switcher** at the top of the sidebar: each brand is a separate workspace. "+ New project" lives in the switcher.
- Top group = **daily work** (capture, plan, drafts, campaigns). Bottom group = **setup** (brain, rubrics, channels), which you touch rarely after onboarding.
- Mobile: the sidebar collapses into a sheet; Capture is a floating button.

## Routes

| Route | Page | Purpose |
|---|---|---|
| `/projects` | Project list | first screen after login; create project |
| `/projects/new` | Onboarding | two paths: import or from scratch |
| `/projects/[id]` | → redirects to Plan | |
| `/projects/[id]/plan` | Plan | month calendar ⇄ status board; "Plan this month with AI" |
| `/projects/[id]/items/[itemId]` | Item editor | raw material → 3 options → edit → rules → approve → publish |
| `/projects/[id]/capture` | Capture | quick inbox: paste a thought, link, voice note text → becomes an idea |
| `/projects/[id]/campaigns` | Campaigns | event/launch → content chain |
| `/projects/[id]/brain` | Brand brain | platform, audience, never-rules (incl. proposed rules from edits), voice samples |
| `/projects/[id]/rubrics` | Rubrics | series list; "Suggest rubrics" |
| `/projects/[id]/channels` | Channels | add channel; connect Telegram (3-step guide + test post) |
| `/projects/[id]/settings` | Settings | members, delete project, export brain as Claude Skill (should) |

## Key flows

### A. First run (< 2 minutes to first value)
1. Sign up → `/projects` (empty) → "Create your first brand".
2. Name + type → choose path:
   - **"I already post"**: paste a website/bio + 5–10 past posts → AI fills the brain → review screen (edit anything, accept never-rules).
   - **"Starting from zero"**: 6 brief questions → voice picker (same post in 3 voices; pick one, say what you dislike) → AI fills the brain.
3. Starter rubrics are suggested by project type → user keeps or removes them.
4. Land on **Plan** with a ready "Plan this month with AI" button. First value = a month of ideas in the brand's voice.

### B. Plan the month
Plan page → "Plan this month" → AI proposes idea cards (date, rubric, channel, angle) → the user accepts or rejects each (nothing is added silently) → accepted cards appear on the calendar as `idea`.

### C. Idea → published post (the demo loop)
1. Open an idea → add raw material (what actually happened, a link, numbers). If empty, the AI asks one question.
2. "Draft" → **3 options side by side: typical / bold / rare** (optional framework + headline type).
3. Pick one → edit freely → on save, Postbrain compares the edit to the chosen option and **proposes 0–3 voice rules** ("Never open with a question") → one click adds a rule to the brain.
4. Checks run in code (length per channel, banned words, AI-style list) and are shown inline.
5. "Adapt" → creates a linked version for another channel or language (EN ↔ UZ, Latin ↔ Cyrillic).
6. Send to review → reviewer approves (or the owner self-approves) → **Publish now / Schedule** (Telegram) or **Copy + open** (other platforms).

### D. Campaign
Campaigns → "New event/launch" (name, date, details) → AI proposes the chain (T-7 announce, T-1 reminder, T-2h, T0 live, T+1 recap, T+2 materials) → accept → items land on the calendar linked to the campaign.

### E. Capture (should)
Anywhere → Capture (or the Telegram bot later) → paste text → Postbrain guesses the rubric → creates an idea with the raw material attached.

## Demo script (Checkpoint 1 and the final pitch)
1. Show the plain-ChatGPT answer: generic.
2. UzTech brain (already set up) → "Plan this month" → accept 5 ideas.
3. Open the meetup recap idea → paste raw notes → 3 options → pick "bold" → edit one line → Postbrain proposes a rule → save it.
4. Publish → the post appears in a real Telegram channel.
5. Switch project to Saydly: a different voice on the same feature.
