-- Atomically reserve one AI action against the per-user daily cap.
-- A per-user advisory lock serialises concurrent requests, so the cap can't be raced.
-- Server-only: callable with the secret key, not by signed-in users directly.
create function public.reserve_ai_usage(p_user_id uuid, p_project_id uuid, p_action text, p_model text, p_daily_limit int)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  used int;
  new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  select count(*) into used from public.ai_usage
    where user_id = p_user_id and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if used >= p_daily_limit then
    raise exception 'daily_ai_limit_reached' using errcode = 'P0001';
  end if;
  insert into public.ai_usage (user_id, project_id, action, model)
    values (p_user_id, p_project_id, p_action, p_model)
    returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.reserve_ai_usage(uuid, uuid, text, text, int) from public, anon, authenticated;
