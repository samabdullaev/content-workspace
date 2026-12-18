# Setup pages: UX review and redesign spec

Sat 19 Dec 2026. Covers Rubrics, Channels (with Telegram connect), Campaigns and Settings. It builds on `design/design-direction.md`, `research/design/product-dashboards.md` §5–7 and `research/design/dashboard-concepts.md` §6–8, which still stand. This doc adds the flows, states and data behind them.

The owner's brief: don't demand attention, speed up the work, no native dropdowns, hover never hides content.

## Shared rules

- **Setup is rare work, so these pages open in a done state.** Each shows a summary and one next action. Forms open on demand: a `Sheet` on desktop, a bottom full-height `Sheet` on mobile. Today a 360px form column is always open (rubrics-view.tsx:184, channels-view.tsx:98, campaigns-view.tsx:216), taking a quarter of the screen for a monthly task.
- **No native controls.** Replace them as follows:
  - `<select>` → Shadcn `Select` (`src/components/ui/select.tsx`, Base UI). Current native ones: rubrics-view.tsx:129, 135, 141 · channels-view.tsx:115, 133 · campaigns-view.tsx:187.
  - `type="date"` → `Popover` + `Calendar` (`calendar.tsx` exists).
  - `type="time"` → a `Select` of 15-minute slots.
  - `type="number"` → a − / + stepper.
  - Current date/time/number inputs: campaigns-view.tsx:195, 200 · rubrics-view.tsx:148.
  - Primitives still to add with `npx shadcn add`: `alert-dialog`, `switch`, `toggle-group`, `radio-group`.
- **Hover only adds.** Row actions (Edit, ⋯) are always visible in `text-muted-foreground` and darken on hover. Never use `opacity-0 group-hover:opacity-100`, because touch has no hover. Hover may lift a border but must never swap text for buttons.
- **No silent destruction.** Today Delete and Remove fire on the first click (rubrics-view.tsx:53, channels-view.tsx:71, campaigns-view.tsx:117).
  - Rubric and campaign delete: a toast with Undo.
  - Channel remove and brand delete: an `AlertDialog`.
- **AI grammar** (product-dashboards §9): dashed = proposed, solid = accepted. Every proposal shows why. ⏎ accepts, Esc dismisses.

---

## 1. Rubrics

### 1.1 Job · frequency · first 3 seconds
- **Job:** define the recurring series the month plan is generated from.
- **Frequency:** set at onboarding, then tuned about monthly.
- **First 3 seconds:** "Do my rubrics cover the month? Is any series behind?" Today the page only says "2 rubrics · 8 posts a month" (rubrics-view.tsx:189).

### 1.2 Current problems
1. Native selects and a native number input (rubrics-view.tsx:129–148). The always-open form sits at :229.
2. There is no edit, only create and delete (rubrics/actions.ts). Fixing a typo means deleting the rubric, which nulls `content_items.rubric_id` (FK `set null`, harden_rls.sql).
3. `rubrics.active`, `default_framework` and `reference_urls` exist (init.sql:112–125) but have no UI. Plan already filters on `active` (plan/actions.ts:28), so "pause a series" is supported by the backend but users can't reach it.
4. There's no cadence health: nothing shows this month's posts against `per_month`.
5. Suggestions live in client state (rubrics-view.tsx:178) and vanish on refresh. Content-item suggestions persist via `is_suggestion`, so the two patterns differ. There's no "Add all".
6. Meta is an unlabelled grey run-on line, "Traffic Poster Telegram · UzTech UK 4/month" (rubrics-view.tsx:30–35).
7. Raw hex colours instead of tokens (`#ffb497`, `#fffbf8` at rubrics-view.tsx:78; the same at campaigns-view.tsx:43).

### 1.3 References
- **Linear cycles**: settings written as sentences ("Each cycle lasts [2 weeks]"). https://linear.app/docs/use-cycles. Borrow: a cadence row that reads as a sentence.
- **Typefully scheduling slots**: weekly slots appear on the calendar, and planned posts are dashed. https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar. Borrow: cadence feeds the calendar, and dashed = planned.
- **Copy.ai template cards (V2)**: "ADDED" replaces the add button. https://layers.to/layers/cmglq7nzv0002l40e50seq91t-copyai-workflow-template-cards. Borrow: suggestions flip to "Added ✓" in place.
- **Planable labels**: colour-coded labels managed centrally. https://help.planable.io/en/articles/9158940-agency-internal-workflows. Borrow: the rubric colour is reused everywhere.

### 1.4 Redesigned spec
**Layout (1280–1440):** full width.
- **Header:** a summary chip "4 rubrics · 14 posts/month · 9 planned in December", then `✦ Suggest` (outline) and `New rubric` (black).
- **Grid:** 3 columns, 2 at ≥768, 1 on mobile.

**Rubric card:**
- 6px top band in the rubric colour.
- Name pill.
- Description clamped to 2 lines with a "more" toggle.
- Labelled meta: `Goal` Trust · `Format` Post · `Channel` Telegram · UzTech UK.
- **Cadence health:** "3 of 4 this month", a thin bar, then dots (filled = published, outline = planned, hatched = unplanned).
  - Data: count `content_items` with this `rubric_id`, `is_suggestion = false` and `planned_for` in the brand's current month (`src/lib/dates.ts`). This is a query, not stored data.
  - Past mid-month with unplanned slots, the row turns amber and shows `+ Fill 1`, which creates an idea for this rubric with no AI call.
- **Footer** (always visible): an `Active` `Switch`, `Edit`, and `⋯` (Duplicate, Delete).

**Edit / New** (right `Sheet`, 480px):
- `Name`.
- `Goal`: `Select` with a one-line hint per goal.
- `Format`: `Select`.
- `Channel`: `Select` with platform glyphs, plus "Any channel".
- `Posts per month`: stepper with `ToggleGroup` presets 2 · 4 · 8 · 12.
- `What goes in it`.
- `Colour`: `RadioGroup` of labelled swatches.
- "Advanced" `Accordion`: default framework (a `Select` from the frameworks constant) and reference links.
- Below the form: the rubric's last 5 posts, linked to the editor.

**Suggestions:** an inline tray above the grid, "Postbrain suggests 5 rubrics for UzTech".
- Each card is dashed and shows: why ("fits your goal: community growth"), an example title, meta, and `Add` / `✕`.
- The tray has `Add all` (⌘⏎).
- An added card flips to solid "Added ✓" for 2s, then joins the grid.
- Loading: 3 dashed skeletons plus a step line ("Reading brand brain ✓ · Checking existing rubrics…").

**States:**
- *Empty:* "Rubrics are the series your month is built from." Primary: `✦ Suggest rubrics`. Secondary: `Start from a preset`, a `Popover` of starter sets by `projects.type` (mvp-spec §7.2).
- *Brain missing:* the existing copy (actions.ts:80) plus a link.
- *Error:* inline alert with Retry.

**Mobile 375:** header buttons become icon buttons with aria-labels; the Sheet opens from the bottom. **Keys:** `N` new, `S` suggest, `E` edit the focused card.

### 1.5 Additions, ranked
| # | Addition | Impact | Effort | Schema |
|---|---|---|---|---|
| 1 | Edit in Sheet (`updateRubric`) | High | S | No |
| 2 | Custom controls, form moved to a Sheet | High | S | No |
| 3 | Cadence health + Fill 1 | High | M | No |
| 4 | Active switch | Med | S | No (`active` exists) |
| 5 | Weekday cadence ("every Tue") for plan slots | High | M | Yes: `rubrics.weekdays smallint[] default '{}'`, which replaces free-text `brand_profiles.publishing_rhythm` as the slot source |
| 6 | Persistent suggestions + Add all | Med | M | Yes: `rubrics.is_suggestion boolean default false`, excluded from plan and AI context |
| 7 | Presets by brand type; undo delete | Med | S | No |

### 1.6 Acceptance
- [ ] No `<select>` or `type="number"` in the DOM.
- [ ] Create a rubric, then edit its name and channel; both persist after reload.
- [ ] Active off persists; "Propose month" skips that rubric.
- [ ] Health count matches a manual count of the rubric's non-suggestion items this month.
- [ ] Add one suggestion, then Add all; reload shows no duplicates.
- [ ] Undo restores a deleted rubric.
- [ ] At 375px, every action is visible without hover. Tab → E → Esc returns focus.

---

## 2. Channels and Telegram connect

### 2.1 Job · frequency · first 3 seconds
- **Job:** list where the brand publishes and each channel's role, and connect Telegram for one-click publishing.
- **Frequency:** once per brand, plus a reconnect if the bot loses admin rights.
- **First 3 seconds:** "Can I publish now? What isn't connected?"

### 2.2 Current problems
1. Two native selects (channels-view.tsx:115, 133). Language is hard-coded to `uz` instead of the brand's languages.
2. The connect guide is a static list (channels-view.tsx:18–36), and everything is checked in one submit (channels/actions.ts:68–81). Users find the second failure only after fixing the first, and nothing checks itself live.
3. "Add the bot as admin" gives no one-click path. Telegram supports `t.me/<bot>?startchannel&admin=post_messages`, which opens a channel picker with the right pre-filled (https://core.telegram.org/api/links).
4. The verification code has no Copy button (channels-view.tsx:24).
5. There's no success moment: no channel title or subscriber count, and no test post (mvp-spec risk 3 asks for one).
6. There's no edit. Fixing a role or language means delete + re-add, which loses the Telegram binding.
7. Remove has no confirm (channels-view.tsx:66–74). Scheduled posts on that channel lose `channel_id` (FK `set null`) and silently won't publish.
8. The handle is typed twice: once in Add, once in Connect (channels-view.tsx:30). The `Connect` button also turns into `Close` (:59), so one label changes meaning.

### 2.3 References
- **ContentStudio Telegram**: shows channels where the bot is admin, with `Refresh` and a manual @username fallback. https://docs.contentstudio.io/article/1216-telegram-integration-help-article. Borrow: "Check again" and the fallback. Avoid: making users create their own bot.
- **Telegram deep links**: `startchannel&admin=` merges admin rights. https://core.telegram.org/api/links. Borrow: step 2 is one button.
- **Cal.com onboarding**: form on the left, live preview on the right, "Skip for now". https://cal.com/help/quick-start/complete-onboarding. Borrow: a live channel preview.
- **Discord setup (H2)**: permissions in plain words, plus a two-tile diagram. https://layers.to/layers/clldganfi000flb0c30cpnumv-discord-setup. Borrow: a dashed line that turns solid on success.
- **Settings integrations grid (H3)**: https://layers.to/layers/clas6flzj0001mj0c86xgft2s--settings-integrations. Borrow: status-first channel cards.

### 2.4 Redesigned spec
**Page:** a 2-column card grid.
- `Add channel` opens a `DropdownMenu` of platforms: Telegram is tagged "Publishes directly", the others "Copy-ready".
- **Card:**
  - Glyph tile, name, @handle, language chip (`UZ`/`EN`/`ЎЗ`/`RU`).
  - Role, clamped to one line.
  - Status pill: `● Connected` / `Not connected` with a `Connect` button / `Copy-ready`.
  - Footer: `Edit` and `⋯` (Reconnect, Remove).
- Until a Telegram channel is connected, a strip reads "Connect Telegram to publish in one click."

**Add channel** (`Sheet`):
- `Name`: auto-filled from the Telegram title after lookup.
- `Language`: a `Select` defaulting to `brand_profiles.languages[0]`.
- `Role`: an input with 4 chips that fill it ("Community core, every CTA points here", "Showcase", "Archive", "Professional face"; mvp-spec §7.3).
- For Telegram, the Sheet continues straight into the wizard, so there's no second form.

**Telegram wizard** (`Dialog` 720px; full-screen `Sheet` on mobile):
- **Header:** a diagram of the Postbrain tile, a dashed line, and the Telegram tile.
- **Left rail:** 3 steps, each pending / checking / ✓ / ✕.
1. **Find your channel.** Input `@channel or t.me link`, looked up on blur or ⏎ (`normaliseChannelUsername`, telegram.ts:41).
   - Preview: the title from `getChat`, and subscribers from a new `getChatMemberCount` wrapper (https://core.telegram.org/bots/api#getchatmembercount). Fetched live, not stored.
   - Errors: "Telegram can't find @x. Check the spelling and that the channel is public." / "That's a group, not a channel."
2. **Add @PostbrainBot as admin.**
   - Button `Open in Telegram` → `https://t.me/<bot>?startchannel&admin=post_messages`.
   - Mono checklist: `✓ Post messages`.
   - Polls `getChatMember` every 3s for up to 2 min while this step is open, plus a `Check again` button.
   - ✕ copy: "@PostbrainBot is in the channel but can't post. Turn on Post messages."
3. **Prove it's yours.**
   - The code in a mono chip with `Copy`.
   - Copy: "Paste it anywhere in the channel description and save. Remove it once connected."
   - Polls the description. On success, the server binds `external_id`; the security model is unchanged (actions.ts:84, lock_channel_binding.sql).

**Done:**
- The line turns solid green: "UzTech UK is connected. Scheduled posts will go out here."
- `Done` (primary).
- `Send a test message` (opt-in, labelled "Visible to your subscribers", uses `sendMessage`).

**Implementation:** split `connectTelegram` into `lookupChannel`, `checkBotAdmin` and `verifyAndConnect`. Each keeps the owner/editor check (actions.ts:59–65).

**Remove:** an `AlertDialog`: "Remove UzTech UK? 3 scheduled posts will lose their channel and won't publish." The count comes from `content_items` with this `channel_id` and `status = 'scheduled'`.

### 2.5 Additions, ranked
| # | Addition | Impact | Effort | Schema |
|---|---|---|---|---|
| 1 | 3-step wizard, deep link, live per-step checks | High | M | No |
| 2 | Add + connect as one flow; Select controls | High | S | No |
| 3 | Edit channel | High | S | No |
| 4 | Remove confirm with scheduled-post count | High | S | No |
| 5 | Live title + subscriber preview; opt-in test message | Med | S | No |
| 6 | "Connected 2 days ago by Sam" + bot-still-admin check on load | Med | M | Yes: `channels.connected_at timestamptz`, `channels.connected_by uuid → profiles`, written with `external_id` by server code and covered by the existing guard trigger |

### 2.6 Acceptance
- [ ] No native selects; language defaults to the brand's first language.
- [ ] A wrong handle gives a specific error. A real channel shows title + subscribers.
- [ ] The deep link contains `startchannel&admin=post_messages`.
- [ ] Step 2 turns ✓ on its own after adding the bot. Polling stops when the dialog closes (network tab).
- [ ] A wrong or missing code → ✕ message. A correct code → Connected, which survives reload.
- [ ] A reviewer can't connect.
- [ ] Editing the role keeps `external_id`.
- [ ] The Remove dialog shows the right scheduled count.
- [ ] At 375px the wizard works and Copy works.

---

## 3. Campaigns

### 3.1 Job · frequency · first 3 seconds
- **Job:** anchor an event or launch, and get its chain (announce → reminders → day → recap → materials) without planning each post.
- **Frequency:** every 2–4 weeks for communities (UzTech's meetups), rarer for startups.
- **First 3 seconds:** "What's next, how far away, is its chain ready?"

### 3.2 Current problems
1. Native type, date and time controls (campaigns-view.tsx:187, 195, 200). The screenshot shows `dd/mm/yyyy` and `--:--`.
2. There's no edit and no "move date". Deleting a campaign nulls its items' `campaign_id`, so they drop out of the chain.
3. "Propose the chain again" (campaigns-view.tsx:161) adds a whole new chain beside the accepted one. The screenshot has 6 accepted and 7 near-duplicate proposals, because the prompt isn't told what's accepted (campaigns/actions.ts:81–90).
4. Proposed offsets can't be changed before accepting.
5. The AI's `moment` field (campaign.ts:8) is discarded (actions.ts:99–113). In the screenshot the accepted titles carry English labels glued onto Uzbek text ("Reminder: tomorrow: Ertaga…").
6. Days only (`planned_for date`). The spec's "T-2h" can't be shown, and two "Day" posts sit unordered.
7. `campaigns.status` (init.sql:136) has no UI. Past campaigns never leave the list.
8. The checkbox is native (campaigns-view.tsx:61); the `Checkbox` primitive exists.
9. `starts_at` stores Tashkent wall-clock time as if it were UTC (actions.ts:35–36). This only holds while `dates.ts` hard-codes UTC+5.

### 3.3 References
- **Planable campaigns**: name, icon, colour, status (Planning/Active/Completed), start/end dates; shown on the calendar timeline. https://planable.io/guides/campaigns-in-planable/. Borrow: the status lifecycle and a campaign band on Plan.
- **Eurekads timeline (K1)**: orange date flags, phase bars. https://layers.to/layers/cm84q153y0008l50ccqcy4l00-client-view-eurekads. Borrow: the T0 flag.
- **"Launch Week" gantt (K2)**: today pin, soft event block. https://layers.to/layers/clt8jtprf0043l40chhbhv1x0-gantt-chart-animation.
- **Linear "Move start date…"** (https://linear.app/docs/use-cycles): moving the anchor shifts everything after it.

### 3.4 Redesigned spec
**List:**
- `Tabs`: Upcoming · Past. Past = before today, or status done/cancelled.
- Row card:
  - the date block;
  - name and type pill;
  - countdown chip "in 9 days" (orange "Today" on the day);
  - a 6-dot chain strip coloured by item status, plus "4/6 ready".
- Clicking a row opens a new route, `/campaigns/[id]`.

**New / Edit** (`Sheet`):
- `Name`.
- `Type`: `ToggleGroup` Event · Launch · Other.
- `Date`: `Calendar` in a `Popover`, with shortcuts "Today", "Next Friday" and "In 2 weeks".
- `Time`: a `Select` of 15-minute slots, with "No set time" first.
- `Details`.
- Primary `Create and plan the chain` creates the campaign and runs `planChain` in one click. Secondary: `Create only`.

**Detail:**
- **Header:** name, date chip, status `Select` (Planned · Done · Cancelled), `Edit`, and `⋯` with Delete.
- **Timeline** (≥1280: horizontal day columns covering the item range ±1 day; mobile: vertical list):
  - The T0 column is tinted `--brand-soft` with an orange flag; today has a pin.
  - Blocks show a mono offset (`T-4`), title, rubric pill, channel glyph and status.
  - Proposed blocks are dashed, with ✓ / ✕ and a `Checkbox`.
- **Editable offsets:**
  - A proposed block's offset chip is a `Select` from T-14 to T+7.
  - Accepted blocks drag between day columns, or move with `[` / `]` when focused.
  - Both update `planned_for`. The offset is always computed as `planned_for − starts_at`, so there's one source of truth.
- **Move the date:** Edit asks "Move the chain too? 6 posts shift by +3 days. Published posts stay." It shifts `planned_for` for unpublished linked items; no schema change.
- **`✦ Fill gaps`** replaces "Propose again". The prompt lists the accepted items (offset + title) and asks only for moments not yet covered.
- **Bulk bar:** "7 proposed · Add 7 to plan (⌘⏎) · Discard".
- **Delete:** `AlertDialog`: "Delete January meetup? Its 6 posts stay in your plan without a campaign."

**States:**
- *Empty:* "Got an event coming?" with presets Meetup / Product launch / Workshop that prefill the Sheet.
- *Planning:* dashed skeleton blocks plus a step line.

**Mobile 375:** vertical timeline, sticky bulk bar, date picker in a bottom Sheet.

### 3.5 Additions, ranked
| # | Addition | Impact | Effort | Schema |
|---|---|---|---|---|
| 1 | Custom controls; create → plan in one click | High | S | No |
| 2 | "Fill gaps" re-plan that knows accepted items (fixes duplicates) | High | S | No (prompt) |
| 3 | Edit + move the chain with the date | High | M | No |
| 4 | Editable offsets (proposed), drag (accepted) | High | M | No |
| 5 | Upcoming/Past + status select | Med | S | No (`status` exists) |
| 6 | Stop gluing `moment` into titles | Med | S | Recommend dropping `moment` from campaign.ts (the offset chip carries it, and it saves tokens). Otherwise add `content_items.chain_label text` |
| 7 | Hour offsets (T-2h) | Med | M | Yes: `content_items.planned_time time null` |
| 8 | Multi-day launches | Low | S | Yes: `campaigns.ends_at timestamptz null` |

### 3.6 Acceptance
- [ ] No native select, date or time input. The calendar works with arrow keys; Esc closes it.
- [ ] "Create and plan" shows proposals with no second click.
- [ ] Change a proposal from T-4 to T-7, accept it, and Plan shows the new date.
- [ ] Moving the date +3 shifts unpublished items +3; published items stay.
- [ ] "Fill gaps" proposes nothing that duplicates an accepted moment.
- [ ] A Done campaign moves to Past after reload.
- [ ] After Delete, linked posts remain on Plan.
- [ ] At 375px: vertical timeline, nothing hover-only.

---

## 4. Settings

### 4.1 Job · frequency · first 3 seconds
- **Job:** rename the brand, set its type and time zone, see who has access, delete the brand.
- **Frequency:** rare.
- **First 3 seconds:** "Which brand am I changing, and who can see it?"

### 4.2 Current problems
1. The page is a "coming soon" placeholder (settings/page.tsx:7). Nothing in the app renames, retypes or deletes a project.
2. The time zone is hard-coded (`src/lib/dates.ts:3`, `BRAND_UTC_OFFSET_HOURS = 5`). decisions.md 02:15 is waiting for a per-brand setting.
3. The team is invisible, though `project_members` + `profiles.full_name` exist and members can already read them (init.sql:292–293).
4. Non-owners can't leave a brand. `members_delete` only lets the owner remove others (init.sql:299).

### 4.3 References
- **Vercel managing projects**: rename lives in General. Pause sits above Delete at the bottom, and both dialogs make you type the project name. https://vercel.com/docs/projects/managing-projects. Borrow: the danger zone and typed confirmation.
- **Linear members and roles**: a members list, change role from the row's ⋯, filter for pending invites. https://linear.app/docs/members-roles. Borrow: the members table. Our ⋯ is always visible.
- **Double-sidebar settings (V4)**: https://layers.to/layers/cltxqflc1003tjr0ltjdhf1pj-double-sidebar-settings. Borrow: section navigation, as an in-page sticky nav because there are only 3 sections.

### 4.4 Redesigned spec
**Layout:** one 720px column, with a sticky left nav at ≥1280 (General · Team · Danger zone). Each row reads `label + hint | control`. Rows save individually: an inline `Save` appears only when the value changed, then a "Saved" toast. There's no page-wide submit.

**General:**
- `Brand name`: 1–80 characters, matching the DB check.
- `Brand type`: `RadioGroup` cards Personal · Startup · Community · Other, each with a hint ("Community: events, recaps, member spotlights").
- `Time zone`: a searchable `Command` combobox in a `Popover`, default Asia/Tashkent. Hint: "Plan dates, campaigns and scheduled posts use this zone."
- `Languages`: a read-only summary with "Edit in Brand brain →". It's `brand_profiles.languages` and isn't duplicated here.

**Team:**
- Rows: avatar, `full_name`, and a role `Select`. The owner role is fixed; the owner switches others between Editor ("writes, plans, connects channels") and Reviewer ("approves or sends back").
- `⋯` → Remove, via `AlertDialog`.
- Non-owners see read-only pills plus `Leave brand`.
- Until invites exist, show a single muted line "Invites are coming soon". No fake form.

**Danger zone** (red border, owner only):
- Copy: "Delete this brand. Removes its brain, rubrics, channels, campaigns and posts. Scheduled posts won't go out. This can't be undone."
- The dialog requires typing the brand name, then redirects to `/projects`.

**Mobile 375:** the nav becomes `Tabs`, and controls stack under their labels.

### 4.5 Additions, ranked
| # | Addition | Impact | Effort | Schema |
|---|---|---|---|---|
| 1 | Rename + type | High | S | No (`can_edit_project` update policy) |
| 2 | Delete with typed confirm | High | S | No (owner-only delete policy) |
| 3 | Per-brand time zone | High (correctness) | M | Yes: `projects.timezone text not null default 'Asia/Tashkent'`; `dates.ts` reads it, and campaign `starts_at` becomes real UTC |
| 4 | Team list, role change, remove | Med | S | No |
| 5 | Leave brand | Low | S | Yes (policy): `members_delete` also allows `user_id = auth.uid() and role <> 'owner'` |
| 6 | Invite by email/link | Med | L | Yes: `project_invites (id, project_id, email, role member_role, token unique, invited_by, created_at, accepted_at)` + an accept route, owner-only RLS |

### 4.6 Acceptance
- [ ] Rename → the sidebar switcher shows the new name.
- [ ] Type persists after reload, and Rubrics presets follow it.
- [ ] The time zone search finds "Tash" and "London", and works by keyboard.
- [ ] Owner → member set to Reviewer → that account can't edit (check with a second account).
- [ ] Only the owner sees the danger zone.
- [ ] A wrong name keeps Delete disabled. Success lands on /projects.
- [ ] At 375px the tabs nav works.

---

## Build order
1. Replace every native control on these four pages (S).
2. The Telegram wizard: deep link plus live checks. It's the "publish in one click" demo moment (M).
3. Campaigns: create → plan in one click, Fill gaps, editable offsets (S–M).
4. Rubrics: edit Sheet, Active switch, health row (S–M).
5. Settings: General + danger zone, then Team (S).
6. Schema now: `projects.timezone`. Later: `rubrics.weekdays`, `rubrics.is_suggestion`, `channels.connected_at/by`, `content_items.planned_time`, `project_invites`.
