-- "Tell us about you" answers on profiles, brand industry on projects, and an aggregate-only
-- traction function for the founder's admin page. Additive only.
-- Allowed values are mirrored (with labels) in src/lib/profile-options.ts; keep both in sync.

-- ---------- 1. profiles: role, goal, referral source, onboarded_at ----------
-- Writes go through the existing profiles_update policy (id = auth.uid()), so users change only their own row.
alter table public.profiles
  add column role text,
  add column goal text,
  add column referral_source text,
  add column onboarded_at timestamptz;

alter table public.profiles
  add constraint profiles_role_check check (
    role is null or role in (
      'founder', 'freelance_creator', 'community_organiser', 'small_business', 'smm_specialist', 'agency', 'other'
    )
  ),
  add constraint profiles_goal_check check (
    goal is null or goal in (
      'post_regularly', 'grow_followers', 'plan_strategy', 'cross_post', 'understand_results', 'other'
    )
  ),
  add constraint profiles_referral_source_check check (
    referral_source is null or referral_source in (
      'telegram', 'instagram', 'linkedin', 'friend', 'event', 'google', 'ai_assistant', 'other'
    )
  );

-- ---------- 2. projects: industry (optional) ----------
-- Writes go through the existing projects_insert / projects_update policies (owners and editors).
alter table public.projects add column industry text;
alter table public.projects
  add constraint projects_industry_check check (
    industry is null or industry in (
      'technology', 'education', 'community', 'ecommerce', 'food_beverage', 'health_beauty', 'finance',
      'real_estate', 'travel_hospitality', 'media_entertainment', 'professional_services', 'manufacturing',
      'government', 'other'
    )
  );

-- ---------- 3. traction numbers for the admin page ----------
-- Aggregate counts only (no names, emails or ids). Server-only: callable with the secret key, never by users.
create function public.admin_traction() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'signups', (select count(*) from public.profiles),
    'onboarded', (select count(*) from public.profiles where onboarded_at is not null),
    'signups_by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'count', n) order by day)
      from (
        select (created_at at time zone 'Asia/Tashkent')::date as day, count(*) as n
        from public.profiles group by 1
      ) s
    ), '[]'::jsonb),
    'by_referral', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(referral_source, 'unanswered') as k, count(*) as n from public.profiles group by 1
      ) s
    ), '{}'::jsonb),
    'by_role', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(role, 'unanswered') as k, count(*) as n from public.profiles group by 1
      ) s
    ), '{}'::jsonb),
    'by_goal', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(goal, 'unanswered') as k, count(*) as n from public.profiles group by 1
      ) s
    ), '{}'::jsonb),
    'brands', (select count(*) from public.projects),
    'users_with_brand', (select count(distinct owner_id) from public.projects),
    'by_industry', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(industry, 'unanswered') as k, count(*) as n from public.projects group by 1
      ) s
    ), '{}'::jsonb),
    'posts_published', (select count(*) from public.content_items where status = 'published'),
    'ai_actions', (select count(*) from public.ai_usage)
  );
$$;

revoke all on function public.admin_traction() from public, anon, authenticated;
grant execute on function public.admin_traction() to service_role;
