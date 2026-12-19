# Jury Q&A (3 minutes after the pitch)

Rule from your notes: **"Short, direct answers with real results work better than long explanations or getting defensive."**
Pattern: **answer in one sentence → one fact or number → stop.** If you don't know, say "I don't know yet. Here's how I'll find out."

---

**"Why not just use ChatGPT or Claude?"**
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
> Yes: [FILL: X] sign-ups, [FILL: Y] brands and [FILL: Z] posts published, all checkable in the database. [FILL: one named user and what they did.]

**"What did you build in 48 hours vs before?"**
> Everything. The repo started on Friday at 18:00, and the commit history shows it: [FILL: number] commits.
(Check: `git log --oneline | wc -l`. 80 as of Sat 10:50.)

**"What if the AI posts something wrong?"**
> It can't post without a human. The database blocks scheduling until a post is approved, and only the server can publish.

**"Why will you keep building this?"**
> I need it myself for UzTech and my own brand. [FILL: next 30 days, e.g. "Onboard 20 UzTech members and turn on payments."]

**"How big is the market?"**
> About 160,000 Telegram channels in Uzbekistan. At $9 a month that's about $17M a year if every channel paid. We count 20% as our real market, about $3.5M, and aim for 1,000 paying brands first, about $108K a year.
(Sources and the "don't use" list: `research/market.md`. **Don't** use 1.24M small businesses as the market: most are farms.)

**"Why not Kazakhstan or Russia first?"**
> Uzbekistan has far more Telegram channels: about 160,000, against 14,000 in Kazakhstan and 4,000 in Kyrgyzstan (TGStat via Daryo, 2024). We start where the channels are.

**"Is $9 too cheap / too expensive?"**
> Local schedulers cost about $6–7 and write nothing. The cheapest SMM agency package we found starts at about $205 a month. $9 sits in between, close to the tools people already pay for.
(Note: 115,000 soʻm is about $9.49 at today's rate. Say "about".)

**"Why are you solo?"**
> AI let me build the whole loop alone in 48 hours. For growth, I'm looking for a co-founder who knows marketing deeply.

**"What's the hardest technical part?"**
> Making the AI not sound like AI: input-first drafts, three options, rules learned from edits, and code checks instead of the AI grading itself.

---

## If you get a question in Uzbek

You can answer in Uzbek. Keep the same pattern: one sentence, one fact, stop.

## Things never to say

- That you created the SMM course. **It's Edfix's course. You studied it and applied it to UzTech.**
- Features that aren't live as if they were (native LinkedIn posting, which was skipped Sat 13:00, and Payme/Click checkout). LinkedIn today is "copy and open" plus "mark as posted". Say "next". The MCP server shipped Sat (commit 22b6d52). **Try it once from Claude yourself before you claim it on stage.**
- Numbers you can't show.
- "We have no competitors."
