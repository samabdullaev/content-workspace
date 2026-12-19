# AI writing & creator tools: feature research for Postbrain

Sat 19 Dec 2026, ~06:30 Tashkent. Category: AI writing and creator tools (Typefully, Taplio, Hypefury, AuthoredUp, Tweet Hunter, Jasper, Copy.ai, Writesonic, Lately, Supergrow, EasyGen, ContentStudio, Notion AI, Grammarly, Lex, plus Uzbek tools). This extends the competitor matrix in `marketing-loop.md` §2 and does not repeat it. Facts from the web carry a URL. **[I]** marks inference. **[3P]** marks a claim found only in third-party reviews or directories, not on the vendor's own pages.

**Inputs read:** `CLAUDE.md`, `decisions.md`, `research/product/marketing-loop.md`, `ruben-substack.md`, `skills-and-tools.md`, `src/lib/ai/{client,context,style}.ts`, `src/lib/ai/prompts/*.ts`, `src/lib/platform-specs.ts`, the editor (`items/[itemId]/*`), `projects/actions.ts` (`captureIdea`), `results/data.ts`, and all of `supabase/migrations/`.

**Bottom line.** Postbrain already covers the *strategic* half of this category better than the writing tools do: brand brain, rules learned from edits, no-repeat history, AI-phrase and slot checks, and adapt per channel. What it lacks is the *small, frequent* help these tools are built around: selection rewrites, hook variants, capture from your phone, turning a source into posts, and a reason to come back every week. The biggest gap specific to Uzbekistan is that no competitor converts between Uzbek scripts. Postbrain stores `uz_cyrl` as a channel language but has no converter, even though `decisions.md` (23:00, Fri) says "Cyrillic by code conversion".

---

## 1. Feature by feature

| Feature | Who has it (source) | Why users value it | Postbrain today |
|---|---|---|---|
| **Selection rewrite commands** (shorter, punchier, tone, grammar) | Typefully: select text and get "improve", "condense", "punchier" ([changelog](https://typefully.com/changelog/ai-rewriting-on-all-platforms-92)). Notion: "Edit with AI → make it shorter, change the tone" ([help](https://www.notion.com/help/guides/notion-ai-for-docs)). Taplio: "AI hooks, rewrites and tone-matching" ([site](https://taplio.com)) | Fixes one weak line without regenerating the whole post. This is the most frequent AI action in any editor | **No.** The editor has 3 full drafts (`draftOptions`) and free-text editing. There is no partial rewrite (`items/[itemId]/actions.ts`) |
| **Standing rules / memory** | Typefully Writing Assistant: "Set a rule once (no em-dashes, always lead with a hook) and it sticks" ([changelog](https://typefully.com/changelog/writing-assistant-133)). Jasper Style Guide: rules "applied automatically at generation time" ([help](https://help.jasper.ai/hc/en-us/articles/25925092890011-Style-Guide)) | Users stop repeating themselves | **Yes, and stronger:** `brand_rules` with never/always/style, rules proposed from edits with `evidence` (`learnFromEdit`, `RULE_FROM_EDIT_SYSTEM`) |
| **Voice training** | Typefully learns "how you open posts, your sentence length" from samples ([help](https://support.typefully.com/en/articles/14756434-writing-assistant)). Taplio learns "from your posts and edits" ([site](https://taplio.com)). Supergrow "Content DNA" ([site](https://www.supergrow.ai)). Jasper Brand Voice from samples ([Jasper IQ](https://help.jasper.ai/hc/en-us/articles/18618654325787-Jasper-IQ)) | Output sounds like the founder | **Yes:** `voice_samples`, `reference_post` assets, `t.me/s` import (`start/actions.ts`), voice picker |
| **Hook generator / variants** | AuthoredUp Coauthor writes "three opening lines and three closing lines from your draft" ([editor](https://authoredup.com/product/editor)). Typefully suggests "stronger hooks and endings" and pushes back on weak ones ([help](https://support.typefully.com/en/articles/14756434-writing-assistant)). Supergrow "Post Score" flags weak openers ([site](https://www.supergrow.ai)) | The first line decides whether anyone reads on ("see more" on LinkedIn, the chat-list preview on Telegram) | **Partial.** The "bold" option is hook-led (`DRAFT_SYSTEM`), and there is a LinkedIn "Hook before see more" length check (`platform-specs.ts`). No variants. `content_items.headline_type` exists and `results/data.ts` reads it, but **nothing writes it**, so "what worked" can never compare hook types |
| **Hook / template libraries** | AuthoredUp: 100+ hook templates per its own 2.0 post; reviews cite 200–300+ ([blog](https://authoredup.com/blog/authoredup-2-0-coming)) | Beats the blank page | **Partial:** `rubrics.default_framework` is stored and duplicated, but no prompt uses it [I: grep shows no prompt reads it] |
| **Snippets** (CTA, signature, footer) | AuthoredUp "Snippets" ([editor](https://authoredup.com/product/editor)) | Fixed brand text, never improvised | **Yes:** Library snippets + `snippet-picker.tsx`; prompt says "do not write your own header/footer" (`context.ts`) |
| **Preview** | AuthoredUp desktop/tablet/phone preview ([editor](https://authoredup.com/product/editor)) | Catch broken line breaks before posting | **Yes for Telegram** (`telegram-bubble.tsx`). No LinkedIn preview |
| **Readability / line checks** | AuthoredUp readability score ([editor](https://authoredup.com/product/editor)). Lex "Run checks": brevity, readability, grammar ([Lex](https://buttondown.com/lex/archive/new-in-lex-check-for-brevity-readability-grammar)) | Fast polish | **Partial:** deterministic checks for AI phrases (EN+UZ), slots, platform lengths (`style.ts`, `side-rail.tsx`). No sentence-length or paragraph checks. Readability formulas are calibrated for English; I found none for Uzbek |
| **AI chat with brand context** | Typefully Writing Assistant chat panel ([help](https://support.typefully.com/en/articles/14756434-writing-assistant)). Taplio "Ask Taplio" ([site](https://taplio.com)). ContentStudio AI Studio ([site](https://contentstudio.io/ai-studio)). Copy.ai Infobase pulled in with "@" ([blog](https://www.copy.ai/blog/infobase-by-copyai)) | Flexible: "make it less salesy" | **No** (by design: structured actions only) |
| **Audience reaction / critique** | Grammarly Reader Reactions: predicts "what the reader will take away" and where they get confused; free tier 5/day ([page](https://www.grammarly.com/ai-agents/reader-reactions)). Typefully "editorial feedback" | A second pair of eyes before publishing | **No** |
| **Repurposing long-form → posts** | Supergrow: YouTube and PDF → posts ([site](https://www.supergrow.ai)). Copy.ai transcript → social workflow ([blog](https://www.copy.ai/blog/how-to-repurpose-interviews-with-ai-workflows)). Lately: long video/audio/text → "dozens" of posts with clips [3P] ([how it works](https://lately.ai/how-it-works)). EasyGen PDF input [3P, conflicting] ([review](https://socialrails.com/blog/easygen-review)) | Founders have talks, decks and podcasts, not time | **Partial:** you can paste up to 20k characters into notes (`draftOptions`). No URL, PDF or transcript input; one source gives one post |
| **Content from feeds (RSS, trending)** | ContentStudio discovery + RSS/OPML ([AI tools doc](https://docs.contentstudio.io/article/1184-ai-tools-in-contentstudio)). Supergrow "Content Radar" from meetings/Slack ([site](https://www.supergrow.ai)) | Ideas without searching | **No** |
| **Voice notes / mobile capture** | Typefully: voice button and "voice memos → drafts" ([changelog](https://typefully.com/changelog/writing-assistant-133)). Supergrow "Voice to Post". TalkToPost, Venoh ([PH](https://www.producthunt.com/products/talktopost)). n8n Telegram voice → LinkedIn templates ([n8n](https://n8n.io/workflows/8563)) | Ideas happen away from the laptop | **Partial:** `captureIdea` (web quick capture). Capture bot is spec item 12 (`mvp-spec.md`) and `idea_source` already has `capture_bot`, but no webhook route exists (`src/app/api` has only `cron/publish`) |
| **Inspiration / viral feeds** | Taplio "daily feed of viral posts" ([site](https://taplio.com)). Tweet Hunter viral library, 2–3M tweets [3P] ([review](https://www.nichepursuits.com/tweet-hunter-review/)) | Pattern ideas | **No (deliberately skipped**, `marketing-loop.md` §2) |
| **Carousel / image generation** | Taplio carousel generator ([help](https://intercom.help/taplio/en/articles/17749467-how-to-use-the-carousel-generator)). Supergrow Carousel Maker. ContentStudio images/video | LinkedIn carousels perform; no designer | **No** (cut, `decisions.md` 22:15) |
| **Comment / reply assist** | Taplio "AI comment starters"; Supergrow "Engage" ([site](https://www.supergrow.ai)) | Growth on LinkedIn | **No** |
| **Recycling / auto-plug** | Hypefury evergreen recycling and auto-plug replies [3P] ([review](https://tweethunter.io/blog/hypefury-review)) | Old winners get a second life | **No** |
| **Learn from performance** | Lately says its model learns which posts perform [3P] | Ideas grounded in results | **Partial:** `reviewWhatWorked` proposes rules from logged metrics (`results/actions.ts`) |
| **A/B hook tests** | Native split tests exist for *ads* on LinkedIn/X, not organic posts ([Brandwatch](https://www.brandwatch.com/blog/a-b-testing-social-media/)). I found no organic A/B testing in Typefully or Hypefury | — | **No**, and not feasible on Telegram (one post per message, no split audience) |
| **Streaks / consistency** | Supergrow "Challenges & Leaderboard", streaks ([site](https://www.supergrow.ai)) | Consistency is the real bottleneck (`ruben-substack.md` §5.6) | **Partial:** Home month progress bar (`decisions.md` 02:15) |
| **Translation** | Notion translate to a fixed list of languages ([help](https://www.notion.com/help/guides/notion-ai-for-docs)) | Bilingual brands | **Yes, in Adapt:** UZ↔EN rewrite per channel language (`ADAPT_SYSTEM`) |
| **Uzbek script conversion** | None of the tools above. Standalone: `lotin-kirill` npm (powers transliterator.uz; 1995 Latin, 2026 Latin, Cyrillic, ~1,100 exception words) ([README](https://cdn.jsdelivr.net/npm/lotin-kirill@1.2.0/README.md)); UzTransliterator, an academic tool ([GitHub](https://github.com/elmurod1202/UzTransliterator)) | Uzbek readers are split across scripts. The **new Latin alphabet** (sh→ş, ch→ç, gʻ→ğ, oʻ→ö) was approved by Law ZRU-1184 on 21 Oct 2026 and **comes into force on 22 Apr 2027** ([gov.uz](https://gov.uz/en/nurota/pages/yangilangan-alifbo)) | **No.** `content_language` has `uz_cyrl`, channels can pick it (`channels-view.tsx`), but conversion would be done by Claude in Adapt (a paid call that can drift) |
| **Uzbek spelling** | Imlogo.uz (educational dictation checker) ([paper](https://conference.nuu.uz/index.php/home/article/download/246/229)); "Uzbek Expert" GPT, 2024 ([kun.uz](https://kun.uz/en/news/2024/02/03/chatgpt-learning-uzbek-we-digital-launches-ai-chatbot-for-enhanced-content-creation)). I found no Uzbek copywriting tool | — | **Partial:** apostrophe normalisation for matching (`normaliseApostrophes`), ʻ/ʼ rule in prompts |

**Pattern across the category.** In 2026 the leaders (Typefully, Taplio MCP V2) frame AI as an *editor that pushes back*, not a generator. Typefully writes that it "does not auto-post, automate mass replies, or generate content with one click… not to produce AI slop" ([changelog](https://typefully.com/changelog/writing-assistant-133)). That matches Postbrain's anti-generic stance (`decisions.md` 22:15). The difference is that their help is *inside the sentence*, while Postbrain's is at the level of the whole post.

---

## 2. Top 8 for Postbrain, ranked

Ranking: value to a busy founder writing UZ/EN for Telegram (+LinkedIn), weighted by how cheap it is to build before 14:00 Sunday and how well it reuses the edit→rule loop. Costs use Opus 5.5 at $4 in / $20 out per MTok, with cache hits at 0.05× input ([pricing](https://platform.claude.com/docs/en/about-claude/pricing)). Brand context is assumed at ~3k tokens **[I]**. Every AI call goes through `generate()` and counts against the 60/day cap.

### 1. Selection rewrite commands, feeding the rule loop — **S–M**

**Value.** This is the most-used AI action in every editor in this category. It also answers "the draft is 80% right" without burning a full 3-draft call.

**Spec.**
- *UI:* select text in the Final post → a small toolbar: **Shorter · Punchier · Warmer · Simpler · Fix Uzbek spelling · Custom…**. The result shows as an inline diff (old struck through, new highlighted). Accept with ⏎, reject with Esc. Show a maximum of 2 alternatives.
- *Behaviour:* the server action `rewriteSelection(projectId, itemId, {before, selection, after, command, instruction?})` sends the selection plus ±300 characters of surrounding text. It never sends the whole post back for rewriting, so nothing else can change.
- *Prompt:* new `src/lib/ai/prompts/rewrite.ts`, `REWRITE_SYSTEM`. Rewrite only `<selection>`; keep facts and slots; same language and script; brand rules; `AI_PHRASES`. Schema: `{ alternatives: [{ text: string, what_changed: string }] }` (1–2 items).
- *The Postbrain twist:* a **Custom** instruction ("less salesy", "no exclamation marks") is direct taste evidence. When accepted, pass it to `learnFromEdit` as extra evidence, so it can become a proposed rule. Typefully stores such rules in chat memory; we store them as auditable `brand_rules`.
- *Model:* `effort: "low"`, `maxTokens: 800`.

**Data.** No new table. `ai_usage.action = 'rewrite'`. Optionally add `rule_source` value `'command'` to tell these rules apart from edit-derived ones. Keep it as `'edit'` until there is a reason to split.

**Risks.** Cost is about 3.5k in + 300 out ≈ **$0.02/call**. Founders may click 10–20 times a day, so the 60 cap becomes the real limit. Mitigation: move the brand context into a cached prefix. `generate()` puts it in the user message today. Split it into a system block with `cache_control`, which would cut repeat input cost by ~95% on hits. Uzbek quality on short rewrites is untested.

### 2. Uzbek script switch: Latin ↔ Cyrillic ↔ 2026 Latin, in code — **S**

**Value.** This is unique in the category, and on-mission for Uzbekistan. Many Telegram audiences (older readers, regions) read Cyrillic. The 2026 alphabet becomes law on 22 Apr 2027, so every brand will need to convert its snippets and templates ([gov.uz](https://gov.uz/en/nurota/pages/yangilangan-alifbo)). It costs zero AI calls.

**Spec.**
- *UI:* a chip in the editor header **Lotin · Кирилл · Yangi lotin** that converts the body and shows a preview first. In Adapt, a `uz_cyrl` channel gets its version by *converting* the `uz` sibling instead of a Claude rewrite. The version stays linked via `parent_id`.
- *Behaviour:* deterministic, in `src/lib/uz-script.ts`. Use `lotin-kirill` (`transliterate(text, {from, to})`, `detect()`, exceptions such as "litsey→лицей") after checking its licence. The README shows only a badge. Otherwise write our own table plus exceptions.
- *Preserve:* `[slots]`, URLs, @handles, `#tags`, and Library glossary terms ("Claude Code", "MCP"). Mask them before converting and unmask after.

**Data.** None now (`uz_cyrl` exists). Before April 2027: `alter type content_language add value 'uz_latn_2026'`.

**Risks.** Wrong exceptions on loanwords (ts/s, e/э). Show a diff and let the user fix it. The README warns that in 2026 Latin "sh" can be s+h ("Ishoq"), so always pass an explicit source script.

### 3. Hook lab that writes `headline_type` — **S**

**Value.** The first line decides whether anyone reads on. It also fixes a broken loop: `results/data.ts` reads `headline_type`, but nothing ever writes it, so "what worked" can't learn which openings work.

**Spec.**
- *UI:* a "Hooks" button beside the first line → 5 openers, each tagged with its type (number-led, contrarian, story, question, admission, announcement). Picking one replaces the first paragraph and sets `headline_type`. A second button, "Endings", gives 3 closers/CTAs (AuthoredUp's pattern).
- *Prompt:* `HOOKS_SYSTEM` + schema `{ hooks: [{ type: enum(HOOK_TYPES), text, why }] }`. `HOOK_TYPES` is a single constant in `src/lib/constants.ts`. Its sources are `skills-and-tools.md` (charlie947 angles; sergebulaev formulas) and Ruben's "ask for a spread" (`ruben-substack.md` #2).
- *Constraints in the prompt:* LinkedIn hooks must fit `LINKEDIN_HOOK_MAX` (210). Telegram hooks must read as the chat-list preview line **[I]**. Avoid the hook types of the last 10 posts (the anti-repetition pattern in `skills-and-tools.md`).
- *Model:* `effort: "low"`.

**Data.** `headline_type` exists (free text). Constrain it in code with zod (`z.enum(HOOK_TYPES)`) rather than a DB enum, so the list can evolve. Also have `draftOptions` return a `headline_type` per option, so drafts get tagged too.

**Risks.** About 4k in + 500 out ≈ **$0.026**. Hooks are where AI is most generic ("AI explains a good hook but writes a generic one", `ruben-substack.md` #7). Mitigation: always offer one "rare" type and never auto-apply.

### 4. Telegram capture bot (text first, voice next) — **M (text) / L (voice)**

**Value.** Typefully, Supergrow, TalkToPost and a whole set of n8n templates exist because ideas come up on the move. For a Telegram-first founder, the bot *is* the mobile app. It is already Should item 12.

**Spec.**
- *Link:* Settings → "Connect @PostbrainBot" shows a one-time code. `/start <code>` links `telegram_user_id` to the profile.
- *Capture:* any text or forwarded post sent to the bot → `captureIdea` logic with `source='capture_bot'`. The bot replies with inline buttons: brand (if there are several) and rubric, plus an "Open" link. No AI call by default. An optional "Draft it" button runs `draftOptions` (1 action).
- *Webhook:* `POST /api/telegram/webhook`, verified with the `X-Telegram-Bot-Api-Secret-Token` header (Bot API `setWebhook` secret_token).
- *Voice:* I found no audio input in the Claude API docs, so voice needs a speech-to-text provider that handles Uzbek. That provider is a new vendor and data processor, which needs a decision. Keep voice for after the freeze.

**Data.** `create table telegram_links (user_id uuid primary key references profiles, telegram_user_id bigint unique not null, default_project_id uuid references projects, linked_at timestamptz)`, plus `link_codes (code text pk, user_id, expires_at)`. RLS: own rows only; the webhook uses the admin client. `idea_source.capture_bot` exists.

**Risks.** Security: the webhook is a public endpoint, so it needs the secret header, rate limits and a size cap. Captures from linked users only.

### 5. "From a source": URL / PDF / transcript → ideas — **M**

**Value.** Founders already have talks, decks, blog posts and podcast transcripts (Supergrow, Copy.ai, Lately all lead with this). It turns one asset into a week of posts, which fits the campaign mindset.

**Spec.**
- *UI:* Plan → "From a source": paste a URL, upload a PDF (≤10 MB), or paste a transcript.
- *Output:* 3–8 **idea cards**, not finished posts. Each has a title, the exact quotes/facts it draws on, a suggested rubric and a hook type. They are inserted as `is_suggestion` items and use the existing accept/skip flow (`acceptSuggestions`).
- *Prompt:* `SOURCE_IDEAS_SYSTEM`. "Only facts present in the source; quote them." Schema `{ ideas: [{ title, rubric_id|null, facts: string[], hook_type }] }`. The facts go into `raw_input`, so a later `draftOptions` is grounded.
- *PDFs:* sent as a document block (Claude [PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support)).
- *URLs:* fetched server-side with an allowlist of schemes, no private IPs, and size/time caps (the `t.me/s` reader in `start/actions.ts` uses a fixed host; generic URLs need SSRF protection).

**Data.** Add `alter type idea_source add value 'source'`. Add `content_items.source_ref text` (URL or asset id). Store PDFs later as `assets` kind `document` (already in the enum) once the Storage bucket exists.

**Risks.** Input cost. A 20-page PDF can be 30–60k tokens ≈ **$0.15–0.25 per call** **[I]**, so cap the pages. Copyright: only the user's own sources; state "your own material" in the UI.

### 6. "Check against my rules" second opinion — **S–M**

**Value.** Ruben's method is that a *second* Claude checks drafts against the rules (`ruben-substack.md` #5). Grammarly's Reader Reactions shows there is demand for "how will this land". Postbrain has the rules, but it checks them only at generation time, never on the founder's own edits.

**Spec.**
- *UI:* in the side rail under the deterministic checks, a "Check with brain" button → a list of findings: `{ rule, quote, suggestion }` with one-click "apply" (it reuses the rewrite diff from #1). An optional reader lens uses the brand's `audience_*` fields: "What will a [audience] reader take away? What's unclear?"
- *Prompt:* `REVIEW_SYSTEM`. "Report only concrete violations of <rules>, <glossary>, platform spec, or facts not in notes. No scores. Empty list is a valid answer."
- *Model:* `effort: "medium"`.

**Data.** None. Findings are ephemeral.

**Risks.** LLM judges flatter AI text (`ruben-substack.md` §5.7), so **no numeric quality score** and no "AI-detection %". It also adds one more call per post (~$0.03).

### 7. "Remix a winner" from Results — **S**

**Value.** "Mine your own top posts" (Ruben #15) gets Lately's learn-from-performance idea without scraping anyone. It uses data Postbrain already holds (`post_metrics`).

**Spec.**
- *UI:* on Results, each post in the top quartile by views ÷ subscribers gets a "Remix" button. That creates an idea with the same rubric and hook type and a *new angle*.
- *Prompt:* the existing draft path with an added `<winner>` block: "keep the structure and hook type, change topic/angle; do not reuse sentences". The original stays in `recent_posts_do_not_repeat`.
- *Ranking:* computed in TS from `post_metrics` + `channel_snapshots`, never by the model.

**Data.** Add `content_items.remix_of uuid references content_items(id) on delete set null`. Do not reuse `parent_id`, which means "channel version".

**Risks.** Small n. Show "not enough data" under 3 posts per rubric, as `marketing-loop.md` §7 already does.

### 8. Weekly rhythm streak on Home — **S**

**Value.** Consistency beats tooling (`ruben-substack.md` §5.6). Supergrow sells streaks. For founders the motivating unit is *weeks on plan*, not days.

**Spec.** A Home chip: "🔥 4 weeks on rhythm", where a week counts if published posts ≥ the target. The target is the sum of active `rubrics.per_month` ÷ 4.33, computed. One gentle nudge on Thursday if the week is behind. No leaderboard, no badges (the design is "professional, never childish", `decisions.md` 02:45).

**Data.** None. Derived from `published_at` and `rubrics.per_month` at query time (single source of truth; no stored streak counter).

**Risks.** Streak anxiety. Allow "paused weeks" later when seasonality/breaks land (`marketing-loop.md` §8 Later).

**Suggested build order before the freeze:** #2 (no AI, demo-able, unique) → #3 (fixes `headline_type`) → #1 → #8. #4–#7 after Checkpoint 1 if time allows **[I]**.

---

## 3. What NOT to copy, and why

- **Viral-post feeds and swipe files built from other people's posts** (Taplio, Tweet Hunter). They need scraping, carry ToS risk, and push everyone toward "the same 7" (`ruben-substack.md` #1). They are already skipped in `marketing-loop.md`. Use the founder's own winners instead (#7).
- **AI comment/engage feeds, auto-DM and lead finders** (Taplio Connect, Supergrow Engage). These are LinkedIn growth hacks with automation risk, and irrelevant to Telegram channels.
- **Auto-plug and evergreen auto-recycling** (Hypefury). X-specific mechanics; on Telegram a re-post is a visible duplicate in the channel. A competitor claims these features have been weakened on X, which I could not verify ([OpenTweet](https://opentweet.io/vs/hypefury)).
- **"Post Score", reach prediction, AI-detection % and "humanizer"** (Supergrow, Taplio, Grammarly). The model judging its own output is the trap Ruben documents (§5.7). We keep the *deterministic* AI-phrase list and rule checks instead.
- **Large static hook/template libraries** (AuthoredUp's 100–300). Templates reduce variety (`ruben-substack.md` §5.5), and English formulas don't carry into Uzbek. A short typed list used for *variety and measurement* (#3) is enough.
- **Free-form chat as the main surface** (Typefully, ContentStudio, Ask Taplio). Each chat turn would cost one of the 60 daily actions, and chat skips the structured flows (`is_suggestion`, rules with evidence) that make Postbrain auditable. Use commands with structured output instead. Revisit chat via the planned MCP server, where Claude.ai pays for the turns.
- **Organic A/B hook testing.** Telegram and organic LinkedIn have no split audiences, and native split tests exist only for ads ([Brandwatch](https://www.brandwatch.com/blog/a-b-testing-social-media/)). Comparing hook types across posts over a month (#3 + Results) is the honest version.
- **Image/carousel generation and video clipping** (Taplio, Supergrow, Lately, ContentStudio). Cut in `decisions.md` (22:15); others do it better. Keep briefs.
- **Writesonic's direction.** It has pivoted toward AI-search visibility (GEO) [3P] ([eesel](https://www.eesel.ai/blog/writesonic)), which is irrelevant to this user.

---

## Open questions for Sam

1. Licence check of `lotin-kirill` before using it (#2), or write our own converter?
2. Speech-to-text vendor for Uzbek voice notes (#4): a new data processor, so it is your call.
3. Should cheap actions (rewrite, hooks) count as a full action against the 60/day cap, or get a separate cap?
