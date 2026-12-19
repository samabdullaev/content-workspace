// Records a real Postbrain run for the demo video: landing → sign in → new brand → setup (brain, pillars,
// first post, learned rule, approve) → month on the Calendar → the post live in the Telegram channel.
// Nothing is faked: it drives the live site with a test account. AI waits are logged as "wait" markers so
// edit.mjs can speed them up.
//
// Run:  DEMO_EMAIL=... DEMO_PASSWORD=... DEMO_LANG=en npx tsx scripts/demo-video/record.mjs
// Out:  scripts/demo-video/out/<lang>/raw.webm + markers.json   (out/ is git-ignored)
import { chromium } from "playwright";
import { makeT } from "../../src/lib/i18n/translate.ts";
import { mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.DEMO_BASE ?? "https://postbrain-app.vercel.app";
const LANG = process.env.DEMO_LANG === "uz" ? "uz" : "en";
const EMAIL = process.env.DEMO_EMAIL;
const PASSWORD = process.env.DEMO_PASSWORD;
const BRAND = process.env.DEMO_BRAND ?? "Saydly";
const CHANNEL = process.env.DEMO_CHANNEL ?? "postbrain_tg";
if (!EMAIL || !PASSWORD) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (a test account).");

// Buttons are found by the app's own words, through the same dictionary the app uses (src/lib/i18n), so the
// recorder works in English and Uzbek. Run it with tsx so it can import the TypeScript dictionary.
const t = makeT(LANG);
const UI = {
  business: t("Business"),
  create: t("Create and set up voice"),
  build: t("Build brand brain"),
  looksRight: t("Looks right"),
  usePillars: new RegExp("^" + t("Use {count} pillars").replace("{count}", "\\d+")),
  write3: t("Write 3 drafts"),
  editThis: t("Edit this one"),
  done: t("Done, send for approval"),
  addToBrain: t("Add to brain"),
  approve: t("Approve"),
  skip: t("Skip for now"),
  openCalendar: t("Open the Calendar"),
  uzbekLatin: t("Oʻzbek (Latin)"),
};

const ANSWERS = {
  en: [
    "Saydly is a small team in Tashkent that builds websites, apps, CRMs, dashboards and Telegram bots for founders and businesses, from the first idea to a shipped product.",
    "Founders and business owners in Uzbekistan and abroad (UK, US, South Korea) who have an idea but no tech team.",
    "They tried freelancers or agencies who disappeared halfway. They need people they can trust to actually ship.",
    "We treat client projects as our own products. Same-day quote after a free call, weekly demos, code and accounts in the client's name.",
    "No buzzwords like 'innovative solutions'. No fake urgency. No bashing other agencies.",
    "Get 3 booked discovery calls a month from people who saw our work.",
  ],
  uz: [
    "Saydly — Toshkentdagi kichik jamoa. Asoschilar va bizneslar uchun sayt, ilova, CRM, dashboard va Telegram botlarni g'oyadan tayyor mahsulotgacha yaratamiz.",
    "O'zbekistondagi va xorijdagi (Buyuk Britaniya, AQSh, Janubiy Koreya) g'oyasi bor, lekin texnik jamoasi yo'q asoschilar va biznes egalari.",
    "Ular frilanser yoki agentliklarga murojaat qilgan, lekin ish yarmida to'xtab qolgan. Ularga ishni oxiriga yetkazadigan ishonchli jamoa kerak.",
    "Mijoz loyihasini o'z mahsulotimizdek ko'ramiz. Bepul qo'ng'iroqdan keyin o'sha kuni narx, har hafta demo, kod va akkauntlar mijoz nomida.",
    "'Innovatsion yechimlar' kabi baland so'zlar yo'q. Soxta shoshilish yo'q. Boshqa agentliklarni yomonlash yo'q.",
    "Ishimizni ko'rgan odamlardan oyiga 3 ta tanishuv qo'ng'irog'i.",
  ],
}[LANG];
const FIRST_POST_DETAIL = {
  en: "Our first client was a UK cafe chain that needed a booking bot in two weeks; we shipped it in nine days.",
  uz: "Birinchi mijozimiz Buyuk Britaniyadagi kafe tarmog'i edi: ularga ikki haftada bron qilish boti kerak edi, biz to'qqiz kunda topshirdik.",
}[LANG];

const out = join("scripts/demo-video/out", LANG);
mkdirSync(out, { recursive: true });
const markers = [];
const t0 = Date.now();
const mark = (kind, label) => markers.push({ kind, label, at: (Date.now() - t0) / 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  recordVideo: { dir: out, size: { width: 1280, height: 800 } },
});
// The UI language follows the pb_lang cookie (src/lib/i18n/config.ts).
await context.addCookies([{ name: "pb_lang", value: LANG, url: BASE }]);
const page = await context.newPage();
page.setDefaultTimeout(120_000);

async function wait(label, fn) {
  mark("wait-start", label);
  await fn();
  mark("wait-end", label);
}

try {
  // 1. Landing
  mark("scene", "landing");
  await page.goto(LANG === "uz" ? `${BASE}/uz` : BASE);
  await pause(2500);
  await page.mouse.wheel(0, 700);
  await pause(1500);

  // 2. Sign in
  mark("scene", "sign-in");
  await page.goto(`${BASE}/login?tab=sign-in`);
  await page.getByRole("tab").nth(1).click();
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.locator('input[type="password"]').press("Enter");
  await page.waitForURL(/\/projects/);
  // Signing in restores the account's saved language (profiles.ui_language): set the one this video is in.
  await context.addCookies([{ name: "pb_lang", value: LANG, url: BASE }]);
  await page.reload();
  await pause(1500);

  // 3. New brand
  mark("scene", "new-brand");
  await page.goto(`${BASE}/projects?new=1`);
  await page.getByRole("textbox", { name: t("Brand name") }).fill(BRAND);
  await page.getByRole("radio", { name: new RegExp(`^${UI.business}`) }).click();
  await pause(600);
  await page.getByRole("button", { name: UI.create }).click();
  await page.waitForURL(/\/start/);
  await pause(1200);

  // 4. About your brand: six answers
  mark("scene", "brand-brain");
  await page.getByRole("radio").first().click();
  const boxes = page.locator("textarea");
  for (let i = 0; i < ANSWERS.length; i++) {
    await boxes.nth(i).pressSequentially(ANSWERS[i].slice(0, 60), { delay: 8 });
    await boxes.nth(i).fill(ANSWERS[i]);
  }
  await pause(500);
  if (LANG === "uz") {
    // Posts in Uzbek too: pick the content language in step 1, and make sure it took.
    const field = page.locator("#start-language");
    await field.scrollIntoViewIfNeeded();
    await field.click();
    await page.getByRole("option", { name: /^Oʻzbek[^(]*\((Latin|lotin)\)/i }).click();
    await pause(500);
    if (!/Oʻzbek/.test(await field.innerText())) throw new Error("The content language didn't switch to Uzbek.");
  }
  await page.getByRole("button", { name: UI.build }).click();
  await wait("brain", () => page.getByRole("button", { name: UI.looksRight }).waitFor());
  await pause(3500);
  await page.mouse.wheel(0, 300);
  await pause(1500);
  await page.getByRole("button", { name: UI.looksRight }).click();

  // 5. Pillars
  mark("scene", "pillars");
  await wait("pillars", () => page.getByRole("button", { name: UI.usePillars }).waitFor());
  await pause(3000);
  await page.mouse.wheel(0, 500);
  await pause(1500);
  await page.getByRole("button", { name: UI.usePillars }).click();

  // 6. First post
  mark("scene", "first-post");
  await page.waitForURL(/step=post/);
  await pause(1000);
  await page.locator("textarea").last().fill(FIRST_POST_DETAIL);
  await page.getByRole("button", { name: UI.write3 }).click();
  await wait("drafts", () => page.getByRole("button", { name: UI.editThis }).waitFor());
  await pause(3000);
  await page.getByRole("radiogroup").getByRole("radio").nth(1).click();
  await pause(800);
  await page.getByRole("button", { name: UI.editThis }).click();
  await pause(1200);

  // 7. Edit one line, learn a rule, approve
  mark("scene", "edit-learn");
  const box = page.locator("textarea").first();
  const text = await box.inputValue();
  const lines = text.split("\n");
  // A real style edit: open with the reader's question, and cut the closing line before the call to action.
  const OPENER = { en: "What happens to your product when your developer stops answering?", uz: "Dasturchingiz javob bermay qoʻysa, mahsulotingiz nima boʻladi?" }[LANG];
  lines[0] = OPENER;
  const cta = lines.findLastIndex((l) => /cal\.com|\[link|\[havola|book|qoʻngʻiroq/i.test(l));
  const closing = lines.findLastIndex((l, i) => i > 1 && i < (cta > 0 ? cta : lines.length) && l.trim().length > 15);
  if (closing > 1) lines.splice(closing, 1);
  // Fill the [slots] like a founder would: the booking link, and a real fact for anything else.
  const SLOT_FACTS = { en: "we kept fixing half-finished projects other teams left behind", uz: "boshqalar yarim yoʻlda tashlab ketgan loyihalarni tuzatib yurardik" }[LANG];
  const filled = lines.join("\n").replace(/\[(link|havola)[^\]]*\]/gi, "cal.com/saydly").replace(/\[[^\]\n]{2,80}\]/g, SLOT_FACTS);
  await box.fill(filled);
  await pause(1200);
  await page.getByRole("button", { name: UI.done }).click();
  // Either rules to keep, or "nothing new to learn" (learning finished without rules).
  await wait("learn", () =>
    page.getByRole("button", { name: UI.addToBrain }).first().or(page.getByText(t("Nothing new to learn from this edit: it already fits your brand's voice."))).waitFor({ timeout: 90_000 }).catch(() => {}),
  );
  await pause(3500);
  const add = page.getByRole("button", { name: UI.addToBrain });
  if (await add.count()) await add.first().click();
  await pause(1500);
  await page.getByRole("button", { name: UI.approve, exact: true }).click();
  await pause(2500);

  // 8. Month planned
  mark("scene", "month");
  await page.getByRole("button", { name: UI.skip }).click();
  // The month is planned in the background: wait until setup says how many ideas wait on the Calendar.
  const plannedLine = new RegExp(t("{count} planned ideas wait on your Calendar.").replace("{count}", "\\d+").replace(".", "\\."));
  await wait("month", () => page.getByText(plannedLine).first().waitFor({ timeout: 120_000 }));
  await pause(2000);
  await page.getByRole("button", { name: UI.openCalendar }).click();
  await page.waitForURL(/\/plan/);
  // The month is planned in the background on approve: reload until its AI ideas (dashed cards) are on the Calendar.
  await wait("calendar", async () => {
    for (let i = 0; i < 15; i++) {
      // Visible ones only: the phone agenda renders hidden copies of the same cards.
      if (await page.locator("main [role=group].border-dashed").filter({ visible: true }).count()) return;
      await pause(4000);
      await page.reload();
    }
  });
  await pause(1500);
  // The plan starts today: bring the weeks ahead, where the AI ideas are, into view.
  const idea = page.locator("main [role=group].border-dashed").filter({ visible: true }).first();
  if (await idea.count()) await idea.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "smooth" }));
  await pause(4500);

  // 9. Published in the channel (a post Postbrain published there earlier today)
  mark("scene", "telegram");
  await wait("telegram", () => page.goto(`https://t.me/s/${CHANNEL}`));
  await pause(3500);
  mark("scene", "end");
} finally {
  writeFileSync(join(out, "markers.json"), JSON.stringify(markers, null, 2));
  await context.close();
  await browser.close();
  // Playwright names the video at random; give it a stable name.
  const video = readdirSync(out).find((f) => f.endsWith(".webm") && f !== "raw.webm");
  if (video) renameSync(join(out, video), join(out, "raw.webm"));
  console.log(JSON.stringify(markers));
}
