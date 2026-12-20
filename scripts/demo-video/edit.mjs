// Cuts the raw recording into the demo video: real interaction at normal speed, every AI wait squeezed to
// about 1.5 s with a corner label, so the video stays honest (nothing staged) but runs ~1 minute.
// Run:  node scripts/demo-video/edit.mjs [en|uz]   → scripts/demo-video/out/<lang>/postbrain-demo-<lang>.mp4
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const LANG = process.argv[2] === "uz" ? "uz" : "en";
const dir = join("scripts/demo-video/out", LANG);
const markers = JSON.parse(readFileSync(join(dir, "markers.json"), "utf8"));
const raw = join(dir, "raw.webm");
const rawDuration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", raw]).toString().trim());
// Stop at the "end" marker: the raw file runs on while the browser closes.
const endMarker = markers.find((m) => m.kind === "scene" && m.label === "end");
const duration = endMarker ? Math.min(rawDuration, endMarker.at + 0.5) : rawDuration;

const WAIT_SECONDS = 1.5;
const LABEL = LANG === "uz" ? "AI ishlamoqda · tezlashtirilgan" : "AI at work · sped up";

// Segments between wait markers: [start, end, speed].
const segments = [];
// Start at the "start" marker: before it the browser shows a blank page while the first one loads.
let cursor = markers.find((m) => m.kind === "scene" && m.label === "start")?.at ?? 0;
for (const m of markers) {
  if (m.kind === "wait-start") {
    if (m.at > cursor) segments.push({ from: cursor, to: m.at, speed: 1, label: false });
    cursor = m.at;
  } else if (m.kind === "wait-end") {
    const length = m.at - cursor;
    segments.push({ from: cursor, to: m.at, speed: Math.max(1, length / WAIT_SECONDS), label: true });
    cursor = m.at;
  }
}
if (duration > cursor) segments.push({ from: cursor, to: duration, speed: 1, label: false });

// This ffmpeg has no drawtext, so the label is a transparent PNG rendered by the browser, overlaid on waits.
const labelPng = join(dir, "label.png");
{
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.setContent(`<div id="l" style="display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;background:rgba(17,17,17,.82);color:#fff;font:600 18px Inter,system-ui,sans-serif"><span style="width:9px;height:9px;border-radius:50%;background:#ff5a1f"></span>${LABEL}</div>`);
  await page.locator("#l").screenshot({ path: labelPng, omitBackground: true });
  await browser.close();
}

const parts = segments.map((s, i) => {
  const base = `[s${i}]trim=start=${s.from.toFixed(3)}:end=${s.to.toFixed(3)},setpts=(PTS-STARTPTS)/${s.speed.toFixed(3)},scale=1280:800`;
  return s.label ? `${base}[b${i}];[b${i}][l${i}]overlay=W-w-24:H-h-24:shortest=1[v${i}]` : `${base}[v${i}]`;
});
// An input can feed only one filter: split the video once per segment and the label once per wait.
const waits = segments.filter((s) => s.label).length;
const splitVideo = `[0:v]split=${segments.length}${segments.map((_, i) => `[s${i}]`).join("")}`;
const splitLabel = waits > 0 ? `;[1:v]split=${waits}${segments.flatMap((s, i) => (s.label ? [`[l${i}]`] : [])).join("")}` : "";
const filter = `${splitVideo}${splitLabel};${parts.join(";")};${segments.map((_, i) => `[v${i}]`).join("")}concat=n=${segments.length}:v=1:a=0,fps=30,format=yuv420p[out]`;
const output = join(dir, `postbrain-demo-${LANG}.mp4`);
execFileSync("ffmpeg", ["-y", "-i", raw, "-loop", "1", "-t", String(Math.ceil(duration)), "-i", labelPng, "-filter_complex", filter, "-map", "[out]", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-movflags", "+faststart", output], { stdio: "inherit" });
console.log(`${output}: ${segments.length} segments`);
