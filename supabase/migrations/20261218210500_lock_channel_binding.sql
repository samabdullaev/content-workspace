-- A channel's external_id (the Telegram chat it publishes to) may only be set by trusted server code
-- after ownership verification. Signed-in users can't set or change it directly.
create function public.guard_channel_binding() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new; -- server code using the secret key
  end if;
  if tg_op = 'INSERT' and new.external_id is not null then
    raise exception 'external_id can only be set by verification' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.external_id is distinct from old.external_id then
    raise exception 'external_id can only be set by verification' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger channels_guard_binding before insert or update on public.channels
  for each row execute function public.guard_channel_binding();
