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

Matches the final 7-slide deck (Sun 20 Dec, after the "4 минуты на сцене" workshop). The workshop's skeleton: problem 30 s, solution 20 s, demo 90 s, proof 40 s, business 30 s, team and ask 30 s. About 480 words. **Last rehearsal must finish by 3:45.** Solo presenter: the demo is the recorded video on slide 03; you talk over it.

**01 Problem [0:00–0:30]** *(first sentence by heart; no "hi, I'm…")*
> Every Monday, a founder pastes her brand into ChatGPT. Again. She fixes the same tone. Again. She copies the post into Telegram by hand. Next week, the chat has forgotten all of it. The other option is an agency: 2.6 million soʻm a month.

**02 Solution [0:30–0:50]**
> Postbrain plans, writes and posts for your brand, and every edit you make becomes a rule it follows next time. Brand brain, pillars, a month plan, three drafts in your voice, your edit becomes a rule, and it publishes to Telegram.

**03 Demo [0:50–2:20]** *(video plays with the slide, no sound)*
> This is a founder setting up her brand. Six questions, and Postbrain writes her brand brain and pillars. Three drafts, in her voice. She changes the first line. *(pause)* Postbrain turns that edit into a rule for every next post. She approves, the month gets planned, and here it is, live in the channel.

**04 Proof [2:20–3:00]** *(refresh from `/admin` + Vercel Analytics just before)*
> I built this in 48 hours, alone. Since I shared it, 12 people signed up. They set up 11 brands, and 5 posts went out to real Telegram channels. *(pause)* 25 people visited the site since I turned on analytics this morning. I found them through personal messages, my Telegram and Instagram stories, and founder communities, and I onboarded every one of them myself. No payments yet: the beta is free until the end of January.

**05 Business [3:00–3:30]**
> Our first customers are founders. Uzbekistan has more than 3,500 IT Park tech companies and about 950 startups, up 37 percent in a year, and the government wants 5,000 startups by 2030. At 115 thousand soʻm a month, the 3,500 alone are about 400 thousand dollars a year. Our first goal is 350 paying customers, one in ten: about 40 thousand dollars a year. Our AI cost is two to three dollars per customer, so about 70 percent is profit. After founders: small businesses, creators and the rest of Central Asia.

**06 Team and what's next [3:30–3:55]**
> I'm Sam, a software engineer. I've run Telegram communities for years, and I built this alone in 48 hours. Next: the first users, one by one, over the next 30 days. Paid plans start when the beta ends on 31 January. Then 350 paying customers, and LinkedIn and Instagram.

**07 Contact [3:55–4:00]**
> Postbrain. Scan the code to try it.

**If you're running long:** cut the six steps on slide 02 (say only the first sentence) → drop the 2027 line on 06. **Never cut the demo's rule moment or the numbers.**

**Four numbers to know by heart for Q&A:** price 115,000 soʻm (≈$9.50) a month · AI cost ≈$2–3 per active brand a month (≈70% margin; a heavy user who spends all 300 credits on drafting can cost ≈$9–16, the credit cap limits it) · cost to win a customer: near zero so far (communities, word of mouth), measured from January · payback: under a month at current costs.

---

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
