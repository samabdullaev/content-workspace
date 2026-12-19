-- Ownership can't be handed out through project_members: the only owner row is the one created
-- with the project (handle_new_project). Nobody can promote a member to owner or demote the owner.
create function public.guard_owner_role() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'owner' and new.user_id is distinct from (select p.owner_id from public.projects p where p.id = new.project_id) then
      raise exception 'only the brand creator is its owner' using errcode = '42501';
    end if;
  elsif new.role is distinct from old.role and (new.role = 'owner' or old.role = 'owner') then
    raise exception 'the owner role can''t be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger project_members_guard_owner before insert or update on public.project_members
  for each row execute function public.guard_owner_role();
