-- Posting times per channel (docs/research/product/features-scheduling.md #1).
-- A slot is a weekday + time in brand time (src/lib/dates.ts, UTC+5 for now).
-- weekday follows Postgres/JS: 0 = Sunday … 6 = Saturday.
-- "Add to queue" fills the next slot that no scheduled or planned post on the channel holds.
create table public.channel_slots (
  project_id uuid not null references public.projects (id) on delete cascade,
  channel_id uuid not null,
  weekday smallint not null check (weekday between 0 and 6),
  at time not null check (extract(second from at) = 0),
  created_at timestamptz not null default now(),
  primary key (channel_id, weekday, at),
  constraint channel_slots_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete cascade
);
create index channel_slots_project_idx on public.channel_slots (project_id);
alter table public.channel_slots enable row level security;
create policy channel_slots_select on public.channel_slots for select to authenticated
  using (public.is_project_member(project_id));
create policy channel_slots_write on public.channel_slots for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- Replaces a channel's posting times in one transaction. Security invoker: RLS above still applies,
-- so reviewers and other tenants are refused by the policies, not by this function.
create function public.set_channel_slots(p_project_id uuid, p_channel_id uuid, p_slots jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.can_edit_project(p_project_id) then
    raise exception 'only owners and editors can change posting times' using errcode = '42501';
  end if;
  delete from public.channel_slots where project_id = p_project_id and channel_id = p_channel_id;
  insert into public.channel_slots (project_id, channel_id, weekday, at)
  select p_project_id, p_channel_id, (s ->> 'weekday')::smallint, (s ->> 'at')::time
  from jsonb_array_elements(p_slots) as s
  on conflict do nothing;
end;
$$;
revoke execute on function public.set_channel_slots(uuid, uuid, jsonb) from public, anon;
grant execute on function public.set_channel_slots(uuid, uuid, jsonb) to authenticated;
