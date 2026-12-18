# Skills and tools research

Researched 18 Dec 2026. I only read these repos. Nothing was installed or cloned into the project.

## TL;DR

- **viral-hook-reels-skill**: a polished, MIT-licensed video pipeline built by PostAxis (a competitor; see `postaxis-ferryman.md`). Don't run it. Take three prompt patterns from it: rotate approaches, pass recent outputs in as "do not repeat", and run a validate-then-retry loop. Its 9 "hook approaches" could become a reels/Shorts hook type.
- **gstack**: skip it during the hackathon. It's huge and it changes your global Claude Code settings. Its review gains come from its own repo. You already have `/code-review`, `/simplify` and the Playwright plugin.
- **Marketing skills**: use 4 repos as reference material for our prompts: coreyhaines31/marketingskills, charlie947/social-media-skills, sergebulaev/linkedin-skills and anthropics/knowledge-work-plugins/marketing. All are MIT or Apache-2.0. None of them handles Uzbek.

## 1. dovudhusan/viral-hook-reels-skill

**What it does.** You paste a viral Instagram, TikTok or Shorts link and get a 1080×1920 "why this went viral" breakdown reel back: script, ElevenLabs voice, word-timed captions, a Remotion edit, a cover image and a caption. The coding agent watches 1 frame per second and writes the script. A TypeScript engine (`engine/src/*`) checks that script and renders the video.

**Structure.** `SKILL.md` is a 6-step agent procedure: setup, prepare, write the script, render, check the frame sheet, deliver. `reference.md` holds the approaches, the script fields and the scene types. `engine/src/prompt.ts` holds the real system prompt. `validate.ts` checks the word count (95–130), the cut timing, the exact view-count phrase and the moments, then sends the script back with a list of problems until it passes.

**Quality.** The writing is high quality. The rules are opinionated and specific:
- The cut waits for the "payoff" second.
- Every line must describe this particular video.
- It never invents a number.
- It never copies another creator's script.
- It refuses to call a reel done until it has looked at the frames.

The repo is young (7 stars). It doubles as PostAxis marketing and needs ffmpeg, yt-dlp, Instagram cookies, ElevenLabs and Remotion.

**Useful for us**
- **Hook types (product feature):** the 9 approaches are `ad-reveal`, `named-hook`, `one-trigger`, `crazy-part`, `same-concept`, `odd-setting`, `timing`, `this-is` and `contrast`. Add them as a "breakdown reel" hook type for the Instagram/YouTube channel, or as a rubric template ("Hook teardown Tuesday").
- **Anti-repetition (prompt pattern):** offer 3 approaches the last 3 posts didn't use, and put the last 10 hooks and formulas in the prompt as "do not repeat". This maps directly onto our rubric → drafts history. It's the strongest idea in the repo.
- **Validate-and-retry loop:** check the draft deterministically (length, required phrases, channel limits), then send the specific problems back to Claude. This is cheap and makes the demo look reliable.
- **Rules worth copying in spirit:** "every line must be about *this* topic", "never invent a number, ask", "no CTA except the configured ending".

**Licence.** MIT, © 2026 PostAxis. We may legally copy text as long as we keep the copyright and permission notice. I'd still **only take inspiration**. The approach names and structures are ideas, which aren't copyrightable, so there's nothing gained by pasting their prose into a competing product. Write our own wording.

## 2. garrytan/gstack

**What it is.** It's an MIT-licensed skill suite for Claude Code and Codex: about 6,000 files and 67 skills (145k stars). `./setup` links the "Core-10" skills into `~/.claude/skills`:
- `/office-hours`: pushes back on the idea and writes a design doc.
- `/autoplan` and `/plan-ceo-review` / `/plan-eng-review`: plan reviews.
- `/review`: reviews the diff for bugs.
- `/qa`: browser and API testing that fixes what it finds.
- `/gstack-ship`: tests, a review panel and a PR.
- `/careful`, `/freeze`: guards.

Setup also registers hooks in `~/.claude/settings.json`: a destructive-command guard on Bash and a Stop hook. The update check and second-model review (sending code to Codex) are on by default. It needs Bun ≥1.3.3.

**How it works.** Each skill is a long templated SKILL.md. Each one runs a shared preamble through `~/.claude/skills/gstack/bin/*` scripts, and several state files sit behind them. `/review` and `/gstack-ship` assume a git branch with a diff, and `/gstack-ship` also needs a PR workflow.

**Would it help a 48-hour solo build?**
- **Helps a bit:**
  - `/office-hours` for a premise check, but `mvp-spec.md` is already written.
  - `/review` before the demo. Their own eval shows a 78.9% planted-bug catch rate against 42.2% for one plain read, but at about 2.4× the cost, measured on gstack's own PRs.
  - The destructive-command guard.
- **Doesn't help:**
  - The README says the plan reviews "have not shown a measured gain yet".
  - In a Dec 14 check, plain GPT-6.3 Astra matched the full shipping workflow on 12 of 12 tasks at 7–11× the API cost and 4–5× the wall time.
  - PR ceremony is overhead when one person is pushing straight to main.
- **Setup cost:** my estimate is 20–40 minutes to install, check Bun, decide on the hooks and learn the commands. Expect more time if a hook or preamble misbehaves mid-build.
- **Risks:**
  - It edits your global Claude Code settings, so the hooks then fire in every project.
  - The skills have heavy preambles that use up context.
  - Second-model review sends code out by default.
  - It overlaps with what you already have: `/code-review`, `/simplify`, `/security-review`, Playwright MCP, the 10x-Team skills, and your browser-testing rules.

**Recommendation: skip it during the hackathon.** If you want one thing from it, read `office-hours/SKILL.md` and `review/SKILL.md` as checklists. Revisit after Sunday, installing it in a throwaway profile first.

## 3. Marketing, SMM and copywriting skills: top picks

| # | Repo | What it does | License / signal | (a) While building | (b) In the product |
|---|---|---|---|---|---|
| 1 | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | 50+ skills. The relevant ones are `social` (pillars, hook formulas, platform table including Telegram, repurposing, a "No AI tells" list), `social/references/platform-limits.md`, `copywriting` + `ai-tells.md` + `copy-frameworks.md`, `content-strategy`, `marketing-psychology` and `product-marketing/references/brand-voice.md` | MIT; 67k stars; updated Dec 17 2026; has evals | Use the **brand-voice** reference (attributes with "means / doesn't mean / sample line", plus tone by context) as the brand brain schema. Use the AI-tells list in our system prompt. Use platform-limits for channel rules | Brand brain form fields; "pillars %" for the monthly plan; a banned-phrases checker |
| 2 | [charlie947/social-media-skills](https://github.com/charlie947/social-media-skills) | `voice-builder` (an interview plus 3–5 samples produces `about-me.md` + `voice.md`), `hook-generator` (6 two-line hooks by angle: number-led, contrarian, transformation, authority, admission, future shock), `post-writer`, `post-scorer`, `content-matrix`, `reels-scripting` | MIT; ~5k stars; Oct 2026 | Model our onboarding on voice-builder's interview questions | "Generate 6 hooks by angle" button; brand brain onboarding from sample posts. Defaults to British English, so override that |
| 3 | [sergebulaev/linkedin-skills](https://github.com/sergebulaev/linkedin-skills) (+ sibling x-, instagram-, youtube-skills) | 12 LinkedIn skills. `references/hook-formulas.md` has 20 formulas, each with evidence tiers and a "density rule". It also has a humanizer, a content planner, and an editable **rubric memory** where rules are learned from your edits and complaints, saved only after you approve them. It's approve-before-publish | MIT; 6.7k stars; Dec 2026. It's tied to Apify (scraping) and Publora (publishing) | Use the hook formula skeletons as seeds for our headline types | **Rubric memory** fits our review statuses: when the user edits or rejects a draft, propose a voice rule and save it to the brand brain. It's a strong demo moment |
| 4 | [anthropics/knowledge-work-plugins/marketing](https://github.com/anthropics/knowledge-work-plugins/tree/main/marketing) | `brand-review` (checks a draft against voice, terminology and messaging pillars, with severity and before/after fixes), `content-creation` (social post structure, hook and CTA formulas), `campaign-plan`, `draft-content` | Apache-2.0 (keep the licence and NOTICE, and mark changes); official Anthropic | Use brand-review's checklist as the prompt for our "AI review" step | Add an "Check against brand brain" action before a draft moves to Approved |
| 5 | [dovudhusan/viral-hook-reels-skill](https://github.com/dovudhusan/viral-hook-reels-skill) | See §1 | MIT | Rotation and validate-retry prompt patterns | A reels hook type |
| 6 | [anthropics/skills → skill-creator](https://github.com/anthropics/skills) | Builds and tests SKILL.md files. It's already installed locally | Per-skill licence; official | Write a project skill, `content-prompts`, that holds our prompt conventions so Claude Code edits the prompts consistently | **Export format:** "Export brand brain as a Claude Skill (SKILL.md)" so a user can carry their voice into Claude or Claude Code. It's cheap to build and fits the hackathon theme |

Not reviewed in depth: alirezarezvani/claude-skills `social-content` (MIT, 410-skill mega-repo) and ComposioHQ/awesome-claude-skills (no licence).

### Notes that apply across all of these

- **Uzbek:** none of these handles Uzbek, and some (charlie947) hard-code English spelling. Our prompts must set the output language per brand and per post explicitly, and keep frameworks such as AIDA/PMHS language-neutral.
- **Licence practice:** MIT and Apache allow copying text into prompts if we keep the notices. If we paste any passage verbatim, add `THIRD_PARTY_NOTICES.md`. The safer default is to paraphrase into our own prompts, since formula *names and structures* are ideas, not protected text.
- **Don't install** the Apify or Publora integrations. Scraping LinkedIn adds terms-of-service and cost risk that we don't need for the demo.

## Sources

- https://github.com/dovudhusan/viral-hook-reels-skill
- https://github.com/garrytan/gstack
- https://github.com/coreyhaines31/marketingskills
- https://github.com/charlie947/social-media-skills
- https://github.com/sergebulaev/linkedin-skills
- https://github.com/anthropics/knowledge-work-plugins/tree/main/marketing
- https://github.com/anthropics/skills
- https://github.com/alirezarezvani/claude-skills · https://github.com/ComposioHQ/awesome-claude-skills
- https://composio.dev/blog/best-marketing-skills · https://skills.sh
