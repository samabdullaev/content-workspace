# Plan page: UX review and redesign spec

Sat 19 Dec 2026. Scope: `src/app/(app)/projects/[projectId]/plan/{page.tsx,plan-view.tsx,actions.ts}`. Builds on `research/design/product-dashboards.md` (§2, rows 2 and 6) and `design/design-direction.md` ("Studio Pro"). Does not repeat them. Sam's brief: the page must speed work up, not ask for attention; no native dropdowns; nothing may vanish on hover.

## 1. The user's job

**Job:** "Make sure every rubric has its posts this month, and move each post one step forward." Two modes:

- **Planning** (about weekly, plus once at month start, 5–15 min): fill gaps, accept or skip AI ideas, move dates.
- **Triage** (daily, under 1 min, often from Home's chips): "what's late, what's next, what's waiting for me".

**First 3 seconds** should answer: (1) which days this week have nothing, (2) what is late (past date, not published), (3) how many AI ideas are waiting. Right now the first thing you see is a full-width AI banner and a form, and the board or grid comes after them.

## 2. Current problems

| # | Where | Problem |
|---|---|---|
| P1 | `plan-view.tsx:128-135` | Native `<select>` for rubric. Breaks Sam's rule, and it shows OS chrome (see `plan-board.png`). A Shadcn `select.tsx` already exists and isn't used here. |
| P2 | `plan-view.tsx:136` | Native `type="date"` input (`dd/mm/yyyy` placeholder, OS picker). |
| P3 | `plan-view.tsx:90-102` | Native checkbox in AI review; `components/ui/checkbox.tsx` exists. |
| P4 | `plan-view.tsx:246-277` | A full-width AI banner and a full-width form sit above the views on every visit, even when the month is already planned. They're loud and push the work below the fold. |
| P5 | `plan-view.tsx:278` | The Board/Calendar tab is local state. A reload resets it to Board and it can't be linked to. Home's chips (`home/page.tsx:156-159`, "due today", "waiting for review"…) all go to bare `/plan`, so they don't filter anything. |
| P6 | `plan-view.tsx:201-211` | Calendar chips are only links. You can't drag them, click an empty day to add a post, or change a post's status or date without opening the editor. |
| P7 | `plan-view.tsx:205-210` | Titles are cut to one line (`truncate`) and the full text only shows in a native `title` tooltip. Status is a glyph only, and Approved and Scheduled share `◕` (`lib/constants.ts:18-19`). |
| P8 | `plan-view.tsx:186` | Every empty future day is hatched. In the screenshot that's 12 hatched cells, which reads as an alarm when it's just "nothing yet". The hatch was meant to show *rubric* gaps (product-dashboards row 6), but nothing ties it to the rubric cadence. |
| P9 | `plan-view.tsx:198-213`, calendar | There's no overdue cue. In the screenshot, 18 Dec is still "Idea" with "Notes ready" after the day has passed. |
| P10 | `plan-view.tsx:161-165` + `page.tsx:28-33` | The calendar places items by `planned_for` only. `schedulePost` (`items/[itemId]/actions.ts:301-316`) sets `scheduled_at` but not `planned_for`, so a post scheduled for a different day appears on the wrong day, and its time is never shown. |
| P11 | `page.tsx:28-33,53` vs `plan-view.tsx:24` | The query includes `archived` items, but the board has no Archived column. The calendar shows archived items, and the header count includes archived posts plus undated ideas from every month ("4 posts across 2 rubrics"). |
| P12 | `plan-view.tsx:284-306` | 6 fixed columns with `min-w-[900px]`. Three were empty in the demo, and nothing says what each column means or what can be dropped there. Rubric pills are uppercase and long names wrap to 2 lines (`FRIDAY MEETUP ANNOUNCE`). |
| P13 | `constants.ts:18` vs `:38` | The Approved status pill uses the same butter colours as the "butter" rubric colour, so they collide on the same card. |
| P14 | `actions.ts:114-121` | Accepting AI ideas **deletes every unticked one**, and nothing warns about that. Discard (`:77`) has no confirm and no undo. A second "Plan with AI" quietly replaces any unreviewed batch (`:86-87`). |
| P15 | `plan-view.tsx:56-117` | AI ideas appear as a separate list, not on the days they're proposed for, so you can't see how they fit the month. |
| P16 | `plan-view.tsx:167-168` | On 375px the grid scrolls sideways (`min-w-[760px]`) and the board is 900px wide, so neither works on a phone. |
| P17 | `page.tsx:73` | Loading is one 384px grey block and doesn't match the layout. |
| P18 | `page.tsx:56-61` | Month navigation is "← Previous / Next →" with no "Today" and no way to jump to a month. |
| P19 | `actions.ts:154-155` | `createItem` ignores the rubric lookup error and silently saves with no channel. |

## 3. References

1. **Typefully: calendar with drafts sidebar and queue** (https://typefully.com/changelog/enhanced-calendar-with-drafts-sidebar-and-queue-121). You "drag and drop drafts directly onto your calendar", and "the monthly view now displays empty slots". *Borrow:* the unscheduled tray beside the grid, and dashed slots only where a cadence expects a post.
2. **Buffer: calendar help** (https://support.buffer.com/articles/how-to-use-buffers-calendar-feature-FSSKbH32DN). A "No Date" button opens the drafts panel. You drag a post to a new date to reschedule it, and you can "hover over the post to make edits, duplicate". The workflow is month to see gaps, then week for details. Empty weeks show recommended slots. *Borrow:* the "No date" toggle label, month/week pairing, and a filter by channel.
3. **Buffer: drafts from the calendar** (https://buffer.com/changelog/access-your-drafts-from-the-calendar). *Borrow:* the tray lives inside the calendar view, not on a separate page.
4. **Planoly: drag-and-drop scheduling** (https://help.planoly.com/knowledge/how-to-use-drag-drop-scheduling). Past days in month view are not drop targets, and the post goes back to the panel. *Borrow:* that exact rule and its snap-back.
5. **Later: Side Library** (https://help.later.com/hc/articles/360042771474). A left panel you can filter by labels and profile, and you drag media from it onto the calendar. *Borrow:* the tray takes the same filters as the grid.
6. **Notion Calendar** (https://www.notion.com/product/calendar; shortcuts https://www.notion.com/help/notion-calendar-keyboard-shortcuts). A status-grouped database tray beside the grid, a lift shadow on drag, and `?` opens the shortcut list. *Borrow:* the `?` overlay and the lift shadow.
7. **Linear: board layout** (https://linear.app/docs/board-layout) and **select issues** (https://linear.app/docs/select-issues). Arrow keys move through the board, `⌘⌥1–9` sets the status of selected issues, and you can move one issue or a group. *Borrow:* keyboard status changes, multi-select with `x`/shift-click, and a bulk bar.
8. **Trello: Calendar Power-Up** (https://support.atlassian.com/trello/docs/using-the-calendar-power-up/). Dragging a card between days changes its due date. Users report that dragging into the next month breaks (https://jira.atlassian.com/browse/TRELLO-1631). *Borrow:* drag changes only the date. *Avoid:* cross-month drag; use the tray or the month stepper.
9. **Kanva board, tilted drag card** (https://layers.to/layers/clpih47sm001ml10gm31vr60u-kanban-board-close-up-1). *Borrow:* the one playful detail from design-direction, a 2° tilt on the card while it's dragged.
10. **Clario month grid** (https://layers.to/layers/cm8pc7851000cle0cn76qz3s6-clario-calendar-design) and **Unprocrast week view** (https://layers.to/layers/clsm8fv7o000cl60dw9sunnl3-unprocrast-project-task-calendar-view). *Borrow:* quiet cells, coloured chips doing the talking, and a week view with two-line cards.
11. **dnd-kit** (npm). `@dnd-kit/core` 6.3.1 (peer `react >=16.8`) is stable and has a keyboard sensor, screen-reader announcements and `DragOverlay`. `@dnd-kit/react` 0.5.4 lists peer `^19` but is pre-1.0. Nothing for drag-and-drop is installed yet (`package.json`). **Pick `@dnd-kit/core`**, because we only move cards between containers and need no sortable lists. Its behaviour on React 19.3 is not verified, so test it on the first spike.

I searched for Hypefury's queue and Planable's calendar view and found no usable docs. They aren't used here.

## 4. Redesigned spec

### 4.1 URL is the state
`/plan?view=month|week|board&month=2026-12&week=2026-12-14&rubric=<id,id>&channel=<id>&status=idea,in_review&tray=1`. Everything is read in `page.tsx` and stays shareable. Home's chips deep-link to it: "waiting for review" goes to `?view=board&status=in_review`, and "due today" goes to `?view=week`.

### 4.2 Desktop layout (1280–1440)

```
┌ Header ────────────────────────────────────────────────────────────────────┐
│ December 2026  [‹] [Today] [›]      [Month | Week | Board]   ✦ Plan with AI  [+ New idea  N] │
│ Rubrics: (●Friday meetup 2/4) (●Juma recap 2/4)  [Channel ▾] [Status ▾]  Clear │
├────────────────────────────────────────────────────────┬───────────────────┤
│ View (grid / board)                                    │ No date (3)    ✕ │
│                                                        │ [search…]         │
│                                                        │ idea cards        │
└────────────────────────────────────────────────────────┴───────────────────┘
```

- **Header (one row, 48px):** H1 is just the month. The month stepper is `Button` icon + "Today", and clicking the month name opens a `Popover` with a 12-month grid (no native picker). The view switch is a Base UI `ToggleGroup` (or `Tabs`), synced to the URL. "Plan with AI" is a ghost button with `AiMark`. "New idea" is a black primary button with a `N` keycap.
- **Filter row (32px):** rubric chips are toggles with the rubric's colour swatch and a progress count `2/4`, from items this month ÷ `rubrics.per_month`, active rubrics only. Channel and Status are `DropdownMenu` with checkbox items. "Clear" only shows when a filter is on. The thin month bar from product-dashboards sits at the right ("6 of 8 planned").
- **No date tray (280px, right):** all undated, non-archived items that match the filters. It's open by default when it has items and closed with a `✕` (`?tray=0`). Under 1280px it becomes a `Sheet`. Cards are draggable onto any day.
- **AI ideas no longer get their own section.** When suggestions exist, the header shows one compact strip under the filters: `✦ 9 AI ideas on your calendar · Accept all · Discard all`. The ideas appear **in place** as dashed ghost cards (see 4.4).

### 4.3 Views

**Month:** cells are 7 columns × 5–6 rows, minimum height 112px, Monday first. Each cell shows the day number, up to 3 chips, then `+2 more`, which opens a `Popover` listing that day's posts, not a hover. Today gets an orange ring. Past days are tinted `panel`. Empty days stay plain white. The hatch is reserved for **cadence gaps** (§5, item 6) and never fills an empty day by default.

**Chip anatomy (no hover-only content):** a 3px rubric colour bar, a status dot plus a status word on hover-capable widths ≥1360 (dot only below), the title on 2 lines in week view or 1 line in month, and the time `14:00` from `scheduled_at` when scheduled. A late item (past `planned_for`, status not `scheduled`/`published`) gets a red-orange dot and "Late" in its accessible name.

**Week:** 7 tall columns. Cards show the rubric pill, the title on 2 lines, the reason line (`itemReason`), and the time when scheduled. This is the triage view, linked from Home. Scheduled items sit on `scheduled_at`'s brand-local day, not on `planned_for` (P10).

**Board:** 5 columns: Idea · Drafting · In review · Approved · Scheduled. Published moves into a collapsed "Published this month (n)" row at the bottom, so the board shows work, not history. Each column header has a count and a one-line hint in muted text ("Notes, no drafts yet"). Empty columns show a dashed drop area: "Drag here when it's ready for review". On the board, cards keep their current look minus the 2-line wrap: rubric pills switch to sentence case and `truncate`, with the full name in the card's accessible name.

### 4.4 AI ideas (dashed = proposed)
- Ghost cards have a 1.5px dashed `#ffb497` border, a `#fffbf8` fill, and `AiMark` at 14px. They sit on their proposed day in Month and Week views, and in a "Proposed" group at the top of the Idea column on Board.
- Each ghost shows two **always-visible** icon buttons, **✓ Add** and **✕ Skip**, on the card's right edge. They don't fade in on hover. `Enter` and `Backspace` trigger them when the card is focused. Clicking the body opens a `Popover`: the angle (`raw_input`), the rubric and the date, plus "Add" and "Add on another day…" (the date popover).
- A ghost can be dragged to another day before you accept it, which accepts it on the new date.
- "Accept all" adds every remaining ghost. "Discard all" opens an `AlertDialog`: "Discard 9 ideas? You can plan again any time."
- **Fix P14:** accepting one idea never deletes the others. `acceptSuggestions` must stop running the delete at `actions.ts:115-120`; add `skipSuggestion(id)`. "Plan with AI" while ideas are waiting asks first: "Replace the 9 waiting ideas?"
- **Loading (proposeMonth):** the strip reads "Reading your brand brain and 2 rubrics…" with a progress shimmer, and the grid stays usable. No full-page spinner.

### 4.5 Quick add and inline edit
- **New idea (`N`):** a `Popover` anchored to the button. It holds a title `Input` with autofocus, a rubric `Select` (Shadcn, swatch + name, "No rubric" first), and a date button that opens a `Calendar` (Shadcn) in a `Popover` with "No date" and "Today" shortcuts. `Enter` saves and keeps the popover open for the next idea, which makes rapid entry possible. `Esc` closes it.
- **Day quick-add:** a `+` icon sits in every future day cell's header. It's always rendered at 40% opacity and goes to 100% on hover or focus, so it's never hidden. Clicking it or double-clicking the cell opens the same popover with the date pre-filled. A **Column quick-add** at the bottom of the Idea column works the same way, with no date.
- **Inline rename:** `F2` or the card menu's "Rename" turns the title into an `Input` in place. `Enter` saves, `Esc` cancels. Clicking the card still opens the editor.
- **Card menu:** a `⋯` button, always visible at muted contrast. `DropdownMenu` items: Open · Rename · Move to date… · Status ▸ · Rubric ▸ · Remove date · Archive. The same menu opens on right-click (Base UI `context-menu`).

### 4.6 Drag and drop (`@dnd-kit/core`)
- **Sensors:** pointer with a 6px activation distance (so clicks still open cards), the keyboard sensor, and touch with a 250ms delay.
- **Feedback:** a `DragOverlay` copy that's tilted 2° with a lift shadow. The source stays in place at 40% opacity, never vanishing. Valid targets get a 1.5px ink outline. Invalid targets show `cursor-not-allowed` and a muted hatch, with the reason in a small label ("Approve first").
- **Rules (match the DB guards):**
  - Calendar day to day: sets `planned_for`. Past days are not targets (Planoly). If the item is `scheduled`, the drop asks "Move the send time to Tue 22 Dec, 14:00?" and calls a new `reschedulePost` that keeps the time of day. The trigger allows it because the status stays `scheduled`.
  - Tray to day sets `planned_for`. Day to tray clears it.
  - Board: Idea ↔ Drafting ↔ In review ↔ Approved are free for editors. **Approved to Scheduled** opens the schedule `Popover` (date + time) and calls the existing `schedulePost`. **Into Published: never a target.** From Scheduled back to Approved, `cancelSchedule`. Reviewers only get Drafting/In review/Approved as targets (`20261218184424_harden_rls.sql:29-36`).
- **Optimistic:** `useOptimistic` moves the card at once. A `sonner` toast says "Moved to Tue 22 Dec · Undo" for 5s. On a server error the card snaps back and the toast shows the reason.
- **No reordering within a day or column** (there's no position field; see §5).

### 4.7 Keyboard
Arrow keys move focus between cards and days. `Enter` opens. `N` new idea · `F2` rename · `D` set date · `S` status menu · `1–5` set status on focused/selected cards (Linear-style, skipping Scheduled and Published, which need their flows) · `X` select · `Shift+click` range · `⌘A` select a column or day · `M`/`W`/`B` switch views · `T` today · `[`/`]` previous and next month or week · `?` shortcut overlay (`Dialog`). The keyboard drag (`Space` pick up → arrows → `Space` drop) comes from dnd-kit, with live-region announcements like "Moved 'Juma recap' to Monday 21 December".

### 4.8 Bulk actions
When at least 1 card is selected, a floating bar appears at the bottom centre: `3 selected · Set date · Status ▾ · Rubric ▾ · Archive · ✕`. It handles at most 100 ids (matching `idsSchema`).

### 4.9 States
- **Loading:** a skeleton that matches the view: header bar, 35 cells, and the tray, all at the real sizes (fixes P17).
- **Empty month, no rubrics:** "Plans are built from rubrics. [Add a rubric]".
- **Empty month, with rubrics:** in the grid, "Nothing planned for December yet. [✦ Plan the month] or press N".
- **Filter empty:** "No posts match these filters. [Clear filters]".
- **Error:** an inline `role="alert"` with a "Try again" button next to where the action happened. Errors never replace the grid.

### 4.10 Mobile (375)
- The header has two rows: month stepper, then a view toggle with **Agenda · Board**. There's no month grid on phones.
- **Agenda:** a vertical list by day (sticky day headers, "Today" pinned), with a horizontal 7-day strip at the top that shows dots for days with posts. Tapping a day scrolls to it.
- **Board:** one column at a time with a status `Tabs` bar that shows counts.
- Moving a post uses the card menu as a bottom `Drawer` (Move to date / Status / Rubric), not drag. The FAB `+` opens New idea as a `Drawer`. Filters go in a `Sheet`. AI ghosts keep their visible ✓/✕.

### 4.11 Microcopy
- Page title: "December 2026". Subtitle (muted, 1 line): "6 of 8 planned · 1 late".
- Tray: "No date" / empty: "Everything has a day."
- Strip: "✦ 9 ideas from your rubrics are on the calendar." Buttons: "Add all", "Discard".
- Ghost popover button: "Add to plan". Toasts: "Added", "Skipped · Undo".
- Invalid drop: "Approve first", "Published by Postbrain only", "That day has passed".
- Late: "Late · planned 18 Dec".

## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Replace the native select, date input and checkbox with Shadcn Select, Calendar+Popover and Checkbox; move New idea into a popover (P1–P4) | High (Sam's explicit ask) | S | No (`npx shadcn add calendar popover` uses react-day-picker, pin v9 per memory) |
| 2 | URL state for view and filters + Home chip deep links (P5) | High | S | No |
| 3 | AI ghosts in place with per-card Add/Skip; stop the delete-on-accept (P14, P15) | High | M | No (`acceptSuggestions` change + `skipSuggestion`) |
| 4 | Drag between days, tray and status with snap-back and Undo | High | M | No. Extend `updateItem`'s `fieldsSchema` (`items/[itemId]/actions.ts:40-49`) with `planned_for`, `rubric_id` (+ channel from the rubric, as `createItem` does), so one action owns item edits; add `reschedulePost` |
| 5 | Late cue, quiet empty days, a status word on chips, distinct Approved style (P7–P9, P13) | High | S | No (fix `STATUS_STYLES.approved` symbol/colour in `constants.ts`) |
| 6 | Cadence gaps: dashed slot on a rubric's weekday when it has no post | High | M | **Yes:** `alter table rubrics add column weekdays smallint[] not null default '{}' check (weekdays <@ '{1,2,3,4,5,6,7}')` (ISO weekday). `brand_profiles.publishing_rhythm` is free text and can't drive slots. The Rubrics page needs a day picker |
| 7 | Week view showing `scheduled_at` (P10) | Med–High | M | No; or have `schedulePost` also set `planned_for` to the send day, so there is one date to read |
| 8 | Filters by rubric/channel/status + rubric progress `2/4` | Med | S | No (`per_month` exists) |
| 9 | Keyboard + bulk bar | Med | M | No (new `updateItems(ids, fields)`) |
| 10 | Mobile agenda | Med | M | No |
| 11 | Inline rename + card menu / right-click | Med | S | No |
| 12 | Exclude archived from counts and views; fix header count (P11) | Med | S | No |
| 13 | Manual order within a day or column | Low | M | Yes: `content_items.position double precision` (fractional ranks) |

Given the code freeze (Sun 14:00), ship #1, #2, #5, #12 first (all S), then #3 and #4.

## 6. Acceptance checklist (browser)

Desktop 1280×720, then 375×812. Demo account, UzTech brand.

- [ ] `/plan` loads with no console errors. The skeleton matches the layout. The header reads "December 2026" with ‹ Today ›.
- [ ] No native `<select>`, `type="date"` or `type="checkbox"` remains on the page (check with a DOM query).
- [ ] Switching to Week, reloading, and the view persists. Back/forward restores the previous view.
- [ ] Home "waiting for review" lands on the board filtered to In review.
- [ ] Rubric chip filter hides other rubrics in the grid, tray and board. "Clear" resets. Counts like `2/4` match the DB rows.
- [ ] `N` → type a title → choose a rubric from the custom Select → pick 23 Dec in the Calendar popover → Enter. The card appears on 23 Dec and the popover stays open for the next one. The DB row has `channel_id` from the rubric.
- [ ] Day `+` is visible without hovering. It opens with that date pre-filled.
- [ ] Drag a card from 21 to 22 Dec: it moves at once, "Undo" restores 21, and the DB `planned_for` matches after reload.
- [ ] Dropping on a past day snaps back with "That day has passed".
- [ ] Drag a tray card onto a day sets the date. Dragging back to the tray clears it.
- [ ] Board: Idea → In review works. Approved → Scheduled opens the time popover and the row becomes `scheduled` with `scheduled_at`. Published is never highlighted as a target.
- [ ] A scheduled post shows its time and sits on its `scheduled_at` day.
- [ ] Plan with AI: dashed ghosts appear on their days. ✓ on one adds it and the **others remain**. ✕ removes one. "Discard" asks first.
- [ ] Hover any card: nothing disappears or shifts. ⋯ and day `+` are present before hover.
- [ ] Keyboard only: Tab to a card, `Space` → arrows → `Space` moves it, and a screen-reader announcement fires. `?` opens the shortcut list.
- [ ] Select 3 cards with `X` → bulk "Set date" → all three move.
- [ ] An item with a past date that isn't published shows "Late".
- [ ] Archived items aren't counted or shown.
- [ ] 375px: Agenda shows by day with no horizontal page scroll. The board shows one status tab at a time. The card menu opens as a Drawer and "Move to date" works.
