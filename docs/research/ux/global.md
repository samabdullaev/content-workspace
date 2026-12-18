# Global UX review: app shell and shared controls

Reviewed Sat 19 Dec 2026, about 02:30 Tashkent. Scope: the app shell (layouts, sidebar, page header, brand switcher, user menu, mobile) and the controls every page shares. I read the code and the screenshots in `scratchpad/ux-shots/`. I did not click through the app in a browser for this review.

Sam's brief: the app should **ask for less attention and speed up the work**. No native dropdowns. **Nothing should disappear on hover.** Every page should be easy to use.

**Already in progress (seen mid-review, not written by me):** `src/components/ui/{calendar,command,input-group}.tsx` were just added by `shadcn add`. `src/components/app/controls/{select-field,date-picker,date-time-picker}.tsx` are being written. `package.json` now pins `react-day-picker ^10.0.3`, which replaces the earlier v9 pin in my notes. The kit below matches those files' APIs, so it describes how to finish that work rather than start again.

---

## 1. Shell problems

### Navigation and hierarchy

| # | Problem | Where | Fix |
|---|---|---|---|
| S1 | **Active and hover look the same.** `--sidebar-accent` is `#ffffff`, so a hovered item gets a white background, which is exactly how the active item looks (`bg-white` plus a shadow). Moving the mouse down the nav makes it look like you are on another page. | `globals.css:90`, `sidebar.tsx:478/482`, `app-sidebar.tsx:120` | Hover becomes `bg-black/[0.04]` with no shadow. Active stays white plus shadow plus a `font-medium` label. Set `--sidebar-accent: #e6e4df`. |
| S2 | **The user card has no hover state.** Its resting style is `bg-white` and its hover is also white. | `app-sidebar.tsx:145` | Rest `bg-white`, hover `bg-white` plus `ring-1 ring-border`. |
| S3 | **No top bar or breadcrumb.** The IA (`design-direction.md` Layout) calls for a breadcrumb top bar with a black CTA. Instead each page puts its own actions in its header, with different layouts: Home `home/page.tsx:146`, Plan `plan/page.tsx:51`, and the editor has only a "Back to plan" link (`item-editor.tsx:126`). | `projects/[projectId]/layout.tsx:14-19` | Add a sticky 52px `AppTopbar` inside `SidebarInset` with a breadcrumb (Brand / Page / Item), a ⌘K search button, and the page's primary action through a slot. |
| S4 | **No global search or create.** To make a post you must go to Plan and use the inline form (`plan-view.tsx:126`). | shell | Add ⌘K (§4) and **C** for "New post" from anywhere. |
| S5 | **Settings is a dead end in the footer.** It shows "coming soon" (`settings/page.tsx:7`) but has the same weight as real pages. | `app-sidebar.tsx:134-141` | Move it into the user menu as "Brand settings (soon)", disabled, until it exists. |
| S6 | **Mixed "brand" and "project" vocabulary.** The switcher says "Your brands / + New brand" (`app-sidebar.tsx:94,104`). `/projects` says "Your projects / Create project" (`create-project-form.tsx:23,43`, `projects.png`). | copy | Use **Brand** everywhere in the UI. Keep `project` in code and the database. |
| S7 | **The brand switcher is not keyboard-fast and shows no state.** It uses a `⇅` text glyph (`app-sidebar.tsx:88`), puts "Current" as a text label, and has no shortcut. Switching to a brand always lands on `/home`, even when you were on `/plan`. | `app-sidebar.tsx:77-106` | Use a Lucide `ChevronsUpDown` and a check mark on the current brand. Number the brands ⌘1–⌘3 as `Kbd` hints. **Keep the current page segment when you switch.** |
| S8 | **Hand-drawn SVG icons** even though `lucide-react` is installed and every Shadcn part already uses it. | `app-sidebar.tsx:29-45` | Use Lucide (`House`, `CalendarDays`, `Flag`, `Brain`, `ListTree`, `Send`, `Settings`) so stroke weights match. |
| S9 | **Nav items have no counts.** Home shows "0 waiting for review" in its chips, but the nav never tells you that something needs you. | `app-sidebar.tsx:116-126` | Add a `SidebarMenuBadge` with a count only where action is needed: Plan (in review), Brand brain (proposed rules). Hide it at 0 so the sidebar stays quiet. |
| S10 | **Two "All brands" routes.** The user menu has "All brands" and the switcher has "+ New brand", and both open `/projects`. | `app-sidebar.tsx:104,157` | The switcher holds brand actions. The user menu holds the account and sign-out. |

### Density and rhythm

- `PageBody` is `p-5 md:p-7` with `gap-6` (`page-header.tsx:32`). On the editor at 1280px, a 32px heading, the chips and the notes card push the work below the first third of the screen (`item-editor.png`). Use **24px page padding and a 20px section gap**, and hold H1 to 24px everywhere. The 32px greeting on Home (`home/page.tsx:141`) is the one exception.
- `PageHeader` (`page-header.tsx:11-17`) puts its actions in `flex gap-2` with no wrap, and nothing stays in place when you scroll. Once the top bar from S3 exists, the header holds only the title and description, and the primary action lives in the top bar.

### Mobile (375px, `m-home.png`, `m-item.png`)

- **M1: horizontal overflow on Home.** The cards render about 640px wide inside a 375px inset, and the page scrolls sideways. The likely cause is `grid grid-cols-7 gap-2` in the week strip (`home/page.tsx:250`): seven cells with text cannot shrink. Fix: below `sm`, either use `grid-cols-7` with dots only (no titles) or switch to a horizontally scrolling strip with snap. Add `min-w-0` to the grid's parent. **Check this in the browser.**
- **M2: the mobile bar is too thin.** It holds only the trigger and the brand name (`layout.tsx:15-18`). There is no page title, no primary action and no search. Use the same `AppTopbar`, with a compact brand avatar, the page name, ⌘K as an icon, and the primary action as an icon button.
- **M3: the editor title is cut off.** The title is a single-line `Input` (`item-editor.tsx:142`), so long Uzbek titles get clipped ("Bugun juma: UzTech UK uchrash…" in `m-item.png`). Replace it with the auto-growing `InlineEdit` described in §3.
- **M4: the user card floats away from the sidebar.** At 375px it appears as an "N" floating over the content in `m-home.png`. That is actually the Next.js dev indicator, not our UI. Ignore it, but confirm in a production build.
- **M5: Sheet-based nav is fine** (`sidebar.tsx:182`, opens on `⌘B`). Add `setOpenMobile(false)` when a route changes so the sheet closes after a tap.

### Consistency bug found on the way

**Time has three different meanings:**
- Home uses `brandNow()`, which is UTC+5 (`lib/dates.ts:5`).
- Campaigns store wall-clock time with a fake `Z` (`campaigns/actions.ts:36`).
- The editor's `datetime-local` converts with the **browser's** timezone (`item-editor.tsx:268,273`).

A user in London who schedules "10:00" gets 10:00 London, while the app shows Tashkent elsewhere.

**Fix:** the new `DateTimePicker` already converts with the brand offset (`date-time-picker.tsx:12`). Move `brandDateTimeToIso` and `brandTodayIso` into `src/lib/dates.ts`, the one source of truth. `date-picker.tsx:23` currently duplicates `brandToday()`. Then migrate campaigns to store a real instant.

---

## 2. Native control and hover inventory

### Native `<select>`: 9 instances, 6 files

| File:line | Field | Replace with |
|---|---|---|
| `projects/create-project-form.tsx:29` | Brand type | `SelectField` with a description per type |
| `plan/plan-view.tsx:128` | Rubric for a new post | `SelectField` with colour dots from `RUBRIC_COLOR_STYLES`, plus "No rubric" |
| `rubrics/rubrics-view.tsx:129` | Goal | `SelectField` (`GOAL_LABELS`) |
| `rubrics/rubrics-view.tsx:135` | Format | `SelectField` (`FORMAT_LABELS`) |
| `rubrics/rubrics-view.tsx:141` | Channel | `SelectField` with a platform icon, plus "Any channel" |
| `brain/rules-list.tsx:90` | Rule kind | `SegmentedControl` (Never · Always · Style): only three options, so show them all |
| `campaigns/campaigns-view.tsx:187` | Campaign type | `SegmentedControl`. **Its options are hardcoded** (`:188-190`). Add `CAMPAIGN_TYPE_LABELS: Record<Enums["campaign_type"], string>` to `lib/constants.ts` like the other enums. |
| `channels/channels-view.tsx:115` | Platform | `SelectField` with a platform icon and a "Publishes / Copy-ready" description (`PLATFORMS[*].publishes`) |
| `channels/channels-view.tsx:133` | Language | `SegmentedControl` (UZ · EN · …) from `LANGUAGE_LABELS` |

### Native date and time inputs: 4 instances

| File:line | Replace with |
|---|---|
| `plan/plan-view.tsx:136` `type="date"` (shows `dd/mm/yyyy` on screen) | `DatePicker` with presets |
| `campaigns/campaigns-view.tsx:200` `type="date"` | `DatePicker` (required, not clearable) |
| `campaigns/campaigns-view.tsx:195` `type="time"` | the time `SelectField` from `DateTimePicker` (30-minute slots) |
| `items/[itemId]/item-editor.tsx:268` `type="datetime-local"` | `DateTimePicker` with slot chips (§3) |

### Native checkboxes and radios (inconsistent look, browser `accent-color`)

| File:line | Replace with |
|---|---|
| `plan/plan-view.tsx:91`, `campaigns/campaigns-view.tsx:62` (pick AI suggestions) | Shadcn `Checkbox` (already in `ui/checkbox.tsx`) or a selectable row |
| `brain/brand-profile-form.tsx:75` (content languages) | `ToggleGroup` with multiple selection |
| `items/[itemId]/item-editor.tsx:326` (production checks) | `Checkbox`, autosaved with a toast on error |
| `rubrics/rubrics-view.tsx:160` (colour swatches) | Keep it as custom radios, but add `peer-focus-visible:ring-offset-2`. It works already. |

### Hover and focus styles that hide, fade or make state ambiguous

| File:line | What happens | Fix |
|---|---|---|
| `home/page.tsx:202` `hover:opacity-80` | the whole queue row fades on hover | `hover:bg-muted/60` on the row, title gets `group-hover:underline` |
| `ui/badge.tsx:17` outline `[a]:hover:text-muted-foreground` | a linked badge's text turns **grey** on hover | `[a]:hover:bg-muted` only, and keep the text colour |
| `ui/badge.tsx:19` ghost `hover:text-muted-foreground` | same fade | same fix |
| `ui/sidebar.tsx:569` `SidebarMenuAction showOnHover` → `md:opacity-0` | actions are invisible until hover (not used yet) | **Ban** `showOnHover`. Actions are always visible at `text-muted-foreground`. |
| `ui/button.tsx:16` ghost `hover:bg-muted` (`#efedea`) | on the frame (`#efeeea`) the hover is **invisible**, and on panel/card it barely shows. Ghost "Delete/Remove" buttons (`rubrics-view.tsx:48`, `rules-list.tsx:23`, `campaigns-view.tsx:114`, `channels-view.tsx:67`, `item-editor.tsx:282`, `projects/page.tsx:21`) give no feedback | ghost hover becomes `hover:bg-black/[0.05]`, which shows on every surface. Destructive ghost actions become an icon button with a red hover tint (`hover:bg-destructive/10 hover:text-destructive`). |
| `ui/button.tsx:12` outline: `bg-background` `#f6f5f2` on panel `#f8f7f5` | outline buttons look recessed, not raised | rest `bg-card`, hover `bg-muted` |
| `ui/sidebar.tsx:482` + `globals.css:90` | hover equals active (S1) | see S1 |
| `ui/tabs.tsx:60` inactive `text-foreground/60` | inactive tabs read as disabled (`plan-board.png` "Calendar") | `text-muted-foreground` (`#6b6a66`, about 5.3:1 on panel), `hover:text-foreground` |
| `ui/dropdown-menu.tsx:90,115,161,203`, `ui/select.tsx:119` `focus:bg-accent` (`#efedea` on white) | the highlighted item is faint: about a 1.1:1 surface difference | add `--accent: #ebe9e4` or set `focus:bg-black/[0.05]` in the menu items |
| `projects/page.tsx:59` `hover:bg-muted/50` on a white card | the card goes grey and loses its edge | `hover:border-foreground/25 hover:shadow-sm` (the pattern Plan cards already use, `plan-view.tsx:45`) |
| `rubrics-view.tsx:42`, `rules-list.tsx:17,39` `pending && "opacity-50"` | the row fades while saving, and then vanishes when deleted | optimistic removal plus an **Undo** toast (§5). No fading. |

**Rule:** hover only ever **adds**: a background tint, a border or an underline. It never lowers opacity, never turns text grey and never hides anything.

---

## 3. Shared component kit

Install with `npx shadcn@latest add <name>` (the project uses npm; `components.json` sets `style: base-nova`). Already present: button, badge, card, checkbox, dialog, dropdown-menu, input, label, popover, scroll-area, select, separator, sheet, sidebar, skeleton, sonner, tabs, textarea, tooltip, **calendar, command, input-group**.

**Add:** `kbd`, `empty`, `toggle-group`, `combobox`, `alert-dialog`, `field`. Each one has a Base UI page: https://ui.shadcn.com/docs/components/base/kbd, …/empty, …/combobox. Date pickers are compositions, not a package: Popover + Calendar (https://ui.shadcn.com/docs/components/base/date-picker).

All of these live in `src/components/app/controls/`, and every page imports from there instead of reaching for `ui/*` directly.

### 3.1 `SelectField` (exists, finish it)
- **Built on:** Base UI Select through `ui/select.tsx`.
- **API:** `options: {value, label, dotClassName?, description?, icon?}[]`, `name`, `id`, `value | defaultValue`, `onValueChange`, `placeholder`, `disabled`, `aria-label`, `size?: "sm" | "default"`.
- **Look:** 40px trigger, `bg-card`, border goes to `foreground/25` on hover, chevron icon. Items are 36px, or 48px with a description, with a colour dot or icon, a check mark on the selected item and a description in muted 12px.
- **States:** placeholder (muted), open (`aria-expanded` ring), disabled at 50%, invalid (`aria-invalid` red ring).
- **Keyboard:** Space or Enter opens. Arrows move, and type-ahead works. Enter selects and Esc closes.
- **Note:** `alignItemWithTrigger={false}` (already set) keeps the popup under the trigger, not on top of it.
- **Used in:** every row in §2 with more than three options.

### 3.2 `SegmentedControl` (new, wraps `toggle-group`)
- **API:** `options: {value, label, icon?}[]`, `value`, `onValueChange`, `name` (a hidden input), `multiple?`.
- **Look:** a pill track in `bg-muted`. The selected segment is white with a shadow.
- **Used for:** fields with three or fewer options (rule kind, campaign type, language). It saves a click compared with a dropdown.

### 3.3 `Combobox` (Shadcn `combobox`, on Base UI Combobox)
- **API (from the Shadcn base docs):** `items`, `itemToStringValue`, `value`, `onValueChange`, `multiple`, `showClear`, `autoHighlight`, plus `ComboboxChips` for multi-select.
- **Keyboard:** typing filters. ArrowDown and ArrowUp loop through the input and the list. Enter picks, Esc closes, and in multi mode Backspace removes the last chip (https://base-ui.com/react/components/combobox).
- **Used for:** searchable lists. These are the rubric picker once there are more than 7 rubrics, the channel picker on items, "Link to campaign" in the editor, and later the tags and reviewer pickers. Use `SelectField` below 8 options.

### 3.4 `DatePicker` (exists, finish it)
- **API:** `value | defaultValue` (`YYYY-MM-DD` in brand time), `onChange`, `name`, `required`, `clearable`, `placeholder`, `aria-label`, plus a new prop `presets?: ("today" | "tomorrow" | "nextMonday" | "nextWeek")[]`.
- **Look:** an outline trigger with a calendar icon and "Sat 19 Dec". The popover has a preset chip row above a calendar with Monday as the first day, and today is ringed in `--brand`.
- **Keyboard:** Enter or Space opens. Arrows move by day, PageUp and PageDown by month, Enter picks and Esc closes. The preset chips get number keys **1–4** while the popover is open.
- **Fix before shipping:**
  - The clear "×" is a `span role="button" tabIndex={-1}` inside a `<button>` (`date-picker.tsx:82-93`). That nests interactive elements and cannot be reached by keyboard. Make it a sibling `Button size="icon-xs"` inside an `InputGroup`.
  - The preset labels are written out twice (`:56-62` and `:117`). Keep one list.

### 3.5 `DateTimePicker` (exists, extend it)
- **API:** `defaultDate`, `defaultTime`, `onChange(isoUtc | null)`, plus `slots?: string[]` (default `["09:00", "12:00", "18:00", "21:00"]`) and `minLeadMinutes = 1` (mirrors the check in `schedulePost`, `actions.ts:304`).
- **Look:** a DatePicker and a time Select (30-minute steps), with **slot chips** under them ("9:00 · 12:00 · 18:00 · 21:00"), a "Tashkent" suffix, and a muted line underneath: "Goes out Sun 20 Dec, 18:00 Tashkent".
- **Later:** slot defaults come from the rubric cadence once that exists in the schema. Do not invent them in the client.

### 3.6 `EmptyState` (replace `page-header.tsx:21` with Shadcn `empty`)
- **API:** `icon`, `title`, `description`, `action?`, `secondaryAction?` (for example "Let AI suggest"), `variant?: "page" | "inline"`.
- **Look:** a dashed panel with one Lucide icon on a `--brand-soft` tile (keep the tile fan from `dashboard-concepts.md` §10 as an option). The title is 16px and the description one line.
- **Copy:** take it from `dashboard-concepts.md` §10. Every empty state has exactly one primary action.

### 3.7 `InlineEdit` (new, small)
- **API:** `value`, `onSave(next) => Promise<{error?}>`, `as?: "h1" | "p"`, `multiline?`, `maxLength`, `placeholder`.
- **Look:** at rest it is plain text with a hover background `bg-black/[0.04]` and a pencil icon that is **always present** at 40% opacity. Editing uses an auto-growing textarea with the same font.
- **Keyboard:** Enter saves (⌘Enter when multiline), Esc reverts, and blur saves. A failed save restores the old value and shows a toast.
- **Used for:** the editor title (fixes M3), rubric names, campaign names and rule text.

### 3.8 `ConfirmAction` versus `UndoToast`
- **Reversible deletes** (rubric, rule, campaign, channel, suggestion): delete optimistically, then `toast("Rubric deleted", { action: { label: "Undo", onClick } , duration: 6000 })`. Sonner's `action` closes the toast and runs the handler (https://sonner.emilkowal.ski/toast). Undo needs a restore path in the database: either a soft delete or re-inserting the same row. **Schema first:** if the tables have no `deleted_at`, add it rather than faking undo on the client.
- **Irreversible actions** (Publish now, delete a brand): use `alert-dialog` with the verb on the button ("Publish to @UzTechUK").

### 3.9 `Kbd` / `KbdGroup` (Shadcn `kbd`)
- Show the shortcut beside menu items, on the main CTA's tooltip and in palette rows, at 11px in a muted keycap.
- **Never** put shortcut hints in the page body. They belong in tooltips, menus and the palette.

### 3.10 `Toaster` (exists, `app/layout.tsx:31`)
- **Not one `toast()` call exists in `src/` today.** Feedback is either inline text (`item-editor.tsx:285` `message`) or nothing.
- Place the toaster `bottom-right` on desktop and `top-center` on mobile, with `closeButton` and `richColors` off (calm).
- Remove the `next-themes` `useTheme` dependency (`sonner.tsx:8`). There is no ThemeProvider, so it always falls back to "system", which can render a **dark toast on a light app** on dark-mode Macs. Pass `theme="light"`.

### 3.11 Skeletons
- Each route already has a `Suspense` skeleton (`*/page.tsx`). The convention:
  - skeletons copy the final layout's boxes (same card radius and heights);
  - **no spinner for page loads**;
  - spinners only inside buttons.
- AI work uses the step list ("Reading brand brain ✓ · Writing…") from `dashboard-concepts.md` §4, not a skeleton.

---

## 4. ⌘K command palette and keyboard map

### Palette

- **Built on:** `CommandDialog` from `ui/command.tsx` (cmdk 1.1.1, already installed).
- **Mount:** one `<CommandPalette>` in `projects/[projectId]/layout.tsx`, fed with `shell` (brand list) plus a server action `searchItems(projectId, q)`. The palette pattern follows Linear's command menu, where every action is reachable by name in a few keystrokes (https://linear.app/changelog/2019-12-18-new-command-menu).

**Opening**
- ⌘K or Ctrl+K anywhere.
- `/` focuses search when the focus is not in a text field.
- The top-bar "Search ⌘K" button opens it too.

**Groups, in order**
1. **Actions** (current brand): New post `C` · Plan the month with AI · Write drafts for this post (editor only) · Approve `A` (editor, in review) · Schedule… · Copy post text.
2. **Go to**: Home `G H` · Plan `G P` · Campaigns `G C` · Brand brain `G B` · Rubrics `G R` · Channels `G T`.
3. **Posts**: live search on `content_items.title`, debounced 150ms, top 8. Each row shows a status pill, a rubric dot and the planned date. Enter opens the editor.
4. **Switch brand**: every brand with ⌘1…⌘3 hints. Enter keeps the current page segment (S7).
5. **Account**: Sign out.

**Behaviour**
- An empty query shows Actions and Go to, plus "Recent posts" (the last 5 opened, kept in `localStorage`).
- Selected row: `bg-black/[0.05]` with a 2px `--brand` left bar (Notion Calendar, `product-dashboards.md` §9). The shortcut sits right-aligned in `Kbd`.
- **Nested pages:** "Schedule…" pushes a sub-page with the slot chips, and Backspace on an empty input goes back.
- Esc closes and focus returns to where it came from.

### Keyboard map

Shortcuts do not fire while the focus is in an input, textarea or `contenteditable` field, except ⌘ combos and Esc. `?` opens a "Keyboard shortcuts" dialog (Linear does the same: https://linear.app/changelog/2021-03-25-keyboard-shortcuts-help).

| Scope | Keys | Action |
|---|---|---|
| Global | ⌘K | palette |
| | `/` | search posts |
| | `C` | new post (quick-create dialog: title, rubric, date) |
| | `G` then `H/P/C/B/R/T` | go to page |
| | ⌘1–⌘3 | switch brand |
| | ⌘B | toggle sidebar (built in, `sidebar.tsx:33`) |
| | `?` | shortcut help |
| Lists (Home queue, Plan list, approvals) | `J/K` or ↑/↓ | move |
| | Enter | open |
| | `A` | approve |
| | `E` | edit |
| Editor | `1/2/3` | pick draft option |
| | ⌘Enter | primary step action (Write drafts → Send to review → Approve) |
| | ⌘S | save now |
| | Esc | back to Plan, with a prompt only if changes are unsaved |
| Plan | `←/→` | previous or next month |
| | `B` / `L` | board or calendar view |
| | `T` | jump to today |
| Popovers | 1–4 | date presets |
| | Enter / Esc | pick / close |

Implement the map as **one** `useHotkeys` registry in `src/lib/shortcuts.ts`. It is the single source of truth: the `?` dialog and the `Kbd` hints read from it, so labels never drift.

---

## 5. Global conventions (keeping it calm and fast)

**Attention budget**
- One primary (black) button per view.
- Orange only for "today / now / AI noticed something" (`dashboard-concepts.md` judgement calls).
- Counts appear only when non-zero and only where the user can act.
- No modals for success. A toast or an inline state change is enough.

**Spacing and density**
- 4px grid. Page padding 24, section gap 20, card padding 16.
- Row height 40, or 56 for two-line rows (Linear-like, `product-dashboards.md` §9).
- Controls are 40px, and 32px (`sm`) inside cards and toolbars.
- Text sizes: body 14, meta 12, H1 24.

**Motion**
- 120–180ms, `ease-out` in and `ease-in` out.
- Popovers fade and scale from 0.98. Sheets slide in 200ms.
- Everything goes behind `motion-safe:`. No bounce, no confetti, no motion on hover beyond a colour change.
- The one exception is the drag "lift" on Plan cards.

**Feedback ladder**
1. **Instant local change (optimistic)** for toggles, status moves, checklist ticks, approvals and deletes. Use React 19 `useOptimistic` inside the existing `useTransition` calls (`approve-button.tsx:8`, `rubrics-view.tsx:40`).
2. **Silent success**: no toast when the change can be seen on screen (a checkbox ticked).
3. **Toast** for something that happened out of view or can be undone: "Scheduled for Sun 18:00", "Rule removed · Undo", "Published · View".
4. **Inline error** next to the field for validation (Zod messages, already returned as `state.error`).
5. **Error toast** with "Retry" for server or network failure. Roll back the optimistic change. Never swallow the error. Keep the server message, but map database or RLS errors to plain words.

**Pending states**
- The button keeps its width and swaps its label for a spinner plus a verb ("Saving…"), as already done.
- Other controls on the row stay usable. **Never fade the whole row** (see §2).

**AI actions**
- Label with the verb and the count ("Write 3 drafts").
- While running, show a step list and elapsed time, with Cancel available.
- On failure, show "Couldn't reach the AI. Your notes are saved." and Retry.
- At the daily cap (`lib/ai/client.ts`), show the remaining count before the user clicks ("12 AI actions left today") instead of failing afterwards.

**Autosave**
- Editor text autosaves 800ms after the user stops typing, with a quiet "Saved" or "Saving…" next to the title.
- No Save button for single fields. Forms with several fields keep an explicit Save.

**Copy**
- Sentence case, verbs on buttons, dates as "Sat 19 Dec" (`formatDay`), times as 24h with "Tashkent".

**Accessibility**
- Every icon-only button has an `aria-label` and a Tooltip.
- Focus rings stay visible (`ring-ring/50`, 3px). Do not remove `outline` on custom triggers.
- Status is never shown by colour alone: it keeps its glyph.

---

## 6. Acceptance checklist

**Controls**
- [ ] `grep -rn "<select" src/app` returns nothing.
- [ ] `grep -rnE 'type="(date|time|datetime-local)"' src/app` returns nothing.
- [ ] `grep -rnE "hover:opacity|group-hover:opacity|showOnHover|hover:text-muted" src` returns nothing.
- [ ] `grep -rn 'type="checkbox"' src/app` returns nothing (Shadcn Checkbox or ToggleGroup instead).
- [ ] Campaign type labels come from `CAMPAIGN_TYPE_LABELS` in `lib/constants.ts`.
- [ ] Every date and time conversion goes through `src/lib/dates.ts`. Scheduling "18:00" from a non-Tashkent browser stores `13:00Z`.

**Shell**
- [ ] Sidebar hover is visibly different from active, on both desktop and in the mobile sheet.
- [ ] The top bar shows the breadcrumb, Search ⌘K and the page's primary action on every project page, at both 1280 and 375 widths.
- [ ] Switching brand from `/plan` lands on the other brand's `/plan`.
- [ ] "Brand" is the only user-facing term (no "project").
- [ ] At 375px no page scrolls horizontally, Home included (M1). The editor title wraps.
- [ ] The mobile sheet closes after a navigation.

**Kit**
- [ ] `kbd`, `empty`, `toggle-group`, `combobox`, `alert-dialog` and `field` are added with `npx shadcn@latest add`.
- [ ] `SelectField`, `SegmentedControl`, `Combobox`, `DatePicker` (presets, keyboard clear), `DateTimePicker` (slots, brand time), `EmptyState`, `InlineEdit` and `CommandPalette` live in `src/components/app/controls/`.
- [ ] Every control can be operated with the keyboard alone: open, move, pick, close, and focus returns to the trigger.

**Feedback**
- [ ] Every delete is optimistic, with a 6-second Undo toast, and Undo restores the row from the database.
- [ ] Publish and brand delete use an AlertDialog.
- [ ] No row fades while pending.
- [ ] The toaster is forced to the light theme.
- [ ] Server errors show a toast with Retry and roll back the optimistic state.

**Palette and keys**
- [ ] ⌘K opens the palette from every project page. Searching a post title and pressing Enter opens it. ⌘1–⌘3 switch brand.
- [ ] `C` opens quick-create, `G P` goes to Plan, and `?` lists every shortcut from `lib/shortcuts.ts`.
- [ ] No shortcut fires while typing in an input.

**Verification** (per `~/.claude/rules/browser-testing.md`)
- [ ] Each page is opened at 1280×720 and 375×812. Console is clean. Every changed control is clicked through.
- [ ] Screenshots are compared with `scratchpad/ux-shots/`.

---

## Sources

- Shadcn Base UI components: https://ui.shadcn.com/docs/components/base/combobox · https://ui.shadcn.com/docs/components/base/date-picker · https://ui.shadcn.com/docs/components/base/kbd · https://ui.shadcn.com/docs/components/base/empty
- Base UI Combobox: https://base-ui.com/react/components/combobox
- Sonner toast API: https://sonner.emilkowal.ski/toast
- Linear command menu: https://linear.app/changelog/2019-12-18-new-command-menu
- Linear shortcut help (`?`): https://linear.app/changelog/2021-03-25-keyboard-shortcuts-help
- In-repo research: `docs/research/design/product-dashboards.md` §9 (Notion Calendar ⌘K, density), `docs/research/design/dashboard-concepts.md` §4, §10 and judgement calls
- Not verified in this pass: I could not open Linear's full shortcut docs (the old docs URL returns 404). The `G`-chord letters above are Postbrain's own choice, not a copy of Linear's.
