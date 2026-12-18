# Product dashboards: in-app patterns for Postbrain's screens

Researched Sat 19 Dec 2026. This covers the **in-app screens** named in `design/information-architecture.md`. The look and feel lives in `app-references.md` and `component-references.md`, so this file does not repeat Pallyy, Craft, Things or tldraw.

**How I looked.** I fetched each image with curl and viewed it myself. **[app]** means a real in-app screenshot from a help centre, changelog or docs page. **[mkt]** means a stylised marketing mock-up. **[doc]** means I only have the help centre's text, no picture. Sizes are approximate: I estimated them from retina screenshots at CSS scale.

**Studied, 18 products.** In-app images: Linear, Planable, Typefully, Notion Calendar, Cal.com, Buffer, Later (https://later.com/social-media-scheduler/), Superhuman, Attio, Lex, Granola. Text or marketing art only: Jasper (docs), Raycast, Gamma, Hypefury, Plane, Taplio, Amie.

---

## 1. Home / Today

**Linear: Inbox and My issues [app]**
- Sources: https://linear.app/docs/inbox · https://linear.app/docs/my-issues
- **Inbox:** tabs with counts (`Priority 4 · Other 12`); two-line rows: bold title + grey **reason line** ("Project update is overdue"), status glyph and "1h" on the right. **My issues:** rows grouped by status with glyph + count headers on a tinted band, ~64px rows.
- **Copy:** a reason line on every Today item ("Waiting for Aziz · 2h", "Raw notes missing"); group by state with counts, not widgets.

**Planable: My approvals [app]**
- Source: https://planable.io/guides/content-approvals-in-planable/
- Three columns sit side by side: **Awaiting approval (6, red badge) · Feedback left 6 · Approved 6**. The page header holds two actions, a primary **"Review 12 posts"** and a ghost **"Approve all"**.
- Cards: channel glyph, `Draft 21:40`, thumbnail, two-line caption, comment count; columns ~215px, gaps ~24px. Multi-level approvals (team → client) are configured by dragging people into levels, with toggles "Schedule automatically on approval" and "Automatic reminders" (https://help.planable.io/en/articles/3653801-multi-level-approvals). In the editor, a "Not approved yet ✓" circle opens "Pending approval from: Team · Client [Request]".
- **Copy:** **"Review N posts"** starts one-by-one review mode; red count only where you are needed; "schedule on approval" toggle.

**Linear: Pulse [app]**
- Source: https://linear.app/docs/pulse
- **"Daily pulse for Apr 16"**: hairline-divided sections, bold name + "2d ago" + three bullets, a **Listen** button.
- **Copy:** a two-sentence AI pulse atop Home ("2 posts go out today. The meetup recap still needs raw notes."). Prose, not a card grid.

**Postbrain Home order, taken from these:**
1. Greeting plus the one-line AI pulse.
2. **Today**: posts due, each with a reason line and one CTA ("Finish", "Publish", "Add notes").
3. **Waiting for approval** with "Review N".
4. **Upcoming 7 days** as a compact list.
5. Plan progress and streak, kept small and on the right.
6. "Rules learned this week".

---

## 2. Plan board / calendar

**Typefully: calendar with a drafts sidebar [app]**
- Source: https://typefully.com/changelog/enhanced-calendar-with-drafts-sidebar-and-queue-121
- Left **"Unscheduled Drafts"** tray (search + two-line cards with platform glyphs) dragged onto a week grid; grid tiles read `11:00AM ±4m` in mono + one-line title; **empty queue slots are dashed tiles** ("2:00PM slot"); header shows timezone and `‹ Today ›`.
- **Copy:** a dashed slot for every rubric cadence not yet filled (plan gaps visible without a chart); an ideas tray to drag from; "Asia › Tashkent" in the header.

**Notion Calendar: database tray beside the calendar [app]**
- Source: https://www.notion.com/product/calendar
- A status-grouped task column ("Not started 3") whose cards drag onto the grid with a lift shadow; left rail has mini month + coloured calendar toggles.
- **Copy:** merge Plan and Board: status-grouped tray beside the calendar; rubric colour toggles in the rail.

**Buffer: Create, ideas board [app]**
- Source: https://buffer.com/create
- Tinted **"✨ Generate Ideas"** chip beside `Board | Gallery`; masonry idea cards with pastel tags.
- **Copy:** AI plan proposals as cards with pastel rubric tags and per-card Accept / Skip.

---

## 3. Post editor + AI drafts + live preview

**Typefully: the editor *is* the preview [app]**
- Sources: https://typefully.com/changelog/better-smoother-realistic-previews-142 · https://typefully.com/changelog/smoother-collaboration-for-teams-123
- You type inside a post-shaped block (avatar, name, handle) exactly as published; a floating toolbar shows `22/280`, image, list, ✦ AI; channel tabs as a pill group; a "Thomas is editing 🔒" pill. Realistic preview moved into the editor sidebar by default (May 2026).
- **Copy:**
  - Make the Telegram preview the editing surface: a Telegram bubble with the channel avatar, live character count and the formatting Telegram actually supports.
  - Put channel and language tabs (TG · LinkedIn · UZ · EN) as a pill group above it. Each tab is an "Adapt" version.
  - **Avoid** Typefully's two competing CTA colours.

**Superhuman: inline AI suggestion card [mkt]**
- Source: https://superhuman.com
- An underline opens a card: diff (~~48 hours~~ red, **36 hours** tinted), ✓ / ✕ top right, footer naming the source ("Knowledge Checker · 2 sources").
- **Copy:** code checks as underlines opening this card; fix as a diff accepted with ⏎; footer "Brand rule: never open with a question".

**Planable: Suggestions with Accept / Decline [app]**
- Source: https://planable.io/guides/content-approvals-in-planable/
- Right panel `Comments | Suggestions`; comments quote the passage (orange bar); suggestions show ~~Elevate~~**Upgrade** with **Decline / Accept**.
- **Copy:** same shape for rule proposals. After an edit, a "Proposed rules" panel shows 0–3 cards, each with the before/after excerpt that triggered it and **Add rule / Not this**.

**Granola: authorship colour [doc + app]**
- Sources: https://docs.granola.ai/help-center/taking-notes/ai-enhanced-notes · https://www.granola.ai/blog/announcement
- AI text is grey. Your own text is black, and grey text turns black once you edit it. A magnifier shows where each AI line came from.
- **Copy:** in the three-option view, leave AI words a warm grey (#6B6860) until the user edits them. This gives Postbrain's "learn from your edits" idea a visible form.

**Three options side by side.** None of the products I saw shows three drafts as columns. The closest are Buffer's question form followed by results, and Linear's suggestion chips (see §4). Put the options in three equal cards, each labelled with a soft pill (Typical grey · Bold orange · Rare violet), and pick one with keys **1 / 2 / 3**.

---

## 4. Brand brain + rules

**Linear: Triage Intelligence [app]**
- Source: https://linear.app/docs/triage-intelligence
- AI suggestions are chips with a **dashed border**. Accepted values are solid chips with a ✓.
- Clicking a suggestion opens a popover: **"Why this assignee was suggested"** with two bullets of evidence, then **Alternatives**, then **Accept suggestion** and a 👎.
- A settings card called **"Behavior"** lists each suggestion type with a `Show | Auto-apply` dropdown and a filter button. One row is labelled "Inherited from workspace".
- **Copy:**
  - Proposed never-rules use **dashed pills**, accepted rules solid. The difference is clear at a glance with no extra colour.
  - Each proposal has a "Why" line ("You removed the opening question in 3 of the last 4 edits").
  - Later, a per-brand setting chooses whether rule proposals are shown or auto-added.

**Linear: Docs home [app]**
- Source: https://linear.app/changelog
- Big title, then **four document cards** (Mission, Values…), each with a small orange icon, "Last updated 17h ago" and a faded text preview; a two-column link list below.
- **Copy:** the brain overview becomes cards for **Platform · Audience · Voice · Never-rules (12) · Samples (8)**, each with "Updated 2d ago" and a text snippet, instead of one long form. Clicking a card opens its section. The long profile stays available as a doc.

**Jasper: Brand Voice [doc]**
- Sources: https://help.jasper.ai/hc/en-us/articles/18618693085339-Brand-Voice · https://www.jasper.ai/blog/introducing-brand-voice
- Brand Voice is split into **Memory** (facts about product and audience) and **Tone & Style** (how the brand writes, including word swaps like client → partner). When you create a voice, Jasper shows **the same content with and without the voice**.
- **Copy:** split the brain the same way into **Facts** and **Voice & rules**. Add a "test the voice" panel that rewrites one sample post with and without the brain.

---

## 5. Rubrics

Linear's cycle settings are a good fit (https://linear.app/docs/use-cycles) **[app]**. Each row has a label and a control: "Each cycle lasts [2 weeks]", "Cycles start on [Monday (next: Apr 7)]". The row menu has "Change cycle dates ▸ Move start date…".

**Copy:**
- Write rubric cadence as a sentence-style row: "Posts **every Tuesday** on **Telegram**, next: 23 Dec".
- Feed each cadence into the dashed plan slots from §2.
- Give each rubric its pastel colour from Buffer's tag set (§2).

---

## 6. Channels (connect Telegram)

**Cal.com: connect step [app]**
- Source: https://cal.com/help/quick-start/complete-onboarding
- ~1100px card: **form left (~415px), live preview right (~590px)** that fills once connected; provider tiles ~200×155 with grey **Connect**; footer `Back … Skip for now [Continue]` (near-black, like ours); progress dots below.
- **Copy:**
  - The Telegram connect page uses three numbered steps on the left (add bot as admin → paste channel @ → send test post).
  - On the right, a **live preview of the channel**: name, avatar and member count once found, then the test post appearing.
  - Offer "Skip for now" so onboarding is never blocked.

---

## 7. Campaigns

- **Typefully Engagements [app]** (seen in the changelog image): follow-ups are scheduled **relative to the main post**, for example "Quote · 30m · after posting".
- **Planable [app]**: a **"New Flavours Launch" campaign chip** (⚡) sits at the top of every post editor, so you always know a post belongs to a campaign.
- **Copy:**
  - Show a campaign as a vertical timeline with offsets as mono labels (`T-7`, `T-1`, `T-2h`, `T0`, `T+1`), each attached to a small post card.
  - Every linked post shows the campaign chip in the editor header.
  - Changing the event date shifts the whole chain, the way Linear's "Move start date…" does.

---

## 8. Onboarding / first run

- **Cal.com [app]** (link in §6): split form + live preview, with "Skip for now". At the end, a "Welcome to Cal.com" modal with a short ✓ list and a near-black Continue.
- **Buffer "Generate Ideas" [app]** (link in §2): **"Let's begin with a few questions ✨"**. Two plain questions in big inputs and one wide button. It feels like a conversation, not a form.
- **Attio [app]** (https://attio.com/platform/workflows): a single large prompt box. Its footer has a mode chip (`Auto`), a `/` hint and a round send button.
- **Copy:**
  - "Starting from zero" asks Buffer-style questions one or two at a time.
  - The right side shows the **brain filling in live** (Cal.com style): audience, tone words and first never-rules appear as you answer.
  - "I already post" is an Attio-style big paste box.

---

## 9. Cross-cutting patterns

**Keyboard and command palette**
- **Notion Calendar ⌘K [app]** (https://www.notion.com/product/calendar): each row ends with a **single-letter shortcut chip** (`S`, `F`, `O`); selected row has a 3px left bar.
- **Lex [mkt]** (https://lex.page): an inline "Fix this sentence" card with a blue **⏎** key chip.
- **Postbrain:** ⌘K with "New idea `N`", "Draft with AI `D`", "Go to Plan `G P`", "Switch brand `B`", plus ⏎ to accept a suggestion and 1/2/3 to pick a draft. Keycap chips in the UI teach the shortcuts.

**Progress and streaks**
- **Buffer Streaks [app]** (https://buffer.com/resources/build-a-consistent-posting-habit-with-streaks/ · https://support.buffer.com/articles/understanding-streaks-in-buffer-oKzY1CULXk):
  - Top-bar **plant icon in a progress ring with a "24" badge**; popover: illustration, "24 week streak", green **On track** pill, "schedule a post for next week". **Weekly, not daily** (forgiving); an "at risk" email.
- **Typefully Grow [app]** (https://typefully.com/blog): stats row "156 ↑64.2%" with a sparkline under each number.
- **Postbrain:** a weekly streak counted per brand against the rubric plan, with a small sprout or flame glyph in the orange accent. Plan progress is a thin bar: "9 of 14 planned posts this month".

**AI suggestion grammar** (from Linear, Superhuman, Planable and Granola):
1. **Dashed** means proposed. **Solid** means accepted.
2. Always show *why* (evidence) and *where from* (the source rule or sample).
3. Show diffs as red strike-through and a tinted insert.
4. Offer Accept (⏎) and Dismiss (Esc), with 👎 to teach.
5. AI text stays grey until a human touches it.

**Density (approx.):** Linear rows ~40px / ~64px two-line; Planable cards ~215px; Typefully tiles ~160px wide, 12px padding; Cal.com ~40px outer padding, ~16px tile gaps. Target 12–16px card padding, 24px between sections.

---

## 10. Twelve improvements, prioritised

| # | Improvement | Screen | Effort | Impact |
|---|---|---|---|---|
| 1 | **Reason line** on every Today and list item ("Waiting for Aziz · 2h", "Raw notes missing"), Linear-style | Home, Plan | S | High |
| 2 | **Dashed = proposed, solid = accepted** for AI rules, plan ideas and suggestions, with a "Why" popover and Accept ⏎ / Dismiss | Brain, Plan, Editor | M | High |
| 3 | **Telegram bubble as the editing surface**, with a live char count and channel/language pill tabs above (Typefully) | Editor | M | High |
| 4 | **"Review N posts" mode**: one post at a time, Approve `A` / Request changes `R`, then auto-advance (Planable) | Home, Approvals | M | High |
| 5 | **Proposed-rules panel** after an edit: before/after excerpt plus Add rule / Not this (Planable Suggestions) | Editor | S | High |
| 6 | **Dashed empty slots** on the calendar from rubric cadence, plus an unscheduled-ideas tray to drag from (Typefully, Notion Calendar) | Plan | M | High |
| 7 | **AI pulse line** on Home: a two-or-three-sentence summary of today (Linear Pulse) | Home | S | Med |
| 8 | **Inline check underlines** opening a diff card that names the rule (Superhuman) | Editor | M | Med |
| 9 | **⌘K palette** with single-letter shortcut chips, plus 1/2/3 to pick a draft | Global | M | Med |
| 10 | **Weekly streak** glyph with a ring and an "On track" pill, plus a thin monthly plan bar (Buffer) | Home, top bar | S | Med (adds the playful touch) |
| 11 | **Split onboarding**: questions on the left, the brain filling live on the right, "Skip for now" (Cal.com, Buffer) | Onboarding, Channels | L | High for activation |
| 12 | **Brain as section cards** (Facts · Voice · Never-rules · Samples), each with "Updated 2d ago" and a snippet, plus a with/without voice test (Linear Docs, Jasper) | Brain | M | Med |

**Start with** 1, 2, 5 and 7. They are small or medium, they reuse the Shadcn Badge, Popover and Card components, and they directly support the demo loop (draft → edit → rule learned). After that, do 3 and 6 for the demo's "wow".

---

## Sources

Every source URL is linked inline next to its product. Marketing-only (no app UI found): https://www.raycast.com/core-features/ai · https://gamma.app · https://www.hypefury.com · https://plane.so · https://taplio.com · https://amie.so

Downloaded images (untrusted, not executed) are in `/private/tmp/claude-501/s/440707150845/scratchpad/design-refs/products/`.
