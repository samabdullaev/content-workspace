# Brand brain: UX review and redesign spec

Sat 19 Dec 2026. Scope: `brain/*`, `src/lib/onboarding-questions.ts`, `src/lib/ai/prompts/brand.ts`, and `src/lib/ai/context.ts` (what the AI actually reads). This builds on `research/design/product-dashboards.md` §4/§8 and `dashboard-concepts.md` §5/§9 without repeating them. Where it differs from them, it says why.

## 1. The user's job

**Job:** make every draft sound like *this* brand without re-explaining it. The brain is setup, not daily work.

**How often:**
- **Once:** onboarding, about 2 minutes. It gates drafting (`items/[itemId]/actions.ts:68`).
- **Weekly, short visits:** accept proposed rules, fix a fact, add a good post as a sample.
- **Rarely:** rewrite the platform.

**First 3 seconds should answer:** Is anything waiting for me (proposed rules)? Does the brain look right (voice, plus guesses to confirm)? Where do I add a rule? Today the page opens on 15 open textareas and answers none of these.

## 2. Current problems

| # | Where | Problem |
|---|---|---|
| P1 | `page.tsx:28`, `brand-profile-form.tsx:49-68` | All 15 fields are always open as textareas: a ~2,200 px wall. There's no read mode, so editing is the default and the page demands attention. |
| P2 | `brand-profile-form.tsx:86-91` | The sticky save bar covers content ("Emotional benefits" in the screenshot). One global Save. No dirty state: "Saved ✓" never clears, and nothing warns about unsaved changes. |
| P3 | `brand-profile-form.tsx:74-80` | Native checkboxes for languages, though `ui/checkbox.tsx` exists. |
| P4 | `rules-list.tsx:90-96` | **Native `<select>`** for rule kind, though `ui/select.tsx` (Base UI) exists. |
| P5 | `rules-list.tsx:20` | "from your edit" sits in the flex row and squeezes the rule text to one word per line. |
| P6 | `rules-list.tsx:21-29`, `actions.ts:162-167` | A loud "Remove" on every row (11×) hard-deletes with no undo. Errors `throw` to the error boundary. |
| P7 | `actions.ts` | No update action: rules can't be edited, re-typed or paused. |
| P8 | `rules-list.tsx:80-88`, `page.tsx:19` | No grouping, filter or search. Evidence is fetched but shown only while a rule is proposed. |
| P9 | `page.tsx:30` | The `xl:sticky` rules column is taller than the viewport, so the add form can't be reached mid-scroll (needs a browser check). Below 1280 px, rules fall under all 15 textareas. |
| P10 | `page.tsx:32-44`, `actions.ts:121-143` | Voice samples are read-only and hidden when empty. A "Starting from zero" brand can never add samples, though drafts imitate them. |
| P11 | `brand.ts:36` | The AI's "Suggested:" guesses render as plain text, so unconfirmed guesses look like facts and feed every draft. |
| P12 | `brand-profile-form.tsx:17-23` | Course jargon (Message vs Essence, Rational/Emotional benefits, Attributes) has no helper text. |
| P13 | `actions.ts:83-88` | Onboarding inserts 6–10 rules as `active` with no review. The IA promises a review step. |
| P14 | `brand-onboarding.tsx:45, 65` | React 19 resets uncontrolled `<form action>` fields after the action, so an error ("Add a bit more…") likely wipes pasted posts (needs a browser check). |
| P15 | `brand-onboarding.tsx:17-22, 64-72` | Scratch path shows six textareas at once. The spec's voice picker is missing (`mvp-spec.md` §7.2). Up to a minute of waiting with only a pulsing icon. |
| P16 | `page.tsx:25` | Onboarding is one-way: you can't import more posts or rebuild. |
| P17 | `context.ts:45-63`, `prompts/draft.ts:29` | The user can't see what the AI receives, including the hidden anti-AI phrase list. |
| P18 | `page.tsx` | `brand_profiles.updated_at` exists but isn't shown. |

## 3. References

1. **Jasper Brand Voice** · https://help.jasper.ai/hc/articles/18618693085339-Brand-Voice
   - Splits *Memories* (facts) from *Tone & Style*, and shows output with and without the voice.
   - **Borrow:** a Voice card kept apart from the fact cards; with/without voice test.
2. **Copy.ai Brand Voice** · https://support.fullcast.com/copy-ai/docs/copyai-learning-hub.md
   - URL or pasted sample → "Analyze Brand Voice". Guidance asks for 300+ words.
   - **Borrow:** a material meter during import.
3. **Copy.ai Brand Voice UI** · https://layers.to/layers/cmihu12m00002jo0d1h0md3hy-copyai-brand-voice-ui
   - A preview paragraph with a "make it…" instruction.
   - **Borrow:** the test panel's instruction line.
4. **HubSpot Brand Voice** · https://knowledge.hubspot.com/branding/set-up-brand-voice-using-ai
   - A Writing Samples tab with "Upload a file / Browse existing content / Paste text", plus "Terms to avoid" and tone per channel.
   - **Borrow:** several ways to add samples.
5. **ContentStudio Brand Knowledge** · https://docs.contentstudio.io/article/1245-brand-knowledge-teach-ai-studio-your-brands-voice
   - Builds from connected social accounts' past posts. A "Source Materials" tab shows the last-synced date.
   - **Borrow:** Telegram import, and a source shown on each sample.
6. **Writer style guide** · https://support.writer.com/article/27-team-styleguide
   - Rules in category tabs, options left off when there's no preference. A guide applies only once it's *connected* to a voice.
   - **Borrow:** kind filters, pause instead of delete, an explicit "what's applied" view.
7. **Typefully Writing Assistant** · https://support.typefully.com/en/articles/14756434-writing-assistant
   - Learns from added samples *and posts written in the app*. Samples can be reviewed any time.
   - **Borrow:** "Add as sample" on published posts.
8. **Linear agent guidance** · https://linear.app/docs/agents-in-linear
   - Agents "automatically receive" the guidance, kept in a markdown editor with full history.
   - **Borrow:** a "What the AI sees" sheet and a brain history.
9. **Linear Triage Intelligence** · https://linear.app/docs/triage-intelligence
   - Dashed suggestions with a "Why" evidence popover.
   - **Borrow:** a source chip that opens a popover with the evidence.
10. **Notion Agent instructions** · https://www.notion.com/help/instructions-for-notion-agent
    - The instructions are just a page.
    - **Borrow:** a read mode that reads like a doc, not a form.
11. **Cal.com onboarding** · https://cal.com/help/quick-start/complete-onboarding
    - A live preview on the right updates as you type, plus "Skip for now".
    - **Borrow:** the split onboarding.
12. **Telegram data export** · https://core.telegram.org/import-export
    - Telegram Desktop exports `result.json`. Public channels also preview recent posts at `https://t.me/s/<handle>` (verified on t.me/s/telegram). It isn't an official API and can change.
    - **Borrow:** two ways to import past posts.

## 4. Redesigned spec

### 4.1 Structure

**Section cards in read mode with inline edit, not a long form.** The brain is read far more than written. I'm dropping two ideas from `dashboard-concepts.md` §5:
- **The 200px left nav:** too narrow next to the app sidebar at 1280.
- **The completeness ring:** a percentage nags.

### 4.2 Desktop (1280–1440)

```
Brand brain                            Updated 2h ago  [Test the voice] [⋯]
┌ Proposed from your edits · 2 ─────────────────────── [Review] ┐  only if > 0
┌ main 1fr ─────────────────────────┐ ┌ rail 400px ──────────────────┐
│ Voice (tone + samples)            │ │ Rules · 12                   │
│ Audience                          │ │ [All][Never 8][Always 2]     │
│ Brand platform                    │ │ [Style 2][Paused]  ⌕         │
│ Goals and rhythm                  │ │ rows (ScrollArea)            │
│ Languages                         │ │ [Never ▾][Add a rule…   ][+] │
└───────────────────────────────────┘ └──────────────────────────────┘
```

- **Rail:** `sticky top-5 max-h-[calc(100dvh-2.5rem)]`. Rows scroll in `ScrollArea`, and the add form is pinned at the bottom (fixes P9).
- **Header ⋯ (`DropdownMenu`):** Import more posts · Rebuild from material · What the AI sees.
- **Voice comes first** because drafts imitate it (Jasper's split).

### 4.3 Section cards

**Read mode:**
- The header has an **always-visible ghost "Edit"** button, never revealed on hover.
- Each field shows its label, a muted helper line, and the value clamped to 3 lines with "Show more".
- Empty fields show a dashed row: "Not set · Add".
- Values render as pills.

**Guesses (P11):**
- A value that starts with `Suggested:` shows a dashed orange **"Guess"** chip, with **Keep** (saves the value without the prefix) and **Edit**.
- The prefix is the AI's own stored marker, so nothing is derived.

**Helper lines (P12):**

| Field | Helper line |
|---|---|
| Message | The one idea people should remember. |
| Essence | What the brand is, in a sentence. |
| Tone of voice | 3–5 traits, each with what it is and isn't. |
| Rational benefits | What they get. |
| Emotional benefits | How they feel. |
| Attributes | Things you actually run: events, formats, products. |
| Key number | The one number that shows content works. |

**Edit mode:**
- Fields become autosizing textareas. Values become a pill input: Enter adds, Backspace removes the last.
- The footer has Cancel and Save. **⌘/Ctrl+Enter** saves, **Esc** cancels. With changes, Esc shows an inline "Discard changes?" row.
- One card edits at a time, and saves only its own fields: `saveBrandProfile` takes a partial payload validated per section.
- After a save: "Saving…" → "Saved" for 2 s → back to read mode, and the header stamp refreshes from `updated_at`.
- An error shows inline with `role="alert"`, and the values stay. `beforeunload` fires only while a card is dirty.

### 4.4 Voice samples (P10)

- **Layout:** a 2-column grid of excerpt cards, 6-line clamp. Each card has an always-visible ⋯ menu (Edit, Remove).
- **"Add sample" Popover:**
  - **Paste a post**
  - **From Telegram:** a public `channels.handle` → a server-side fetch of `t.me/s/<handle>` → 20 checkable cards
  - **From published posts:** `content_items` with status `published`
- **Empty state:** "No samples yet. Drafts copy rhythm and words from 3–8 real posts."

### 4.5 Rules rail (P4–P8)

**Proposed strip:**
- Dashed cards with the evidence quoted ("Because you changed: …"), and **Add rule** / **Not this**.
- On a focused card, `A` adds and `D` dismisses.
- When empty, the strip says "All caught up" for 3 s, then hides.

**Filter and search:** `Tabs` as a segment, with counts (All · Never · Always · Style · Paused), and a search input. `/` focuses it.

**Row (two lines, so the text gets the full width):**
- **Line 1:** a kind pill and the text. Click the text to edit inline: Enter saves, Esc cancels.
- **Line 2 (muted, 12px):** a source chip ("Learned from an edit · 12 Dec", "From onboarding", "Added by you"). The edit chip opens a Popover with the stored `evidence`.
- **⋯ menu:** always visible, low-contrast. Edit · Change kind ▸ · Pause · Delete.

**Delete:**
- Optimistic: the row disappears at once.
- A sonner toast "Rule deleted" with **Undo** re-inserts the row with the same kind, text, source and evidence.
- A failed delete puts the row back with a toast. Nothing throws.

**Add form:**
- Base UI `Select` for the kind, then an input. Enter submits, and focus returns to the input.
- The placeholder follows the kind: "Never open with a greeting" · "Always end with the meetup time" · "Short paragraphs, max 3 lines".

**Empty state:** "No rules yet. Edit a draft and Postbrain learns them, or add one here."

### 4.6 What the AI sees, and Test the voice

**What the AI sees (P17):**
- A 520px right `Sheet` renders `loadBrandContext().text` in mono.
- Below it, a collapsible "Always avoided phrases" section lists `AI_PHRASES`.
- Footer: "Sent with every draft, plan and adapt request."
- Read-only.

**Test the voice:**
- A `Sheet` with a topic input, an optional "Make it…" line, and a language `Select` limited to `profile.languages`.
- **Write test post** returns *Without brain* and *With brain* side by side.
- While running: skeletons and "Writing… about 10 s". On error: the AiError message and Retry.
- Nothing is saved. The footer says: "Uses 1 of your 60 daily AI actions."

### 4.7 Onboarding (P13–P16)

**Shell:** one card split **1fr | 380px**. The right side is a **Brain preview** whose rows fill in as the user answers (Cal.com).

**Path choice:** two radio cards, "I already post" and "Starting from zero", each with a "~2 min" chip. Arrow keys switch, Enter continues.

**"I already post":**
1. **Your posts:** tabs "From Telegram" (@handle → **Fetch posts** → checkable cards, the 8 longest pre-checked) and "Paste". A meter shows "6 posts · ~900 words · enough". Under 300 words it nudges for more.
2. **About the brand:** optional; you can skip it when the posts have 300+ words.
3. **Build.**

**"Starting from zero":**
- One question per screen in large type. Enter continues, Shift+Enter adds a new line, plus a Skip link and 6 progress dots.
- Each answer appears **verbatim** in its preview row (no AI). For example, Q2 fills Audience.
- Then the voice picker (phase 2, see §5).

**Inputs:** controlled state mirrored to `sessionStorage` by `projectId`, so errors and refreshes never wipe them (fixes P14).

**Building:**
- "Reading 6 posts and your bio…", with elapsed seconds after 10 s.
- No fake step checklist: it's a single call (`actions.ts:67`).
- On error: **Try again** with the inputs intact, and **Edit answers**.

**Review:**
- The filled brain in read-mode cards, with guesses flagged.
- Rules arrive as **proposed** (fixes P13): "Postbrain found 9 rules. Keep the ones that sound like you." Each has a checkbox, all checked by default; the button is **Keep 9 rules**.
- Then **Continue to Plan →**.

### 4.8 Mobile (375)

- The stamp moves under the title. Actions go into ⋯, and "Test the voice" becomes an icon button.
- Sticky `Tabs`: **Rules** · Profile · Samples. Rules is the default tab when proposals exist (with a count dot).
- Edit mode opens a 90dvh bottom `Sheet` with Save and Cancel pinned. Tap targets are at least 40px, and ⋯ menus stay visible.
- In onboarding, the preview collapses into a "Brain preview · 3/5" bar that opens a Sheet.

### 4.9 Primitives

- **Use the installed base-nova components:** `Card`, `Button`, `Textarea`, `Input`, `Select`, `Checkbox`, `Tabs`, `DropdownMenu`, `Popover`, `Sheet`, `ScrollArea`, `Badge`, `Skeleton`, `sonner`.
- **Add:** `switch` via `npx shadcn add`.
- No native `select`, checkbox or date input.

## 5. Functionality additions, ranked

| # | Addition | Impact | Effort | Schema change |
|---|---|---|---|---|
| 1 | Native select and checkboxes → Base UI `Select` / `Checkbox` | High (owner ask) | S | No |
| 2 | Onboarding rules land as `proposed` + review screen | High | S | No (`status` exists) |
| 3 | Guess chip with Keep on `Suggested:` values | High | S | No |
| 4 | Keep onboarding inputs on error | High | S | No |
| 5 | Editable voice samples | High | S | No for now (`voice_samples text[]`) |
| 6 | Rule rows: ⋯ menu, inline edit, change kind, delete + Undo | High | M | No (`brand_rules_write` is `for all`) |
| 7 | Section cards, read mode, per-section save | High | M | No |
| 8 | Rule filters, search, evidence popover | Med | S | No |
| 9 | "What the AI sees" sheet | Med (trust) | S | No |
| 10 | Test the voice | High (demo) | M | No; `ai_usage.action = 'voice_test'` (text column) |
| 11 | Telegram public-channel import | High for import | M | No; uses `channels.handle`. Not an official API, so keep Paste as the fallback |
| 12 | Scratch flow, one question per screen, live preview | Med | M | No |
| 13 | Pause rules | Med | S | **Yes:** `alter type rule_status add value 'paused'`. `context.ts:11` already loads only `active` |
| 14 | Rule "last changed" | Low | S | **Yes:** `brand_rules.updated_at timestamptz not null default now()` + `set_updated_at` trigger |
| 15 | Samples with language and source; "Add as sample" from published posts | Med | M | **Yes:** table `voice_samples (id, project_id fk, body text ≤4000, language content_language, source text check in ('onboarding','manual','telegram','published'), item_id fk null, created_at)`. Migrate the array, then drop `brand_profiles.voice_samples` (single source of truth) |
| 16 | Brain history and per-section stamps | Med | L | **Yes:** `brand_profile_versions (id, project_id, snapshot jsonb, changed_fields text[], changed_by uuid, created_at)`. Until then, show only `updated_at` |
| 17 | Voice picker (3 voices → pick → dislike chips → never-rules) | High (spec Must) | L | No |
| 18 | Rebuild / import more after onboarding | Med | M | Optional: `brand_profiles.onboarding_material jsonb` |

**Do first:** 1–5 (small, no schema change, the owner's explicit complaints), then 6–7, then 10–11 for the demo.

## 6. Acceptance checklist (browser)

Test at 1280×720, then 375×812, on the demo brand (UzTech) and on a new project. Check the console after each step.

**Page and sections**
- [ ] The page opens in read mode with no textareas visible. The header shows "Updated …".
- [ ] Edit Audience → change a word → ⌘Enter → read mode shows it → reload keeps it. Other sections are unchanged.
- [ ] Esc while dirty asks to discard. Navigating away while dirty is guarded.
- [ ] A `Suggested:` value shows the Guess chip. Keep removes the prefix in the DB.

**Rules**
- [ ] `document.querySelectorAll('select, input[type=checkbox]').length === 0`.
- [ ] Every row's ⋯ is visible without hover. Hovering hides nothing.
- [ ] Add a Never rule via the custom Select → it shows under the Never filter and the count rises.
- [ ] Edit the rule inline, change its kind, delete it → Undo restores it. Delete again → it's gone after reload.
- [ ] The Always filter and the "emoji" search narrow the list. `/` focuses search.
- [ ] An item edit proposes a rule → it shows with its evidence. Add rule → the chip's popover shows the same evidence.
- [ ] With 15+ rules, the add form is reachable at every scroll position.

**Samples, AI view and voice test**
- [ ] Samples: add, edit and remove. A scratch brand shows the empty state.
- [ ] "What the AI sees" matches `loadBrandContext` (spot-check one rule and one sample).
- [ ] Test the voice returns two posts and writes one `ai_usage` row. An error shows Retry.

**Onboarding**
- [ ] A short paste errors, and the text is still there.
- [ ] A Telegram public handle lists posts. A bad handle shows an inline error.
- [ ] Scratch: Enter advances, and answers fill the preview.
- [ ] Review: rules are proposed. Kept rules become active, unchecked ones are dismissed. Continue lands on Plan.

**Mobile**
- [ ] Tabs are sticky. Rules is the default tab when proposals exist.
- [ ] The edit Sheet's Save stays visible above the keyboard.
- [ ] No horizontal scroll.
