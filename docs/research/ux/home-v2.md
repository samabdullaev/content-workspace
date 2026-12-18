# Home v2: one question, one list

Sat 19 Dec 2026. Follows `home.md` (v1 spec, implemented). Evidence: `ux-shots/v3-home.png` (demo UzTech brand, 1440 wide) and the code in `src/app/(app)/projects/[projectId]/home/*`. Sam's feedback: "Home is still not easy to identify what this shows about." Brief: simplify, keep the most important content, make the purpose obvious at first glance.

## 1. The one question

**Home answers: "What do I have to do for this brand today?"**

Everything that does not help answer that sentence leaves Home. Plan answers "what is coming this month", Brand brain answers "what has Postbrain learned", and Channels answers "am I connected". Home links to them and does not repeat them.

## 2. Why v1 still reads as unclear

v1 fixed the wall of cards, but `v3-home.png` still shows **about 14 separate elements** in two columns, and the actual job (two rows) fills about 15% of the screen:

- **The largest text is a greeting** ("Xayrli tun, Demo"). The answer ("1 overdue, 1 due today") sits in 15px grey link text under it.
- **Buttons without a clear verb.** "Start (2)" focuses a row that is already visible. "AI" opens month planning, which is Plan's job.
- **A second navigation layer:** the Today / Review 0 / Upcoming tabs, where "Review 0" spends space saying nothing.
- **Eight parts per row.** The date chip repeats its group ("Today" group, "Sat 19 Dec" chip), and status is said three times.
- **A rail of four other pages:** hatched week circles that need a legend, Plan's "4 of 8 planned" bar, a campaign, and a learned rule. None of them is a task for today.
- **A keyboard footer**, which is developer text on the main page.

The page is calm, but it isn't **obvious**.

## 3. Cut, keep, move

| Element | Decision | Where it goes |
|---|---|---|
| Greeting as H1 | **Demote** to the eyebrow, keeping the Uzbek greeting (decision 02:15) | Eyebrow: "Xayrli kun, Demo · Saturday 19 December" |
| Count sentence | **Promote** to the H1, phrased as the answer | H1 |
| Start (n) | **Cut** | J/K and Enter still work. Press `?` for help |
| AI dropdown | **Cut** from the header | "Plan December with AI" appears only in the empty state and lives on Plan |
| Setup strip | **Keep**, only while setup is incomplete, as the first section | Unchanged logic (`steps` in `page.tsx`) |
| Tabs | **Cut** | One scroll with two sections |
| Overdue / Today groups | **Keep** | Section 1 |
| Review group | **Keep**, shown only when it has rows | Section 1 |
| Ready to publish group | **Keep**, shown only when it has rows | Section 1 |
| Rules from your edits | **Keep** (the edit → rule loop is the product's differentiator, and it is a real task) | Section 1, last group |
| Row date chip | **Cut** when the group already says the day. Late rows say "1 day late" in the meta line | – |
| Platform | **Add** a 16px platform mark per row (shared with Plan, see `plan-v2.md` §4.1) | Row |
| Keyboard footer | **Cut** | `?` shortcut dialog (already exists on Plan) |
| Rail: This week | **Replace** with section 2, "This week", as a short list | Section 2 |
| Rail: December bar | **Cut** | Plan header already shows "4 of 8 planned · 1 late" |
| Rail: Coming up (campaign) | **Fold** into "This week" only if a campaign starts within 7 days. Otherwise cut | Section 2 |
| Rail: Learned recently | **Cut** | Brand brain → Rules. New *proposed* rules still show in section 1 |

Result: **2 sections plus a header**, instead of a header, setup, tabs, groups and a 4-block rail.

## 4. Layout

### 4.1 Desktop (1280–1440)

There is no rail. One column, `max-w-[720px]`, left-aligned inside `PageBody`, the same as v1's main column. Empty space on the right is fine: it says "this is all there is". (Things 3 Today and Linear Inbox both use a single list. See `home.md` refs 1 and 8.)

```
Xayrli kun, Demo · Saturday 19 December                (eyebrow, 13px muted)
2 posts need you today                                 (H1, Inter Tight 28/600)
1 is late. Nothing is scheduled to go out yet.         (15px muted, one line)

[Setup 3/5 · Next: Connect Telegram →]            ×    (only while incomplete)

NEEDS YOU                                              (section label, 12px caps muted)
Late · 1
 [tg] Bugun juma: UzTech UK uchrashuvi — [vaqt]…         [Write drafts]  ⋯
      ● Friday Meetup Announce · Notes ready · 1 day late
Today · 1
 [tg] 18-dekabr uchrashuvidan: [trek nomi] bo'yicha…     [Open]          ⋯
      ● Juma Recap · Editing the final post
Waiting for review · 0      (group hidden when 0)
Ready to publish · 0        (group hidden when 0)
Rules from your edits · 1
 ✦   Never add a motivational wrap-up paragraph…   [Add rule] [Not this]

THIS WEEK                                       Open Plan →
 Mon 21   [tg] 25-dekabr, juma: [vaqt], [manzil]…   ○ Idea
 Sat 26   [tg] 2026-yilning so'nggi juma…            ○ Idea
 5 of 7 days have nothing planned.  + Add idea
```

**Header (3 lines, no buttons)**
- Eyebrow: `{uzGreeting}, {firstName} · {weekday day month}`. "Tashkent" moves into the date's tooltip.
- H1, by state:
  - n > 0: "**{n} post(s) need you today**". n = unique posts across Late, Today, Waiting for review and Ready to publish. Proposed rules are not counted: they are not posts.
  - n = 0 and something is scheduled: "**You're clear for today**".
  - n = 0 and the brand has no posts: "**Let's plan {Month}**".
- Subline, one sentence built from what is true, joining at most two clauses:
  - "{late} is late." only when late > 0.
  - "Next post goes out {Mon 21 · 09:00}." from the earliest `scheduled_at`, or "Nothing is scheduled to go out yet."

**Section 1: Needs you.** The groups and order are the v1 groups without tabs: Late, Today, Waiting for review, Ready to publish, Rules from your edits. A group with 0 rows isn't rendered. When every group is empty, the section shows one line: "Nothing needs you today." plus a ghost **+ Add idea for tomorrow** (existing `AddIdeaPopover`).

**Row (56px, two lines).** It goes from eight parts to five:
1. Platform mark (16px, brand-coloured glyph, from `channels.platform` via `content_items.channel_id`). If there is no channel, a dashed grey circle with the tooltip "No channel: can't publish yet".
2. Line 1: title, truncated, with the full title in the tooltip.
3. Line 2, muted: rubric dot (the rubric bar colour, see `plan-v2.md` §4.2) · rubric name · reason (`itemReason`) · "1 day late" in `brand-ink` when late.
4. One primary action button, keeping v1's state table unchanged (Add notes / Write drafts / Open / Approve / Publish ▾).
5. `⋯` menu (Move date, Open editor, Copy text, Archive). Move date replaces the removed date chip.

The status glyph leaves the row. The group header and the reason already carry status, so v1 said it three times.

**Section 2: This week.** Show only days with posts (open or published, `planned_for` within the next 7 days; scheduled posts sit on their `scheduled_at` brand day, as on Plan). Each line reads: day · platform mark · title · status glyph + word. Then one summary line: "{k} of 7 days have nothing planned." with **+ Add idea** (opens the same popover with the first empty day pre-filled). If a campaign with `status='planned'` starts within these 7 days, add a line "✦ January meetup starts Thu 24" linking to the campaign. The header link "Open Plan →" goes to `/plan?view=calendar`.

### 4.2 Mobile (375)

- The header has the same three lines, with the H1 at 24px.
- The setup strip becomes a single line: "Setup 3/5 →", which opens a `Sheet` listing the steps.
- Row: line 1 is the platform mark + title (2 lines allowed). Line 2 is the meta. Line 3 is the primary action button at full width minus `⋯` (40px tall).
- This week: same list; the day sits on its own line above each post when titles wrap.
- No horizontal scroll: `document.documentElement.scrollWidth === 375`.

### 4.3 Empty and first-run states

| State | H1 | Body |
|---|---|---|
| New brand, setup incomplete | "Let's set up {brand}" | The setup strip expands into the 5-step checklist (the existing steps). Sections 1 and 2 are hidden |
| Setup done, no posts | "Let's plan {Month}" | One card: "Postbrain drafts a month of ideas from your rubrics." **✦ Plan {Month} with AI** (existing `proposeMonth` via `PlanMonthButton`) and "or add your first idea" |
| Posts exist, none need you | "You're clear for today" | "Next post goes out Mon 21 · 09:00." + section 2 |

## 5. Copy rules

The H1 is always a statement about today, never a greeting. Counts are plain text, not links. Say "Late", not "Overdue", to match Plan. Section labels are nouns; buttons are verbs.

## 6. Data: what is used, and changes needed

Everything comes from existing columns. Changes are to queries only:

| Need | Source | Change |
|---|---|---|
| Platform per row | `content_items.channel_id` → `channels.platform`, `channels.name` | Add `channel_id` to the `open` select in `home/page.tsx`. Change the `channels` select from `platform, external_id` to `id, name, platform, external_id`. Add `channel: {platform, name} \| null` to `HomeItem` in `types.ts` |
| Rubric colour | `rubrics.color` | Already selected |
| H1 count | `overdue`, `dueToday`, `review`, `ready` (already computed) | Count **unique ids** across the four. `ready` already excludes Late/Today rows, but `review` does not (`page.tsx` filters `needsYou` by `in_review` only), so an in-review post due today would count twice. In the list, show such a post once, in Late/Today, and exclude it from "Waiting for review" the same way `ready` does |
| Next post | earliest `scheduled_at` of `status='scheduled'` | Already computed (`nextPost`) |
| This week | `upcoming` (already computed) | Use `dayOf()` from `plan-rules.ts` so scheduled posts sit on their send day. v1 uses `planned_for` only, which is the bug Plan already fixed (P10) |
| Campaign in 7 days | `campaigns.starts_at`, `status` | Move the query from `rail.tsx` and filter to ≤ 7 days |

**No schema change is required.** Optional, not for the freeze: persistent dismissal of the setup strip needs `projects.setup_dismissed_at timestamptz` (named in v1 §5 #13).

## 7. Files affected

- `home/page.tsx`: the H1 by state; remove `StartButton`, `AiMenu` and the rail; add the channel mapping.
- `home/home-list.tsx`: two sections instead of `Tabs`; delete the keyboard footer.
- `home/item-row.tsx`: platform mark, meta line, no date chip, no status glyph.
- Delete `home/rail.tsx` and `rail-client.tsx`.
- Use the shared `PlatformMark` and the rubric `bar` colours from `plan-v2.md` §4.1–4.2.

## 8. Acceptance checklist (browser, demo account, UzTech)

- [ ] At 1440×900 and 1280×720 the H1 reads "2 posts need you today", and the page has exactly a header, a "Needs you" section and a "This week" section (plus Setup while incomplete).
- [ ] There is no Start button, no AI button, no tabs, no rail and no keyboard footer.
- [ ] Every row shows a Telegram mark. A post whose channel is null shows the dashed "No channel" mark with a tooltip.
- [ ] The H1 count equals Late + Today + Review + Ready rows on screen.
- [ ] "This week" places a scheduled post on its `scheduled_at` day, matching Plan.
- [ ] Approving the last review row changes the H1 without a reload. When the count reaches 0, the H1 reads "You're clear for today".
- [ ] At 375×812 there is no horizontal scroll, and action buttons are 40px tall.
- [ ] A fresh brand shows "Let's set up {brand}" and the checklist only.
- [ ] The console has no errors.
