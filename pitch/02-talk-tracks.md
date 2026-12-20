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

Matches the deck as rewritten on Sun 20 Dec (10 slides, plain first-person voice). About 480 words. **Stop at 3:50.**
Say it in your own words: these lines are a guide, not a script to read.

**1. Cover [0:00–0:10]**
> Hi, I'm Sam. This weekend I built Postbrain. It writes posts for your brand, in English or Uzbek, and it remembers every fix you make.

**2. Problem [0:10–0:35]**
> I run content for UzTech. I use AI for it, like most founders here. And every week I make the same fixes. Start with the fact, not a greeting. Cut the motivational paragraph at the end.
> Next week the chat has forgotten all of it. I paste the brand in again, fix the same lines again, and copy the post into Telegram by hand. If you run two or three brands, you do this for each one.

**3. What I built [0:35–0:55]**
> So I built one place for the whole job. You tell it about your brand once. It plans your month. It writes three drafts from your notes. You fix one, and the fix becomes a rule. Then it posts to your Telegram channel.

**4. The rule [0:55–1:10]**
> This is the part I care about. Here I added a question as the first line. Postbrain saw it and proposed a rule. I keep it or say no. If I keep it, every next draft follows it. *(pause)*

**5. Demo [1:10–2:15]** *(live, see `06-demo.md`; backup: the video on the landing page)*
> Brain. Month. Three drafts. I edit one. *(stop at the rule, count to two)* Approve. And it's in the channel.

**6. Market [2:15–2:35]**
> In Uzbekistan, content lives on Telegram: 25 million users, 160 thousand channels. Most are run by one person with no SMM team. If one in five is, that's 32 thousand people. An agency charges them at least 205 dollars a month. Postbrain is 9.

**7. Pricing [2:35–2:50]**
> Free for one brand. Nine dollars for three. Three drafts cost me about four cents in AI, so the credits keep me profitable. Everyone gets the paid plan free until the end of January.

**8. Results [2:50–3:15]**
> Here's where it is today. [Update from `/admin` and Vercel Analytics just before you go on.] Four people signed up, two of them today after I shared it, and one of them is me. Built alone since Friday evening: 167 commits.

**9. Team [3:15–3:30]**
> It's just me. I'm a software engineer. Before UzTech I ran Kompas, a Telegram community for school students, in Tajik. I built this because I needed it.

**10. Next [3:30–3:50]**
> Next: get UzTech members and the founders in this room posting every week, take payments before the beta ends, then LinkedIn. That's Postbrain. Thank you.

**If you're running long, cut in this order:** the agency price → the pricing slide's cost line → "then LinkedIn". **Never cut the rule moment or the results.**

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
