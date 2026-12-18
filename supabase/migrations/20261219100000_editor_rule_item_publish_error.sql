-- Post editor redesign (docs/research/ux/editor.md §5).

-- 1. Rules remember the post whose edit they were learned from, so the editor shows only
--    "rules from this edit". Same-project integrity, like the other composite FKs (harden_rls).
alter table public.brand_rules add column item_id uuid;
alter table public.brand_rules add constraint brand_rules_item_same_project_fkey
  foreign key (item_id, project_id) references public.content_items (id, project_id)
  on delete set null (item_id);
create index brand_rules_item_idx on public.brand_rules (item_id) where item_id is not null;

-- 2. Why the last publish attempt failed (set by the publisher, cleared on success or reschedule).
alter table public.content_items add column publish_error text check (char_length(publish_error) <= 500);

-- Signed-in users may clear publish_error but never write one: only the publisher sets it.
create or replace function public.guard_publish_workflow() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status in ('scheduled', 'published') or new.published_at is not null or new.external_post_id is not null
       or new.publish_error is not null then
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
  if new.publish_error is not null and new.publish_error is distinct from old.publish_error then
    raise exception 'publish errors are set by the publisher' using errcode = '42501';
  end if;
  return new;
end;
$$;
