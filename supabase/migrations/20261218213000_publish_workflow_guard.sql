-- Publishing workflow is enforced in the database, not only in the app:
-- signed-in users can move a post to 'scheduled' only from 'approved', and can never set 'published'
-- (that is done by server code after Telegram confirms the send).
create function public.guard_publish_workflow() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status in ('scheduled', 'published') or new.published_at is not null or new.external_post_id is not null then
      raise exception 'posts start unpublished' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.status = 'published' and old.status <> 'published' then
    raise exception 'only the publisher can mark a post published' using errcode = '42501';
  end if;
  if new.status = 'scheduled' and old.status <> 'scheduled' and old.status <> 'approved' then
    raise exception 'approve the post before scheduling it' using errcode = '42501';
  end if;
  if new.published_at is distinct from old.published_at or new.external_post_id is distinct from old.external_post_id then
    raise exception 'publish fields are set by the publisher' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger content_items_publish_guard before insert or update on public.content_items
  for each row execute function public.guard_publish_workflow();
