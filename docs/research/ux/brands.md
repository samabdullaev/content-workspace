# UX review: All brands (`/projects`)

Sat 19 Dec 2026. Scope: `src/app/(app)/projects/page.tsx`, `create-project-form.tsx`, `actions.ts`, and the brand switcher in `src/components/app/app-sidebar.tsx`. This review builds on `design/design-direction.md` (Studio Pro tokens) and on the Home spec in `research/design/dashboard-concepts.md` §1 and `product-dashboards.md` §1, and does not repeat them. Screenshots reviewed: `ux-shots/projects.png` and `m-projects.png`.

## 1. The user's job on this page

**Who:** a founder who runs 1–3 brands themselves, for example a personal brand, a startup and a community (`mvp-spec.md` §3).

**Job:** "Tell me where my content needs me today, across all my brands, and let me act or jump in within one click." Two smaller jobs sit beside it: dropping an idea into the right brand before it is forgotten, and, rarely, creating a brand.

**How often:** this is the landing page after login (`login/actions.ts:23,60`) and the "All brands" target from the sidebar. In practice it is opened at the start of every work session and whenever the user switches context between brands. That makes it a daily page, not a settings page. Today it is built like a settings page.

**First 3 seconds.** The user needs three answers:
1. Is anything due or waiting, and in which brand? One summary line.
2. What is the next post for each brand? One line per brand.
3. Where do I type a new idea? A visible input.

## 2. Current problems

| # | Problem | Where |
|---|---|---|
| P1 | **Naming is inconsistent.** The page says "Your projects" and "Create project", while the sidebar says "All brands" and "+ New brand". | `page.tsx:17,27` · `create-project-form.tsx:24,43` · `app-sidebar.tsx:104,157` |
| P2 | **The rarest action takes the best spot.** A permanent create form sits above the brand list. A user creates a brand maybe three times ever but visits daily. | `page.tsx:33` |
| P3 | **Native `<select>`** for brand type. The owner asked explicitly for custom dropdowns. Its default is also silently "startup". | `create-project-form.tsx:29-40,32` |
| P4 | **Cards are dead.** The query fetches only `id, name, type`, so a card shows a name and a type badge. Nothing shows what is due, next or waiting. | `page.tsx:44-47,57-67` |
| P5 | **Weak hover and focus.** Hover is only `hover:bg-muted/50`, there is no focus-visible ring and no keyboard path. | `page.tsx:59` |
| P6 | **No app shell.** The page has a logo, a bare "Sign out", and no user identity or brand navigation. It feels like a different product from the rest of the app. | `page.tsx:16-25` |
| P7 | **The layout looks empty with 1 brand.** `max-w-5xl` plus a 2-column grid leaves one card in the left half and about 70% of the viewport empty (desktop screenshot). | `page.tsx:15,56` |
| P8 | **The empty state is a grey sentence** ("Create your first one above"), even though this is the first-run moment. | `page.tsx:51-53` |
| P9 | **One error kills the page.** A single failed query throws, and the skeleton (two grey boxes) does not match the final layout. | `page.tsx:49,73-79` |
| P10 | **Raw Postgres error text is shown to the user.** | `actions.ts:33` |
| P11 | **"+ New brand" in the switcher only navigates to `/projects`.** It does not open a create flow, so the user lands on a form and has to find it. | `app-sidebar.tsx:104` |
| P12 | **The switcher can't tell brands apart.** Every brand gets the same orange gradient tile (`:81`) and the same grey tile in the menu (`:97`). "Current" is shown as text, not a check (`:99`), and the trigger icon is a text glyph "⇅" (`:88`). | `app-sidebar.tsx:81,88,97,99` |
| P13 | **"All brands" is buried** in the user menu at the bottom of the sidebar, not in the switcher. | `app-sidebar.tsx:157` |
| P14 | **The mobile form pushes the list down.** At 375px the form takes three full-width rows (name, type, button) before any brand appears. | `m-projects.png` |
| P15 | **Brand-status logic would be duplicated.** Home computes due-today, month coverage and setup steps inline. All brands needs exactly the same numbers. | `[projectId]/home/page.tsx:96-123` |
| P16 | **Bug found while reading:** Home's month target sums `per_month` over **all** rubrics, including `active = false`, so coverage is understated. | `home/page.tsx:72,104` |
| P17 | **Capture would offer brands the user can't write to.** Reviewers can see a project but cannot insert items (`content_items_insert` uses `can_edit_project`). Any capture picker must filter by role, and today's page never reads `project_members.role`. | `init.sql` policies |

## 3. References

| # | Product | URL | What to borrow |
|---|---|---|---|
| R1 | Slack workspace switching | https://slack.com/help/articles/201374536 | **⌘/Ctrl + number** jumps to workspace N. The number shows on hover over the workspace icon. Ctrl+Tab cycles workspaces. Borrow numbered brands with the digit visible as a key chip (always visible, not only on hover). |
| R2 | Arc Spaces | https://resources.arc.net/hc/en-us/articles/20595231349911-Keyboard-Shortcuts | Ctrl+1…N focuses Space N, and each Space has its own colour/theme (https://resources.arc.net/hc/en-us/articles/19228064149143). Borrow a **colour per brand**, so a row in a mixed list is recognisable without reading. |
| R3 | Todoist Quick Add | https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz | `Q` opens Quick Add, and typing `#Project` picks the project without leaving the text field. Borrow **one capture input with `#brand`** autocomplete. |
| R4 | Things Quick Entry | https://culturedcode.com/things/support/articles/2249437/ | A global capture window that files straight into a list. Borrow the idea that capture is separate from organising: save first, sort later. |
| R5 | Buffer browser extension / Ideas | https://support.buffer.com/articles/buffer-browser-extension-HysfY1nH9E | "Create ideas to flesh out later". An idea is a cheap object, not a post. Borrow the **idea-status item with raw text** as the capture result. |
| R6 | Buffer Streaks | https://support.buffer.com/articles/understanding-streaks-in-buffer-oKzY1CULXk | **Weekly**, forgiving consistency. Borrow an 8-week consistency strip per brand, with no daily guilt. |
| R7 | Notion Home | https://www.notion.com/help/home-and-my-tasks | A Home made of sections (Recents, Upcoming events) that can be shown or hidden. Borrow a calm, sectioned overview with "Coming up" across brands. |
| R8 | Vercel dashboard | https://vercel.com/changelog/a-new-dashboard-overview-is-now-available · https://vercel.com/changelog/favorite-teams-and-projects-to-appear-in-your-dashboard | The project overview shows **what is live per project** plus search, and favourites float to the overview. Borrow one live line per brand card ("Next post…") and pinning (later). |
| R9 | Typefully Social Sets | https://support.typefully.com/en/articles/8717684-accounts-faq | The account switcher sits in the sidebar, and **⌘K → type a set's name** switches. Borrow switching from ⌘K. |
| R10 | Linear Inbox / My issues | https://linear.app/docs/inbox | A reason line on each row and grouping with counts. Borrow this for the cross-brand "Needs you" list (`lib/item-reason.ts` already exists). |
| R11 | Planable workspaces | https://help.planable.io/en/articles/1351431-what-is-a-workspace | One workspace per brand, the same model as ours. Planable has **no cross-workspace overview**, so a "Today across brands" view is a real differentiator for Postbrain's 1–3-brand user. |

## 4. Redesigned spec

**Name:** "All brands" everywhere. The route stays `/projects`, and the code may keep the word "project".

**Principles:**
- **Act, don't admire.** Every number is a link that opens a filtered view.
- **Zero counts are not shown.** When nothing is due, the page says "All clear".
- **Orange (`--brand`) is used only for "today/overdue".**
- **Nothing on this page hides on hover.** Every action is visible at rest, and hover only adds a border or shadow.

### 4.1 Shell
Render `/projects` inside the same `SidebarProvider` shell as the brand pages, with a variant of `AppSidebar` where `project` is optional.
- **Sidebar contents:**
  - the switcher, whose trigger reads "All brands" with a grid icon;
  - a **Brands** group listing each brand: colour tile, name, digit chip `1`–`9`;
  - the user card, with Sign out in its menu.
- **Mobile:** the same `SidebarTrigger` header as brand pages (`[projectId]/layout.tsx:15-18`), reading "All brands".

### 4.2 Desktop layout (1280–1440, content max 1200px, 28px padding on `--panel`)

**Header**
- Eyebrow: the date from `brandNow()`.
- H1 "All brands" in Inter Tight 32/600.
- **Summary line**, built from the same helper as Home (see 4.7). For example: "3 posts need you today in 2 brands · 1 waiting for review". When nothing is due: "All clear today. Next post: Tue 22 Dec for Saydly."
- Right side: an outline **"+ New brand"** button that opens the Dialog in 4.5. No black CTA here; the capture bar is the primary action.

**Capture bar** (white card, 56px tall, full width, always visible)
- A `Textarea` that auto-grows from 1 to 4 lines. Placeholder: "Drop a raw idea, a link or a story… it lands as an idea in the brand you pick".
- **Brand picker:** a `Popover` + `Command` combobox (install `command`; it is not in `src/components/ui/`). Each row shows a colour tile, the name and the type. Only brands where the user's role is owner/editor are offered (P17).
  - Default brand: the last one used, stored in `localStorage` as a UI preference, not product data. Otherwise the first brand.
  - Typing `#` + letters in the textarea opens the same list inline (R3). ⏎ picks the brand and removes the `#token`.
- **Rubric chip** (optional): a `Select` with the chosen brand's active rubrics. Default "No rubric".
- **Save:** a black button with a `⏎` key chip. ⏎ saves, and ⇧⏎ adds a new line. The created item has:
  - `title` = first line, cut at 200 characters on a word boundary;
  - `raw_input` = the full text;
  - `status = 'idea'`, `source = 'team'`, `planned_for = null`;
  - `rubric_id` and `channel_id` derived as in `plan/actions.ts:createItem`.

  Refactor `createItem` to accept `raw_input` rather than writing a second insert path.
- **After saving:** the input clears and keeps focus. A Sonner toast reads "Idea saved to UzTech", with **Open** (goes to `/projects/{id}/items/{itemId}`) and **Undo** (deletes the item, available for 6 seconds).
- **Errors:** inline under the bar, in plain words ("Couldn't save. Check your connection and try again."). The typed text is never lost.
- **Keyboard:** `C` focuses the bar from anywhere on the page, but only when no input is focused.

**Needs you** (left column, 2/3 width; white card, 20px padding)
- **What it contains:** every open item across all brands where any of these is true:
  - `planned_for ≤ today`;
  - `status = 'in_review'`;
  - `status = 'approved'` and not scheduled.
- **Sort order:** overdue, then today, then in review, then approved.
- **Grouping:** by brand, with a sticky brand header (colour tile, name, count). Each brand shows 3 rows, then "+N more in UzTech →", which links to that brand's Plan.
- **Row** (64px, two lines, as on Linear):
  - the date ("Today" / "18 Dec" in `text-brand-ink` when overdue);
  - the rubric pill and the title;
  - the reason line from `itemReason()`;
  - the status pill;
  - **one verb button**, always visible: Write drafts / Finish / Review / Publish, using the same `verb()` as Home (move it to `lib/`).
  - In-review rows also show a black **Approve** button (the existing `ApproveButton`), only if the user's role allows it.
- **Hover:** the row gets `bg-panel`. Nothing appears or disappears. The whole title area is a link, and the buttons are separate targets.
- **Empty state:** a hatched panel, 120px tall: "Nothing needs you today. Enjoy the quiet." plus a secondary link "Plan next week →" to the brand with the fewest planned posts this week.

**Brand cards** (below Needs you; a grid of `repeat(auto-fill, minmax(320px, 1fr))`, so 1 brand → 1 card plus a dashed "+ Add a brand" card, not half a screen)
- **Card** (white, `rounded-2xl`, 20px padding), top to bottom:
  1. Header: a 36px colour tile with the initial, the name (16/600), the type in muted text, and on the right a digit chip `1`. A visible `⋯` `DropdownMenu` (Open Home, Plan, Brand brain, Channels, Settings).
  2. **Next post:** "Tue 22 Dec · 10:00 · Scheduled" with the rubric pill, or "No post planned. **Plan with AI →**".
  3. **Count chips** (Home's `Chip` style), shown only when non-zero: `2 due` (brand tone), `1 in review`, `9 ideas`.
  4. **Month coverage:** "6 of 12 planned this month". A 6px segmented bar (published ink · ready grey · in progress hatched), the same rule as Home after the P16 fix.
  5. **Consistency:** 8 small squares, one per week (oldest on the left). A square is filled ink when at least one item has `published_at` in that week, and hatched otherwise. Caption: "Posted 5 of the last 8 weeks · last post 3 days ago". A `Tooltip` per square gives the week's dates and count.
  6. **Setup row,** only while setup is incomplete: "Setup 4 of 6 · Next: Connect Telegram →". It uses Home's steps, moved to `lib/`.
- **Interaction:** the whole card links to `/projects/{id}/home`. On hover, the border goes to `foreground/25` and the shadow rises by 1 step. Focus-visible gets a 2px ring. The `⋯` menu and chip links stop propagation.

**Right column** (1/3 width)
- **This week:** a 7-day strip. Each day shows a stack of coloured dots, one per item and coloured by brand. Today has the orange circle (as on Home). A `Tooltip` lists "UzTech · Meetup recap". Clicking a day opens a `Popover` listing that day's items as links. Empty days are hatched.
- **Coming up:** upcoming `campaigns` across brands (`starts_at ≥ today`, limit 4). Each shows a date tile and "UzTech · January meetup · in 20 days".
- **Rules to review:** the count of `brand_rules.status = 'proposed'` per brand. Each brand row links to `/brain`. Hide the section when the count is 0.
- **Learned this week:** active `source = 'edit'` rules from the last 7 days, max 3, each with a brand tile.

**Loading:** each section has its own `Suspense` and a skeleton with the final shape: 1 capture bar, 4 rows, 2 or 3 cards, and the right-column blocks.

**Error:** each section has its own error boundary showing "Couldn't load this section. **Retry**", which calls `router.refresh()`. The other sections keep working.

### 4.3 Mobile (375)
- **Order:**
  1. Header: date, H1, summary line.
  2. Capture bar: textarea on top, brand chip and Save on one row below. The brand chip opens the same Command list, in a bottom `Sheet`.
  3. Needs you: rows stack. Title on two lines, then the reason line, then the pill and verb button left-aligned. 44px minimum tap targets.
  4. Brand cards: one column, the compact variant with header, next post, chips and consistency strip. Coverage moves into a single text line.
  5. This week: a horizontal scroll strip of 7 × 64px tiles.
  6. Coming up, then Rules.
- **"+ New brand"** becomes an icon button (`Plus`, `aria-label="New brand"`) in the header.

### 4.4 Keyboard (shown in the UI as `kbd` chips, never hover-only)

| Key | Action |
|---|---|
| `C` | Focus the capture bar |
| `1`–`9` | Open brand N's Home (sidebar order) |
| `⌘K` / `Ctrl K` | Command palette: brands ("Go to UzTech"), "Capture idea", "New brand", "All brands" |
| `⌘B` | Toggle the sidebar (already in `sidebar.tsx:96-109`) |

Do not use ⌘/Ctrl+digit: browsers reserve it for tabs. Digits only fire when focus is not in an input.

### 4.5 Create brand (Dialog)
Opened from the "+ New brand" button, the dashed card, the switcher, and `/projects?new=1` (fixes P11).
- **Field 1:** Name `Input`, autofocused, max 80 characters. Placeholder "e.g. UzTech".
- **Field 2:** **Type as 4 radio cards** in a 2×2 grid. Each card has an icon, a label, and one line that shows which starter rubrics follow (`mvp-spec.md` §7.2):
  - Personal brand: "lessons, opinions, behind the scenes";
  - Startup: "build in public, launches, customer stories";
  - Community: "events, reminders, recaps";
  - Other.

  Use Base UI's Radio group (`npx shadcn add radio-group`). **No default selection.** Submit is disabled until a type is picked (fixes P3's silent default).
- **Footer:** "Cancel" and a black "Create and set up voice", which continues to `/brain` as today (`actions.ts:37`).
- **Errors:** plain messages. Map Postgres errors to "Couldn't create the brand. Try again." and log the raw text on the server (P10).

### 4.6 Brand switcher (`app-sidebar.tsx`)
- The trigger icon becomes Lucide `ChevronsUpDown` (P12).
- **Top item:** "All brands" with a `LayoutGrid` icon and the shortcut `G A` (P13).
- **Brands group:**
  - each row has its colour tile, name, a `Check` on the current brand, and the digit chip on the right;
  - a `Command` search input appears when there are more than 5 brands;
  - each row also shows a small count pill for "due today", from the `getBrandPulse` query; leave the pill out if that query is too costly for every page.
- **Bottom:** "+ New brand" opens the Dialog in place (`?new=1` on `/projects`, or the Dialog mounted in the shell).
- Keep "All brands" in the user menu too.

### 4.7 Data (single source of truth)
Add one server module, `src/lib/data/brand-pulse.ts`, used by **both** Home and All brands (fixes P15).

Parallel, RLS-limited queries: `projects`, own `project_members.role`, `content_items` (`is_suggestion=false`, `parent_id is null`, open or published in the last 56 days, with `draft_options(chosen)`), `rubrics` (incl. `active`), `channels`, `brand_profiles.onboarding_path`, proposed and recent edit `brand_rules`, upcoming `campaigns`. Derived once: `needsYou`, `nextPost`, `monthCoverage`, `weeklyConsistency(8)`, `setupSteps`, `verb`, `summaryLine`.

## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Cross-brand **Needs you** list with verb buttons and inline Approve | High | M | No |
| 2 | **Quick capture** into any brand (`#brand`, ⏎, Undo toast) | High | S–M | No: uses `content_items` (`raw_input`, `status='idea'`, `source='team'`) |
| 3 | **Brand pulse cards** (next post, chips, coverage, setup) + shared `brand-pulse.ts` + P16 fix | High | M | No |
| 4 | **Create brand Dialog** with radio-card type picker; remove the native select and the permanent form | High (owner ask) | S | No |
| 5 | **Switcher upgrade** (All brands on top, check, Lucide icon, Dialog, digit chips) | Med | S | No |
| 6 | **Per-brand colour** on tiles, dots and group headers | Med | S | **Yes:** `alter table projects add column color public.rubric_color not null default 'peach'`, editable in brand Settings. Reuses the product's fixed palette. Today every brand has the same tile, and a colour derived client-side from the name would be fake data. |
| 7 | **Weekly consistency strip** (8 weeks) | Med | S | No: uses `published_at` |
| 8 | **Keyboard:** `C`, `1–9`, ⌘K palette | Med | M | No (install `command`) |
| 9 | **This week across brands** + Coming up + Rules to review | Med | S | No |
| 10 | **Pin / reorder brands** (controls the digit order) | Low | S | **Yes:** `project_members.position smallint`. It is per user, because order is personal and members share projects. |
| 11 | **Recent activity feed** ("Aziz approved 'Meetup recap' · 2h") | Low–Med | L | **Yes:** `activity_events(id, project_id, item_id, actor_id, kind, from_status, to_status, created_at)`, written by an `after update` trigger on `content_items.status`, with RLS `is_project_member`. Without it, only "recently edited" (`updated_at`) is honest. |
| 12 | **Per-brand timezone** for "today" | Low | S | **Yes:** `projects.timezone text not null default 'Asia/Tashkent'`. `lib/dates.ts:1-3` already names this as the replacement. |

**Hackathon cut:** 1–5 and 7. Item 6 is one migration and makes every cross-brand list readable, so do it if there are 20 minutes left.

## 6. Acceptance checklist (browser, desktop 1280×720, then 375×812)

**Naming and structure**
- [ ] The page, the tab title, the switcher and the user menu all say "All brands" / "New brand". The word "project" is not visible anywhere in the UI.
- [ ] `/projects` shows the sidebar shell, and the user card's menu contains Sign out.
- [ ] There is no `<select>` or `<input type="date">` in the DOM of `/projects` or the switcher (check with devtools).

**Capture**
- [ ] Type text, pick a brand, press ⏎. The toast says "Idea saved to {brand}". **Open** goes to the item, which shows the text in raw notes with status Idea. The item appears in that brand's Plan.
- [ ] Undo within 6 seconds removes the item, and the Plan no longer shows it.
- [ ] Typing `#sa` suggests Saydly, and ⏎ selects it and removes the token.
- [ ] A reviewer-only brand is not offered in the picker.
- [ ] `C` focuses the bar. Pressing `C` while typing in the bar inserts the letter.

**Needs you**
- [ ] Rows appear for an overdue item, an item due today and an in-review item, sorted in that order, each with a reason line and a visible verb button at rest.
- [ ] Approve on an in-review row moves it to Approved, and the row updates without a full reload.
- [ ] With nothing due, "Nothing needs you today" shows, and no zero-count chips appear anywhere.

**Brand cards**
- [ ] With 1 brand, the card plus the dashed "Add a brand" card fill the row; there is no empty half-screen.
- [ ] The "Next post" date, chips and coverage numbers match the brand's Home exactly (same helper).
- [ ] Coverage ignores inactive rubrics: set a rubric inactive and the target drops.
- [ ] The consistency squares match the weeks that have published posts. Tooltips show the week's dates.
- [ ] On hover, the card and row content stays fully visible. Only the border and shadow change. The `⋯` menu is visible without hovering.
- [ ] Tab reaches every card, with a visible focus ring. `1` opens brand 1's Home.

**Create brand**
- [ ] "+ New brand" (header, switcher, dashed card) opens the Dialog. Submit stays disabled until a type card is picked. Create lands on `/brain`.
- [ ] A duplicate or failed create shows a plain-language error, not Postgres text.

**States and mobile**
- [ ] Throttle to Slow 3G: the skeletons match the final layout, and each section loads independently.
- [ ] Simulate one failing query: only that section shows "Retry", and the rest of the page works.
- [ ] At 375px, the capture bar is visible without scrolling. The brand picker opens as a bottom sheet. Every tap target is at least 44px. Nothing overflows horizontally.
- [ ] The browser console shows no errors on load or on any interaction above.
