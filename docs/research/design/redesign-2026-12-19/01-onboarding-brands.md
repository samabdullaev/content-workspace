# Redesign research 01: onboarding, All brands, guided setup, shared components

Sat 19 Dec 2026. Scope: landing, sign-up/login, "Tell us about you", All brands, the 5-step setup at `/projects/[id]/start`, and the shared pieces (checklist, AI working state, empty state, brand card, consistency strip, step header, toasts, "what the AI did").

Stays inside `docs/design/design-direction.md` v2: warm greys, white cards, black buttons, orange only as a small accent, Inter Tight + Inter. Nothing here brings back v1 stickers or mascots.

Screens reviewed: `01-landing`, `login-v2`, `04-welcome`, `05-projects`, `saydly-01/02/03/05/06/07/08/10/11/13/45`.

Notes on sources:
- I opened every URL listed, or it came back in a search result. I name the place where a detail is only from a third-party teardown.
- Earlier files in `docs/research/design/` already cover Buffer Streaks, Typefully, Planable, Cal.com onboarding, Granola and the layers.to shots. I reuse them only where they add something new.

**The main theme:** every screen should answer four questions. What did the AI just do? What is waiting on me? How do I change it? What happens next? Today the setup answers "what next" well. It is weak on "what did the AI do" and "how do I undo it".

---

## 1. Landing page

**Now.** The hero is clean and on-brand. The product shot is a static mock with an old nav (Home, Plan) and says "rubrics". The landing tells me what the product does, but it never shows the loop where the AI does a step, I fix it, and the AI learns.

**Alternative A: show the handoff loop as the hero visual.** Use a 3-frame strip: "Postbrain wrote 3 drafts" → "You cut one line" → "New rule: never close with a slogan". The cards should be real Saydly output.
- Ref: Granola explains its product as "your notes + AI" and marks the user's own points in black ("Points tied to your own private notes appear highlighted in black"), https://docs.granola.ai/help-center/taking-notes/ai-enhanced-notes.
- Borrow: two visual weights, one for "you" and one for "AI". Use them on the landing and inside the app, so the landing teaches the app's language.
- Effort: S (the cards already exist in the login panel).

**Alternative B: let people try it before they sign up.** Ask one question ("What does your brand do?"), show one draft, then ask for an account to save it.
- Ref: Duolingo gives a lesson before it asks for an email (teardowns: https://goodux.appcues.com/blog/duolingo-user-onboarding, https://userguiding.com/blog/duolingo-onboarding-ux). Jasper makes a brand voice from a pasted URL ("Paste URL": "Jasper crawls your website"), https://help.jasper.ai/hc/en-us/articles/18618693085339-Brand-Voice.
- Borrow: the value comes first and the account comes second.
- Effort: L. Needs an anonymous, rate-limited AI call. Probably after the hackathon.

**Alternative C: refresh the product shot so it matches the real app.** Take a real screenshot of Calendar plus the editor with the "learned from your edit" card. Fix "rubrics" → pillars. Stop promising "two minutes" (the real run takes about 6 minutes, mostly waiting).
- Ref: Vercel's dashboard redesign post uses real screenshots of the live product as the art, https://vercel.com/blog/dashboard-redesign.
- Effort: S.

## 2. Sign-up / login

**Now.** The split layout with the dark product panel is good. The weak spots:
- There's no Google sign-in.
- The 8-character password rule appears only after you submit.
- "Set up a brand in two minutes" isn't true.
- Nothing says what happens right after sign-up.

**Alternative A: a "what happens next" strip under the form.** Show "1. Tell us about your brand (6 questions) · 2. Pick pillars · 3. Approve your first post. About 6 min."
- Ref: Shopify's setup guide pattern always shows the total up front ("0 out of 3 steps completed"), https://shopify.dev/docs/api/app-home/patterns/compositions/setup-guide.
- Borrow: name the steps and give an honest total before the user commits.
- Effort: S.

**Alternative B: show field rules inline before the user submits.** Put "At least 8 characters" under Password and turn it green when met. Add "Continue with Google" if Supabase auth allows it.
- Ref: CXL's friction analysis of sign-up flows, https://cxl.com/blog/saas-signup-flows/.
- Effort: S (hint), M (Google).

## 3. "Tell us about you" welcome

**Now.** Three dropdowns in a card. The answers are hidden behind clicks, so the screen feels like a survey. Nothing shows that the answers change anything.

**Alternative A: answers as chips, one tap each.** Show every choice on screen as a chip or small card ("Founder with several brands", "Agency", "Solo creator"). The selected chip is black with white text. Add a note: "You can change this later."
- Ref: the Notion onboarding teardowns describe a use-case screen with big choices that shape the default workspace, https://candu.ai/blog/how-notion-crafts-a-personalized-onboarding-experience-6-lessons-to-guide-new-users. Zalado's chips were already noted in `component-references.md` #20.
- Borrow: one tap per answer, no dropdowns.
- Effort: S.

**Alternative B: say what each answer changes.** Under the choice, show a grey line: "We'll start you with All brands" or "We'll pre-fill Startup pillars".
- Ref: Attio's AI onboarding builds a sidebar on the right as you answer, so you see your answers turn into a workspace (screens captured at https://www.saasframe.io/flows/attio-ai-concierge-onboarding).
- Borrow: a live preview of what the answers produce.
- Effort: M.

**Alternative C: merge this screen into "Set up your first brand" (05-projects).** Ask only what changes the product: brand name, brand type and language. Move "How did you find us" to later.
- Ref: Superhuman moved from human-led to self-serve onboarding that is "opinionated, interruptive and interactive", https://review.firstround.com/superhuman-onboarding-playbook/.
- Borrow: cut questions that don't change the product.
- Effort: S.
- Note: the missing "Service business" type (open item in the Saydly run) belongs on this screen too.

## 4. All brands

**Now (saydly-45).** The card holds a lot of good data:
- the next post
- due / ready / ideas pills
- month progress
- an 8-week strip

The weak spots:
- Nothing says which action is next ("1 due" is not a button).
- The hatched empty weeks look like a loading bar.
- The page header ("1 post needs you today · 2 ready") is not clickable.
- With one brand, half the page is an empty "Add a brand" card.

**Alternative A: a "Needs you" list above the cards.** One row per waiting item across all brands, for example: "Saydly · Introducing Saydly · approved, not scheduled → Schedule". The cards sit below as the overview.
- Ref: Linear's "My issues" keeps work handed to agents visible "so you maintain visibility and control over the work in progress", https://linear.app/docs/agents-in-linear. The AI inbox concept ("36 need a reply") is in `dashboard-concepts.md` A3.
- Borrow: the first thing on the page is a short list of actions, not stats.
- Effort: M.

**Alternative B: one primary button per card.** The card ends with one black button that changes with the state:
- "Review 2 drafts"
- "Schedule today's post"
- "Finish setup (3 of 5)"
- "Plan January"

Everything else stays as quiet text.
- Ref: Vercel's project overview puts the live production deployment and its main action (Instant Rollback, Manage) on one tile, https://vercel.com/docs/instant-rollback.
- Effort: S.

**Alternative C: a health word instead of three pills.** Show one status: "On track", "Needs you" or "Quiet for 2 weeks". It uses the existing status colours and sits next to the brand name.
- Ref: Linear project health has three states: On track, At risk, Off track, https://linear.app/docs/project-updates.
- Borrow: one word that sums up the brand. The numbers move into a hover or the detail line.
- Effort: S (computed from fields the card already reads; no new data).

**Alternative D: one-brand layout.** With a single brand, make the card full width. Show "Add your next brand" as a small text row under it, not a big dashed card.
- Effort: S.

## 5. Guided setup (`/projects/[id]/start`)

**Now (saydly-01 to 13).** This is the strongest part of the app. Each step says what happens next, and the left rail shows progress. The weak spots:
- Step 1 has two choices plus a disabled black button, so it reads as broken.
- Six empty textareas in a row feel like homework.
- While the AI works (15 to 35 s), the panel shows no step-by-step progress.
- "Here's how Postbrain sees your brand" cuts off the voice text with "…".
- Each step's result stays on its own screen and is gone once you move on.
- The step header says "Step 1 of 5" twice, in the rail and in the card.
- The draft cards are clipped, so you can't read a whole draft before picking.
- The final screen is two ticks and two buttons. It doesn't show what was set up.

**Alternative A: one question per screen in step 1, with an example answer.** Ask one question at a time with a "Saydly-like" example as a grey chip you can tap to see. Show "3 of 6 answered, enough to start" once three are done. Keep "Build brand brain" visible from that point.
- Ref: a health questionnaire with topic pills ("Fatigue 1/2"), https://dribbble.com/shots/27831397-Health-app-questionnaire (in `component-references.md` #21). Typeform-style flows are discussed in https://cxl.com/blog/saas-signup-flows/.
- Effort: M.

**Alternative B: a "what the AI made" receipt after each AI step.** After the brain is built, show a compact receipt:
- "Made: voice (2 lines), audience, 10 rules · used 2 credits · 18 s"
- each item has "Edit" and "Undo"

Then keep that receipt in the left rail under the step's check ("Brand brain: 10 rules"). Later steps then show what was built.
- Ref: GitHub Copilot's agent logs show the tools it used, its progress and session length, and every commit links back to its session, https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/track-copilot-sessions. Lovable makes an activity card for every change, with a Revert, https://docs.lovable.dev/features/projects/history.
- Borrow: each AI action leaves a small card you can find later.
- Effort: M.

**Alternative C: a review-and-reshape step before the expensive call.** Before writing 3 drafts, show the plan: "Angle: who we are · Pillar: Built by Saydly · Will use: your free-call promise · Will leave [slots] for: link, client name". Add "Change" on each line.
- Ref: Gamma shows its outline "before any slide exists" so you fix the story cheaply, https://gamma.app/playbooks/create-presentation-outline.
- Borrow: show the plan first, then run it.
- Effort: M. It also fixes the "AI angle sits in Your raw notes" problem.

**Alternative D: one clear header.** Remove "Step N of 5" from the card and keep it only in the rail. The card title becomes the action ("Pick the draft closest to you"). Put the time and credit cost on the button, for example "Write 3 drafts · 1 credit · ~20 s".
- Ref: the Shopify setup guide puts its progress text in one place, next to the heading, https://shopify.dev/docs/api/app-home/patterns/compositions/setup-guide.
- Effort: S.

---

## 6. Components

### Setup checklist / progress
1. **Collapsible setup guide on Calendar after setup.** Once the user leaves `/start`, show a slim card: "Setup 4 of 5 · Plan your first month →", with a dismiss X and a toggle to expand. Each step can open to a line of text and one button.
   - Ref: Shopify setup guide, https://shopify.dev/docs/api/app-home/patterns/compositions/setup-guide.
   - Borrow: "N out of M steps completed", dismiss, expand per step, steps that complete themselves.
   - Effort: S.
2. **Checklist items that are real objects.** The "Plan your month" step is done only when the plan exists. This matches the `month_planned_at` fix.
   - Ref: in Linear's onboarding, the onboarding tasks are real issues in your queue (third-party: https://supademo.com/content/plg-onboarding-gallery/linear).
   - Effort: done in data; S for UI.

### AI working state
1. **A named step list with real states.** Show 3 to 4 lines that switch from grey to ticked:
   - "Reading your answers"
   - "Writing voice"
   - "Writing rules"
   - "Checking for invented facts"

   Only show lines the server really reports. If it can't report them, show one line "Writing your brand brain · usually ~20 s" with an elapsed timer.
   - Ref: SaaSFrame's AI generation pattern says to "describe the real operation rather than an invented thought process" and to use a percentage only when it measures something real, https://www.saasframe.io/patterns/ai-generation-state.
   - Effort: S (timer), M (real steps).
2. **Skeleton draft cards that fill in.** The three draft cards appear empty right away, with shimmer bars, and fill as each draft lands.
   - Ref: AI Elements Shimmer, https://elements.ai-sdk.dev/components/shimmer (already in `component-references.md` #5).
   - Effort: S.
3. **Timing rules.** Don't show a loader for under 1 s. Once shown, keep it at least 1 s so it doesn't flicker.
   - Ref: SAP Fiori AI progress indicators, https://www.sap.com/design-system/fiori-design-ios/v25-11/in-app-ai-design/components/ai-progress-indicators.
   - Effort: S.

### Empty state
1. **Heading + one sentence + up to two actions, and one of them is the AI.** For example, an empty Calendar: "No posts planned for December" · "Plan my month (3 credits)" · "Add a post".
   - Ref: Polaris empty state: centered heading, optional graphic, "up to two actions", only for a whole empty page, https://polaris.shopify.com/components/layout-and-structure/empty-state.
   - Effort: S.
2. **Use a small piece of real product UI as the picture.** Show a faded draft card or a ghost calendar chip, not an illustration. This follows the v2 rule "real product UI is the illustration".
   - Ref: V7 empty states, https://dribbble.com/shots/27217589-V7-Settings-Empty-states.
   - Effort: S.

### Brand card
1. **Status word + next action + one button** (see All brands B and C). Small, quiet numbers below.
   - Ref: Linear health, https://linear.app/docs/project-updates; Vercel production tile, https://vercel.com/docs/instant-rollback.
   - Effort: S.

### Consistency strip
1. **Squares, not bars, with a count per week.** Draw 8 squares coloured by how many posts went out that week (0 = empty outline, 1 = light, 3+ = ink). Clicking a square opens that week in Calendar. Drop the diagonal hatching: it reads as "loading".
   - Ref: GitHub's contribution graph (click a square to see that day, shift-click for a range), https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/managing-contribution-settings-on-your-profile/viewing-contributions-on-your-profile. Buffer Streaks, https://support.buffer.com/articles/understanding-streaks-in-buffer-oKzY1CULXk.
   - Effort: S.
2. **Tie it to a goal the founder chose.** Write "3 of 3 this week" against a weekly target. Duolingo's own data says the highest goal tier had the lowest streak rates, so default to a modest target.
   - Ref: https://blog.duolingo.com/improving-the-streak.
   - Effort: S (if the target lives on the project; if not, add it to the schema first).

### Step header
1. **One progress source.** Rail on the left, action title in the card, cost and time on the button (setup D). The sidebar "Finish setup 4/5" must read from the same checks. The 9407664 fix did this for cards; keep it that way.
   - Effort: S.

### Toasts
1. **Every AI or destructive toast gets an Undo.** "Added 7 ideas to December · Undo · View". "Rule added to brain · Undo".
   - Ref: Sonner has action and promise toasts (loading → success in one toast), https://sonner.emilkowal.ski.
   - Effort: S.
2. **Promise toast for runs longer than about 5 s that the user can leave.** "Planning your month…" turns into "7 ideas ready · Open Calendar". The user can move on while it runs.
   - Ref: Sonner promise toast, same URL.
   - Effort: S.

### "What the AI did" summary
1. **A receipt card.** Show a title line ("Postbrain planned December"), a short list of what changed with counts, and the cost and time. Add three buttons: Review, Undo all, Keep. Use the AI gradient icon only here.
   - Ref: VS Code agent edits have per-change and all-files "Keep" and "Undo", and "Restore Checkpoint", https://code.visualstudio.com/docs/agents/run/review-code-edits.
   - Effort: M.
2. **The same card goes into the bell and the brand page.** "Autopilot ran Mon 09:00: 4 drafts written, 1 rule proposed." The founder who comes back tomorrow sees it first.
   - Ref: Copilot's "Copilot started work → View session" timeline event, https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/track-copilot-sessions.
   - Effort: M.

---

## 7. Handoff: easy to continue

1. **Receipt, then next step.** Every AI action ends with the same two lines: "Done: [what, how many]" and "Your turn: [one button]".
   - Example in setup step 5: "Done: 7 ideas on your Calendar, Autopilot on. Your turn: review the first 2 drafts (Mon, Wed)."
   - Ref: Shopify setup guide (one primary action per step), Copilot session log.
2. **Show who wrote it.** AI-written text that nobody has touched is one shade lighter, or has a small "AI draft" tag. Text the founder edited turns full ink. The founder can see at a glance what they still need to read. This also fixes the "AI angle in Your raw notes" confusion.
   - Ref: Granola's black highlight for the user's own points, https://docs.granola.ai/help-center/taking-notes/ai-enhanced-notes.
3. **Undo next to every AI action, and history for the big ones.** Small actions get an Undo toast. Brain changes and month plans get a version list with "Restore".
   - Ref: Lovable History, where every change is a version and revert keeps history, https://docs.lovable.dev/features/projects/history. Vercel Instant Rollback, https://vercel.com/docs/instant-rollback.
4. **Plan before spend.** For anything that costs 3+ credits (month plan, market research, Autopilot), show what will be made, then "Run".
   - Ref: Gamma outline first, https://gamma.app/playbooks/create-presentation-outline.
5. **"Pick up where you stopped" that is specific.** "Leave anytime" is promised now. On return, show one line at the top of All brands: "You stopped at Saydly › Approve your first post · Continue". Link straight to the exact step, with the draft still filled in.
   - Ref: Linear keeps delegated work in My issues, https://linear.app/docs/agents-in-linear.
6. **Name the AI's limits on the spot.** For example, under drafts: "[link] and [client] are left for you. Postbrain never invents facts." Today that's grey text. Turn each slot into a fill-in chip that jumps to it.
   - Ref: SaaSFrame guidance, "don't let partial drafts look final", https://www.saasframe.io/patterns/ai-generation-state.

---

## 8. Top 5 for a founder on day one (ranked by impact)

1. **"What the AI did" receipt + next step after every AI action** (setup steps 1, 2, 3, 5 and Autopilot). Show counts, cost and time, with Edit / Undo / one next button. Keep the receipts in the setup rail. Effort **M**.
2. **Step list with a timer while the AI works, plus skeleton draft cards.** This replaces 15 to 35 s of silence. Only show real steps. Effort **S–M**.
3. **All brands: one "Needs you" row list + one action button per card**, with a health word instead of three pills. Effort **M** (list) + **S** (card).
4. **Undo everywhere it is cheap:** Sonner action toasts on Add to brain, Add all ideas, Plan month and Approve. Add a "Restore" history for the brand brain later. Effort **S** (toasts), **M** (history).
5. **Make the start feel light:** chips instead of dropdowns on "Tell us about you", one question per screen in step 1 with an example answer, an honest "about 6 min" everywhere, and the password hint inline. Effort **S–M**.

Next in line: squares for the consistency strip (S), the setup guide card on Calendar after setup (S), and the plan-before-spend preview for drafts and month plans (M).
