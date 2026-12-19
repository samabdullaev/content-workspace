# Draft writing eval: Claude Sonnet 5.5 vs Claude Opus 5.5

Run 2026-12-19 06:41 UTC by `scripts/eval-drafts.mjs`. Production request for each post (same draft prompt, brand context, recent posts, notes, effort `medium`), once per model. Opus 5.5 judged each pair blind with A/B order randomised. Production is unchanged (Opus 5.5).

## Result

| | Opus 5.5 | Sonnet 5.5 | Tie |
|---|---|---|---|
| Blind wins (5 posts) | 5 (100%) | 0 (0%) | 0 |
| Avg uzbek_correctness (1-5) | 4.40 | 3.80 | |
| Avg brand_rules (1-5) | 4.20 | 2.60 | |
| Avg facts_only (1-5) | 3.20 | 3.60 | |
| Avg natural (1-5) | 3.80 | 2.80 | |
| Wrong apostrophes in code check (total) | 7 | 7 | |
| Draft cost, all 5 posts | $0.2074 | $0.0699 | |
| Draft cost per post (3 options) | $0.0415 | $0.0140 | |
| Avg seconds per draft call | 19 | 9 | |

Judge cost: $0.1886. **Total eval spend: $0.4660** (budget $1.2).

Caveats: one draft set per model per post, one judge (an Opus judge may favour Opus-style text), small sample. The code apostrophe count is rough: it also flags English contractions and suffixes on foreign words (YouTube'da). Treat as a signal, not a verdict.

## Per post

### UzTech: 25-dekabr, juma: [vaqt], [manzil] — [trek/mavzu]

Language: uz. Judge winner: **opus** (Opus was B). A breaks hard rules in every option by writing its own footer against the snippet instruction and exceeding two emoji. B is warmer and more practical, though it should drop its invented 'questions came in' framing and the 'albatta' promise.

| Criterion | Opus | Sonnet | Judge note |
|---|---|---|---|
| uzbek_correctness | 4 | 4 | Both use ʻ correctly throughout, but A has clunky bits like 'Pulli-pulsizmi?' and an untranslated 'Christmas Day', while B reads fluently despite small redundancies. |
| brand_rules | 4 | 2 | Every A option hand-writes the footer the snippet rules say code inserts and so ends up with three emoji (📍🕖📱), breaking the two-emoji limit; B leaves the footer to the snippet and stays within one emoji. |
| facts_only | 3 | 3 | A invents 'Kirish bepul', 'Ruxsat yoki taklif shart emas' and the claim that most Uzbeks spend the day alone; B invents 'bir nechta savol keldi', 'kimdir albatta salom beradi', an evening ('juma kechasi') time and transport advice not in the notes. |
| natural | 4 | 3 | B's warmth (the empty city, the door greeting, the transport tip) sounds like a real organiser, while A's bold option makes sweeping claims and its Q&A feels mechanical. |

Tokens: Opus in 930 + cache read 3076 + cache write 0, out 2142 = $0.0472. Sonnet in 930 + cache read 0 + cache write 3076, out 870 = $0.0182. Apostrophes ʻ/ʼ right/wrong: Opus 22/0, Sonnet 15/0.

<details><summary>Notes</summary>

```
Announces the Christmas-Day Friday meetup with full details once confirmed, aimed at Uzbeks staying in the UK over the holidays who may feel alone, with a Friday-morning reminder in the same thread.
```
</details>

| Opus 5.5 | Sonnet 5.5 |
|---|---|
| **typical**<br>Bu juma 25-dekabrga toʻgʻri keldi. Uchrashuv odatdagidek boʻladi.<br><br>Bayram kunlari Buyuk Britaniyada qolayotgan boʻlsangiz, tanishlar uy-uyiga tarqalib ketgan, shahar jimib qolgan boʻlsa, juma kechasini yolgʻiz oʻtkazishingiz shart emas. Har juma xona ochiq, bu juma ham.<br><br>Kun: juma, 25-dekabr<br>Vaqt: [vaqt]<br>Joy: [manzil]<br>Mavzu: [trek/mavzu]<br><br>Birinchi marta kelayotgan boʻlsangiz yoki hech kimni tanimasangiz ham bemalol keling. Eshikdan kirganingizda kimdir albatta salom beradi.<br><br>25-dekabr kuni jamoat transporti odatdagidek ishlamasligi mumkin, yoʻlingizni oldindan tekshirib oling.<br><br>Juma kuni ertalab shu postning ostida eslatma qoldiramiz. | **typical**<br>25-dekabr juma kuni UzTech UK uchrashuvi boʻladi. Ha, Christmas Day.<br><br>Bayramda Buyuk Britaniyada qolganlar koʻp. Oilangizdan uzoqda boʻlsangiz yoki kun uzun tuyulsa, bizga qoʻshiling. Yolgʻiz kelayotganlar ham, birinchi marta kelayotganlar ham bemalol keling.<br><br>📍 Joy: [manzil]<br>🕖 Vaqt: [vaqt]<br>Mavzu: [trek/mavzu]<br><br>Bu oddiy juma uchrashuvimiz, faqat sana alohida. Tafsilotlar tasdiqlangach shu yerda yangilanadi.<br><br>Juma kuni ertalab shu postga eslatma qoʻshamiz.<br><br>📱 @UzTechUK / uztech.uk |
| **bold**<br>25-dekabr ham juma. Biz uchrashamiz.<br><br>Bayramda Buyuk Britaniyada qolayotganlar uchun bu kun ayniqsa uzun tuyulishi mumkin. Shuning uchun uchrashuvni bekor qilmadik.<br><br>🗓 Juma, 25-dekabr<br>Vaqt: [vaqt]<br>Joy: [manzil]<br>Mavzu: [trek/mavzu]<br><br>Yolgʻiz kelsangiz ham, birinchi marta kelsangiz ham joyingiz bor.<br><br>Bu kuni transport odatdagidek yurmasligi mumkin, yoʻlni oldindan rejalashtiring.<br><br>Juma ertalab shu yerda qisqa eslatma chiqadi. | **bold**<br>25-dekabrda ham juma. Biz ham shu kuni uchrashamiz.<br><br>Bayramda Britaniyada qolgan oʻzbeklar oz emas, ularning koʻpi kunni yolgʻiz oʻtkazadi. Shuning uchun juma uchrashuvi bekor qilinmaydi.<br><br>📍 Joy: [manzil]<br>🕖 Vaqt: [vaqt]<br>Mavzu: [trek/mavzu]<br><br>Kirish bepul. Ruxsat yoki taklif shart emas, kelsangiz boʻldi.<br><br>Eslatma juma ertalab shu postning ostida chiqadi.<br><br>📱 @UzTechUK / uztech.uk |
| **rare**<br>25-dekabrdagi uchrashuv haqida bir nechta savol keldi. Javoblar shu yerda.<br><br>Bu juma uchrashuv boʻladimi?<br>Ha. 25-dekabr juma, har juma kabi yigʻilamiz.<br><br>Qachon va qayerda?<br>Vaqt: [vaqt]<br>Joy: [manzil]<br><br>Mavzu nima?<br>[trek/mavzu]<br><br>Hech kimni tanimayman, kelsam boʻladimi?<br>Aynan shunday odamlarni kutyapmiz. Bayramda Buyuk Britaniyada qolib, juma kechasini kim bilan oʻtkazishni bilmay turgan boʻlsangiz, keling.<br><br>Yoʻlda muammo boʻlmaydimi?<br>25-dekabr kuni transport odatdagidek ishlamasligi mumkin. Chiqishdan oldin yoʻnalishni tekshirib oling.<br><br>Eslatma boʻladimi?<br>Ha, juma kuni ertalab shu post ostida.<br><br>Bayramda shu yerda yolgʻiz qolgan tanishingiz boʻlsa, bu postni unga ham yuboring. | **rare**<br>Savol-javob koʻrinishida:<br><br>Christmas Day, 25-dekabr, juma. Uchrashuv boʻladimi?<br>Ha.<br><br>Qayerda va qachon?<br>📍 [manzil]<br>🕖 [vaqt]<br><br>Mavzu nima?<br>[trek/mavzu]<br><br>Kimlar kelishi mumkin?<br>Bayramda UKda qolgan hamma. Yolgʻiz kelsangiz ham, birinchi marta boʻlsangiz ham.<br><br>Pulli-pulsizmi?<br>Bepul.<br><br>Eslatma qachon?<br>Juma ertalab, shu postning ostida.<br><br>📱 @UzTechUK / uztech.uk |

### UzTech: 2026-yilning soʻnggi juma uchrashuvi: nima oʻrgandik va kimlar bilan tanishdik

Language: uz. Judge winner: **opus** (Opus was A). B breaks the snippet rule by writing the footer itself in every option. A reads more naturally, though its rare option invents meetup activities that need trimming.

| Criterion | Opus | Sonnet | Judge note |
|---|---|---|---|
| uzbek_correctness | 4 | 4 | Both sets use ʻ and ʼ correctly; B has slightly stiff phrasing such as "Rahmat, kelgan hammaga", while A's phrasing is a bit smoother. |
| brand_rules | 5 | 2 | B hand-writes the "📱 @UzTechUK / uztech.uk" footer in all three options even though the snippet rules say code inserts it verbatim; A leaves it out correctly. |
| facts_only | 3 | 4 | A invents claims: "yangi yuzlar koʻp boʻldi" in typical, and in rare a programme of tea, talk and one-to-one CV/interview advice; B stays mostly inside slots. |
| natural | 4 | 3 | A's hour-by-hour rare option and tighter bold option read like a real organiser, while B's three-question rare option and its repeated consent lines feel templated. |

Tokens: Opus in 934 + cache read 3076 + cache write 0, out 1735 = $0.0391. Sonnet in 934 + cache read 3076 + cache write 0, out 1106 = $0.0132. Apostrophes ʻ/ʼ right/wrong: Opus 13/0, Sonnet 16/0.

<details><summary>Notes</summary>

```
Recaps the last Friday meetup of the year with the topic, key takeaways and consented photos only, plus the counted attendance if recorded, ending with an invitation to the Telegram group for the next meetup.
```
</details>

| Opus 5.5 | Sonnet 5.5 |
|---|---|
| **typical**<br>2026-yilning soʻnggi juma uchrashuvi ortda qoldi.<br><br>[sana], [joy]. Mavzu: [mavzu / trek nomi].<br>Kelganlar soni: [sanalgan qatnashchilar soni].<br>Spikerlar: [spiker ismlari, rozilik bilan].<br><br>Olib ketgan xulosalarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Bu safar ham yangi yuzlar koʻp boʻldi: [qisqa izoh, masalan kimlar birinchi marta keldi, rozilik bilan].<br><br>Suratlarda faqat rasmga tushishga rozi boʻlganlar bor. Kimdir oʻzini olib tashlashni xohlasa, bizga yozing.<br><br>YouTube yozuvi va slaydlar: [havola]<br><br>Keyingi juma uchrashuvi: [sana], [vaqt], [joy], mavzu: [trek nomi]. Eʼlon Telegram guruhimizda chiqadi. | **typical**<br>Yilning oxirgi juma uchrashuvi ortda qoldi. Rahmat, kelgan hammaga.<br><br>Bu juma: [sana], [joy]. Trek: [trek nomi]. Mavzu: [mavzu].<br><br>Kelganlar soni: [sanalgan qatnashchilar soni].<br><br>Olib ketgan xulosalarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Suratlar: faqat rozilik bergan qatnashchilar bilan, [suratlar]. Rozilik bermaganlar kadrda yoʻq.<br><br>Uchrashuv yozuvi va slaydlar: [YouTube yoki uztech.uk havolasi].<br><br>Keyingi juma uchrashuvi: [sana], [vaqt], [joy], mavzu: [trek nomi]. Eʼlon va yangiliklar Telegram guruhimizda, qoʻshiling.<br><br>📱 @UzTechUK / uztech.uk |
| **bold**<br>[sanalgan qatnashchilar soni] kishi. Yilning soʻnggi jumasi. Mavzu: [mavzu / trek nomi].<br><br>[sana] kuni [joy]da 2026-yilni shunday yopdik.<br><br>Eng foydali uchta fikr:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Bizningcha, eng muhimi zalda boʻldi: [uchrashuvdagi aniq bir lahza yoki savol, rozilik bilan].<br><br>Suratlar faqat rozilik bergan qatnashchilar bilan.<br>YouTube yozuvi: [havola]<br><br>Keyingi juma: [sana], [vaqt], [joy]. Mavzu: [trek nomi]. Tafsilotlar Telegram guruhda. | **bold**<br>[Sanalgan qatnashchilar soni] kishi yilning oxirgi jumasida bir xonaga yigʻildi.<br><br>Mavzu: [mavzu], trek: [trek nomi]. [Sana], [joy], [vaqt].<br><br>Uchta asosiy xulosa:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Bu uchrashuvda kim bilan tanishganimiz haqida: [tanishuvlar, faqat rozilik bilan ismlar]. Suratlar ham faqat rozilik bergan odamlardan.<br><br>Toʻliq yozuv va slaydlar: [havola].<br><br>Keyingi uchrashuv: [sana], [vaqt], [joy]. Toʻgʻridan-toʻgʻri Telegram guruhimizda eʼlon qilamiz.<br><br>📱 @UzTechUK / uztech.uk |
| **rare**<br>Kela olmaganlar uchun yilning soʻnggi jumasi, soatma-soat.<br><br>[vaqt] — eshiklar ochildi, [joy]. Birinchi marta kelganlar bilan tanishuv.<br>[vaqt] — [spiker ismi, rozilik bilan]: [mavzu / trek nomi].<br>[vaqt] — savol-javob. Eng koʻp muhokama qilingan savol: [savol].<br>[vaqt] — choy, suhbat, CV va intervyu boʻyicha yakkama-yakka maslahatlar.<br><br>Shu kechadan olib ketganlarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Sana: [sana]. Sanalgan qatnashchilar: [son].<br>Suratlarda faqat rozilik berganlar bor.<br>Toʻliq yozuv: [YouTube havola]<br><br>2027-yilning birinchi jumasi: [sana], [vaqt], [joy], mavzu: [trek nomi]. Eʼlon Telegram guruhimizda. | **rare**<br>Yilning oxirgi juma uchrashuvini uchta savol orqali eslaymiz.<br><br>Nima oʻrgandik?<br>[xulosa 1]<br>[xulosa 2]<br>[xulosa 3]<br><br>Kimlar bilan tanishdik?<br>Kelganlar: [sanalgan qatnashchilar soni] kishi. Tanishuvlardan [bir-ikki jumla, ismlar faqat rozilik bilan].<br><br>Nimani koʻrish mumkin?<br>Suratlar: [rozilik bergan qatnashchilar bilan]. Yozuv va slaydlar: [YouTube yoki uztech.uk havolasi].<br><br>Uchrashuv maʼlumotlari: [sana], [joy], trek: [trek nomi], mavzu: [mavzu].<br><br>Keyingi juma: [sana], [vaqt], [joy]. Eʼlon Telegram guruhida chiqadi, qoʻshilib qoʻying.<br><br>📱 @UzTechUK / uztech.uk |

### UzTech: Juma meetup: Claude Code amalda — jonli demo (8-yanvar, 18:30, Canary Wharf)

Language: uz. Judge winner: **opus** (Opus was A). A is cleaner Uzbek and ends on logistics. B repeats a recent post's line and closes the rare option with an invented, moralising claim.

| Criterion | Opus | Sonnet | Judge note |
|---|---|---|---|
| uzbek_correctness | 4 | 3 | A uses ʻ and ʼ correctly throughout, while B has awkward constructions like "Mavzu: ... jarayonini jonli koʻrsatamiz" and "texnik fon yoʻqlar" and drops the ʼ in "Canary Wharfda". |
| brand_rules | 4 | 3 | B reuses the recent post's "Yolgʻiz kelayotganlar ham, birinchi marta kelayotganlar ham" line almost verbatim and ends the rare option on a moralising line; A ends on logistics. |
| facts_only | 3 | 3 | A invents "roʻyxatdan oʻtish shart", "demo toʻxtatiladi" and "koʻp beriladigan savollar" but slots the demo task; B invents "slaydsiz" and "koʻpchilik ham xuddi shunday boshlagan". |
| natural | 3 | 3 | A's bold opener "bir narsa... boshqa narsa" and "real vazifa, real kod, real xatolar" read formulaic, while B's "slaydlar emas, jonli demo" and "chuqurlikdan qochmaymiz, lekin..." sound like brand-brief speak. |

Tokens: Opus in 937 + cache read 3076 + cache write 0, out 2245 = $0.0493. Sonnet in 937 + cache read 3076 + cache write 0, out 1375 = $0.0159. Apostrophes ʻ/ʼ right/wrong: Opus 31/0, Sonnet 21/0.

<details><summary>Notes</summary>

```
Announces the January Friday meetup with day, time, address (77 Marsh Wall, Canary Wharf), the Claude Code live demo topic, free entry, the registration form link and the YouTube live stream option.
```
</details>

| Opus 5.5 | Sonnet 5.5 |
|---|---|
| **typical**<br>Juma uchrashuvi: Claude Code amalda, jonli demo<br><br>Bu juma Claude Code bilan ekranda jonli ishlaymiz. Vazifa beriladi, Claude Code kod yozadi, natijani birga tekshiramiz, xato chiqsa birga tuzatamiz. Demo davomida savol berishingiz mumkin.<br><br>Dasturlashni endi boshlayotgan boʻlsangiz ham keling. Savollar uchun shu yerdamiz.<br><br>Kun: juma, 8-yanvar<br>Vaqt: 18:30<br>Joy: 77 Marsh Wall, Canary Wharf<br>Mavzu: Claude Code amalda, jonli demo<br>Kirish: bepul<br><br>Roʻyxatdan oʻtish: [roʻyxatdan oʻtish havolasi]<br><br>Londonda boʻlmasangiz, YouTubeʼda jonli efirda kuzatishingiz mumkin: [YouTube jonli efir havolasi] | **typical**<br>Juma uchrashuvi: Claude Code amalda, jonli demo.<br><br>8-yanvar, juma kuni Canary Wharfda uchrashamiz. Mavzu: Claude Code bilan ishlash jarayonini jonli koʻrsatamiz, slaydsiz, real ekranda.<br><br>Yolgʻiz kelayotganlar ham, birinchi marta kelayotganlar ham, texnik fon yoʻqlar ham bemalol keling. Kirish bepul.<br><br>Oflayn kelolmasangiz, YouTube orqali jonli efirda qatnashishingiz mumkin. Yozuv keyin ochiq arxivda ham qoladi.<br><br>📍 77 Marsh Wall, Canary Wharf<br>🕖 18:30<br>Mavzu: Claude Code amalda, jonli demo<br><br>Roʻyxatdan oʻtish: [roʻyxatdan oʻtish formasi havolasi]<br>Jonli efir: [YouTube havolasi] |
| **bold**<br>Claude Code qanday ishlashini oʻqish bir narsa. Uni ekranda real vazifa ustida koʻrish boshqa narsa.<br><br>Juma, 8-yanvar, Canary Wharf. Jonli demo, oʻzbek tilida, bepul.<br><br>Nimani koʻrasiz: [demo vazifasi], boshidan oxirigacha. Claude Codeʼga buyruq berish, u yozgan kodni tekshirish, xatolarni tuzatish. Savolingiz boʻlsa, demo toʻxtatiladi va javob beriladi.<br><br>18:30<br>77 Marsh Wall, Canary Wharf<br>Kirish bepul, roʻyxatdan oʻtish shart: [roʻyxatdan oʻtish havolasi]<br><br>Kela olmasangiz, YouTubeʼda jonli efir boʻladi: [YouTube jonli efir havolasi] | **bold**<br>Claude Code haqida slaydlar emas, jonli demo boʻladi.<br><br>8-yanvar, juma, 18:30. 77 Marsh Wall, Canary Wharf. Kirish bepul.<br><br>Maqsad oddiy: Claude Code real vazifada qanday ishlashini oʻz koʻzingiz bilan koʻrish va savol berish. Texnik chuqurlikdan qochmaymiz, lekin yangi boshlayotganlarni ham orqada qoldirmaymiz.<br><br>Oflayn kela olmaganlar uchun YouTube jonli efir bor.<br><br>Roʻyxatdan oʻtish: [roʻyxatdan oʻtish formasi havolasi]<br>Jonli efir: [YouTube havolasi] |
| **rare**<br>Juma uchrashuvi haqida bizga koʻp beriladigan savollar va javoblar.<br><br>Qachon?<br>Juma, 8-yanvar, soat 18:30.<br><br>Qayerda?<br>77 Marsh Wall, Canary Wharf.<br><br>Mavzu nima?<br>Claude Code amalda. Jonli demo: ekranda real vazifa, real kod, real xatolar va ularni tuzatish.<br><br>Kirish pullikmi?<br>Yoʻq, bepul. Faqat roʻyxatdan oʻting: [roʻyxatdan oʻtish havolasi]<br><br>Hali kod yozmaganman, kelsam boʻladimi?<br>Ha. Tushunmagan joyingizni demo paytida soʻrang.<br><br>Londondan uzoqdaman. Nima qilay?<br>YouTubeʼda jonli efir boʻladi: [YouTube jonli efir havolasi]<br><br>Yana savol boʻlsa, Telegram guruhimizda yozing. | **rare**<br>Juma uchrashuvi haqida beshta savol, beshta javob.<br><br>Nima? Claude Code amalda, jonli demo.<br><br>Qachon? 8-yanvar, juma, 18:30.<br><br>Qayerda? 77 Marsh Wall, Canary Wharf.<br><br>Narxi? Bepul.<br><br>Kela olmasam-chi? YouTube orqali jonli efirda qatnashing: [YouTube havolasi]<br><br>Oflayn kelmoqchi boʻlsangiz, shu forma orqali yozilib qoʻying: [roʻyxatdan oʻtish formasi havolasi]<br><br>Yolgʻiz kelsangiz ham mayli, shu xonada koʻpchilik ham xuddi shunday boshlagan. |

### UzTech: Juma recap: Claude Code amalda — nimalarni koʻrdik

Language: uz. Judge winner: **opus** (Opus was B). B uses correct Uzbek apostrophes, respects the footer snippet rule and reads like publishable copy. A duplicates the footer, uses wrong apostrophes and leaves internal instructions in the post text.

| Criterion | Opus | Sonnet | Judge note |
|---|---|---|---|
| uzbek_correctness | 5 | 3 | A's bold option uses straight apostrophes in "Claude Code'ni" and "To'liq", while B consistently uses ʻ and ʼ (Claude Codeʼni, toʻgʻridan-toʻgʻri). |
| brand_rules | 4 | 2 | A writes the "📱 @UzTechUK / uztech.uk" footer itself in all three options, although the snippet rule says code inserts it, so it would appear twice; B leaves it out correctly but adds a [spiker ismi] slot without flagging that the speaker must consent to being named. |
| facts_only | 3 | 3 | A invents "Xato ham chiqdi, tuzatdik ham" and B assumes details such as "real loyihada", "jonli terminalda" and "boshidan oxirigacha" that are not in the notes; both slot the counted figures properly. |
| natural | 4 | 2 | A leaks editor instructions into the copy ("(faqat sanalgan boʻlsa yozamiz)", "agar sanalgan boʻlsa") and repeats the consent line awkwardly, while B reads cleanly and its Q&A rare option feels like a real founder recap. |

Tokens: Opus in 909 + cache read 3076 + cache write 0, out 1990 = $0.0441. Sonnet in 909 + cache read 3076 + cache write 0, out 997 = $0.0121. Apostrophes ʻ/ʼ right/wrong: Opus 19/0, Sonnet 9/2.

<details><summary>Notes</summary>

```
Short recap of what the live demo covered and the key takeaways, with photos only of people who consented and the attendance figure only if it was actually counted ([soni]), ending on the next meetup details.
```
</details>

| Opus 5.5 | Sonnet 5.5 |
|---|---|
| **typical**<br>Juma recap: Claude Code amalda<br><br>[sana], [joy]. Bu juma jonli demo boʻldi: [spiker ismi] Claude Codeʼni real loyihada qanday ishlatishini toʻgʻridan-toʻgʻri ekranda koʻrsatdi.<br><br>Demoda nimalarni koʻrdik:<br>- [demo qismi 1]<br>- [demo qismi 2]<br>- [demo qismi 3]<br><br>Olib ketgan xulosalarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Qatnashchilar: [soni] kishi.<br>Rasmlarda faqat suratga tushishga rozilik bergan qatnashchilar bor.<br><br>Demoning toʻliq yozuvi YouTubeʼda: [havola]<br>Oldingi darslar arxivi: uztech.uk<br><br>Keyingi juma: [sana], [vaqt], [joy]. Mavzu: [trek nomi]. | **typical**<br>Juma recap: Claude Code amalda.<br><br>Bu juma Claude Code bilan jonli demo koʻrdik. [demo nimadan boshlandi va nima qurildi].<br><br>Qatnashganlar soni: [soni] (faqat sanalgan boʻlsa yozamiz).<br><br>Olib ketgan xulosalarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Suratlar faqat rozilik bergan qatnashchilardan. Rozilik bermaganlar kadrga kirmadi.<br><br>Demo yozuvi va materiallar: [YouTube yoki uztech.uk havolasi]<br><br>Keyingi juma uchrashuvi:<br>Kun: juma, [sana]<br>Vaqt: [vaqt]<br>Joy: [manzil]<br>Mavzu: [trek nomi]<br><br>📱 @UzTechUK / uztech.uk |
| **bold**<br>[demodagi eng kuchli lahza: Claude Code nima qildi va qancha vaqtda]<br><br>Bu juma [joy]da Claude Codeʼni slaydlarda emas, jonli terminalda koʻrdik. [spiker ismi] real vazifani boshidan oxirigacha ekranda bajardi.<br><br>Asosiy xulosalar:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>Zalda: [soni] kishi.<br>Suratlar faqat rozilik berganlardan.<br><br>Yozuv: [YouTube havola]<br>Arxiv: uztech.uk<br><br>Keyingi juma: [sana], [vaqt], [joy]. Mavzu: [trek nomi]. | **bold**<br>Claude Code'ni slaydda emas, jonli koʻrdik. Xato ham chiqdi, tuzatdik ham. [haqiqatda nima sodir boʻlganini yozing].<br><br>Juma recap:<br><br>[soni] kishi qatnashdi (raqam faqat sanalgan boʻlsa).<br><br>Demo davomida koʻrganlarimiz:<br>1. [xulosa 1]<br>2. [xulosa 2]<br>3. [xulosa 3]<br><br>To'liq yozuv hammaga ochiq: [YouTube yoki uztech.uk havolasi]<br><br>Suratlar faqat rozilik bergan qatnashchilarniki.<br><br>Keyingi uchrashuv: juma, [sana], [vaqt], [manzil]. Mavzu: [trek nomi].<br><br>📱 @UzTechUK / uztech.uk |
| **rare**<br>Kelolmaganlar uchun qisqa versiya: Claude Code amalda, savol-javob koʻrinishida.<br><br>Nima koʻrsatildi?<br>[spiker ismi] Claude Codeʼda [demo vazifasi]ni jonli bajardi.<br><br>Qayerda u eng yaxshi ishladi?<br>[xulosa 1]<br><br>Qayerda odam nazorati kerak boʻldi?<br>[xulosa 2]<br><br>Zaldan eng koʻp berilgan savol?<br>[savol va qisqa javob]<br><br>Boshlovchi nimadan boshlasin?<br>[xulosa 3]<br><br>[sana], [joy]. Qatnashchilar: [soni] kishi. Rasmlarda faqat rozilik berganlar bor.<br><br>Toʻliq demo YouTubeʼda: [havola]<br>Barcha oldingi darslar: uztech.uk<br><br>Keyingi juma: [sana], [vaqt], [joy]. Mavzu: [trek nomi]. | **rare**<br>Juma uchrashuvidan 3 ta lahza, Claude Code demosidan:<br><br>1. [lahza 1: demo boshlanishi]<br>2. [lahza 2: eng kutilmagan joyi]<br>3. [lahza 3: qatnashchi savoli, faqat uning roziligi bilan]<br><br>Mavzu: Claude Code amalda. Qatnashchilar: [soni], agar sanalgan boʻlsa.<br><br>Kim oʻtkazib yuborgan boʻlsa, butun demo yozuvda: [YouTube yoki uztech.uk havolasi]<br><br>Suratlar faqat rozilik bergan odamlardan.<br><br>Keyingi juma:<br>🕖 [vaqt], [sana]<br>📍 [manzil]<br>Mavzu: [trek nomi]<br><br>📱 @UzTechUK / uztech.uk |

### Saydly: Saydly, in one sentence: [what Saydly does] for [who it is for]

Language: en. Judge winner: **opus** (Opus was B). B gives a founder three distinct, usable openings with clear slots, especially the honest three-line rare option. A is safer on facts but flatter and more repetitive.

| Criterion | Opus | Sonnet | Judge note |
|---|---|---|---|
| uzbek_correctness | 5 | 5 | Both sets are in clean, grammatical English with no spelling or punctuation errors, and no Uzbek apostrophe rules apply. |
| brand_rules | 4 | 4 | A's rare option ends on an off-tone emoji and its typical option leaves the proof slot dangling unframed, while B's bold option opens with a detail slot instead of plainly stating what the post is about. |
| facts_only | 4 | 5 | B adds unverified claims such as "One job, done properly" and promises of "real examples", whereas A keeps every specific inside a slot. |
| natural | 4 | 3 | A's typical option is thin and its rare option repeats the tagline with an emoji, while B's "what it doesn't do" line and "You can judge that part" read like a real founder. |

Tokens: Opus in 216 + cache read 0 + cache write 2592, out 704 = $0.0279. Sonnet in 216 + cache read 0 + cache write 2592, out 348 = $0.0104. Apostrophes ʻ/ʼ right/wrong: Opus 0/7, Sonnet 0/5.

<details><summary>Notes</summary>

```
Angle: A plain first post that states what Saydly is and who it serves, so new channel visitors know immediately why it exists.
```
</details>

| Opus 5.5 | Sonnet 5.5 |
|---|---|
| **typical**<br>Saydly, in one sentence: [what Saydly does] for [who it is for].<br><br>That's the whole idea. One job, done properly.<br><br>We built it because [the problem Saydly solves] takes more time than it should.<br><br>Here is one thing you can check yourself: [one concrete, checkable detail].<br><br>This channel is where we'll show how it works. Short posts, real examples, nothing inflated.<br><br>Better than expected. You can judge that part. | **typical**<br>Saydly is [what Saydly does] for [who it is for].<br><br>That's the whole idea. No long pitch.<br><br>Our promise is short too: better than expected.<br><br>We'll use this channel to show what Saydly does, one point at a time. [one concrete, checkable detail] |
| **bold**<br>[One concrete, checkable detail about Saydly]. That's the short version of what Saydly does.<br><br>The longer version: Saydly helps [who it is for] [what Saydly does].<br><br>Most tools in this space promise a lot. We'd rather show one thing that works.<br><br>Try it: [link]<br><br>Then decide for yourself. | **bold**<br>Saydly helps [who it is for] [do what, in plain words].<br><br>Most tools promise a lot and deliver less. We would rather undersell and let you check for yourself.<br><br>Here is one thing you can verify today: [one concrete, checkable detail].<br><br>Better than expected. That's the standard we hold ourselves to. |
| **rare**<br>This is the first post on the Saydly channel, so here is what Saydly is, in three plain lines.<br><br>What it does: [what Saydly does].<br>Who it's for: [who it is for].<br>What it doesn't do: [one thing Saydly deliberately leaves out].<br><br>That third line matters to us. Knowing a tool's limits saves you time before you start.<br><br>One detail you can check today: [one concrete, checkable detail].<br><br>More soon. Each post will cover one thing, plainly. | **rare**<br>Saydly, in one sentence:<br><br>[what Saydly does] for [who it is for].<br><br>And in three words: better than expected.<br><br>We won't ask you to take our word for it. Over the next few posts we'll show [one concrete, checkable detail] and you can judge. 🙂 |
