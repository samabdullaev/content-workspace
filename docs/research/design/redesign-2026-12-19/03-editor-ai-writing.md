# 03. Post editor, AI writing and approval

Sat 19 Dec 2026. Scope: `/projects/[id]/items/[itemId]` and everything around writing and approving a post. Based on the Saydly run screenshots (`.playwright-mcp/saydly-18…50`), `docs/research/ux/editor.md` and `saydly-e2e-2026-12-19.md`. Stays inside design direction v2 "Studio Pro" (warm greys, white cards, black buttons, orange only for small accents, AI gradient icon).

**Main theme:** the founder must always see what the AI did, what waits on them, and how to take over or undo.

How to read the references: [seen] means I opened the page or an earlier report in this folder opened it. [search] means I found it through search results and did not open the page itself. I could not open Mobbin or Dribbble search pages (they return empty to a fetcher). I did not find solid sources for Jasper, Copy.ai, Descript or Claude artifacts in this pass, so they are left out instead of guessed.

---

## 1. Step bar (Notes → Drafts → Edit → Review → Publish)

**Now.** The pills sit next to a second status pill in the chip row ("Drafting", "Approved"), so progress is said twice in two styles. "Approve now" ticks Review even though nobody reviewed. The grey text after the pills ("Notes ready", "Editing the final post") is the only hint of what to do next, and it is small.

**Alternatives**
1. **Merge status into the stepper.** Drop the status chip from the chip row. The current step pill carries the status colour (Drafting violet, In review orange, Scheduled blue, Published green). A skipped step shows a dash, not a tick ("Review: skipped").
   Ref: Planable's statuses run as one line, "Draft → Pending → Approved → Scheduled/Published" [seen] https://planable.io/guides/content-approvals-in-planable/
   Borrow: one sequence, one source of truth for status. Effort **S**.
2. **"Waiting on" line under the stepper.** Replace "Editing the final post" with who and what: "Waiting on you: fill 1 slot" or "Waiting on client: review link sent 18:07".
   Ref: Planable shows who a pending post waits on and can send reminders [seen] (same URL). GitHub's merge box shows a short readiness summary with the next available action [search] https://github.blog/changelog/2026-11-05-new-pull-request-overview-page-in-public-preview
   Borrow: name the person and the blocker in one line. Effort **S** (the `itemReason()` helper already computes a "what next" line).
3. **Clickable past steps with a peek.** Clicking "Drafts" when you are in Edit opens the three options in a sheet instead of scrolling. Effort **M**.

---

## 2. Three draft options (Typical / Bold / Rare)

**Now.** Three full Telegram bubbles, 941 to 1,379 characters each, make the page 1,700 px tall. The sticky bar floats over the card text. The labels Typical, Bold and Rare say nothing about how the drafts differ, so you must read all three in full.

**Alternatives**
1. **Summary first, full text on demand.** Each card shows the hook (first 2 lines), a one-line "what's different" note from the AI ("Opens with a risk. Shortest. Ends with a checklist."), length and a "Read full" toggle. Cards are equal height.
   Ref: Dribbble "Chat Card Suggestion", option cards with a short body and skeletons while loading [seen] https://dribbble.com/shots/27736478-Chat-Card-Suggestion . Superhuman Instant Reply shows three short reply options at the bottom of the message, and tapping one inserts it for editing, never sends [search] https://help.superhuman.com/hc/en-us/articles/40144492186515
   Borrow: short options, pick, then edit. Effort **M** (needs a `difference` line in the draft schema, not computed on the client).
2. **Focus + compare.** One draft large in the middle, the other two as narrow tabs left and right. Keys 1/2/3 switch. "Compare" shows the hook lines of all three in one table.
   Ref: Typefully realistic preview, you edit inside the post-shaped block [seen in editor.md] https://typefully.com/changelog/better-smoother-realistic-previews-142
   Borrow: one readable bubble at a time. Effort **M**.
3. **Mix and match.** Under each card: "Use this hook" and "Use this ending" next to "Use Bold". The founder can take Bold's opening with Typical's checklist.
   Ref: Publer composer puts **Insert / Replace** under each AI answer [seen] https://dribbble.com/shots/27046093-Composer-concept-at-Publer
   Borrow: small verbs under each option, not one all-or-nothing button. Effort **M**.

---

## 3. Final-post editor (toolbar, AI tools, Hooks, script converter, Snippets)

**Now.** Toolbar wraps to two rows at 1280 px ("Snippet" and "Learn from my edit" drop under the icons). "AI tools" is a third row. The Hooks popover covers the "Check with brain" cards. "Lotin" shows on English posts. The number "3155" with a spinner under the bubble is unclear (it is characters left). After Rewrite or a hook, nothing shows what changed.

**Alternatives**
1. **One toolbar, AI tools on the right.** Format icons left, then a divider, then one "AI" button (gradient icon) that opens a menu: Rewrite, Openings and endings, Shorter, Convert script (only for Uzbek posts). Snippets move into the "/" menu inside the text.
   Ref: Typefully's Writing Assistant opens as a command menu inside the editor, top right, and flags weak hooks [seen] https://typefully.com/changelog/writing-assistant-133 . ChatGPT canvas groups writing shortcuts (Suggest edits, Adjust the length, Add final polish) in one menu [seen] https://openai.com/index/introducing-canvas/
   Borrow: one AI entry point, fixed list of named actions. Effort **S**.
2. **Every AI change lands as a reviewable diff.** After Rewrite or picking a hook, show the change inline (old text struck through, new text green) with Keep / Undo on it, plus "Keep all / Undo all" when there are several.
   Ref: VS Code agent edits: red and green inline diff, **Keep** and **Undo** per change, arrows to jump between changes, **Undo All** [seen] https://code.visualstudio.com/learn/foundations/reviewing-and-controlling-agent-changes . Cursor's floating review bar [search] https://docs.cursor.com/agent/review
   Borrow: per-change Keep / Undo and a small bar that counts open changes. Effort **M**.
3. **Hooks as a side sheet, not a popover.** Open "Openings and endings" in the right rail in place of Checks, so the post stays visible. Each hook card gets "Use" and shows a warning if it makes a claim not in the notes (fixes the "ten minutes" hook).
   Ref: Grammarly groups suggestions in a sidebar by category [search] https://www.grammarly.com/blog/product/grouped-writing-suggestions/
   Borrow: sidebar list next to the text, never on top of it. Effort **S**.
4. **Counter that reads like a sentence.** "953 / 4096" chip in the toolbar, turns orange near the limit.
   Ref: Pastis composer "522/4000 ✓" chip [seen] https://dribbble.com/shots/27932123-Pastis-Create-Schedule-Social-Posts-Flow-Animation . Effort **S**.

---

## 4. Right rail (Checks, Check with brain, Production, Details, review link, comments, activity)

**Now.** Seven stacked cards with equal weight. Checks show five green ticks that nobody needs to read. "Check with brain" suggestions are the most useful thing on the page but sit second. Production checkboxes are manual and unrelated to the steps. Activity only shows status moves.

**Alternatives**
1. **Tabs in the rail: "To do · Comments · History".** "To do" holds only open items: unfilled slots, AI suggestions, learned rules, client changes. Passing checks collapse into one line "5 checks passed". Details move into the chip row (they already are there).
   Ref: Grammarly sidebar with a count that opens the full list [seen in editor.md] https://support.grammarly.com/hc/en-us/articles/115000091592-Grammarly-s-browser-extension-user-guide . Typefully opens draft Activity in an info sidebar with ⌘\ [seen] https://support.typefully.com/en/articles/15291407-draft-activity
   Borrow: one list of open work, history out of the way. Effort **M**.
2. **Suggestions with "Apply all" and a preview.** When brain finds 2+ issues: "Apply all 2" with a preview of the final text first.
   Ref: Google Docs "Review suggested edits" with Preview "Accept all" / "Reject all" [seen] https://support.google.com/docs/answer/6239410 . GitHub "Add suggestion to batch" then "Commit suggestions" [seen] https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request
   Effort **S**.
3. **Style score instead of five ticks.** One "Fits Saydly's voice" meter that rises as suggestions are applied or dismissed.
   Ref: Writer shows a style-guide score top right that goes up as you accept or ignore suggestions [search] https://support.writer.com/article/249-using-suggestions
   Effort **M**. Only if the score comes from real check results, not invented.

---

## 5. "New voice rule from your edit" cards

**Now.** They appear after Approve, below the sticky bar, half hidden by it. The dashed orange border looks like a warning. One rule came from an AI fix the founder applied, not the founder's own words (known issue).

**Alternatives**
1. **Rules appear in the rail "To do" list right after save, not after Approve.** Each card: rule text, the before/after it came from, "Add to brain" / "Not this", and "Edit rule" for wording.
   Ref: Dribbble "Notalx" suggestion cards with an inset before/after diff and a footer strip of actions [seen] https://dribbble.com/shots/26228646-Notalx-Dashboard-AI-SAAS-Writing-Suggestions-Page
   Effort **S**.
2. **Dashed chip = proposed, solid = kept.** Use the dashed style only for "AI proposes, you accept", consistently across rules, ideas and hashtags.
   Ref: Dribbble "Tag Selector", dashed "+ suggestion" chips [seen] https://dribbble.com/shots/26339563-Tag-Selector-Component
   Effort **S**.
3. **Source on every rule: "From your edit" vs "From an AI fix you applied".** Learn only from the first kind by default. This needs the edit source stored (schema first). Effort **M**.

---

## 6. Per-channel versions (Original · Telegram / LinkedIn) and "Adapt for other channels"

**Now.** The version tabs sit above the stepper and look like chips. Their status icons (dot, tick) are tiny. "Adapt for other channels" is a small button at the very bottom. It is unclear if editing the original updates LinkedIn.

**Alternatives**
1. **Tabs on the preview frame.** Put channel tabs on top of the post bubble ("Telegram · LinkedIn · + Add channel"), each with its own status pill. The stepper follows the selected tab.
   Ref: Sprout Social "Customize post per network": tabs above the draft, edits are per tab [search] https://support.sproutsocial.com/hc/en-us/articles/36494895896589 . Correo composer groups previews per platform [seen] https://dribbble.com/shots/17931019-Correo-Create-Post
   Effort **M**.
2. **"Out of date" flag.** When the original changes after LinkedIn was adapted, the LinkedIn tab shows "Original changed. Update?" with a diff. Effort **M**.
3. **"+ Add channel" as the adapt entry point**, so adapting is where channels are, not at the page bottom. Effort **S**.

---

## 7. Publish area (Schedule…, Publish now, Copy & open LinkedIn, Mark as posted)

**Now.** The Schedule popover is good (chips for planned time, tomorrow, in 1 hour, Tashkent time shown). Problems: an approved post with no channel shows "Connect channel" as the main button. On LinkedIn there are two "Copy & open LinkedIn" buttons and the bar text wraps to three lines. "Mark as posted" stays grey until a link is pasted, with no reason shown.

**Alternatives**
1. **Readiness summary in the bar.** Left side lists blockers in one line ("1 slot · no channel"), each clickable. Right side is one black button for the next action.
   Ref: GitHub's improved merge experience groups checks with failing ones first and shows next actions [search] https://github.blog/changelog/2025-03-04-improved-pull-request-merge-experience-is-now-generally-available/
   Effort **S**.
2. **Split button "Schedule ▾".** Main part uses the planned slot ("Schedule Wed 10:00"), the arrow opens "Publish now", "Add to queue", "Pick time".
   Ref: Pastis composer orange "Reschedule" split button [seen] (URL above). Typefully "Next free slot" shortcut [seen in editor.md] https://typefully.com/changelog/revamped-scheduling-53
   Effort **S**.
3. **Manual channels as a 3-step checklist.** "1 Copy ✓ · 2 Open LinkedIn ✓ · 3 Paste the link" with each step ticking itself. One button only. Effort **S**.
4. **Undo window after Publish now.** "Publishing in 10 s · Undo" before the Telegram call.
   Ref: Superhuman undo within seconds instead of confirm dialogs [seen in editor.md] https://help.superhuman.com/hc/en-us/articles/47278253460499-Undo
   Effort **M**.

---

## 8. Drafts from the user's own AI agent (MCP, "Picked: Your AI")

**Now.** The draft shows "Picked: Your AI" in a green pill, but not which agent, when, or what it was asked. Activity says "Postbrain moved…" instead of the agent name.

**Alternatives**
1. **Source badge per event.** Activity entries get a small badge: "MCP · Claude Desktop" or "API key: E2E MCP test". Edits in the app show no badge.
   Ref: Typefully Draft Activity labels changes "API", "Zapier" or "MCP" ("Change made by an AI agent or MCP integration") and clicking the badge opens the integration settings [seen] https://support.typefully.com/en/articles/15291407-draft-activity
   Effort **S** (the API key name already exists).
2. **Agent as helper, founder as owner.** Show "Drafted by your agent for Sam" and keep Sam as owner.
   Ref: Linear's agent model: the human stays the assignee, the agent is a delegate, and its session shows working, waiting for input, errored or finished [search] https://linear.app/developers/agent-interaction
   Effort **S**.
3. **Agent proposes, founder approves.** An agent's second edit on a post you already edited comes in as suggestions, not an overwrite.
   Ref: Notion agents "can now propose changes instead of making them directly", you "move top to bottom to approve each one" [seen] https://www.notion.com/releases/2026-08-28
   Effort **M**.

---

## Components

**Draft option card**
- Hook + one "what's different" line + length + "Read full"; equal heights; selected card gets the black ring (keep). Ref: Chat Card Suggestion (above).
- Under each card: "Use", "Use hook", "Use ending". Ref: Publer Insert / Replace (above).

**Suggestion card (Apply / Dismiss)**
- Label pill (Platform, Not in notes), inset diff, one-line reason, then Apply · Show · Dismiss. Keep today's version, it is good. Add "Hide like this" for a whole category. Ref: Grammarly offers "hide suggestions like this" for some categories [search] https://www.grammarly.com/blog/product/grouped-writing-suggestions/
- "Apply all N" with a preview first. Ref: Google Docs (above).

**Inline diff**
- Red strike + green insert inside the text, Keep / Undo floating at the change, arrows to the next change. Ref: VS Code (above).
- Diff only on demand: a "Show changes" toggle that compares to the picked draft. Ref: ChatGPT canvas back button to earlier versions [seen] (above); AuthoredUp "See exactly what changed between versions" and "Restore an old version in one click" [seen] https://roadmap.authoredup.com/news/authored-up-6-3-0

**Learned-rule card**
- Solid white card, small dashed "Proposed" chip, rule text, collapsible "From your edit" diff, "Add to brain" / "Edit" / "Not this". No full dashed orange border.

**Check list**
- Collapsed "5 checks passed ✓". Only failing rows open, each clickable to jump to the spot. Ref: Lex checks point at specific lines [seen in editor.md] https://buttondown.com/lex/archive/new-in-lex-check-for-brevity-readability-grammar

**Step bar**
- Status-coloured current step, tick for done, dash for skipped, "Waiting on: …" line below. Ref: Planable (above).

**Version tabs**
- Tabs on the preview frame, each with status pill and an "out of date" dot. Ref: Sprout Social (above).

**Publish bar**
- Left: blockers as links. Right: one black split button. Ref: GitHub merge box (above).

**AI provenance label (who wrote this)**
- Three sources, one small chip style: "AI draft (Bold)", "You", "Your agent (Claude Desktop)". Shown in the editor header and on every activity entry.
- Optional "Show who wrote what" toggle that tints AI-written spans lightly and leaves your typed text plain. Ref: Grammarly Authorship colour-codes text by source (typed, AI-generated, AI-edited, pasted) and tracks this while you write, not by guessing afterwards [search] https://www.grammarly.com/authorship . Needs span sources stored at write time; do not guess them. Effort **L**.

**Activity feed**
- Log AI actions, not only status moves: "AI wrote 3 drafts", "You picked Bold", "You applied 2 brain fixes", "Hook replaced", "Agent submitted draft". Group runs of small edits. Ref: Linear collapses similar consecutive events [search] https://linear.app/changelog/2025-04-03-collapsed-issue-history ; Typefully Activity lists Created / Edited (with fields) / Scheduled / Published [seen] (above).
- Each "AI changed text" entry has "Restore before this". Ref: Planable keeps a version on every save and can compare and restore [seen] (above); Taplio post builder History [seen in editor.md] https://intercom.help/taplio/en/articles/13386173-post-builder

**Comments and client review** (extra)
- "Fix with AI" on open comments, then "Apply & resolve", and Undo reopens the comments. Ref: Typefully "Address comments" → "Apply & resolve"; "Undo brings back your original text and reopens every comment" [search] https://typefully.com/changelog/writing-assistant-comments
- After changes, "Send again" to the client. Ref: Metricool sends the reviewer a new email when an edited post is resubmitted [search] https://metricool.com/content-approval-process/

---

## Handoff: easy to continue

1. **One next action, named.** The black button always says the exact next step ("Fill 1 slot", "Pick a draft", "Schedule Wed 10:00"). A "Waiting on" line says who holds the post. Today the bar does this in some states ("Fill 1 slot to approve") and not in others ("Connect channel" on an approved post).
2. **Show what the AI just did, in place.** After any AI action (draft, rewrite, hook, brain fix, agent draft), mark the changed text and show a short receipt: "Hook replaced · Undo". Nothing changes silently.
3. **Safe undo everywhere, confirm nowhere.** Keep a version on each AI action and each save. "Undo" for 10 s on Publish now. "Restore before this" in History. Undo beats "Are you sure?" dialogs.
4. **Proposals look different from facts.** Anything the AI proposes (rules, hooks, ideas, fixes) uses the dashed "proposed" style until the founder accepts it. Accepted items become solid. One visual rule for the whole app.
5. **Name the author.** Every draft, edit and status change says who did it: AI, you, your agent (by key name), or client. Fixes "Postbrain moved…".
6. **Pick up where you left off.** On reopening a post, show a one-line recap at the top: "Last: you applied 2 fixes at 18:07. Next: schedule." Build it from the activity log, not from a new AI call.

---

## Top 5 recommendations (by impact)

1. **Publish bar with blockers + one named next action, and status merged into the stepper with a "Waiting on" line.** Biggest win for "what waits on me". Effort **S**.
2. **Every AI change is a reviewable inline diff with Keep / Undo, plus version restore on each AI action.** Makes the AI's work visible and reversible (VS Code, Notion, Planable pattern). Effort **M**.
3. **Right rail as "To do · Comments · History": open items only, passing checks collapsed, rules and brain fixes in the same list right after save.** Cuts seven cards to one list of work. Effort **M**.
4. **Provenance on everything: source chips on drafts and activity (AI / you / your agent by key name / client), and an activity log that records AI actions.** Fixes the agent attribution gap and powers the "pick up where you left off" recap. Effort **S** for chips and log, **L** for per-span tinting.
5. **Shorter draft cards: hook + "what's different" line + Read full, with Use hook / Use ending.** Cuts the 1,700 px page and makes the choice in seconds. Effort **M** (add the difference line to the draft output schema).
