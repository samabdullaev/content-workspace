# Checkpoint 1 pitch (10 minutes, scored by the mentor)

Format: at a table, not on stage. Talk about yourself, the project, the demo, traction, progress and the plan. Then feedback and questions.
**The mentor scores you, so lead with what works.** Talk for about 5 minutes, then leave 5 for them.

Deck: "Postbrain pitch deck" (Claude artifact). It's in the organizers' order, plus a checkpoint-only "Three questions" slide. The speaker notes hold the same lines as below.

| Time | Slide | What you say (short, plain) |
|---|---|---|
| 0:00–0:20 | **Cover** | "Hi, I'm Sam. I'm building Postbrain solo at this hackathon. It's a content assistant for founders who run a few brands. It learns from your edits, so every next post sounds more like you, in English and Uzbek." |
| 0:20–0:50 | **Problem** | "Every week, founders explain their brand to AI from scratch. The draft sounds like everyone. The corrections are gone next week. And the work is scattered: notes, chats, spreadsheets, posting by hand in Telegram. I see this every week running content for UzTech." |
| 0:50–1:20 | **Solution (the loop)** | "Postbrain is one place for the whole loop. A brand brain, post types, a month plan, raw notes, three drafts. Steps six and seven are the heart: **your edit becomes a rule.** Then you approve and it publishes to Telegram." |
| 1:20–1:30 | **It learns from every edit** | Read the rule out loud. "This is a real rule it learned from my UzTech edit." |
| 1:30–3:30 | **Demo → switch to the live site** | Run **Scenario C** in `06-demo.md` (Kulgilektual: website → post about real updates → test channel). Fallback: Scenario A on the UzTech demo brand. At a table you can go slower than on stage and let them click. |
| 3:30–3:50 | **Market** | "About 25 million Telegram users in Uzbekistan and 160,000 channels. Our customers are people who run their own channel without an SMM team, and emerging founders, who often build several startups at once, each one a brand. Counting channels alone, that's about 32,000 customers. An agency starts at about $205 a month. We charge $9." |
| 3:50–4:10 | **Business model** | "Free for one brand, Creator $9, Team $29. Plans come with monthly AI credits, so cost stays under the price. Three drafts cost us about 4 cents. Creator is free in beta until 31 January. Payments go through taps., so there's no checkout to build." |
| 4:10–4:30 | **Results so far** | "It's live, end to end. No outside users yet: every account so far is my own testing. I launch to UzTech tonight. My goal is 30 real users by tomorrow noon." |
| 4:30–4:50 | **Progress** | "Since Friday 18:00: 89 commits. Brand brain, planning, drafts, rule learning, Telegram publishing, autopilot, market research, review links, and an MCP server so Claude can use the brand brain." |
| 4:50–5:05 | **Team** | "It's just me. I'm a software engineer, and I've run communities for years. Before UzTech, we ran Kompas, a Telegram community that guided school students, in Tajik. I'll keep running Postbrain myself, with AI doing the heavy work." |
| 5:05–5:20 | **What's next** | "Next: real users from UzTech and the founders here, payments through taps. before the beta ends, then native LinkedIn posting." |
| 5:20–10:00 | **Three questions** | 1. "Is this a good project? Would you use it, or tell a founder to? What's weakest?" 2. "Would people pay? Who first, and how much?" 3. "How do we stay different from Claude Projects and Skills, ChatGPT Projects, Gemini Gems or Grok as they get better?" **Write the answers down.** If they turn question 3 back on you, use the long answer in `05-qa-prep.md`. |

## Before you sit down (5 min)

- [ ] Run Scenario A once yourself, up to the Approve step (`06-demo.md`).
- [ ] Live site open in a second tab, logged in to the demo account, on the UzTech brand.
- [ ] Telegram open on your phone.
- [ ] Pen and paper for their answers.

## If the mentor interrupts or is short on time

- **"Just show me the product."** Skip to the demo, then go to Results and the questions.
- **"What's different from ChatGPT?"** "A chat writes a post. Postbrain runs the channel: memory, rules from your edits, a month plan and publishing."
- **"Do you have users?"** "Not yet. Every account so far is my own testing. I launch to UzTech tonight, with a goal of 30 by tomorrow noon. How would you get there?"

## Scoring: what they likely look for

Same as the final: the product works, there are users, the problem is real, and the story is clear. The demo covers the first and the problem slide the third. **Users are the gap.** Ask for help with it openly. That's better than hiding it.

## After (10 min, then back to building)

1. Write their 3 main points into `docs/decisions.md` with the time.
2. Pick one fix for the build and one for the pitch.
3. Hide the "Three questions" slide before the final.
