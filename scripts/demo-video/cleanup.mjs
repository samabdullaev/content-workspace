// Deletes the brands a demo recording created on the TEST account, keeping one (DEMO_KEEP = its id).
// Uses the app's own Settings → Delete brand flow. Never point this at a real account.
// Run:  DEMO_EMAIL=... DEMO_PASSWORD=... DEMO_KEEP=<brand id> npx tsx scripts/demo-video/cleanup.mjs
import { chromium } from "playwright";

const BASE = process.env.DEMO_BASE ?? "https://postbrain-app.vercel.app";
const { DEMO_EMAIL: EMAIL, DEMO_PASSWORD: PASSWORD, DEMO_KEEP: KEEP } = process.env;
if (!EMAIL || !PASSWORD || !KEEP) throw new Error("Set DEMO_EMAIL, DEMO_PASSWORD and DEMO_KEEP.");
if (!EMAIL.endsWith("@postbrain.test")) throw new Error("Only for test accounts (@postbrain.test).");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.context().addCookies([{ name: "pb_lang", value: "en", url: BASE }]);
await page.goto(`${BASE}/login?tab=sign-in`);
await page.getByRole("tab").nth(1).click();
await page.locator('input[type="email"]').fill(EMAIL);
await page.locator('input[type="password"]').fill(PASSWORD);
await page.locator('input[type="password"]').press("Enter");
await page.waitForURL(/\/projects/);
await page.context().addCookies([{ name: "pb_lang", value: "en", url: BASE }]);
await page.goto(`${BASE}/projects`);
const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/projects/"]')].map((a) => a.getAttribute("href").split("/")[2]))]);
for (const id of ids.filter((i) => i && i !== KEEP && /^[0-9a-f-]{36}$/.test(i))) {
  await page.goto(`${BASE}/projects/${id}/settings/general`);
  await page.getByRole("button", { name: "Delete brand", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  const name = await dialog.getByRole("textbox").getAttribute("placeholder");
  await dialog.getByRole("textbox").fill(name ?? "");
  await dialog.getByRole("button").last().click();
  await page.waitForURL(/\/projects$/);
  console.log("deleted", id, name);
}
await browser.close();
