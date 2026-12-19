# Scheduling & publishing tools: what to borrow, feature by feature

Sat 19 Dec 2026, ~06:30 Tashkent. Category: Buffer, Later, Hootsuite, Metricool, Publer, Planable, SocialBee, Sendible, Typefully, Postiz, Mixpost (plus Telegram-only schedulers where they show what "Telegram-native" means). It goes deeper than the matrix in `marketing-loop.md` §2, which covers positioning; this file covers the daily *publishing mechanics*. Web facts carry a URL; repo facts carry a path. **[I]** marks inference.

**Bottom line.** Postbrain's AI layer (brain, rules, drafts, Adapt, campaigns, what-worked) is ahead of every scheduler here. Its *publishing plumbing* is thin. There are no posting slots or queue, failures only show inside the editor, there is no way to close the loop for copy-paste channels, and Telegram goes out as plain `sendMessage` text with none of the channel options Telegram admins expect. The top 8 below are mostly S/M and fix exactly that.

---

## 1. Feature by feature

Postbrain status: **Yes / Partial / No**, with the file that proves it.

| Feature | Who has it (source) | Why users value it | Postbrain |
|---|---|---|---|
| **Posting slots + queue** ("add to queue" fills the next free slot) | Buffer: timezone and posting times per channel, posts drop into slots ([getting started](https://support.buffer.com/article/600-getting-started-with-buffers-publishing-features)); Typefully: custom slots + "Add suggested times" ([help](https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar)); Postiz: drag into open slots, recurring slot definitions ([Telegram page](https://postiz.com/channels/telegram)); Mixpost: queue (Lite vs Pro unclear, [repo](https://github.com/inovector/mixpost)) | Most-cited Buffer strength on G2: "queue posts weeks ahead… set a daily schedule for fixed times such as 7 a.m., 1 p.m., 5 p.m." ([G2](https://www.g2.com/products/buffer/reviews)) | **No.** Only one-off times: chips "planned date 10:00 / Tomorrow 09:00 / In 1 hour" (`items/[itemId]/schedule-panel.tsx`). `channels.usual_hours` was proposed in `marketing-loop.md` §3 but never migrated (`20261219110000_marketing_loop.sql`) |
| **Best time to post** | Metricool: heatmap from when *followers* are active, up to 7 days to appear ([help](https://help.metricool.com/en/article/best-time-to-post-on-social-media-in-metricool-hj3rgj/)); Hootsuite: Analytics heatmap, also in Planner ([what's new](https://www.hootsuite.com/whats-new/best-times-to-publish-is-now-in-planner)); Typefully: suggested X times ([help](https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar)) | Takes a decision off the user. But it depends on platform data: Meta dropped best-times API support in Sept 2024 and Metricool falls back to "behavior studies" ([Metricool](https://help.metricool.com/en/article/best-time-to-post-on-social-media-in-metricool-hj3rgj/)) | **No.** Telegram's Bot API gives no view counts (`marketing-loop.md` §7). We *do* have manual results with `published_at` (`results/data.ts`), so a by-hour view of the user's own numbers is possible |
| **Natural posting times** (jitter) | Typefully: avoids posting "at exactly the same minute" ([help](https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar)) | Looks less robotic | No (cron fires to the minute: `api/cron/publish/route.ts`) |
| **Evergreen recycling** | SocialBee: evergreen vs share-once categories feed the schedule ([help](https://help.socialbee.com/hc/en-us/articles/29979169066391-Evergreen-Re-Queue-vs-Share-Once-What-s-the-Difference)); Publer: recycling with expiry, needs 10+ spintax variations ([docs](https://publer.com/docs/posting/create-posts/publishing-methods/recycling-posts)) | Keeps a channel alive with no new writing | **No.** Results ranks posts (`results/stats.ts`) but nothing turns a winner into a new post |
| **Recurring posts** | Postiz "repeated posts" ([v1.35 notes](https://scribe.disroot.org/post/1945251)); Publer recurring vs recycling ([search summary of help](https://publer.com/help/en/article/how-to-recycle-posts-21oc1h)) | Weekly digests, "Friday recap" | **Partial**: rubrics have `per_month` and AI fills the month (`plan/actions.ts` `proposeMonth`), which is better for content; no fixed repeating post |
| **Bulk / CSV import** | Hootsuite Bulk Composer, up to 350 ([education](https://education.hootsuite.com/pages/schedule-messages-in-bulk)); Buffer 100/channel paid ([help](https://support.buffer.com/article/926-how-to-upload-posts-in-bulk-to-buffer)); Publer up to 500, Telegram included ([help](https://publer.com/help/en/article/how-to-schedule-in-bulk-using-a-csv-file-3yvwt.md)) | Migration from a spreadsheet plan | **No.** AI plans instead (`proposeMonth`, `planChain`). UzTech's plan lives in a Google Sheet (`research/uztech-smm-sheet.md`) |
| **First comment / follow-up** | Buffer: first comment on LinkedIn/IG/FB Pages ([help](https://support.buffer.com/articles/posting-schedule-4Qdld7giAZ.md)); Publer: "up to two follow-up comments" on Telegram ([Nuelink roundup](https://help.nuelink.com/article/228-best-telegram-scheduling-tools)) | Keeps links out of the main post (reach) | No |
| **Link shortening / UTM** | Buffer: off by default, per-channel auto-shorten via Bitly ([help](https://buffer.helpscoutdocs.com/article/620-shortening-and-unshortening-links)); Hootsuite: Ow.ly + UTM presets for the team ([education](https://education.hootsuite.com/pages/link-settings)); Linkly says Ow.ly was retired ([Linkly](https://linklyhq.com/blog/hootsuite-link-shortener)), so sources conflict | Attribution of sign-ups to posts | No. `post_metrics.clicks`/`leads` are typed by hand |
| **Hashtag groups / snippets / signatures** | Buffer Hashtag Manager + Snippets, shared with team ([help](https://support.buffer.com/articles/using-snippets-and-hashtags-in-buffer-kusRDsVgD8)); Publer signatures, one default per account auto-appended, 10 max ([help](https://help.publer.io/en/article/how-to-create-use-signatures-1lqe4ca)); Postiz signatures with default ([v1.35](https://scribe.disroot.org/post/1945251)); Mixpost hashtag groups + `{date}` variables ([repo](https://github.com/inovector/mixpost)) | Fixed headers/footers are brand identity (`research/telegram/communities.md` #5) | **Partial → strong**: Library snippets, channel-scoped (`assets.channel_id`), inserted from a picker (`library/snippet-picker.tsx`). Missing: a *default* snippet auto-applied per channel |
| **Media library / editing** | Postiz: text, photos, videos, documents on Telegram ([page](https://postiz.com/channels/telegram)); Later: visual planner; G2 notes weak media management ([G2](https://g2.com/products/later-social/reviews)) | Telegram posts with photos are the norm for events | **No.** `asset_kind` names `photo`/`logo` but `assets_one_value` needs text or a storage path and no bucket exists; publishing is text-only `sendMessage` (`src/lib/telegram.ts`) |
| **Per-network preview** | Hootsuite per-network tabs; Planable; Buffer per-network edits (`marketing-loop.md` §2) | "What will it look like" before posting | **Partial**: real Telegram bubble + char ring (`items/[itemId]/telegram-bubble.tsx`); LinkedIn/YouTube get a generic card (`item-editor.tsx` ~L205) with no "…see more" fold, although `LINKEDIN_HOOK_MAX = 210` exists (`src/lib/platform-specs.ts`) |
| **Drafts & notes** | Planable: calendar notes (not posts, 160 chars, convertible to drafts) and internal notes ([help](https://help.planable.io/hc/en-us/articles/21715414363804-How-to-add-notes-reminders-or-placeholders-in-Planable)) | Placeholders in the calendar | **Yes**: ideas with `planned_for`, `raw_input` notes (`home/actions.ts` `saveNotes`), quick-add (`plan/quick-add.tsx`) |
| **Labels / tags** | Planable colour labels for filtering ([help](https://help.planable.io/hc/en-us/articles/21715224772252-Agency-internal-workflows)); Postiz coloured tags on calendar ([v1.35](https://scribe.disroot.org/post/1945251)) | Filter by campaign/type | **Yes, better**: rubric colour (`rubric_color` enum) + campaigns; no free-form tags needed |
| **Timezone handling** | Buffer timezone per channel ([getting started](https://support.buffer.com/article/600-getting-started-with-buffers-publishing-features)) | Teams across zones | **Partial**: one constant UTC+5 (`src/lib/dates.ts`), labelled in the picker. Fine for Uzbekistan; wrong for Sam's UK-based personal brand **[I]** |
| **Notifications / reminders** | Buffer: "Post Failures" email/push, disconnect alerts ([help](https://support.buffer.com/articles/enabling-notifications-in-the-web-version-of-buffer-kuKhKBU7c3)); Postiz digested emails ([v1.35](https://scribe.disroot.org/post/1945251)); Buffer notification publishing for IG/TikTok/YouTube ([help](https://support.buffer.com/article/658-using-notification-publishing)) | You know when something didn't go out | **No.** No email, push or bot DM anywhere |
| **Manual "mark as posted"** | Publer: "Open in…" marks Posted automatically, or "Mark as posted" from the menu ([help](https://help.publer.io/en/article/how-to-mark-posts-as-successfully-posted-qxmpvs)) | Closes the loop for platforms without an API | **No, and it breaks Results**: for LinkedIn/YouTube the editor only offers "Copy text" (`item-editor.tsx` ~L512); `published` can only be set by server code (`guard_publish_workflow`, `20261219100000_*.sql`), and Results only reads `status = 'published'` (`results/data.ts` L33). So copy-paste posts can never get results |
| **Publishing failure handling** | Buffer: red tag, failure email, "Retry now" or re-add to queue ([refresh help](https://support.buffer.com/article/573-refreshing-a-channel-in-buffer)); Later has a failed-posts troubleshooting section ([help](https://help.later.com/hc/en-us/sections/360006897913-Scheduling-Features)) | Trust: a missed event announcement is costly | **Partial**: atomic claim, revert to `approved` + `publish_error` (`api/cron/publish/route.ts`), shown only in the editor. Home and Plan don't read `publish_error` |
| **Telegram channel options** (silent, pin, hide preview, URL buttons) | Postly lists all four ([Nuelink roundup](https://help.nuelink.com/article/228-best-telegram-scheduling-tools)); silent posts are a native channel feature ([Telegram](https://telegram.org/tour/channels)) | Night posts without a ping; pinned event announcement; "Register" button | **No.** `sendMessage` sends `text` + preview on, nothing else (`src/lib/telegram.ts`) |
| **Mobile app** | Buffer/Later native apps; Typefully: "on mobile, manage posts from the Queue tab" ([help](https://support.typefully.com/en/articles/9210135-scheduling-queue-and-calendar)) | Approve on the go | **Partial**: responsive web (verified 375px in `decisions.md` 00:40) |
| **Browser extension** | Postiz plans one ([v1.35](https://scribe.disroot.org/post/1945251)) | Capture from anywhere | No (capture bot is in the spec as a Should) |
| **RSS-to-post** | Sendible: auto-publish or review, OPML import ([help](https://support.sendible.com/hc/en-us/articles/360021141832-Import-RSS-feeds-in-bulk)); SocialBee "Blogs from RSS" category ([help](https://help.socialbee.com/hc/en-us/articles/29979201786903-Content-Categories-All-You-Need-to-Know)) | Auto-filled queue | No (and not wanted, §3). `t.me/s` reading exists for onboarding only (`src/lib/onboarding/telegram-preview.ts`) |
| **Calendar sharing** | Planable: share a post or a whole view by link, guests comment without an account ([help](https://help.planable.io/en/articles/3803135-share-posts-with-a-public-link)) | Client/co-founder sign-off | **Partial**: members + reviewer role (`member_role` enum); no public link |
| **Analytics summaries** | Postiz per-platform views/reach ([page](https://postiz.com/channels/telegram)); Metricool/Hootsuite dashboards | Proof of progress | **Yes (manual)**: Results + AI "what worked" → rules (`results/what-worked.tsx`, `results/actions.ts` `reviewWhatWorked`) |

---

## 2. Top 8 to add or improve (ranked)

Ranking = daily time saved × judge visibility ÷ effort, for a founder running 1–3 brands on Telegram with LinkedIn/YouTube copy-ready.

### 1. Posting slots + "Add to queue" — M
**Value.** The most-loved Buffer mechanic; turns "pick a date and time" into one keystroke. It also gives the AI planner real times instead of `planned_for` dates.
**Spec.** Channels page: per channel, a "Posting times" row of weekday × time chips (default for Telegram: Mon–Fri 09:00, 19:00) with "Add suggested times" (from the brand's own Results by hour once n ≥ 3, otherwise a fixed default labelled as such). Editor, approved state: primary "Add to queue · Wed 19:00" (⌘⏎), secondary "Schedule…" (existing panel); the chip list gets "Next free slot". Plan board: multi-select approved cards → "Queue all" fills slots in date order. A slot is free if no `scheduled` item for that channel sits within ±15 min.
**Schema.** `create table channel_slots (channel_id, project_id, weekday smallint check 0–6, at time, primary key (channel_id, weekday, at))` with the same-project FK + RLS pattern used by `channel_snapshots`. Replaces the unmigrated `usual_hours` idea (one source of truth). Times are brand time (`src/lib/dates.ts`).
**Risks.** Slot computation must run server-side in one place (a SQL function `next_free_slot(channel_id)`), or the editor and Plan will disagree. Uses the existing `approved → scheduled` guard, so no new publish path.

### 2. Failures that can't be missed + Telegram bot alerts — S (in-app) / M (bot DM)
**Value.** Trust is the product for a publisher. Today a failed cron send silently returns to `approved`, visible only if you open the post.
**Spec.** (a) S: Home "Next step" shows a red row "1 post didn't go out: Telegram said: chat not found" with **Retry now** and **Back to queue** (Buffer's two options); Plan cards with `publish_error` get a red status glyph; sidebar badge on Plan. (b) M: "Get alerts in Telegram" in Settings: deep link `t.me/<bot>?start=<hmac>` → the bot DMs you on failure, on success (with the `t.me/<channel>/<id>` link), and 30 min before a copy-ready post is due (see #3).
**Schema.** (a) none: `publish_error` exists. (b) `profiles.telegram_chat_id bigint unique`, written only by server code (same trigger pattern as `guard_channel_binding`), plus a `/api/telegram/webhook` route to receive `/start` (no webhook route exists today; only `api/cron/publish`).
**Risks.** Bots can only DM users who pressed Start. Verify the HMAC token the way `verificationCode` does. Keep DMs few (Postiz moved to digests for a reason).

### 3. "Mark as posted" + copy reminders for LinkedIn/YouTube — S–M
**Value.** Fixes a real hole: copy-ready posts can never reach `published`, so they never appear in Results and the "what worked" loop is Telegram-only. Publer's flow is the model.
**Spec.** Approved non-Telegram post: primary "Copy & open LinkedIn" (copies, opens `linkedin.com/feed/?shareActive=true` **[I: verify URL]** / YouTube Studio), then the toast and the editor ask "Posted it? Paste the link" → **Mark as posted**. Such posts can also be scheduled: at the time, the bot (#2) or a Home row says "Time to post on LinkedIn" with the text.
**Schema.** `content_items.published_url text` (or reuse `external_post_id` for the URL; a separate column is clearer). A server action that checks editor role then writes `status='published'` with the admin client, the same way `publishNow` does; the DB guard stays intact. Cron must skip non-Telegram `scheduled` items instead of failing them (today it sets `publish_error`: `route.ts` L45).
**Risks.** Self-reported, so label it "marked by you" in Results.

### 4. Telegram post options: silent, pin, link preview, URL button — S
**Value.** This is what makes a judge from a Tashkent community nod: it behaves like a channel admin's tool, not a generic scheduler. Silent sends are native Telegram culture for late posts ([Telegram](https://telegram.org/tour/channels)).
**Spec.** A compact row under the Telegram bubble: 🔕 Silent (auto-on 22:00–08:00 brand time, user can override), 📌 Pin after posting, 🔗 Link preview on/off, ➕ Button (label + URL, max 2, e.g. "Register"). The bubble preview renders the button and preview state.
**Schema.** None new: `content_items.platform_fields.telegram = { silent, pin, preview, buttons[] }` with a zod schema next to the YouTube one in `src/lib/platform-specs.ts`. `sendMessage` gains `disable_notification`, `link_preview_options.is_disabled`, `reply_markup.inline_keyboard`; `pinChatMessage` after send (the bot needs the pin right, so the wizard's admin link must request `pin_messages`).
**Risks.** Re-verify bot admin rights before pin; if pin fails, publish still counts and `publish_error` notes "pinned failed".

### 5. Plan → "Schedule my week" batch + paste-a-sheet import — S–M
**Value.** Batch work is how founders actually operate (Sunday planning). Hootsuite/Buffer/Publer all sell bulk; our version is AI-native and doesn't need a CSV template.
**Spec.** (a) Plan header button "Schedule week": lists approved posts of the week, each auto-assigned to the next slot (#1), one confirm. (b) "Import plan": paste rows from Google Sheets (TSV from clipboard) → preview table mapping columns (date, title, rubric by name, channel) → creates `idea` items as suggestions (`is_suggestion = true`) so the existing accept/skip flow applies.
**Schema.** none (reuses `content_items`, `is_suggestion`; `idea_source` already has `team`).
**Risks.** Fuzzy rubric/channel matching: unmatched → null, shown in preview, never guessed silently.

### 6. Real previews for LinkedIn and YouTube — S
**Value.** The Telegram bubble already impresses; the generic card for LinkedIn undersells Adapt, which is a demo centrepiece.
**Spec.** LinkedIn card with avatar/name, text cut at `LINKEDIN_HOOK_MAX` with "…see more" (click to expand); YouTube card with title (from `platform_fields`), thumbnail-brief placeholder box, description cut at two lines with "…more". Children from Adapt shown side by side in the editor's "Versions" (`versions.tsx`).
**Schema.** none.
**Risks.** Not pixel-exact; label "approximate preview".

### 7. "Run it again": recycle winners with a fresh rewrite — S–M
**Value.** SocialBee/Publer evergreen, minus the spam: Publer needs 10 spintax variants; we already have the brand brain and a no-repeat principle (`decisions.md` 22:15).
**Spec.** In Results, top posts by views/subscribers (computed in code) get "Run again in 30 days". It creates an idea, planned 30+ days out, whose drafts are written from the original as reference with "new hook, same substance". Badge "rerun of …" links both. The planner never auto-schedules it.
**Schema.** `content_items.rerun_of uuid` (same-project FK like `parent_id`) and `idea_source` value `'rerun'`. Keep separate from `parent_id`, which means "per-channel variant".
**Risks.** Audience fatigue: enforce a minimum gap (≥ 30 days) and one rerun per original per quarter.

### 8. Photos on Telegram posts (Library v1) — M–L
**Value.** Event recaps and announcements in UZ communities are photo-led (`research/telegram/communities.md`). Without media, Postbrain can't publish the post types its campaigns plan.
**Spec.** Editor: drop up to 1 photo (then album later); Library "Photos" tab. Char ring switches to 1,024 when a photo is attached (`TELEGRAM_CAPTION_MAX` exists). Send via `sendPhoto` with caption.
**Schema.** Private Storage bucket `brand-assets/${project_id}/…`, storage RLS via `is_project_member`, `assets` rows with `storage_path` (already allowed by `assets_one_value`), `item_assets (item_id, asset_id)` join table as drafted in `marketing-loop.md` §6.
**Risks.** Largest item; signed URLs, MIME allowlist, 10 MB cap (already in the `size_bytes` check). Do it last.

**Honourable mentions (later).** Per-brand timezone column on `projects` (S, replaces the constant in `src/lib/dates.ts`); read-only share link for a month view (Planable) once there's a token table and rate limits; default snippet per channel auto-appended (Publer signatures) on top of the existing picker; UTM builder appending `?utm_source=telegram&utm_campaign=<campaign>` to links, so `leads` has a source.

---

## 3. What NOT to copy, and why

- **Algorithmic "best time to post".** Telegram's Bot API has no view data, and Metricool shows what happens without data: generic "behavior studies". Show the user's *own* by-hour Results when n is big enough and say "not enough data" otherwise (`marketing-loop.md` §7, small-n rule).
- **Infinite evergreen loops and spintax.** SocialBee re-queues "endlessly unless you delete or expire them"; Publer needs spintax. In a Telegram channel, the same audience sees every repeat. Reruns stay deliberate and rewritten (#7).
- **RSS auto-posting.** It turns the brand into a pipe and bypasses approvals and the brand brain. Founders' channels are personal; the value is in voice.
- **Fixed repeating posts.** Rubrics + `per_month` + AI planning already cover "weekly recap" with fresh content each time.
- **Link shorteners of our own.** Bitly/Ow.ly dependencies and redirect domains look spammy in Telegram, and the Ow.ly status is unclear. UTM tags on the original URL are enough.
- **Native mobile apps and browser extensions.** Weeks of work; responsive web + Telegram bot DMs (#2) cover approvals and alerts for this user.
- **Hashtag group managers.** Hashtags barely matter on Telegram; LinkedIn guidance is ≤ 3 (`platform-specs.ts`). Library snippets already do the job.
- **Multi-network composer for 10+ networks** (Postiz claims 30+). Our user has 2–3 channels; depth on Telegram beats breadth.
- **Public calendar links before the freeze.** An unauthenticated URL into brand plans is a security surface we can't harden in a day.

---

## Sources

Linked inline (fetched 19 Dec 2026). Some figures come from search summaries of the vendors' help pages where the page itself rate-limited or redirected (Buffer scheduling article returned 429; publer.com/integrations/telegram looped). Treat those as **unverified** until opened in a browser: Buffer first-comment scope, Publer CSV 500 limit, Postly's Telegram options (via Nuelink's roundup).

Repo: `src/lib/telegram.ts`, `src/lib/dates.ts`, `src/lib/platform-specs.ts`, `src/app/api/cron/publish/route.ts`, `src/app/(app)/projects/[projectId]/items/[itemId]/{item-editor,schedule-panel,telegram-bubble,actions}.tsx|ts`, `.../results/data.ts`, `.../home/actions.ts`, `.../library/snippet-picker.tsx`, `supabase/migrations/{20261218183804_init,20261219100000_editor_rule_item_publish_error,20261219110000_marketing_loop}.sql`.
