-- Public sign-up count for the landing page. Returns only a number, never rows,
-- so anonymous visitors learn nothing about individual users.
create function public.signup_count() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.profiles;
$$;

revoke all on function public.signup_count() from public;
grant execute on function public.signup_count() to anon, authenticated;
