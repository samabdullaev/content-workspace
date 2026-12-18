# Design references: core screens for Postbrain

Researched 19 Dec 2026. **[F]** = read on a cited page; **[I]** = inference/recommendation; [F, excerpt] = search excerpt where the help centre blocked the fetcher.

---

## 1. Workspace shell and navigation

**References**
- **Linear [F]:** the workspace switcher is a top-left dropdown. Teams own their statuses, triage and views, and each team is a section in the sidebar. A "view" is a saved filter over the same data.
- **Notion [F]:** the workspace-name menu switches, creates and adds accounts; sidebar: Search (⌘K), Home, Teamspaces, Private, Shared, Settings, Bin.
- **Typefully [F, excerpt]:** a top-left "social set" switcher. Each set loads its own drafts, posts, analytics and schedule. You can also switch with ⌘K, the set's name, then Enter.
- **Planable [F]:** each brand or client is its own workspace, with its own pages, calendar, members, approval setting and labels.

**Recommendation [I]**
- **Project = workspace.** Put the switcher top-left: avatar, name and a type badge (Personal / Startup / Community), plus ⌘K "Switch to…". The URL carries the project (`/p/[slug]/plan`).
- **Sidebar:** **Capture** button (`C`), Inbox, Plan, Campaigns, Rubrics, Brand brain, Channels, with Settings and the user menu at the bottom.
- **Month, Board and List are views of one `content_items` query** (Linear's model), not separate pages.
- **Avoid Buffer's all-brands-mixed calendar.** One project at a time keeps every AI call scoped to one brain.

## 2. Brand brain

**References**
- **Jasper [F, excerpt]:**
  - Splits the brand into **Memory** (facts: products, audiences, company) and **Tone & Style** (e.g. "Helpful, but not bossy").
  - Takes up to 8 examples (text, file or URL); its help suggests 3–5 are enough.
- **Averi Brand Core [F]:**
  - Tabs: Company Details, Brand Voice, ICPs, **Brand Negatives** (words, topics and tones to avoid), Competitors, General Info, Links.
  - Onboarding scans your website and pre-fills suggestions for you to confirm or edit.
- **Writer [F, excerpt]:** style rules apply only once attached to a voice profile.
- **Typefully [F]:** learns from your samples and the posts you write. Users can **review and edit the learned style guide** in Settings, and it remembers "phrases to avoid".
- **Ferryman [F, prior]:** opaque "writing avatar" from post history.

**Recommendation [I]**
- **Tabs:** Platform · Audience · **Rules** (the hero tab) · Voice samples · Goals & rhythm. This is Jasper's split between facts and voice, laid out as Averi's tabs.
- **Rules are a list, not a textarea.**
  - Each rule is an `Item` showing the text, a kind badge (never / always / style), a source badge (onboarding / edit / manual) and a date.
  - `proposed` rules sit on top with Accept / Dismiss.
- **Onboarding opens on two Cards:** "I already post" and "Starting from zero".
  - The import path works like Averi: paste a URL and posts, then review pre-filled fields marked "from your site".
  - The scratch path is a stepper, followed by the 3-voice picker.
- **Avoid an opaque avatar**; a visible, editable brain is our pitch.

## 3. Plan: calendar and status board

**References**
- **Buffer calendar [F]:**
  - Week/Month toggle at top-right; drag a post to reschedule.
  - Filters for channels, post type (Drafts / Scheduled / Pending approval…) and tags, with an active-count badge and Reset.
  - A beta **"No Date"** list holds undated drafts and approvals.
  - An empty week shows **"Add a Post" slots** that open the composer with channel and time pre-filled.
- **Buffer board [F]:** group by Status, Tag or Channel; old cards hide behind "Show them".
- **Planable [F]:**
  - Views: Feed, Calendar (month/week), Grid, List.
  - Every post shows its approval state (draft / pending / approved). Approval can be optional, required or multi-level.
  - Colour labels make the calendar scannable.
- **Linear board [F]:** status columns that can be regrouped. Cards show no description, and **Space** opens a peek. Empty columns can be hidden.

**Recommendation [I]**
- **One Plan page** with a ToggleGroup: **Month · Board · List**. Month is the default.
- **Ideas look different from planned posts.**
  - AI-proposed ideas are **dashed, muted cards** with ✓ / ✕ on hover and "Accept all" in the header.
  - Accepted items become solid cards with their rubric's colour.
  - A right panel, **"No date"**, holds undated ideas that can be dragged onto a day.
- **Board columns are our 6 statuses.** Published is collapsed.
- **Cards show:** title, rubric dot, channel icon, EN/UZ chip and the text/media/design checks. Clicking a card opens a **Sheet** peek.
- **Empty month:** show "Add" slots on days, as Buffer does.

## 4. Draft editor: 3 options, previews, edit → rule

**References**
- **Notion AI [F]:**
  - An AI edit appears **next to the original** so you can compare before you replace.
  - Its help mentions accept, discard and try again.
- **Typefully [F]:**
  - Select text to rewrite or "make it punchier" (⌘J).
  - A Writing Assistant chat sidebar, with voice input.
  - The agent editor answers a comment with **two rewrite options** [F, excerpt].
- **Linear Triage Intelligence [F]:**
  - Suggestions appear in a pane under the title.
  - Each has Accept / Decline / view reasoning, and hovering explains why.
- **sergebulaev/linkedin-skills [F]:**
  - `rubric.md` stores rules with **severity (severe / mild), source (edit / complaint / analysis) and date**.
  - "No skill writes to rubric.md on its own." It proposes a rule, shows what the proposal rests on, and writes only after a yes.
  - The writer offers 2–3 hooks and marks `[MY TAKE]` where the author's opinion is missing, instead of inventing one.
- **Typa [F]:** every draft waits for "You approve" (approve / tweak / reschedule) and it never auto-publishes. Brand voice is a toggle ("Brand voice · on").

**Recommendation (the demo screen) [I]**
- **Layout:** Resizable panes, with raw material on the left (always visible) and the draft on the right.
- **Options:**
  - Show **3 Cards side by side** (Tabs on mobile), badged **Typical / Bold / Rare**, each with "Use this".
  - After a pick, the other two collapse into "2 other options".
  - A missing opinion becomes a `[your take]` placeholder.
- **Preview:** Telegram and LinkedIn Tabs under the editor. Use Cards styled like each feed (avatar, name, "see more" cut-off) with a live character count that turns red past the limit.
- **Edit → rule:**
  - On save, show an **inline Card**, not a modal: "From your edit: 2 rules for the brain".
  - Each rule shows a diff snippet as evidence, with **Save / Edit / Dismiss**. This is the Linear accept/decline-with-reason pattern.
  - Never save a rule without that click.
- **Approve bar:** a sticky footer with status, Request review / Approve, and Publish now / Schedule (Date Picker).

## 5. Capture and inbox

**References**
- **Things Quick Entry [F]:** a global ⌃Space shortcut opens a title + notes field. ⌘Return saves and Esc discards. Autofill attaches the current page's link.
- **Todoist Quick Add [F]:** press `Q`. Inline tokens set fields as you type: `#project`, `@label`, natural-language dates, `p1`.
- **Linear Triage [F]:** Accept (1) / Decline (2) / Duplicate (3) / Snooze (H).
- **Typa [F]:** capture via iMessage, Slack, call or web; a voice note or link becomes a draft.

**Recommendation [I]**
- **Capture Dialog on `C`:** a textarea, a project Combobox (defaults to the current project), an optional rubric, and Save to inbox / Save & draft (⌘Enter).
- **Inbox list** with Linear-style actions: **Plan it** (1) · **Draft now** (2) · **Archive** (3). Telegram-bot captures land in the same list.

## 6. First run and empty states

**References [F]:**
- A first-use empty state should drive one action, not just explain (Smashing).
- It should say what the space is for, why it is empty, and what fills it (Kompassify).
- Sample content lets people explore straight away (UX Planet).
- Averi claims under 30 minutes of setup; we should beat it by far.

**Recommendation [I]**
- **Under 2 minutes:** create project → paste URL + 3 posts → watch the brain fill in → Suggest rubrics → Propose this month.
- **Setup checklist** as a Progress bar in the sidebar footer: Brain · Rubrics · Plan · First draft · Telegram.
- **Every empty page uses Shadcn `Empty`** with one AI action, for example "Propose January from your 5 rubrics".

## 7. Shadcn per screen

**What's available (checked 19 Dec):**
- The blocks site lists **Featured, Sidebar (sidebar-01…16), Login (login-01…05), Signup**.
- `/blocks/calendar` returns 404. The `Calendar` component is a React DayPicker date picker with no event grid.
- So **the month grid and the board are composed from Card + CSS grid**; there's no block for them.
- `sidebar-07` ships `team-switcher.tsx`, `nav-projects.tsx` and `nav-user.tsx`. `dashboard-01` already depends on `@dnd-kit/core`, so drag and drop needs no new library.

| Screen | Blocks | Components |
|---|---|---|
| Shell | **sidebar-07** (collapses to icons; team switcher = project switcher) | Sidebar, Dropdown Menu, Command (⌘K), Avatar, Kbd, Breadcrumb |
| Auth | **login-03** or **login-05** (email only) + Signup | Field, Input, Input OTP |
| Home | **dashboard-01** as skeleton | Card, Chart, Data Table, Progress |
| Brand brain | — | Tabs, Field, Textarea, **Item**, Badge, Button Group, **Empty** |
| Onboarding | **login-04** two-column layout for the welcome screen | **Questionnaire** (new: multi-step, choice/freeform/skip), Card, Radio Group, Progress, Skeleton |
| Rubrics | — | Data Table, Sheet, Select, Slider |
| Plan | **sidebar-15** (left + right sidebars; right = "No date") | Toggle Group, Card, Badge, Popover, Scroll Area, Date Picker, Sheet |
| Draft editor | — | Resizable, Tabs, Card, Collapsible, Textarea, Toast |
| Capture/Inbox | — | Dialog, Combobox, Command, Item |

## 8. Visual directions

**Font check (19 Dec):** I downloaded every Google Fonts subset and checked each for **ʻ (U+02BB, oʻ/gʻ)**, ʼ, ‘ and **Ўў Ққ Ғғ Ҳҳ**.
- **Pass:** Inter, Inter Tight, Onest, IBM Plex Sans/Mono, Source Serif 4, Lora, Spectral, Commissioner, Montserrat.
- **Fail:**
  - **Geist** (the Next.js default), Golos Text and PT Serif lack U+02BB.
  - Manrope, Unbounded and Wix Madefor lack Uzbek Cyrillic.
  - Fraunces, Instrument Serif, DM Sans: no Cyrillic.
- **Replace Geist.**

### A. "Paper & Ink": calm editorial
- **Mood:** trustworthy, literate, quiet.
- **References:** Typefully, Notion.
- **Type:** **Source Serif 4** for headings, drafts and previews; **Inter** for UI.
- **Palette:**
  - `--background #FAF8F4` · `--card #FFFFFF` · `--foreground #1C1B19`
  - `--muted #EFEBE3` / muted-fg `#6B665C` · `--border #E4DFD5`
  - **`--primary #1F3A5F`** (ink navy) · `--accent #E9E3D6` · `--sidebar #F3EFE7`
  - `--destructive #B42318` · success `#2F7D5B`
- **Option badges:** Typical = outline, Bold = navy, Rare = ochre `#B7791F`.

### B. "Lapis": Samarkand tile, modern
- **Mood:** local pride, bright, confident, clean.
- **References:** Linear (restraint); Telegram (a blue users already trust).
- **Type:** **Onest** for UI and headings; **IBM Plex Mono** for dates, counts and limits.
- **Palette:**
  - `--background #FFFFFF` · `--sidebar #F3F6FB` · `--foreground #0F172A`
  - muted-fg `#5B6474` · `--border #E2E8F0`
  - **`--primary #1E4FA3`** (lapis) · `--accent #E6F4F5` / accent-fg `#0B7A85` (turquoise)
  - gold `#C8963E`, used only for "Rare" and the edit → rule card · `--destructive #C2362B`
- **Charts and rubric colours:** `--chart-1..5` = lapis, turquoise, gold, terracotta `#B5543A`, slate `#64748B`.
- **Radius:** `0.75rem`.

### C. "Graphite & Signal": dark, operator-grade
- **Mood:** focused, fast, builder.
- **References:** Linear, Raycast.
- **Type:** **Inter Tight** for headings, **Inter** for body, **IBM Plex Mono** for metadata.
- **Palette (`.dark` default):**
  - `--background #0E0F11` · `--card #16181C` · `--sidebar #121316`
  - `--foreground #E8E8EA` · muted-fg `#8B8F98` · `--border #26292F`
  - **`--primary #F5A524`** (amber; fg `#1A1305`) · success `#3DD68C` · info `#4C9AFF` · `--destructive #F0524F`
  - Light mode: primary `#C27C0E` on `#FAFAFA`.
- **Status badges:** idea grey, drafting blue, review amber, approved green.
- **Risk:** feels cold to non-technical founders.

**Pick [I]: B (Lapis)**: not AI-purple, echoes Telegram and Uzbek identity, projector-friendly in light mode. Borrow A's Source Serif 4 for the draft text only.

---

## Sources
- Linear: https://linear.app/docs/conceptual-model · https://linear.app/docs/triage · https://linear.app/docs/board-layout · https://linear.app/docs/triage-intelligence
- Notion: https://www.notion.com/en-gb/help/navigate-with-the-sidebar · https://www.notion.com/help/calendars · https://www.notion.com/blog/the-design-thinking-behind-notion-ai · https://www.notion.com/help/notion-ai-faqs
- Typefully: https://support.typefully.com/en/articles/14756434-writing-assistant · https://support.typefully.com/en/articles/8717640-connect-multiple-accounts · https://typefully.com/changelog/ai-rewriting-on-all-platforms-92
- Buffer: https://support.buffer.com/articles/how-to-use-buffers-calendar-feature-FSSKbH32DN · https://support.buffer.com/articles/using-board-view-in-publish-xm45YDFTDM
- Planable: https://planable.io/guides/planable-workspaces/ · https://help.planable.io/hc/en-us/articles/21715422011804-How-users-leverage-custom-views
- Later/Planoly: https://later.com/social-media-glossary/drag-drop/ · https://help.planoly.com/knowledge/how-to-use-drag-drop-scheduling
- Jasper: https://help.jasper.ai/hc/en-us/articles/18618693085339-How-to-use-Voices · https://www.jasper.ai/blog/introducing-brand-voice
- Averi: https://help.averi.ai/docs/brand-core/what-is-brand-core · Writer: https://support.writer.com/articles/2086260283-how-to-connect-your-style-guide-and-terms-to-a-voice · Simplified: https://simplified.com/brand-brain
- Typa: https://typa.ai · linkedin-skills: https://github.com/sergebulaev/linkedin-skills (README)
- Things: https://culturedcode.com/things/support/articles/2249437/ · Todoist: https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz
- Empty states: https://smashingmagazine.com/2017/02/user-onboarding-empty-states-mobile-apps · https://kompassify.com/blog/empty-states-guide · https://uxplanet.org/everything-you-need-to-know-about-empty-state-design-af05bee42429 · https://nngroup.com/articles/empty-state-interface-design
- Shadcn: https://ui.shadcn.com/blocks · /blocks/sidebar · /blocks/login · /docs/components · /docs/components/questionnaire · /docs/components/empty · /docs/components/calendar · registry JSON `r/styles/new-york-v4/sidebar-07.json`, `dashboard-01.json`
- Fonts: https://fonts.google.com/metadata/fonts plus a glyph check of the downloaded subset files
- Prior: `docs/research/postaxis-ferryman.md`, `docs/research/competitors.md`
