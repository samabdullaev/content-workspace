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
> **Why us.** Western tools ignore Telegram and Uzbek. Chat tools have no memory and no publishing. I run UzTech's content myself. I studied the SMM course from Edfix and put it into practice for UzTech, so I know where the work breaks.
>
> **Now.** It's live. [FILL: X] people have signed up and [FILL: Y] brands are set up. Free to start, $9 a month for creators.

---

## 4 minutes (the final: 4 min on stage + 3 min Q&A)

Timing guide: ~130 words per minute in calm English, so about 500 words. Practise with a timer. **Stop at 3:45.**

**[0:00–0:30] Hook + problem**
> Every week, founders in Tashkent explain their brand to AI from scratch.
> They paste the brand. They fix the tone. They copy the result into Telegram by hand. Next week they do it again, because the chat forgot everything.
> Building got cheap with AI. Marketing didn't.

**[0:30–0:50] Who**
> Postbrain is for founders who run one to three brands at once: a startup, a personal brand, often a community. No SMM team. Content in English and Uzbek. Telegram first.
> I'm one of them. I run content for UzTech.

**[0:50–2:20] Live demo (90 seconds, see `06-demo.md`)**
> Let me show you. This is UzTech's brand brain: voice, audience, and the rules it never breaks.
> Here's the month plan. AI proposed it from our post types and the events coming up.
> I drop in raw notes about a meetup. I get three options: typical, bold, rare.
> I'll edit this one. I delete the last paragraph, because we never end with a lecture.
> And here it is: Postbrain proposes a rule. "Never end with a motivational wrap-up." I accept it. Every next draft follows it.
> Approve, publish, and it's live on Telegram.

**[2:20–2:50] Why it's different**
> A chat writes a post. Postbrain runs the channel.
> It remembers your brand, learns from your edits, plans the month and publishes. It's built for Telegram and Uzbek, which global tools don't cover.
> And it runs on its own. Every week, autopilot checks how posts did, scans the market and drafts the next two weeks for you to approve.

**[2:50–3:20] Traction**
> I built it solo in 48 hours, and it's live now.
> [FILL: X] sign-ups. [FILL: Y] brands. [FILL: Z] posts published to real Telegram channels.
> [FILL if true: "UzTech is already using it for this week's posts."]

**[3:20–3:45] Business + ask**
> It's free for one brand. Creator is $9 a month, about 115,000 soʻm, and Team is $29.
> Each draft costs us a few cents in AI.
> Next: LinkedIn publishing and a Telegram bot that turns your voice notes into posts.
> Postbrain: your content brain that gets more like you every week. Thank you.

**Cut list if you're running long** (cut in this order): autopilot sentence → "Next:" line → pricing details (keep "$9 a month").

---

## 10 minutes (Checkpoint: ~4 min talk, ~6 min feedback)

Use the 1-minute version, then a 2-minute demo, then **stop and ask questions**. Mentors give better feedback when you leave them time. See `03-checkpoints.md`.

---

## Longer, detailed talk (technical person, investor, curious mentor)

Use these as blocks. Answer what they asked, then stop.

**How the learning works.** After you save an edited draft, Claude compares the original with your version and proposes 0–3 rules. You accept or dismiss each one. Each rule keeps the edit it came from, so you can see why it exists. The AI never grades its own writing. Judgment comes from your edits and real post results.

**Anti-generic design.** Drafts start from your raw notes. If there are none, the AI asks one question instead of inventing facts. You get three options, not one. The last 10 posts go into context so it doesn't repeat hooks. There's a list of AI-sounding phrases to avoid in English and Uzbek. Length limits and banned words are checked in code, not by the AI.

**Stack.** Next.js 16, Supabase with row-level security on every table, Claude Opus 5.5 on the server only, Telegram Bot API, Vercel in Frankfurt next to the database. Scheduled posts go out through a database cron job every minute. Publishing rules live in the database: you can't schedule without approving first.

**Costs.** Brand onboarding is about $0.04. Three drafts are about $0.06. A market research run is about $0.38. Each user has a daily cap of 60 AI actions, and every call is logged.

**Autopilot.** It runs weekly for each brand. It logs views of published public Telegram posts (approximate, read from the public page). It refreshes market research and scans for news, events and holidays. It keeps the next 14 days planned as suggestions. It learns from what worked.

**Moat (be honest).** The code can be copied. What's hard to copy: distribution through UzTech and my audience, a local fit (Uzbek, Telegram, local pricing and later Payme/Click), and over time each brand's learned rules and history. Switching means losing your brain.

**Competitors.** Typa and Imagine (YC) proved founders pay for AI that writes in their voice. They don't do Uzbek, Telegram or several brands. PostAxis and SMMplanner move posts but don't decide what to say. Short version: **"They move posts. We decide what to say."**
