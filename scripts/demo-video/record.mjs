// Records a real Postbrain run for the demo video: sign in → new brand → setup (brain, pillars,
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
// A made-up brand: no real brand is named publicly (docs/decisions.md, Sun 20 Dec).
const BRAND = process.env.DEMO_BRAND ?? "Kodchilar Hub";
const CHANNEL = process.env.DEMO_CHANNEL ?? "postbrain_tg";
// DEMO_PREPARE=1: no video, stop after approving the first post. Run it once to make the brand whose post the
// video ends on; connect the channel to that brand and publish the post in the app, then record.
const PREPARE = process.env.DEMO_PREPARE === "1";
if (!EMAIL || !PASSWORD) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (a test account).");

// Buttons are found by the app's own words, through the same dictionary the app uses (src/lib/i18n), so the
// recorder works in English and Uzbek. Run it with tsx so it can import the TypeScript dictionary.
const t = makeT(LANG);
const UI = {
  community: t("Community"),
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
    "Kodchilar Hub is a community of developers in Tashkent. Every month we meet to learn AI tools together: short talks, hands-on workshops and an open Telegram channel.",
    "Junior and mid-level developers, students and career switchers in Uzbekistan who want to use AI in their everyday work.",
    "AI news moves too fast and most of it is hype. They don't know which tools are worth learning or where to start.",
    "Everything we share is tried by a member first: live demos, honest results, free meetups.",
    "No hype words like 'revolutionary'. No fake urgency. Never make fun of beginners.",
    "Fill every monthly meetup: 60 registrations from the channel.",
  ],
  uz: [
    "Kodchilar Hub — Toshkentdagi dasturchilar hamjamiyati. Har oy AI vositalarini birga oʻrganish uchun yigʻilamiz: qisqa chiqishlar, amaliy mashgʻulotlar va ochiq Telegram kanal.",
    "Oʻzbekistondagi junior va middle dasturchilar, talabalar va kasbini oʻzgartirayotganlar — kundalik ishida AIdan foydalanmoqchi boʻlganlar.",
    "AI yangiliklari juda tez oʻzgaradi, koʻpi shunchaki shov-shuv. Qaysi vositani oʻrganishga arziydi, nimadan boshlash kerak — bilishmaydi.",
    "Biz ulashgan hamma narsani avval aʼzolarimizdan biri sinab koʻradi: jonli demo, halol natija, bepul uchrashuvlar.",
    "'Inqilobiy' kabi baland soʻzlar yoʻq. Soxta shoshilish yoʻq. Yangi boshlovchilar ustidan hech qachon kulmaymiz.",
    "Har oylik uchrashuvni toʻldirish: kanaldan 60 ta roʻyxatdan oʻtish.",
  ],
}[LANG];
const FIRST_POST_DETAIL = {
  en: "At our December meetup 40 people stayed for 3 hours and built a working Telegram bot with Claude Code live.",
  uz: "Dekabrdagi uchrashuvimizda 40 kishi 3 soat qoldi va Claude Code bilan jonli ravishda ishlaydigan Telegram bot yasadi.",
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
  ...(PREPARE ? {} : { recordVideo: { dir: out, size: { width: 1280, height: 800 } } }),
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
  // 2. Sign in
  mark("scene", "sign-in");
  await page.goto(`${BASE}/login?tab=sign-in`, { waitUntil: "networkidle" });
  // The video starts here: before this the browser shows a blank page while sign-in loads.
  mark("scene", "start");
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
  await page.getByRole("radio", { name: new RegExp(`^${UI.community}`) }).click();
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
  const OPENER = { en: "Which AI tool did you actually use at work this week?", uz: "Bu hafta ishda qaysi AI vositasidan haqiqatan foydalandingiz?" }[LANG];
  // Add the question above the draft's first line (replacing it would drop the story the post builds on).
  lines.unshift(OPENER, "");
  const cta = lines.findLastIndex((l) => /t\.me|\[link|\[havola|regist|roʻyxat/i.test(l));
  const closing = lines.findLastIndex((l, i) => i > 1 && i < (cta > 0 ? cta : lines.length) && l.trim().length > 15);
  if (closing > 1) lines.splice(closing, 1);
  // Fill the [slots] like a founder would: the booking link, and a real fact for anything else.
  const SLOT_FACTS = { en: "we built a working Telegram bot with Claude Code in one evening", uz: "bir kechada Claude Code bilan ishlaydigan Telegram bot yasadik" }[LANG];
  // Each kind of slot gets its own real value (date, time, place, link); anything else gets the one fact.
  const SLOT_VALUES = [
    [/^(date|day|sana|kun)/i, { en: "27 December", uz: "27-dekabr" }[LANG]],
    [/^(time|vaqt|soat)/i, "19:00"],
    [/^(place|venue|location|joy|manzil)/i, { en: "central Tashkent", uz: "Toshkent markazi" }[LANG]],
    [/^(link|havola|url)/i, `t.me/${CHANNEL}`],
  ];
  const filled = lines
    .join("\n")
    .replace(/\[([^\]\n]{2,80})\]/g, (_, name) => SLOT_VALUES.find(([re]) => re.test(name.trim()))?.[1] ?? SLOT_FACTS);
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
  if (PREPARE) {
    console.log("prepared:", page.url());
    process.exit(0);
  }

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
