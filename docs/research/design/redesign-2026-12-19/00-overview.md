# Redesign research: overview (Sat 19 Dec 2026)

Four areas, researched from working products and design galleries. Every reference has a real URL in the area files:

| File | Area |
|---|---|
| `01-onboarding-brands.md` | Landing, sign-up, welcome, All brands, guided setup, shared components (checklist, AI working state, empty state, toasts) |
| `02-calendar-planning.md` | Calendar, AI ideas, Campaigns, Autopilot surfaces |
| `03-editor-ai-writing.md` | Post editor: drafts, AI tools, checks, learned rules, versions, publishing |
| `04-brain-insights-settings.md` | Brain, Pillars, Market, Results, Channels, Library, Settings, app shell |

Everything stays inside `docs/design/design-direction.md` (v2 "Studio Pro").

## The one finding all four areas share

Postbrain is good at saying **what comes next**. It is weak at four other things a person needs to carry on the AI's work:

1. **What did the AI just do?** Results appear, but nothing sums them up, and they're gone once you move on.
2. **Who did this?** AI text, your edits, your agent's drafts and Autopilot's work all look the same. Brain fields the AI guessed look like facts you typed.
3. **What is waiting on me?** Different counts in different places. "Nothing waits on you" sits next to 6 waiting ideas.
4. **How do I undo it?** There's almost no undo for AI actions.

## The handoff system (build once, use on every page)

These six patterns came up in all four areas. Together they are the answer to "easy to continue".

| # | Pattern | What it looks like | Seen in |
|---|---|---|---|
| 1 | **Receipt + your turn** | After every AI action: "Done: 7 ideas for December · 2 credits · 30 s" and one button "Your turn: review Monday's draft". Kept where you can find it later (setup rail, bell, post history). | GitHub Copilot session logs, Lovable history, VS Code agent edits |
| 2 | **Dashed = AI proposed, solid = yours** | One visual rule for ideas, rules, pillars, brain fields, hooks, market actions. Accepting makes it solid. | Typefully planned posts, Linear Triage, Granola (your points in black) |
| 3 | **Name the author** | A small chip on drafts, brain fields and activity: AI · You · Your agent (key name) · Client · Autopilot. | Typefully API/MCP badges, Linear agents, Grammarly Authorship |
| 4 | **One "Needs you" count** | One query, shown the same everywhere: brand switcher, bell, All brands list, Calendar rail, Brain ("3 rules to review"), Results ("2 posts need numbers"). | Linear Triage / My issues |
| 5 | **Undo at two sizes** | Undo on every toast (Add all, Add to brain, Apply fix, Publish now for 10 s), plus "Restore" history for the brain and month plans. Undo instead of "Are you sure?" | Sonner action toasts, Notion Agent, Vercel Instant Rollback |
| 6 | **Plan before spend** | Anything over ~3 credits shows what it will make first ("7 posts across 5 pillars, from Mon 21"), then Run. | Gamma outline-first |

## Page by page: the best idea for each

| Page | Best alternative | Effort |
|---|---|---|
| Landing | Show the handoff loop as the hero: "wrote 3 drafts → you cut a line → new rule". Real Saydly output, real screenshots. | S |
| Sign-up / welcome | Chips instead of dropdowns; honest "about 6 min"; say what happens next. | S |
| All brands | "Needs you" list on top; one black action button per card; one status word ("On track / Needs you") instead of three pills; consistency strip as squares, not hatched bars. | S–M |
| Guided setup | Receipt after each AI step, kept in the left rail; step list with a timer and skeleton cards while the AI works (15–35 s of silence today). | S–M |
| Calendar | Right rail "Needs you" (AI ideas, drafts to OK, undated posts) replacing the empty "No date" column; AI chips without inner buttons (Add/Skip on hover and in the rail) and a "why" hover; "Skip all" with undo instead of "Discard". | S–M |
| Autopilot | "While you were away" card: each number links to the items; "Undo this run" for untouched ideas; says when it runs next, with Pause. | S–M |
| Campaigns | Day strip T-5…T+7 with offsets as the main label; progress card after "Add to plan". | M |
| Editor | Publish bar lists what blocks the post and one named next action; status merged into the step bar with "Waiting on: you / client"; every AI change shows as a diff with Keep / Undo; right rail becomes "To do · Comments · History". | S–M |
| Brain | "Review what Postbrain wrote": AI draft marker on each AI-written field with Keep / Edit and a count of fields not yet checked. | M (schema) |
| Market | Summary and limits first; grey hover citations; an action on each finding ("Add as pillar", "Plan a post"). | S–M |
| Results | Four stat cards with change vs last month; empty cards say what unlocks them; a short "needs numbers" list; "fetched by Autopilot" tags. | S–M |
| Channels | One status pill with a verb and a setup checklist per card; drop the duplicate Connect banner; wizard steps tick themselves. | S |
| Settings / shell | Credits meter refreshes after each AI action; AI agents page with one tab per tool instead of three code blocks. | S |

## Suggested build order

**Tonight, small and high impact (S each, no schema change):**
1. Undo on toasts: Add all ideas, Add to brain, Apply fix, Approve (Sonner actions).
2. AI working state: step list + timer + skeleton draft cards.
3. Calendar AI chips: Add/Skip on hover, "Skip all" with undo, honest top line.
4. Editor publish bar: blockers + one named next action.
5. Quick wins: grey "Why" lines and citations (orange reads as an error), credits meter refresh, Channels duplicate banner, one-brand layout on All brands.

**Next (M, some need schema first):**
- Receipt + your turn card (setup, Autopilot, bell). Needs an activity row per AI action with its actor.
- One "Needs you" query and count across the shell.
- Author chips. Needs an `actor` on activity (agent key name, Autopilot) so it is stored, not guessed.
- Brain "review what Postbrain wrote". Needs a per-field confirmed flag.
- Inline diff with Keep / Undo for AI changes, and version restore. Needs a versions table.

## Data the designs need (schema first, don't fake it)

- Activity actor: who did each change (you, AI, agent by key, Autopilot, client).
- Brain field status: AI-written vs confirmed, per field.
- Versions: a row per AI action and save, for restore.
- Idea reason ("why this idea"): today `angle` says what the post is, not why it was chosen.
- Already there: `campaign_id` on posts (campaign progress), `angle` (AI idea apart from facts), `month_planned_at`.
