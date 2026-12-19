# AI costs: per action, before and after the cost levers

Updated 20 Dec 2026. Prices (per million tokens, Claude API list): Opus 5.5 $4 in / $20 out / $0.20 cache read; Sonnet 5.5 $2 / $10 / $0.10; Haiku 5.5 $0.10 / $0.50 / $0.01 (prompts ≤100K). Cache writes (5-minute TTL) cost 1.25x input; Message Batches cost 50% of everything; web search $0.01 per search. All prices live in one place: `src/lib/ai/models.ts` (`MODEL_PRICES`, `usageCostUsd`).

## What changed (founder-approved levers, 19 Dec)

1. **Market research refresh: monthly.** Autopilot re-runs market research only when the newest brief is older than 30 days (`BRIEF_MAX_AGE_MS`, `src/lib/autopilot/run.ts`); it was 7. The weekly "this week" scan stays weekly but is capped at **3** web searches (was 4) and gets a slim brand block (brain, channels, rubrics: `loadBrandContext().slimText`) instead of the full context with voice samples, library and brief.
2. **Prompt caching everywhere the brand context is sent.** `generate()` sends `context` as its own block with a cache breakpoint after `system` + brand context. Callers that used to paste `context.text` into the prompt now pass it as `context`: draft options (editor, Autopilot, MCP agents), adapt (editor and composer), plan month, voice options, first post ideas, suggest rubrics, campaign chain, voice test. Already cached before: hooks, rewrite, check, plan ahead. Market research and the weekly scan put the brand block first with a breakpoint too, so their `pause_turn` continuations read it from the cache. Verified: the same draft request twice in a row logged `cache_write_tokens` 3,076 then `cache_read_tokens` 3,076 (UzTech).
   - Caches are per model and per exact prefix (system prompt + effort + output schema), so the cache is reused **within the same action for the same brand within 5 minutes**: Autopilot's drafts, a user re-running Draft/Check/Hooks, research continuations. Different actions don't share a cache entry (each has its own system prompt).
3. **Batch API for Autopilot drafting.** A run reserves one budget action per post, submits one Message Batch (`src/lib/autopilot/batch.ts`) and records it in `autopilot_batches` (batch id + `custom_id → item, ai_usage row`). The run stays "partial", so the next hourly call collects: saves the options, logs usage with `batch = true`, and drafts synchronously (same reserved `ai_usage` row, so the budget isn't spent twice) anything that errored, expired, refused or was unusable. A post that someone wrote or drafted meanwhile is skipped. After 26 hours an unfinished batch is cancelled and drafted synchronously. If submitting fails, the posts are drafted synchronously right away. Off switch: `AUTOPILOT_DRAFT_BATCH=0`. Verified with a real one-request batch (structured output + cache write work inside batches). Plan-ahead is **not** batched: it's one ~$0.03 call a week and drafting in the same run depends on its output, so batching would only delay drafts by a run.
4. **Haiku 5.5 for small jobs.** `generate({ model: HAIKU })` is the single switch; for Haiku the server-side refusal fallback beta/param is not sent (Haiku has none). Now on Haiku: rule from edit (`learnFromEdit`) and check with brain. Writing (drafts, adapt, hooks, rewrite), research, onboarding, planning and "what worked" stay on Opus 5.5. Verified: a real rule-from-edit call on Haiku returned 3 sensible rules with correct Uzbek quotes for $0.0003.
5. **Usage logging fixed.** `ai_usage` gained `cache_read_tokens`, `cache_write_tokens` (nullable) and `batch`. `input_tokens` now means uncached input only. Before, `generate()` didn't log cache writes at all (so cached calls were undercounted, e.g. `autopilot_plan_ahead` logged 859 input tokens), while research/scan/website summed cache tokens into `input_tokens` at full price. Autopilot's run report (`estimateCost`) now prices each row by model, cache and batch.

## Per action (one call, USD)

"Measured" = averages of real `ai_usage` rows (30 calls on 18–19 Dec, list prices) or the verification calls above. Others are estimates from the prompt sizes (UzTech brand context ≈ 3.1K tokens) and the measured output lengths of similar actions.

| Action | Model before → after | Before | After (cache miss) | After (cache hit) | Basis |
|---|---|---|---|---|---|
| Draft options, editor | Opus → Opus | $0.044–0.058 | $0.055 | $0.040–0.046 | measured (3 rows + 2 verification calls) |
| Draft options, Autopilot | Opus → Opus **batch** | $0.056 | $0.028 | $0.020–0.023 | measured sync; batch = 50% |
| Rule from edit | Opus → **Haiku** | $0.0093 | $0.0003 | $0.0003 | measured both |
| Check with brain | Opus → **Haiku** | ≈$0.034 | ≈$0.0011 | ≈$0.0007 | estimate |
| Hooks | Opus (already cached) | ≈$0.035–0.038 | same | ≈$0.023 | estimate |
| Rewrite | Opus (already cached) | ≈$0.040–0.043 | same | ≈$0.028 | estimate |
| Adapt | Opus → Opus | $0.037 | $0.040 | $0.025 | measured before |
| Weekly scan (Autopilot) | Opus, 4 → 3 searches, slim context | $0.24 (incl. $0.04 search) | ≈$0.17–0.19 | | measured before; after estimated (input is mostly search results, scales with searches) |
| Market research | Opus | $0.38 (incl. $0.05 search) | $0.38, but monthly instead of weekly | | measured |
| Plan ahead (Autopilot) | Opus (already cached) | ≈$0.03 | same | | measured 1 row (undercounted before the logging fix) |
| Website read (history) | Opus | $0.11 | same | | measured |

Caching pays when the same action reruns within 5 minutes: a miss costs +$0.003 (the 1.25x write on ~3K tokens), a hit saves ~$0.012. Break-even is a repeat rate of about 1 in 5, which Autopilot (several drafts per run) and the editor (re-running Draft or Check) clear. Output tokens are most of every writing call's cost ($20/M on Opus), which is why batching and Haiku move the total far more than caching does.

## Monthly cost per active brand

Assumptions for one active brand: Autopilot weekly (4.3 runs/month; Creator runs every 2 weeks, which roughly halves the Autopilot part), 5 drafts per run, "what worked" twice a month (≈$0.05 each); in the editor 10 drafts, 10 checks, 8 hooks, 6 rewrites, 6 rule-from-edit, 3 adapts. Cache hit on half of the repeatable editor calls.

| | Before | After |
|---|---|---|
| Weekly scan ×4.3 | $1.04 | $0.76 |
| Market research | $1.64 (×4.3) | $0.38 (×1) |
| Plan ahead ×4.3 | $0.15 | $0.15 |
| Autopilot drafts ×21.5 | $1.12 | $0.52 |
| "What worked" ×2 | $0.10 | $0.10 |
| **Autopilot subtotal** | **$4.05** | **$1.91** |
| Editor drafts ×10 | $0.52 | $0.48 |
| Check ×10 | $0.34 | $0.01 |
| Hooks ×8 | $0.28 | $0.25 |
| Rewrite ×6 | $0.24 | $0.21 |
| Rule from edit ×6 | $0.06 | $0.002 |
| Adapt ×3 | $0.11 | $0.10 |
| **Editor subtotal** | **$1.55** | **$1.05** |
| **Total per active brand / month** | **≈ $5.60** | **≈ $2.95 (−47%)** |

The biggest single remaining cost is the weekly scan (web search results are ~40K input tokens a run). Next levers if needed: run the scan on Sonnet 5.5 or every 2 weeks; Sonnet for drafts only if the eval below supports it.

## Sonnet 5.5 for drafts?

Not switched. See `docs/research/model-eval-drafts.md` (blind side-by-side on real UzTech/Saydly posts, Opus as judge). Result (5 posts, 4 Uzbek UzTech + 1 English Saydly): **Opus won 5/5 blind**. Averages (1-5) Opus vs Sonnet: Uzbek correctness 4.4 vs 3.8, brand rules 4.2 vs 2.6, facts only 3.2 vs 3.6, natural 3.8 vs 2.8. Sonnet's main failure: writing its own footer in every option although the brand has a snippet that code appends (a hard rule). Sonnet cost $0.014 per draft set vs Opus $0.042 (3x cheaper, 2x faster). Verdict: keep Opus for drafts; Sonnet saves ~$0.6 per active brand per month at a visible quality cost. Eval spend $0.47.

## Known gaps

- An Autopilot batch's tokens are logged when a later run collects it, so the run report of the submitting run shows the reserved actions but not their cost.
- A refusal fallback (server-side) can serve a request on another model; `ai_usage.model` records the model that answered and unknown models are priced as Opus 5.5.
- Rows logged before 20 Dec have no cache columns: `generate()` rows undercount (cache writes missing), research/scan/website rows overcount (cache tokens at full price).
