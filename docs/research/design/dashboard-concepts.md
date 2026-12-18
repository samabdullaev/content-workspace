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

**Borrow:** **A1** gives the greeting, then an AI brief card with one sentence ("Three things need you today…") and action chips, and a **"Needs your approval (3)" card with black Approve + outline Review**. **A2** gives a subtitle that counts the work and a CTA that names it ("Answer 6 questions"). **A3** gives count tabs ("Needs you 36 · Waiting 12") and a meter of tick bars. **A4/A5** give a month bar with a "today" marker and hatched orange progress.

**Spec**
- **Header (no card):** eyebrow "Saturday · 19 December", H1 "Good morning, Sam" (Inter Tight 32/600), and one generated line: "3 posts need you today · 2 drafts wait for approval · Tuesday has no post yet". On the right, a black **"Start today (3)"** and a ghost "✦ Plan with AI". The four stat numbers sit here as **clickable count chips** (Due today / Waiting / Scheduled / Ideas), each opening a filtered Plan, not as Tasklify's four big cards.
- **Row 1 (2/3 + 1/3):** an AI brief card (gradient icon, 2–3 lines with linked items, chips), and *Waiting for approval* (top item, black Approve, "+2 more").
- **Row 2, three cards:**
  - *Today's queue:* checklist rows, each with a status pill and one verb button.
  - *This week:* a 7-day strip with rubric-colour dots, an orange "Now" pill, and empty cadence days hatched with "+ fill".
  - *Plan progress:* "12 of 20 planned", a segmented bar (published black, scheduled grey, ideas hatched).
- **Row 3:** *Rules learned* (the last 3, each with its source and Undo) and *Upcoming* (the next 5).
- **Fold:** at 1280×720, the header and rows 1–2 are visible. Cards have 20px padding on `--frame`.

## 2. Plan · board

**Borrow:**
- **B1:** the Tasklify detail. The dragged card is **rotated about 4° with a lifted shadow and a grab cursor**, and a **dashed placeholder** stays where it was.
- **B2:** faint status-tinted columns, a dot and a count in each header.
- **B3:** view tabs under the title, and **"Generate with AI" as an outline button beside the solid primary**.
- **B4:** a floating dark bulk bar with key hints.
- **B5/B6:** pills with icon glyphs.

**Spec**
- **Top bar:** breadcrumb, avatars, black "New post", outline "✦ Plan this month".
- **Title row:** "December" with ‹ ›, a Board · Calendar · List segmented control, and filter chips (Rubric, Channel, UZ/EN).
- **AI proposals tray** (only when there are proposals): "✦ Postbrain proposed 8 ideas", **dashed** cards with ✓ and ✕. Selecting several opens the B4 bar ("Accept 5 · Reject · A / R").
- **Columns:** Idea → Drafting → In review → Approved → Scheduled → Published. 272px wide on `--panel`, each header a soft status pill with a count.
- **Card** (white, bordered):
  - a 3px rubric-colour left edge;
  - the title on 2 lines;
  - channel glyph, a mono `UZ`/`EN` chip, and a date chip tinted by urgency (grey, then amber under 2 days, red when overdue);
  - a footer with avatar, 💬 count, and "3 options".
- **Dragging** a card into Approved opens the approve dialog.

## 3. Plan · calendar

**Borrow:** **C1** gives day headers with counts ("SUN 5 · 7 tasks"), a now-line, and small-caps category labels. **C2** gives an **orange today badge**. **C3** gives **hatched empty slots**. **C4** gives "+N more". **C5** gives a today pin and hatched weekends.

**Spec**
- **Month grid by default,** week as a toggle.
- **Day cell:** the date at top-left (today is a 24px `--brand` circle) and up to 3 chips (rubric dot, time, title, status glyph), then "+2". Past days use `--panel`.
- **Cadence gaps:** a day a rubric expects but has no post shows **hatched with a ghost "+ Tuesday tip"**. One click creates the idea.
- **Right drawer:** "Unscheduled ideas" (300px). Drag an idea onto a day to schedule it.
- **Week view:** C1-style day headers and the orange now-line.

## 4. Post editor

**Borrow:**
- **E1:** the editor on the left and a **live post preview** on the right, with a device toggle, "Check score", and a Save / Schedule / Publish footer.
- **E2/E3:** a selection bubble (Rewrite · Shorter · Tone) and an "Ask AI" chip with an orb.
- **E4/E6:** a **step checklist with a "Running · 0:04" pill**.
- **E5:** version history with Restore.

**Spec:** a main column (max 720px) plus a sticky right panel (380px).
- **Header:** inline-editable title, chips (rubric, channel, language), a 5-pill step bar (Notes → Options → Edit → Review → Publish, current step in black), and a History icon that opens E5.
- **Notes:** a textarea card. When it is empty, the AI's one question appears as a prompt bubble.
- **Options:** 3 cards (*Typical / Bold / Rare*). While generating, each shows skeleton bars, under an E4 list ("Reading brand brain ✓ · Matching rubric ✓ · Writing…"). Press 1, 2 or 3 to pick.
- **Edit:** the picked card becomes the editor, and the other two collapse into Compare tabs. The selection bubble offers Rewrite, Shorter, UZ↔EN, Latin↔Cyrillic and Ask AI.
- **Rule proposal:** after Save, a card slides up from the bottom of the editor (`--brand-soft`, dashed `--brand` border): "You removed the opening question. Remember: *Never open with a question*?" Buttons: black **Add to brain**, and Not now.
- **Right panel:**
  - (1) A **Telegram preview**: a bubble on Telegram's wallpaper, with a Mobile/Desktop toggle.
  - (2) **Checks**, one row each: "812 / 4096 ✓", banned words, AI-style phrases, links. Clicking a row highlights the text.
  - (3) Adapted versions.
- **Sticky footer:** Save · Send to review · a black **Publish ▾** split button (Publish now / Schedule).

## 5. Brand brain

**Borrow:** **V1** gives an AI **"Preview brand voice" paragraph** steered by "Additional instructions, e.g. 'make it funnier'" and an **Improve** button. **V3** gives brand-kit rows. **V4** gives a double sidebar. **E5** gives Restore.

**Spec**
- **Left nav:** sticky, 200px (Profile · Audience · Voice · Never-rules · Samples · History), with a **completeness ring** ("Brain 78%").
- **Top card:** "How Postbrain sees UzTech", a 3–4 line voice summary, a "Make it…" input and Improve.
- **Sections:** read mode by default; click to edit inline, then Save or Cancel. Show "Last changed by Sam · 3 Dec".
- **Never-rules:** first a **proposed-rules inbox** (a `--brand-soft` strip, "3 new from your edits", Accept or Dismiss). Then a table of rules, each row with:
  - the rule;
  - a source chip ("From edit · 12 Dec" / Onboarding / Manual);
  - "applied 14×";
  - a switch and a ⋯ menu.
- **Samples:** a two-column grid of excerpt cards with UZ/EN chips and a ★ toggle.
- **History:** a sheet.

## 6. Rubrics

**Borrow:** **V2** gives template cards with an **"ADDED" badge** in place of the add button. **V5** gives pastel cards as the colour language. **V6** gives a **stamp-edged starter card**, used for onboarding's starter rubrics.

**Spec**
- **Grid:** 3 columns. Each card has a 6px rubric-colour top band, a slightly rotated emoji tile, the name, a one-liner, a cadence chip ("Every Tue · 10:00") and the next date.
- **Health row:** 8 dots (filled = posted, hollow = missed, hatched = upcoming).
- **"✦ Suggested for you" row:** dashed cards with "Add"; once added, the card flips to "ADDED ✓".
- **Card click:** opens a side sheet with the rubric's posts and its settings.

## 7. Channels

**Borrow:** **H1** gives a split modal with a **tilted collage of app icons** on the left, "I'll do this later" and Continue, and a Connect list on the right. **H2** gives the required permissions in plain words next to a **two-tile diagram with a dashed line and a ✓ tile**. **H3** gives a grid of channel cards with toggles.

**Spec**
- **Channel cards:**
  - *Telegram:* green dot, @handle, subscribers, last post.
  - *LinkedIn and Instagram:* a grey "Manual · Copy + open" chip.
- **Connect Telegram:** a 720px dialog.
  - *Left rail:* 3 steps (Add @PostbrainBot as admin → Paste @channel → Send test post), in the O1 style.
  - *Right pane:* the current step, with a mono checklist of the exact admin rights.
  - *Header diagram:* Postbrain tile, a dashed line, a Telegram tile. The line turns solid green when verification passes.
  - *Step 3:* the test post preview and "Did it arrive? Yes / Not yet".

## 8. Campaigns

**Borrow:** **K1** gives **orange start and end date flags**, phase bars with channel sub-bars, a people/approver header and a Timeline/Table toggle. **K2** gives a week label, a today pin and a soft "Launch Week" block.

**Spec**
- **List:** cards with the name, date, a countdown chip ("in 9 days", `--brand-ink` on `--brand-soft`) and a **chain of 6 dots** (T-7…T+2) filled by status.
- **Detail:** day columns from T-7 to T+2. The **T0 column is tinted and flagged orange**. Posts are blocks joined by a thin connector line. AI-proposed blocks are dashed until **Accept chain** sends them to Plan. A Timeline/List toggle sits above.

## 9. Onboarding

**Borrow:** **O1** gives a left-rail stepper with descriptions and Back/Continue. **O3** gives one question per screen with large option rows. **O2** gives "Almost done! 2 of 3 complete", with done rows faded. **O4** gives a time-aware prompt. **V6** gives stamp starter cards.

**Spec**
- **Shell:** full screen on `--frame`, with a white 1040px card split 320 / 720.
- **Left rail:** the steps, plus a **live "brain card"** that fills in as the user answers (name, audience, voice traits).
- **Path choice:** two big cards, "I already post" and "Starting from zero", each with a "~2 min" chip.
- **Six questions:** option rows plus "Other…", with dots for progress. Enter continues.
- **Voice picker:** three post cards side by side. Pick one, then tap dislike chips ("Too formal", "Emoji", "Too long").
- **Build:** an E4 step list, then the review screen, then starter rubric cards with ✓ / ✕.
- **After onboarding:** Home shows "Set up Postbrain · 2 of 4" (Connect Telegram, Plan the month, First post, Invite a reviewer).

## 10. Empty states

**Borrow:** **X1** gives **three fanned icon tiles** in a dashed panel. **X2** gives line icons on an **orange blob with asterisk sparkles**, which is on-brand. **X3** gives a handwritten hint arrow. **X4** gives a dashed "Continue →" CTA for unfinished items.

**Spec:** one `<EmptyState>` component. A dashed panel with three tiles at −8°, 0° and 8° (the middle tile `--brand-soft` with a `--brand` icon), a title, one line, a primary button and "✦ Let AI suggest". Copy:
- Plan: "No posts this month yet".
- Approvals: "Nothing waiting. Enjoy the quiet."
- Rules: "Edit a draft and Postbrain learns your rules."
- Campaigns: "Got an event coming?"
- Channels: "Connect Telegram to publish in one click."

---

## Ten delight details (each under an hour)

1. **Tilted drag card:** `rotate-3 scale-[1.03] shadow-xl cursor-grabbing`, with a dashed `bg-panel` placeholder (B1).
2. **`.hatch` utility:** `repeating-linear-gradient(135deg,#e7e5e0 0 1px,transparent 1px 6px)` for gaps, ideas and upcoming dots (C3, X5).
3. **Orange "today":** a calendar circle, a "Now" pill and the T0 flag (C2, K1).
4. **AI-at-work:** shimmer text on "Writing 3 options…" and steps ticking ✓ one by one (E4).
5. **Brain bump:** on a saved rule, the sidebar's Brand brain item pops a `+1` badge (`zoom-in-50`).
6. **Fanned empty tiles** spread a further 4° on hover (X1).
7. **Character ring:** an 18px SVG ring, grey → amber (80%) → red (95%) against Telegram's 4096 limit.
8. **Paper-plane publish:** the `Send` icon flies 40px up and right and fades, and the card slides to Published. No confetti.
9. **Bilingual greeting by time of day:** "Xayrli tong, Sam", plus an evening variant ("Wrapping up? 1 post is still in review") (O4).
10. **Status glyph pills:** dashed circle = idea, half circle = drafting, eye = review, check = approved, clock = scheduled, plane = published (B5). `kbd` hints on hover in approvals (A approve, R reject).

## Judgement calls

- **At most one dark element per page.** Primary buttons are already near-black, so add no dark hero. The floating batch bar is the exception.
- **No new colours.** Status tints and rubric colours are enough. Keep orange for "today / now / AI noticed something".
