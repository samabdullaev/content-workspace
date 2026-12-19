-- Recurring posts: "every Friday for the next 8 weeks". Additive.
-- A recurrence is the rule; the posts are ordinary idea posts linked by content_items.recurrence_id.
-- "Stop repeating" deletes the future untouched ideas and the rule (remaining posts keep existing,
-- their recurrence_id is cleared by the foreign key).

create table public.recurrences (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  -- 0 = Sunday … 6 = Saturday (Postgres/JS, same as channel_slots.weekday).
  weekdays smallint[] not null check (
    cardinality(weekdays) between 1 and 7 and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  ),
  weeks smallint not null check (weeks between 1 and 12),
  starts_on date not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint recurrences_id_project_key unique (id, project_id)
);
create index recurrences_project_idx on public.recurrences (project_id);

create trigger recurrences_lock_created_by before insert or update on public.recurrences
  for each row execute function public.lock_created_by();

alter table public.recurrences enable row level security;
create policy recurrences_select on public.recurrences for select to authenticated
  using (public.is_project_member(project_id));
create policy recurrences_insert on public.recurrences for insert to authenticated
  with check (public.can_edit_project(project_id));
create policy recurrences_delete on public.recurrences for delete to authenticated
  using (public.can_edit_project(project_id));
-- No update policy: a rule is replaced, never edited.

alter table public.content_items add column recurrence_id uuid;
alter table public.content_items add constraint content_items_recurrence_same_project_fkey
  foreign key (recurrence_id, project_id) references public.recurrences (id, project_id)
  on delete set null (recurrence_id);
create index content_items_recurrence_idx on public.content_items (recurrence_id) where recurrence_id is not null;
