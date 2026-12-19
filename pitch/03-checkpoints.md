# Checkpoints

Each is 10 minutes per team with mentors. Your goal isn't to impress them. **Get 2–3 concrete fixes and one intro to a user.**

Your notes: mentors "want the project to succeed, not the founder to feel good." Expect blunt feedback. Answer with numbers, keep it short, and don't defend.

---

## Checkpoint 1 brief (updated Sat 12:40): read this first

### Live numbers (production database, 12:40)
| Sign-ups | Brands | Users with a brand | Posts published to Telegram | AI actions |
|---|---|---|---|---|
| 3 (all today) | 4 | 2 | **0** | 38 |

**Confirmed by Sam: all 3 sign-ups are his own testing. Say "no outside users yet".**

### Do before 14:00 (about 30 min)
1. **Publish one real post from production to a real Telegram channel** (UzTech, or your own test channel). Zero posts have gone out from the live app yet, so publishing is the demo's last step and it's untested on production. It also turns "posts published" from 0 to 1.
2. Run the demo click path once on the live site (`06-demo.md`). The navigation changed at 12:25: **the Calendar is now the brand's main page**, with "Ready for you" on top. Market moved under Insights, and Settings is one hub.
3. Write your 3 questions on paper (below).

### Honest traction line for the checkpoint
> "The product is live. I'm launching it to UzTech tonight. My goal is 30 real sign-ups and posts from 4 brands by tomorrow noon. How would you get there?"

That turns your weakest point into a question for them.

### New since this morning (one line each, only if asked)
- **Pricing uses credits now:** Free (1 brand, 30 credits), Creator $9 (3 brands, 300 credits, autopilot every 2 weeks), Team $29 (10 brands, 1,200 credits, weekly autopilot). Creator is free for everyone until 31 Jan.
- **Autopilot** checks results, scans the market and keeps the next two weeks drafted. It never publishes on its own.
- **AI agents (MCP):** connect Claude or another agent with an API key; 11 tools, and it learns from your corrections there too.
- **Uzbek check:** in a blind test on 5 real posts, our model scored 4.4/5 for correct Uzbek (the judge was an AI and the sample is small).
- **LinkedIn:** copy and open plus "mark as posted". Native posting was skipped for now.

### Your 3 questions (in this order)
1. "Is this a good project? Would you use it, or tell a founder to? What's the weakest part?"
2. "Would people pay for this? Who first, and how much: $9 a month, or a founding-member payment now?"
3. "How do we stay different from Claude Projects and Skills, ChatGPT Projects or Gemini Gems as they get better?"

---

## Checkpoint 1: Sat 19 Dec, 14:00–17:00

**After this, the team and the idea are fixed.** Decide now if you want to add a teammate, for example someone to handle sign-ups and outreach while you build.

### Plan (10 min)

| Min | What |
|---|---|
| 0:00–1:00 | The 1-minute track (`02-talk-tracks.md`) |
| 1:00–4:00 | Live demo: UzTech brain → month plan → 3 drafts → edit → **rule appears** → publish to Telegram |
| 4:00–10:00 | Your questions (below). Write the answers down. |

### Bring

- Laptop logged in to the demo account, with a test Telegram channel ready
- Phone with Telegram open, so they see the post land
- This file open for the questions
- Current numbers from `/admin`: sign-ups [FILL], brands [FILL], posts published [FILL]

### Questions to ask (pick 3, in this order)

1. "Which part of this would you cut, and which part would you show for all 4 minutes?"
2. "The jury counts verified users. What's the fastest way to get 30 real sign-ups by tomorrow noon?"
3. "Is $9 a month right for founders in Uzbekistan, or should the first ask be smaller, like a paid founding-member pre-order?" (Note: Creator is free in beta until 31 Jan.)
4. "Does 'learns your voice from your edits' come across in 10 seconds, or do I need a different line?"
5. "Who's the first person here I should show this to?" (ask for a name)

### After the checkpoint (15 min, then back to building)

- Write the 3 fixes into `docs/decisions.md` with the time.
- Decide which fix goes into the build and which only changes the pitch.
- Update the talk tracks if they changed the main message.

---

## Checkpoint 1 result (Sat 15:15)

Mentors: "You need customers to prove it's valuable." So Checkpoint 2 must open with **real users and, ideally, a first payment**, not features. Show what changed since: onboarding fixes plus real sign-ups from the UzTech launch.

## Checkpoint 2: Sun 20 Dec, 10:00–13:00

Mentors pick the top 10 at 14:00, using one test: **"the product works, there are users, the problem is real."** Checkpoint 2 is your preview of that.

### Plan (10 min)

| Min | What |
|---|---|
| 0:00–0:30 | "Since yesterday: [what you changed because of their feedback]." Mentors like to see their advice used. |
| 0:30–1:30 | Traction: sign-ups, brands, posts published, and one real user quote |
| 1:30–4:30 | Run the 4-minute pitch once with a timer (or the first 2 minutes plus the demo) |
| 4:30–10:00 | "What would make the jury doubt this?" Fix those answers in `05-qa-prep.md`. |

### Questions to ask

1. "If you were on the jury, what question would you ask me first?"
2. "Is the demo or the traction stronger? Which should come first?"
3. "Which partner prize, if any, fits this best?"
