# Talk tracks: pick the length that fits the person

Rule from your November notes: **a short intro first (who you are, what you do, why you're here)**, then let them pull more.
Start short and go longer only when they ask a question.

---

## 1 sentence (hallway, elevator, "what are you building?")

> Postbrain is an AI content assistant for founders who run a few brands. It learns your voice from your edits, plans your month and posts to Telegram.

Backup line for founders:
> You fix AI's tone every week. Postbrain remembers the fix.

---

## 10 seconds (the 2–3 sentence intro)

> Hi, I'm Sam. I'm building Postbrain solo at this hackathon. It's a content assistant for founders with several brands. It learns from your edits, so every next post sounds more like you, in English and Uzbek.

Add the "why I'm here" line for each person, e.g. *"I'd like your view on pricing for local founders."*

---

## 30 seconds (mentor, a judge in the hallway, a potential user)

> Founders here post every week for their startup, their personal brand, maybe a community. They already use ChatGPT, but every chat starts from zero. You paste the brand again, fix the tone again, then copy it into Telegram by hand.
>
> Postbrain keeps a "brand brain" for each brand. It plans the month, writes three draft options from your raw notes, and when you edit a draft, it turns your edit into a rule. Next time it doesn't make that mistake. Then you approve and it posts to Telegram.
>
> It's live now at postbrain-app.vercel.app.

End with a question, not a pitch: *"Do you post for more than one brand yourself?"*

---

## 1 minute (Checkpoint opener, a mentor who has time)

> **Problem.** Building got cheap with AI. Marketing didn't. The founders around me, at UzTech, Saydly and StarsOl, are stuck on content. Generic AI gives everyone the same post, and it forgets your corrections by next week.
>
> **What we built.** Postbrain is one place for the whole loop. You set up a brand brain: your voice, your audience and the things you never say. It plans your month by post types. You drop raw notes, and it writes three options: typical, bold and rare. You pick one and edit it. **Your edit becomes a rule**, like "never end with a motivational paragraph". You approve, and it publishes to your Telegram channel, now or on a schedule.
>
> **Why us.** Western tools ignore Telegram and Uzbek. Chat tools have no memory and no publishing. I've run communities for years: Kompas, a Telegram community for school students in Tajik, and now UzTech's content. I know where this work breaks.
>
> **Now.** It's live, end to end. No outside users yet: I launch to UzTech tonight. Free to start, $9 a month for creators.

---

## 4 minutes (the final: 4 min on stage + 3 min Q&A)

Follows the organizers' suggested structure (8 parts). **The time is strict.** About 500 words at a calm pace. **Stop at 3:50.**
Each part is one slide. The demo is live; the slide behind it is just the URL.

**1. Problem [0:00–0:25]** *(what pain, for whom)*
> Every week, founders in Tashkent explain their brand to AI from scratch.
> They paste the brand. They fix the tone. They copy the post into Telegram by hand. Next week they do it again, because the chat forgot everything.
> These are founders who run one to three brands, with no SMM team. Building got cheap with AI. Marketing didn't.

**2. Solution [0:25–0:45]** *(what we built, how it works)*
> Postbrain is a content brain for each brand. It knows your voice, plans your month, writes drafts in English and Uzbek, and publishes to Telegram.
> And it learns: every time you edit a draft, your edit becomes a rule.

**3. Demo [0:45–2:00]** *(live, 75 seconds, see `06-demo.md`)*
> This is UzTech's brand brain: voice, audience, and the things it never says.
> Here's the month, planned by AI from our post types and events.
> Raw notes in. Three drafts out: typical, bold, rare.
> I delete the last paragraph, because we never end with a lecture.
> And Postbrain proposes a rule: "Never end with a motivational wrap-up." I accept it. *(pause)* Every next draft follows it.
> Approve, publish. It's live on Telegram.

**4. Market and customers [2:00–2:25]** *(who pays, how many; sources in `research/market.md`)*
> Uzbekistan has about 25 million Telegram users and 160,000 Telegram channels.
> Our customers are people who run their own channel without an SMM team, and emerging founders, who often build several startups at once, each one a brand. Counting channels alone: if one in five is run by its owner, that's 32,000 customers.
> An SMM agency in Tashkent starts at about $205 a month. We charge $9.

**5. Business model [2:25–2:40]** *(how we make money)*
> Free for one brand. $9 a month for three brands. $29 for teams.
> Each plan comes with monthly AI credits, so our costs stay below the price. Three drafts cost us about 4 cents.
> Everyone gets Creator free during the beta, until 31 January.

**6. Hackathon results [2:40–3:10]** *(users, feedback, first sales)*
> I built it in 48 hours, and it's live.
> [FILL before the final: real sign-ups, brands and posts from `/admin`. Every account so far is Sam's own testing, so don't count those.]
> [FILL: one real quote, e.g. "UzTech's lead: '...'" or "First founding-member payment."]

**7. Team [3:10–3:25]** *(who you are, who does what)*
> I'm Sam. I'm a software engineer, and I've run communities for years. Before UzTech, we ran Kompas, a Telegram community that guided school students, in Tajik. Now I run content for UzTech.
> I built everything solo, and I'll keep running it myself, with AI doing the heavy work.

**8. What's next [3:25–3:45]** *(plan after the hackathon)*
> Next month: onboard [FILL: N] UzTech members and founders, take payments through taps. before the beta ends on 31 January, and post natively to LinkedIn.

**Close [3:45–3:50]**
> Postbrain: a content brain that gets more like you every week. Thank you.

**If you're running long, cut in this order:** the agency-price sentence → the "Next month" list down to one item → the margin sentence. **Never cut the demo's rule moment or the results.**

**Slide order for the deck (one slide per part):**
1. Problem → 2. Solution (the loop) → 3. Demo (URL only) → 4. Market → 5. Pricing → 6. Results (live numbers) → 7. Team → 8. Next + URL + demo login.
The current Claude deck has 11 slides in a different order. See `08-traction.md` → "Deck fixes".

## 10 minutes (Checkpoint: ~4 min talk, ~6 min feedback)

Use the 1-minute version, then a 2-minute demo, then **stop and ask questions**. Mentors give better feedback when you leave them time. See `03-checkpoints.md`.

---

## Longer, detailed talk (technical person, investor, curious mentor)

Use these as blocks. Answer what they asked, then stop.

**How the learning works.** After you save an edited draft, Claude compares the original with your version and proposes 0–3 rules. You accept or dismiss each one. Each rule keeps the edit it came from, so you can see why it exists. The AI never grades its own writing. Judgment comes from your edits and real post results.

**Anti-generic design.** Drafts start from your raw notes. If there are none, the AI asks one question instead of inventing facts. You get three options, not one. The last 10 posts go into context so it doesn't repeat hooks. There's a list of AI-sounding phrases to avoid in English and Uzbek. Length limits and banned words are checked in code, not by the AI.

**Stack.** Next.js 16, Supabase with row-level security on every table, Claude Opus 5.5 on the server only, Telegram Bot API, Vercel in Frankfurt next to the database. Scheduled posts go out through a database cron job every minute. Publishing rules live in the database: you can't schedule without approving first.

**Costs and credits.** Three drafts cost about $0.04 and brand onboarding about $0.04. A market research run costs about $0.38. One active brand costs about $5.60 a month in AI today, and about $2.95 after this morning's cost cuts (caching, Haiku for small jobs, batch runs for autopilot). That's why plans use monthly credits: Free 30, Creator 300, Team 1,200. A draft is 1 credit, a month plan 2, an autopilot run 6 and market research 8. Every call is logged.

**Uzbek quality.** We compared Opus 5.5 and Sonnet 5.5 blind on 5 real UzTech and Saydly posts. Opus won all 5 and scored 4.4/5 on Uzbek correctness. Caveat: the judge was also an AI, and 5 posts is a small sample. Present it as an internal check, not proof.

**AI agents (MCP).** Founders who already use Claude or another agent can connect it to Postbrain with an API key. The agent gets 11 tools, including reading the brand brain and drafting in the brand's voice. When the user corrects the agent, it can send that back as a proposed rule. Postaxis has an agent API too but no built-in AI writing.

**Autopilot.** It runs every 2 weeks on Creator and every week on Team (it's off on Free). It logs views of published public Telegram posts (approximate, read from the public page). It refreshes market research and scans for news, events and holidays. It keeps the next 14 days planned as suggestions. It learns from what worked.

**Moat (be honest).** The code can be copied. What's hard to copy: distribution through UzTech and my audience, a local fit (Uzbek, Telegram, local pricing and payments through taps. and later Payme/Click), and over time each brand's learned rules and history. Switching means losing your brain.

**Competitors.** Global tools like Taplio and Supergrow sell AI writing for LinkedIn creators (Taplio says 12k+ creators and teams, Supergrow says 800+ paid users; these are their own claims). Typa and Imagine (YC) do voice-matched writing. None of them do Uzbek, Telegram or several brands. (Don't say "Typa and Imagine proved founders pay": they publish no numbers.) PostAxis and SMMplanner move posts but don't decide what to say. Short version: **"They move posts. We decide what to say."**
