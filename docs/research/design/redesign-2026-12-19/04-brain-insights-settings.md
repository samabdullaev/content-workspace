# Redesign research 04: Brain, Pillars, Market, Results, Channels, Library, Settings, app shell

Sat 19 Dec 2026. Scope: the "what Postbrain knows" pages, the "how it went" pages, and the frame around them. Stays inside `docs/design/design-direction.md` v2 "Studio Pro" (warm greys, white cards, black buttons, orange only for small accents). Builds on `research/ux/brain.md`, `research/ux/global.md` and `research/design/product-dashboards.md`; it doesn't repeat their references unless a new detail matters.

How to read the references:
- **[help]** = the product's own help, docs or changelog. I read the text, not always a screenshot.
- **[teardown]** = a third-party write-up. Less reliable.
- **[shot]** = a Dribbble or gallery link found by search. I saw the title only, not the image. Open it before copying anything.

Screens looked at: `saydly-24-brain`, `-25-market`, `-39/42/43-results`, `-34/36-channels`, `-35-linkedin`, `-47-tg-find`, `-26-autopilot`, `-28-agents`, `-29-keys`, `-05-pillars`. Pillars (own page) and Library had no screenshot from the run; I read their code (`rubrics-view.tsx`, `library-view.tsx`) instead.

The one theme: **the founder should always see what the AI did, what is waiting on them, and how to take over or undo.**

---

## 1. Brand brain

**Now.** A 2,800 px page of six section cards. Almost every value was written by the AI from six answers, but only one field (Publishing rhythm) carries a "Guess" marker. The rest look like facts the founder typed. "Show more" hides half the content. The Rules rail shows four rules at a time, and the add-rule row sits at the bottom of it.

**Alternatives**

1. **"Review what Postbrain wrote" mode.** On first visit (and after any rebuild), every AI-written field shows a small dashed "AI draft" marker with Keep / Edit. A counter at the top says "9 of 14 fields still unchecked". Once all are kept, the page turns into a calm read view.
   - Refs: Notion Agent Memories, a page that lists what the agent knows, editable and deletable, https://www.notion.com/help/view-your-notion-agent-memories [help]. Claude memory "topics" you can open, edit or delete, https://support.claude.com/en/articles/11817273 [help]. Jasper warns users to "review and refine" the generated Style Guide because it may misread rules, https://help.jasper.ai/hc/en-us/articles/25925092890011-Style-Guide [help].
   - Borrow: a visible "unchecked" count and one-click Keep. Jasper's own advice proves people need a review step after generation.
   - **Schema first:** this needs a per-field "confirmed" flag (for example `brand_profiles.confirmed_fields text[]` or a small `brand_field_reviews` table). Don't infer it from `updated_at`.
   - Effort: **M**.

2. **Doc read view with an outline.** Turn the stacked cards into one document: a slim outline on the left (Voice, Samples, Audience, Platform, Goals, Languages), sections that read like a page, Edit opens one section inline. Rules move to their own tab or a wider right column that scrolls on its own.
   - Refs: Notion Agent instructions are "just a page" (in `ux/brain.md`). Jasper IQ groups voice, knowledge, audiences, style guide and visuals in one collapsible card, https://help.jasper.ai/hc/en-us/articles/18618654325787-Jasper-IQ [help].
   - Borrow: one long readable page with an outline beats many truncated cards. Drop "Show more" in read mode.
   - Effort: **M**.

3. **Facts / Voice split with a "with and without" test.** Two tabs: *Facts* (audience, platform, goals) and *Voice and rules* (tone, samples, rules). "Test the voice" shows the same post with and without the brain, side by side.
   - Refs: Jasper Brand Voice, up to 8 examples, preview with and without the voice, https://help.jasper.ai/hc/en-us/articles/18618693085339-Brand-Voice [help]. Typeface "Detect Voice" from a homepage URL or sample, https://typeface.ai/education/typeface-academy/getting-started-with-typeface [help].
   - Borrow: the side-by-side test. It shows the founder that the brain matters, in 10 seconds.
   - Effort: **S** (the test button already exists; this is layout).

4. **Brain history ("what changed and why").** A timeline: "Rule added from your edit on 'Who should own your domain', 19 Dec", "Audience edited by you", "Rhythm kept". Each line has Undo.
   - Refs: Linear agent guidance keeps full history (in `ux/brain.md`). ChatGPT's "Memory updated" notice links straight to "Manage memories", https://openai.com/blog/memory-and-new-controls-for-chatgpt [help].
   - Borrow: every AI change leaves a trace you can open and reverse.
   - **Schema first:** needs a `brain_events` table (or reuse Activity if it already logs brain edits; check first). Effort: **M**.

## 2. Pillars

**Now.** From code: cards with goal, format, channel, posts per month, a pause switch, "Fill N" when the month has gaps, and AI suggestions with "Add all". In setup (`saydly-05`) every card has an orange "Why" line, so orange is everywhere, against the "small accents only" rule.

**Alternatives**

1. **Pillar as a row with a month bar.** One row per pillar: colour dot, name, "3 of 4 this month" bar, last posted date, median views (from Results, once there is data), pause switch. The "Why" moves into a hover or an expand row in muted text.
   - Refs: Sprout Tag Performance report compares tags by engagements, impressions and clicks, https://support.sproutsocial.com/hc/en-us/articles/211892343 [help]. Linear cycle settings as sentence rows (in `product-dashboards.md`).
   - Borrow: pillars are tags with a goal. Show their health next to their definition.
   - Effort: **M**.

2. **Suggestions as dashed ghost rows.** AI-suggested pillars sit below the real ones as dashed rows with Add / Not this, the same look as proposed rules and plan ideas. One visual grammar for "AI wants to add this".
   - Ref: Linear Triage Intelligence, dashed suggestion chips with a "Why" popover, https://linear.app/docs/triage-intelligence [help].
   - Effort: **S**.

3. **"Add from Market" link.** Market's Recommended pillars get an "Add as pillar" button that lands here, prefilled. This closes an open item from the Saydly run.
   - Effort: **S**.

## 3. Market

**Now.** A strong brief, but a 3,000 px wall. Evidence and Assumption badges work. The orange "Why" lines and orange `[12]` numbers look like warnings. The Limits box (the most honest part) sits at the very bottom. Header says "3 web searches · 0 channels read" while 15 sources are listed, which reads as a contradiction.

**Alternatives**

1. **Summary first, sections as tabs or a sticky outline.** Top: a 3-line summary plus four counters ("5 audience findings · 4 pillars · 5 competitors · 4 opportunities"), then a sticky outline. The Limits box moves up, under the summary, as a grey "What we couldn't check" note.
   - Refs: Elicit Reports, every claim cited with exact quotes you can click open, https://elicit.com/blog/introducing-elicit-reports [help]. Consensus says plainly its Meter is "a snapshot", not a full review, https://consensus.app/home/blog/consensus-meter/ [help].
   - Borrow: put the limits next to the claims, not after them.
   - Effort: **S**.

2. **Hover-card citations.** `[12]` becomes a small grey chip; hover or tap shows the source title, domain and the quote or line it backs. A "Sources (15)" row at the top opens the full list in a side sheet.
   - Refs: Perplexity's inline markers and "N sources" row (third-party teardown), https://ai-design-patterns.pages.dev/teardowns/perplexity/citations [teardown]. Attio web agent shows confidence, reasoning and citations on the field, https://attio.com/help/reference/attio-ai/ai-attributes [help].
   - Borrow: check a claim without scrolling to the bottom.
   - **Schema check:** a quote per citation is only possible if the research step stores it. If it doesn't today, show title and domain only. Effort: **S** (title/domain) to **M** (quotes).

3. **Act on each finding.** Every opportunity and recommended pillar gets one action: "Add as pillar", "Plan a post", "Not for us". Dismissed items fade and feed the next run.
   - Ref: Buffer Analyze "Answers" tab turned analytics into answered questions, https://support.buffer.com/hc/en-us/articles/360038811753 [help].
   - Effort: **M**.

## 4. Results

**Now.** Eight stat cards, most showing 0 or "–" for weeks. "Find what worked" is a grey, disabled-looking button. The logging row is six empty boxes with "–" and grey Save buttons that look disabled even when they aren't. Channel size inputs use a mono placeholder that looks like code.

**Alternatives**

1. **Fewer cards, each with a comparison.** Four cards: Published, Median views, Views per subscriber, Rules learned. Each shows a delta against last month once there is one ("+18% vs Nov"). Empty cards say what unlocks them in one line instead of "–".
   - Refs: Plausible's compare (previous period, year over year), https://plausible.io/docs/compare-stats [help]. Typefully added weekly and monthly grouping, https://typefully.com/changelog/better-analytics-with-weekly-and-monthly-102 [help].
   - Effort: **S**.

2. **"Waiting on you" logging queue.** Replace the form wall with a short list: "2 posts need numbers". One compact row per post: title, channel, date, then Views and Reactions only; "More" reveals shares, comments, clicks, leads. Enter saves and moves on (already true). Telegram posts show "Autopilot will fetch this on Sunday" instead of empty boxes.
   - Refs: Typefully documents how often each stat refreshes, https://support.typefully.com/en/articles/8718148-analytics-page-metrics [help]. HubSpot post performance highlights posts with the most new engagement, https://knowledge.hubspot.com/social/analyze-social-post-performance [help].
   - Borrow: tell people which numbers come by themselves and which need them.
   - Effort: **S** to **M**.

3. **"What worked" as a card with claims and evidence.** When unlocked, the AI writes 2 to 3 claims, each with the posts behind it ("Founder Tech Explained: 2.1× median, 3 posts") and a "Make this a rule" button that creates a proposed rule. Before unlock, show a 3-dot progress ("1 of 3 posts logged"), not a disabled button.
   - Refs: PostHog AI summarises dashboard changes and highlights significant trends, https://posthog.com/docs/product-analytics/analyze-data-ai [help]. Consensus shows how many studies back a yes or no (link above).
   - Effort: **M**.

4. **Pillar chart only when it has data.** Median views by pillar as a simple bar list, hidden until 2 pillars have 3 results each. Best posting times later, the way Metricool shows a day × hour heatmap and says when it's estimated vs from your data, https://help.metricool.com/en/article/best-time-to-post-on-social-media-in-metricool-hj3rgj/ [help].
   - Effort: **M**.

Refs for visual tone (titles only, not viewed): https://dribbble.com/shots/23637385-Social-Media-Management-Analytics [shot], https://dribbble.com/shots/19339805-Social-analytic-dashboard [shot].

## 5. Channels

**Now.** Each card stacks four strips (header, posting times, history, status bar). A blue "Connect Telegram" banner repeats the card's own Connect button. "Not connected" and "Copy-ready" are two different kinds of state but look alike. Posting times say "None yet: Add to queue needs them", which is a warning, not a next step.

**Alternatives**

1. **Status first card.** Top line: channel, platform, and one status pill with a clear verb: "Publishing" (green), "Not connected · Connect" (black button), "Copy and paste" (grey), "Needs attention" (red). Under it, a checklist of what makes this channel useful: Connected, Posting times set, Past posts imported, How to write here. Drop the banner.
   - Ref: Buffer puts channels that lost their connection at the top of the list and explains Refresh keeps scheduled posts, https://support.buffer.com/article/573-refreshing-a-channel-in-buffer [help].
   - Effort: **S**.

2. **Health states like domain verification.** Use named states: Not started, Waiting for admin, Connected, Lost access (temporary), Failed. Show the last check time.
   - Ref: Resend domain statuses (`not_started`, `pending`, `verified`, `temporary_failure`, `failed`), https://resend.com/docs/dashboard/domains/manage-domains [help].
   - **Schema check:** only if `channels` stores a connection state and last check. If not, add them; don't derive from other fields. Effort: **M**.

3. **Posting times as chips.** "Mon 10:00 · Wed 10:00 · Fri 18:00" with a "Suggest times" button that copies the brain's rhythm.
   - Effort: **S**.

## 6. Connect Telegram wizard

**Now.** Good bones: three steps on the left, channel found with subscriber count. "Prove it's yours" doesn't say what will happen. While waiting for the bot to become admin, nothing shows that Postbrain is checking.

**Alternatives**

1. **Live checklist on the right.** Each step turns green by itself as Postbrain checks it ("Bot is admin ✓ checked 3 s ago"). The final step sends a test post and shows it as a Telegram bubble.
   - Refs: Cal.com connect step with form left, live preview right (in `product-dashboards.md`). Postiz and ContentStudio Telegram guides, both "add the bot as admin" flows, https://docs.postiz.com/providers/telegram [help], https://docs.contentstudio.io/article/1216-telegram-integration-help-article [help].
   - Effort: **S** to **M**.

2. **Private channel answer.** When the channel has no @username, say so in step 1 with the one fix ("Make it public for a minute, or ask us"), instead of failing at Find.
   - Effort: **S**.

## 7. Library

**Now (from code).** Tabs for snippets, glossary, references and files. Files is an empty dashed panel. Delete has Undo (good).

**Alternatives**

1. **Snippets with a keyword.** Each snippet gets a short trigger (for example `/cal`) usable in the editor, and placeholders like `{date}`.
   - Ref: Raycast snippets with keywords and dynamic placeholders, https://manual.raycast.com/snippets, https://manual.raycast.com/dynamic-placeholders [help].
   - Effort: **M**.
2. **"Where it's used".** Each item shows how many drafts used it last month. **Needs schema** (a usage log); don't count by searching post text. Effort: **M**.
3. **Hide empty Files tab** until uploads exist. Effort: **S**.

## 8. Settings hub

**Now.** The grouped left nav (Brand / Account / Billing / Integrations) is right. Pages inside are long single cards. AI agents is mostly raw JSON. Autopilot's "Last run" mixes counts, notes and bullets in one block.

**Alternatives**

1. **Scope labels in the nav.** Mark which settings are per brand and which are per account: "Saydly" header over Brand items, your avatar over Account items.
   - Refs: Stripe splits settings into Personal, Account and Product, https://docs.stripe.com/dashboard/basics [help]. Linear rebuilt settings into clearer sections in Dec 2024, https://linear.app/changelog/2024-12-18-personalized-sidebar [help].
   - Effort: **S**.
2. **Autopilot as a run log.** A list of runs: date, what it did ("6 ideas planned, 5 drafts started"), what waits on you (link), credits used. "Next run" and "Run now" at the top.
   - Ref: Linear Pulse and Inbox patterns (in `product-dashboards.md`).
   - Effort: **M**.
3. **AI agents as tabs per client.** Tabs: Claude Code, Cursor, Claude Desktop, Other. One code block at a time, key already filled in if just created. "Try asking" prompts below.
   - Effort: **S**.

Settings layout refs (not viewed): https://www.saasui.design/blog/saas-settings-page-ux-patterns, https://www.saasframe.io/examples/unkey-billing-settings [shot].

## 9. App shell

**Now.** Brand switcher, bell, ⌘K, nav, then a credits line that cuts off ("283 of 300 credits left · resets…") and an orange bar. The counter only updates after navigation (open item).

**Alternatives**

1. **Credits meter with reset date and recent use.** Short label "283 credits" plus a thin bar; hover shows "Resets 1 Jan · last used: 3 drafts (6 credits) 2 min ago". Refresh it after every AI action.
   - Ref: Cursor users repeatedly ask for a clear remaining meter and reset countdown, https://forum.cursor.com/t/why-is-plan-usage-visibility-different-between-users/167866 [forum]. Cursor's help on usage pools, https://cursor.com/help/models-and-usage/usage-limits [help].
   - Effort: **S**.
2. **Brand switcher with "waiting on you" counts.** Each brand in the menu shows a count of things waiting (drafts to review, proposed rules). Favourites pinned on top.
   - Refs: Vercel's switcher lets you move between projects without switching teams first, with favourites, https://vercel.com/changelog/improved-experience-for-moving-between-your-teams-and-projects [help]. Arc Spaces each get their own colour, https://resources.arc.net/hc/en-us/articles/19228064149143 [help, article title not confirmed].
   - Effort: **S** to **M**.
3. **Bell as a real inbox.** Group by brand; types: draft ready, rule proposed, publish failed, Autopilot finished. Snooze and mark read.
   - Ref: Linear Inbox, `U` to mark read, `H` to snooze, https://linear.app/docs/inbox [help].
   - Effort: **M**.

---

## Components

**Rule card and rule list**
1. One line per rule: kind pill, text, source chip ("From your edit", "From results", "From onboarding"). Hover shows Edit, Pause, Delete (with Undo). Paused rules sit in a collapsed group. Ref: Writer style guide keeps rules in category tabs and applies them only once connected to a voice, https://support.writer.com/article/27-team-styleguide [help].
2. Never / Always as a two-column Do and Don't block for read mode. Ref: Frontify Do's and Don'ts block, https://help.frontify.com/en/articles/2388957-dos-and-don-ts [help].
3. On/off-brand labels with an example under each rule. Ref: Grammarly brand tones, on-brand vs off-brand plus examples, https://grammarly.com/business/brand-tones [help].

**"AI guessed this" marker**
1. Dashed border plus a small AI-gradient dot and "AI draft · Keep / Edit". Solid once kept. Same grammar as proposed rules. Ref: Linear Triage Intelligence (above).
2. A "why" line on hover: "From your answer: 'we post when we ship'". Ref: Attio citations and reasoning per AI field (above).
3. Keep it out of orange-red: today's "Guess" uses error-like colours.

**Evidence / Assumption badge and citations**
1. Keep the two badges. Make Assumption more distinct with a dashed outline, so colour isn't the only signal.
2. Citation chips grey, not orange. Hover card with title, domain, quote (if stored). Refs: Perplexity teardown, Elicit (above).
3. A one-line confidence summary per section: "4 of 5 backed by sources". Ref: Consensus Meter (above).

**Stat card**
1. Label, big number, delta vs last period, one-line meaning. Ref: Plausible (above).
2. Empty state names the unlock: "Log 2 more posts". No "–".

**Results logging row**
1. Two fields by default (Views, Reactions), "More" for the rest. Visible labels (fixes the accessibility gap from the run).
2. "Fetched by Autopilot" tag on numbers it filled, so people know not to retype them.

**Channel card**
1. Status pill with a verb, then a 4-item setup checklist. Ref: Buffer (above).
2. Named health states with last check time. Ref: Resend (above).

**Connect wizard**
1. Steps that tick themselves, plus a live preview of the test post. Refs: Cal.com, Postiz (above).

**Settings nav**
1. Scope headers (brand vs you). Ref: Stripe (above).
2. Search inside settings via ⌘K.

**Credits meter**
1. Short number, reset date on hover, instant refresh. Ref: Cursor forum (above).
2. Show the cost before an AI action on its button ("Write 3 drafts · 2 credits").

**Brand switcher**
1. Waiting counts per brand, favourites. Ref: Vercel (above).
2. Brand colour on the switcher avatar to anchor "which brand am I in". Ref: Arc Spaces (above).

---

## Handoff: easy to continue

1. **Unchecked vs checked knowledge.** Everything the AI wrote starts as an "AI draft" and counts down to zero as the founder keeps or edits it. ChatGPT, Claude and Notion all expose a list of what the AI knows that you can edit or delete (links above). Postbrain should go further and show what hasn't been checked yet.
2. **Every AI change leaves a receipt.** A toast like "Rule added from your edit · View · Undo", and a brain history. Ref: ChatGPT's "Memory updated → Manage memories".
3. **Show the evidence, not just the conclusion.** Proposed rules already show "Because you changed: …". Do the same for brain fields, market claims and "What worked". One pattern: claim, source chip, hover for proof.
4. **One "waiting on you" count, everywhere.** Brand switcher, bell, Brain header ("3 rules to review"), Results ("2 posts need numbers"). Same number, same source query.
5. **Say what the AI will do next, and when.** "Autopilot runs Sun 19:02: fetch views, plan 14 days, draft 5." With a Pause switch next to it. People take over more easily when they know the schedule.
6. **One visual grammar for AI suggestions.** Dashed = proposed by AI, solid = yours. Use it for rules, pillars, plan ideas, brain fields and market actions.

---

## Top 5 recommendations (by impact)

1. **"Review what Postbrain wrote" on Brain.** AI draft markers on every AI-written field with Keep / Edit and an unchecked count. Biggest trust gap today: AI guesses look like facts and feed every draft. Needs a per-field confirmed flag in the schema. **Effort M.**
2. **One "waiting on you" system across the shell.** Counts on the brand switcher and bell, matching banners on Brain and Results, all from the same query. **Effort M.**
3. **Results logging queue + honest stat cards.** Four cards with deltas, empty states that name the unlock, a short "needs numbers" list with two fields, and "fetched by Autopilot" tags. **Effort S to M.**
4. **Market: summary and limits first, grey hover citations, an action on each finding** ("Add as pillar", "Plan a post"). Closes the "can't add recommended pillars" gap. **Effort S to M.**
5. **Channel cards with a status verb and setup checklist, plus a self-ticking connect wizard.** Removes the duplicate banner and makes "what's left to do" obvious. **Effort S.**

Quick wins under an hour each: grey (not orange) "Why" lines and citations; credits meter refresh after each AI action and a short label; tabs per client on AI agents; hide the empty Files tab.
