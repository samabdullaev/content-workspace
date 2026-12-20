// Instagram story version of the demo: 1080×1920, under 60 s (one story), with music. The landscape cut sits
// on a branded card with the headline above and the link below, inside the area Instagram's own UI leaves free.
// The video is played 10% faster to fit one story; the music is laid fresh on the new length (not sped up).
// Run after edit.mjs and music.mjs:  node scripts/demo-video/story.mjs [uz|en]
//   → scripts/demo-video/out/<lang>/postbrain-story-<lang>.mp4
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { join } from "node:path";

const LANG = process.argv[2] === "en" ? "en" : "uz";
const dir = join("scripts/demo-video/out", LANG);
const video = join(dir, `postbrain-demo-${LANG}.mp4`);
const track = join("scripts/demo-video/out", "music-motivating-mornings.mp3");
if (!existsSync(video) || !existsSync(track)) throw new Error(`Run edit.mjs and music.mjs for ${LANG} first.`);

const MAX_SECONDS = 59;
const source = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim());
const speed = Math.max(1, source / MAX_SECONDS);
const duration = source / speed;

const COPY = {
  uz: {
    title: "Kontent brendingiz ovozida,",
    mark: "har doim",
    sub: "Oylik reja, oʻzbekcha postlar va Telegramga avtomatik joylash. Hammasi bitta joyda.",
    free: "Beta davomida bepul",
    url: "postbrain-app.vercel.app/uz",
  },
  en: {
    title: "Content that sounds like your brand,",
    mark: "every time",
    sub: "A monthly plan, posts in Uzbek and English, published to Telegram for you.",
    free: "Free during beta",
    url: "postbrain-app.vercel.app",
  },
}[LANG];

// Video box on the card: 1000 px wide, 16:10.
const VIDEO = { x: 40, y: 700, w: 1000, h: 625 };

const background = join(dir, "story-bg.png");
{
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(`<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@600;700&display=block" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0}
  body{width:1080px;height:1920px;background:radial-gradient(70% 40% at 50% 18%,#ffe1d2 0%,#f6f5f2 100%);font-family:Inter,sans-serif;color:#111;position:relative;overflow:hidden}
  .logo{position:absolute;top:290px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:18px;font:700 46px 'Inter Tight';letter-spacing:-.02em}
  h1{position:absolute;top:400px;left:60px;right:60px;text-align:center;font:700 76px/1.05 'Inter Tight';letter-spacing:-.03em}
  .mark{display:inline-block;background:#111;color:#fff;border-radius:22px;padding:0 22px;margin-top:10px}
  .card{position:absolute;left:${VIDEO.x - 16}px;top:${VIDEO.y - 16}px;width:${VIDEO.w + 32}px;height:${VIDEO.h + 32}px;border-radius:40px;background:#eceae5;border:2px solid #e3e1dc;box-shadow:0 30px 70px rgba(17,17,17,.12)}
  .sub{position:absolute;top:${VIDEO.y + VIDEO.h + 70}px;left:90px;right:90px;text-align:center;font:500 38px/1.4 Inter;color:#55534e}
  .cta{position:absolute;top:${VIDEO.y + VIDEO.h + 270}px;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:18px}
  .pill{background:#ff5a1f;color:#fff;font:600 40px Inter;padding:20px 44px;border-radius:999px}
  .url{font:600 34px Inter;color:#111}
</style></head><body>
<div class="logo"><svg width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#111"/><path d="M15 15h34a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H29l-10 9v-9h-4a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6Z" fill="#fff"/><path d="M32 19.5l2.9 7.1 7.1 2.9-7.1 2.9L32 39.5l-2.9-7.1-7.1-2.9 7.1-2.9Z" fill="#FF5A1F"/></svg>Postbrain</div>
<h1>${COPY.title}<br><span class="mark">${COPY.mark}</span></h1>
<div class="card"></div>
<p class="sub">${COPY.sub}</p>
<div class="cta"><span class="pill">${COPY.free}</span><span class="url">${COPY.url}</span></div>
</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: background });
  await browser.close();
}

const output = join(dir, `postbrain-story-${LANG}.mp4`);
const filter = [
  `[1:v]setpts=PTS/${speed.toFixed(4)},scale=${VIDEO.w}:${VIDEO.h}[v]`,
  `[0:v][v]overlay=${VIDEO.x}:${VIDEO.y}:shortest=1,fps=30,format=yuv420p[out]`,
  `[2:a]atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=1,afade=t=out:st=${(duration - 2.5).toFixed(3)}:d=2.5,loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
].join(";");
execFileSync(
  "ffmpeg",
  ["-y", "-loop", "1", "-t", duration.toFixed(3), "-i", background, "-i", video, "-i", track, "-filter_complex", filter, "-map", "[out]", "-map", "[a]", "-t", duration.toFixed(3), "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", output],
  { stdio: "inherit" },
);
console.log(`${output}: ${duration.toFixed(1)} s at ${speed.toFixed(2)}x`);
