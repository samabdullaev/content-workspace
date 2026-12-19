# Checkpoint 1: the talk (7 min, no demo needed)

**Your slot: 15:09, Table D. Be there at 15:04.** End of the hall, 1st floor. Two people can come: you're the captain *and* the person with the laptop.
**Mentors at Table D:** Alex Gushchin (CPO, Click Avto) and Fakhriddin Yusupov (Founder & CEO, Delever).
(Semyon Morgunov from Yandex is on the **final jury**, not this table. His notes are at the bottom for Sunday.)

Organizers: *"A demo isn't required. Briefly say what you're doing, what already works and what you'll have by the final. The mentor will give advice and ask questions."*

Plan: **talk ~2 min → their questions ~3 min → your questions ~2 min.** Keep the laptop open on the live site in case they want to see something.

---

## The 2-minute talk

**Who and what (20 s)**
> Hi, I'm Sam, team Content Workspace. Our product is Postbrain. It's an AI content assistant for founders who run several brands: a startup, a personal brand, a community. It learns your voice from your edits, plans your month and publishes to Telegram, in English and Uzbek.

**Why (25 s)**
> I've run communities for years: Kompas for school students, in Tajik, and now UzTech. Every week the same thing happens. You explain the brand to ChatGPT again, fix the tone again, and copy the post into Telegram by hand. Next week the chat has forgotten everything. Building got cheap with AI. Marketing didn't.

**What already works (40 s)**
> It's live at postbrain-app.vercel.app. What works today:
> - You give it your website or Telegram channel, and it builds a brand brain: what you do, your audience, your voice.
> - It plans the month and writes three drafts from your raw notes.
> - When you edit a draft, it turns your edit into a rule, so the next draft doesn't make the same mistake.
> - You approve, and it publishes or schedules to Telegram.
> - Autopilot checks results, scans the market and keeps two weeks of drafts ready for approval.
> - And your own AI agent, like Claude, can connect to it through MCP.

**By the final (20 s)**
> By tomorrow: real users. I launch to UzTech tonight, and my goal is 30 by noon. Real posts going out for my own brands. And payments through taps., so people can actually pay.

**Hand over (5 s)**
> That's where we are. I'd love your questions, and I have three of my own.

---

## Tailored for Table D

### Fakhriddin Yusupov (Delever): lead with the "AI content for products" fit
His own challenge describes our product: *"A business has dozens of products but not enough time or people for photos, descriptions and posts for every network → an AI tool that creates content for products on its own and publishes it."*
- **Say:** "Your 'AI content for products' challenge is close to what Postbrain does: it learns the brand, plans the posts and publishes them. Right now it's text and Telegram; restaurants' menu items are a natural next step."
- **Also fits "Business inside AI agents":** "Postbrain already has an MCP server: an AI agent can read a brand's brain and create posts in its voice."
- What Delever is (from delever.uz, their own figures): a restaurant and delivery platform with its own app, site, **Telegram bot**, QR menu and kiosk. It handles aggregator orders, couriers, loyalty and analytics, and integrates Click/Payme/Uzum. It says it serves 1,400+ venues in seven countries.
- **Position Postbrain as a complement, not a competitor:** they run ordering and loyalty; we run the brand's content.
- **His question to expect:** "Would restaurants use this?" Honest answer: "I haven't tested with restaurants yet. Our first users are founders and communities. I'd love to try one of your restaurants."
- **Ask him:** "Would one Delever restaurant try Postbrain this weekend, so I can test the product-content case?" and "Does Postbrain count for your 'AI content for products' challenge?"

### Alex Gushchin (Click Avto, CPO): a product person
I couldn't read his profile. This is inferred from his title, so use it lightly.
- Expect product questions: **who is the user, why do they come back, what's the first moment of value?**
- **First moment of value:** "Within 5 minutes: website in, brand brain out, first draft in your voice."
- **Why they come back:** "Every week autopilot leaves drafts ready to approve, and every edit makes the next draft better. Switching means losing your brain."
- **Ask him:** "What would you cut from the product to make the first five minutes clearer?"

---

## Your three questions (pick based on time)
1. **"Is this a good project? Would you use it, or tell a founder to? What's the weakest part?"**
2. **"Would people pay? Who first, and how much: $9 a month, or a founding-member payment now?"**
3. **"How do we stay different from Claude Projects and Skills, ChatGPT Projects or Gemini Gems as they get better?"**
   If they turn it back on you: "A chat can write. It doesn't learn from your edits on its own, doesn't plan, publish or track results, and doesn't handle several brands with a team. And we're not either-or: your Claude can connect to Postbrain." (Long version: `05-qa-prep.md`.)

Write their answers down. Don't defend: "Thank you, that's useful."

## Likely questions, short answers

| They ask | You say |
|---|---|
| "Do you have users?" | "Not yet. Every account so far is my own testing. I launch to UzTech tonight, with a goal of 30 by noon." |
| "What's different from ChatGPT?" | "A chat writes a post. Postbrain runs the channel: memory, rules from your edits, a month plan and publishing." |
| "Who pays?" | "Founders and channel owners without an SMM team. Free for one brand, about $9 a month for three. An agency starts at about $205." |
| "Isn't it easy to copy?" | "The code, yes. The learned rules and history of each brand, plus local fit (Uzbek, Telegram), aren't." |
| "How much does the AI cost?" | "About 4 cents for three drafts. Plans use monthly credits, so cost stays below the price." |
| "Why solo?" | "AI lets one person build and run it. That's also my point: one founder, several brands, with AI." |

---

## For the final: Semyon Morgunov (Yandex Uzbekistan, Head of FinTech, jury)
I couldn't read his profile, so don't assume his interests. From his title: expect **money questions** (who pays, unit economics, payments).
- Have ready: about $9 a month, about 4 cents for three drafts, an active brand costs about $3–5.60 a month in AI, credits keep us above cost, payments through taps.
- Don't pitch Postbrain as a fintech product.

---

## Optional: show Claude Code + Postbrain MCP (only if they ask "why not just Claude?")

Set up and test before 15:00. If any step fails, skip it.

1. Postbrain → **Settings → Integrations → API keys → Create key**: name `Claude Code`, **read and write**. Copy the key (shown once).
2. Terminal: `claude mcp add --transport http postbrain https://postbrain-app.vercel.app/api/mcp --header "Authorization: Bearer <key>"`, then **`clear` the terminal** so the key isn't on screen.
3. Start `claude`, type `/mcp`, and check that **postbrain** is connected. Test with: `List my Postbrain brands.`
4. **Show (about 60 s):**
   ```
   Use Postbrain. Get the brand brain for UzTech. Create a post titled "Building at Zero to One" with these notes: Sam, one of the UzTech organisers, is building Postbrain at the Zero to One 48h AI Hackathon at Founders Hub, Tashkent, 18–20 December. Final pitches are on Sunday at 16:00. Write the post yourself in the brand's voice and language and submit it as a draft. Don't schedule it.
   ```
   Then: `Don't use exclamation marks in UzTech posts. Remember that.` → Claude proposes a rule.
5. Switch to Postbrain: the post has the draft marked **Your AI**, with Postbrain's checks, and the rule waits under **From your AI assistant**.
   > "My own Claude writes. Postbrain keeps the brand, checks the draft and learns the rule. We're the system around the chat, not a competitor to it."
6. After the hackathon: revoke the key.
