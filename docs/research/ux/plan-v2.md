# Plan v2: posts you can tell apart

Sat 19 Dec 2026. Follows `plan.md` (v1, implemented). Evidence: `ux-shots/v2-plan-cal.png`, `v2-plan-board.png`, and the code in `plan/*`. Sam's feedback: posts are hard to tell apart; board column names and cards don't look connected; brands run several platforms, so the platform must be obvious; calm, never demanding.

## 1. What's wrong now

- **D1. Two signals in one blob.** `CalendarChip` fills with the rubric pastel and puts the status inside. Status and rubric share one pastel palette (`STATUS_STYLES` vs `RUBRIC_COLOR_STYLES`; Approved = butter = rubric butter).
- **D2. No platform.** `channel_id` and `channelMap` are loaded, but chips never show them. The board says "Telegram" in grey footer text.
- **D3. Identical shapes.** Uzbek titles start alike ("25-dekabr, juma…", "Bugun juma…"), so the clipped title can't separate posts.
- **D4. Shared glyph.** Approved and Scheduled both use `◕`.
- **D5. Detached board columns.**
  - The header is a floating pill above a separate drop area.
  - Empty columns are full-height dashed boxes (3 of 5 in the screenshot), which makes them the loudest, emptiest thing on screen.
- **D6. Loud card pill.** On a `BoardCard` the rubric pill is the most colourful element.
- **D7. No channel filter and no legend.**

## 2. How leading tools make posts distinguishable

From help centres and product pages. "–" means the page doesn't document it. That gap is not a guess.

| Tool | Platform | Colour means | Status as | Time / preview | Filters | Source |
|---|---|---|---|---|---|---|
| Metricool | "icon of its social network and a second icon for the post type" | **Status** | Card colour; hover gives the word | Date on hover | Network, status, tags; active-filter count badge | https://help.metricool.com/how-to-manage-your-calendar-in-metricool-xhlbw |
| Buffer | Channel picker | – | "Draft" / "Approval" labels | Time slots ("8:00 AM"), copy preview, thumbnail | Channels, tags, status; "No Date" panel | https://buffer.com/social-media-calendar · https://support.buffer.com/articles/how-to-use-buffers-calendar-feature-FSSKbH32DN |
| Hootsuite | Network icon on native posts | – | Per-day counts: published / scheduled / draft | Detail panel: time, type, thumbnail | Month **grouped by social network**; network, account, campaign | https://help.hootsuite.com/hc/en-us/articles/1260804306009-Manage-your-content-calendar |
| Later | Profile picker | Notes only | **Shape:** drafts dashed + "Draft"; scheduled get an Auto Publish icon | – | Profiles | https://help.later.com/hc/en-us/articles/8843980454295-About-Draft-Posts |
| Sprout Social | – | **Campaign** "display color" | Tags on hover | Week view "to identify gaps"; thumbnails | Tags, campaigns | https://support.sproutsocial.com/hc/en-us/articles/4404605325325-Sprout-Campaigns · https://support.sproutsocial.com/hc/en-us/articles/360000121343-How-do-I-use-the-Publishing-Calendar (blocks fetching; read via search snippet) |
| Planable | Pages chosen in the sidebar | – | Feed view previews per platform | Week / month | Pages | https://help.planable.io/hc/en-us/sections/21814871462044-Views |
| Publer | Account filter | **Label** | – | – | Label + account combine | https://publer.com/help/en/article/how-to-filter-posts-by-color-coded-labels-havoz7 |
| Sked | – | – | – | Thumbnail "directly in its calendar cell" | Channel, label | https://skedsocial.com/blog/new-the-sked-social-calendar-rebuilt |
| Google / Notion Calendar | – | **Source calendar** (per-event override) | Text | Time before title; Compact density | Calendar list = legend + toggle | https://support.google.com/calendar/answer/15619910 · https://www.notion.com/help/manage-your-calendars-and-events |
| Notion board | – | "columns are colored by default"; count beside heading | The column | Cover image | Hide group | https://www.notion.com/help/boards |
| Linear board | – | – | The column | "Descriptions are not shown on cards" | `+` at top of a column; hide empty groups | https://linear.app/docs/board-layout |

**Patterns we copy:**

1. **Platform = icon** (Metricool, Hootsuite).
2. **Colour encodes exactly one thing:** status, campaign, label or calendar. None of these tools colours a chip by two dimensions (D1).
3. **Status = word or shape** (Later's dashed "Draft", Buffer's labels).
4. **The legend is the filter** (Google, Notion, Buffer).
5. **A board column owns its cards** (Notion's coloured columns, Linear's header `+`), and empty columns stay quiet.

Thumbnails need media, which Postbrain doesn't store (§6).

## 3. Principle: one visual channel per attribute

| Attribute | Channel | Calendar | Board |
|---|---|---|---|
| Platform | Icon (shape + small brand colour) | ✓ | ✓ |
| Rubric | Colour: 3px left bar + light tint | fill + bar | bar on a white card |
| Status | Glyph + word | glyph (word in Week) | the column panel |
| Time | Tabular text | when scheduled | footer |
| Late | Word "Late" + orange dot | ✓ | ✓ |

Rubric owns colour on chips. Status owns colour only on board panels, which are large and pale. Brand orange stays reserved for today and late.

## 4. Spec

### 4.1 `PlatformMark` (shared with Home)

- **Component:** `src/components/app/platform-mark.tsx`. An inline SVG glyph with `role="img"` and `aria-label`.
- **Glyphs:** Lucide 1.x has no brand icons, so draw simple ones (plane, "in", play, camera, X).
- **Colours:** add `color` to `PLATFORMS` in `constants.ts`, the single source:

  | Platform | Colour |
  |---|---|
  | telegram | `#1C8AC4` (darkened for ≥ 3:1 on white) |
  | linkedin | `#0A66C2` |
  | youtube | `#E00000` |
  | instagram | `#D62976` |
  | x | `#111111` |

- **Sizes:** 12px in chips, 14px on cards and filters, 16px on Home.
- **No channel** (`channel_id` null): a dashed grey circle with the tooltip "No channel: can't publish yet". This happens for real: `createItem` copies the rubric's channel, so a rubric without a channel creates posts without one.
- **Two channels on one platform:** the same glyph. The channel name goes in the tooltip, the aria-label, the filter and the board meta.

### 4.2 Rubric bar tone

Pastel swatches are too light for a 3px bar. Add `bar` to `RUBRIC_COLOR_STYLES`:

| Rubric colour | Bar |
|---|---|
| butter | `#D99A00` |
| rose | `#D6336C` |
| sky | `#2F6FE0` |
| lilac | `#7B5CE6` |
| peach | `#E8743B` |
| mint | `#23A363` |

Peach stays duller than brand `#FF5A1F`.

### 4.3 Calendar chip (month)

```
┌▌───────────────────────────┐
│▌ ✈  09:00            ◕     │  platform · time if scheduled · status glyph
│▌ 25-dekabr, juma: [vaqt],  │  title, line-clamp-2
│▌ [manzil] — [trek/mavzu]   │
└▌───────────────────────────┘
```

- **Container:** `rounded-md border`. The fill is the rubric swatch at 60%, with a 3px left border in the rubric `bar`. With no rubric: white fill and a grey bar.
- **Line 1 (11px):**
  - `PlatformMark` 12px;
  - `brandTimeOf(scheduled_at)` only when scheduled;
  - the status glyph at the right, with the label in its tooltip. "Late" + dot replaces the glyph when late.
- **Title:** 12px/500, `line-clamp-2`. The full title shows in a Base UI `Tooltip`.
- **Glyphs (D4):** idea `○`, drafting `◔`, in review `◑`, approved `◕`, scheduled Lucide `Clock3`, published `CircleCheck`.
- **Published:** white fill with ink at 70%, so it reads as done. It doesn't fade on hover.
- **Order in a day:** scheduled by time first, then by platform, then by title.
- **AI ghosts:** unchanged (dashed orange, ✓/✕), plus a `PlatformMark` from `rubrics.channel_id`.
- **aria-label:** "{title}, {platform} · {channel}, {rubric}, {status}{, 09:00}{, late}".

### 4.4 Legend = filters

```
[✈ UzTech · 4] [in Sam Abdullaev · 2] [▶ UzTech TV · 1] │ [▌Friday Meetup 2/4] [▌Juma Recap 2/4] │ Status ▾  Clear
```

- **Channel chips:** `PlatformMark` + `channels.name` + month count. With one channel, show a static label "All posts → ✈ UzTech".
- **Rubric chips:** as now, with the dot replaced by the `bar`.
- **URL:** `?channel=id,id` in `useUrlState`. AND across groups, OR within a group.
- **Mobile:** a "Filters (n)" button opening a `Sheet`.

### 4.5 Board: header and cards as one unit

```
╭ ○ Idea ─────────── 3   + ╮   header inside the panel
│ ┌▌───────────────────────┐ │
│ │▌ ✈ UzTech · Friday Meet │ │   platform + channel · rubric
│ │▌ Bugun juma: UzTech UK  │ │   title, ≤ 3 lines
│ │▌ Notes ready · Late     │ │   reason · date/time or Late
│ └▌───────────────────────┘ │
╰─────────────────────────────╯
```

- **Column = one panel:** `rounded-2xl p-2 gap-2`. The background is `color-mix(in oklab, <status bg> 55%, var(--panel))`. Columns stretch to equal height with `min-h-[320px]`, so they read as five lanes.
- **Header inside (40px, sticky):** glyph + label (13px/600, status ink), the count on the right (muted, tabular), and `+` on Idea only, which opens `QuickAdd` with no date. The old hint line becomes the label's tooltip.
- **Card:** white, `rounded-xl`, rubric `bar` on the left, no pill. It holds the meta line, the title (`line-clamp-3`), and the footer (`itemReason` · day, or `LateTag`).
- **Empty column:** a 72px dashed slot under the header, e.g. "Drop here when it's ready for review". While dragging, the whole panel gets the `dropClasses` outline.
- **Approved → teal** `#E2F4F1 / #0F6B5F` in `STATUS_STYLES`, so it never matches a butter rubric (v1's P13 is still open).
- The **Published** row stays collapsed below the board.

### 4.6 Week view (recommended second)

Useful when a brand posts on several platforms per day. Add `view=week`.

- 7 columns of board cards (§4.5), with the status word in the meta line. There is no hour grid: most posts have no time until they are scheduled.
- Day header: "Mon 21" plus per-platform counts ("✈2 in1"), after Hootsuite's grouping by network, so a missing platform is visible at once.
- `[` / `]` change the week. `?week=2026-12-21`.

### 4.7 Mobile (375)

- `AgendaRow` keeps its rubric bar and adds a 16px `PlatformMark`.
- The board stays one column per tab. The panel tint covers the visible column.

### 4.8 Accessibility: never colour alone

- **Rubric:** the name appears in the legend, the tooltip, the aria-label and the card meta.
- **Platform:** glyph shape, aria-label and channel name.
- **Status:** six distinct glyph shapes, plus the word in the tooltip, aria-label, Week view and column header.
- **Late:** always the word.
- **Contrast:** text ≥ 4.5:1 on its tint. Glyphs and bars ≥ 3:1 against the chip fill. Check mint vs peach in a deuteranopia simulator.
- **Interaction:** tooltips open on focus. Hover only adds; nothing fades.

## 5. Build order (before 14:00)

1. `PlatformMark`, `PLATFORMS.color`, `RUBRIC_COLOR_STYLES.bar`.
2. Calendar chip and glyph fix.
3. Board panels and Approved teal.
4. Channel filter.
5. Home rows (`home-v2.md`).
6. Week view (optional).

## 6. Data and schema

All of this comes from existing columns:

- **Platform:** `content_items.channel_id` → `channels.platform`, `channels.name`. These are already selected in `plan/page.tsx`.
- **Ghost platform:** `rubric_id` → `rubrics.channel_id`. Add `channel_id` to the rubrics select and to the `Rubric` type in `plan-rules.ts`.
- **Other fields:** `rubrics.color`, `content_items.status`, `scheduled_at` (via `brandTimeOf`). Counts come from the loaded month items.

**No schema change is needed.** For later:

- **Thumbnails** need a `content_media` table (`item_id`, `storage_path`, `kind`, `position`) plus a Storage bucket. Today only `check_media boolean` exists, and thumbnails are cut in `decisions.md`.
- **One idea on several platforms:** each post has one `channel_id`. Variants would be `parent_id` children, which Plan hides (`.is("parent_id", null)`). Whether to badge the parent with "+2 platforms" is Sam's call.

## 7. Acceptance checklist (browser, demo account)

- [ ] Every chip and card shows a platform glyph. A post with no channel shows the dashed mark and its tooltip.
- [ ] Chip colour follows the rubric only. Approved and Scheduled glyphs differ.
- [ ] Each board column is one tinted panel holding its header, count and cards. There are no full-height dashed boxes, and `+` appears on Idea only.
- [ ] With a second channel (add LinkedIn to the demo brand), the channel chips filter the calendar, board and tray, and `?channel=` survives a reload.
- [ ] A screen reader announces platform, rubric, status and lateness.
- [ ] At 375×812 there is no horizontal scroll. There are no console errors.
