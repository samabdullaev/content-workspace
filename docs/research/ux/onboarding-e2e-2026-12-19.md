# Onboarding end-to-end test, live site (Sat 19 Dec 2026, 15:40–15:50 Tashkent)

A new founder on https://postbrain-app.vercel.app, desktop (1280×800), then phone (375×812).
Test account: `e2e-onboarding-1912@postbrain.test` (reserved .test domain; **delete it or leave it out of traction numbers**). Brand: "E2E Test Brand" (a made-up office coffee subscription), path "We haven't posted yet".
Flow covered: landing → sign-up → welcome questions → new brand → guided setup steps 1–9 → Calendar. Publishing to Telegram wasn't tested (no channel connected). No console errors.

**Update (Sat 17:30):** items 1–12, 14–15 and the Settings reload are fixed (commits 804e62f…184f55a). Still open: 13 (no "what I dislike" input; voice picking left setup), 16 (credit bar colour), 17 (truncated voice text), 18 (dismissed rules shown struck through, which is intended).

**Result:** the core works end to end. A new founder gets from sign-up to an approved first post in about 6 minutes, and the AI output is good (brand brain, voices, pillars, drafts). The problems are mostly **confusing state and wording**, plus two real bugs in the setup flow.

AI wait times: brand brain ~18 s · three voices ~25 s · pillars ~30 s · ideas ~25 s · three drafts ~35 s · learn from edit ~25 s. Credits used: 8 (300 → 292).

## Fix first (blocks or misleads a new user)

1. **"Plan your first month" (step 9) is marked done before the user reaches it, and it plans nothing.** The step showed a check as soon as the first-post ideas were created (before step 8). On step 9 it only says "The AI has planned 1 post…", with no button to plan the month. A new founder finishes setup with **one post** on the Calendar. Expected: the step offers "Plan my month" and is done only after it runs (or after an explicit skip).
2. **Three different setup counts on screen at once.** On the Calendar, the sidebar says "Finish setup 3/6" and "Ready for you" says "3 of 6 done". The guided setup says "6 of 6", and on phone "Step 1 of 9 … 6/6 done". The setup list itself has 9 steps. Pick one definition and one number everywhere.
3. **"Pick a voice" never shows as done** after choosing a voice and clicking "Use this voice" (it stayed "4", unchecked, through the whole run).
4. **Content language is never asked, and it defaults to Uzbek.** The founder answered every question in English, but voices, ideas and drafts all came out in Uzbek. The brand got `languages: [uz, ru, en]` without asking. The language only shows up at the Channels step (step 5), after the voice samples are already written. Ask the language in step 1 (or default to the language of the answers).
5. **The learn-from-edit step proposes rules against the product's own design.**
   - Filling a `[slot]` with a real date produced "Never leave bracketed placeholders … in a draft". Slots are intentional, so filling them should never become a rule.
   - Removing one emoji produced a garbled double negative: "Never remove or drop the emoji-free, plain opening; instead, do not add an emoji…".
   - The third rule ("Never end with a question…") was good.

## Fix next (confusing, but people get through)

6. **Steps after "We haven't posted yet" still ask "Do you already post somewhere?"** (step 2). Skip or reword it for founders who just said they don't post.
7. **Credit wording is out of date.**
   - Step 2 says "Uses 1 AI action (2 with a website)". Step 3 says "Counts as 2 AI actions". The landing page says market research costs 8 credits.
   - Plans are in **credits** now, so use credits everywhere, with the real weights.
8. **Setup time promises don't match.** The landing page and login say "Set up a brand in two minutes". The setup says "About 10 min left", and its steps add up to ~15 min. The real run took ~6 min of mostly waiting.
9. **The draft labels differ between pages.** The landing page and pitch say "Typical / Bold / Rare", the setup says "Safe / Bold / Unexpected". Pick one.
10. **"Pillars" vs "rubrics".** The app says Pillars, but the landing page ("Set your rubrics once", "from your rubrics") and the URL `/rubrics` say rubrics.
11. **First-post ideas for a brand with no posts are all from one pillar**, and none introduces the brand. A new, empty channel should start with "who we are / why we started" before series posts (Sam asked about this; see the decision log).
12. **Pillars must be added one by one.** There's no "Add all" or "Add selected", and no Continue until one is added (only "Skip for now").
13. **The voice step promises "tell what you dislike"** (spec), but there's no way to say what you dislike in the other voices. The picked voice also has no visible effect beyond a toast.
14. **The landing page mock-up shows an old navigation** (Home, Plan, Drafts, Campaigns, Brand brain). The app now has Calendar, Campaigns, Results, Market, Brain, Pillars, Channels, Library.

## Small

15. The password rule (8+ characters) appears only as a browser error after submitting. Show "At least 8 characters" under the field.
16. The credit bar is full and orange at 300/300. Orange reads as a warning; a full bar at "nothing used" can look like "limit reached".
17. Long voice descriptions are cut off with "…" on the brand summary and voice cards, and there's no way to expand them.
18. After dismissing a proposed rule, it still shows in the list under "What Postbrain learned", next to the kept rule. The database is correct (status `dismissed`); only the list shows it.

## Known, not re-tested here
- Settings looks like it reloads between pages (see the decision log, 15:30).
- The Telegram connect and publish flow (Sam tested it himself: connected and published OK).

Screenshots: `.playwright-mcp/01-landing.png` … `28-mobile-setup.png` (local only, git-ignored).
