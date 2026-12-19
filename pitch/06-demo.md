# Demo scenarios (exact steps and text)

**The main moment:** your edit turns into a rule. Slow down there, point at it, count to two.
Every fact in the notes below is true, so the post is safe to publish for real.

## Before you start (5 min)

- [ ] Logged in to the **demo account** (login in `docs/decisions.md`, 02:40 entry), on the **UzTech** brand
- [ ] Browser zoom at 125%. Other tabs closed. Notifications off (Focus mode).
- [ ] Phone with Telegram open on the channel you'll publish to
- [ ] **Decide where it publishes:** your own test channel (safe), or UzTech's real channel. The post below is true and doubles as your launch post, so publishing it for real is your first real published post.
- [ ] Copy the notes text below into your clipboard or a note, so you paste instead of typing
- [ ] Hotspot ready in case the Wi-Fi fails

---

## Scenario A: one post, from notes to Telegram (≈ 2 min, the main demo)

| # | Do this | Say this |
|---|---|---|
| 1 | Open **Brand brain** for UzTech. Scroll slowly past the voice, audience and rules. | "This is UzTech's brand brain: how we sound, who we write for, and what we never do. Every draft uses it." |
| 2 | Open **Calendar** (the brand's main page). Point at **Ready for you** and the month. | "Here's the month. AI planned it from our post types and upcoming events. Autopilot leaves drafts here for me to approve." |
| 3 | Press **C** (or the **New post** button). Title: `Building at Zero to One` | "Let's write a real post, right now." |
| 4 | In **Notes**, paste the text below. | "I only give it facts. It shouldn't invent anything." |
| 5 | Click **Write 3 drafts**. Wait about 20 s. | While waiting: "It's reading our brand rules and our last 10 posts, so it doesn't repeat itself." |
| 6 | Show the three options side by side. Click **Use this** on the one you like. | "Three angles: typical, bold, rare. I choose. Taste stays with me." If the channel is set to Uzbek: "My notes were in English. The draft is in Uzbek, in our voice." |
| 7 | **Make the edit** (see below), then wait for the save. | "Now I edit it the way I always would." |
| 8 | Point at **Rules from this edit**. Accept the rule. **Pause.** | "And here it is. It noticed what I changed and proposes a rule. I accept it, and every next draft follows it. A chat would forget this by next week." |
| 9 | Click **Approve**, then **Publish now**. Show your phone. | "Approved, published, live on Telegram." |

**Notes to paste (step 4):**

```
Sam, one of the UzTech organisers, is building at the Zero to One 48h AI Hackathon at Founders Hub, Tashkent, 18–20 December.
His solo project is Postbrain, an AI content assistant for founders who run several brands. It learns your voice from your edits, plans your month and publishes to Telegram.
Final pitches are on stage on Sunday, 20 December, at 16:00.
Members who run a Telegram channel can try it free: postbrain-app.vercel.app. Send Sam your feedback.
```

**The edit (step 7). Pick whichever fits the draft you got:**
- **Best:** if it ends with a wrap-up or motivational line ("Let's grow together!", "See you there!"), **delete the whole last paragraph**. Expected rule: something like "Don't end with a motivational wrap-up; end on the facts."
- If it has several emojis: **delete all the emojis**. Expected rule: something like "Use at most one emoji" or "No emojis."
- If it opens with a question ("Have you ever…?"): **replace the first line** with `Sam is building Postbrain at Zero to One this weekend.` Expected rule: something like "Never open with a question."

The exact wording of the rule will differ. That's fine: read it out loud.

**If a step fails:**
- Drafts take longer than 40 s, or fail: open a post that already has drafts and continue from step 6.
- No rule appears: say "It usually proposes a rule here," and open **Brand brain → rules** to show rules that came from earlier edits, with the edit that caused each one.
- Publish fails, or there's no internet: stop at **Approve**. Say "Next it publishes to the channel," and show an earlier post in the Telegram channel.
- **Never debug in front of the mentor.**

---

## Scenario B: set up the mentor's own channel (≈ 3–4 min, only if they're curious and have time)

Best for the question "is it good?": they judge a draft in **their own** voice.

| # | Do this | Say this |
|---|---|---|
| 1 | Ask: "Do you have a public Telegram channel?" Create a **new brand** with its name. | "Let's see if it can sound like you." |
| 2 | In setup step 1, choose reading the **public Telegram channel** and enter their handle (e.g. `@theirchannel`). | "It reads your public posts to learn your voice." |
| 3 | Let it build the brain. Show them the voice and rules it found. | "Is this how you'd describe your own voice?" |
| 4 | Make a first post from one line they give you, e.g. their next event or news. **Write 3 drafts.** | "Which of these sounds most like you?" |
| 5 | Ask them to change one thing in the draft. Show the proposed rule. | "That's your rule now." |

Don't publish to their channel. Stop at the draft and rule. That's the proof.

---

## Scenario C: Kulgilektual, from website and code to a Telegram post (recommended for the checkpoint)

**Why it's strong:** it's your real product, every fact is true, and it shows the full path: website → brand brain → a post about real feature updates → test channel. Mentors see onboarding from zero, not a prepared demo brand.

### Prepare once (10 min)

1. **Create a test Telegram channel**, e.g. "Kulgilektual test". Make it public, so autopilot can read views later.
2. **Add @postbrain_bot to the channel as an admin** with the right to post messages.
3. **Time yourself on the full run below.** Website reading takes up to 2 minutes. If the whole setup takes longer than 3–4 minutes, start it at the **beginning** of the checkpoint and talk over it.
4. **After the test, delete the brand:** brand **Settings → General**, at the bottom. Then re-run it live at the checkpoint. Keep the test channel. You can delete its test posts in Telegram.

### Path 1: in the app (≈ 4 min, safe)

| # | Do this | Say this |
|---|---|---|
| 1 | **New brand** → name `Kulgilektual`, type: startup (or personal). | "Let's start a brand from zero. This is my own product, Kulgilektual." |
| 2 | Setup, step **about your brand / accounts**: in **Website** enter `kulgilektual.com`. (Also add the real Kulgilektual Telegram channel if it has one: that reads up to 12 months of posts and learns the voice much better.) | "It reads the home and About pages. Our server never fetches the site itself; Claude does, limited to that one domain." |
| 3 | Wait for the summary. Show **what it does, offers, audience, tone**. | "Is that right? That's what it understood from the website alone." |
| 4 | **Pick a voice**: choose the closest of the three and say what you dislike in another. | "What I dislike becomes the first never-rules." |
| 5 | **Channels**: connect the test channel (the bot is already an admin). | |
| 6 | **Pillars**: accept the suggestions, or add `Product updates`. | |
| 7 | **First post**: title `What's new on the site`. Paste the notes below. **Write 3 drafts.** | "Raw material from the code changes. Facts only." |
| 8 | **Use this** → make one edit (cut the wrap-up, or the emojis) → show **Rules from this edit** → accept. **Pause.** | "It learned from my edit." |
| 9 | **Approve → Publish now.** Show the post on your phone. | "Website to published post in about four minutes." |

**Notes to paste (step 7)**, written from the real commits in `kulgilektual-astro` (last 30 days, user-facing only):

```
Product updates on kulgilektual.com:
- New live stats page at kulgilektual.com/jonli/
- The home page now shows a ticket for the next live show
- The 18 December live show is now on the site
- Episode 59 is up
- The site now runs on our own server: during an update it is down for about 2 seconds instead of 30
```

The site is in Uzbek, so set the channel language to **Uzbek**: notes in English, post in Uzbek. Point that out.

### Path 2: from the codebase with Claude Code + the Postbrain MCP server (≈ 3 min, for "why not just AI?")

This answers question 3 live: **your own AI agent reads the code, and Postbrain keeps the brand, the rules and the publishing.**

**Set up once:**
1. In Postbrain: **Settings → Integrations → API keys → Create key**. Choose **write**, limited to the Kulgilektual brand. Copy the key (it's shown once).
2. In a terminal:
   ```
   claude mcp add --transport http postbrain https://postbrain-app.vercel.app/api/mcp --header "Authorization: Bearer <key>"
   ```
3. Open Claude Code in `~/projects/kulgilektual-astro`.

**At the demo, paste this prompt into Claude Code:**

```
Read the git log of this repo for the last 30 days. Pick the changes a Kulgilektual viewer would care about (skip CI, deploy and refactor commits unless they change something users notice).
Then use the Postbrain tools: get the brand brain for "Kulgilektual", create a post titled "What's new on the site" with those changes as notes, and submit a draft in the brand's voice and language. Don't schedule it.
```

Then switch to Postbrain: the post is there, with the agent's draft marked "Your AI" and Postbrain's checks. **Edit it → the rule appears → approve → publish.**

> "My own AI read the code. Postbrain gave it the brand brain, checked its draft and learned from my edit. A Claude Project can't publish, plan or learn on its own. Together they can."

**Test Path 2 yourself first.** If any step fails, use Path 1 at the checkpoint and only mention that Path 2 exists.

---

## For the final on stage (90 s version)

Same as Scenario A, but prepare it beforehand: the post is already created with notes, so start at step 5 (**Write 3 drafts**). Skip Brand brain detail: one sentence, then the Calendar.

## Backup video (record Sun 08:00–09:00)

- 60–90 s of Scenario A, no voice (you talk over it)
- Save it locally **and** upload it (an unlisted YouTube link or Drive) for the submission form
