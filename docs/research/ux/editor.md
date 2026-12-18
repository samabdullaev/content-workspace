# Post editor: UX review and redesign spec

Sat 19 Dec 2026. Scope: `src/app/(app)/projects/[projectId]/items/[itemId]/{page.tsx,item-editor.tsx,actions.ts}`, `src/lib/ai/prompts/draft.ts`, `src/lib/ai/style.ts`. Builds on `design/dashboard-concepts.md` §4 and `design/product-dashboards.md` §3 (it doesn't repeat them) and fixes what they left open. Owner brief: calm, fast, custom dropdowns only, hover never hides content.

## 1. The job

- **Job:** "Turn what happened into a post that sounds like us, and get it out." A founder brings raw facts and wants something they can publish with as few decisions as possible.
- **Frequency:** several times a week per brand, and 1–3 brands, so 5–15 sessions a week. Each session should take 2–5 minutes. The same person comes back often, so keyboard paths pay off.
- **First 3 seconds** should answer three questions: *which post is this* (title, rubric, channel, date), *where am I* (step), and *what is the one next action* (a single black button). Today the first screen shows a title, a notes box and "Write 3 drafts". That's fine for a new idea, but at every later step the next action is below the fold or mixed in with 4–5 buttons of equal weight.

## 2. Current problems

**Flow and orientation**
1. There's no step indicator. The status pill (`item-editor.tsx:133-135`) is the only sign of progress, and `itemReason()` in `src/lib/item-reason.ts` already computes a "what next" line that the editor never shows.
2. The page only grows. Notes, then 3 option cards, then rules, then the final post all stay mounted (`:146-295`). After a pick, the editor sits roughly 900px down, under three cards the user has already decided about.
3. At 1280px the main column is about 700px, so `lg:grid-cols-3` (`:165`) gives three ~220px cards, each scrolling inside `max-h-72` (`:178`). Comparing them means scrolling three boxes. There are no 1/2/3 keys.

**Data loss and wrong output**
4. **Unsaved edits are published.** Approve (`:249`) changes only the status. It doesn't save the textarea, and `publishNow` sends `item.body` from the DB (`actions.ts:237`). The path edit → Approve → Publish sends the old text to Telegram. This is the most serious bug on the screen.
5. Raw notes are saved only when drafting succeeds (`actions.ts:122`). Typed notes are lost on navigation or on an AI error, even though `updateItem` already accepts `raw_input` (`actions.ts:42`).
6. "Use this one" replaces the body with no warning (`:185`, `actions.ts:147`), so edits to the previous pick disappear.
7. "Write 3 new drafts" deletes the old options (`actions.ts:116`) without asking. The component `key` includes option ids (`page.tsx:31`), so the editor remounts and drops any unsaved body or title edits.

**Save and learn**
8. Save is explicit only. There's no dirty state, no autosave and no ⌘S. Every Save runs `saveAndLearn`, which spends an AI action (`actions.ts:171`) whenever the body differs from the chosen draft, even if nothing has changed since the last save. Three saves mean three AI calls against the daily cap of 60, plus duplicate rule proposals.
9. Proposed rules appear above the editor (`:195-219`), so after Save the content shifts and the message says "review above" (`:233`). The query loads every proposed rule in the project (`page.tsx:22`), not the ones from this edit, because `brand_rules` has no link to an item.

**Status and publishing**
10. "Send for review" and "Approve" are always shown together (`:239-252`), whatever the status. There's no "Back to drafting". Approve also ticks `check_text` silently (`:249`).
11. Scheduling uses a native `datetime-local` (`:268`). Its default is `planned_for` + `T10:00`, read in the **browser's** timezone (`:99`, `:272`), while the rest of the app uses Tashkent brand time (`src/lib/dates.ts`).
12. When a scheduled send fails, the cron sets the post back to `approved` with no trace (`api/cron/publish/route.ts:59-60`). The editor then shows "Approved" and gives no reason.
13. "View on Telegram" exists only in the session that published (`:98`, `:288-291`). `page.tsx:13` doesn't select `published_at` or `external_post_id`, although both exist and `channels.handle` can rebuild the `t.me` link.
14. The publish button's disabled reason is a native `title` tooltip (`:257`), so it's hidden until hover and never visible on touch. Non-Telegram channels get no publish path at all. The spec's "copy + open" (mvp-spec §6) is missing.
15. One global `busy` flag (`:121`) freezes every button during any action, including a 20–40 s AI draft.

**Checks, preview, controls**
16. The checks show a green "None ✓" on an empty post (`:59-63`, visible in the screenshot). Rows can't be clicked to find the problem. Slots in the title (the demo title is full of `[vaqt]`, `[manzil]`) aren't checked. The slot regex is copied three times (`item-editor.tsx:58`, `actions.ts:239`, `actions.ts:290`); it should live in one place in `style.ts`.
17. Editing happens in a plain textarea, and the Telegram bubble is a separate read-only copy in the aside (`:340-344`). On mobile the preview ends up below Details and the checks.
18. The production checklist uses native checkboxes with `defaultChecked` and no rollback on error (`:325-331`), even though `ui/checkbox.tsx` exists.
19. Errors render at the bottom of the page (`:296`), far from the button that caused them.
20. Details shows raw ISO `2026-12-18` (`:313`), and channel, language and rubric can't be edited here. On mobile the single-line title input cuts off the title (`m-item.png`).
21. Drafting is one non-streaming `messages.parse` call (`lib/ai/client.ts`). Any progress UI must be honest: an elapsed timer, not fake step ticks.

## 3. References

| # | Product | URL | Borrow |
|---|---|---|---|
| 1 | Typefully: realistic preview editor | https://typefully.com/changelog/better-smoother-realistic-previews-142 | You type inside the post-shaped block, so preview and editor are the same thing. |
| 2 | Typefully: shortcuts | https://typefully.com/shortcuts · https://typefully.com/changelog/revamped-scheduling-53 | ⌘K command bar that shows shortcuts. "Next free slot" (⌘⌥⏎) as a one-key schedule. |
| 3 | Buffer: scheduling | https://support.buffer.com/articles/scheduling-posts-4Qdld7giAZ | Three choices: Add to queue, Prioritize, Set date and time. Suggested times marked ✨ inside the date picker. |
| 4 | Hypefury | https://hypefury.com/?p=19931 | "Always auto-saves your work so it doesn't get lost." Autosave is the norm in this category. |
| 5 | Taplio post builder | https://intercom.help/taplio/en/articles/13386173-post-builder | An AI Edit tab with one-click "rewrite hook" style actions, a custom instruction box, and **History** to go back to earlier versions. A mobile/desktop preview toggle. |
| 6 | Planable approvals | https://planable.io/guides/content-approvals-in-planable/ | Status as one control that shows who it waits on. Suggestions with Accept / Decline. |
| 7 | Superhuman | https://help.superhuman.com/hc/en-us/articles/47278253460499-Undo · https://blog.superhuman.com/the-fastest-email-experience-ever-made/ | Undo with Z within 10 s instead of confirm dialogs. Send Later takes typed times ("Monday 8:55"). |
| 8 | Grammarly | https://support.grammarly.com/hc/en-us/articles/115000091592-Grammarly-s-browser-extension-user-guide | Underline, then a card that opens on hover or click, then accept or dismiss. A count in the corner that opens the full list. |
| 9 | Notion AI | https://www.notion.com/help/notion-ai-faqs · https://www.notion.com/blog/the-design-thinking-behind-notion-ai | AI output is always reversible: accept, discard, try again. |
| 10 | Lex checks | https://buttondown.com/lex/archive/new-in-lex-check-for-brevity-readability-grammar | Checks run on demand from a menu and point at specific lines. |
| 11 | Telegram Bot API sendMessage | https://core.telegram.org/bots/api#sendmessage | 1–4096 characters after entity parsing. First-URL link preview (`link_preview_options`). The preview should show the link card because we send `is_disabled: false`. |

## 4. Redesigned spec

### Principle
**One screen, one next action.** The page shows the step you're on and collapses the finished ones. One black primary button lives in a sticky action bar. Everything else is secondary or behind ⌘K.

### Layout, desktop (1280–1440)
- **Header row** (no card): breadcrumb `Plan / Friday meetup announce`, then an inline title (a `Textarea` with auto-grow, 1–2 lines, 24px), then a chip row: rubric pill · channel chip · language chip · planned-date chip. Each chip opens a Shadcn `Popover` with a `Command` list: change channel, language or rubric (all are `content_items` columns already), or a `Calendar` for `planned_for`. No native selects anywhere.
- **Stepper** under the title: `Notes → Drafts → Edit → Review → Publish`, five `ToggleGroup`-style pills. Done steps get a check, the current step is black, and future steps are muted. The current step comes from `status` plus `draft_options` (reuse `itemReason()`, the one source for "what next", and show its line next to the stepper). Clicking a done step scrolls to it or expands it.
- **Two columns:** work column `minmax(0,1fr)` (max 760px) + right rail 360px, sticky.
  - **Work column, by step:**
    - *Notes* (status `idea`, or no options yet): a notes card, open. Once drafts exist, it collapses to a one-line summary ("Notes · 214 chars · Edit") that expands on click.
    - *Drafts:* **three options in a horizontal compare** using `Tabs` with a side-by-side toggle. The default at ≥1280 is **side by side at full column width**: three cards, no inner scroll, height matched to the longest. Each card header has the label pill (Typical grey · Bold orange · Rare violet), a `1`/`2`/`3` `Kbd`, and the char count. The card body is rendered as a Telegram bubble so drafts are compared as posts. Under 1280, or with "Focus" on, it's one card at a time with ←/→ between them. **Hover never hides anything:** the "Use this" button is always visible on every card, and hover only adds a 1px ink border. After a pick, the section collapses to a strip `Picked: Bold · Compare ▾`; opening it shows the three cards again.
    - *Edit:* **the editing surface is the Telegram bubble**: Telegram wallpaper background, channel name in Telegram blue, a contentEditable-free auto-growing `Textarea` styled as the bubble text (13.5–15px), and the time and views placeholder as Telegram shows them. Under it, a toolbar row: char ring · slot chips · AI-phrase chip · `Rewrite ▾` (`DropdownMenu`: Shorter, Stronger hook, Translate EN↔UZ, Latin→Cyrillic). The menu items for AI actions that don't exist yet are **left out**, not shown disabled. Latin→Cyrillic is plain code per spec §7, so it can ship first.
    - *Rules from this edit:* an inline card **below** the editor (never above), dashed `--brand` border = proposed. It shows the rule text, a kind pill, the evidence as a mini before/after diff (red strike, tinted insert), and buttons **Add to brain** (black) / **Not this** (ghost). After a click it collapses to `✓ Added · Undo` for 10 s (Superhuman), with no confirm dialog.
  - **Right rail:** (1) **Checks** card: each row is a `Button variant="ghost"` that selects the first match in the editor (`setSelectionRange`). Rows: Length `812 / 4096`, Slots to fill (chips; clicking jumps to the slot and selects `[...]` so typing replaces it), AI-sounding phrases, Empty post (red when the body is empty, replacing today's false "✓"). Title slots are listed too. (2) **Production** checklist with Shadcn `Checkbox`, optimistic with rollback. (3) **Details** (read-only): created, last saved, published at plus a Telegram link. The rail never holds the primary action.
- **Sticky action bar** at the bottom of the work column (`bg-card/90 backdrop-blur`, 56px). Left: a save-state indicator. Right: secondary actions, then one primary button whose label follows the status:

| Status | Primary (black) | Secondary |
|---|---|---|
| idea / no options | **Write 3 drafts** `⌘⏎` | — |
| drafting, options unpicked | **Use Bold** `⏎` (focused card) | Write new drafts |
| drafting, picked | **Send for review** `⌘⏎` | Approve now (owner/editor) |
| in_review | **Approve** `⌘⏎` | Back to drafting |
| approved | **Publish ▾** split: Publish now · Schedule… | Back to drafting |
| scheduled | **Reschedule** | Cancel schedule (with Undo) |
| published | **View on Telegram** | Duplicate as new idea |

Approve and Send for review **flush the save first** (await body save, then change status), which closes problem 4. If the channel isn't Telegram, "Publish" becomes **Copy and open {Platform}** (copy to clipboard, open a new tab, mark as published manually only if that's allowed later; for now, copy only). If the channel isn't connected, the reason shows **as visible text in the bar** ("Connect @UzTechUK to publish · Channels →"), not in a tooltip.

### Save model
- **Autosave** title, notes and body 800 ms after typing stops, and on blur, via `updateItem` (no AI). Indicator: `Saved · 12:41` / `Saving…` / `Not saved · Retry`. ⌘S saves at once and shows "Saved". Leaving with a failed save shows a Sonner toast with Retry.
- **Learning is separate from saving.** `saveAndLearn`'s AI step runs once, when the user leaves Edit (Send for review / Approve / Publish), and only if the body differs from the chosen draft. That keeps the demo moment and stops repeat AI spend. An explicit "Learn from my edits" item lives in ⌘K for the demo.
- Picking a different draft after edits: an inline confirm in the strip ("Replace your edited text with Rare? · Replace · Keep mine"), never a modal.
- Regenerate: keep the current body. If drafts would be replaced, the button reads "Replace 3 drafts" and a 10 s Undo restores them (keep the deleted rows client-side and re-insert on Undo). Fix the `key` in `page.tsx:31` so a regenerate doesn't remount the editor.

### Schedule picker (replaces `datetime-local`)
A `Popover` from "Schedule…" with:
- Quick chips: **planned date 10:00** (if `planned_for` is set, labelled "Fri 18 Dec · 10:00 (planned)"), **Tomorrow 09:00**, **In 1 hour**.
- A Shadcn `Calendar` (react-day-picker v10 is already installed; add `ui/calendar.tsx`) with past days disabled and the planned day marked with a dot.
- Time: a `Command` list of 15-minute slots with type-ahead ("18:3" filters to 18:30), scrolled to the current choice. Not a native time input.
- Footer: "Tashkent time (UTC+5)" in mono, then **Schedule for Fri 18 Dec, 10:00** (black), so the button repeats the exact choice. The conversion uses `BRAND_UTC_OFFSET_HOURS` from `src/lib/dates.ts`, not the browser's zone.
- After scheduling, the bar shows `◕ Goes out Fri 10:00 · Reschedule · Cancel`.

### Microcopy
Rule card: "From your edit: you cut the greeting and opened with the date." / **Add to brain** / Not this. With slots left, Approve reads "Fill 2 slots to approve" and focuses the first slot (same rule as `publishNow`).

### Loading, empty and error states
- **Writing drafts:** three skeleton cards in the compare area, each with its label pill, and above them `✦ Writing 3 drafts from your notes, brand brain and 10 recent posts · 0:14` with a live seconds counter. That's honest, because the call doesn't stream. Typing in notes stays possible. Only the draft button is disabled (per-action pending state, not a global `busy`). Below 30 s, nothing more. After 30 s, "Still writing, longer notes take more time."
- **Empty notes:** the placeholder gives examples ("Date, time, place, speaker, one number, one quote"). Writing with empty notes is allowed, and the helper line says "No notes: drafts will leave [slots] for missing facts" (matches `draft.ts:24`).
- **Errors:** inline under the button that failed, with Retry. AI cap errors show the message from `client.ts` plus a remaining count if the data is available.
- **Failed scheduled send:** a red banner at the top of the edit step: "Didn't go out at 10:00: Telegram said '…'. · Try again · Reschedule". Needs `publish_error` (§5).

### Keyboard
`1` `2` `3` focus a draft · `⏎` use the focused draft · `⌘S` save · `⌘⏎` the primary action of the current step · `⌘⇧⏎` open Schedule · `⌘K` command menu (`cmdk` is installed) · `Z` undo the last rule/regenerate/cancel within 10 s · `Esc` closes popovers. Number keys only work when focus isn't in a text field. `Kbd` chips on buttons teach the keys (at ≥1024px only).

### Mobile (375)
- One column. Header chips scroll horizontally. The stepper becomes `Step 3 of 5 · Edit` with a `‹ ›`.
- Drafts: a swipeable `Tabs` carousel (Typical · Bold · Rare) with dots, so one full card is visible at a time and nothing is hidden behind hover.
- The editor bubble is full width. Checks become a chip row above the action bar (`2 slots · 1 phrase`); tapping opens a `Sheet`.
- The sticky bottom action bar is full width, with the primary button at 48px and secondary actions in a `DropdownMenu` "More".
- The title wraps to 2–3 lines (fixes the truncation).


## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Flush save before Approve / Send / Publish (bug 4) | Critical | S | No |
| 2 | Autosave (title, notes, body) + ⌘S + save indicator; learning on leaving Edit | High | S | No |
| 3 | Status-driven single primary action + sticky bar + Back to drafting | High | S | No |
| 4 | Custom schedule popover (quick chips, Calendar, time Command, brand timezone) | High | M | No (later: `projects.timezone text not null default 'Asia/Tashkent'`, replacing the constant in `dates.ts`) |
| 5 | Collapsing steps + stepper with `itemReason()` | High | M | No |
| 6 | Side-by-side drafts as Telegram bubbles, 1/2/3/⏎ keys | High | M | No |
| 7 | Rules from *this* edit, under the editor, with diff evidence + Undo | High (demo) | S | **Yes:** `alter table brand_rules add column item_id uuid references content_items(id) on delete set null;` set in `saveAndLearn`; filter `page.tsx:22` by it |
| 8 | Clickable checks that select the match; slot chips; empty-post check; one shared `findSlots()` in `style.ts` | Med | S | No |
| 9 | Persisted "View on Telegram" (select `published_at`, `external_post_id`) | Med | S | No |
| 10 | Failed-schedule banner | Med | S | **Yes:** `content_items.publish_error text` (set by cron and `publishNow` on failure, cleared on success/reschedule) |
| 11 | Editing inside the Telegram bubble (preview = editor) | Med | M | No |
| 12 | Edit channel / language / rubric / planned date from header chips | Med | S | No |
| 13 | Regenerate with Undo; keep older drafts | Med | M | Optional: `draft_options.batch smallint not null default 1` to keep earlier sets instead of deleting |
| 14 | Rewrite menu: Latin→Cyrillic (code), Shorter / Stronger hook (AI) | Med | M | No |
| 15 | Copy + open for non-Telegram channels | Low–Med | S | No |
| 16 | Version history (Taplio/Typefully) | Low (post-hackathon) | L | **Yes:** `content_item_versions(id, item_id, body, source enum('ai','user'), created_at)` |

**Do first, before Sunday 14:00:** 1, 2, 3, 7, 4, then 6 if time allows.

## 6. Acceptance checklist (browser)

Desktop 1280×720, then 375×812, demo account, UzTech brand.

1. Open an `idea` item. Only "Write 3 drafts" is black, the stepper shows Notes, and the console has no errors.
2. Type notes, reload, and the notes persist (autosave). The indicator shows "Saved".
3. Write drafts. Three skeleton cards and a timer appear, typing in notes still works, and the other buttons stay usable. Three cards render as bubbles with no inner scroll at 1280.
4. Press `2` then `⏎`. Bold is picked, the drafts collapse to a strip, and the editor has focus.
5. Hover each card, chip and button. Nothing disappears or shifts layout, and "Use this" is visible without hover.
6. Edit the body, press `⌘S`. "Saved" appears and no AI call is logged (`ai_usage` row count unchanged).
7. Pick another draft after editing. An inline confirm appears, and "Keep mine" keeps the text.
8. Click a slot chip. The `[slot]` is selected in the editor, and typing replaces it.
9. Empty the body. The checks show the empty-post error, not "✓".
10. Edit, then press Approve **without saving**. Reload, and the DB body matches the edited text. Publish, and the Telegram post matches.
11. Proposed rules appear **below** the editor, only for this item. Add to brain shows Undo, and the rule appears on Brand brain.
12. Schedule: no native date/time input in the DOM (`input[type=datetime-local]` count = 0). Pick Tomorrow 09:00, and the bar shows "Goes out … 09:00" in Tashkent time. Check `scheduled_at` in the DB = 04:00 UTC.
13. Cancel the schedule, then press Undo, and it's scheduled again.
14. Publish now. "View on Telegram" opens the right post and still shows after a reload.
15. Unconnected channel: the reason is visible as text in the bar, without hover.
16. Mobile: the title wraps, drafts swipe, the action bar sticks, checks open in a Sheet, and there's no horizontal page scroll.
