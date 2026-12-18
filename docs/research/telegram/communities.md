# Telegram research: community channels (Dec 2025 – Dec 2026)

Scraped 19 Dec 2026 from the public web preview (`t.me/s/<username>`), covering 1 Dec 2025 to 18 Dec 2026. All numbers are computed by script. Times are Tashkent (UTC+5). "Median views" covers text posts more than 10 days old. Raw data stays outside the repo. The 10 verbatim UzTech posts are in [uztech-samples.md](uztech-samples.md).

## The five channels

| Channel | What it is | Subs | Posts (12 mo) | Posts/mo | Median views | Views ÷ subs |
|---|---|---|---|---|---|---|
| [@UzTechUK](https://t.me/UzTechUK) | Uzbek developers in the UK (diaspora) | 823 | 161 | 12 | 679 | **0.83** |
| [@gdgtashkent](https://t.me/gdgtashkent) | Google Developer Group Tashkent | 5.02K | 78 | 6 (bursty) | 3,725 | 0.74 |
| [@uzbekdevs](https://t.me/uzbekdevs) | "Uzbek Developers": free learning community | 2.17K | 677 | 52 | 424 | 0.20 |
| [@womenintechuz](https://t.me/womenintechuz) | Women in Tech® Uzbekistan (professional NGO community) | 2.03K | 526 | 40 | 459 | 0.23 |
| [@wiutsov](https://t.me/wiutsov) | WIUT School of Volunteers (student community) | 6.61K | 248 | 19 | 2,765 | 0.42 |

Post counts leave out service messages. Dropped candidates: @DSR_Tashkent (a company), @pythonuz (inactive since 2022), @wtmtashkent and @gdgcampusesuzb (too small).

---

## 1. UzTech UK (@UzTechUK)

**Numbers.** 161 posts. The volume follows the meetup season: Apr 25, Jun 22, Mar 18, but only 4 in Sep (summer break) and 2 in Dec 2025. Friday is the main day (55 posts, 34%), then Thursday (27). Posting peaks at 13:00–14:00 Tashkent (08:00–09:00 London) and again at 22:00 (17:00–18:00 London, the event start). Formats: 45% text-only, 46% photo (one image per announcement), 15% forwards, and 1 poll all year. Median length is 535 characters, 26% of posts run 800+, and posts are long only for digests and hackathons. Language: Uzbek Latin in 134 posts, English in 14 (job posts and partner events), and mixed in 10. English tech terms are glued to Uzbek suffixes: *Meetup'imiz*, *AI'ni*, *tool'lar*, *IDE'larda*, *codingni*.

**Apostrophes are a mess.** Across oʻ/gʻ the channel uses ‘ U+2018 (474), ASCII ' (90), the correct ʻ U+02BB (75), backtick ` (49) and ’ (37). Posts by different admins use different variants, and some single posts mix two of them (*Ro`yxatdan … roʻyxatdan*).

**Signature habits.**
- Header line `🇺🇿 UzTech - IT Hamjamiyati 🇬🇧` (38 posts).
- Opening `Assalomu alaykum, do‘stlar!` (35 posts start with *Assalomu*).
- Event block `🗓 Sana / 🕕 Soat (London vaqti) / 📍 Manzil`.
- A social footer on almost every post: `📱 @UzTechUK | 😎 … | uztech.uk/social`, using custom premium emoji logos.
- Religious and soft phrasing: *Nasib qilsa*, *Ko‘rishguncha*.
- Hashtags are almost never used (9 posts). Median emoji count is 7, but most of those sit in the footer and date block.

**CTAs.** Register or join the link (58 posts), come and attend (32), "ask questions under this post" (16).

**The event chain is the channel.** In a typical meetup week:
1. Announcement on Tue–Thu, with a photo.
2. `Ertaga meetup bor!` the day before.
3. `Assalomu alaykum! Bugun 18:00'da…` on Friday at 09:00 London.
4. The announcement re-shared as a reply on Friday afternoon (24 posts are replies to the channel's own posts).
5. `Biz boshladik: <link>` at the start time.
6. On Saturday or Sunday, a `Kechagi meetup…` recap with a photo, a thank-you and the resources.

Measured over the year: 33 announcements, 33 day-of reminders, 16 day-before teasers, 16 "we've started" posts and 16 recaps.

**What performs.** Median views tripled, from 336 (Dec 2025) to 1,060 (Jul 2026). The rise starts when the weekly *AI Dars* series began in April (prompting, AI coding, Claude Code, MCP, Skills). Top 10 by views:
- The MCP day-of reminder (6,060).
- The Claude Code announcement (5,890).
- Two "Biz boshladik" live links (5,420 and 5,180).
- The World Cup watch party in English (5,250).
- The AI Dars season-1 wrap (2,340).
- The Global Talent Visa recap (1,990).
- "How to get a SWE job in the UK" (1,890).
- An AI-automation meetup (1,740).
- The Kudrat Isabaev job-hunt day-of reminder (1,310).

The top five are 6–9× the median on an 823-subscriber channel, so they were probably forwarded outside it (not checkable from public data). **What the top posts share:** AI tools named in plain Uzbek, UK careers and visas, and very short "it's today / we're live" posts with one link. **Bottom:** forwards of community or religious notices, the Ramadan wrap, an English student game-night forward and a podcast forward (256–284 views). Content that isn't about tech or the UK, or that is someone else's post, does worst.

**What it never does:** polls (one all year), hashtag systems, memes, politics, Russian-language posts.

### Brand brain draft: UzTech UK
- **Message:** Uzbek tech people in the UK learning together, with weekly meetups that are practical, free and over tea.
- **Audience:**
  - Uzbek students and graduates in the UK, junior to mid engineers, and career-switchers into IT.
  - Second ring: Uzbek AI learners in Uzbekistan who watch the YouTube streams.
- **Tone:**
  - *Warm and familial.* Means "do‘stlar", "Assalomu alaykum", tea and pizza after the talk. Doesn't mean gushing or overly casual slang.
  - *Practical.* Means the topic, what you'll learn, date, time and place. Doesn't mean hype.
  - *Humble "we".* Means "birga ko‘rib chiqamiz" (we'll look at it together). Doesn't mean guru voice or "I teach you".
  - *Grateful.* Every recap ends with thanks. Doesn't mean flattery.
  - *Gently devout.* "Nasib qilsa" is natural. Doesn't mean religious content in tech posts.
- **Never rules** (they match Sam's brief):
  - No promised jobs, visas or "guarantees".
  - No clickbait or fake numbers.
  - No politics.
  - No criticising other communities.
  - Always give the time in London time.
  - Never leave out the registration link or the place.
  - No Russian-language posts.
- **Rubrics:**
  - **Meetup announcement.** Goal: attendance. Photo plus the event block. About 3/mo. "Bu safar Claude Code haqida gaplashamiz…"
  - **Ertaga / Bugun reminder.** Goal: show-up. Text only, under 400 characters. About 4/mo. "Bugun 18:00'da offlayn uchrashuvimiz bo‘lib o‘tadi."
  - **Biz boshladik (live link).** Goal: remote reach. Under 150 characters. About 1–2/mo. Usually the most-viewed format.
  - **Recap + thanks.** Goal: trust and FOMO. Photo, 500–800 characters, numbers ("20ga yaqin ishtirokchi"). About 1–2/mo.
  - **Resources / season wrap.** Goal: value. A list of links plus homework. About 0.5/mo.
  - **Bu haftadagi tech tadbirlar.** Goal: value and habit. Numbered list of free London events plus Luma links. Weekly in season.
  - **Community outings.** Oxford, Cambridge, Bloomberg visit, football. Goal: belonging. About 1/mo.
  - **Jobs and partner reposts.** Goal: value. Forward or English text. About 1/mo.
- **Rhythm:** about 12 posts/mo. Meetup day is Friday 18:00 London. Posts go out at 09:00 London (announcement and reminders) and at event start. Recap within 24 h. Pause in August–September and over Ramadan evenings.
- **Voice samples:**
  1. "Kechagi meetup juda foydali va qiziqarli o'tdi 🚀 … Meetup'dan keyin esa odatdagidek pizza ustida suhbatni davom ettirdik 🍕 Barchaga rahmat!"
  2. "Eng muhimi: kod yozishni bilmasangiz ham kelavering. Jamoangiz bo‘lmasa, kelganingizda tuzib olinadi. … Bu musobaqa emas. Sovrin yo‘q, reyting yo‘q"
  3. "Biz boshladik: https://youtu.be/… Savollaringiz bo‘lsa, ushbu post ostida yozib qoldiring."

---

## 2. GDG Tashkent (@gdgtashkent)

**Numbers.** 78 posts, and almost half of them (37) came in Dec 2025, live-posting DevFest Uzbekistan ’25. Some months have 0–1 posts. Saturday is the top day (33 posts, the DevFest day), otherwise 10:00–11:00. Formats: photo 22, video 17 (speaker teaser clips), text 25. Language is mostly English (51); Uzbek (7) appears only in partner posts forwarded from New Uzbekistan University. ‘ dominates the apostrophes (135). Emoji are sparse (median 2), with structured markers such as ➖ 📌 👨‍💻 🎟.

**Rubrics found:**
- Countdown teasers ("ALMOST 2 DAYS", "LESS THAN THREE DAYS").
- `#speaker` cards (name, role @ company, talk title).
- Live updates ("🚀 Keynote started!", "Event is live at:").
- "Build with AI" series announcements.
- Partner hackathons and ideathons.
- "Thank you so much for coming" recaps.
- A State of AI survey.

**What performs:** a detailed series launch ("Build with AI Series Month with an Ideathon", 16,500), university hackathons (15,000 and 12,800), and the first event of the year (11,900): long posts (1–2.4K characters), a named series, free entry, a big-brand partner. **Worst:** day-of micro-updates (2,300–2,600); on the day, the audience is at the venue.

### Brand brain draft: GDG Tashkent
- **Message:** Tashkent's developer community for learning and building with Google tech and AI, alongside the best local companies.
- **Audience:** Developers, students and AI/ML enthusiasts in Tashkent, plus university partners.
- **Tone:**
  - *Energetic.* Means 🔥/⚡️ hooks and "NEXT WEEK!". Doesn't mean all caps everywhere.
  - *Credible.* Means speaker titles and company names. Doesn't mean corporate stiffness.
  - *Global-local.* Means English with Google framing. Doesn't mean translated-sounding copy.
- **Never rules:** no event without a speaker list; no posts without a registration link; no Russian-only posts; no vendor ads; no off-topic forwards.
- **Rubrics:**
  - Series launch: 1/series, long post.
  - Speaker card `#speaker`: 3–5 per event.
  - Countdown: 2–3 per flagship event.
  - Live updates on the day: 5–10 per flagship.
  - Partner hackathon: about 1/mo.
  - Thank-you recap: 1 per event.
- **Rhythm:** campaign bursts around 3–4 events a year; otherwise silence.
- **Voice samples:**
  1. "🔥 AI in FinTech Meetup is coming NEXT WEEK! GDG Tashkent is joining forces with top FinTech companies - Salmon and Uzum - to talk about how they're using AI in real software development."
  2. "ALMOST 2 DAYS. Panorama Cinema Palace📍 Already counting down the hours?"
  3. "Thank you so much for coming, we had a great session today. Thanks to @impactthub for hosting us."

---

## 3. Uzbek Developers (@uzbekdevs)

**Numbers.** 677 posts. The rate jumped from about 20/mo to 90–107/mo in July 2026, when an automated **#wiki / #texnologiya glossary** started (397 posts, about 30/mo). It posts every day of the week from 06:00 to 20:00, evenly spread, which looks like a scheduler. Median length is 417 characters with a tight spread (p25 278, p75 471): template output. Uzbek Latin in 570 posts. Hashtags on 510 posts, always ending in `#uzbekdevs`, plus a footer `uzbekdevs.uz / @uzbekdevs`. Apostrophes are split almost evenly between ‘ (789) and ASCII ' (778). 27 posts use the **new-alphabet letters ö ş ç ğ** (*böyiça, töğri, söm*).

**What performs:** structured course outlines ("Python dasturlash tili" table of contents, 2,020 and 1,860; PHP 1,680; Java 1,580), a legal warning about hacking, and real job posts. **Worst:** the auto-glossary (median about 400, falling every month).

**Views fell from a median of 1,155 to 315** as volume rose fivefold: the clearest evidence in the set that high-frequency AI filler **erodes reach**. Reactions median: 0. Repeated promos for the owner's own bots ("Dasturchilikda kun bo‘yi…" ×10) blur community and personal brand.

### Brand brain draft: Uzbek Developers
- **Message:** Learn programming and IT for free, in Uzbek.
- **Audience:** Beginner and self-taught Uzbek developers and students.
- **Tone:**
  - *Encyclopaedic.* Means definition, then use case, then caveat. Doesn't mean dry copy-paste.
  - *Helpful.* Means free resources. Doesn't mean selling.
  - *Plain Uzbek with English terms.* Means "NoSQL baza", "production". Doesn't mean pure-Uzbek neologisms.
- **Never rules:** no paid-course hard sell; keep #uzbekdevs on every post; no Russian; no politics; no unverified jobs.
- **Rubrics:**
  - #wiki term of the day (about 30/mo; too many).
  - #texnologiya tool card (about 6/mo).
  - #darsliklar course outline (about 1/mo; best performer).
  - #ishjoyi job (about 1/mo).
  - Project or bot promo (2–3/mo).
  - Calls for feedback ("fikringizni bildiring").
- **Rhythm:** 2–4 posts a day by scheduler.
- **Voice samples:**
  1. "Couchbase document-oriented NoSQL baza bo'lib, memory-first arxitektura va SQLga o'xshash N1QL query tili bilan ajralib turadi."
  2. "Do'stlar AI lar ham blogpost.uz ni bilib boshlabdi. Hammangizga rahmat…"
  3. "qonunchilik.uz sahifasi yangilandi o'z fikringizni bildiring. Biz uchun fikringiz muhim."

---

## 4. Women in Tech Uzbekistan (@womenintechuz)

**Numbers.** 526 posts at about 40/mo, peaking in Sep–Oct (64 and 77: CCA Awards and the Leadership Forum). Posts go out on weekdays, from 08:00 through to a 20:00 peak. Photo-led: 87% have a photo or video, and 4% are text only. These are **the longest posts in the set** (median 1,208 characters; 35% over 1,500). Language:
- English: 253 posts.
- Bilingual with a Cyrillic block (Russian alongside): 138.
- Uzbek Latin: 75.
- Russian: 23.

They forward heavily from *IT Community of Uzbekistan* (63 posts, opening with the custom-emoji wordmark `➡️▶️◀️🆗⬅️`), the source of many of their 47 new-alphabet ö/ş/ç posts (*Ötgan hafta Qarşida bölib ötgan…*). Named campaigns: #IAmRemarkable (82 posts), "Stay Safe Online: 16 Days, 16 Tips" (16), and Meet-the-finalists series.

**What performs:** youth meetups at schools (8,330 and 6,950), a free career/CV/LinkedIn workshop (6,070), a vibe-coding hackathon (5,020), and regional roadshows. **Worst:** batches of award-finalist posts published one minute apart (194–221 views) and duplicate Uzbek and Russian versions of the same forwarded post. Volume and duplication dilute reach. The median falls to about 400 in the busy autumn months.

### Brand brain draft: Women in Tech Uzbekistan
- **Message:** We open tech careers to women and girls across every region of Uzbekistan.
- **Audience:** Women and girls aged 16–35 in STEM and the regions, partners and sponsors, media.
- **Tone:**
  - *Empowering.* Means "Own your story". Doesn't mean victim framing.
  - *Celebratory.* Means named people and achievements. Doesn't mean empty superlatives.
  - *Institutional-warm.* Means partners credited. Doesn't mean press-release-only copy.
  - *Inclusive across languages.* Means En/Uz/Ru versions. Doesn't mean three copies in one feed.
- **Never rules:** never use a woman's photo or story without consent; no stereotypes; always credit partners; no paid-access-only CTAs; no political commentary; every event post carries a date, venue and link.
- **Rubrics:**
  - Event announcement (about 8/mo).
  - Event recap/highlights (about 10/mo).
  - "Meet our speaker / ambassador / finalist" (about 4/mo).
  - Awareness campaign series ("16 Days, 16 Tips"; seasonal, daily).
  - Opportunity reposts from partners (about 4/mo).
  - Partner/sponsor spotlight ("MEET OUR GOLD PARTNER").
  - Milestone and media mentions.
- **Rhythm:** 1–2 posts a day on weekdays, campaign bursts before forums and awards.
- **Voice samples:**
  1. "Own Your Career. Own Your Story. How do you choose your next career step, present your experience clearly, and become more visible to recruiters and employers?"
  2. "Only one day left until our free meetup dedicated to inspiring and empowering young people in STEM and technology. 🚀"
  3. "We are happy to share an important update for Women in Tech Uzbekistan."

---

## 5. WIUT School of Volunteers (@wiutsov)

**Numbers.** 248 posts at about 19/mo. The rhythm follows the university calendar: Oct 45, Mar 36, but May and July 5 each. Posts go out on weekdays from 10:00 to 23:59, with a notable 23:00 cluster (20 posts) when student admins post late. English in 214 posts. Openings are formulaic: "Dear Volunteers," / "Dear Students," (36 posts start with *dear*) and "📢 Call for Volunteers –" (31). A fair amount is forwarded from other university units (Students' Union, Career Centre). Short follow-ups are replies to the channel's own posts (64 replies, the most in the set): "Reminder! ⏰ 10 minutes left. IB 201", "+ I forgot to mention that coffee break will be right after meeting!".

**What performs:** concrete, scarce opportunities with a number and a prestige anchor: IOI 2026 volunteers (11,100), "20 committed volunteers" for Independence Day (10,900), Graduation (10,500), British Council (9,850), a Senate visit (9,790). **Worst:** surveys and course evaluations (1,080–1,410) and generic faculty tips. Asks that serve the institution do badly; opportunities for the member do well.

### Brand brain draft: WIUT School of Volunteers
- **Message:** Grow as a professional by volunteering at the events that matter, together with friends.
- **Audience:** WIUT undergraduates aged 17–23 looking for experience, certificates and networking.
- **Tone:**
  - *Direct.* Means "We are looking for 20 volunteers". Doesn't mean bureaucratic copy.
  - *Upbeat.* Means ✨💙. Doesn't mean childish.
  - *Respectful.* Means "Dear Volunteers". Doesn't mean stiff.
- **Never rules:** never post a call without the number of slots, dates and a form link; no unpaid "volunteering" for commercial promos; no exam or rules content without a source; no posts after deadlines without "CLOSED".
- **Rubrics:**
  - Call for volunteers (about 4/mo).
  - Event invite (about 3/mo).
  - Reminder reply (about 4/mo).
  - Thank-you recap (about 2/mo).
  - Team news and role openings.
  - Forwarded university notices.
- **Rhythm:** daily in term, near silence in May–July.
- **Voice samples:**
  1. "We are looking for 20 committed volunteers to represent WIUT at the 35th Anniversary of Uzbekistan’s Independence Day celebration."
  2. "Reminder! ⏰ 10 minutes left. IB 201 – See you there!"
  3. "Ready to take your legal knowledge beyond the classroom? ⚖️✨"

---

## Cross-channel insights for communities

**1. Communities are event engines.** In 4 of the 5 channels, the event chain (announce → teaser → day-of → live → recap) makes up 60–80% of posts. UzTech's chain runs 5–6 posts per meetup, and two of its top five posts are day-of or live-link posts. Telegram replies to the channel's own posts are the native way people link a chain (UzTech 24, wiutsov 64). It matches the UzTech SMM sheet (R01–R09). **The campaign → chain generator is the killer feature.** From one event record (title, speaker, date, time, timezone, venue, link, capacity) it should produce the whole dated chain.

**2. Cadence is seasonal, not steady.** All five have 3–10× swings between months: summer and exams for students, Ramadan, DevFest bursts. The monthly plan needs pause periods and campaign bursts, not "N posts a week".

**3. What performs, consistently:**
- Concrete, scarce, free value: "20 places", "free", named companies (Bloomberg, Uzum).
- Career and visa topics.
- AI-tool learning in the native language.
- Short "today / we're live" posts with one link.

What does badly is high-volume filler (uzbekdevs median down 73% while volume rose 5×), duplicated language versions, batch-posted cards, and institution-serving asks (surveys). **Fewer, better posts.** Postbrain should warn when the plan exceeds a brand's cadence, rather than encourage volume.

**4. Language is the hardest problem for the AI:**
- **Apostrophes:** every channel mixes ʻ ‘ ’ ' and `, often inside one post. Only 75 of 725 oʻ/gʻ occurrences at UzTech use the correct U+02BB. Postbrain should normalise to the brand's chosen variant (store it in the brand brain; default ʻ U+02BB) and never mix inside a post.
- **The new-alphabet reform letters (ö ş ç ğ)** already appear in 27 (uzbekdevs) and 47 (WiT) posts, mostly forwarded from state-linked sources. The AI must read them, and must write the brand's chosen orthography unless told otherwise.
- **Mixed tech vocabulary** keeps English roots with Uzbek suffixes joined by an apostrophe: *Meetup'imiz, AI'ni, tool'lar, IDE'larda, Claude Code'dan*. Don't "purify" these into Uzbek (*sun'iy intellekt* appears, but next to "AI"). Store a per-brand glossary: terms to keep in English, and preferred spellings.
- **Language mix per brand differs a lot:** UzTech 85% Uzbek Latin; GDG, WIUT and WiT mostly English; WiT adds Russian. "Content language" must be a brand-brain field, with optional parallel versions handled as **channel variants, not separate feed posts**.
- **Uzbek Cyrillic is almost absent** (2 of 1,690 posts): low priority.
- **Time zones:** diaspora channels write "(London vaqti)". The brand brain needs a home timezone, and drafts should state it.

**5. Templates are identity.** Every channel has fixed elements:
- A header (`🇺🇿 UzTech - IT Hamjamiyati 🇬🇧`).
- A salutation (*Assalomu alaykum, do‘stlar* / *Dear Volunteers*).
- An emoji-labelled event block (🗓 🕕 📍).
- A footer (`📱 @UzTechUK | … uztech.uk/social`, `uzbekdevs.uz / @uzbekdevs`).

Store them as brand-brain **snippets**, applied automatically, never improvised. Custom premium emoji can't be generated, so leave placeholders.

**6. Hashtags barely matter** (default none; campaign tags optional). **Forwards** (jobs, partner events) are cheap but get the fewest views everywhere, so offer "add our framing" (one line in the community's own voice above the forward).

### Features that matter most for community leaders (in priority order)
1. **Event → chain campaigns:** one event input, then 4–6 dated drafts (announce, ertaga, bugun, live link, recap, resources), linked as Telegram replies.
2. **Brand brain fields** beyond the basics:
   - orthography (apostrophe variant, alphabet);
   - languages and parallel-version policy;
   - home timezone;
   - header, footer and event-block snippets;
   - tech-term glossary.
3. **Seasonal monthly plan** with breaks, plus a warning when the plan drifts into filler volume.
4. **Recap from inputs:** photos plus attendee count plus 2–3 notes, turned into a warm thank-you recap. Recaps are the trust posts.
5. **"Live now" one-tap posts** and scheduled day-of reminders at the brand's usual hours (UzTech: 09:00 London, then at event start).
6. **Weekly digest builder** (paste Luma links, get "Bu haftadagi tech tadbirlar").
7. Performance view: views ÷ subscribers per rubric.

## Limits
Rubric counts come from a keyword classifier, checked against samples, so they are approximate. Views are a single snapshot, and reactions are only partly visible, so they aren't used for ranking.
