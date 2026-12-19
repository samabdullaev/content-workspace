# Telegram features: what to add after plain-text publishing

Research for Postbrain, Sat 19 Dec 2026. Bot API facts come from the official reference, **Bot API 10.5 (22 Nov 2026)**: https://core.telegram.org/bots/api, downloaded and read section by section. Tool claims come from the vendors' own pages where they exist, and from third-party reviews otherwise (marked as such).

## 0. What Postbrain does today

- `src/lib/telegram.ts` `sendMessage(chatId, text)` sends `{ chat_id, text, link_preview_options: { is_disabled: false } }`. It sends no `parse_mode`, `entities`, `reply_markup`, `disable_notification` or `reply_parameters`.
- Sending happens in two places with duplicated logic: `publishNow` in `src/app/(app)/projects/[projectId]/items/[itemId]/actions.ts`, and the pg_cron route `src/app/api/cron/publish/route.ts`. Each claims the row, sends, then writes `external_post_id`, `published_at` and `publish_error`. **Fix this first.** Add one `publishItem(item, channel)` helper that both call. Otherwise every option below has to be added twice and the two paths will drift.
- Connecting a channel: the bot is added through `botAdminLink` → `?startchannel&admin=post_messages`, and ownership is proven by an HMAC code in the channel description (`verificationCode`, checked in `channels/actions.ts`).
- Schema: `content_items.body` (plain text), `external_post_id` (the Telegram `message_id`), `publish_error`, and `platform_fields jsonb`. The last one is validated per platform by `PLATFORM_FIELDS_SCHEMAS` in `src/lib/platform-specs.ts`, where Telegram is `emptyFields` today. The DB trigger `guard_publish_workflow` makes `published_at` and `external_post_id` writable by server code only.
- Preview: `TelegramBubble` (`items/[itemId]/telegram-bubble.tsx`) renders the body as `whitespace-pre-line`. Views show "—", which is honest (see §1).
- Library already has Header / Footer / Event block snippets (`library/fields.ts`), taken from the UZ channel research.

## 1. Capability table

| Bot API method / parameter | What it does | Who exposes it in a UI | User value | Postbrain status |
|---|---|---|---|---|
| `parse_mode: "HTML"` / `"MarkdownV2"` or `entities[]` | Bold, italic, underline, strike, `tg-spoiler`, links, code, `blockquote` and `blockquote expandable` | ControllerBot ("rich-text posts with Markdown/HTML", per [InviteMember review](https://medium.com/invitemember/7-bots-every-telegram-channel-owner-should-know-about-20001668dfdb)); Postmypost (a b i u s, tg-spoiler, blockquote, code, pre: [help](https://help.postmypost.io/docs/channels/telegram/)); SMMplanner ("выбрать стиль текста": [blog](https://smmplanner.com/blog/avtopostingh-v-tielieghramie-boty-siervisy-vozmozhnosti/)) | Every serious channel bolds its hook line and links words instead of pasting raw URLs | **None.** Plain text (`telegram.ts`) |
| `reply_markup.inline_keyboard[][]` with `{text, url}` | URL buttons under a post; Bot API 10.x adds `style` (`primary`, `success`, `danger`) | ControllerBot (its core feature, per [Metricgram](https://metricgram.com/compare/metricgram-vs-controller-bot)); SMMplanner ("добавить кнопку"); Postmypost ("bot only") | A CTA ("Roʻyxatdan oʻtish") that is one tap and survives text edits | **None** |
| `disable_notification` | "Sends the message silently. Users will receive a notification with no sound." | SMMplanner (notify toggle), Postmypost ("without sound") | Late-night posts and minor updates don't annoy subscribers | **None** |
| `pinChatMessage` | Pins a post. In channels the bot needs **`can_edit_messages`**; "Notifications are always disabled in channels" | SMMplanner ("закрепить пост"), Postmypost (pinned posts) | Pin the event announcement until the event | **None**. The bot link only asks for `post_messages` |
| `link_preview_options` `{is_disabled, url, prefer_small_media, prefer_large_media, show_above_text}` | Controls the link card | Few tools expose it (not on Postmypost's page) | Removes ugly previews of a registration form; or forces a big preview above the text | Hard-coded `is_disabled: false` |
| `reply_parameters {message_id, allow_sending_without_reply}` | Posts as a reply to an earlier channel post | Not seen in any scheduler | UzTech links event chains by replying in-channel (24 posts; `research/telegram/communities.md`) | **None**. `external_post_id` is already stored |
| `editMessageText` / `editMessageCaption` / `editMessageReplyMarkup` | Edit a published post (text, caption or buttons) | SMMplanner edits *scheduled* posts; Telegram's own scheduled messages are edit-before-send only | Fix a typo or a wrong link after publishing without deleting the post | **None** |
| `deleteMessage` | "Only … less than 48 hours ago"; "Bots granted can_post_messages … can delete outgoing messages in channels" | Postmypost (delete in "first 24 hours"), SMMplanner and ControllerBot (auto-delete timer) | Undo a mistake | **None** |
| `sendPhoto` (caption 0–1024 "after entities parsing", `show_caption_above_media`, `has_spoiler`), `sendMediaGroup` (2–10 items), `sendDocument` | Media posts | All CIS tools. Postmypost sends text over 1024 as a separate message | 46% of UzTech posts are photo posts; startup channels are 22–47% photo and 6–30% albums | **None**. `checkPlatform` only warns about the caption length |
| `sendPoll` (question 1–300, 1–12 options, `is_anonymous` defaults true) | Native poll | SMMplanner ("прикрепить опрос"), Postmypost | Low. 1 poll a year at UzTech; quizzes are the *worst* format at one startup channel (`startups-founders.md`) | None (fine) |
| `protect_content` | Blocks forwarding and saving | Rare | Bad for growth: forwarding is how top UzTech posts reached 6–9× the median | None (keep it that way) |
| `message_effect_id` | Animated effect | n/a | "for private chats only", so unusable in channels | n/a |
| Custom emoji (`tg-emoji`, button `icon_custom_emoji_id`) | Premium emoji | n/a | UzTech's footer uses premium emoji logos | **Not possible for us.** "Can only be used by bots that purchased additional usernames on Fragment" |
| `tg-time` / `date_time` entity | Shows a timestamp in the reader's local time, relative or absolute | New, not seen in tools | UzTech audiences sit in London and Tashkent; event times could localise themselves | None (later idea) |
| `message_reaction_count` update | Anonymous reaction counts | ControllerBot has its own button "reactions" (callback buttons), not native ones | Results page could fill itself in | Needs a webhook plus `allowed_updates`, and arrives "with a delay of up to a few minutes". No webhook exists |
| Post **views** | n/a | TGStat and Telemetr (external crawlers and APIs); Postmypost "Analytics: app only" | Results | **Bots cannot read views.** `Message` has no views field. Channel stats (`stats.getBroadcastStats`, `getMessageStats`) are MTProto methods for admins of large channels ([api/stats](https://core.telegram.org/api/stats)). This confirms the decision to log metrics by hand |
| `getChat` → `linked_chat_id` | The channel's discussion group | n/a | Shows "comments on/off" in the preview; a later "post first comment" | `getChat` is used, the field is ignored |

Planable and Buffer do not publish to Telegram at all (`docs/research/competitors.md`). In the CIS tools (SMMplanner, SmmBox, Postmypost), Telegram sits beside VK. SmmBox's Telegram feature set couldn't be confirmed from public pages. ControllerBot details come from third-party reviews only. Livegram is a feedback-bot builder (users DM a bot that relays to admins). It isn't a channel scheduler, so it is out of scope.

## 2. Top 6 to implement (ranked)

The ranking weighs value for the first users (UzTech, Saydly, StarsOl, Sam) against effort before the Sun 14:00 freeze and the demo moment: "it looks exactly like my channel".

### #1 Safe rich formatting with an identical preview (M)

**Storage.** `content_items.body` keeps text plus a small, Postbrain-owned markup subset. No new column.

| Markup | Telegram entity |
|---|---|
| `**bold**` | `bold` |
| `*italic*` (not at the start of a line followed by a space) | `italic` |
| `~~strike~~` | `strikethrough` |
| `\|\|spoiler\|\|` | `spoiler` |
| `[text](https://…)` | `text_link` |
| lines starting `> ` | `blockquote` (`>>` for `expandable_blockquote`, for long digests) |

No single `_` for italics: handles like `@marketing_bolimi` and `@Muhammadali_Eshonqulov` (sign-offs in `creators-experts.md`) would break. No nesting in v1, except inside a link label. Markers without a pair stay literal text.

**One parser, three renderers.** `src/lib/telegram-format.ts` turns `body` into an AST (`{type: 'text'|'bold'|…, children}`). The renderers are:

1. `toTelegram(ast)` → `{ text, entities }` for the send.
2. `<TelegramRichText ast>` for `TelegramBubble` and `draft-compare.tsx`. The preview and the send come from the same tree, so they can't disagree.
3. `toPlain(ast)` for the length checks and for copying to LinkedIn, Instagram or X, which have no formatting.

The preview also linkifies bare URLs, `@handles` and `#tags` the way Telegram does.

**Which mode to send.** Send **`entities` with no `parse_mode`**. JS string offsets are UTF-16 code units, the same unit Telegram uses for entity `offset`/`length`, so emoji and Uzbek ʻ/' count correctly. There is no escaping to get wrong, and an unbalanced tag can't make Telegram reject the send.

If Sam prefers `parse_mode`, use **HTML, never MarkdownV2**:
- HTML mode needs only `&`→`&amp;`, `<`→`&lt;`, `>`→`&gt;` in text, plus `"`→`&quot;` inside `href`. Only those four named entities are supported.
- MarkdownV2 requires escaping `_ * [ ] ( ) ~ \` > # + - = | { } . !` "in all other places". Every Uzbek sentence has `.`, `-`, `(` or `!`, so one missed character fails the whole send.

The same applies to `caption_entities` later, and to `editMessageText` (#4).

**Validation before approve and schedule (not at send time).** A `formatErrors(body)` check is added to `checkPlatform` and to `checkPublishable`/`publishNow`:
- Links must be `https?:` or `tg:`. Reject `javascript:` and similar.
- Count `toPlain(body).length ≤ 4096`. The limit is "1-4096 characters after entities parsing", so today's `body.length` check overcounts once markup exists.
- Warn about unmatched markers.

**Editor UI.**
- Selection toolbar with B / I / S / spoiler / link / quote, and ⌘B / ⌘I / ⌘K.
- The textarea keeps showing the markers. The bubble beside it renders the result.
- Update `PLATFORM_WRITING_SPECS.telegram` so the AI may use `**bold**` on the hook line and `[label](url)`, and nothing else.

**Risks.**
- Telegram may trim leading and trailing whitespace. Trim before computing offsets.
- Entities that overlap without one containing the other are rejected ("one of them is fully contained inside another"). The no-nesting rule avoids this.

### #2 Inline URL buttons (S–M)

**Schema.** Follow the existing per-platform pattern: replace Telegram's `emptyFields` with `telegramFieldsSchema` in `platform-specs.ts`, stored in `platform_fields` (no migration):

```ts
buttons: z.array(z.array(z.object({
  text: z.string().trim().min(1).max(64),
  url: z.string().url().refine(u => /^(https?|tg):/.test(u)),
})).min(1).max(3)).max(5).default([])
```

The caps (3 per row, 5 rows) are a Postbrain product limit, not an API limit. A sixth row is clutter.

**Bot API.** `reply_markup: { inline_keyboard: buttons }` on `sendMessage`, or on `sendPhoto` later. `editMessageReplyMarkup` changes buttons after publishing. Keep to `url` buttons only. `callback_data` needs a webhook, and `switch_inline_query_current_chat` is "Not supported in channels".

**UI.**
- A "Buttons" section under the editor, "+ Add button" (label and URL).
- A Library snippet type could later hold a brand's standard "Roʻyxatdan oʻtish" button.
- The preview draws Telegram's translucent rounded buttons under the bubble.

**Value.** UzTech's top CTA is "register / join the link" (58 posts). Buttons are ControllerBot's main reason to exist.

### #3 Send options: silent, link preview, pin (S)

**Schema.** Add to `telegramFieldsSchema`:

```ts
silent: z.boolean().default(false),
pin: z.boolean().default(false),
link_preview: z.enum(['auto', 'off', 'large_above']).default('auto'),
```

**Bot API.**

| Option | Call |
|---|---|
| `silent` | `disable_notification: true` |
| `off` | `link_preview_options: { is_disabled: true }` |
| `large_above` | `{ url: firstLink, prefer_large_media: true, show_above_text: true }` (the size hint is "ignored if the URL isn't explicitly specified") |
| `pin` | `pinChatMessage({ chat_id, message_id })` after the send succeeds |

**Pin needs a new right.** Change `botAdminLink` to `?startchannel&admin=post_messages+edit_messages`. The `admin` parameter takes identifiers "separated by `+`" ([deep links](https://core.telegram.org/api/links)); `can_edit_messages` covers pinning in channels. On the Channels page, read `getChatMember` → `can_edit_messages` and show "Pinning off: give the bot *Edit messages*" for channels connected before this change.

A failed pin must not undo a successful send. Keep `status = published` and write `publish_error = "Published, but couldn't pin: …"`. That column is server-only and already shown in the editor.

**UI.** Three small toggles in the Publish card: 🔕 Silent, 📌 Pin, and a link preview segmented control. The bubble shows a pin badge and a "silent" hint and moves or hides the preview card.

**Heuristic.** Default `silent` on when the scheduled time is 23:00–07:00 brand time (`src/lib/dates.ts`). This is a suggestion; the user can turn it off.

### #4 Edit and delete a published post (M)

**Why.** Typos and wrong links are the most common post-publish emergency. Today Postbrain's copy and Telegram's copy diverge silently.

**Bot API.**
- `editMessageText({ chat_id, message_id: external_post_id, text, entities, link_preview_options, reply_markup })`. The 48-hour edit limit applies only to *business* messages, so channel posts can be edited later. The bot can edit its own posts with `can_post_messages`.
- `deleteMessage` works only "less than 48 hours" after sending. After that, show "Delete it in Telegram".

**Schema.** A migration adds `published_body text` (or a `published_snapshot jsonb` holding `{text, entities, reply_markup}`), server-written only. Extend `guard_publish_workflow` the same way it protects `external_post_id`. The editor compares `body` with `published_body` and shows **"Update in Telegram"** when they differ.

**Risks.**
- Telegram returns "message is not modified" for identical content. Treat that as success.
- A deleted post: on "message to edit not found", mark it and stop offering updates.

### #5 Reply chains for campaigns (S)

**Why.** It is unique to Postbrain and ties into the campaign → chain generator. Communities link "ertaga / bugun / biz boshladik / recap" posts by replying to the announcement (UzTech 24, WIUT 64 replies; `communities.md` §1). No scheduler surveyed offers it.

**Schema.** Add `reply_to_item_id uuid` to `telegramFieldsSchema`. Validate server-side that the target is in the same project and channel, and is already published.

**Bot API.** Send with `reply_parameters: { message_id: Number(target.external_post_id), allow_sending_without_reply: true }`, so a deleted parent doesn't fail the send.

**UI.**
- A "Reply to…" picker listing the campaign's published posts.
- Campaign chain drafts default to replying to the announcement.
- The preview shows Telegram's quoted-reply strip.

**Scheduling.** If the target isn't published yet at send time, the cron sends without a reply and writes a note. It doesn't block the post.

### #6 Single photo with caption (L, possibly after the freeze)

**Why.** This is the most common real format: 46% of UzTech posts, and 22–47% at startup channels.

**Bot API.**
- `sendPhoto({ chat_id, photo: <signed Supabase Storage URL>, caption, caption_entities, show_caption_above_media?, reply_markup, disable_notification })`.
- The caption limit is 0–1024 after entity parsing. The existing "Fits a photo caption" check (`checkPlatform`) becomes a hard block when a photo is attached.
- Over 1024, offer two choices: "send the photo, then the text as a reply" (Postmypost's behaviour), or shorten with AI.
- Albums (`sendMediaGroup`, 2–10 items, caption on the first item) come later.

**Schema.**
- A Supabase Storage bucket `post-media` (private, project-scoped RLS).
- A `content_media` table (`item_id`, `path`, `kind`, `position`, `width`, `height`) rather than jsonb, because albums and Library images will reuse it. This needs `check_media` wired in.

**Cheap interim.** `link_preview_options: { url: <public image URL>, prefer_large_media: true, show_above_text: true }` shows a big image card with the full 4096-character text. This works only for URLs Telegram can preview. Test it before promising it.

## 3. Build order and shared plumbing

1. `publishItem()` helper (dedupe cron and `publishNow`).
2. `telegram-format.ts` and preview renderer (#1).
3. `telegramFieldsSchema` in `platform_fields` (#2, #3, #5 together).
4. Migration for `published_body` (#4).
5. Storage (#6).

Extend `sendMessage` in `telegram.ts` to take an options object (`entities`, `reply_markup`, `disable_notification`, `link_preview_options`, `reply_parameters`), and add `pinChatMessage`, `editMessageText`, `editMessageReplyMarkup` and `deleteMessage` beside it. One validation function, `validateTelegramPost(body, fields)`, runs at **approve, schedule and send**. A bad link or an overlong caption must surface in the editor hours before the 06:00 cron, not as a 06:00 `publish_error`.

## 4. What NOT to do

- **No MarkdownV2.** The escaping list is too long for Uzbek prose, and one miss fails the send. Don't store Telegram HTML in `body` either: other platforms need the same text, and `body` must stay human-editable.
- **No raw HTML or WYSIWYG contenteditable.** Keep a textarea with markers. A rich editor is a multi-day project and serialises unpredictably.
- **No view counts from the bot, and no faking them.** The bubble's "—" stays. No MTProto user-account login to read stats: it means holding a user session, is a security liability, and is outside the bot-admin trust model the channel binding relies on.
- **No custom or premium emoji.** It is impossible without a Fragment-bought username. Leave placeholders in snippets (as `communities.md` already says) and tell users the premium logos in their footer will show as plain emoji.
- **No polls, quizzes, message effects, `protect_content` or paid broadcast** for now. They are rarely used, perform worst, only work in private chats, hurt forwarding, or cost Stars, in that order.
- **No callback buttons or reaction-counter buttons (ControllerBot style)** until a webhook exists. Same for native reaction counts (`message_reaction_count`).
- **No auto-delete timers.** Deletion only works within 48 hours, and it is a niche promo trick.
- **Don't add options to only one of the two send paths.** Dedupe first (§0).

## Sources

- Telegram Bot API 10.5: https://core.telegram.org/bots/api (Formatting options, sendMessage, sendPhoto, sendMediaGroup, pinChatMessage, editMessageText, deleteMessage, sendPoll, LinkPreviewOptions, InlineKeyboardButton, ReplyParameters, ChatAdministratorRights, Update.message_reaction_count, ChatFullInfo.linked_chat_id)
- Deep-link admin rights: https://core.telegram.org/api/links
- Channel statistics (MTProto, admins of large channels): https://core.telegram.org/api/stats
- Postmypost Telegram help: https://help.postmypost.io/docs/channels/telegram/
- SMMplanner on Telegram autoposting: https://smmplanner.com/blog/avtopostingh-v-tielieghramie-boty-siervisy-vozmozhnosti/
- ControllerBot (third-party): https://medium.com/invitemember/7-bots-every-telegram-channel-owner-should-know-about-20001668dfdb, https://metricgram.com/compare/metricgram-vs-controller-bot
- TGStat / Telemetr overview (third-party): https://postmypost.io/resources/kak-sobrat-statistiku-telegram-tgstat-boty-i-postmypost
- Internal: `docs/research/telegram/communities.md`, `creators-experts.md`, `startups-founders.md`, `docs/research/competitors.md`, `docs/research/product/marketing-loop.md`
