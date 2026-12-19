-- AI agents & API (docs/api.md): personal API keys for the MCP server (/api/mcp) and per-brand webhooks.
-- Additive only.
--
-- API keys act as their user, limited by that user's memberships (owners/editors write, reviewers read)
-- and optionally by a brand list. The raw key ("pb_live_" + 32 random bytes, base64url) is returned once by
-- create_api_key() and never stored: only its sha256 (collab_token_hash, 20261219170000_collaboration.sql).
--
-- Webhooks: signed JSON POSTs to an https URL. Triggers write one webhook_deliveries row per matching
-- webhook (the outbox); /api/cron/webhooks sends them every minute with retries after 1, 5, 30 and
-- 120 minutes. The signing secret is returned once by create_webhook() and is never readable by users.

-- ---------- 1. API keys ----------
create type public.api_key_scope as enum ('read', 'write');

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- First characters of the key, shown in the list so people can tell keys apart.
  prefix text not null check (prefix ~ '^pb_live_[A-Za-z0-9_-]{4}$'),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  scope public.api_key_scope not null default 'read',
  -- null = every brand the user is a member of (now and later); otherwise only these brands.
  project_ids uuid[] check (project_ids is null or cardinality(project_ids) between 1 and 50),
  last_used_at timestamptz,
  revoked_at timestamptz,
  -- Per-key rate limit: requests in the current one-minute window (server-only).
  rate_window_start timestamptz not null default now(),
  rate_window_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index api_keys_user_idx on public.api_keys (user_id, created_at desc);

alter table public.api_keys enable row level security;
create policy api_keys_own_select on public.api_keys for select to authenticated
  using (user_id = (select auth.uid()));
-- Column privileges: the hash and the rate-limit counters are never readable; every write goes through
-- create_api_key() / revoke_api_key().
revoke all on public.api_keys from anon, authenticated;
grant select (id, user_id, name, prefix, scope, project_ids, last_used_at, revoked_at, created_at)
  on public.api_keys to authenticated;

-- Signed-in user creates a key; returns {id, key} with the raw key, once.
create function public.create_api_key(p_name text, p_scope public.api_key_scope, p_project_ids uuid[] default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_projects uuid[];
  v_key text;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 60 then
    raise exception 'name the key (1 to 60 characters)' using errcode = '22023';
  end if;
  if p_project_ids is not null then
    select array_agg(distinct p) into v_projects from unnest(p_project_ids) p;
    if v_projects is null then
      raise exception 'pick at least one brand' using errcode = '22023';
    end if;
    if exists (
      select 1 from unnest(v_projects) p
       where not exists (select 1 from public.project_members m where m.project_id = p and m.user_id = v_user)
    ) then
      raise exception 'you can only limit a key to your own brands' using errcode = '42501';
    end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('api_keys:' || v_user::text, 0));
  if (select count(*) from public.api_keys k where k.user_id = v_user and k.revoked_at is null) >= 10 then
    raise exception 'you have 10 active keys; revoke one first' using errcode = '54000';
  end if;
  v_key := 'pb_live_' || public.collab_token();
  insert into public.api_keys (user_id, name, prefix, key_hash, scope, project_ids)
  values (v_user, v_name, left(v_key, 12), public.collab_token_hash(v_key), p_scope, v_projects)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'key', v_key);
end;
$$;
revoke all on function public.create_api_key(text, public.api_key_scope, uuid[]) from public, anon;
grant execute on function public.create_api_key(text, public.api_key_scope, uuid[]) to authenticated;

create function public.revoke_api_key(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  update public.api_keys set revoked_at = now()
   where id = p_id and user_id = (select auth.uid()) and revoked_at is null;
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;
revoke all on function public.revoke_api_key(uuid) from public, anon;
grant execute on function public.revoke_api_key(uuid) to authenticated;

-- Server-only: the MCP route resolves a raw key. Returns no row for unknown or revoked keys.
-- Counts the request in a one-minute window and reports rate_limited past p_per_minute.
create function public.api_key_authenticate(p_key text, p_per_minute integer)
returns table (key_id uuid, user_id uuid, scope public.api_key_scope, project_ids uuid[], rate_limited boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if p_key is null or p_key !~ '^pb_live_[A-Za-z0-9_-]{43}$' then
    return;
  end if;
  return query
  with used as (
    update public.api_keys k
       set rate_window_start = case when k.rate_window_start < now() - interval '1 minute' then now() else k.rate_window_start end,
           rate_window_count = case when k.rate_window_start < now() - interval '1 minute' then 1 else k.rate_window_count + 1 end,
           last_used_at = now()
     where k.key_hash = public.collab_token_hash(p_key) and k.revoked_at is null
    returning k.id, k.user_id, k.scope, k.project_ids, k.rate_window_count
  )
  select u.id, u.user_id, u.scope, u.project_ids, u.rate_window_count > p_per_minute from used u;
end;
$$;
revoke all on function public.api_key_authenticate(text, integer) from public, anon, authenticated;
grant execute on function public.api_key_authenticate(text, integer) to service_role;

-- Server-only: the brands a key can reach right now, with what it may do there.
-- Membership is read live, so removing someone from a brand (or demoting them) applies to their keys at once.
create function public.api_key_brands(p_key_id uuid)
returns table (project_id uuid, name text, role public.member_role, can_write boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, m.role, (k.scope = 'write' and m.role in ('owner', 'editor'))
    from public.api_keys k
    join public.project_members m on m.user_id = k.user_id
    join public.projects p on p.id = m.project_id
   where k.id = p_key_id and k.revoked_at is null
     and (k.project_ids is null or m.project_id = any (k.project_ids))
   order by p.created_at;
$$;
revoke all on function public.api_key_brands(uuid) from public, anon, authenticated;
grant execute on function public.api_key_brands(uuid) to service_role;

-- ---------- 2. webhooks ----------
-- 'ping' is the "Send test event" delivery; it can't be subscribed to.
create type public.webhook_event as enum (
  'post.published', 'post.failed', 'review.approved', 'review.changes_requested', 'autopilot.ready', 'ping'
);
create type public.webhook_delivery_status as enum ('pending', 'delivered', 'failed');

create table public.webhooks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  -- https only; the app also checks port 443 and resolves DNS to refuse private addresses, at creation
  -- and again before every send (src/lib/webhooks/ssrf.ts).
  url text not null check (char_length(url) <= 2000 and url ~ '^https://[^\s/?#@]+(/[^\s]*)?$'),
  events public.webhook_event[] not null
    check (cardinality(events) between 1 and 5 and not ('ping' = any (events))),
  secret text not null check (secret ~ '^whsec_[A-Za-z0-9_-]{43}$'),
  active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index webhooks_project_idx on public.webhooks (project_id);

alter table public.webhooks enable row level security;
-- Owners and editors manage a brand's webhooks; reviewers don't see them.
create policy webhooks_select on public.webhooks for select to authenticated
  using (public.can_edit_project(project_id));
create policy webhooks_update on public.webhooks for update to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));
create policy webhooks_delete on public.webhooks for delete to authenticated
  using (public.can_edit_project(project_id));
-- The secret is never readable by users; active is the only column they can change.
revoke all on public.webhooks from anon, authenticated;
grant select (id, project_id, url, events, active, created_by, created_at) on public.webhooks to authenticated;
grant update (active) on public.webhooks to authenticated;
grant delete on public.webhooks to authenticated;

-- Owner/editor adds a webhook; returns {id, secret} with the signing secret, once.
create function public.create_webhook(p_project_id uuid, p_url text, p_events public.webhook_event[])
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_secret text := 'whsec_' || public.collab_token();
  v_id uuid;
begin
  if (select auth.uid()) is null or not public.can_edit_project(p_project_id) then
    raise exception 'only owners and editors can add webhooks' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('webhooks:' || p_project_id::text, 0));
  if (select count(*) from public.webhooks w where w.project_id = p_project_id) >= 5 then
    raise exception 'a brand can have up to 5 webhooks' using errcode = '54000';
  end if;
  insert into public.webhooks (project_id, url, events, secret, created_by)
  values (p_project_id, btrim(p_url), (select array_agg(distinct e) from unnest(p_events) e), v_secret, (select auth.uid()))
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'secret', v_secret);
end;
$$;
revoke all on function public.create_webhook(uuid, text, public.webhook_event[]) from public, anon;
grant execute on function public.create_webhook(uuid, text, public.webhook_event[]) to authenticated;

-- ---------- 3. delivery outbox ----------
create table public.webhook_deliveries (
  id bigint generated always as identity primary key,
  -- Stable across retries: receivers dedupe on it (payload "id").
  event_id uuid not null default gen_random_uuid(),
  webhook_id uuid not null references public.webhooks (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  event public.webhook_event not null,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 20000),
  -- Optional: the same logical event is queued once per webhook (e.g. autopilot.ready once a week).
  dedupe_key text check (char_length(dedupe_key) <= 200),
  status public.webhook_delivery_status not null default 'pending',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_status_code integer,
  last_error text check (char_length(last_error) <= 300),
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (webhook_id, dedupe_key)
);
create index webhook_deliveries_due_idx on public.webhook_deliveries (next_attempt_at) where status = 'pending';
create index webhook_deliveries_webhook_idx on public.webhook_deliveries (webhook_id, created_at desc);

alter table public.webhook_deliveries enable row level security;
create policy webhook_deliveries_select on public.webhook_deliveries for select to authenticated
  using (public.can_edit_project(project_id));
-- Rows are written only by the triggers below and by server code.
revoke insert, update, delete on public.webhook_deliveries from anon, authenticated;

-- One outbox row per active webhook of the brand that subscribed to the event.
create function public.enqueue_webhook_event(p_project_id uuid, p_event public.webhook_event, p_data jsonb, p_dedupe text default null)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  insert into public.webhook_deliveries (webhook_id, project_id, event, data, dedupe_key)
  select w.id, p_project_id, p_event, p_data, p_dedupe
    from public.webhooks w
   where w.project_id = p_project_id and w.active and p_event = any (w.events)
  on conflict (webhook_id, dedupe_key) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.enqueue_webhook_event(uuid, public.webhook_event, jsonb, text) from public, anon, authenticated;

-- The post fields every webhook payload carries (no secrets, no chat ids).
create function public.webhook_post_json(p public.content_items) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id,
    'title', p.title,
    'status', p.status,
    'channel_id', p.channel_id,
    'planned_for', p.planned_for,
    'scheduled_at', p.scheduled_at,
    'published_at', p.published_at,
    'published_url', p.published_url
  );
$$;
revoke all on function public.webhook_post_json(public.content_items) from public, anon, authenticated;

-- post.published / post.failed
create function public.webhook_on_item_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and old.status is distinct from 'published' then
    perform public.enqueue_webhook_event(new.project_id, 'post.published', jsonb_build_object('post', public.webhook_post_json(new)));
  elsif new.publish_error is not null and new.publish_error is distinct from old.publish_error then
    perform public.enqueue_webhook_event(new.project_id, 'post.failed',
      jsonb_build_object('post', public.webhook_post_json(new), 'error', new.publish_error));
  end if;
  return new;
end;
$$;
revoke all on function public.webhook_on_item_change() from public, anon, authenticated;
create trigger content_items_webhooks after update of status, publish_error on public.content_items
  for each row execute function public.webhook_on_item_change();

-- review.approved (in review → approved) / review.changes_requested (a "changes requested" comment,
-- from the team or a client review link). Read from the activity log, so in-app and link reviews match.
create function public.webhook_on_item_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_item public.content_items;
  v_comment text;
  v_event public.webhook_event;
begin
  if new.kind = 'status_changed' and new.from_status = 'in_review' and new.to_status = 'approved' then
    v_event := 'review.approved';
  elsif new.kind = 'changes_requested' then
    v_event := 'review.changes_requested';
    select c.body into v_comment from public.item_comments c where c.id = new.comment_id;
  else
    return new;
  end if;
  select * into v_item from public.content_items where id = new.item_id;
  if not found then
    return new;
  end if;
  perform public.enqueue_webhook_event(new.project_id, v_event, jsonb_strip_nulls(jsonb_build_object(
    'post', public.webhook_post_json(v_item),
    'reviewer', case when new.guest_name is not null then jsonb_build_object('guest_name', new.guest_name)
                     else jsonb_build_object('user_id', new.actor_id) end,
    'via_review_link', new.review_link_id is not null,
    'comment', left(v_comment, 2000)
  )));
  return new;
end;
$$;
revoke all on function public.webhook_on_item_event() from public, anon, authenticated;
create trigger item_events_webhooks after insert on public.item_events
  for each row execute function public.webhook_on_item_event();

-- autopilot.ready: once per brand and week, when a finished run left posts waiting for a pick.
create function public.webhook_on_autopilot_run() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_ready integer;
begin
  if new.last_summary is null or new.last_summary is not distinct from old.last_summary then
    return new;
  end if;
  if coalesce((new.last_summary ->> 'complete')::boolean, false) is not true then
    return new;
  end if;
  v_ready := coalesce((new.last_summary ->> 'ready_for_you')::integer, 0);
  if v_ready <= 0 then
    return new;
  end if;
  perform public.enqueue_webhook_event(new.project_id, 'autopilot.ready',
    jsonb_build_object('week', new.last_summary ->> 'week', 'ready_for_review', v_ready,
                       'ideas_planned', (new.last_summary ->> 'ideas_planned')::integer,
                       'drafts_written', (new.last_summary ->> 'drafts_written')::integer),
    'autopilot:' || coalesce(new.last_summary ->> 'week', ''));
  return new;
end;
$$;
revoke all on function public.webhook_on_autopilot_run() from public, anon, authenticated;
create trigger brand_autopilot_webhooks after update of last_summary on public.brand_autopilot
  for each row execute function public.webhook_on_autopilot_run();

-- Server-only: claim due deliveries for one cron call. Claimed rows get a 2-minute lease (next_attempt_at),
-- so a crashed call is retried and two overlapping calls never send the same row.
create function public.claim_webhook_deliveries(p_limit integer)
returns table (
  id bigint, event_id uuid, webhook_id uuid, project_id uuid, event public.webhook_event, data jsonb,
  attempts integer, created_at timestamptz, url text, secret text, brand_name text
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with due as (
    select d.id from public.webhook_deliveries d
      join public.webhooks w on w.id = d.webhook_id and w.active
     where d.status = 'pending' and d.next_attempt_at <= now()
     order by d.next_attempt_at
     limit least(greatest(p_limit, 1), 50)
     for update of d skip locked
  ), claimed as (
    update public.webhook_deliveries d
       set attempts = d.attempts + 1, next_attempt_at = now() + interval '2 minutes'
      from due where d.id = due.id
    returning d.*
  )
  select c.id, c.event_id, c.webhook_id, c.project_id, c.event, c.data, c.attempts, c.created_at,
         w.url, w.secret, p.name
    from claimed c
    join public.webhooks w on w.id = c.webhook_id
    join public.projects p on p.id = c.project_id;
end;
$$;
revoke all on function public.claim_webhook_deliveries(integer) from public, anon, authenticated;
grant execute on function public.claim_webhook_deliveries(integer) to service_role;

-- ---------- 4. cron ----------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'webhooks_cron_url') then
    perform vault.create_secret('https://postbrain-app.vercel.app/api/cron/webhooks', 'webhooks_cron_url');
  end if;
end;
$$;

-- Calls the app only when something is due, so idle minutes cost nothing.
create function public.trigger_webhooks_cron() returns void
language plpgsql security definer set search_path = '' as $$
declare
  endpoint text;
  secret text;
begin
  if not exists (
    select 1 from public.webhook_deliveries d where d.status = 'pending' and d.next_attempt_at <= now()
  ) then
    return;
  end if;
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'webhooks_cron_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'publish_cron_secret';
  if endpoint is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := endpoint,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function public.trigger_webhooks_cron() from public, anon, authenticated;

select cron.schedule('postbrain-webhooks', '* * * * *', 'select public.trigger_webhooks_cron()');
