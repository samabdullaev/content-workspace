-- Composer v2: starred signatures (Library snippets added to every new post) and more repeat options.
-- Additive: existing snippets stay unstarred, existing recurrences stay weekly.

-- 1. Signatures: a snippet starred with auto_append is added to new posts' text (composer) and to AI drafts
--    (appended by code after generation). At most one per scope: one brand-wide (channel_id null) and one per channel.
alter table public.assets add column auto_append boolean not null default false;
alter table public.assets add constraint assets_auto_append_snippet check (not auto_append or kind = 'snippet');
create unique index assets_one_signature_per_scope
  on public.assets (project_id, coalesce(channel_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where auto_append;

-- Deleting a channel turns its snippets brand-wide (ON DELETE SET NULL). If a brand-wide signature is already
-- starred, the moved one loses its star instead of blocking the channel delete on the unique index.
create or replace function public.assets_signature_scope_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.auto_append and new.channel_id is null and old.channel_id is not null and exists (
    select 1 from public.assets a
    where a.project_id = new.project_id and a.channel_id is null and a.auto_append and a.id <> new.id
  ) then
    new.auto_append := false;
  end if;
  return new;
end;
$$;
create trigger assets_signature_scope_guard before update of channel_id on public.assets
  for each row execute function public.assets_signature_scope_guard();

-- 2. Repeat every day / week (weekdays) / 2 weeks (weekdays) / 30 days.
create type public.repeat_every as enum ('day', 'week', 'two_weeks', 'thirty_days');
alter table public.recurrences add column every public.repeat_every not null default 'week';
-- Weekdays only mean something for weekly rules; daily and 30-day rules have none.
alter table public.recurrences alter column weekdays drop not null;
alter table public.recurrences add constraint recurrences_weekdays_by_every
  check ((every in ('week', 'two_weeks')) = (weekdays is not null));
-- The horizon stays in weeks: up to 12 for daily/weekly rules, up to a year for 30-day rules.
alter table public.recurrences drop constraint recurrences_weeks_check;
alter table public.recurrences add constraint recurrences_weeks_check
  check (weeks between 1 and case when every = 'thirty_days' then 52 else 12 end);
