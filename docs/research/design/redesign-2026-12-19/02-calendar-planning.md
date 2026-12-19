# Redesign research 02: Calendar, Campaigns, Autopilot

Sat 19 Dec 2026. Area: Calendar (/plan), Campaigns, Autopilot, and their parts.
Built on: `docs/design/design-direction.md` (v2 "Studio Pro"), `docs/research/ux/plan.md`, `plan-v2.md`, and the Saydly run (`docs/research/ux/saydly-e2e-2026-12-19.md`).
Screens read: saydly-14, 27, 52 (calendar), 46 (phone), 33 (campaign), 26 (autopilot).

Earlier research already covers the no-date tray, drag rules, keyboard, bulk bar and chip colour channels (Buffer, Planoly, Linear, Typefully, Metricool, Hootsuite). This file does not repeat them. It adds new references, mostly about **how a person picks up the AI's work**.

All URLs below were opened or came back in search results today. Where I only saw a search snippet, it says "(snippet)".

---

## 1. Calendar (/plan)

### Now
- The top line says "Nothing waits on you" while 6 AI ideas wait on the same screen. The page gives two different answers to "what do I do next?"
- Chips show 2 to 3 words ("Step 1: A free call,..."). AI chips spend half their width on ✓ and ✕, so you can't judge an idea without opening it. The status glyph (tiny circle or dot) has no words.
- Past weeks (1 to 18 Dec) take two thirds of the grid and are empty. The empty "No date" tray takes a full column. The opportunities list sits below the fold and has no "Add" button, so it is a dead end.

### Alternative A: "Rest of month" view that starts at today
- **What:** Default to a rolling view: this week plus the next 3 weeks. Past weeks fold into one thin row ("1 to 18 Dec: 2 posts published"). The month view stays one click away.
- **Reference:** Sprout Social says its week view helps you "identify gaps on a day-by-day basis", and its month view shows post counts per day (snippet): https://support.sproutsocial.com/hc/en-us/articles/360000121343 . Motion's AI Agenda puts only what is next and what is late in front of you: https://usemotion.com/help/time-management/ai-agenda/ai-agenda-how-to-guide
- **Borrow:** Show past days as counts only. Give the rows to the days that still need work. This also fixes the Sunday column cut off below 1250 px, because cells get wider.
- **Effort:** M

### Alternative B: One "Needs you" rail instead of the empty No-date tray
- **What:** The right column becomes a queue with three short groups: "AI ideas to review (6)", "Drafts ready for your OK (0)", "No date (0)". Each row has the title, pillar and day, plus Add and Skip. The no-date drop zone shows only while you drag.
- **Reference:** Linear Triage keeps AI suggestions in one inbox. You can "accept it, dismiss it", and hover shows "why it's appearing": https://linear.app/docs/triage-intelligence . Typefully keeps a Queue tab in the sidebar, and planned posts are "shown with a dashed outline": https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar
- **Borrow:** Make one place the answer to "what waits on me". The top one-liner then counts from this rail, so it can never say "nothing waits" while ideas wait.
- **Effort:** M

### Alternative C: Opportunities become chips you can drop on a day
- **What:** Each opportunity gets "Add to [Fri 25]" and "Pick a day". Also show a small marker on its date in the grid (for example a flag on 25 Dec and 1 Jan), so events sit where they happen.
- **Reference:** Hootsuite shows "suggestions for the best times to publish" right in the Planner calendar: https://www.hootsuite.com/whats-new/best-times-to-publish-is-now-in-planner . Wix shows "a calendar and a weekly list of recommended posts", each with **Edit & Schedule**, **Regenerate** and **Remove Suggestion**: https://support.wix.com/en/article/social-media-marketing-setting-up-suggested-social-posts
- **Borrow:** A suggestion is always one click from becoming a planned item, and it shows on its date, not only in a list below the fold.
- **Effort:** S (button) / M (date markers)

### Alternative D: Week view with two-line cards as the main working view
- **What:** Make Week the place you work, and Month the place you scan. Cards show pillar bar, channel, status word and the full first line of the title.
- **Reference:** Typefully's Queue View is "a kanban-style board that makes it super fast to schedule a full week of content at once": https://typefully.com/changelog/enhanced-calendar-with-drafts-sidebar-and-queue-121 . Plan-v2 section 4.6 already specs a week view.
- **Borrow:** Columns per day, room for the full title. Ideas and accepted posts live in the same column, so the difference between them is only the outline.
- **Effort:** M

---

## 2. Campaigns

### Now
- The chain is a list of rows. You can't see the rhythm (gaps, the launch day, what is before or after) at a glance.
- Day pickers cut the date ("Thu 17 D..."). The chain once proposed a past day (fixed in 51df6e7, but nothing shows *why* a day is blocked).
- After "Add 6 to plan" the campaign card does not show the posts' progress (drafted, approved, published).

### Alternative A: A horizontal strip T-5 to T+7 above the list
- **What:** A thin day strip with T0 in the middle, a dot on each proposed day, past days greyed and struck out, weekends tinted. Click a dot to move that post. The list stays below for titles.
- **Reference:** CoSchedule campaign templates: "Scheduled items keep their time, and their dates become relative to the campaign's date": https://coschedule.com/support/marketing-calendar/marketing-campaigns/creating-and-using-marketing-campaign-templates . Asana Timeline links work to key launch dates: https://asana.com/templates/for/marketing/campaign-management
- **Borrow:** Show the offset (T-1, T+2) as the main label and the real date as the second line. Then the date never needs truncating.
- **Effort:** M

### Alternative B: Move the launch day, and the chain follows (with a preview)
- **What:** Edit the launch date. A small sheet lists "Teaser: Thu 17 → Fri 18" for every post, with Apply and Cancel.
- **Reference:** Asana auto-shifts dependent dates. Outside Timeline, "a modal will appear displaying all the resulting date changes for dependent tasks" (snippet): https://help.asana.com/s/article/auto-shifting-dates-for-dependent-tasks
- **Borrow:** Never move several posts silently. Show the before and after list, then apply.
- **Effort:** M

### Alternative C: Campaign card turns into a progress view after adding
- **What:** Once added, the card shows counts by status, the next post due, and a link "See on calendar" that filters the calendar to this campaign.
- **Reference:** Sprout's Campaign Planner Overview shows "the volume of scheduled or queued posts, posts needing approval, drafts, and sent posts", plus "the 7-day outlook and the next five posts" (snippet): https://support.sproutsocial.com/hc/en-us/articles/4404605325325-Sprout-Campaigns
- **Borrow:** The campaign stays useful after the AI's job is done. It answers "how far along am I?"
- **Effort:** S to M (a campaign filter needs a campaign link on posts; check the schema first)

---

## 3. Autopilot

### Now
- The top line is one grey sentence. It doesn't link to what the run made.
- Settings shows the last run as a grid of numbers ("Ideas planned 6", "Ready for you 0"). Numbers are not clickable. "5 draft(s) are being written" has no place to watch them.
- It still showed "10 AI actions, about $0.34" in the screenshot (the run says this wording was fixed; check it's gone).

### Alternative A: "While you were away" card on top of Calendar
- **What:** After a run, a dismissible card: "Autopilot ran Sat 19, 18:02. Planned 6 ideas · refreshed market research · 5 drafts on the way." Each part is a link (ideas filter the grid; drafts open the rail). Buttons: "Review ideas" and "Undo this run".
- **Reference:** Linear Pulse delivers "a personal AI-generated summary of updates... daily or weekly to your Linear inbox" (snippet): https://linear.app/changelog/2025-04-16-pulse . GitHub Copilot puts a "Copilot started work..." event in the timeline with **View session**: https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/track-copilot-sessions
- **Borrow:** A summary written in plain words, where each noun is a link to the real items. One button to see the whole log.
- **Effort:** S (from existing last-run data) to M (undo)

### Alternative B: Run log as a timeline in Settings
- **What:** Replace the number grid with a short list of runs, newest first. Each run expands into steps: "Read 15 sources", "Planned 6 ideas (4 added, 2 skipped)", "Drafted 5 posts". Every step links to its items.
- **Reference:** GitHub Copilot session logs show "internal reasoning and the tools it used", and its logs now show steps "when these steps start and finish": https://github.blog/changelog/2026-03-19-more-visibility-into-copilot-coding-agent-sessions/
- **Borrow:** Show steps with start and finish, plus the outcome of each step after the person acted ("4 added, 2 skipped"). That closes the loop.
- **Effort:** M

### Alternative C: Per-task setting "Suggest / Do it / Off"
- **What:** For each line in "What it does" (plan ideas, draft posts, propose rules), a three-way switch. Suggest = shows as dashed ideas. Do it = applied, with a small "by Autopilot" mark. Off.
- **Reference:** Linear team settings offer "show, auto-apply, hide" for each kind of suggestion: https://linear.app/docs/triage-intelligence . Wix lets you set "how many suggested social posts you want per week": https://support.wix.com/en/article/social-media-marketing-setting-up-suggested-social-posts
- **Borrow:** The person decides how much the AI may do without asking, per task. Trust grows step by step.
- **Effort:** M (needs a per-task setting in the schema)

---

## 4. Components

### Calendar day cell
1. **Count first, chips second.** When a day has more than 2 items, show "+2" and open a popover. Sprout's month view shows post counts per day (snippet, link above). Effort S.
2. **Gap hint only on cadence days.** Typefully: "the monthly view now displays empty slots" (changelog link above). Show one faint "+ slot" where a pillar's rhythm expects a post, instead of hatching whole weeks. Effort S.
3. **Today ring stays, past cells shrink.** See Calendar A.

### Post chip (accepted)
1. **Title first, glyph as a word on hover.** Drop the tiny dot. Put the status as a 2-letter coloured tag at the end, or only colour the left bar by status and the fill by pillar (plan-v2 has the colour rules). Effort S.
2. **Two-line chip in week view** with the full first line of the title. Reference: Typefully Queue View (link above). Effort M.

### AI-suggested item vs accepted item
1. **Dashed outline, no buttons inside the chip.** Typefully already uses "a dashed outline" for planned posts, so the dashed look is a known pattern. Move ✓ and ✕ to hover (desktop) and to the rail (B). The chip then has room for the title. Effort S.
2. **"Why this?" line.** Linear shows why a suggestion appears on hover (link above). Show "Pillar: How We Work · fills a 5-day gap" in the hover card. Effort S (if the plan stores the reason; check the schema).
3. **Accepted becomes solid, with a short fade.** assistant-ui's recommendation card "collapses to a confirmation line once accepted" (snippet): https://www.assistant-ui.com/elements/recommendation-card . shapeof.ai: show AI output as "a suggestion layer, not an overwrite": https://www.shapeof.ai/patterns/inline-action . Effort S.

### Filter chips (pillars, channel, status)
1. **Chip = legend = filter**, already specced in plan-v2 4.4. Add an "active filters (2) · Clear" pill when any are on. Metricool shows an active-filter count (plan-v2 table). Effort S.
2. **Add an "AI ideas only" toggle** next to Status, so a person can review just the AI's work. Effort S.

### Status pills
1. **Word + colour, never colour alone.** Use the v2 status tokens. Motion pairs each state with an icon and a name ("On Track", "Missed Deadline"): https://www.usemotion.com/help/time-management/auto-scheduling/reference-auto-scheduling/status-indicators . Effort S.
2. **A "late" state.** Motion marks overdue items with ❗ and collects them in a "Resolve Issues" box: https://help.usemotion.com/product-and-feature-guides/calendar/tasks/understanding-the-resolve-issues-box . For us: a planned post whose day passed and is not published gets a "Missed" tag and moves to the rail with "Move to next free day". Effort M.

### Bulk accept / skip
1. **Keep "Add all", but make Discard safe.** "Discard" sits right next to "Add all 6". Rename to "Skip all", and show an undo toast for 8 seconds. Effort S.
2. **Review one by one.** A "Review 6" button opens a stepper: idea card, then Add / Skip / Change day, then the next. Planable has an "Approve all" on its approvals board, plus single approvals (snippet): https://planable.io/guides/content-approvals-in-planable/ . Effort M.

### Drag-and-drop affordances
Covered in plan.md 4.6 (lift shadow, 2° tilt, past days not drop targets). New: while dragging, light up only the days that fit the pillar's rhythm. Effort M.

### Timeline / chain view
See Campaigns A and B. One more: in the calendar, link the campaign posts with a thin line or a shared campaign tag, so the chain is visible in the month. Sprout filters the calendar by campaign tag (snippet, link above). Effort M.

### "AI ran while you were away" summary
See Autopilot A. Keep it to one card, three facts, all links, one undo. Show it once per run, then it folds into the run log.

---

## 5. Handoff: easy to continue

1. **One answer to "what waits on me".** A single rail or inbox, counted the same way by the top line, the sidebar and the phone view. Linear Triage is the model: suggestions live in one place, each with accept and dismiss. https://linear.app/docs/triage-intelligence
2. **Every AI item says who made it and why.** "By Autopilot · Sat 18:02 · fills a gap in How We Work." Linear shows the reason on hover. GitHub links each agent commit back to its session log: https://github.blog/changelog/2026-03-20-trace-any-copilot-coding-agent-commit-to-its-session-logs
3. **Undo at two sizes.** Per item (toast after Add or Skip) and per run ("Undo this run" removes ideas the person has not touched). Notion's help says "you can always undo any changes made by your Notion Agent" (snippet): https://www.notion.com/en-gb/help/notion-agent
4. **Preview big changes before applying.** Moving a launch or "Plan again" shows a before and after list, like Asana's date-shift modal (snippet, link above).
5. **Let the person set how much the AI does alone.** Show / auto-apply / hide per task, like Linear's team settings. Start everything at "Suggest".
6. **Close the loop.** After the person acts, the summary updates: "6 ideas: 4 added, 2 skipped." The AI's work and the person's choices sit in one story. Linear's "Write with Agent" drafts an update you refine "by prompting for further changes or editing directly", then you publish: https://linear.app/changelog/2026-06-18-agent-assisted-project-updates

---

## 6. Top 5 recommendations (by impact)

1. **One "Needs you" rail + honest top line** (Calendar B, Handoff 1). Fixes "Nothing waits on you" next to 6 waiting ideas. Replaces the empty No-date column. Effort M.
2. **AI chips without inner buttons, with a "why" hover and undo toast** (Components: AI vs accepted, Bulk 1). Titles become readable; Add/Skip move to hover and the rail; "Discard" becomes "Skip all" with undo. Effort S.
3. **"While you were away" card with links and "Undo this run"** (Autopilot A). Turns the grey one-liner and the number grid into something you can act on. Effort S to M.
4. **Start the calendar at today** (Calendar A). Past weeks fold into one row; the grid shows the work that is left and stops cutting off Sunday. Effort M.
5. **Campaign strip with T-offsets and a progress card** (Campaigns A and C). The chain becomes visible; dates stop truncating; the campaign shows progress after "Add to plan". Effort M.

Quick wins on the side (S each): "Add to day" buttons on opportunities (Calendar C), "AI ideas only" filter, status word instead of the dot, "Missed" tag for past planned posts.

Open questions for Sam (check `docs/decisions.md` first):
- Does the plan store a reason per AI idea? Needed for the "why" hover. If not, it's a schema change.
- Do posts link to a campaign in the DB? Needed for the campaign filter and progress card.
- Is "Undo this run" wanted, or only per-item undo?
