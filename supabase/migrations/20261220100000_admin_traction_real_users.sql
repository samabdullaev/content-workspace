-- Traction counts only real people. Accounts on the reserved .test domain (the demo account used on stage,
-- test runs) are left out, and so is the AI usage of deleted accounts (user_id set to null on delete).
create or replace function public.admin_traction() returns jsonb
language sql stable security definer set search_path = '' as $$
  with real_users as (
    select p.* from public.profiles p
    join auth.users u on u.id = p.id
    where u.email is null or u.email not ilike '%@postbrain.test'
  ),
  real_projects as (
    select pr.* from public.projects pr where pr.owner_id in (select id from real_users)
  )
  select jsonb_build_object(
    'signups', (select count(*) from real_users),
    'onboarded', (select count(*) from real_users where onboarded_at is not null),
    'signups_by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'count', n) order by day)
      from (
        select (created_at at time zone 'Asia/Tashkent')::date as day, count(*) as n
        from real_users group by 1
      ) s
    ), '[]'::jsonb),
    'by_referral', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(referral_source, 'unanswered') as k, count(*) as n from real_users group by 1
      ) s
    ), '{}'::jsonb),
    'by_role', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(role, 'unanswered') as k, count(*) as n from real_users group by 1
      ) s
    ), '{}'::jsonb),
    'by_goal', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(goal, 'unanswered') as k, count(*) as n from real_users group by 1
      ) s
    ), '{}'::jsonb),
    'brands', (select count(*) from real_projects),
    'users_with_brand', (select count(distinct owner_id) from real_projects),
    'by_industry', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(industry, 'unanswered') as k, count(*) as n from real_projects group by 1
      ) s
    ), '{}'::jsonb),
    'posts_published', (
      select count(*) from public.content_items
      where status = 'published' and project_id in (select id from real_projects)
    ),
    'ai_actions', (select count(*) from public.ai_usage where user_id in (select id from real_users))
  );
$$;

revoke all on function public.admin_traction() from public, anon, authenticated;
grant execute on function public.admin_traction() to service_role;
