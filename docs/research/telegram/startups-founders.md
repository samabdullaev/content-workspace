# Telegram research: startups and founders (Uzbekistan)

Window: 1 Dec 2025 – 18 Dec 2026. Scraped on 19 Dec 2026 from the public web preview (`t.me/s/<username>`). Every number below was computed with Python over the scraped JSON; none were estimated by eye. Times are Tashkent (UTC+5).

| Channel | Type | Subscribers | Posts in window | Median views |
|---|---|---|---|---|
| [@paiziev24](https://t.me/s/paiziev24): Akmal Paiziev | Founder, personal (MyTaxi, Express24, Workly, now Numeo.ai) | 13.7K | 651 | 7,520 |
| [@benrov](https://t.me/s/benrov): Bahodir Rajabov | Founder, personal (Surgent, SF) | 2.21K | 151 | 3,820 |
| [@mohirdev](https://t.me/s/mohirdev): MohirDev.uz | Company, edtech | 18.2K | 120 | 10,550 |
| [@uzumbank](https://t.me/s/uzumbank): Uzum Bank | Company, fintech | 94.2K | 229 | 55,800 |
| [@mytaxiuz](https://t.me/s/mytaxiuz): MyTaxi | Company, mobility (Paiziev founded it) | 1.95K | 50 | 1,585 |

A sixth channel, [@husanmd](https://t.me/s/husanmd) (Husan Mavlonov, 1.95K subscribers, 82 posts, English only), was scraped as a check. It is the co-founder of the company benrov posts about, and both posted the same YC announcement. It is cited only where it adds something.

**How the data was collected.** The scripts are in the scratchpad (`tg-scripts-founders/scrape.py`, `analyze.py`, `rubrics.py`), and the raw JSON is in `tg-data/`. Both stay out of the repo. Python's default certificate store failed behind the local proxy, so the scraper loads the macOS system roots.

**Caveats.**
- Views keep growing as a post ages, so December 2026 posts are under-counted.
- Telegram's preview replaces premium custom emoji with a "Please open Telegram to view this post" placeholder. That placeholder appears in 78/120 MohirDev posts and 128/229 Uzum Bank posts, which means the real emoji use of the company channels is higher than the counts below.
- Rubrics were assigned with keyword rules, so the shares are approximate. One post can hit more than one rubric.
- Searching tgstat for founders did not work (it returns 403). Most guessed founder usernames were dead or were personal accounts rather than channels. Founder channels that post publicly in Uzbek turned out to be scarce, which is itself a finding.

---

## 1. @paiziev24: Akmal Paiziev (founder, personal brand)

**Numbers.**
- **Cadence:** about 50 posts a month (range 26–81). The Oct 2026 peak of 81 coincides with Numeo hiring and the AI/data-leak commentary.
- **Days and times:** every day of the week, with Fri and Sat the busiest. 40% of posts go out between 21:00 and 03:00, because he lives in California and posts in his own daytime.
- **Formats:** text 37%, photo 22%, link 18%, video 16% (mostly round or short clips), album 6%.
- **Length:** median 331 characters. p25 = 121, p75 = 783, p90 = 1,463. 94 posts run past 1,200 characters, which makes them essays.
- **Script switch:** in Dec 2025 and Jan 2026, 84 of 103 posts were in Uzbek Cyrillic. From March onward the channel is about 98% Latin. Post #1913 (Feb 2026) explains why: the 20–30-year-old audience told him Cyrillic is hard to read, so he moved to Latin "as a one-month experiment", and he stayed.
- **Language now:** mostly Uzbek Latin. About 8% English (hiring posts, YC forwards), a few posts in Russian. Uzbek and English are mixed freely inside sentences ("product-market fit", "AI agent", "ARR").
- **Apostrophes:** messy and inconsistent: ‘ 1,783, ’ 790, ' 236, ʻ 73. Several apostrophe styles often appear in one post.
- **Signature:** 505/651 posts end with `@paiziev24`.
- **Hashtags and emoji:** hashtags in 12 posts. Emoji are almost absent: 604/651 posts have none.
- **Engagement is very flat.** Median views barely move with format (photo 7.5K, text 7.6K, link 7.9K) or with length. Median reactions per post: 90.

**Rubrics (keyword clusters, share of posts, median views).**
- AI commentary and experiments: 35%, 7.6K
- Startup and founder lessons, including pitch critiques: 24%, 7.7K
- Uzbek ecosystem and Uzbek founders abroad: 19%, 7.7K
- Own companies (Numeo, MyTaxi, Express24, Newmax): 17%, 7.3K
- Life in the US and family: 14%, 7.6K
- Hiring: 7%. This rubric has the highest median, 8.2K.

**Top 10 by views, and what they share.**
1. #1900 (51.3K), Imkon Scholars: helping talented teens reach top universities, told through his daughter's story.
2. #2222 (34.5K), a Swedish forestry-drone startup, in Russian.
3. #2012 (30K), how AI hits white-collar jobs.
4. #2288 (24.2K), a single photo with only the `@paiziev24` signature.
5. #2522 (23.1K), "Kazakhstan invests billions in AI infrastructure. What about us?"
6. #2442 (22.9K), meeting Uzbek founders in Menlo Park.
7. #2313 (22.1K), OpenRouter's raise.
8. #2073 (21.5K), "paying by Visa in Tashkent has got hard. Payment UX got worse."
9. #1906 (19.8K), a satirical CRM sales-call script after the eGov data leak.
10. #2410 (18.5K), a lesson taken from a football interview.

What they share: Uzbekistan as the stakes ("and us?"), a personal angle (daughter, friend, his own observation), and a clear opinion. Product updates do not appear on this list.

**Weakest posts.** Captionless round videos (about 4.5K), one-liners about other people's news, and very fresh December posts (which are still accumulating views). The bottom 10% is mostly low-effort reposts without a take.

**Hooks and CTAs.**
- Recurring openers: "Bugun …" (today I …), "Kecha …" (yesterday I met / talked to …), and "Startap asoschisi sifatida …" (as a startup founder …). Some open with a direct contrarian claim ("Ha, dizaynerlar ishsiz qoladi" – yes, designers will lose their jobs).
- CTAs are rare and soft: ask for comments (about 10%) or link a job form. There is no "subscribe" and no sales push.
- Campaign chains:
  - Numeo hiring bursts (Jan–Feb, Oct), the same role posted in English and Uzbek.
  - The Uzbek alphabet-reform thread (Jul–Aug, 3+ posts, defending his position after pushback).
  - The YC-for-Uzbeks series (Nov 2026).

**Never does:** giveaways, hashtags-as-structure, emoji bullets, polls (1 in a year), paid promos, formal "hurmatli obunachilar" (dear subscribers) greetings, or holiday greeting cards.

**Brand brain draft (Postbrain shape).**
- **Message:** "An Uzbek serial founder in Silicon Valley thinking out loud about what Uzbekistan should build next."
- **Audience:** Uzbek founders, engineers and students aged 20–35, in Tashkent and abroad, who read Uzbek Latin and follow AI.
- **Tone:**
  - *Candid:* means admitting his own mistakes in public ("Kecha men strategik xato qilibman" – yesterday I made a strategic mistake). Doesn't mean oversharing company secrets.
  - *Opinionated:* means taking a side on policy, AI and the alphabet. Doesn't mean picking a political party.
  - *Conversational:* means short paragraphs and spoken Uzbek. Doesn't mean slang or emoji.
  - *Ecosystem-first:* means comparing everything to Uzbekistan. Doesn't mean nationalism.
- **Never-rules:**
  1. No emoji bullets or decorative emoji.
  2. No hashtags.
  3. No giveaway or "subscribe" CTAs.
  4. No Cyrillic for Uzbek text any more, since the audience asked for Latin.
  5. Don't post a link without a one-line personal take.
  6. Never drop the `@paiziev24` signature.
  7. No corporate "we are pleased to announce".
- **Rubrics:**
  - *AI take* (goal: thought leadership). Text or link, about 15 a month. Example: #2012 on AI and white-collar jobs.
  - *Founder lesson* (goal: credibility). Text, 300–1,500 characters, about 10 a month. Example: #2428 on PMF and Meta.
  - *Ecosystem watch, "and us?"* (goal: reach and debate). Text or photo, about 6 a month. Example: #2522 on Kazakhstan's AI spending.
  - *Hiring at our companies* (goal: recruiting). Text, in English and Uzbek, 3–4 a month. Example: the #1916 Numeo full-stack role.
  - *Notes from the Valley* (goal: warmth and access). Photo plus 1–3 lines, about 8 a month. Example: #2226 on self-driving cars in SF.
  - *Helping young Uzbeks* (goal: legacy and community). Long text, about 2 a month. Example: #1900 on Imkon Scholars.
- **Rhythm:** 1–3 posts a day, every day, in the US daytime (21:00–02:00 Tashkent). No fixed slots.
- **Voice samples:**
  - "Kecha men strategik xato qilibman. Kompaniyamizdagi ish o'rni xaqidagi postni kirill alifbosida joylab. … 20-30 yosh atrofidagi auditoriyam menga biz kirilcha o'qishimiz qiyin … deyishdi." (#1913)
  - "Toshkentda Visa kartada pul to'lash qiyin bo'lib qolibdi. … To'lov UX yomonlashganini sezdim." (#2073)
  - "PMF - pul, talant yoki katta distribution borligi bilan avtomatik keladigan narsa emas…" (#2428)

## 2. @benrov: Bahodir Rajabov (young founder, build-in-public)

**Numbers.**
- **Cadence:** 151 posts, but sharply decaying: 46 in Dec 2025, then 19, 20 and 15, then 2–8 a month from May. The posting slowed once the company got busy (YC W27 in Nov 2026).
- **Days and times:** posts land between 09:00 and 15:00 Tashkent.
- **Formats:** photo 50%, text 34%, video 7%.
- **Length:** median 108 characters, p90 = 356. These are tweet-length posts.
- **Language:** English 64%, Uzbek Latin 15%, mixed 5%. Mostly lowercase, X/Twitter register ("lowkey", "LFGooo", "hella fast").
- **Hashtags and emoji:** essentially none (137/151 posts have zero emoji).
- **Reactions:** median 30 per post.

**Rubrics.**
- Own startup (Surgent: updates, customers, the Whop investment): 21%, 3.5K median.
- AI/tech hot takes: 21%.
- SF founder sightings and networking: 20%.
- Uzbeks in YC and accelerators: 17%, the best-performing cluster at 4.2K.
- Hiring and referrals for friends: 5%, 4.5K.

**Top posts.**
- #755 (34.3K): "tldr: Whop'dan $500,000 investitsiya oldik" – we raised $500,000 from Whop.
- #782 and #781 (22.9K, 19.3K): the first Uzbek in YC X26.
- #768 (19.5K): a five-step guide plus a list of accelerators for Uzbeks.
- #895 (6.3K): a fourth Uzbek gets into YC.

What they share: milestones that prove "an Uzbek can do this", plus actionable lists.

**Weakest posts.** Captionless photos and inside jokes ("Spotted Dwarkesh Patel…" 1.25K, "elon connected woow)" 1.3K). Also a 48-hour "spam the channel with Surgent projects" burst in Dec 2025.

**Never does:** Cyrillic, hashtags, emoji decoration, formal greetings, long essays (only 2 posts over 600 characters), or paid promotion.

**Brand brain draft.**
- **Message:** "A 20-year-old Uzbek founder building in San Francisco, showing that you can too."
- **Audience:** Uzbek students and junior developers (17–25) who dream of the US, YC or building a startup.
- **Tone:**
  - *Casual:* means lowercase and short. Doesn't mean careless with facts.
  - *Hype for others:* means celebrating Uzbek wins. Doesn't mean humblebragging.
  - *Transparent:* means sharing numbers ($500K raised, a $680 customer). Doesn't mean leaking investor terms.
  - *Ambitious:* means "think big". Doesn't mean preaching.
- **Never-rules:**
  1. Never write long essays.
  2. Never use corporate voice.
  3. Never use hashtags.
  4. Never use Cyrillic.
  5. Never post a pure ad without a personal angle.
  6. Never post several near-duplicate posts in a row (#781 and #782 were near-duplicates).
- **Rubrics:**
  - *Build log* (goal: product awareness). Text, about 3 a month. Example: #822, "A customer on Surgent spent $680 in 3 days."
  - *Uzbeks winning* (goal: reach). Photo plus 3 lines, about 2 a month. Example: #895.
  - *How-to-get-there list* (goal: saves and shares). Text list, about 1 a month. Example: #768.
  - *SF sightings* (goal: aspiration). Photo plus one line, about 4 a month.
  - *Friend is hiring* (goal: help the network). About 1 a month. Example: #798.
- **Rhythm:** about 3 a week is realistic (the Dec 2025 burst of 46 was not sustainable). Post in the Tashkent daytime.
- **Voice samples:**
  - "tldr: Whop'dan $500,000 investitsiya oldik. Our mission: make it easy for anyone to build and monetize software." (#755)
  - "A customer on Surgent spent $680 in 3 days. Vibe coding really is another kind of addiction." (#822)
  - "I really think more Uzbeks should apply to programs like this, especially the ones in the US. If you are into tech, want to move to US, build a company? 1. Learn english 2. Use x.com, read and post." (#768)

## 3. @mohirdev: MohirDev.uz (edtech company)

**Numbers.**
- **Cadence:** about 9 posts a month (range 3–15). No Sunday posts at all.
- **Days and times:** Monday is the AI-digest slot (12 of 14 digests were posted Mon 09:00–13:00). Friday is the busiest weekday overall (31 posts). The peak hour is 14:00, followed by 18:00.
- **Formats:** photo 47%, video 20%, album 18%, text 13%.
- **Length:** median 332 characters. 68% of posts fall between 200 and 600.
- **Language:** Uzbek Latin. 38% of posts mix English IT terms in ("junior", "LinkedIn", "AGI").
- **Apostrophes:** the most correct of the five channels: ʻ (U+02BB) 319, ‘ 121. They write "Sunʼiy" and "AyTi" (the Uzbek spelling of "IT").
- **Emoji:** about 1.7 visible per post, plus heavy premium custom emoji (65% of posts carry the placeholder). 79 of 114 captioned posts open with an emoji.
- **Signature and CTAs:** `@mohirdev` signature. 👉 used as the link arrow 53 times. CTAs are mostly "register" and "write in the comments".

**Rubrics.**
- Course and program launches and enrollment: 38%, 9.8K median.
- Careers and job market: 22%, 10.3K.
- Partnerships and company news: 20%.
- Events and live streams: 19%.
- **Weekly AI news digest ("SI hafta yangiliklari. N-son"): 18%, the best performer at 14.3K median.** The digest takes 9 of the top 10 posts.
- Engagement questions and polls: 9%, 9.0K, the weakest.

**What performs.** The pattern is an emoji, an alarmist headline about AI ("🐣 Juniorlarga ish yoʻqmi?" – no jobs for juniors?, "😵 SI nazoratdan chiqib ketyapti" – AI is getting out of control), two sentences, then a link to the video. The one launch in the top 10 is "Atlas" (24.8K), a grant-funded program for women. The launch chain ran in March: announcement, then reminders, then "1 hour left", then "Boshladik!" (we've started).

**Weakest posts.** Quiz posts ("Which course did Mohirdev release first? Write in the comments" got 7.3K) and late-December video promos.

**Never does:** Sunday posts, Cyrillic (1 post), Russian, hashtags, long-form essays (3 posts over 1,200 characters), or founder first-person voice.

**Brand brain draft.**
- **Message:** "Uzbekistan's #1 IT-education brand: we explain what AI is doing to your career and teach you to keep up."
- **Audience:** Uzbek-speaking students, juniors and career-switchers, about 16–30.
- **Tone:**
  - *Urgent but useful:* means hook-y AI headlines. Doesn't mean fearmongering without a takeaway.
  - *Clear Uzbek:* means correct ʻ, and "SI" rather than "AI". Doesn't mean academic.
  - *Encouraging:* means grants and "you can". Doesn't mean guaranteeing jobs.
- **Never-rules:**
  1. No Cyrillic or Russian.
  2. Always use ʻ (U+02BB) for oʻ/gʻ.
  3. No posts without the `@mohirdev` signature.
  4. Never post on Sundays.
  5. Never more than about 600 characters; long content goes to video.
  6. No hashtags.
- **Rubrics:**
  - *SI hafta yangiliklari* (goal: reach). Photo plus video link, weekly on Mondays, 4 a month.
  - *Course and program launch chain* (goal: enrollment). Announcement, then reminders, then "1 hour left", then "Boshladik!": 3–4 a month.
  - *Career reality check* (goal: trust). Photo, 2 a month. Example: the #3253 junior-jobs post.
  - *Live and webinar* (goal: activation). 1–2 a month.
  - *Partnership news* (goal: authority). 1 a month. Example: #3096, a partnership with TDYU (Tashkent State University of Law).
- **Rhythm:** 2–3 posts a week. Mondays for the digest, Fridays for promos, 10:00–14:00 or 18:00.
- **Voice samples:**
  - "🐣 Juniorlarga ish yoʻqmi? Anthropic kompaniyasida junior xodimlarning ulushi — atigi 9% foiz. … 👉 SI hafta yangiliklari. 16-son" (#3253)
  - "Atlasdagi nafislikni raqamli dunyoga koʻchiramiz! 💥 Bizda ayol-qizlar uchun yangi loyiha — "Atlas"" (#3090)
  - "😵‍💫 Mohirdevʼda chiqqan eng birinchi kurs qaysi? Taxminlaringizni izohlarga yozing 👇" (#3230)

## 4. @uzumbank: Uzum Bank (fintech company)

**Numbers.**
- **Cadence:** about 18 posts a month, with campaign spikes: 36 in Jun 2026 (football and World Cup), 32 in Oct, 25 in Sep.
- **Days and times:** Tue–Thu carry 62% of posts. **57% go out at 18:00–21:00**, and 40% exactly at 19:00.
- **Formats:** video 34%, text 33% (including 52 captionless or unsupported media items), photo 22%, album 7%, poll 3%.
- **Length:** median 371 characters. 57 posts run 600–1,200 characters, often because the same text appears in both Uzbek and Russian.
- **Bilingual habit:** 90 posts contain Uzbek and Russian in one post, separated by "•••" or "——". Another 34 are back-to-back twin posts, one Uzbek and one Russian, published within 30 minutes of each other.
- **Apostrophes:** ‘ 519, ʻ 170.
- **Emoji:** 3.8 visible per post plus premium emoji. ❤ (270) is the brand bullet, and 🎨 (183) also appears heavily.
- **Hashtags:** none.
- **Signature line:** "Pul kerak boʻlsa — yechim Uzum Bankʼda ❤️" ("Need money? The answer is at Uzum Bank").

**Rubrics.**
- Product promos (cards, loans, cashback): 42%, 70.6K median.
- **Giveaways and prize draws** (the "yutuqli o'yin" live draws and the "Kartomobil" city tour): 14%, but **126.5K median, the best by far.**
- Referral ("recommend the card, get 40,000 so'm"): 110K.
- Service notices: 114K.
- Football, holidays and events: 80K.
- Partner deals (Steam and similar): 11%.

**Top 10.** All are from the Dec 2025 prize-draw chain:
- 4 live draws for a Chevrolet Onix, each with a "Final yaqinlashmoqda! 🏁 … BUGUN soat 20:00 da" post ("The final is coming! 🏁 … TODAY at 20:00").
- The winners-list PDF.
- The Kartomobil tour posts for city 2, 3, 4 and 5.
- The year-end thank-you.
- The referral offer.

**Views decay over the year.** The monthly median fell from 169K (Dec 2025) to 33–45K (Sep–Dec 2026), even after allowing for age. The drop lines up with the end of the big giveaway. The weakest posts are Dec 2026 lifestyle partner deals (the Steam sale, 10.3K in each language) and loan promos (about 20K).

**Never does:** first-person or founder voice, hashtags, long educational content, English-only posts, or quiet weekends (it posts few, but it is not silent).

**Brand brain draft.**
- **Message:** "Need money? The answer is at Uzum Bank."
- **Audience:** mass-market Uzbek consumers aged 18–45, including Russian speakers in Tashkent.
- **Tone:**
  - *Warm:* means ❤️ bullets and "siz" (the polite "you"). Doesn't mean childish.
  - *Concrete:* means rates, sums and dates. Doesn't mean legalese.
  - *Festive:* means draws, football and holidays. Doesn't mean gambling hype.
  - *Bilingual:* means equal Uzbek and Russian. Doesn't mean machine-sounding translation.
- **Never-rules:**
  1. Never state a rate without "dan" (from).
  2. Always post both Uzbek and Russian.
  3. No hashtags.
  4. No CEO or individual voice.
  5. No post without a link to the app or bot.
  6. No Cyrillic Uzbek.
- **Rubrics:**
  - *Live prize draw chain* (goal: acquisition). Teaser, then "BUGUN 20:00", then winners list: 4–8 in campaign months.
  - *Product offer* (goal: conversion). Video or photo, 6–8 a month.
  - *Referral push* (goal: growth). 1–2 a month.
  - *Moment marketing* (goal: affinity). Football scores and holidays, 2–4 a month.
  - *Service and security notice* (goal: trust). As needed.
- **Rhythm:** 4–5 posts a week, Tue–Thu, 19:00.
- **Voice samples:**
  - "Final yaqinlashmoqda! 🏁 Yutuqli o'yinning to'rtinchi bosqichi — BUGUN soat 20:00 da!" (#1357)
  - "Uzum kartani tavsiya qiling va 40 000 so'm oling" (#1374)
  - "❤️ 100 mln soʻmgacha, stavkasi 23,5% dan; ❤️ Garovsiz va kafillarsiz; … Pul kerak boʻlsa — yechim Uzum Bankʼda ❤️" (#1666)

## 5. @mytaxiuz: MyTaxi (mobility startup)

**Numbers.**
- **Cadence:** about 4 posts a month (range 3–8). Nothing in Nov 2026.
- **Days and times:** Wed–Fri, 12:00–17:00.
- **Formats:** photo 34%, album 30%, video 20%.
- **Length:** median 637 characters. 42 of the 50 posts are bilingual (Uzbek first, then Russian, separated by "———").
- **Emoji:** 5.6 per post, the heaviest of the five. 💛 (brand colour) 46, ➖ list bullets 46, 🚕/🚖 38.
- **Reactions:** median 6, which is engagement of about 0.3% of subscribers.
- **New-alphabet letters:** the Dec 2026 posts use the new Uzbek Latin letters ("Özbekiston", "bölsin", "şuni", "işlamayapti"). MyTaxi is the first of the five channels to adopt the 2026 alphabet reform.

**Rubrics.**
- New feature, tariff or city launch: 44%.
- Holiday greetings: 28%, more than one post in four.
- Promos and partner cashback: 24%.
- Safety and family (the "Junior" kids' ride product): 14%.
- Service notices: 10%.

**Top posts.**
- The WELCOME promo code (5.2K).
- "🚖 MyTaxi endi Olmaliqda!" – MyTaxi is now in Olmaliq (4.6K).
- The Inclusive tariff shutdown (3.3K).

**Weakest posts.** Holiday greetings (Anthem Day 765 views, Constitution Day 818) and a phone-outage notice (323).

**Never does:** founder voice (even though Paiziev founded it and has 7x the reach), humour, user stories, behind-the-scenes, comments prompts, or hashtags.

**Brand brain draft.**
- **Message:** "Safe, convenient, fast taxi, 24 hours a day."
- **Audience:** urban riders in Tashkent and regional cities, plus parents (Junior).
- **Tone:**
  - *Polite:* means "Hurmatli mijozlar" (dear customers). Doesn't mean stiff.
  - *Helpful:* means step-by-step "how to use". Doesn't mean manual-length.
  - *Bright:* means 💛 and short lines. Doesn't mean an emoji wall.
- **Never-rules:**
  1. Always Uzbek first, then Russian.
  2. Never skip the app link.
  3. No negative or competitor mentions.
  4. Never announce price changes without an alternative (see the #434 Inclusive tariff post).
  5. No hashtags.
- **Rubrics:**
  - *Feature how-to* (goal: adoption). Video, 1–2 a month. Example: #451, ride pre-booking.
  - *City launch* (goal: awareness). As needed.
  - *Promo code* (goal: activation). 1 a month.
  - *Junior/safety* (goal: trust). 1 a month.
  - *Holiday card* (goal: presence). Keep it short, or cut it.
- **Rhythm:** 1 post a week, Wed–Fri afternoon.
- **Voice samples:**
  - "🚖 MyTaxi endi Olmaliqda! Endi siz uchun qulay va tez xizmatlar mavjud: — Ekonom — Komfort — Yetkazib berish" (#416)
  - "MyTaxi'da oldindan buyurtma berish funksiyasi endi mavjud ⏰ Endi safaringizni kerakli sana va vaqtga oldindan rejalashtirishingiz mumkin" (#451)
  - "MyTaxi ilovasida WELCOME promokodi orqali bonus oling💛" (#429)

---

## Cross-channel insights: startups and founders

**1. Personal brand and company brand are opposite styles.**

| | Founder channels (paiziev24, benrov, husanmd) | Company channels (mohirdev, uzumbank, mytaxiuz) |
|---|---|---|
| Emoji per post | 0.1–0.2 | 1.7–5.6, plus premium emoji |
| Hashtags | ~0 | ~0 (nobody uses them) |
| Russian | rare | Uzum and MyTaxi: Uzbek and Russian in every post |
| Signature | `@handle` (paiziev 78%) | `@handle` (mohirdev) or a slogan (Uzum) |
| CTA | comments, job links | app, bot, register, promo code |
| Voice | first person, opinions, mistakes | "we" or "siz", offers |
| Cadence | 0.5–2 a day, irregular | 1–5 a week, fixed slots |

Founders win on views per subscriber. Paiziev's median of 7.5K on 13.7K subscribers is about 55%; benrov's is about 170% because of forwards. The companies sit lower: MohirDev about 58%, Uzum Bank about 59%, MyTaxi about 81% but on a tiny absolute number.

The founder-to-company link is wasted. MyTaxi never borrows Paiziev's voice, and its posts reach about 1.6K, against about 7.5K for his.

**2. Common rubrics across the five channels.**
- Hiring (founders)
- Product or feature launch and how-to (all three companies)
- Ecosystem and "Uzbeks winning" (both founders)
- Weekly digest or news commentary (MohirDev, Paiziev)
- Promo or giveaway (Uzum, MyTaxi)
- Holiday greetings (MyTaxi, Uzum)

Holiday greetings are consistently the weakest posts.

**3. What performs.**
- **Founders:** an Uzbekistan-stakes framing ("Biz-chi?" – and us?), milestones such as raising money or getting into YC, and actionable lists. Format barely matters; the take matters.
- **Companies:** event-driven chains with a clear time ("BUGUN 20:00"), money incentives (referral payouts, prizes), and a recurring numbered series ("16-son", issue 16).
- **Everyone:** captionless media and generic greetings perform worst.

**4. What Postbrain's AI must get right for this group.**
1. **Script and alphabet as a per-brand setting, not a guess.**
   - Paiziev lost Cyrillic readers and switched.
   - MyTaxi has already moved to the 2026 new-alphabet letters (ö, ş, ç).
   - MohirDev insists on ʻ (U+02BB).
   - Paiziev mixes four apostrophe characters.

   The brand brain needs fields for script, alphabet version and apostrophe character, plus a normaliser.
2. **Uzbek and Russian twins.** 84% of MyTaxi posts and about 40% of Uzum Bank posts carry a Russian version. Postbrain needs a "paired translation" draft that sounds native, inside one post or as a twin post. One-click translation would not cover this.
3. **Founder voice is anti-marketing.** There are no emoji, no hashtags, no CTAs, and openings are first-person ("Kecha…", "Bugun…"). A default "SMM" style would be wrong for every founder here. The never-rules have to be enforced, not just suggested.
4. **Natural code-switching.** English tech terms inside Uzbek sentences (PMF, ARR, AI agent) are normal and should not be "translated away".
5. **Signatures and fixed sign-offs** (`@paiziev24`, "Pul kerak boʻlsa — yechim Uzum Bankʼda") are part of the brand.
6. **Campaign chains.** Launch, reminder, "1 hour left", "live now", results. Uzum's and MohirDev's best months were chains, so the monthly plan should support multi-post sequences.

**5. Features that matter most, and who might pay (inference, not tested).**
- **Founders.** Their real problem is volume and consistency. Benrov fell from 46 posts to 3 a month. Paiziev posts 50 a month but only by improvising.
  - Valuable: turn a voice note or link into a post in their voice; a weekly "ideas from what you read" list; script enforcement.
  - Willingness to pay: personal-brand founders are likely to pay little or nothing; Paiziev could pay but writes himself. Treat them as **design partners and distribution**, not revenue.
- **Small and mid startups** (MyTaxi-size, with one overstretched marketer and 0.3% engagement).
  - Valuable: bilingual drafting, the rubric plan (replacing holiday filler with feature how-tos), and campaign chains.
  - **This is the most plausible paying segment** at a modest SaaS price, if it saves the weekly Uzbek+Russian copy work.
- **Scale-ups** (Uzum Bank, MohirDev). They have agencies and SMM teams. A multi-brand workspace with approval would matter, but they buy slowly; treat them as a later target.
- **Lowest value for this group:** hashtag suggestions and emoji styling. Nobody here uses hashtags.
