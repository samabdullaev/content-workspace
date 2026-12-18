# UX review: All brands (`/projects`)

Sat 19 Dec 2026. Scope: `src/app/(app)/projects/page.tsx`, `create-project-form.tsx`, `actions.ts`, and the switcher in `src/components/app/app-sidebar.tsx`. Builds on `design/design-direction.md` and the Home specs in `research/design/dashboard-concepts.md` §1 and `product-dashboards.md` §1; it does not repeat them. Screens reviewed: `ux-shots/projects.png`, `m-projects.png`.

## 1. The job, frequency, first 3 seconds

**Who:** a founder running 1–3 brands themselves (personal + startup + community, `mvp-spec.md` §3).

**Job:** "Show me where my content needs me today across all my brands, and let me act or jump in with one click." Two side jobs:
- drop an idea into the right brand before it is forgotten;
- create a brand (rare).

**Frequency:** it is the landing page after every login (`login/actions.ts:23,60`) and the "All brands" target from the sidebar, so it opens at the start of each work session and on every context switch. It is a daily page that is currently built like a settings page.

**First 3 seconds:** the user needs three answers.
1. Is anything due or waiting, and where?
2. What is each brand's next post?
3. Where do I type an idea?

## 2. Current problems

| # | Problem | Where |
|---|---|---|
| P1 | **Naming is mixed.** The page says "Your projects" / "Create project"; the sidebar says "All brands" / "+ New brand". | `page.tsx:17,27` · `create-project-form.tsx:24,43` · `app-sidebar.tsx:104,157` |
| P2 | **The rarest action takes the top slot.** A permanent create form sits above the list. | `page.tsx:33` |
| P3 | **Native `<select>`** for type (the owner asked for custom dropdowns). It also defaults silently to "startup". | `create-project-form.tsx:29-40,32` |
| P4 | **Dead cards.** The query fetches only `id, name, type`, so cards show a name and a type badge, and nothing due, next or waiting. | `page.tsx:44-47,57-67` |
| P5 | **Weak hover and focus.** Hover is only `hover:bg-muted/50`; there is no focus-visible ring and no keyboard path. | `page.tsx:59` |
| P6 | **No app shell.** Only a logo and a bare "Sign out"; no identity, no navigation. It feels like another product. | `page.tsx:16-25` |
| P7 | **Empty with one brand.** `max-w-5xl` plus a 2-column grid leaves about 70% of the viewport empty (desktop shot). | `page.tsx:15,56` |
| P8 | **The first-run empty state is a grey sentence:** "Create your first one above". | `page.tsx:51-53` |
| P9 | **One failed query throws the whole page,** and the skeleton (two boxes) doesn't match the layout. | `page.tsx:49,73-79` |
| P10 | **Raw Postgres error text** is shown to the user. | `actions.ts:33` |
| P11 | **The switcher's "+ New brand" only navigates to `/projects`.** No create flow opens. | `app-sidebar.tsx:104` |
| P12 | **Brands look identical.** One gradient tile for every brand (`:81`), the same grey tile in the menu (`:97`), "Current" as text instead of a check (`:99`), and a "⇅" text glyph as the icon (`:88`). | `app-sidebar.tsx` |
| P13 | **"All brands" is buried** in the user menu, not in the switcher. | `app-sidebar.tsx:157` |
| P14 | **Mobile:** the form takes three full-width rows before any brand appears. | `m-projects.png` |
| P15 | **Home computes due-today, coverage and setup steps inline.** All brands needs the same numbers, which would duplicate the logic. | `[projectId]/home/page.tsx:96-123` |
| P16 | **Bug:** Home's month target sums `per_month` over all rubrics, including `active = false`. | `home/page.tsx:72,104` |
| P17 | **Role gap:** reviewers can see a project but can't insert items (`content_items_insert` → `can_edit_project`). A capture picker must filter by `project_members.role`, which the page never reads. | `init.sql` RLS |

## 3. References

| # | Product · URL | Borrow |
|---|---|---|
| R1 | Slack shortcuts · https://slack.com/help/articles/201374536 | Cmd+number jumps to workspace N. Slack only shows the number on hover; we show the digit chip at rest. |
| R2 | Arc Spaces · https://resources.arc.net/hc/en-us/articles/20595231349911-Keyboard-Shortcuts · https://resources.arc.net/hc/en-us/articles/19228064149143 | Ctrl+1…N, plus a colour per Space. A colour per brand makes mixed lists scannable. |
| R3 | Todoist Quick Add · https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz | `Q` opens it; `#Project` picks the project inside the text field. We use `#brand`. |
| R4 | Things Quick Entry · https://culturedcode.com/things/support/articles/2249437/ | Capture is separate from organising: save first, sort later. |
| R5 | Buffer extension / Ideas · https://support.buffer.com/articles/buffer-browser-extension-HysfY1nH9E | "Create ideas to flesh out later". Capture produces a cheap `idea`, not a post. |
| R6 | Buffer Streaks · https://support.buffer.com/articles/understanding-streaks-in-buffer-oKzY1CULXk | Weekly, forgiving consistency. We use an 8-week strip and no daily guilt. |
| R7 | Notion Home · https://www.notion.com/help/home-and-my-tasks | A calm sectioned overview (Recents, Upcoming events). We add "Coming up" across brands. |
| R8 | Vercel overview + favourites · https://vercel.com/changelog/a-new-dashboard-overview-is-now-available · https://vercel.com/changelog/favorite-teams-and-projects-to-appear-in-your-dashboard | One "what's live" line per project card; favourites rise to the overview. We use "Next post…" per card, and pinning later. |
| R9 | Typefully Social Sets · https://support.typefully.com/en/articles/8717684-accounts-faq | Switch account via ⌘K by typing its name. |
| R10 | Linear Inbox · https://linear.app/docs/inbox | Reason line per row and count headers. Reuse `lib/item-reason.ts`. |
| R11 | Planable workspaces · https://help.planable.io/en/articles/1351431-what-is-a-workspace | Same one-workspace-per-brand model, and no cross-workspace "today" view that I could find. That makes this page a differentiator. |

## 4. Redesigned spec

Rules for the whole page:
- **Name:** call it "All brands" everywhere in the UI. The route stays `/projects`.
- **Numbers:** every number links to a filtered view. Hide counts of zero.
- **Orange (`--brand`):** only for today/overdue.
- **Hover:** never hides or reveals content. It only adds a border, a shadow or `bg-panel`.

### 4.1 Shell
Render `/projects` in the same `SidebarProvider` shell, with `AppSidebar` taking an optional `project`. With no brand selected, the sidebar holds:
- the switcher, reading "All brands" with a `LayoutGrid` icon;
- a **Brands** group: each brand's colour tile, name and digit chip `1`–`9`;
- the user card, whose menu has Sign out.

On mobile, the same `SidebarTrigger` header (`[projectId]/layout.tsx:15-18`) reads "All brands".

### 4.2 Desktop (1280–1440; content max 1200px, 28px padding)

**Header**
- Date eyebrow from `brandNow()`.
- H1 "All brands" (Inter Tight 32/600).
- Summary line, for example "3 posts need you today in 2 brands · 1 waiting for review". When nothing is due: "All clear today. Next post: Tue 22 Dec for Saydly."
- On the right, an outline **+ New brand** button. Capture is the primary action, so there is no black CTA here.

**Capture bar** (full-width white card, always visible)
- **Textarea:** auto-grows from 1 to 4 lines. Placeholder: "Drop a raw idea, a link or a story…".
- **Brand chip:** opens a `Popover` + `Command` combobox (install `command`). Each row shows the brand's tile, name and type.
  - Lists **only** brands where the user is owner or editor (P17).
  - Defaults to the last brand used (a `localStorage` UI preference), otherwise the first brand.
  - Typing `#sa` in the textarea opens the same list inline. ⏎ picks a brand and removes the token.
- **Rubric chip:** optional, a `Select` of the chosen brand's active rubrics. Default "No rubric".
- **Save:** a black button with a `⏎` key chip. ⏎ saves and ⇧⏎ adds a newline.
- **Saving inserts a `content_items` row.** Fields:
  - `title`: the first line, max 200 characters;
  - `raw_input`: the full text;
  - `status='idea'`, `source='team'`;
  - rubric and channel set as in `plan/actions.ts:createItem`. Extend that action instead of adding a second insert path.
- **After saving:** the bar clears and keeps focus. A Sonner toast reads "Idea saved to UzTech", with **Open** (goes to the item) and **Undo** (deletes it, 6 seconds).
- **On error:** inline "Couldn't save. Try again." and the typed text is kept.

**Needs you** (left, 2/3 width)
- **Items:** open items across all brands that meet any of these:
  - `planned_for ≤ today`;
  - `in_review`;
  - `approved` but not scheduled.
- **Sort:** overdue, then today, then in review, then approved.
- **Grouping:** by brand, under a header with tile, name and count. Each group shows 3 rows, then "+N more in UzTech →" to that brand's Plan.
- **Row** (two lines, about 64px):
  - date ("Today", or "18 Dec" in `text-brand-ink` when overdue);
  - rubric pill and title;
  - `itemReason()` line;
  - status pill;
  - **one verb button, visible at rest:** Write drafts / Finish / Review / Publish. Move Home's `verb()` to `lib/`.
  - In-review rows add a black **Approve** (the existing `ApproveButton`).
- **Empty:** a hatched panel: "Nothing needs you today. Enjoy the quiet."

**Brand cards** (below; grid `repeat(auto-fill, minmax(320px,1fr))`, plus a dashed "+ Add a brand" card so one brand never leaves half a screen empty)
1. **Header:** a 36px colour tile with initial, name, type, the digit chip, and a **visible** `⋯` `DropdownMenu` (Home, Plan, Brand brain, Channels, Settings).
2. **Next post:** "Tue 22 Dec · 10:00 · Scheduled" with the rubric pill, or "No post planned. Plan with AI →".
3. **Count chips** (Home's `Chip`), only when non-zero: `2 due`, `1 in review`, `9 ideas`.
4. **Month coverage:** "6 of 12 planned", with a 6px segmented bar (published / ready / in progress hatched). Uses the P16-fixed rule.
5. **Consistency:** 8 weekly squares, ink if any `published_at` falls in that week, hatched if not. Caption: "Posted 5 of the last 8 weeks · last post 3 days ago". A `Tooltip` on each square shows its dates and count.
6. **Setup row** (only while incomplete): "Setup 4 of 6 · Next: Connect Telegram →".

The whole card links to `/projects/{id}/home`. On hover, the border goes to `foreground/25` and the shadow rises one step. Keyboard focus shows a 2px ring. The menu and chips are separate targets.

**Right column** (1/3 width)
- **This week:** a 7-day strip with one dot per item, coloured by brand.
  - Today has the orange circle, and empty days are hatched.
  - A `Tooltip` names each item ("UzTech · Meetup recap"). Clicking a day opens a `Popover` of links.
- **Coming up:** the next 4 campaigns across brands ("UzTech · January meetup · in 20 days").
- **Rules to review:** proposed `brand_rules` per brand, each linking to `/brain`. Hidden when there are none.
- **Learned this week:** up to 3 active `source='edit'` rules from the last 7 days.

**States**
- **0 brands (first run):** no dashboard. A centred card reads "Set up your first brand", with the create form from 4.5 inline and one line: "Postbrain learns each brand's voice separately."
- **Loading:** a `Suspense` per section, with a skeleton in the final shape.
- **Error:** an error boundary per section: "Couldn't load this section. **Retry**" (`router.refresh()`). The rest of the page keeps working.

### 4.3 Mobile (375)
Top to bottom:
1. Header. **+ New brand** becomes a `Plus` icon button.
2. Capture: textarea, then a row with the brand chip and Save. The brand list opens in a bottom `Sheet`.
3. Needs you: rows stack, with the verb button below the reason line. Tap targets ≥ 44px.
4. Compact brand cards: header, next post, chips, consistency strip.
5. This week as a horizontal scroller.
6. Coming up, then Rules.

### 4.4 Keyboard
Shortcuts are shown as `kbd` chips at rest, never only on hover.

| Key | Action |
|---|---|
| `C` | Focus capture (ignored inside inputs) |
| `1`–`9` | Open brand N's Home (sidebar order) |
| `⌘K` / `Ctrl K` | Palette: "Go to UzTech", Capture idea, New brand, All brands |

Avoid ⌘/Ctrl+digit, because browsers use it for tabs. `⌘B` already toggles the sidebar (`sidebar.tsx:96-109`).

### 4.5 Create brand (Dialog)
**Opens from:** the header button, the dashed card, the switcher, and `/projects?new=1` (P11).

**Fields**
- **Name** (autofocus, max 80).
- **Type as 4 radio cards (2×2).** Each card names the starter rubrics that come with it (`mvp-spec.md` §7.2):
  - Personal: "lessons, opinions, behind the scenes";
  - Startup: "build in public, launches, customer stories";
  - Community: "events, reminders, recaps";
  - Other.

  Use `npx shadcn add radio-group` (Base UI). **No default.** Submit stays disabled until a type is picked (P3).

**Footer:** Cancel and a black **Create and set up voice**, which goes to `/brain` (`actions.ts:37`).

**Errors:** map Postgres errors to "Couldn't create the brand. Try again." and log the raw error on the server (P10).

### 4.6 Brand switcher
- Trigger icon: Lucide `ChevronsUpDown`.
- Menu, top to bottom:
  - "All brands" (P13);
  - the brands, each with tile, name, a `Check` on the current one, and its digit chip;
  - a `Command` search when there are more than 5 brands;
  - "+ New brand", which opens the Dialog.
- Optional: a due-today pill per brand, if the shell can afford the query.

### 4.7 Data: single source of truth
One module, `src/lib/data/brand-pulse.ts`, feeds **both** Home and All brands (P15).

Parallel RLS-limited queries:
- `projects`;
- the user's own `project_members.role`;
- `content_items`: `is_suggestion=false`, `parent_id is null`, open or published in the last 56 days, with `draft_options(chosen)`;
- `rubrics` (with `active`);
- `channels`;
- `brand_profiles.onboarding_path`;
- `brand_rules`;
- `campaigns`.

Helpers: `needsYou`, `nextPost`, `monthCoverage`, `weeklyConsistency`, `setupSteps`, `verb`, `summaryLine`.

## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Cross-brand **Needs you** with verb buttons + inline Approve | High | M | No |
| 2 | **Quick capture** to any brand (`#brand`, ⏎, Undo) | High | S–M | No (`content_items`, `status='idea'`) |
| 3 | **Brand pulse cards** + `brand-pulse.ts` + P16 fix | High | M | No |
| 4 | **Create-brand Dialog** with radio cards; remove native select and permanent form | High (owner ask) | S | No |
| 5 | **Switcher upgrade** (All brands, check, digits, Dialog) | Med | S | No |
| 6 | **Per-brand colour** | Med | S | **Yes:** `projects.color public.rubric_color not null default 'peach'`, editable in Settings. Today all brands share one tile; deriving a colour from the name client-side would be fake data. |
| 7 | **8-week consistency strip** | Med | S | No (`published_at`) |
| 8 | **Keyboard:** `C`, `1–9`, ⌘K | Med | M | No (install `command`) |
| 9 | **Right column:** This week, Coming up, Rules to review | Med | S | No |
| 10 | **Pin / reorder brands** (drives digit order) | Low | S | **Yes:** `project_members.position smallint`, per user, because order is personal |
| 11 | **Activity feed** ("Aziz approved 'Meetup recap' · 2h") | Low–Med | L | **Yes:** `activity_events(id, project_id, item_id, actor_id, kind, from_status, to_status, created_at)`, filled by a trigger on `content_items.status`, RLS `is_project_member`. Without it, only "recently edited" (`updated_at`) is honest. |
| 12 | **Per-brand timezone** | Low | S | **Yes:** `projects.timezone text default 'Asia/Tashkent'`, as `lib/dates.ts:1-3` already anticipates |

**Hackathon cut:** 1–5 and 7. Add 6 if 20 minutes remain.

## 6. Acceptance checklist (1280×720, then 375×812)

**Structure**
- [ ] The UI says "All brands" / "New brand" everywhere. "Project" appears nowhere.
- [ ] `/projects` shows the sidebar shell. Sign out is in the user menu.
- [ ] The DOM contains no `<select>` and no `<input type="date">` on the page or in the switcher.

**Capture**
- [ ] Type an idea, pick a brand, press ⏎. The toast names the brand. **Open** shows the item as Idea with the text in raw notes, and the item appears in that brand's Plan.
- [ ] **Undo** within 6 seconds removes it.
- [ ] `#sa` + ⏎ selects Saydly and strips the token.
- [ ] Reviewer-only brands are absent from the picker.
- [ ] `C` focuses the bar. Typing "c" inside it inserts the letter.

**Needs you**
- [ ] Overdue, today and in-review items appear in that order, each with a reason line and a verb button visible at rest.
- [ ] **Approve** moves the item to Approved without a full reload.
- [ ] With nothing due, the empty message shows and no "0" chips appear.

**Cards**
- [ ] With one brand, its card plus the dashed card fill the row.
- [ ] Next post, chips and coverage match that brand's Home exactly.
- [ ] Deactivating a rubric lowers the coverage target.
- [ ] Consistency squares match the weeks with published posts.
- [ ] Hover never hides anything, and `⋯` is visible at rest.
- [ ] Tab shows a focus ring on every card. `1` opens brand 1.

**Create**
- [ ] Every "+ New brand" entry point opens the Dialog. Submit is disabled until a type is picked. Create lands on `/brain`.
- [ ] A failed create shows plain text, not a Postgres message.
- [ ] With 0 brands, the first-run card shows instead of the dashboard.

**States and mobile**
- [ ] On Slow 3G, skeletons match the final layout and sections load independently.
- [ ] One failing section shows **Retry**, and the rest still works.
- [ ] At 375px, capture is above the fold, the picker opens as a bottom sheet, targets are ≥ 44px, and there is no horizontal overflow.
- [ ] The console has no errors.
