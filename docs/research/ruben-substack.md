# Ruben Hassid ("How to AI"): research for the content workspace

Source: https://ruben.substack.com, fetched 18 Dec 2026. The list came from the archive API (`/api/v1/archive?sort=new`, cursor-paginated, 143 posts) and was checked against `sitemap.xml`. The sitemap adds 7 subscriber-only posts and 1 page, for 151 items in total. Body text came from `/api/v1/posts/<slug>`.

Paywalls: many "paid" posts serve the full text anyway. Where text was cut off, I only used the part that was served. I did not guess what the hidden part says. Hidden parts that matter here are marked [paywalled] below. The 7 subscriber-only posts served no body text.

Coverage: 17 posts read in full, 18 read up to the paywall, 17 skimmed (intro and headings), the rest by title and subtitle only. Each row in the appendix shows which.

---

## 1. Who Ruben is

- Ruben Hassid, 29, Paris-born, lives in Tel Aviv. Former ghostwriter; has posted about ChatGPT on LinkedIn twice a day since 7 Dec 2022 (About page).
- Audience: LinkedIn 8k → ~900k followers; claims 2M followers overall and ~1.07M free newsletter subscribers, ~10k paying (*tldr:*, *@me*). Grew 5 other LinkedIn accounts, mostly employees' (*1,000,000.*, *10,000 followers in 17 days*).
- Products: **EasyGen**, an AI LinkedIn post generator, $59/mo ("I also made it", *How much should you spend on AI?*, Aug 2025; mentioned in 2025, only as a filename in Mar 2026); **Prompt Maker** and other free GPTs; **GPC**, an enterprise AI-adoption consultancy (Sep 2026); paid tier $200/yr → $400 in Nov 2026 (3 live workshops a week, community, "$19k of tool discounts"); free skills and repos (grenade, /tldr, /ste, skillsclau.de, makemyskill.com).
- Stance: "not paid by Anthropic"; says Claude and ChatGPT are interchangeable. In 2026 he writes almost only about Claude Cowork, Claude Code and skills, for non-coders.

---

## 2. Key recommendations, with sources

**Voice and anti-generic content**
1. **LLMs give everyone the same "7":** same joke, tagline, book ("73 of 100 answers") (*777 / Never ask AI for taste*; *Unpopular.*; *Joking.*).
2. **Ask for a spread, not "the best":** several options, each with "the probability another AI would give this", the last 2 under 10% (Verbalized Sampling, *777*); or "20 answers, from what you give everyone to the most original" (*Unpopular.*).
3. **Taste is what you reject:** "80% of the file is what I'm not." A 100-question Taste Interviewer, compressed to a 2–5k-token `about-me.md` (*I am just a text file*; *I can be you*). "Taste has an expiry date" (*777*).
4. **Anti-AI-style file:** ~100 banned words, 15 shapes of "it's not X, it's Y", no em dashes or rule-of-three; review every 3 months (*It's not [X], it's [Y]*; *Ban.*; *Detection.*; *Can you detect AI?*).
5. **Learn from edits, not self-description:** Claude drafted 2,303 words, he kept 438; each correction becomes a rule in a GitHub repo and a second Claude checks drafts against them. "Claude can't judge my writing. It can only learn from my edits." No about-me file there (*Who writes this?*; setup prompt [paywalled]).
6. **Never let the model judge its own work:** state your opinion, ask AI to "prove me wrong using only this material" (*777*; *Switch.*).
7. **AI as critic, not creator:** it explains a good hook but writes a generic one (*Generic.*; prompts [paywalled]).
8. **Use AI where you already have taste:** output is 70th percentile; a context file of standards, scars, landmines and audience; AI drafts 60%, you steer to 95%, you write the last 5% (*Mirror.*; *You can't beat AI.*).
9. **Start from raw material** (sales-call quotes, DMs, data), not summaries (*777*).

**Content and distribution**

10. One mission, one ICP ("one person"); mine Reddit for their pain points (*10,000 followers*; *10,000 followers in 17 days*).
11. Write for the reader, never about yourself (*1,000,000.*; *@me*).
12. Hook = first 2 lines (~55 chars each), pattern-breaking; generate 10 across 5 techniques, pick one (*1,000,000.*).
13. Media is 80% of the screen: scrappy, unbranded 1080×1350 image (*1,000,000.*; *Carousels.*).
14. Volume: "action produces information"; but "one good post a month over 2 bad ones a week" (*1,000,000.*; *@me*).
15. **Mine your own top posts:** Apify scrape → Claude report + SOP → a /skill that asks questions before drafting (*Claude + Linkedin*).
16. Growth comes from shares; share count is his north star (most posts).

**Products and monetization**

17. **No magic prompt:** prompt libraries are "a coping mechanism"; context files + conversation (AskUserQuestion) win (*Magic.*; *Context > Prompt*).
18. Skills for fixed processes, voice in a separate file (*Claude Skills.*); skills are "worst for creative work" because they narrow exploration (*Switch.*).
19. Sell judgment and taste, not hours (*You can't beat AI.*).
20. Free core → paid community/live workshops ($200 → $400/yr, price locked for existing members, discount bundles) → consulting (*IPO.*; *How to start*).
21. Vibecoding "will never make you rich"; build prototypes and personal tools (*Vibecoding.*).

---

## 3. What applies to our product

**Features**
- **Brand brain as an interview, not a form:** one question at a time, push back on vague answers, compress into a short brief. Store "never" rules as first-class fields; add a review date (#3, #4).
- **Edit-to-rule loop (strongest idea):** capture each user edit, propose it as a brand rule, run a separate checker pass before review. The brain improves with use, which shared prompts can't do (#5, #6).
- **Spread generation** for hooks and angles: 5–10 options labelled "typical" to "rare"; the user picks (#2, #12).
- **Raw-material inputs per rubric** (quotes, DMs, metrics, voice notes), requested before drafting (#9).
- **Performance import:** past LinkedIn/Telegram posts → "what works" report → seeds the brain (#15).
- **Critic mode** with banned-pattern lists for **Uzbek** too. His lists are English-only and he never covers other languages: a gap we can fill.
- **Media brief** (1080×1350 image or carousel) per post (#13).

**Positioning.** His method works but needs setup most people never finish ("I expect ~300 of you will actually follow it. So 0.1%"). We sell that setup done for you: interview, living brand file, rules learned from edits, review statuses. Answer to "why pay when prompts are free": the value is the accumulated brain and edit history, not the prompts.

**Pricing signals.** EasyGen: $59/mo, 30-day trial. His paid tier ($400/yr) sells community, live sessions and discounts more than software; ~1% of free readers pay. Annual, price-locked plans work for him.

**Distribution.** His lead magnets are free single-purpose tools (custom GPTs, a public GitHub skill, makemyskill.com). Ship a free "AI-tell checker for Uzbek/English posts" or "brand-voice interview" GPT/skill that points to the app.

---

## 4. What applies to the founder's content and pitch

- One mission line, one ICP, e.g. "the solo founder running 2 brands in Tashkent, posting in Uzbek and English".
- Posts: lead with the reader's problem, not the hackathon story; 2-line hooks; one scrappy image.
- **Demo:** same prompt in plain ChatGPT vs the workspace. Show the plain answer converging on the same "7" (*777*, *Unpopular.*), then the brand-brain + spread version, then one edit becoming a rule.
- Pitch lines: "AI made the effort to start and a reasonable strategy worthless; what's left is taste and consistency" (*1,000,000.*). "Average used to look professional because it took time. Now it looks suspicious because it took 12 seconds" (*You can't beat AI.*).
- Show numbers like he does (2,303 drafted, 438 kept): edit-retention data from pilot users.

---

## 5. Points that argue against our approach

1. **"Just do it inside Claude."** His 2026 advice is all DIY (md files, skills, Cowork folders, GitHub), free and portable; skills are "an open standard". He built EasyGen, a standalone AI post SaaS, yet now teaches people to build the same in Claude. This supports an MCP/skill route, or at least import/export of the brand brain as `.md` or SKILL.md.
2. **"Claude and ChatGPT are the same":** the model is a commodity; the moat must be user data and workflow.
3. **Never automate taste** ("AI isn't creative", "it's only good at repeating"; *Switch.*, *Claude + Linkedin*). An auto-generated monthly plan risks the slop he attacks; the user must choose at each step.
4. **Too much AI:** "If everything is AI … I am just reading Claude" (*@me*). An estimated 53.7% of long LinkedIn posts are AI-written, and readers punish it (*Can you detect AI?*).
5. **Templates reduce variety:** skills narrow exploration, repeated viral recipes go stale. Rubrics need built-in variation.
6. **Effort, not tools:** consistency is the bottleneck, and no product fixes motivation (*1,000,000.*).
7. **The model can't judge:** an LLM "quality score" flatters itself (he cites Meta FAIR: AI judges prefer AI writing 63.5–84.6% of the time). Judgment should come from edits, metrics or humans.

---

## Appendix: full article list (151 items)

Access column: "free", "paid: full text served", "paid: partial (~N% served)" (the share is estimated from Substack's wordcount), "subscriber-only (body not served)". Coverage column: how deeply I read the item.

| # | Date | Title | Subtitle | URL | Access | Coverage |
|---|---|---|---|---|---|---|
| 1 | 2026-12-18 | Dive. | [Skydive] in the future. | https://ruben.substack.com/p/skydive | free | read in full |
| 2 | 2026-12-15 | Prompt. | You underestimate how much prompting matters. | https://ruben.substack.com/p/prompt-engineering | paid: partial (~62% served) | skimmed (intro + headings) |
| 3 | 2026-12-14 | The prompt to catch the apps recording your screen (without your permission) | Paste into Claude Code on your Mac (read-only) | https://ruben.substack.com/p/the-prompt-to-catch-the-apps-recording | subscriber-only (body not served) | title/subtitle |
| 4 | 2026-12-11 | @me | The new Claude Explore is live. I have 2 million followers, here's what I'd tell you if you started from zero: | https://ruben.substack.com/p/claude-explore | free | read in full |
| 5 | 2026-12-09 | 6 projects anyone can make with Claude Code | The free recipes with download links & the exact prompts (without any coding) | https://ruben.substack.com/p/6-projects-anyone-can-make-with-claude | subscriber-only (body not served) | title/subtitle |
| 6 | 2026-12-08 | Too small. | You ask Claude for too little. Its own engineers say so. 8 prompts to copy-paste and feel the difference: | https://ruben.substack.com/p/delusional | paid: partial (~72% served) | skimmed (intro + headings) |
| 7 | 2026-12-04 | Switch. | Claude & ChatGPT are the same. Stop torturing yourself. | https://ruben.substack.com/p/stay-on-chatgpt | free | read in full |
| 8 | 2026-12-04 | 9 Claude secret commands | Download it (for free) or just copy the prompt to build your own skills: | https://ruben.substack.com/p/9-claude-secret-commands | subscriber-only (body not served) | title/subtitle |
| 9 | 2026-12-01 | Quit Claude (chat). | My 13 Claude Code tips, and you won't write a line of code: | https://ruben.substack.com/p/quit-claude-chat | paid: partial (~83% served) | skimmed (intro + headings) |
| 10 | 2026-11-27 | tldr: | I am paid to read Claude. | https://ruben.substack.com/p/tldr | free | read in full |
| 11 | 2026-11-25 | Make a Vox-style map video with Claude. | Copy paste the exact prompt in Opus 5.5 | https://ruben.substack.com/p/make-a-vox-style-map-video-with-claude | subscriber-only (body not served) | title/subtitle |
| 12 | 2026-11-24 | Unpopular. | How to get AI to say unpopular opinions: | https://ruben.substack.com/p/73 | paid: partial (~46% served) | read (all accessible text) |
| 13 | 2026-11-20 | IPO. | Forget the stock. Focus on the ‘how’. | https://ruben.substack.com/p/ipo | free | read in full |
| 14 | 2026-11-17 | Claude Phishing. | The only way to bypass AI detectors. | https://ruben.substack.com/p/bypass | free | read in full |
| 15 | 2026-11-15 | 4 prompts to erase your data from people-search sites | Paste into Claude or ChatGPT, in order, in the same chat. | https://ruben.substack.com/p/4-prompts-to-erase-your-data-from | subscriber-only (body not served) | title/subtitle |
| 16 | 2026-11-13 | Prompt 5.2. | How to prompt the new Fable 5.2, and when to hand off to Opus 5.5. | https://ruben.substack.com/p/prompt-52 | free | title/subtitle |
| 17 | 2026-11-10 | Claude 101. | How to make Claude instantly 28% better + 16 other power user hacks: | https://ruben.substack.com/p/claude-101 | paid: partial (~74% served) | title/subtitle |
| 18 | 2026-11-09 | Master 80% of AI in 23 minutes | Pareto. | https://ruben.substack.com/p/master-80-of-ai-in-23-minutes | paid: partial (~85% served) | title/subtitle |
| 19 | 2026-11-06 | Money. | I gave Claude my bank accounts. He saved me $10,200. | https://ruben.substack.com/p/cfo | paid: partial (~72% served) | title/subtitle |
| 20 | 2026-11-03 | Stop sending slop. | How to fix Claude slop-grenades: | https://ruben.substack.com/p/grenade | paid: partial (~85% served) | read (all accessible text) |
| 21 | 2026-10-30 | Clauned. | How to reverse engineer anything in one Claude prompt: | https://ruben.substack.com/p/claude-jacking | paid: full text served | title/subtitle |
| 22 | 2026-10-27 | Who writes this? | How I write a newsletter to 994,381 subscribers with Claude Code & GitHub (and how to set up yours): | https://ruben.substack.com/p/292481-words | paid: partial (~31% served) | read (all accessible text) |
| 23 | 2026-10-26 | How to actually keep your AI chats private: | (works both with Claude and ChatGPT) | https://ruben.substack.com/p/3-prompts-to-delete-your-data-from-15b | subscriber-only (body not served) | title/subtitle |
| 24 | 2026-10-23 | One Claude. | How to use the new Claude, from beginner to pro: | https://ruben.substack.com/p/one | paid: partial (~91% served) | title/subtitle |
| 25 | 2026-10-20 | Claude for Legal. | How to turn Claude into your own legal team (nothing but Claude): | https://ruben.substack.com/p/claude-for-legal | paid: full text served | title/subtitle |
| 26 | 2026-10-16 | 777 | Never ask AI for taste. | https://ruben.substack.com/p/taste | paid: full text served | read (all accessible text) |
| 27 | 2026-10-14 | Motion. | How to use Claude Motion & Claude Dashboards (from beginner to pro): | https://ruben.substack.com/p/claude-motion-and-dashboards | free | title/subtitle |
| 28 | 2026-10-09 | Certified. | How I use ChatGPT to cheat & get 353 AI certifications. | https://ruben.substack.com/p/certifications-are-scams | paid: full text served | title/subtitle |
| 29 | 2026-10-07 | Limits. | How to make Claude limitless (22 rules): | https://ruben.substack.com/p/limitless | free | title/subtitle |
| 30 | 2026-10-04 | Bubble-Burst. | (□) AI is a bubble. (□) AI is very hard to learn. (☑) None of the above. | https://ruben.substack.com/p/bubble-burst | paid: partial (~87% served) | title/subtitle |
| 31 | 2026-09-30 | How to set up Claude. | The simplest guide to setting up Claude from a fresh new account: | https://ruben.substack.com/p/how-to-set-up-claude | free | title/subtitle |
| 32 | 2026-09-27 | Opus 5.5 | Claude is finally back. | https://ruben.substack.com/p/55 | paid: partial (~91% served) | title/subtitle |
| 33 | 2026-09-23 | General Purpose Consulting. | Meet GPC, my new AI company: | https://ruben.substack.com/p/gpc | free | read in full |
| 34 | 2026-09-20 | Jev. | Copy & paste prompts for this new AI: | https://ruben.substack.com/p/jev | paid: full text served | title/subtitle |
| 35 | 2026-09-16 | Pareto. | 23 minutes to master 80% of AI. | https://ruben.substack.com/p/pareto | paid: partial (~76% served) | title/subtitle |
| 36 | 2026-09-13 | Privacy. | Claude & ChatGPT read your chats. | https://ruben.substack.com/p/privacy | paid: partial (~94% served) | title/subtitle |
| 37 | 2026-09-09 | Switch. | The simplest guide on switching between Claude <> ChatGPT: | https://ruben.substack.com/p/how-to-switch-ai | paid: full text served | title/subtitle |
| 38 | 2026-09-06 | Sorry, Claude. | GPT-6 Astra vs. Fable-5.1. The verdict: | https://ruben.substack.com/p/sorry-claude | paid: partial (~65% served) | title/subtitle |
| 39 | 2026-09-02 | Give AI a fish, and you feed it for a day. | Teach AI to fish, and you feed it for a lifetime. | https://ruben.substack.com/p/give-ai-a-fish-and-you-feed-it-for | paid: partial (~88% served) | title/subtitle |
| 40 | 2026-08-30 | My mother & Claude. | I taught my mom 'how to Claude'. | https://ruben.substack.com/p/my-mother-and-claude | paid: partial (~79% served) | title/subtitle |
| 41 | 2026-08-26 | AI brain rot. | How technology make us dumber, weaker & incapable. How to reverse it too: | https://ruben.substack.com/p/thinking-is-now-cheap | paid: partial (~86% served) | title/subtitle |
| 42 | 2026-08-23 | If I had absolutely no money, I’d use these free AI. | List of the best free AI tools in 2026: | https://ruben.substack.com/p/if-i-had-absolutely-no-money-id-use | paid: partial (~85% served) | title/subtitle |
| 43 | 2026-08-19 | Prompt Engineering 101. | The science behind prompt engineering. | https://ruben.substack.com/p/how-to-ask-ai-once | paid: partial (~50% served) | title/subtitle |
| 44 | 2026-08-16 | Cowork. | How to set up Claude Cowork with the /setup-cowork command: | https://ruben.substack.com/p/you-need-to-stop-overthinking-cowork | paid: partial (~61% served) | title/subtitle |
| 45 | 2026-08-12 | I hate agents. | I hated AI agents. Until this: | https://ruben.substack.com/p/what-the-f-is-an-agent | paid: partial (~39% served) | title/subtitle |
| 46 | 2026-08-09 | How to deslop Claude in 2 words. | You hate how AI talks. Fix it in 2 words: | https://ruben.substack.com/p/how-to-deslop-claude-in-2-words | paid: partial (~37% served) | read (all accessible text) |
| 47 | 2026-08-05 | Infographics. | The step-by-step guide to making infographics with AI: | https://ruben.substack.com/p/infographics | paid: full text served | title/subtitle |
| 48 | 2026-07-29 | 27 Claude tips after 1,800 hours. | My 27 Claude tips that aren't in any tutorial. | https://ruben.substack.com/p/1800-hours-of-claude | paid: full text served | skimmed (intro + headings) |
| 49 | 2026-07-22 | Can you detect AI? | Yes. Here's how: | https://ruben.substack.com/p/how-to-bypass-ai-detectors | paid: full text served | read (all accessible text) |
| 50 | 2026-07-15 | ChatGPT shamelessly copied Claude. | Sol-5.6 vs. Fable-5. The full breakdown. | https://ruben.substack.com/p/chatgpt-copied-claude | free | title/subtitle |
| 51 | 2026-07-08 | Fable 5. | Don't use Claude Fable-5. | https://ruben.substack.com/p/dont-use-claude-fable-5 | free | title/subtitle |
| 52 | 2026-07-01 | How to set up Claude Cowork. | Forget the other Claude. Focus on this one: | https://ruben.substack.com/p/learn-80-of-claude-cowork-in-20-minutes | free | title/subtitle |
| 53 | 2026-06-24 | AI will fail. | And everyone agrees. | https://ruben.substack.com/p/why-ai-will-fail | free | skimmed (intro + headings) |
| 54 | 2026-06-21 | Claude + Linkedin. | How to train Claude on your (best) Linkedin posts. | https://ruben.substack.com/p/claude-linkedin | free | read in full |
| 55 | 2026-06-17 | Vibecoding. | It will never make you rich. But you still need it. | https://ruben.substack.com/p/the-claude-code-bible | free | read in full |
| 56 | 2026-06-14 | Claude replaced me. | You don't need to read me anymore. | https://ruben.substack.com/p/i-replaced-myself | free | read in full |
| 57 | 2026-06-10 | Stop using your own Claude at work. | Unless you want to get sued or fired: | https://ruben.substack.com/p/how-to-use-your-personal-ai-at-work | free | title/subtitle |
| 58 | 2026-06-07 | being good at ai is (stupidly) simple | like seriously, stupidly simple: | https://ruben.substack.com/p/s | free | title/subtitle |
| 59 | 2026-06-03 | Claude 101. | 7 free guides to master Claude: | https://ruben.substack.com/p/claude-roadmap | free | title/subtitle |
| 60 | 2026-05-31 | AI is a slot machine. | And you need to be an AI gambler. | https://ruben.substack.com/p/ai-is-a-slot-machine | free | skimmed (intro + headings) |
| 61 | 2026-05-27 | AGI by 2030. | I shook hands with a Nobel Prize winner. So I asked him what happens to humans next. | https://ruben.substack.com/p/i-shook-hands-with-a-nobel-prize | free | title/subtitle |
| 62 | 2026-05-24 | Stop learning Excel. | Meet how to make spreadsheets, with AI: | https://ruben.substack.com/p/how-to-make-perfect-spreadsheets | free | title/subtitle |
| 63 | 2026-05-20 | You can't beat AI. | AI is smarter & cheaper every year. Do you? | https://ruben.substack.com/p/how-to-beat-ai-once-it-inevitably | free | read in full |
| 64 | 2026-05-17 | How to outsource everything to AI & get dumb: | (a brain rot guide) | https://ruben.substack.com/p/how-to-rot-your-brain-with-ai | free | title/subtitle |
| 65 | 2026-05-13 | Claude Connectors. | How to connect Claude to your apps: | https://ruben.substack.com/p/claude-connectors | free | title/subtitle |
| 66 | 2026-05-10 | Prompt 4.7 | You prompt (the new) Claude wrong. | https://ruben.substack.com/p/prompt-47 | free | title/subtitle |
| 67 | 2026-05-06 | Certified. | How to be Claude certified, for free: | https://ruben.substack.com/p/im-claude-certified | free | title/subtitle |
| 68 | 2026-05-03 | I can be you. | Because you're just a text file. | https://ruben.substack.com/p/youre-just-a-text-file | free | read in full |
| 69 | 2026-04-29 | It's not [X], it's [Y]. | Stop using this expression right away. You sound like an AI. | https://ruben.substack.com/p/its-not-x-its-y | free | read in full |
| 70 | 2026-04-26 | ChatGPT-5.5 or Claude 4.7? | How to pick the right AI for the job: | https://ruben.substack.com/p/everyone-wants-one-ai | free | title/subtitle |
| 71 | 2026-04-22 | Claude Design. | How to access Claude Design: | https://ruben.substack.com/p/claude-design | free | title/subtitle |
| 72 | 2026-04-19 | Claude For Dummies. | If you never opened Claude, start here: | https://ruben.substack.com/p/claude-for-dummies | free | title/subtitle |
| 73 | 2026-04-15 | Claude Cowork + Obsidian. | How to set up Claude Cowork with Obsidian: | https://ruben.substack.com/p/stop-prompting-claude | free | skimmed (intro + headings) |
| 74 | 2026-04-12 | How to stop hitting Claude usage limits. | 23 tricks to use Claude better and not spend too much money: | https://ruben.substack.com/p/how-to-stop-hitting-claude-usage | free | title/subtitle |
| 75 | 2026-04-09 | Cowork. | If you don't code, you must know Claude Cowork: | https://ruben.substack.com/p/claude-cowork-20 | free | title/subtitle |
| 76 | 2026-04-05 | I am the last of 4 kids. | So I love to be right. | https://ruben.substack.com/p/i-love-to-be-right | free | skimmed (intro + headings) |
| 77 | 2026-04-01 | Claude Skills. | How to set up Claude the right way (so you actually stop prompting). | https://ruben.substack.com/p/claude-skills | free | read in full |
| 78 | 2026-03-29 | Claude Cowork + Project. | How to best set up Claude with Projects: | https://ruben.substack.com/p/claude-cowork-project | free | skimmed (intro + headings) |
| 79 | 2026-03-25 | Claude is now YOUR computer. | How Claude is now capable of clicking on your computer, for you: | https://ruben.substack.com/p/claude-computer | free | title/subtitle |
| 80 | 2026-03-22 | Search. | This is the (new) best AI to search: | https://ruben.substack.com/p/grok-420 | free | title/subtitle |
| 81 | 2026-03-19 | Claude Code. | How to setup Claude Code (without coding): | https://ruben.substack.com/p/claude-code | free | title/subtitle |
| 82 | 2026-03-15 | The new Claude charts. | (yet another Claude upgrade) | https://ruben.substack.com/p/claude-charts | free | title/subtitle |
| 83 | 2026-03-11 | Claude for teams. | How to set up Claude for your team in 7 days (to quit ChatGPT): | https://ruben.substack.com/p/claude-for-teams | free | skimmed (intro + headings) |
| 84 | 2026-03-08 | Slides. | How to use AI to generate (fantastic) slides: | https://ruben.substack.com/p/powerpoint | free | title/subtitle |
| 85 | 2026-03-05 | Cowork. | How to set up Claude (to level up from ChatGPT): | https://ruben.substack.com/p/claude-cowork | free | skimmed (intro + headings) |
| 86 | 2026-03-01 | 🍌 Banana. | How to set up the new Nano Banana 2 from Gemini: | https://ruben.substack.com/p/banana-2-3bd | free | title/subtitle |
| 87 | 2026-02-25 | 1,000,000. | If you have access to AI, why can’t you have 1 million followers on Linkedin? | https://ruben.substack.com/p/1000000 | free | read in full |
| 88 | 2026-02-22 | Workaholic. | You have an unhealthy obsession with AI. | https://ruben.substack.com/p/ai-holic | free | title/subtitle |
| 89 | 2026-02-18 | Claude. | How to set up Claude the right way (so you actually stop going back to ChatGPT). | https://ruben.substack.com/p/claude | free | title/subtitle |
| 90 | 2026-02-15 | Bubble. | What if AI is NOT a bubble? | https://ruben.substack.com/p/bubble | free | title/subtitle |
| 91 | 2026-02-11 | 🪄 Magic. | No magic prompt is coming to save you. | https://ruben.substack.com/p/magic | free | read in full |
| 92 | 2026-02-08 | 🦥 Slow. | You live in the super-intelligence era. So why do you feel so (awfully) slow? | https://ruben.substack.com/p/slow | free | title/subtitle |
| 93 | 2026-02-04 | Quit ChatGPT. | I haven’t opened ChatGPT in the last 30 days because of Claude Cowork: | https://ruben.substack.com/p/quit-chatgpt | free | title/subtitle |
| 94 | 2026-02-01 | 🪞 Mirror. | AI is a mirror. Here's why you hate what you see: | https://ruben.substack.com/p/youre-using-ai-backwards | free | read in full |
| 95 | 2026-01-28 | How to install Claude Excel. | The best way to use AI inside spreadsheets. | https://ruben.substack.com/p/ai-couldnt-do-excel | free | title/subtitle |
| 96 | 2026-01-25 | You forgot 70% of yesterday's meeting. | And the AI solution that is NOT a bot: | https://ruben.substack.com/p/you-forgot-70-of-yesterdays-meeting | free | title/subtitle |
| 97 | 2026-01-21 | I am just a text file. | Or on "How AI is better at being me than me." | https://ruben.substack.com/p/i-am-just-a-text-file | paid: full text served | read (all accessible text) |
| 98 | 2026-01-18 | Your prompt sucks. | And no, ChatGPT won't fix it for you. | https://ruben.substack.com/p/your-prompt-sucks | free | title/subtitle |
| 99 | 2026-01-14 | how to better use AI (before prompting): | → before typing any prompt, turn this on: | https://ruben.substack.com/p/how-to-better-use-ai-before-prompting | free | title/subtitle |
| 100 | 2026-01-11 | Rovo. | How big companies use AI: | https://ruben.substack.com/p/rovo | free | title/subtitle |
| 101 | 2026-01-07 | Grok. | Grok is better than ChatGPT. | https://ruben.substack.com/p/grok-chatgpt | paid: partial (~64% served) | title/subtitle |
| 102 | 2026-01-04 | Replaced. | 47 jobs AI will replace. And the psychology of who survives. | https://ruben.substack.com/p/replaced | paid: partial (~72% served) | title/subtitle |
| 103 | 2025-12-31 | Happy New AI Year. | How to (best) master AI in 2026: | https://ruben.substack.com/p/happy-new-ai-year | paid: partial (~91% served) | title/subtitle |
| 104 | 2025-12-28 | Photoshop. | How to use Photoshop inside ChatGPT. | https://ruben.substack.com/p/app | paid: partial (~23% served) | title/subtitle |
| 105 | 2025-12-24 | 10,000 followers in 17 days. | Linkedin is easy. So easy I grew this account to 10,000 followers in 17 days, with AI. | https://ruben.substack.com/p/from-49-to-10000-followers-in-17 | paid: partial (~46% served) | read (all accessible text) |
| 106 | 2025-12-21 | Opus. | I stop using ChatGPT (because of Opus). | https://ruben.substack.com/p/opus | paid: partial (~57% served) | title/subtitle |
| 107 | 2025-12-17 | Carousels. | How to make carousels (for Linkedin), with AI. | https://ruben.substack.com/p/carousels | paid: partial (~84% served) | read (all accessible text) |
| 108 | 2025-12-14 | ChatGPT-5.2 | The new model is out. Is it really better? | https://ruben.substack.com/p/52 | paid: partial (~78% served) | title/subtitle |
| 109 | 2025-12-10 | Detection. | AI detection tools are a scam. | https://ruben.substack.com/p/detection | paid: partial (~59% served) | read (all accessible text) |
| 110 | 2025-12-07 | Declining. | ChatGPT is declining. So now, I prefer using this instead: | https://ruben.substack.com/p/declining | paid: partial (~44% served) | title/subtitle |
| 111 | 2025-12-03 | 🎙️ Flow. | Stop typing. Starting talking to your computer. | https://ruben.substack.com/p/flow | free | title/subtitle |
| 112 | 2025-11-30 | Diagram. | How to create diagrams with AI. | https://ruben.substack.com/p/infographic | paid: partial (~91% served) | title/subtitle |
| 113 | 2025-11-26 | Generic. | How to get out from the ChatGPT generic jail. | https://ruben.substack.com/p/split | paid: partial (~61% served) | read (all accessible text) |
| 114 | 2025-11-23 | The $200 ChatGPT model, but for $25. | How I access the GPT‑5.1 Pro at 12% of the cost. | https://ruben.substack.com/p/the-200-chatgpt-model-but-for-25 | paid: partial (~17% served) | title/subtitle |
| 115 | 2025-11-21 | 🍌 Pro. | The new nano-banana-pro is... bananas. | https://ruben.substack.com/p/banana-2 | free | title/subtitle |
| 116 | 2025-11-19 | Context > Prompt. | Stop prompting like it's 2022. | https://ruben.substack.com/p/context-is-all-you-need | paid: full text served | skimmed (intro + headings) |
| 117 | 2025-11-16 | Custom ChatGPT. | Stop using the default ChatGPT. Customize it: | https://ruben.substack.com/p/51 | paid: partial (~81% served) | title/subtitle |
| 118 | 2025-11-12 | Stop paying for AI courses. | These official courses are already free. | https://ruben.substack.com/p/free | paid: partial (~85% served) | title/subtitle |
| 119 | 2025-11-09 | Ban. | Ban these ChatGPT words. | https://ruben.substack.com/p/delve | paid: partial (~59% served) | read (all accessible text) |
| 120 | 2025-11-05 | Train. | How to train (your) AI on YouTube. | https://ruben.substack.com/p/youtube | paid: partial (~31% served) | read (all accessible text) |
| 121 | 2025-11-02 | Too long. | Your prompt on ChatGPT is too long. Here's the science behind it. | https://ruben.substack.com/p/long | paid: partial (~73% served) | title/subtitle |
| 122 | 2025-10-29 | You. | How to train ChatGPT to write like you. | https://ruben.substack.com/p/emdash | paid: partial (~58% served) | read (all accessible text) |
| 123 | 2025-10-26 | Joking. | On why ChatGPT, Gemini and Claude give you the same joke (and what to do instead) | https://ruben.substack.com/p/same | paid: partial (~77% served) | read (all accessible text) |
| 124 | 2025-10-22 | Atlas. | The new ChatGPT Atlas browser is live. Is it (really) better than Chrome? | https://ruben.substack.com/p/atlas | paid: full text served | title/subtitle |
| 125 | 2025-10-19 | Rude. | Be rude to ChatGPT. It makes it better. | https://ruben.substack.com/p/sorry | paid: partial (~79% served) | title/subtitle |
| 126 | 2025-10-12 | Anything. | How I master 80% of (virtually) anything. Using AI. | https://ruben.substack.com/p/master | paid: partial (~92% served) | title/subtitle |
| 127 | 2025-10-09 | How to start |  | https://ruben.substack.com/p/upgrade | paid: partial (~71% served) [page] | title/subtitle |
| 128 | 2025-10-05 | Search. | How to (best) search with AI. PS: it's not with ChatGPT. | https://ruben.substack.com/p/search | paid: partial (~51% served) | title/subtitle |
| 129 | 2025-09-28 | Video. | AI (now) makes (good) videos. | https://ruben.substack.com/p/video | paid: full text served | title/subtitle |
| 130 | 2025-09-21 | Prompt. | ChatGPT just revealed (exactly) what people prompt. It's a gold mine. | https://ruben.substack.com/p/gold | paid: full text served | read (all accessible text) |
| 131 | 2025-09-14 | Vibe. | How to vibe code (without any code). | https://ruben.substack.com/p/vibing | free | title/subtitle |
| 132 | 2025-09-07 | Image. | AI make images. But only one AI is right for you. | https://ruben.substack.com/p/imagine | free | title/subtitle |
| 133 | 2025-08-31 | Restore. | I restore my grandma's 1960s photo & animated it with AI. Here's how: | https://ruben.substack.com/p/grandma | free | title/subtitle |
| 134 | 2025-08-28 | Banana. | The new & best AI for images. Yes, it's better than ChatGPT. | https://ruben.substack.com/p/banana | free | title/subtitle |
| 135 | 2025-08-24 | Sins. | The 7 Deadly Sins of Prompting. | https://ruben.substack.com/p/the-7-deadly-sins-of-prompting | free | title/subtitle |
| 136 | 2025-08-19 | Start. | How to start with AI. | https://ruben.substack.com/p/start | paid: partial (~1% served) | title/subtitle |
| 137 | 2025-08-17 | Consultants. | Exactly how to replace consultants with AI. | https://ruben.substack.com/p/consulting | paid: full text served | skimmed (intro + headings) |
| 138 | 2025-08-14 | Business. | How to prompt ChatGPT to create a business plan. | https://ruben.substack.com/p/business-plan | paid: partial (~92% served) | skimmed (intro + headings) |
| 139 | 2025-08-10 | 10,000 followers. | How to get your first 10,000 followers on Linkedin. Using AI. | https://ruben.substack.com/p/linkedin | paid: full text served | read (all accessible text) |
| 140 | 2025-08-08 | 5. | The new ChatGPT 5 is accessible. But is it better? | https://ruben.substack.com/p/chatgpt-5 | paid: partial (~72% served) | title/subtitle |
| 141 | 2025-08-03 | How much should you spend on AI? | $20? $200? $2,000? October 2025 benchmark. | https://ruben.substack.com/p/spend | paid: partial (~90% served) | read (all accessible text) |
| 142 | 2025-07-27 | How to (actually) set up your ChatGPT. | No one gave you the correct settings before using ChatGPT. So I will. | https://ruben.substack.com/p/settings | paid: partial (~29% served) | title/subtitle |
| 143 | 2025-07-20 | 16 chatgpt myths. | No, ChatGPT does not 'read' the entire internet. | https://ruben.substack.com/p/16-chatgpt-myths | free | title/subtitle |
| 144 | 2025-07-13 | How Formula 1 uses AI (& why it matters to you). | Formula 1 runs on AI. So should you. | https://ruben.substack.com/p/f1 | free | title/subtitle |
| 145 | 2025-07-06 | How to prompt ChatGPT with context engineering. | The right context beats the right prompt. | https://ruben.substack.com/p/context | free | skimmed (intro + headings) |
| 146 | 2025-06-29 | How to train your own ChatGPT. | A step-by-step guide to Custom GPTs. | https://ruben.substack.com/p/how-to-train-your-own-chatgpt | free | skimmed (intro + headings) |
| 147 | 2025-06-22 | How ChatGPT makes you dumb. | But only if you make this mistake (& how to avoid it). | https://ruben.substack.com/p/how-chatgpt-makes-you-dumb | free | title/subtitle |
| 148 | 2025-06-15 | How to make AI battle for you. | A step-by-step guide to make ChatGPT & Claude fight for truth. | https://ruben.substack.com/p/fight | free | title/subtitle |
| 149 | 2025-06-08 | How to not prompt. | But use the Prompt Maker instead. | https://ruben.substack.com/p/prompt-maker | free | skimmed (intro + headings) |
| 150 | 2025-06-01 | How Socrates prompts ChatGPT. | Self-Ask Prompting - or the Socratic way of prompting ChatGPT. | https://ruben.substack.com/p/socrates-and-ai | free | title/subtitle |
| 151 | 2025-05-25 | How fast AI moves. | People think they know AI, but they are talking about an AI of the past. | https://ruben.substack.com/p/past | free | title/subtitle |
