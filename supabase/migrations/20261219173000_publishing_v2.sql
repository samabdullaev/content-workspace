-- Publishing v2 (docs/research/product/features-telegram.md #4, features-scheduling.md #3). Additive only.
--
-- published_url     the live post's link for platforms posted by hand ("Mark as posted": LinkedIn, YouTube, …).
-- published_body    the body exactly as last sent to Telegram, so the editor can offer "Update in Telegram".
-- published_buttons the URL buttons as last sent ([{text, url}]), for the same comparison.
-- All three are written by server code only, like published_at and external_post_id.

alter table public.content_items
  add column published_url text
    check (published_url is null or (char_length(published_url) <= 2000 and published_url ~ '^https://')),
  add column published_body text check (char_length(published_body) <= 20000),
  add column published_buttons jsonb check (published_buttons is null or jsonb_typeof(published_buttons) = 'array');

-- Same guard as 20261219100000, extended to the three new columns.
create or replace function public.guard_publish_workflow() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status in ('scheduled', 'published') or new.published_at is not null or new.external_post_id is not null
       or new.publish_error is not null
       or new.published_url is not null or new.published_body is not null or new.published_buttons is not null then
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
  if new.published_at is distinct from old.published_at or new.external_post_id is distinct from old.external_post_id
     or new.published_url is distinct from old.published_url
     or new.published_body is distinct from old.published_body
     or new.published_buttons is distinct from old.published_buttons then
    raise exception 'publish fields are set by the publisher' using errcode = '42501';
  end if;
  if new.publish_error is not null and new.publish_error is distinct from old.publish_error then
    raise exception 'publish errors are set by the publisher' using errcode = '42501';
  end if;
  return new;
end;
$$;
