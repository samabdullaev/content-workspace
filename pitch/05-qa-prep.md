# Jury Q&A (3 minutes after the pitch)

Rule from your notes: **"Short, direct answers with real results work better than long explanations or getting defensive."**
Pattern: **answer in one sentence → one fact or number → stop.** If you don't know, say "I don't know yet. Here's how I'll find out."

---

**"Why not just use ChatGPT or Claude?" / "Why not a Claude Project, a Skill, a Gemini Gem?"**
Long answer, if they push (be honest, it builds trust):
> You can get close on writing with a Claude Project or a Gem and a good instruction file. What you don't get:
> 1. **It doesn't learn by itself.** You have to notice each mistake and update the instructions. Postbrain turns every edit into a proposed rule, with the edit as evidence.
> 2. **No plan, no publishing, no results.** A chat doesn't keep a calendar, schedule to Telegram, or check which posts worked.
> 3. **Several brands and a team.** One project per brand, copied by hand. Postbrain holds all your brands, with approvals and client review links.
> 4. **Local details.** Uzbek apostrophes (ʻ ʼ), Latin and Cyrillic, Telegram formatting.
> And if you love Claude, connect it: our MCP server lets Claude read the brand brain and send rules back. We're not competing with the chat. We're the system around it.

Short answer:
> A chat writes a post. Postbrain runs the channel. It remembers the brand, turns your edits into rules, plans the month and publishes to Telegram. In a chat, all of that is gone next week.

**"Anyone can build this in a weekend. What's your moat?"**
> True, the code isn't the moat. The moat is distribution through UzTech, a local fit with Uzbek and Telegram, and each brand's learned rules. The longer you use it, the more you'd lose by leaving.

**"How is it different from PostAxis / SMMplanner / Buffer?"**
> They move posts. We decide what to say. They schedule what you already wrote. We plan, write in your voice and learn from you.

**"Who pays, and how much?"**
> Founders who run their own content. It's free for one brand, $9 a month for three, and $29 for teams. Local schedulers cost about $6–7 without any AI. [FILL if you have one: "One person has already pre-paid."]

**"How much does the AI cost you?"**
> About 4 cents for three drafts. A fully active brand costs us about $3 to $5.60 a month, so plans come with monthly AI credits and stay above cost. Every call is logged.

**"Is the Uzbek actually good?"**
> We tested it on real UzTech posts. In a blind comparison, our model scored 4.4 out of 5 for correct Uzbek. [FILL if you get one: what a real UzTech reader said.] It also learns from every edit you make in Uzbek.
(If they push: the judge was an AI and the sample was 5 posts. Say so. Honesty beats a big claim.)

**"Do you have users?"**
> Not yet. The product went live Friday night, and every account so far is my own testing. I launch to UzTech tonight, with a goal of 30 real users by Sunday noon. [Before the final: replace with real numbers from `/admin`.]

**"Who do you sell to? SMM agencies?"** (asked at Checkpoint 1)
> Founders who do their own content, not agencies. Many run several projects at once, and each needs its own voice. Agencies may come later: the Team plan already has client review links.

**"Do you only work with text?"** (asked at Checkpoint 1)
> Yes, on purpose. Text is where the voice lives, so I'm making text excellent first. Images and video come next.

**"Who are your first brands?"**
> UzTech, our tech community. Saydly, which builds software for clients and its own products. StarsOl, a Telegram Stars marketplace. And my personal brand. I'm onboarding them myself.

**"What did you build in 48 hours vs before?"**
> Everything. The repo started on Friday at 18:00, and the commit history shows it: [FILL: number] commits.
(Check: `git log --oneline | wc -l`. 80 as of Sat 10:50.)

**"What if the AI posts something wrong?"**
> It can't post without a human. The database blocks scheduling until a post is approved, and only the server can publish.

**"Why will you keep building this?"**
> I need it myself for UzTech and my own brand. Next 30 days: onboard UzTech members and founders, and take the first payments through taps.

**"How big is the market?"**
> About 160,000 Telegram channels in Uzbekistan. At $9 a month that's about $17M a year if every channel paid. We count 20% as our real market, about $3.5M, and aim for 1,000 paying brands first, about $108K a year.
(Sources and the "don't use" list: `research/market.md`. **Don't** use 1.24M small businesses as the market: most are farms.)

**"Why not Kazakhstan or Russia first?"**
> Uzbekistan has far more Telegram channels: about 160,000, against 14,000 in Kazakhstan and 4,000 in Kyrgyzstan (TGStat via Daryo, 2024). We start where the channels are.

**"Is $9 too cheap / too expensive?"**
> Local schedulers cost about $6–7 and write nothing. The cheapest SMM agency package we found starts at about $205 a month. $9 sits in between, close to the tools people already pay for.
(Note: 115,000 soʻm is about $9.49 at today's rate. Say "about".)

**"Why are you solo?"**
> AI let me build the whole loop alone in 48 hours. I'll keep running it the same way: one person, with AI doing the heavy work.

**"What's the hardest technical part?"**
> Making the AI not sound like AI: input-first drafts, three options, rules learned from edits, and code checks instead of the AI grading itself.

---

## If you get a question in Uzbek

You can answer in Uzbek. Keep the same pattern: one sentence, one fact, stop.

## Things never to say

- Courses as your credentials. Your credential is running communities: Kompas (school students, in Tajik) and UzTech.
- Features that aren't live as if they were (native LinkedIn posting, which was skipped Sat 13:00, and payments: you take them through taps., no checkout built in the app). LinkedIn today is "copy and open" plus "mark as posted". Say "next". The MCP server shipped Sat (commit 22b6d52). **Try it once from Claude yourself before you claim it on stage.**
- Numbers you can't show.
- "We have no competitors."
