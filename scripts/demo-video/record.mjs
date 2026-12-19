// Records a real Postbrain run for the demo video: landing → sign in → new brand → setup (brain, pillars,
// first post, learned rule, approve) → month on the Calendar → the post live in the Telegram channel.
// Nothing is faked: it drives the live site with a test account. AI waits are logged as "wait" markers so
// edit.mjs can speed them up.
//
// Run:  DEMO_EMAIL=... DEMO_PASSWORD=... DEMO_LANG=en node scripts/demo-video/record.mjs
// Out:  scripts/demo-video/out/<lang>/raw.webm + markers.json   (out/ is git-ignored)
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.DEMO_BASE ?? "https://postbrain-app.vercel.app";
const LANG = process.env.DEMO_LANG === "uz" ? "uz" : "en";
const EMAIL = process.env.DEMO_EMAIL;
const PASSWORD = process.env.DEMO_PASSWORD;
const BRAND = process.env.DEMO_BRAND ?? "Saydly";
const CHANNEL = process.env.DEMO_CHANNEL ?? "postbrain_tg";
if (!EMAIL || !PASSWORD) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (a test account).");

// UI text per language (the app's own words; see src/lib/i18n/uz). Buttons are found by these.
const UI = {
  en: {
    newBrand: "New brand", brandName: "Brand name", business: "Business", create: "Create and set up voice",
    launching: "Launching something new", build: "Build brand brain", looksRight: "Looks right", usePillars: /^Use \d+ pillars/,
    write3: "Write 3 drafts", editThis: "Edit this one", done: "Done, send for approval", addToBrain: "Add to brain",
    approve: "Approve", skip: "Skip for now", openCalendar: "Open the Calendar",
  },
  uz: {
    newBrand: "Yangi brend", brandName: "Brend nomi", business: "Biznes", create: null,
    launching: null, build: null, looksRight: null, usePillars: null, write3: null, editThis: null, done: null,
    addToBrain: null, approve: "Tasdiqlash", skip: null, openCalendar: null,
  },
}[LANG];

const ANSWERS = [
  "Saydly is a small team in Tashkent that builds websites, apps, CRMs, dashboards and Telegram bots for founders and businesses, from the first idea to a shipped product.",
  "Founders and business owners in Uzbekistan and abroad (UK, US, South Korea) who have an idea but no tech team.",
  "They tried freelancers or agencies who disappeared halfway. They need people they can trust to actually ship.",
  "We treat client projects as our own products. Same-day quote after a free call, weekly demos, code and accounts in the client's name.",
  "No buzzwords like 'innovative solutions'. No fake urgency. No bashing other agencies.",
  "Get 3 booked discovery calls a month from people who saw our work.",
];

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
  await pause(1500);

  // 3. New brand
  mark("scene", "new-brand");
  await page.goto(`${BASE}/projects?new=1`);
  await page.getByRole("textbox").first().fill(BRAND);
  await page.getByRole("radio").filter({ hasText: UI.business }).click();
  await pause(600);
  await page.locator("form button[type=submit], form button").last().click();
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
  await page.locator("main button").filter({ hasText: LANG === "en" ? UI.build : /./ }).last().click();
  await wait("brain", () => page.waitForURL(/start/).then(() => page.getByRole("button", { name: LANG === "en" ? UI.looksRight : undefined }).first().waitFor()));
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
  await page.locator("textarea").last().fill("Our first client was a UK cafe chain that needed a booking bot in two weeks; we shipped it in nine days.");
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
  const cut = lines.findIndex((l, i) => i > 1 && l.trim().length > 20);
  if (cut > 0) lines.splice(cut, 1);
  await box.fill(lines.join("\n").replace("[link]", "cal.com/saydly"));
  await pause(1200);
  await page.getByRole("button", { name: UI.done }).click();
  await wait("learn", () => page.getByRole("button", { name: UI.addToBrain }).first().waitFor({ timeout: 90_000 }).catch(() => {}));
  await pause(3500);
  const add = page.getByRole("button", { name: UI.addToBrain });
  if (await add.count()) await add.first().click();
  await pause(1500);
  await page.getByRole("button", { name: UI.approve, exact: true }).click();
  await pause(2500);

  // 8. Month planned
  mark("scene", "month");
  await page.getByRole("button", { name: UI.skip }).click();
  await wait("month", () => page.getByRole("button", { name: UI.openCalendar }).waitFor());
  await pause(2000);
  await page.getByRole("button", { name: UI.openCalendar }).click();
  await page.waitForURL(/\/plan/);
  await pause(4000);

  // 9. Published in the channel (a post Postbrain published there earlier today)
  mark("scene", "telegram");
  await page.goto(`https://t.me/s/${CHANNEL}`);
  await pause(4000);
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
