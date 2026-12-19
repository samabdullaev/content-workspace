# Collaboration and approval features: research and build specs

Written Sat 19 Dec 2026, about 06:00 Tashkent. Freeze is Sun 20 Dec, 14:00.
Scope: inviting teammates, client review without an account, comments, approval stages, history, notifications (email, in-app, Telegram), reminders, client portals, white-label.
Our user is a founder running 1–3 brands. Some have one teammate or an SMM freelancer, and some send posts to a client or co-founder for sign-off. We are not building an agency tool (`decisions.md` 21:15; `marketing-loop.md` §"what not to build": "one reviewer role is enough").

## 0. What Postbrain has today (checked in code)

| Area | State | Where |
|---|---|---|
| Roles | `member_role` enum: `owner`, `editor`, `reviewer`. Owner is set by trigger when the project is created | `supabase/migrations/20261218183804_init.sql` (`handle_new_project`, `is_project_member`, `can_edit_project`, `is_project_owner`) |
| Reviewer limits in the DB | Reviewers can change only `status`, and only between `drafting` / `in_review` / `approved` | `20261218184424_harden_rls.sql` (`guard_content_item_update`) |
| Publish guard | Users can schedule only from `approved`. Only server code (no `auth.uid()`) can set `published` or the publish fields | `20261218213000_publish_workflow_guard.sql`, `20261219100000_editor_rule_item_publish_error.sql` |
| Approve / send back | Editor: `moveStatus` with an allow-list (`idea|drafting → in_review|approved`, `in_review → approved|drafting`, `approved → drafting|in_review`). Home: `approveItem`, `unapproveItem`, `sendBackItem` with a stale-state check (`.eq("status", from)`) | `src/app/(app)/projects/[projectId]/items/[itemId]/actions.ts` (~l.200), `.../home/actions.ts` |
| Review queue on Home | `review` and `ready` buckets | `.../home/data.ts` l.126–127 |
| Team list | Owner can switch a member between editor and reviewer, or remove them. "Invites are coming soon." | `.../settings/settings-view.tsx` l.551, `.../settings/actions.ts` (`setMemberRole`, `removeMember`) |
| Invites | **No**: no table, no flow. `members_insert` RLS exists (owner only), but nothing calls it | — |
| Comments | **No**. Spec'd as Should (`mvp-spec.md` item 15, `comments` table l.132) | — |
| Notifications | **No** email provider (Supabase's mailer is rate-limited, `decisions.md` 00:15). No webhook for the Telegram bot. `src/lib/telegram.ts` only sends to channels | `src/lib/telegram.ts`, `.env.example` |
| Activity / version history | **No**. `versions.tsx` holds per-channel *adaptations*, not revisions. `draft_options` keeps the 3 AI options | `.../items/[itemId]/versions.tsx` |
| Scheduler | pg_cron calls `/api/cron/publish` every minute through Vault secrets. Reminders can reuse this pattern | `20261218211500_publish_cron.sql` |

Two existing issues matter for this work:
1. **`members_update` lets an owner promote anyone to `owner`.** Only the app blocks it (`setMemberRole` comment). Fix this in the DB before invites go live (see §2.1).
2. **Every server path that uses the secret key skips both guards**, because the guards return early when `auth.uid()` is null. Any no-login review link must therefore check the allowed transition in its own server code (§2.3).

---

## 1. Feature by feature

### 1.1 Invite teammates by link or email, with a role
- **Planable**: you invite a client as a free *Approver* with Client membership. Required approval is on Pro and up ([help](https://help.planable.io/hc/en-us/articles/22581435847324-How-to-get-Client-Approval-for-content-in-Planable)).
- **Later**: four roles (Owner, Reviewer, Member, Member Restricted). Invitees default to Member ([help](https://help.later.com/hc/en-us/articles/40954654500375-Team-Collaboration-and-Content-Approvals)).
- **Sprout Social**: per-user publishing permissions: "Needs approval", "Can approve" ([release](https://sproutsocial.com/insights/release/september-15-2015)).
- **Why it matters:** this is the entry point to every other collaboration feature. Without it, the reviewer role can't be used.
- **Postbrain: partial.** The roles and the team UI exist. Creating an invite does not.

### 1.2 Client reviews without an account (share link)
- **Gain**: the approver gets an email with a one-time login link (expires after one use or 24 h). They see an approvals queue and can **Approve** or **Request changes** ([client view](https://help.gainapp.com/article/125-what-does-my-client-see-as-a-client), [access](https://help.gainapp.com/article/69-how-can-clients-access-the-system)).
- **ContentStudio**: a link covers the posts you select, with an optional password and toggles for *Allow comments* and *Allow approve/reject*. The reviewer gives a name and email to act. Links can be disabled or deleted ([docs](https://docs.contentstudio.io/article/957-share-posts-for-approval-with-a-public-link)).
- **Later**: review links last **7 days** with no password. The reviewer types a name and can comment (500 chars). Only accounts with the Reviewer role can approve ([help](https://help.later.com/hc/en-us/articles/40954654500375-Team-Collaboration-and-Content-Approvals)).
- **Planable**: guest view links (a calendar, feed, grid, a filtered view or one post) can be view-only or allow feedback. Guests add a name. Approving still needs an account ([guest links](https://planable.io/blog/guest-view-links/), [approval help](https://help.planable.io/hc/en-us/articles/22581435847324-How-to-get-Client-Approval-for-content-in-Planable)).
- **Sprout Social**: up to 3 external approvers by email, and Link Sharing must be on ([article](https://support.sproutsocial.com/hc/en-us/articles/9385327882125); summary from a search, the page returned 403).
- **Frame.io**: review links can have a passphrase, an **expiry date**, and toggles for comments, downloads and approvals. The API exposes `allow_approvals` and `expires_at` ([help](https://help.frame.io/en/articles/414306-sharing-your-files-as-a-review-page), [API](https://next.developer.frame.io/platform/v2/api-reference/review-links/review-link-delete)).
- **GoHighLevel**: magic-link external approval ([changelog](https://ideas.gohighlevel.com/changelog/social-planner-share-approve-posts-via-magic-links)). PostAxis (a local competitor) also has "client approval links" (`marketing-loop.md` l.49).
- **Why it matters:** the client or co-founder will not sign up just to say "ok". This is the most common feedback in this category.
- **Postbrain: no.**

### 1.3 Comments and @mentions on a post
- **Planable**: a feedback panel next to the post. Resolved comments are hidden but kept. @name notifies the person by email and in-app. Internal comments are hidden from client members ([guide](https://planable.io/guides/collaboration-in-planable/), [feedback](https://help.planable.io/hc/en-us/articles/28044083745948-Leaving-feedback)).
- **Loomly**: comments can be public or private to the team ([help](https://intercom.help/loomly/en/articles/3147148-how-to-collaborate-in-loomly)).
- **Hootsuite**: internal comments in the publishing flow ([what's new](https://www.hootsuite.com/whats-new/internal-comments-now-in-hootsuite-publishing-journey)).
- **Notion / Figma**: reply and resolve from the inbox. Figma emails file owners about every comment by default, and users complain about the noise ([Notion](https://www.notion.com/help/comments-mentions-and-reminders), [Figma](https://help.figma.com/hc/en-us/articles/360041547813)).
- **Why it matters:** without comments, "send back" carries no reason, so feedback ends up in a Telegram DM and is lost.
- **Postbrain: no.**

### 1.4 Suggested edits
- **Planable** Suggestions: a reviewer proposes replacement text, and an editor accepts or rejects it, which updates the post ([help](https://help.planable.io/hc/en-us/articles/21799103758108)). Notion has "suggest edits" ([help](https://www.notion.com/help/comments-mentions-and-reminders)).
- **Why it matters:** clients fix typos themselves.
- **Postbrain: no.** It's interesting because Postbrain's edit→rule loop (`learnFromEdit`) could learn from accepted suggestions. Still, it's L effort and a later item.

### 1.5 Approval stages
- **Planable**: None / Optional / Required / Multi-level (up to 10 levels, Enterprise only) ([help](https://help.planable.io/hc/articles/21715462785180), [guide](https://planable.io/guides/content-approvals-in-planable/)).
- **Loomly**: Original (6 states) / Lite / Zero / Custom workflows ([help](https://intercom.help/loomly/en/articles/3147148-how-to-collaborate-in-loomly)).
- **Sprout**: named workflows. Approvers get email and in-app notices ([help](https://support.sproutsocial.com/hc/en-us/articles/205974715)).
- **Hootsuite**: per-post approvers, plus *recording an external approval* (e.g. "client said yes on WhatsApp") in the approval history ([per-post](https://www.hootsuite.com/whats-new/assign-an-approver-on-a-post-by-post-basis), [external](https://www.hootsuite.com/whats-new/document-external-approvals)).
- **Postbrain: yes, single stage.** `in_review → approved` is enforced by the DB. That is the right depth. The Hootsuite idea of recording an off-platform approval is cheap and fits Uzbekistan, where clients approve in Telegram chats.

### 1.6 Activity and version history
- **Sprout**: Approval Activity shows edits, internal comments and the current step ([help](https://support.sproutsocial.com/hc/en-us/articles/205974715)).
- **Later**: the activity log shows comments with submission and approval timestamps ([help](https://help.later.com/hc/en-us/articles/40954654500375-Team-Collaboration-and-Content-Approvals)).
- **Hootsuite**: bypassed and external approvals are recorded and exportable ([what's new](https://www.hootsuite.com/whats-new/document-external-approvals)).
- **Frame.io**: version stacks, and reviewers may see all versions or only the latest ([help](https://help.frame.io/en/articles/414306-sharing-your-files-as-a-review-page)).
- **Why it matters:** it answers "who approved this, and was it this text?" That's the accountability question a client asks after a bad post.
- **Postbrain: no.**

### 1.7 Notifications: in-app inbox, email, chat
- **Linear**: the inbox is the hub. Email is a delayed digest, sent only if the inbox item is unread. Slack is real time ([notifications](https://linear.app/docs/notifications), [inbox](https://linear.app/docs/inbox)).
- **Notion**: inbox with a badge. You get email only if Notion isn't open ([help](https://www.notion.com/help/updates-and-notifications)).
- **Later**: email only when approval is requested or granted. The notification center is on the Scale plan only ([help](https://help.later.com/hc/en-us/articles/40954654500375-Team-Collaboration-and-Content-Approvals)).
- **Telegram**: deep link `t.me/<bot>?start=<param>`, where the param is up to 64 chars of `A-Za-z0-9_-`. Telegram names linking an account to another platform as a use case ([Bot features](https://core.telegram.org/bots/features#deep-linking)). The webhook `secret_token` (1–256 chars) arrives in the `X-Telegram-Bot-Api-Secret-Token` header. The body itself is not signed ([setWebhook](https://core.telegram.org/bots/api#setwebhook), [Hookdeck](https://hookdeck.com/webhooks/platforms/guide-to-telegram-webhooks-features-and-best-practices)).
- **Why it matters:** in Uzbekistan, work happens in Telegram. Email open rates are low and we have no mailer. A Telegram message with an **Approve** button is better than anything a Western tool offers here.
- **Postbrain: no.**

### 1.8 Reminders for pending approvals
- **Gain**: reminders at 6, 12, 24, 48 and 72 h, each with a fresh login link ([guide](https://blog.gainapp.com/guide-gain-notifications-approvers/)). Approvers can turn them off, but not the first notification ([help](https://help.gainapp.com/article/149-is-there-a-way-to-turn-off-the-automatic-email-reminders-sent-to-clients)).
- **Planable**: one reminder 48 h after the approval request, only if the post is still unapproved and was scheduled at least 2 days ahead. Off by default ([help](https://help.planable.io/hc/en-us/articles/27486527769500)).
- **SocialPilot**: pending-approval reminders ([update](https://www.socialpilot.co/product-update/pending-approvals-reminder)).
- **Postbrain: no.** The pg_cron pattern exists.

### 1.9 Client portals and white-label
- Gain's "Go to Workspace" is effectively a client portal: a calendar of approved, scheduled and published posts ([client view](https://help.gainapp.com/article/125-what-does-my-client-see-as-a-client)). Planable has one workspace per client ([help](https://help.planable.io/hc/en-us/articles/21715390472348-Setting-up-accounts-for-multiple-clients)).
- Agencies are the ones who value this. **Postbrain: no, and it shouldn't** (see §3).

---

## 2. Top 6 for Postbrain (ranked)

The ranking follows three things: what unblocks the team plan ($29 "teammates, approvals", `src/lib/pricing.ts`), what is distinctive in Tashkent, and what fits before the freeze. Items 1–3 together make a demo: "invite your freelancer, client approves from Telegram".

### 2.1 Invite links with a role (S–M) — #1

**User value:** "Add my SMM freelancer as editor" or "add my co-founder as reviewer" in 20 seconds. The link is shared over Telegram, so no email service is needed.

**Spec:**
- Settings → Team replaces "Invites are coming soon" with **Invite** (owner only). A dialog asks for the role (Editor or Reviewer, as SelectField with the existing `ROLE_HINTS`) and an expiry (24 h / 7 days, default 7). It generates the link once and offers **Copy** and **Share to Telegram** (`https://t.me/share/url?url=…`). After that, the raw link is never shown again: "Lost it? Revoke and create a new one."
- The pending invites list shows role, created, expires and **Revoke**. Nothing on it can reveal the token.
- `/invite/[token]`: signed-out visitors go to sign up / log in with `?next=` (the login redirect already accepts only same-origin paths). Signed in, the page shows "Join **UzTech** as Reviewer" and a **Join** button. The join is a POST, never a GET, so link previews in Telegram can't accept it.
- If the user is already a member, the page says so and doesn't change the role (no downgrade or upgrade through a link).

**Schema** (new migration):
```sql
create extension if not exists pgcrypto with schema extensions;

create table public.project_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  role public.member_role not null check (role in ('editor', 'reviewer')),
  token_hash text not null unique,              -- sha256 hex of a 32-byte random token; raw token never stored
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at <= created_at + interval '14 days'),
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index project_invites_project_idx on public.project_invites (project_id) where accepted_at is null and revoked_at is null;
alter table public.project_invites enable row level security;
-- Owners list/revoke; column-level: never grant select on token_hash to authenticated.
create policy invites_owner_select on public.project_invites for select to authenticated using (public.is_project_owner(project_id));
create policy invites_owner_update on public.project_invites for update to authenticated
  using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id));
revoke select (token_hash) on public.project_invites from authenticated, anon;
```
- **Creation** happens in a server action. It checks `role === 'owner'`, generates `crypto.randomBytes(32).toString('base64url')`, and inserts only the sha256 hash with the admin client. `created_by` comes from the verified session, or the client insert path goes through the existing `lock_created_by` trigger.
- **Acceptance** is `accept_invite(p_token text) returns uuid`, `security definer`, `search_path = ''`, executable by `authenticated` only:
  1. Hash the token with `extensions.digest(p_token, 'sha256')`.
  2. Run `update … set accepted_by = auth.uid(), accepted_at = now() where token_hash = … and accepted_at is null and revoked_at is null and expires_at > now() returning project_id, role`. This makes the invite single-use without a race.
  3. `insert into project_members … on conflict do nothing`.
  4. Return `project_id`. On any failure, return the same generic error ("This invite is invalid or expired"), so the response can't be used to probe for tokens.
- **Fix the owner escalation at the same time:** add a trigger on `project_members` that rejects `new.role = 'owner'` on insert or update unless `auth.uid()` is null (server code). Ownership stays where `handle_new_project` put it.
- Email invites come later, once a mailer (e.g. Resend) exists. The table doesn't change; an email is just another way to deliver the same link. Don't store invitee emails now (that's PII with no use yet).

**Risks:** links get forwarded in group chats. Single use and expiry make this low impact, and the owner sees who joined and can remove them. Don't extend `profiles_select`: a new member sees co-members' `full_name` only, which is acceptable.

### 2.2 Telegram notifications through @postbrain_bot (M) — #2

**User value:** "Saydly post waiting for your review" arrives where the founder already lives, with **Approve** / **Open** buttons. Western tools rely on email and Slack. This is the local edge, and it also covers reminders (§2.6).

**Spec:**
- Settings → a new **Notifications** section (per user, not per brand). **Connect Telegram** opens `https://t.me/postbrain_bot?start=<code>`, where the code is 32 base64url chars (fits the 64-char limit), single use and valid for 10 minutes. The bot replies "Connected to Postbrain as Sam. You'll get review requests here. /stop to turn off." The settings page shows "Connected" and **Disconnect**.
- Events, sent only to members of that brand other than the person who acted:
  - **Sent for review** → reviewers and the owner.
  - **Approved** and **Changes requested** (with the comment, §2.4) → the post's `created_by` and `assignee_id`.
  - **Publish failed** (`publish_error` set by cron) → owner and editors.
  - **Mention** in a comment → the mentioned person.
- Message format: brand name, post title, the first 200 chars, and planned date in brand time (`src/lib/dates.ts`). Buttons: **Open in Postbrain** (URL button) and, for reviewers on "sent for review", **Approve** (callback).
- Callback handling: look up `telegram_links` by `callback_query.from.id`. Then re-check membership and role in the DB (`project_members`). Then run the same transition as `approveItem`, in server code, conditioned on `status = 'in_review'`. The bot edits the message to "Approved by Sam ✓". **Request changes** is a URL button into the app, because feedback needs typing.
- `/stop` sets `enabled = false`. If the user blocks the bot, Telegram returns 403 on send; set `enabled = false` then, and log nothing else.

**Schema:**
```sql
create table public.telegram_links (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tg_user_id bigint not null unique,            -- private chat id == user id; no username/phone stored
  enabled boolean not null default true,
  linked_at timestamptz not null default now()
);
create table public.telegram_link_codes (
  code_hash text primary key,                   -- sha256 of the /start parameter
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at timestamptz
);
alter table public.telegram_links enable row level security;
alter table public.telegram_link_codes enable row level security;
create policy tg_links_own_select on public.telegram_links for select to authenticated using (user_id = (select auth.uid()));
create policy tg_links_own_delete on public.telegram_links for delete to authenticated using (user_id = (select auth.uid()));
-- No insert/update policies: only the webhook (secret key) writes. telegram_link_codes: no policies at all (server only).
```
- New route `src/app/api/telegram/webhook/route.ts` (`admin.ts` already anticipates "Telegram webhooks"):
  - Call `setWebhook` with `secret_token = TELEGRAM_WEBHOOK_SECRET` (new env var). Compare the header in constant time and return 401 if it's wrong.
  - Accept `/start <code>` only when `chat.type === 'private'`.
  - Nothing uses `getUpdates` today, so switching the bot to a webhook breaks nothing.
- Sending goes through a `notify(event)` helper. It runs in the same server actions that change status, after the DB update succeeds. Use `after()` so the UI never waits on Telegram.
- **Privacy:** messages contain draft text. Send only to linked members of that project, re-checking membership at send time (people get removed).

**Risks:** the bot token is shared with channel publishing, so a webhook bug can't break publishing, but a spam loop could rate-limit the bot. Send at most one message per user per post per event. Callback approval is the highest-risk path, so give it a test against a removed member and against a reviewer of another brand.

### 2.3 Client review link: no account, one post or one period (M) — #3

**User value:** "Send the client this link; they tap Approve." This covers founders who have a client, a co-founder or an investor relations person who will never sign up.

**Spec:**
- **Share for review** on the editor (one post) and on Plan (a date range, max 31 days, optional channel). Options:
  - can comment (default on)
  - can approve (default on)
  - expires in 3 / 7 / 14 days (default 7, Later uses 7)
- The link is shown once, with Copy and Share to Telegram. Settings → Team lists active links with scope, created, last used and **Revoke**.
- `/r/[token]` is a public page with `noindex`, no app chrome and a small "Made with Postbrain" footer:
  - It shows a Telegram-bubble preview (reuse `telegram-bubble.tsx`) and a platform preview for posts in scope that are in `in_review` or `approved`, with the planned date.
  - It never shows: other posts, the brand brain, rules, rubric names, internal comments, member names or emails, AI options, or metrics.
  - Acting asks for a name once (kept in localStorage, as ContentStudio does). The choices are **Approve** or **Request changes** (a comment is required).
- Posts edited after a guest approved them drop back to review automatically (see §2.5 snapshot), so the client approved exactly what goes out.

**Schema:**
```sql
create table public.review_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  token_hash text not null unique,
  item_id uuid,                                  -- either one post…
  period_start date, period_end date,            -- …or a period (+ optional channel)
  channel_id uuid,
  can_comment boolean not null default true,
  can_approve boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at <= created_at + interval '30 days'),
  revoked_at timestamptz,
  last_used_at timestamptz,
  constraint review_links_scope check (
    (item_id is not null and period_start is null and period_end is null)
    or (item_id is null and period_start is not null and period_end >= period_start and period_end - period_start <= 31)),
  constraint review_links_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade,
  constraint review_links_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete cascade
);
alter table public.review_links enable row level security;
create policy review_links_select on public.review_links for select to authenticated using (public.can_edit_project(project_id));
create policy review_links_update on public.review_links for update to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));
revoke select (token_hash) on public.review_links from authenticated, anon;
```
- **No anon RLS on any table.** The `/r/[token]` page and its actions run on the server with the admin client. Every request does the following:
  1. Hash the token and load the link, requiring `revoked_at is null and expires_at > now()`.
  2. Build the scope query from the link row only (`project_id`, plus `item_id` or the period/channel, plus `status in ('in_review','approved')`, `is_suggestion = false`).
  3. For an action, check that the `item_id` from the form is inside that scope (`select … where id = $1 and <scope>`).
  4. Run only `in_review → approved` or `in_review → drafting`, with `.eq('status','in_review')`. The DB guards return early for secret-key writes, so this check is the only protection on this path.
- Select explicit columns (`title, body, planned_for, channel_id, platform_fields, status`) and never `*`.
- Rate-limit actions per link (e.g. 30/min) and cap the guest name at 60 chars and comments at 1000.

**Risks:** a forwarded link means a stranger can approve. Approve-capable links should expire in ≤7 days, and the activity log names the link (§2.5). The owner can turn off `can_approve` for "show my investor" links. Never put the token in analytics or logs. Strip it from the `Referer` with `Referrer-Policy: no-referrer` on `/r/*`.

### 2.4 Comments on a post, with "request changes" reasons (M) — #4

**User value:** feedback lives next to the post, not in a DM. "Send back" finally carries a why.

**Spec:**
- A **Comments** tab in the editor side rail (`side-rail.tsx`), oldest first, with Resolve. "Send back" on Home and in the editor opens a short required "What should change?" field that posts a comment with `kind = 'changes_requested'`.
- `@` opens a member picker: a mention is stored as `user_id`, never parsed from a name, and triggers the Telegram notify.
- Guest comments from §2.3 show as "Dilshod (client, via review link)".
- All comments are visible to members (no internal/external split in v1, because guests see none of them; see §3). Home rows show a comment count.

**Schema:**
```sql
create type public.comment_kind as enum ('comment', 'changes_requested', 'approved_note');
create table public.item_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  guest_name text check (char_length(guest_name) between 1 and 60),
  review_link_id uuid references public.review_links (id) on delete set null,
  kind public.comment_kind not null default 'comment',
  body text not null check (char_length(body) between 1 and 1000),
  mentions uuid[] not null default '{}',
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint item_comments_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade,
  constraint item_comments_author_or_guest check (guest_name is null or author_id is null)  -- a row is a member's or a guest's, never both
);
create index item_comments_item_idx on public.item_comments (item_id, created_at);
alter table public.item_comments enable row level security;
create policy comments_select on public.item_comments for select to authenticated using (public.is_project_member(project_id));
-- Any member (reviewers included) may comment, only as themselves, never as a guest.
create policy comments_insert on public.item_comments for insert to authenticated
  with check (public.is_project_member(project_id) and author_id = (select auth.uid()) and guest_name is null and review_link_id is null);
-- Resolve: author or editors; body is immutable (enforce with a trigger like lock_created_by).
create policy comments_update on public.item_comments for update to authenticated
  using (author_id = (select auth.uid()) or public.can_edit_project(project_id))
  with check (author_id = (select auth.uid()) or public.can_edit_project(project_id));
create policy comments_delete on public.item_comments for delete to authenticated using (author_id = (select auth.uid()));
-- Plus a before-update trigger that keeps body, author_id, item_id and kind unchanged (only resolved_at may change).
```
- Validate `mentions` on the server: every id must be in `project_members` for this project. Otherwise a mention could notify, and reveal the post to, a stranger who has a Telegram link.

**Risks:** scope creep into threads and reactions. Keep v1 flat.

### 2.5 Activity log and approved-text snapshot (S–M) — #5

**User value:** the post shows "Sent for review by Aziz · Approved by Dilshod (client link) · Scheduled · Published". If the text changes after approval, the post goes back to review, so what was approved is what goes out.

**Spec:**
- An **Activity** list in the editor side rail, mixed with comments by time. Home's review rows show "waiting 2 days".
- **Mark approved externally** (editor/owner): approve with a required note ("Client OK'd in Telegram chat"), as Hootsuite does. Kind `approved_external`.
- The editor's approved state shows "Approved text" and, if `body` differs, a diff and "Back to review".

**Schema:**
```sql
create table public.item_events (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  review_link_id uuid references public.review_links (id) on delete set null,
  guest_name text check (char_length(guest_name) <= 60),
  from_status public.item_status, to_status public.item_status,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  constraint item_events_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade
);
alter table public.item_events enable row level security;
create policy item_events_select on public.item_events for select to authenticated using (public.is_project_member(project_id));
-- No insert/update/delete policies: rows are written only by the trigger below (append-only).

alter table public.content_items add column approved_body text;  -- snapshot at the moment of approval
```
- An `after update of status` trigger (security definer, `search_path=''`) inserts `(actor_id = auth.uid(), from, to)` when `old.status <> new.status`. Server paths with no `auth.uid()` (guest link, Telegram callback, cron) pass the guest identity through `set_config('postbrain.actor', …, true)` in the same transaction, or insert their own event row with the admin client.
- A `before update` trigger sets `approved_body = new.body` on `→ approved`. If `status = 'approved'` and the body changes, it sets `status = 'in_review'`. This is one place for the rule, not repeated in each action.
- Check the interaction with the reviewer guard: reviewers can't change `body`, so they can't trigger the reset themselves.
- `published` events come from the cron route.

**Risks:** the auto-reset may surprise a solo founder who fixes a typo after approving. Let editors re-approve in one click, and show it as a toast ("Back in review because the text changed"). For solo brands with no reviewer, skip the reset entirely (check member count).

### 2.6 Pending-approval reminders + "Waiting on you" (S) — #6

**User value:** posts don't sit in review until their date passes.

**Spec:**
- A pg_cron job, hourly, calls `/api/cron/reminders` (same Vault and secret pattern as publish). It picks posts `in_review` for at least 24 h, or ones whose `planned_for`/`scheduled_at` falls within 24 h. Each reviewer and the owner with a Telegram link gets one digest per brand: "3 Saydly posts waiting · oldest 2 days", with an **Open review queue** button.
- At most 1 digest per user per brand per 24 h. Quiet hours are 22:00–08:00 brand time. Planable reminds once at 48 h; Gain's 6/12/24/48/72 h schedule is too pushy for a founder.
- In app, the **All brands** cards and the Home header show a "Waiting on you: N" chip, computed from `status = 'in_review'` and the viewer's role. It's a query, not a stored count.

**Schema:**
```sql
create table public.reminder_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('review_digest')),
  sent_at timestamptz not null default now(),
  primary key (user_id, project_id, kind, sent_at)
);
alter table public.reminder_log enable row level security;  -- no policies: server only
```
Add `notify_reminders boolean not null default true` to `telegram_links`.

**Risks:** cron runs on Vercel, so watch the function's time budget (batch sends, at most 30 messages/s per bot). A wrong time zone gives a 3 a.m. ping, so always use `src/lib/dates.ts`.

### Build order before the freeze
1. **2.1 invites** plus the owner-escalation fix.
2. **2.5** status trigger (events only, no reset).
3. **2.2** Telegram link and "sent for review" notification, with the Approve button.
4. **2.3** single-post review link.
5. **2.4** comments.
6. **2.6** reminders.

Run `npm run test:rls` after each migration. Add RLS tests that cover:
- a non-owner reading `token_hash`
- a reviewer inserting a comment as another user
- an anon select on every new table
- a removed member approving through a Telegram callback

---

## 3. What not to copy

- **Multi-level approval chains** (Planable's 10 levels, Loomly Custom workflows). A founder with one freelancer needs a single gate, which we already enforce in the DB. Extra levels add states the publish guard would have to understand.
- **An internal vs external comment split.** Guests never see member comments on `/r/*`, so the split only matters for client *accounts*, which we don't create. It's one less leak to get wrong.
- **Guest "accounts" or client seats.** Planable makes clients sign up as approvers. That is exactly the step our users' clients won't take. Use links plus Telegram.
- **Email-first notifications and aggressive reminder cadences** (Gain's five reminders, Figma emailing about every comment). We have no mailer, email isn't where Uzbek teams work, and noise teaches people to mute the bot.
- **Client portals and white-label / custom domains.** These are agency features for many clients and paid tiers. Our target user is the brand. A small "Made with Postbrain" footer on review pages also helps acquisition.
- **Suggested edits (for now).** It's high effort (diff and merge UI). Later, connect accepted suggestions to `learnFromEdit` as a rule source.
- **Shareable links that never expire, or that are unguessable but stored in plain text.** Store hashes only, cap expiry, and allow revocation.
- **Per-seat pricing.** Planable's per-workspace pricing with unlimited users ([pricing](https://planable.io/pricing/)) fits our "Team $29" better than Hootsuite's per-user pricing.
