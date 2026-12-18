-- created_by is set by the database, never by the client: users can't attribute rows to someone else.
create function public.lock_created_by() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null then
      new.created_by := (select auth.uid());
    end if;
  else
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;
create trigger post_metrics_lock_created_by before insert or update on public.post_metrics
  for each row execute function public.lock_created_by();
create trigger assets_lock_created_by before insert or update on public.assets
  for each row execute function public.lock_created_by();
