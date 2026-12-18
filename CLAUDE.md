@AGENTS.md


# Postbrain — project context (read first)

Hackathon MVP for **Zero to One: 48h AI Hackathon** (si-hackathon.uz, Founders Hub, Tashkent). Solo builder: Sam.

**Code freeze: Sun 20 Dec 2026, 14:00 Tashkent (UTC+5).** Checkpoint 1: Sat 19 Dec, 14:00. Submission = this repo + pitch deck + live product URL. Only verifiable users count (sign-ups, analytics, payments).

Hackathon rules that bind this repo: all code written from Fri 18 Dec 18:00; never bring in old code; **never rewrite git history** (no force-push, no rebase of pushed commits, no amend of pushed commits). Commit and push after each finished piece.

## What we're building

An AI content workspace for founders who run several brands: brand brain → rubrics → monthly plan → draft options → edit → rule → approve → publish (Telegram first). English UI; content in English and Uzbek.

## Where things are

- `docs/mvp-spec.md`: the current spec (scope, data model, AI actions, timeline). Source of truth for what to build.
- `docs/decisions.md`: decision log. **Add a line whenever Sam decides something.** Check it before asking Sam something he already answered.
- `docs/research/`: competitor, YC, platform/API, skills, Ruben Hassid, course notes, UzTech sheet research.

## Facts not to get wrong

- The SMM course is by **Edfix**; Sam studied it. He did not create it.
- First users: UzTech, Saydly, StarsOl, Sam's personal brand.
- AI runs on the Claude API with our key, server-side only. Never expose keys to the browser or commit `.env*` files.
