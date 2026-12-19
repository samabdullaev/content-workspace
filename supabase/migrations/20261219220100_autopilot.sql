-- Autopilot: a weekly run per brand that logs results, refreshes market research, scans the week for
-- timely hooks, keeps the next 14 days planned, drafts what's due, learns from results and reports.
-- Code: src/lib/autopilot/*, route: /api/cron/autopilot. Additive only.
--
-- Cost control: every autopilot AI call reserves one action through reserve_autopilot_usage(), which
-- counts per brand over a rolling 7 days (brand_autopilot.weekly_budget_actions) plus a global daily cap.
-- Those ai_usage rows have no user_id, so they never count toward a user's daily 60.

-- ---------- 1. settings per brand ----------
create table public.brand_autopilot (
  project_id uuid primary key references public.projects (id) on delete cascade,
  enabled boolean not null default true,
  weekly_budget_actions integer not null default 12 check (weekly_budget_actions between 0 and 40),
  next_run_at timestamptz not null default now(),
  last_run_at timestamptz,
  -- What the last run did (src/lib/autopilot/types.ts, zod-checked on read).
  last_summary jsonb check (last_summary is null or (jsonb_typeof(last_summary) = 'object' and octet_length(last_summary::text) <= 20000)),
  -- When "what worked" last ran automatically; results captured after this count as new.
  last_review_at timestamptz,
  -- Claim marker so two overlapping cron calls never run the same brand.
  running_since timestamptz,
  -- Last "Run now" from Settings (rate limit).
  run_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index brand_autopilot_due_idx on public.brand_autopilot (next_run_at) where enabled;
create trigger brand_autopilot_updated_at before update on public.brand_autopilot
  for each row execute function public.set_updated_at();

alter table public.brand_autopilot enable row level security;
create policy brand_autopilot_select on public.brand_autopilot for select to authenticated
  using (public.is_project_member(project_id));
-- Owners and editors switch it on/off and set the budget; every other column is server-only.
create policy brand_autopilot_update on public.brand_autopilot for update to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));
revoke insert, update, delete on public.brand_autopilot from anon, authenticated;
grant update (enabled, weekly_budget_actions) on public.brand_autopilot to authenticated;

-- New brands get autopilot on. Their first run happens once the brand brain exists.
create function public.handle_new_project_autopilot() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.brand_autopilot (project_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_project_autopilot() from public, anon, authenticated;
create trigger on_project_created_autopilot after insert on public.projects
  for each row execute function public.handle_new_project_autopilot();

-- Existing brands: on, first runs spread over the next 24 hours so they don't all start at once.
insert into public.brand_autopilot (project_id, next_run_at)
select id, now() + random() * interval '24 hours' from public.projects
on conflict do nothing;

-- ---------- 2. weekly market signals ----------
-- "This week's opportunities": news, events, holidays and trends found by web search, one row per brand and week.
create table public.market_signals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  -- Monday of the week, brand time.
  week date not null check (extract(isodow from week) = 1),
  -- [{kind, title, date, why_it_matters, post_idea, basis, source_urls}] after code checked the citations.
  items jsonb not null check (jsonb_typeof(items) = 'array' and octet_length(items::text) <= 50000),
  -- [{title, url}] web results the items cite.
  sources jsonb not null default '[]' check (jsonb_typeof(sources) = 'array' and octet_length(sources::text) <= 50000),
  created_at timestamptz not null default now(),
  unique (project_id, week)
);
alter table public.market_signals enable row level security;
create policy market_signals_select on public.market_signals for select to authenticated
  using (public.is_project_member(project_id));
-- No write policies: server only.

-- ---------- 3. system budget ----------
create index ai_usage_autopilot_idx on public.ai_usage (project_id, created_at) where action like 'autopilot\_%';

create function public.reserve_autopilot_usage(
  p_project_id uuid, p_action text, p_model text, p_weekly_limit int, p_global_daily_limit int
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  used int;
  new_id bigint;
begin
  if p_action not like 'autopilot\_%' then
    raise exception 'autopilot actions must start with autopilot_' using errcode = '22023';
  end if;
  -- One global lock: the daily cap across all brands can't be raced either.
  perform pg_advisory_xact_lock(hashtextextended('postbrain-autopilot-budget', 0));
  select count(*) into used from public.ai_usage
    where project_id = p_project_id and action like 'autopilot\_%' and created_at >= now() - interval '7 days';
  if used >= p_weekly_limit then
    raise exception 'autopilot_budget_reached' using errcode = 'P0001';
  end if;
  select count(*) into used from public.ai_usage
    where action like 'autopilot\_%' and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if used >= p_global_daily_limit then
    raise exception 'autopilot_global_limit_reached' using errcode = 'P0001';
  end if;
  insert into public.ai_usage (user_id, project_id, action, model)
    values (null, p_project_id, p_action, p_model)
    returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.reserve_autopilot_usage(uuid, text, text, int, int) from public, anon, authenticated;
grant execute on function public.reserve_autopilot_usage(uuid, text, text, int, int) to service_role;

-- ---------- 4. weekly bot message ----------
-- At most one per user, brand and week.
create unique index notifications_autopilot_once on public.notifications (user_id, project_id, (payload ->> 'week'))
  where kind = 'autopilot_ready';

create function public.enqueue_autopilot_notifications(p_project_id uuid, p_week date, p_ready integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  insert into public.notifications (user_id, project_id, kind, payload)
  select m.user_id, m.project_id, 'autopilot_ready'::public.notification_kind,
         jsonb_build_object('week', p_week, 'ready', p_ready)
    from public.project_members m
    join public.telegram_links l on l.user_id = m.user_id and l.enabled and l.notify_reminders
   where m.project_id = p_project_id and m.role in ('owner', 'editor')
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.enqueue_autopilot_notifications(uuid, date, integer) from public, anon, authenticated;
grant execute on function public.enqueue_autopilot_notifications(uuid, date, integer) to service_role;

-- ---------- 5. cron + "Run now" ----------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'autopilot_cron_url') then
    perform vault.create_secret('https://postbrain-app.vercel.app/api/cron/autopilot', 'autopilot_cron_url');
  end if;
end;
$$;

create function public.trigger_autopilot_cron(p_project_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  endpoint text;
  secret text;
begin
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'autopilot_cron_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'publish_cron_secret';
  if endpoint is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := endpoint,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := case when p_project_id is null then '{}'::jsonb else jsonb_build_object('projectId', p_project_id) end,
    -- A run takes a few minutes; the app keeps going even if this request stops waiting.
    timeout_milliseconds := 300000
  );
end;
$$;
revoke all on function public.trigger_autopilot_cron(uuid) from public, anon, authenticated;

-- Settings → Autopilot → "Run now": owners/editors only, once an hour, not while a run is going.
create function public.request_autopilot_run(p_project_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.brand_autopilot;
begin
  if not public.can_edit_project(p_project_id) then
    raise exception 'only owners and editors can run autopilot' using errcode = '42501';
  end if;
  select * into v_row from public.brand_autopilot where project_id = p_project_id for update;
  if not found then
    insert into public.brand_autopilot (project_id) values (p_project_id) returning * into v_row;
  end if;
  if not v_row.enabled then
    return 'disabled';
  end if;
  if v_row.running_since is not null and v_row.running_since > now() - interval '10 minutes' then
    return 'running';
  end if;
  if v_row.run_requested_at is not null and v_row.run_requested_at > now() - interval '1 hour' then
    return 'too_soon';
  end if;
  update public.brand_autopilot set next_run_at = now(), run_requested_at = now() where project_id = p_project_id;
  perform public.trigger_autopilot_cron(p_project_id);
  return 'queued';
end;
$$;
revoke all on function public.request_autopilot_run(uuid) from public, anon;
grant execute on function public.request_autopilot_run(uuid) to authenticated;

select cron.schedule('postbrain-autopilot', '17 * * * *', 'select public.trigger_autopilot_cron()');
