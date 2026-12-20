// Adds a music bed to the cut demo video, for sharing on Telegram and Instagram (the landing page keeps the
// silent cut: it plays muted). Track: "Motivating Mornings" from Mixkit, Stock Music Free License (commercial
// use on social media, no attribution). The track is downloaded into out/ (git-ignored), never committed.
// Run after edit.mjs:  node scripts/demo-video/music.mjs [en|uz]  → out/<lang>/postbrain-demo-<lang>-music.mp4
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LANG = process.argv[2] === "uz" ? "uz" : "en";
const TRACK_URL = "https://assets.mixkit.co/music/33/33.mp3";
const dir = join("scripts/demo-video/out", LANG);
const video = join(dir, `postbrain-demo-${LANG}.mp4`);
const track = join("scripts/demo-video/out", "music-motivating-mornings.mp3");
const output = join(dir, `postbrain-demo-${LANG}-music.mp4`);

if (!existsSync(video)) throw new Error(`Cut the video first: node scripts/demo-video/edit.mjs ${LANG}`);
if (!existsSync(track)) {
  const res = await fetch(TRACK_URL);
  if (!res.ok) throw new Error(`Music download failed: ${res.status}`);
  writeFileSync(track, Buffer.from(await res.arrayBuffer()));
}

const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim());
const FADE_IN = 1;
const FADE_OUT = 2.5;
// Social platforms play at about -14 LUFS; -16 keeps the bed lively without clipping on phone speakers.
const audio = `[1:a]atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=${FADE_IN},afade=t=out:st=${(duration - FADE_OUT).toFixed(3)}:d=${FADE_OUT},loudnorm=I=-16:TP=-1.5:LRA=11[a]`;
execFileSync(
  "ffmpeg",
  ["-y", "-i", video, "-i", track, "-filter_complex", audio, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", output],
  { stdio: "inherit" },
);
console.log(`${output}: ${duration.toFixed(1)} s with music`);
