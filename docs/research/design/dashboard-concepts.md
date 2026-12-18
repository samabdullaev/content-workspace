# Dashboard and app concepts: per-screen specs for Postbrain

Researched Sat 19 Dec 2026. Scope: the screens inside the app (Home, Plan, editor, brain, rubrics, channels, campaigns, onboarding, empty states). This adds to `app-references.md` and `component-references.md` and does not repeat them.

**How I looked.** I looked at every reference below as an image (downloaded and opened). Dribbble, Behance and Pinterest all block scripted access (Dribbble returns a WAF challenge, Behance and Pinterest return 403), so I saw Dribbble shots through **Muzli's mirrored thumbnails** (800px) and the rest on **layers.to**. Mobbin needs a login. I could not open the Tasklify shot itself, so where it is mentioned below, that is from the founder's description. All specs use the tokens already in `src/app/globals.css` (`--frame #efeeea`, `--panel #f8f7f5`, `--brand #ff5a1f`, `--brand-soft #ffe7dc`, `--brand-ink #b23d0c`, `--border #e7e5e0`, radius 12px).

---

## 0. Sources (code → URL)

| Code | What | URL |
|---|---|---|
| A1 | Atrium, AI executive "run your day" | https://dribbble.com/shots/27882811-Atrium-Run-your-day-in-10-seconds-AI-Executive-Dashboard |
| A2 | Kept, accounting overview | https://dribbble.com/shots/27925834-SAAS-Dashboard-kept |
| A3 | AI inbox ("36 need a reply") | https://layers.to/layers/cmxskkttz005xto0gs6yv5tcz-ai-inbox |
| A4 | Stroke team schedule | https://dribbble.com/shots/27940127-AI-Powered-Team-Scheduling-Dashboard-Design |
| A5 | Driftwork agent dashboard | https://dribbble.com/shots/27905826-AI-Agent-Dashboard-Driftwork |
| A6 | Karniva task dashboard | https://dribbble.com/shots/27808505-AI-Workflow-Project-Management-Dashboard-UI-Design |
| B1 | Kanva board (tilted drag card) | https://layers.to/layers/clpih47sm001ml10gm31vr60u-kanban-board-close-up-1 |
| B2 | FourAxis kanban | https://layers.to/layers/cm70forod0008jy0cg8ziz8jz-project-management-saas-kanban-board-uiux-design |
| B3 | Uxerplan board | https://layers.to/layers/cm1bnvi4e000al80mwh9n6pb1-ai-project-management-dashboard |
| B4 | Floating batch action bar | https://layers.to/layers/clutqnfa20016l40djuhzlmd3-batch-action-bar |
| B5 | Status pills with icons | https://layers.to/layers/cmcbzinj10002l20emfoy4vep-status-exploration |
| B6 | Chunky tag pills | https://layers.to/layers/cls02swzx001yl70m52k4mhyx-tags-component |
| C1 | Unprocrast week calendar | https://layers.to/layers/clsm8fv7o000cl60dw9sunnl3-unprocrast-project-task-calendar-view |
| C2 | Calendar project tracking (today badge) | https://layers.to/layers/cm0wn69n70024mj0cjsbjlk63-calendar-project-tracking-dashboard |
| C3 | Tasky week (hatched empty slots) | https://layers.to/layers/cm3funu7r001emd0c1gipt3xr |
| C4 | Clario month grid | https://layers.to/layers/cm8pc7851000cle0cn76qz3s6-clario-calendar-design |
| C5 | Timeline view (today pin, hatched weekend) | https://layers.to/layers/clukmt74z00akia0dtzf4hqdl-timeline-view-task-management-dashboard |
| E1 | Supergrow write post + live preview | https://layers.to/layers/clq3tvrya0031l10c7rhuwy6p-ai-rewrite |
| E2 | AI rich-text bubble menu | https://layers.to/layers/cm5nrbap10008ky0cs8ej7eks-ai-rich-text-editor- |
| E3 | "Ask AI" floating toolbar | https://layers.to/layers/cmd79awzs0004ju0acwfostcv-ai-highlight-text-edit |
| E4 | Agent run step list | https://layers.to/layers/cmxdbuzrq000lot0gj173xfqi-ai-agent-run-micro-interactions-light |
| E5 | Version history timeline | https://layers.to/layers/clhgcix59000dmc0c8vndc6re-version-history-timeline |
| E6 | Progress indicator modal | https://layers.to/layers/cm5bpe3dg000cmb0by5qk5bo1-progress-indicator-modal |
| V1 | Copy.ai brand voice | https://layers.to/layers/cmihu12m00002jo0d1h0md3hy-copyai-brand-voice-ui |
| V2 | Copy.ai template cards ("ADDED") | https://layers.to/layers/cmglq7nzv0002l40e50seq91t-copyai-workflow-template-cards |
| V3 | SnapCraft brand-kit panel | https://layers.to/layers/clvadjbkw000wl10dm8rl0uhp-snapcraft-drag-drop-content-creation-dashboard |
| V4 | Double-sidebar settings | https://layers.to/layers/cltxqflc1003tjr0ltjdhf1pj-double-sidebar-settings |
| V5 | Idea board (pastel cards) | https://layers.to/layers/cma3q6hp20008l20dxki5l8h0-idea-board |
| V6 | "Choose your starter pack" stamp card | https://layers.to/layers/cm7ukzjj6000clc0c2m63iokg-choose-your-starter-pack |
| H1 | Untitled UI "Add integrations" split modal | https://layers.to/layers/clu4ywt2l003kl10c04o3j2dw-your-integrations |
| H2 | Discord setup (permissions + connection art) | https://layers.to/layers/clldganfi000flb0c30cpnumv-discord-setup |
| H3 | Settings › integrations grid | https://layers.to/layers/clas6flzj0001mj0c86xgft2s--settings-integrations |
| K1 | Eurekads campaign timeline | https://layers.to/layers/cm84q153y0008l50ccqcy4l00-client-view-eurekads |
| K2 | "Launch Week" gantt | https://layers.to/layers/clt8jtprf0043l40chhbhv1x0-gantt-chart-animation |
| O1 | Setup wizard (left-rail stepper) | https://layers.to/layers/clrp07y6m004rjj0iv9ae2kl5-signup-wizard-wip |
| O2 | Onboarding checklist "2 of 3 complete" | https://layers.to/layers/cmm3llvcq0004kw0e8p48oide-onboarding-checklist |
| O3 | Champ Assist question screen | https://layers.to/layers/cme2oiqv4000sl8093w30q4z4-desktop-16 |
| O4 | Krea agent onboarding (time-aware prompt) | https://recent.design/i/t865vsj-krea-agent-onboarding |
| X1 | Fanned icon tiles empty state | https://layers.to/layers/cm2erp3ht000wle0ddqvynaih |
| X2 | Orange line illustrations | https://layers.to/layers/clrjo5qwi002bjx0czmhgbgu0-empty-states-illustrations |
| X3 | Interactive empty state (handwritten hint) | https://recent.design/i/yb741sq-interactive-empty-state |
| X4 | Dashed "Continue application" draft card | https://layers.to/layers/cm0292k84000ml50dm87w07he--draft-state |
| X5 | Segmented, hatched progress card | https://layers.to/layers/cm2yqg77q000vjk0bf4fb33cu-project-progress-widget |

---

## 1. Home ("Today")

**Borrow**
- **A1 Atrium**, the best fit overall. A date eyebrow, a big "Good morning, Daniel", then an AI brief card that writes **one sentence about what needs you** ("Three things need you today…") with three action chips. Next to it a **"Needs your approval (3)" card with the top item and black Approve + outline Review buttons**. Below sits "Today's priorities" as checklist rows, each with a status pill and a verb button (Open, Decide).
- **A2 Kept.** A one-line subtitle under the greeting ("October closes in 2 days. Six questions need you first.") and a black CTA that **counts the work** ("Answer 6 questions"). Also a segmented progress bar ("6 of 7 accounts").
- **A3 AI inbox.** Tab pills with counts ("Needs you 36 · Waiting 12"), plus a meter made of **tick bars** ("Drafts by Claude, 17 of 24 used today").
- **A4 Stroke** and **A5 Driftwork.** A month-progress bar with a "today" marker, a single **black "Next meeting" card** as the only dark element, and orange **hatched progress bars**.

**Spec**
- **Header (no card):** an eyebrow ("Saturday · 19 December"), then H1 "Good morning, Sam" in Inter Tight 32/600. Below it one generated sentence: "3 posts need you today · 2 drafts wait for approval · Tuesday has no post yet." Right side: a black CTA **"Start today (3)"** and a ghost button "✦ Plan with AI".
- **Row 1 (above the fold), 2/3 + 1/3:**
  - *Brief card.* The gradient AI icon, then 2–3 lines naming specific items as links, then chips ("Draft the meetup recap", "Fill Tuesday", "Review rules").
  - *Waiting for approval.* A count badge, the top item (rubric dot, title, channel, "due 18:00"), black **Approve** and outline **Open**, then "+2 more →".
- **Row 2, three cards:**
  - *Today's queue.* Checklist rows: status-glyph pill, title, one verb button.
  - *This week.* A 7-day strip. Each day is a column of post dots in rubric colours, with an orange "Now" pill on today. An empty cadence day is hatched and its label reads "+ fill".
  - *Plan progress.* "December · 12 of 20 planned", drawn as a segmented bar: published solid black, scheduled grey, ideas hatched, empty light.
- **Row 3:** *Rules learned recently* (the last 3 rules, each with "from your edit · Tue" and Undo) and *Upcoming posts* (a dense list of the next 5).
- **Stats:** do not use Tasklify's 4 vanity stat cards. Put the four numbers into the header as clickable count chips (Due today / Waiting / Scheduled this week / Ideas), each linking to a filtered Plan.
- **Density:** at 1280×720, the header and rows 1–2 fit. Cards use 20px padding on a `--frame` canvas.

## 2. Plan · board

**Borrow**
- **B1 Kanva**, the Tasklify detail done right. The dragged card is **rotated about 4°, lifted with a shadow, and shows a grab cursor**. Where it came from, a **dashed placeholder** stays.
- **B2 FourAxis.** Each column has a **very faint tint of its status colour**, a coloured dot and a count in the header, and "+ …" in the header.
- **B3 Uxerplan.** View tabs (Board · List · Calendar · Table) sit under the title, with **"Generate with AI" as an outline button beside the solid primary**.
- **B4 batch bar.** A dark floating bar with keyboard hints, used for bulk accept and reject.
- **B5/B6.** Each status pill has its own icon glyph, so colour is never the only signal.

**Spec**
- **Top bar:** breadcrumb (UzTech ▸ Plan), avatars, black "New post", and an outline "✦ Plan this month".
- **Title row:** "December" with ‹ › arrows. A segmented control (Board · Calendar · List) on the left, filter chips (Rubric, Channel, Language UZ/EN) on the right.
- **AI proposals tray:** shown only when there are proposals. It is a collapsible strip above the board: "✦ Postbrain proposed 8 ideas". Proposal cards are **dashed**, with ✓ and ✕ buttons. Selecting several brings up the floating dark bar (B4): "Accept 5 · Reject · A / R".
- **Columns:** Idea · Drafting · In review · Approved · Scheduled · Published. Each column is 272px wide on `--panel` with a 12px radius. The header is a soft status pill with a glyph and a count. "+ Add" sits at the bottom of Idea only.
- **Card** (white, 1px border):
  - a 3px rubric-colour left edge, and a rubric chip;
  - the title, clamped to 2 lines;
  - a meta row: channel glyph, a `UZ` or `EN` mono chip, and a date chip tinted by urgency (grey, then amber under 2 days, red when overdue);
  - a footer with an avatar, a 💬 count, and "3 options" when drafts exist.
- **Interactions:** drag between columns (dnd-kit). Moving a card into Approved without approval opens the approve dialog. Hover shows a quick "Open" arrow.

## 3. Plan · calendar

**Borrow**
- **C1 Unprocrast.** Each day header has a summary ("SUN 5 · 7 tasks"). It has a red **now-line** and a **small-caps coloured category label** above each event title.
- **C2.** Today is an **orange filled number badge**.
- **C3 Tasky.** Empty slots are **hatched**, which looks playful and still reads as "free".
- **C4 Clario.** A month grid with 2 chips and then "+N more".
- **C5.** A today pin with a vertical line, and hatched weekends.

**Spec**
- **Default view:** the month grid. Week is a toggle.
- **Day cell:** the date number at top-left, with today as a 24px `--brand` circle. Up to 3 post chips (rubric dot, time, truncated title, status glyph), then "+2". Past days show `--panel` with muted text.
- **Cadence gaps:** a day a rubric expects (for example "Tuesday tip") but that has no post gets a **hatched cell with a ghost "+ Tuesday tip"**. One click creates that idea.
- **Right drawer:** "Unscheduled ideas" (300px, collapsible). Drag an idea onto a day to schedule it.
- **Week view:** C1-style day headers with counts, and the orange now-line.

## 4. Post editor

**Borrow**
- **E1 Supergrow.** The editor is on the left and a **live platform post preview** on the right, with a device toggle, a "Check score" pill and "Copy text". Its footer holds Save as draft, Schedule and Publish.
- **E2/E3.** A bubble menu on text selection: Rewrite · Shorter · Change tone (with emoji tone labels), and an "Ask AI" chip with a small orb.
- **E4.** The agent run as a **step checklist with a "Running · 0:04" pill**. E6 adds "time remaining" to the same idea.
- **E5.** A version history timeline with Restore.

**Spec**
- **Layout:** main column (max 720px) plus a sticky right panel (380px).
- **Header:** the item title (inline-editable), chips for rubric, channel and language, a 5-pill step bar (Notes → Options → Edit → Review → Publish) with the current step in black, and a "History" icon that opens E5.
- **Notes:** a card with a textarea and quick add (link, numbers). When it is empty, the AI's single question shows as a prompt bubble.
- **Options:** 3 cards side by side labelled *Typical / Bold / Rare* (soft pills). While generating, each card shows skeleton bars, and above them an E4 list ("Reading brand brain ✓ · Matching rubric ✓ · Writing 3 options…"). Choose by clicking a card or pressing 1, 2 or 3.
- **Edit:** the chosen option expands into the editor, and the other two collapse into "Compare" tabs. Selecting text brings up the bubble (Rewrite, Shorter, UZ↔EN, Latin↔Cyrillic, Ask AI).
- **Rule proposal:** after Save, a card slides up from the bottom of the editor with a `--brand-soft` fill and a dashed `--brand` border: "You removed the opening question. Remember this? *Never open with a question*". Buttons: "Add to brain" (black), "Not now".
- **Right panel:**
  - (1) A **Telegram preview**: channel avatar and name, a white bubble on Telegram's wallpaper, with a Mobile/Desktop toggle.
  - (2) **Checks**, one row each: length "812 / 4096 ✓", banned words, an AI-style phrase count, links. Clicking a row highlights the text in the editor.
  - (3) An "Adapt" section with links to the linked versions.
- **Sticky footer:** Save · Send to review · black **Publish ▾** split button (Publish now / Schedule).

## 5. Brand brain

**Borrow**
- **V1 Copy.ai brand voice.** An AI-written **"Preview brand voice" paragraph** you can steer with "Additional instructions, e.g. 'make it funnier'" and an **Improve** button.
- **V3 SnapCraft.** Brand-kit rows: colour swatches and font rows with small controls.
- **V4.** A double sidebar for long settings.
- **E5.** History with Restore, so brain edits can be undone.

**Spec**
- **Layout:** two columns. Left is a sticky 200px section nav (Profile · Audience · Voice · Never-rules · Samples · History), topped by a **completeness ring** ("Brain 78%").
- **Top card, "How Postbrain sees UzTech":** a 3–4 line voice summary, an instruction input ("Make it…") and an Improve button.
- **Sections:** cards with read mode by default. Click to edit inline, then Save or Cancel. Show "Last changed by Sam · 3 Dec".
- **Never-rules:** a proposed-rules inbox comes first (a `--brand-soft` strip, "3 new from your edits", Accept and Dismiss on each). Below it, a rules table. Each row: the rule text, a source chip ("From edit · 12 Dec" / "Onboarding" / "Manual"), "applied 14×", an on/off switch, and a ⋯ menu.
- **Samples:** a two-column grid of excerpt cards with UZ/EN chips and a "★ best" toggle.
- **History:** the E5 timeline in a sheet.

## 6. Rubrics

**Borrow**
- **V2.** Template cards with a small **"ADDED" badge** in place of the add button, and tag rows.
- **V5.** Pastel idea cards, used as the rubric colour language.
- **V6.** A **stamp-edged "starter pack" card**, used for the starter rubrics in onboarding.

**Spec**
- **Grid:** 3 columns of cards. Each card has a 6px top band in the rubric colour, a rotated emoji tile (`rotate-[-4deg]`), the name, a one-liner, a cadence chip ("Every Tue · 10:00"), and the next post date.
- **Health row:** 8 dots for the last 8 slots (filled = posted, hollow = missed, hatched = upcoming).
- **"✦ Suggested for you" row:** dashed cards with "Add". An added card flips to an "ADDED ✓" badge (V2).
- **Card click:** opens a side sheet with the rubric's posts and its settings.

## 7. Channels

**Borrow**
- **H1 Untitled UI.** A split modal: **a tilted collage of app icons on the left** with "Add integrations", "I'll do this later" and Continue; a list on the right with Connected and Connect buttons.
- **H2 Discord setup.** The required permissions listed with plain explanations, next to a small diagram: **two tiles joined by a dashed line, with a green check tile**.
- **H3.** A settings grid of channel cards with toggles.

**Spec**
- **Page:** channel cards in a grid. The Telegram card shows a green dot, "Connected", the @handle, subscribers and the last post. LinkedIn and Instagram cards show the "Copy + open" mode with a grey "Manual" chip.
- **Connect Telegram:** a 720px dialog.
  - *Left rail:* 3 steps (Add @PostbrainBot as admin → Paste channel @handle → Send test post), each with a description, in the O1 style.
  - *Right pane:* the current step's instructions. For step 1, a mono checklist of the exact admin rights needed (Post messages, Edit messages).
  - *Header diagram:* a Postbrain tile, a dashed line, a Telegram tile. The line turns solid green and a ✓ tile appears when verification passes.
- **Step 3:** shows the test post in the Telegram preview and a "Did it arrive? Yes / Not yet" check.

## 8. Campaigns

**Borrow**
- **K1 Eurekads.** The campaign header lists the people and roles, with an approver comment. The timeline has **orange flags marking the start and end dates**. Phase bars (Awareness, Consideration) carry channel sub-bars, and there is a Timeline/Table toggle.
- **K2.** A "Week 17" label, a today pin with a line, and a soft "Launch Week" block.

**Spec**
- **List:** cards with the name, event date, a countdown chip ("in 9 days", in `--brand-ink` on `--brand-soft`), and a **chain of 6 dots** (T-7 … T+2) filled by status.
- **Detail header:** name, date, place, and a "Details" disclosure.
- **Timeline:** day columns from T-7 to T+2. The **T0 column has an orange flag and a tinted column**. Each post is a block on its day, and a thin connector line joins the blocks into a chain. AI-proposed blocks are dashed until accepted. A Timeline/List toggle sits above.
- **Accept:** "Accept chain" sends all the blocks to Plan.

## 9. Onboarding

**Borrow**
- **O1 setup wizard.** A left rail with numbered steps and one-line descriptions, the form on the right, and Back/Continue at the bottom.
- **O3.** One question per screen, answered with **large option rows**.
- **O2.** "Almost done! 2 of 3 complete": done rows fade out and the open row has an action.
- **O4 Krea.** A **time-aware prompt** ("What do you want to create this afternoon?").
- **V6.** Stamp-edged starter cards.

**Spec**
- **Shell:** full screen on `--frame`, with a centred 1040px white card split 320 / 720.
- **Left rail:** the steps, plus a **live "brain card"** that fills in as the user answers (name, audience, 2–3 voice traits). The user sees the product being built.
- **Path choice:** two big cards, "I already post" (an import icon tile) and "Starting from zero" (a seed tile), each with a 1-line promise and a "~2 min" chip.
- **Six questions:** option rows plus an "Other…" input, with progress dots. Enter continues.
- **Voice picker:** three post cards in different voices side by side. Pick one, then tap chips for what you dislike ("Too formal", "Emoji", "Too long").
- **Build:** an E4 step list ("Reading your posts ✓ · Finding voice ✓ · Writing rules…").
- **Then:** the review screen, then starter rubric cards with ✓ / ✕.
- **After onboarding:** Home shows an O2-style card, "Set up Postbrain · 2 of 4": Connect Telegram, Plan the month, Publish the first post, Invite a reviewer.

## 10. Empty states

**Borrow**
- **X1.** **Three fanned icon tiles** inside a dashed panel, then the title, one line of text and one button.
- **X2.** Grey line icons on an **orange blob with asterisk sparkles**, which is on-brand for `--brand`.
- **X3.** A handwritten hint ("Drag it for docs ↘") next to a line drawing.
- **X4.** A dashed "Continue →" CTA for an unfinished item.

**Spec:** one `<EmptyState>` component. It is a dashed `--border` panel with three fanned tiles (−8°, 0°, 8°; the middle tile `--brand-soft` with a `--brand` icon), the title, one line, a primary button and a secondary "✦ Let AI suggest". Copy:
- Plan: "No posts this month yet", with "Plan with AI".
- Approvals: "Nothing waiting. Enjoy the quiet."
- Rules: "Edit a draft and Postbrain will learn your rules from it."
- Campaigns: "Got an event coming?"
- Channels: "Connect Telegram to publish in one click."

---

## Ten delight details (each under an hour)

1. **Tilted drag card.** While dragging: `rotate-3 scale-[1.03] shadow-xl cursor-grabbing`. The origin becomes a `border-dashed bg-panel` placeholder (B1, Tasklify).
2. **Hatched fills.** A `.hatch` utility, `repeating-linear-gradient(135deg, #e7e5e0 0 1px, transparent 1px 6px)`, for empty cadence days, ideas in progress bars and upcoming rubric dots (C3, X5, A5).
3. **Orange "today" everywhere.** Today's date is a `--brand` circle in the calendar, a "Now" pill on the week strip and a flag on the campaign T0 (C2, K1).
4. **Shimmer and ticking steps while the AI works.** A gradient text shimmer on "Writing 3 options…" and steps that tick ✓ one by one with a 150ms fade (E4).
5. **Brain bump.** When a rule is saved, the sidebar's "Brand brain" item gets a `+1` badge that pops (`animate-in zoom-in-50`) and the brain icon pulses once.
6. **Fanned empty tiles.** Tiles spread an extra 4° on hover (`group-hover:rotate-[-12deg]`) (X1).
7. **Character ring.** An 18px SVG ring next to the counter fills grey → amber (80%) → red (95%) against Telegram's 4096 limit.
8. **Paper-plane send.** On Publish, a lucide `Send` icon moves 40px up and right and fades, and the card slides into the Published column. No confetti.
9. **Time-aware, bilingual greeting.** "Good morning, Sam" / "Xayrli tong, Sam" chosen by the project's language, and an evening variant ("Wrapping up? 1 post is still in review") (O4).
10. **Status glyph pills.** Each status has its own icon: dashed circle = idea, half-filled = drafting, eye = review, check = approved, clock = scheduled, paper plane = published (B5). Approval rows show `kbd` hints on hover (A approve, R reject).

---

## Judgement calls

- **At most one dark element per page.** Primary buttons are already near-black, so add no dark hero. The floating batch bar is the exception.
- **No new colours.** Reserve the orange for "today / now / AI noticed something".
