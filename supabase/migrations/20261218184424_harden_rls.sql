-- Security hardening after review of 20261218183804_init.sql.

-- 1. Projects: id and owner_id can never change (editors could otherwise reassign ownership).
create function public.prevent_project_owner_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.owner_id <> old.owner_id then
    raise exception 'project id and owner cannot be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger projects_immutable_owner before update on public.projects
  for each row execute function public.prevent_project_owner_change();

-- 2. Content items: project_id is immutable; reviewers may only move status between review states.
create function public.guard_content_item_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.project_id <> old.project_id then
    raise exception 'content item project cannot be changed' using errcode = '42501';
  end if;

  -- Server code using the secret key (no auth.uid()) and editors are not limited further.
  if (select auth.uid()) is null or public.can_edit_project(old.project_id) then
    return new;
  end if;

  -- Reviewer: only the status column may change, and only within review states.
  if (to_jsonb(new) - 'status' - 'updated_at') <> (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'reviewers can only change the status' using errcode = '42501';
  end if;
  if old.status not in ('in_review', 'approved', 'drafting')
     or new.status not in ('in_review', 'approved', 'drafting') then
    raise exception 'reviewers can only approve or send back items in review' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger content_items_guard before update on public.content_items
  for each row execute function public.guard_content_item_update();

-- 3. Cross-project references: a row may only point at rows of the same project.
alter table public.channels add constraint channels_id_project_key unique (id, project_id);
alter table public.rubrics add constraint rubrics_id_project_key unique (id, project_id);
alter table public.campaigns add constraint campaigns_id_project_key unique (id, project_id);
alter table public.content_items add constraint content_items_id_project_key unique (id, project_id);

alter table public.rubrics drop constraint rubrics_channel_id_fkey;
alter table public.rubrics add constraint rubrics_channel_same_project_fkey
  foreign key (channel_id, project_id) references public.channels (id, project_id)
  on delete set null (channel_id);

alter table public.content_items drop constraint content_items_rubric_id_fkey;
alter table public.content_items add constraint content_items_rubric_same_project_fkey
  foreign key (rubric_id, project_id) references public.rubrics (id, project_id)
  on delete set null (rubric_id);

alter table public.content_items drop constraint content_items_channel_id_fkey;
alter table public.content_items add constraint content_items_channel_same_project_fkey
  foreign key (channel_id, project_id) references public.channels (id, project_id)
  on delete set null (channel_id);

alter table public.content_items drop constraint content_items_campaign_id_fkey;
alter table public.content_items add constraint content_items_campaign_same_project_fkey
  foreign key (campaign_id, project_id) references public.campaigns (id, project_id)
  on delete set null (campaign_id);

alter table public.content_items drop constraint content_items_parent_id_fkey;
alter table public.content_items add constraint content_items_parent_same_project_fkey
  foreign key (parent_id, project_id) references public.content_items (id, project_id)
  on delete set null (parent_id);
