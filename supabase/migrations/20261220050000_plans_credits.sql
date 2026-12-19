-- Plans and monthly AI credits (founder-approved pricing, docs/decisions.md 20 Dec). Additive only.
--
-- Single sources:
--   public.plans              limits per plan (credits a month, brands, Autopilot cadence)
--   public.ai_credit_weights  credits per AI action (unknown actions cost 1)
--   ai_usage.credits          credits charged, set when the row is reserved, so history stays right if weights change
--   profiles.plan             the user's plan; only server code (secret key) may change it
-- Credits used this month = sum(ai_usage.credits) for the user since the 1st (UTC). No separate counter.
-- Autopilot: its per-call rows stay user-less and free (system safety caps unchanged); each run charges one
-- 'autopilot' row (6 credits) to the brand owner through charge_autopilot_run().

-- ---------- 1. plans ----------
create table public.plans (
  id text primary key check (id in ('free', 'creator', 'team')),
  monthly_credits integer not null check (monthly_credits >= 0),
  max_brands integer not null check (max_brands >= 1),
  -- null = Autopilot not included.
  autopilot_every_days integer check (autopilot_every_days is null or autopilot_every_days between 1 and 31),
  sort integer not null
);
insert into public.plans (id, monthly_credits, max_brands, autopilot_every_days, sort) values
  ('free', 30, 1, null, 1),
  ('creator', 300, 3, 14, 2),
  ('team', 1200, 10, 7, 3);
alter table public.plans enable row level security;
-- Public: the landing page shows the plan table.
create policy plans_read on public.plans for select to anon, authenticated using (true);
revoke insert, update, delete on public.plans from anon, authenticated;

-- ---------- 2. credit weights ----------
create table public.ai_credit_weights (
  action text primary key,
  credits integer not null check (credits between 0 and 100)
);
insert into public.ai_credit_weights (action, credits) values
  ('draft_options', 1), ('rewrite', 1), ('hooks', 1), ('check', 1), ('adapt', 1), ('voice_test', 1),
  ('first_post_ideas', 1), ('suggest_rubrics', 1), ('campaign_chain', 1), ('rule_from_edit', 1), ('results_review', 1),
  ('plan_month', 2), ('brand_onboarding', 2), ('history_learn', 2), ('voice_options', 2),
  -- Market research reserves two rows (the call + its web searches); together they cost 8.
  ('market_research', 8), ('market_research_web', 0),
  ('history_website', 3),
  -- One whole Autopilot run, charged to the brand owner.
  ('autopilot', 6);
alter table public.ai_credit_weights enable row level security;
create policy ai_credit_weights_read on public.ai_credit_weights for select to anon, authenticated using (true);
revoke insert, update, delete on public.ai_credit_weights from anon, authenticated;

create function public.credit_weight(p_action text) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select credits from public.ai_credit_weights where action = p_action), 1);
$$;
revoke all on function public.credit_weight(text) from public, anon, authenticated;

-- ---------- 3. ai_usage.credits ----------
alter table public.ai_usage add column credits integer not null default 0 check (credits >= 0);
-- History: user rows get today's weights (Autopilot's user-less rows stay 0).
update public.ai_usage u set credits = public.credit_weight(u.action) where u.user_id is not null;
create index ai_usage_user_action_idx on public.ai_usage (user_id, created_at) include (credits, action);

-- ---------- 4. profiles.plan ----------
-- Everyone gets Creator free during the beta (hackathon judges and first users stay unblocked).
alter table public.profiles
  add column plan text not null default 'creator' references public.plans (id),
  add column beta_until date default '2027-01-31';

-- profiles_update lets users edit their own row; plan and beta_until are server-only.
create function public.guard_profile_plan() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and (new.plan is distinct from old.plan or new.beta_until is distinct from old.beta_until) then
    raise exception 'Your plan can only be changed by Postbrain.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_plan before update on public.profiles
  for each row execute function public.guard_profile_plan();

-- ---------- 5. helpers ----------
create function public.month_start(p_at timestamptz default now()) returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('month', p_at at time zone 'utc') at time zone 'utc';
$$;

create function public.credits_used(p_user_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(credits), 0)::integer from public.ai_usage
   where user_id = p_user_id and created_at >= public.month_start();
$$;
revoke all on function public.credits_used(uuid) from public, anon, authenticated;

-- What the signed-in user sees in the sidebar meter and on Plan & credits. Own data only.
create function public.my_plan() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plan', p.id,
    'beta_until', pr.beta_until,
    'monthly_credits', p.monthly_credits,
    'credits_used', public.credits_used(pr.id),
    'resets_at', public.month_start() + interval '1 month',
    'max_brands', p.max_brands,
    'brands_owned', (select count(*) from public.projects where owner_id = pr.id),
    'autopilot_every_days', p.autopilot_every_days
  )
  from public.profiles pr join public.plans p on p.id = pr.plan
  where pr.id = (select auth.uid());
$$;
revoke all on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

-- Autopilot cadence of a brand (its owner's plan); null = not included. Members only.
create function public.project_autopilot_every_days(p_project_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select pl.autopilot_every_days
    from public.projects pj
    join public.profiles pr on pr.id = pj.owner_id
    join public.plans pl on pl.id = pr.plan
   where pj.id = p_project_id
     and ((select auth.uid()) is null or public.is_project_member(p_project_id));
$$;
revoke all on function public.project_autopilot_every_days(uuid) from public, anon;
grant execute on function public.project_autopilot_every_days(uuid) to authenticated;

-- ---------- 6. reserve_ai_usage: monthly credits + the daily abuse guard ----------
create or replace function public.reserve_ai_usage(p_user_id uuid, p_project_id uuid, p_action text, p_model text, p_daily_limit int)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  used int;
  allowance int;
  cost int := public.credit_weight(p_action);
  new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  -- Daily abuse guard: actions the user triggered today (Autopilot run charges don't count).
  select count(*) into used from public.ai_usage
    where user_id = p_user_id and action <> 'autopilot'
      and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if used >= p_daily_limit then
    raise exception 'daily_ai_limit_reached' using errcode = 'P0001';
  end if;

  select pl.monthly_credits into allowance
    from public.profiles pr join public.plans pl on pl.id = pr.plan where pr.id = p_user_id;
  used := public.credits_used(p_user_id);
  if cost > 0 and used + cost > coalesce(allowance, 0) then
    -- The message is shown to the user as is (src/lib/ai/client.ts maps hint out_of_credits to AiError).
    raise exception '%', case
        when used >= coalesce(allowance, 0) then format(
          'You''ve used all %s AI credits this month. They reset on %s. See Plan & credits.',
          coalesce(allowance, 0), to_char(public.month_start() + interval '1 month', 'FMDD Mon'))
        else format(
          'This needs %s credits and you have %s left this month. They reset on %s. See Plan & credits.',
          cost, coalesce(allowance, 0) - used, to_char(public.month_start() + interval '1 month', 'FMDD Mon'))
      end
      using errcode = 'P0001', hint = 'out_of_credits';
  end if;

  insert into public.ai_usage (user_id, project_id, action, model, credits)
    values (p_user_id, p_project_id, p_action, p_model, cost)
    returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.reserve_ai_usage(uuid, uuid, text, text, int) from public, anon, authenticated;

-- ---------- 7. Autopilot: one charge per run, cadence by plan ----------
-- Returns the owner's cadence in days. p_charge = false only checks the plan (a partial run continuing).
create function public.charge_autopilot_run(p_project_id uuid, p_charge boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_every int;
  v_allowance int;
  v_used int;
  v_cost int := public.credit_weight('autopilot');
begin
  select pj.owner_id, pl.autopilot_every_days, pl.monthly_credits into v_owner, v_every, v_allowance
    from public.projects pj
    join public.profiles pr on pr.id = pj.owner_id
    join public.plans pl on pl.id = pr.plan
   where pj.id = p_project_id;
  if v_owner is null then
    raise exception 'brand not found' using errcode = 'P0002';
  end if;
  if v_every is null then
    raise exception 'Autopilot isn''t included in the Free plan.' using errcode = 'P0001', hint = 'autopilot_not_in_plan';
  end if;
  if not p_charge then
    return v_every;
  end if;
  -- Same per-user lock as reserve_ai_usage, so a run and a user's own actions can't overspend together.
  perform pg_advisory_xact_lock(hashtextextended(v_owner::text, 0));
  v_used := public.credits_used(v_owner);
  if v_used + v_cost > v_allowance then
    raise exception 'Out of credits: a run needs %, % left this month. Autopilot runs again after credits reset on %.',
      v_cost, greatest(v_allowance - v_used, 0), to_char(public.month_start() + interval '1 month', 'FMDD Mon')
      using errcode = 'P0001', hint = 'out_of_credits';
  end if;
  insert into public.ai_usage (user_id, project_id, action, model, credits)
    values (v_owner, p_project_id, 'autopilot', 'autopilot-run', v_cost);
  return v_every;
end;
$$;
revoke all on function public.charge_autopilot_run(uuid, boolean) from public, anon, authenticated;
grant execute on function public.charge_autopilot_run(uuid, boolean) to service_role;

-- Free plan: Autopilot can't be switched on. New Free brands start with it off.
create function public.guard_autopilot_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.enabled and (
    select pl.autopilot_every_days from public.projects pj
      join public.profiles pr on pr.id = pj.owner_id
      join public.plans pl on pl.id = pr.plan
     where pj.id = new.project_id
  ) is null then
    if tg_op = 'INSERT' then
      new.enabled := false;
    else
      raise exception 'Autopilot isn''t included in the Free plan. See Plan & credits.' using errcode = 'P0001', hint = 'autopilot_not_in_plan';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_autopilot_plan() from public, anon, authenticated;
create trigger brand_autopilot_guard_plan before insert or update of enabled on public.brand_autopilot
  for each row execute function public.guard_autopilot_plan();

-- ---------- 8. brand limit (backstop for the server action) ----------
create function public.enforce_brand_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_owned int;
begin
  -- Serialise brand creation per owner, so two parallel inserts can't both pass the count.
  perform pg_advisory_xact_lock(hashtextextended('brands:' || new.owner_id::text, 0));
  select pl.max_brands into v_max from public.profiles pr join public.plans pl on pl.id = pr.plan where pr.id = new.owner_id;
  select count(*) into v_owned from public.projects where owner_id = new.owner_id;
  if v_owned >= coalesce(v_max, 1) then
    raise exception 'Your plan includes % brand%. Delete one or see Plan & credits.', coalesce(v_max, 1), case when coalesce(v_max, 1) = 1 then '' else 's' end
      using errcode = 'P0001', hint = 'brand_limit_reached';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_brand_limit() from public, anon, authenticated;
create trigger projects_brand_limit before insert on public.projects
  for each row execute function public.enforce_brand_limit();
