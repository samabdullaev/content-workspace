-- Telegram bot hub (docs/research/product/features-collaboration.md §2.2, §2.6;
-- features-ai-writing.md #4; features-scheduling.md #2):
--   1. account linking (telegram_links + one-time telegram_link_codes)
--   2. notification outbox filled by a trigger on content_items, sent by /api/cron/notify
--   3. Approve-from-Telegram as one atomic, membership-checked function
--   4. pg_cron job calling /api/cron/notify every minute
-- Additive only.

-- ---------- 1. account linking ----------
create table public.telegram_links (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- In a private chat the chat id equals the Telegram user id, so one column serves both.
  -- No username or phone number is stored.
  tg_user_id bigint not null unique,
  enabled boolean not null default true,
  notify_reminders boolean not null default true,
  linked_at timestamptz not null default now()
);

create table public.telegram_link_codes (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'), -- sha256 of the /start parameter
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index telegram_link_codes_user_idx on public.telegram_link_codes (user_id);

alter table public.telegram_links enable row level security;
alter table public.telegram_link_codes enable row level security;

-- Users see and remove (Disconnect) only their own link. Inserts/updates: server only (secret key).
create policy telegram_links_own_select on public.telegram_links for select to authenticated
  using (user_id = (select auth.uid()));
create policy telegram_links_own_delete on public.telegram_links for delete to authenticated
  using (user_id = (select auth.uid()));
-- telegram_link_codes: no policies at all, server only.

-- Redeem a one-time code: atomic, single use, unexpired. A Telegram account can be linked to
-- one Postbrain user at a time, so linking it again moves it.
create function public.telegram_redeem_link_code(p_code_hash text, p_tg_user_id bigint) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
begin
  update public.telegram_link_codes
     set used_at = now()
   where code_hash = p_code_hash and used_at is null and expires_at > now()
  returning user_id into v_user;
  if v_user is null then
    return null;
  end if;
  delete from public.telegram_links where tg_user_id = p_tg_user_id and user_id <> v_user;
  insert into public.telegram_links (user_id, tg_user_id)
  values (v_user, p_tg_user_id)
  on conflict (user_id) do update set tg_user_id = excluded.tg_user_id, enabled = true, linked_at = now();
  -- Other unused codes of this user are no longer needed.
  delete from public.telegram_link_codes where user_id = v_user and used_at is null;
  return v_user;
end;
$$;
revoke all on function public.telegram_redeem_link_code(text, bigint) from public, anon, authenticated;
grant execute on function public.telegram_redeem_link_code(text, bigint) to service_role;

-- ---------- 2. notification outbox ----------
create type public.notification_kind as enum (
  'review_requested', 'approved', 'published', 'publish_failed', 'review_digest'
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid,
  kind public.notification_kind not null,
  -- Event-time facts only (who acted, the failure reason, the digest day). Post text, titles and
  -- names are read at send time, so the outbox never copies draft content.
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts integer not null default 0,
  sent_at timestamptz,          -- delivered
  error text check (char_length(error) <= 500), -- set when it won't be delivered (skipped or gave up)
  constraint notifications_item_same_project_fkey
    foreign key (item_id, project_id) references public.content_items (id, project_id) on delete cascade
);
create index notifications_pending_idx on public.notifications (created_at) where sent_at is null and error is null;
create index notifications_user_idx on public.notifications (user_id, created_at desc);
-- At most one pending message per user, post and event.
create unique index notifications_pending_once on public.notifications (user_id, item_id, kind)
  where sent_at is null and error is null and item_id is not null;
-- At most one review digest per user, brand and day.
create unique index notifications_digest_once on public.notifications (user_id, project_id, (payload ->> 'day'))
  where kind = 'review_digest';

alter table public.notifications enable row level security;
create policy notifications_own_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
-- No write policies: the trigger and the cron (secret key) write.

-- Who acted: the signed-in user, or the Telegram approver set by telegram_approve_item().
create function public.notification_actor() returns uuid
language sql stable set search_path = '' as $$
  select coalesce((select auth.uid()), nullif(current_setting('postbrain.actor', true), '')::uuid);
$$;

create function public.enqueue_item_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := public.notification_actor();
  v_kind public.notification_kind;
  v_payload jsonb := jsonb_build_object('actor_id', v_actor);
begin
  if new.status = 'in_review' and old.status in ('idea', 'drafting') then
    -- Sent for review: everyone on the brand who can approve (any member), except the sender.
    insert into public.notifications (user_id, project_id, item_id, kind, payload)
    select m.user_id, new.project_id, new.id, 'review_requested', v_payload
      from public.project_members m
      join public.telegram_links l on l.user_id = m.user_id and l.enabled
     where m.project_id = new.project_id and m.user_id is distinct from v_actor
    on conflict do nothing;
    return new;
  end if;

  if new.status = 'approved' and old.status = 'in_review' then
    v_kind := 'approved';
  elsif new.status = 'published' and old.status <> 'published' then
    v_kind := 'published';
  elsif new.publish_error is not null and new.publish_error is distinct from old.publish_error then
    v_kind := 'publish_failed';
    v_payload := v_payload || jsonb_build_object('error', new.publish_error);
  else
    return new;
  end if;

  -- Approved / published / failed: the author, the assignee, and the brand's owners and editors,
  -- as long as they are still members. Never the person who acted.
  insert into public.notifications (user_id, project_id, item_id, kind, payload)
  select m.user_id, new.project_id, new.id, v_kind, v_payload
    from public.project_members m
    join public.telegram_links l on l.user_id = m.user_id and l.enabled
   where m.project_id = new.project_id
     and m.user_id is distinct from v_actor
     and (m.role in ('owner', 'editor') or m.user_id = new.created_by or m.user_id = new.assignee_id)
  on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.enqueue_item_notifications() from public, anon, authenticated;

create trigger content_items_notify after update of status, publish_error on public.content_items
  for each row execute function public.enqueue_item_notifications();

-- Daily review digest (§2.6): one row per linked owner/reviewer per brand with posts in review.
-- Called by /api/cron/notify outside quiet hours; the unique index makes it once a day.
create function public.enqueue_review_digests(p_day date) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  insert into public.notifications (user_id, project_id, kind, payload)
  select distinct m.user_id, m.project_id, 'review_digest'::public.notification_kind, jsonb_build_object('day', p_day)
    from public.project_members m
    join public.telegram_links l on l.user_id = m.user_id and l.enabled and l.notify_reminders
   where m.role in ('owner', 'reviewer')
     and exists (select 1 from public.content_items i where i.project_id = m.project_id and i.status = 'in_review')
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.enqueue_review_digests(date) from public, anon, authenticated;
grant execute on function public.enqueue_review_digests(date) to service_role;

-- ---------- 3. approve from Telegram ----------
-- Re-checks membership and state inside one transaction, then approves. Any member may approve
-- (same as the app: reviewers approve, owners/editors too). Returns the outcome.
create function public.telegram_approve_item(p_item_id uuid, p_user_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_project uuid;
  v_status public.item_status;
begin
  select project_id, status into v_project, v_status
    from public.content_items where id = p_item_id
    for update;
  if v_project is null then
    return 'not_found';
  end if;
  if not exists (select 1 from public.project_members where project_id = v_project and user_id = p_user_id) then
    return 'not_member';
  end if;
  if v_status <> 'in_review' then
    return 'not_in_review';
  end if;
  perform set_config('postbrain.actor', p_user_id::text, true);
  update public.content_items set status = 'approved' where id = p_item_id;
  perform set_config('postbrain.actor', '', true);
  return 'approved';
end;
$$;
revoke all on function public.telegram_approve_item(uuid, uuid) from public, anon, authenticated;
grant execute on function public.telegram_approve_item(uuid, uuid) to service_role;

-- ---------- 4. cron ----------
-- Every minute, ask the app to send pending notifications. Same Vault pattern as publish_cron;
-- reuses publish_cron_secret (= CRON_SECRET). The URL is not secret; it is stored once here.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'notify_cron_url') then
    perform vault.create_secret('https://postbrain-app.vercel.app/api/cron/notify', 'notify_cron_url');
  end if;
end;
$$;

create function public.trigger_notify_cron() returns void
language plpgsql security definer set search_path = '' as $$
declare
  endpoint text;
  secret text;
begin
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'notify_cron_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'publish_cron_secret';
  if endpoint is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := endpoint,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;
revoke all on function public.trigger_notify_cron() from public, anon, authenticated;

select cron.schedule('postbrain-notify', '* * * * *', 'select public.trigger_notify_cron()');
