# Home: UX review and redesign spec

Sat 19 Dec 2026. Scope: `src/app/(app)/projects/[projectId]/home/page.tsx`, `approve-button.tsx`, `src/lib/item-reason.ts`, `src/lib/dates.ts`. This builds on `research/design/product-dashboards.md` §1 and `dashboard-concepts.md` §1 and does not repeat them. Evidence: code plus `ux-shots/home.png` and `m-home.png` (demo UzTech brand).

**Verdict.** The rebuild has the right parts: a reason line, one verb per row, approve from Home and hatched empty days. It is still a wall of seven cards, though, and almost every action leaves the page. The most useful thing on it is the **Today queue**, which takes about 25% of the first screen. Everything else is status. The redesign makes Home **one list you can clear without leaving the page**, with a thin context rail beside it.

---

## 1. The user's job

- **Job:** "Tell me what needs me for this brand today, let me do the small things right here, and send me into the editor only for real writing."
- **Frequency:** once or twice a day per brand, in 2–5 minute sessions. A morning pass, maybe an evening check that tonight's post is scheduled.
- **First 3 seconds:** (1) Is anything late or due today? How many? (2) What is the first thing to do? (3) Is anything going out without me (scheduled), and is that fine?
- **Second 30 seconds:** clear the quick ones (approve, add notes, move a date, publish), then go into one post.
- **Not the job here:** analytics, browsing rules, managing campaigns. Those are glances for a rail.

## 2. Current problems

### Functionality and correctness
1. **"Need you today" counts scheduled posts.** `dueToday` is built from `open`, which includes `scheduled` (page.tsx:96–97, used at :127, :151, :156).
2. **Overdue and today are merged** (:97, :184). Only the date colour shows the 18 Dec post is late (:199). Todoist and Motion give overdue its own group (refs 4, 5).
3. **Every action but Approve leaves the page.** The row verb is a link (:216). "Write drafts" on an idea with notes (item-reason.ts:12) opens the editor to press one button, although `draftOptions()` could run in place.
4. **Approve is blind and silent.** The card shows only the title (:235). `void (await updateItem(...))` discards errors (approve-button.tsx:10). There is no Undo, and no check that the post is still `in_review` (items actions.ts:51).
5. **Count chips are dead ends.** All four link to `/plan` (:156–159), and Plan reads only `?month=` (plan/page.tsx:19).
6. **"Plan with AI" is just a link** (:147). `proposeMonth` exists.
7. **The week strip is display only.** Days link to `/plan`, not the day (:254). Chips aren't links, and titles live in a native `title` (:272). "+ fill" creates nothing (:279). Overdue posts are missing because the strip starts today.
8. **Inactive rubrics inflate the month target.** `rubrics.active` isn't selected (:72) but is summed into the target (:104).
9. **Cancelled campaigns show in Coming up** (:89), and items link to the list, not the campaign (:327).
10. **Actionable AI output is hidden.** Proposed rules (`brand_rules.status='proposed'`) and pending ideas (`is_suggestion`) are excluded (:78, :85).
11. **Times are in the wrong zone.** `itemReason` formats `scheduled_at` with no `timeZone` (item-reason.ts:22), so it shows UTC on Vercel while everything else uses brand time (dates.ts).
12. **Home goes stale.** `publishNow`, `schedulePost` and `cancelSchedule` don't revalidate `/home` (items actions.ts:267, 313, 330).
13. **The query is unbounded.** It loads every item ever, plus all draft options, only to count them (:74–80).

### Structure, attention, mobile, states
14. **Four layers before any work** (date, greeting, summary, chips repeating the summary, CTAs, setup bar; :137–179). At 1280×720 the queue starts around y=275.
15. **Each row says the status three times:** reason (:211), pill (:213), button (:216), plus an uppercase rubric pill (:205).
16. **The loudest surface is the least urgent.** "Learned from your edits" is a full-width orange panel for one rule (:302). In the design direction, orange means today / now / AI noticed something.
17. **Empty cards keep prime space.** Review with 0 items holds the top-right slot (:230). The month bar is drawn empty when published and ready are both 0 (:290–294).
18. **Hard-coded hex colours** (:52, :292–293, :302) bypass the `globals.css` tokens. Setup steps 2 and 5 both go to Channels (:117, :120).
19. **Mobile overflow:** `grid-cols-7` week cells (:250–256) are wider than 375. In `m-home.png` every card runs past the panel to about 640px. Header chips and CTAs wrap into three rows, and `flex-wrap` rows (:198) squeeze titles.
20. **States:** loading is one `Skeleton h-96` (:347). Any query error throws (:91), so Home is all or nothing.

---

## 3. References

| # | Product | URL | What to borrow |
|---|---|---|---|
| 1 | Things 3, Today | https://culturedcode.com/things/guide/ | "Decide what you want to do and postpone the rest." Today is the priorities list, not a dashboard. |
| 2 | Things 3, When picker | https://culturedcode.com/things/support/articles/2803579/ | One shortcut (⌘S) opens a date picker with presets (Today, This Evening, Someday) above a calendar. Model the Reschedule popover on it. |
| 3 | Sunsama, daily planning | https://help.sunsama.com/docs/daily-planning | "Judgement calls": the agent says what it moved, and the user can keep or undo each move or undo the whole run. Use for "Plan with AI" from Home. |
| 4 | Todoist, Today view | https://todoist.com/help/articles/360000030999 | Overdue sits in its own section at the top with one **Reschedule** button for all of it, and a scheduler icon on each row. |
| 5 | Motion, Resolve Issues | https://help.usemotion.com/product-and-feature-guides/calendar/tasks/understanding-the-resolve-issues-box-in-motion | Past-due items get a resolution choice ("Do ASAP", new deadline) instead of just a red date. |
| 6 | Superhuman, shortcuts and undo | https://help.superhuman.com/article/582-achieving-inbox-zero · https://help.superhuman.com/hc/en-us/articles/47278253460499-Undo | Single-key triage: E done, H remind, Z undo within 10 s. Use for A approve, S reschedule, Z undo. |
| 7 | Linear, peek | https://linear.app/docs/peek | Space toggles a preview of the focused row without leaving the list. Use to read a post body before approving. |
| 8 | Linear, Inbox | https://linear.app/docs/inbox | Two-line rows with title and a grey reason. Status is the glyph, not a third label. |
| 9 | Notion Home | https://www.notion.com/help/home-and-my-tasks | Widgets can be hidden ("Show/hide widgets", "Hide from home"). Our rail sections collapse instead of competing with the list. |
| 10 | Typefully, queue and calendar | https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar | Planned posts are dashed, scheduled posts are solid. Use for the week agenda. |

---

## 4. Redesigned spec

### Principles
- **One list, one rail.** The list is the job, and the rail is glanceable context.
- **Every row can be finished in place:** approve, publish, schedule, write drafts, add notes, move date. The editor is only for editing text.
- **Hover never hides anything.** Row actions are always visible. Hover only adds `bg-muted/50` and shows the keycap hint. On touch, the same actions sit behind a visible `⋯`.
- **Colour budget:** orange only for overdue count, today marker and AI. No tinted panels.
- **No native controls.** Use Base UI / Shadcn base-nova only: `Popover`, `Calendar`, `Command`, `DropdownMenu`, `Select`, `Dialog`/`Sheet`, `Tooltip`, `sonner`. `calendar` and `command` are not installed yet (`src/components/ui/` has neither), so add them with `npx shadcn add calendar command`. Pin react-day-picker v9 per the stack notes.

### Desktop layout (1280–1440)
Grid `minmax(0,1fr) 320px`, gap 24, inside `PageBody`. The main column has a max width of 760.

**A. Header (one block, about 96px tall, no card)**
- Eyebrow: "Saturday, 19 December · Tashkent".
- H1 (Inter Tight 28/600): "Xayrli kun, Sam".
- One sentence with counts as links that filter the list below (no navigation): "**1 overdue**, **1 due today**, 0 to review. Next post goes out Mon 09:00."
- Right side:
  - primary black **Start (2)**, which focuses the first row and scrolls to it, never navigates;
  - an outline `DropdownMenu` **✦ AI**:
    - "Plan the rest of December" (`proposeMonth`, then toast "8 ideas proposed · Review");
    - "Fill empty days this week".
- Drop the four count chips. The sentence carries the counts.

**B. Setup strip** (only while steps remain; collapses to one line)
- "Setup 4/6 · Next: Connect Telegram →" plus a `Tooltip` listing the remaining steps.
- Merge "Add channels" and "Connect Telegram" into one step.
- Add an × that hides it for the session. Persistent dismissal needs a schema change; see §5.

**C. Needs you (the list)**
- Segmented tabs (Base UI `Tabs`), each with a count: **Today** (default) · **Review** · **Upcoming 7 days**.
- Groups inside **Today**, each with a sticky 32px header and count. A group with 0 items is not rendered.
  1. **Overdue (n)**. The header action "Reschedule all…" opens a `Popover` with `Calendar` and presets Today, Tomorrow and Next empty day.
  2. **Today (n)**.
  3. **Ready to publish (n):** `status = approved`.
  4. **Ideas from your edits (n):** proposed rules, one line each with "Add rule" and "Not this" (`resolveRule`).
- **Row** (56px, two lines, keyboard focusable, `role="listitem"`):
  - left: status glyph (from `STATUS_STYLES`, glyph only, label in the Tooltip) and a 3px rubric colour dot;
  - line 1: title, truncated, full title in the Tooltip;
  - line 2, muted: `rubric · reason`, where the reason comes from `itemReason` and the redundant "· write drafts" is dropped;
  - right, always visible: the date chip, then **one primary action button by state**, then `⋯`.

  | Status / condition | Primary action (in place) | Result |
  |---|---|---|
  | idea, no `raw_input` | **Add notes** (`Popover` with `Textarea`, ⌘↵ to save) | `updateItem({raw_input})`; the row becomes "Notes ready" and the button turns into Write drafts |
  | idea or drafting with notes, 0 options | **Write drafts** | `draftOptions` runs in the row with a shimmer, "Writing 3 options…" (about 10–20 s); then the reason is "3 drafts ready · pick one" and the button is **Pick** → editor |
  | drafting with chosen option | **Open** → editor | |
  | in_review | **Approve** · Peek | Peek is an inline expand or `Sheet` showing `body` (first 600 chars), with Approve / Send back (`status: drafting`). A toast says "Approved · Undo (Z)" and Undo sets `in_review` again, which the reviewer guard allows |
  | approved | split button **Publish ▾**: Publish now / Schedule… | `publishNow`; Schedule opens a Popover with Calendar and a time `Select` (15-minute slots, brand time), then `schedulePost` |
  | scheduled | (no button) "Goes out Mon 09:00", plus Cancel in `⋯` | `cancelSchedule` |

- **`⋯` menu** (`DropdownMenu`): Move date… (Calendar popover), Open editor, Copy text, Archive.
- **Move date** needs `planned_for` added to `fieldsSchema` in items `actions.ts:40`. No DB change.

**Review tab:** the same rows. Header button **Review N** opens a `Dialog` for one-by-one approval (Planable style): Approve `A` / Send back `R` / Skip `→`, auto-advance, and "All clear" at the end.

**Upcoming tab:** an agenda list grouped by day for the next 7 days.
- Empty days show a dashed 32px row: "Tue 22 · nothing planned · **+ Add idea**". The button opens an inline title input in a Popover, then calls `createItem` with that `planned_for`.
- This replaces the 7-column strip.

**D. Rail (320px, sticky, three compact blocks, hairline-divided, no card backgrounds)**
1. **This week:** 7 mini-day dots (filled = has post, dashed = planned, hatched = empty) and one line: "5 of 7 days empty". Clicking a day switches the list to Upcoming and scrolls to that day.
2. **December:** "4 of 8 planned · 0 published", a thin 6px segmented bar built from tokens, and the bar is hidden when all segments are 0. Uses active rubrics only.
3. **Coming up:** the next 3 `planned` campaigns, each "8 Jan · January meetup · in 20 days" linking to that campaign.
4. **Learned recently:** the last rule as one line with the AiMark and "+2 more on Brand brain". No tinted panel.

### Mobile (375)
- Header: H1 at 24px, sentence, then a full-width **Start**. The AI menu moves into the page `⋯`.
- Rows have two text lines plus a 40px action row (primary + `⋯`).
- The rail moves below the list as `Accordion` sections, with only This week open. The week becomes 7 × 36px dots with no text.
- Popovers become a bottom `Sheet` under 640px.
- Rule: `min-w-0` everywhere, and zero horizontal overflow.

### Keyboard (shown as `kbd` in tooltips and in the Start state)
| Key | Action |
|---|---|
| `J` / `K` | next / previous row |
| `Enter` | primary action |
| `Space` | peek |
| `O` | open editor |
| `A` | approve |
| `R` | send back |
| `S` | move date (Things ⌘S) |
| `N` | add notes |
| `Z` | undo last action (10 s) |
| `1` `2` `3` | switch tabs |

### States
- **Loading:** a skeleton shaped like the page. Stream the rail in its own `Suspense` so the list renders first.
- **Pending:** the button shows a spinner and an -ing verb, and the row stays in place. Remove the row only after success (150ms fade), with an Undo toast.
- **Errors:** an action error shows a toast with the server message and the row returns to its previous state. A rail block that fails shows "Couldn't load · Retry" in that block only.
- **Empty:** Today with 0 items shows "Nothing needs you today. Next post goes out Mon 09:00." plus "+ Add idea for tomorrow". A brand with no posts shows **✦ Plan December**. Review with 0 items shows "Nothing waiting. Enjoy the quiet."

### Microcopy
- Write reasons as the next step, in under 5 words: "Add raw notes", "3 drafts · pick one", "Waiting for review", "Ready to publish", "Goes out Mon 09:00".
- Overdue chip: "2 days late", not a red date.
- Toasts: "Approved · Undo", "Moved to Tue 22", "Published · View in Telegram".

---

## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Fix the counts: exclude `scheduled` from "needs you", split Overdue from Today, active rubrics only, campaigns `status='planned'` | High (trust) | S | No |
| 2 | Approve with peek, error toast, Undo; guard `.eq('status','in_review')` in the approve path | High | S | No |
| 3 | State-based in-place primary action (Add notes, Write drafts, Publish now / Schedule) reusing existing actions | High | M | No |
| 4 | Move date / Reschedule all overdue via Popover + Calendar (add `planned_for` to `fieldsSchema`) | High | S–M | No |
| 5 | Mobile overflow fix and single-column layout | High | S | No |
| 6 | One list with tabs instead of 7 cards; rail without tinted panels | High (calm) | M | No |
| 7 | Proposed rules inline (Add rule / Not this) plus "N AI ideas waiting → Review" line | Med–High (demo loop) | S | No |
| 8 | Brand-time fix in `itemReason`; revalidate `/home` in publish/schedule/cancel actions | Med | S | No (constant stays) |
| 9 | Keyboard triage plus "Review N" dialog | Med | M | No |
| 10 | "+ Add idea" on empty days in Upcoming (`createItem` with `planned_for`) | Med | S | No |
| 11 | Per-brand timezone | Med | S | **Yes:** `projects.timezone text not null default 'Asia/Tashkent'` (IANA). `dates.ts` reads it instead of `BRAND_UTC_OFFSET_HOURS` |
| 12 | "Waiting 2h" in review reasons (Linear style) | Med | S | **Yes:** `content_items.status_changed_at timestamptz not null default now()`, set by a trigger when `status` changes. `updated_at` also moves on text edits, so it can't stand in |
| 13 | Dismiss setup strip / collapse rail sections persistently | Low | S | **Yes:** `profiles.home_prefs jsonb not null default '{}'`, or `projects.setup_dismissed_at timestamptz` for the strip only |
| 14 | Bound the items query to overdue + next 7 days + current month, with counts via `count: 'exact', head: true` | Low (perf) | S | No |

Order for the hackathon: 1, 2, 5, 4, 3, 7, 8 are about 4–5 hours, with no migrations. Do 6 together with 3.

---

## 6. Acceptance checklist (browser)

Desktop 1280×720 and 1440×900, plus mobile 375×812, demo account, UzTech brand:
- [ ] Above the fold: the header sentence, Overdue and Today groups and the rail. No tinted panels.
- [ ] The counts match the DB. Overdue = open, non-scheduled items with `planned_for < today`, and scheduled items never count. Clicking a count filters the list without a route change.
- [ ] **Add notes** (popover, ⌘↵) updates `raw_input` and the row reason without a reload. **Write drafts** shows a pending state, then "3 drafts · pick one", and 3 `draft_options` rows exist.
- [ ] **Approve:** Peek shows the body, approving shows a toast and the row leaves, and Undo restores `in_review`. A forced error shows a toast and keeps the row.
- [ ] **Publish now** with a connected channel shows a toast with a Telegram link. Without one, the toast names Channels. **Schedule** uses Calendar + a time Select (no native input) and shows Tashkent time matching the editor.
- [ ] **Move date** and **Reschedule all overdue** update `planned_for`.
- [ ] Hover on any row hides nothing. Tooltips show full titles and keycaps. J/K/Enter/Space/S/Z work.
- [ ] Rail: week dots match Plan, the month bar counts active rubrics only, and campaigns exclude cancelled and link to the campaign.
- [ ] A proposed rule set to "Add rule" appears as active on Brand brain. After publishing in the editor, Home is fresh on return.
- [ ] A new empty brand shows the setup strip and "Plan December", with no empty cards.
- [ ] Mobile: `document.documentElement.scrollWidth === 375`, popovers open as bottom sheets, accordions work.
- [ ] Console has no errors, and the network tab shows no failed server actions.
