-- Collaboration (docs/research/product/features-collaboration.md §2.1, §2.3, §2.4, §2.5):
--   1. invite links (project_invites + create/preview/accept functions)
--   2. client review links (review_links + service-role functions for the public /review page)
--   3. comments on posts (item_comments)
--   4. activity log (item_events, appended by triggers only)
-- Additive only. Tokens are 32 random bytes, base64url (43 chars). Only their sha256 is stored;
-- token generation and hashing live in this file and nowhere else.

create extension if not exists pgcrypto with schema extensions;

create function public.collab_token() returns text
language sql volatile set search_path = '' as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
$$;

create function public.collab_token_hash(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
$$;

revoke all on function public.collab_token() from public, anon, authenticated;
revoke all on function public.collab_token_hash(text) from public, anon, authenticated;

-- ---------- 1. invite links ----------
create table public.project_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  role public.member_role not null check (role in ('editor', 'reviewer')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  revoked_at timestamptz,
  constraint project_invites_expiry check (expires_at > created_at and expires_at <= created_at + interval '14 days')
);
create index project_invites_project_idx on public.project_invites (project_id, created_at desc);

alter table public.project_invites enable row level security;
-- Owners list and revoke. Rows are created only by create_project_invite() and used only by accept_invite().
create policy project_invites_owner_select on public.project_invites for select to authenticated
  using (public.is_project_owner(project_id));
create policy project_invites_owner_revoke on public.project_invites for update to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id) and revoked_at is not null);
-- Column privileges: the hash is never readable by users, and revoked_at is the only writable column.
revoke all on public.project_invites from anon, authenticated;
grant select (id, project_id, role, created_by, created_at, expires_at, used_by, used_at, revoked_at)
  on public.project_invites to authenticated;
grant update (revoked_at) on public.project_invites to authenticated;

-- Owner creates an invite; returns the raw token once. It is never stored or shown again.
create function public.create_project_invite(p_project_id uuid, p_role public.member_role, p_days integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_token text := public.collab_token();
begin
  if (select auth.uid()) is null or not public.is_project_owner(p_project_id) then
    raise exception 'only the owner can invite people' using errcode = '42501';
  end if;
  if p_role not in ('editor', 'reviewer') then
    raise exception 'invites are for editors or reviewers' using errcode = '22023';
  end if;
  if p_days is null or p_days < 1 or p_days > 14 then
    raise exception 'invites last 1 to 14 days' using errcode = '22023';
  end if;
  insert into public.project_invites (project_id, role, token_hash, created_by, expires_at)
  values (p_project_id, p_role, public.collab_token_hash(v_token), (select auth.uid()), now() + make_interval(days => p_days));
  return v_token;
end;
$$;
revoke all on function public.create_project_invite(uuid, public.member_role, integer) from public, anon;
grant execute on function public.create_project_invite(uuid, public.member_role, integer) to authenticated;

-- What the join page shows: brand name and role, for a usable invite only. Empty otherwise.
create function public.invite_preview(p_token text)
returns table (project_id uuid, project_name text, role public.member_role, already_member boolean)
language sql stable security definer set search_path = '' as $$
  select i.project_id, p.name, i.role,
         exists (select 1 from public.project_members m where m.project_id = i.project_id and m.user_id = (select auth.uid()))
    from public.project_invites i
    join public.projects p on p.id = i.project_id
   where (select auth.uid()) is not null
     and i.token_hash = public.collab_token_hash(p_token)
     and i.used_at is null and i.revoked_at is null and i.expires_at > now();
$$;
revoke all on function public.invite_preview(text) from public, anon;
grant execute on function public.invite_preview(text) to authenticated;

-- Accept: single use (the conditional update is the lock), never as owner, never changes an
-- existing member's role. Every failure gives the same message so tokens can't be probed.
create function public.accept_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_invite public.project_invites%rowtype;
begin
  if v_user is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select * into v_invite
    from public.project_invites
   where token_hash = public.collab_token_hash(coalesce(p_token, ''))
     and used_at is null and revoked_at is null and expires_at > now()
   for update;
  if v_invite.id is null then
    raise exception 'This invite is invalid or expired' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.project_members where project_id = v_invite.project_id and user_id = v_user) then
    -- Already on the team: nothing changes and the invite stays usable for the intended person.
    return v_invite.project_id;
  end if;
  update public.project_invites set used_by = v_user, used_at = now() where id = v_invite.id;
  insert into public.project_members (project_id, user_id, role)
  values (v_invite.project_id, v_user, v_invite.role)
  on conflict (project_id, user_id) do nothing;
  return v_invite.project_id;
end;
$$;
revoke all on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;

-- ---------- 2. client review links ----------
create table public.review_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  item_id uuid,
  period_start date,
  period_end date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  constraint review_links_expiry check (expires_at > created_at and expires_at <= created_at + interval '30 days'),
  -- One post, or a period of at most 31 days (inclusive), never both.
  constraint review_links_scope check (
    (item_id is not null and period_start is null and period_end is null)
    or (item_id is null and period_start is not null and period_end >= period_start and period_end - period_start <= 30)
  ),
  constraint review_links_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade
);
create index review_links_project_idx on public.review_links (project_id, created_at desc);
create index review_links_item_idx on public.review_links (item_id) where item_id is not null;

alter table public.review_links enable row level security;
create policy review_links_select on public.review_links for select to authenticated
  using (public.can_edit_project(project_id));
create policy review_links_revoke on public.review_links for update to authenticated
  using (public.can_edit_project(project_id))
  with check (public.can_edit_project(project_id) and revoked_at is not null);
revoke all on public.review_links from anon, authenticated;
grant select (id, project_id, item_id, period_start, period_end, created_by, created_at, expires_at, revoked_at, last_used_at)
  on public.review_links to authenticated;
grant update (revoked_at) on public.review_links to authenticated;

-- Owners and editors share one post or a period. Returns the raw token once.
create function public.create_review_link(
  p_project_id uuid, p_item_id uuid, p_period_start date, p_period_end date, p_days integer
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_token text := public.collab_token();
begin
  if (select auth.uid()) is null or not public.can_edit_project(p_project_id) then
    raise exception 'only owners and editors can share posts for review' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 30 then
    raise exception 'review links last 1 to 30 days' using errcode = '22023';
  end if;
  -- The table constraints check the scope shape and that the post belongs to this brand.
  insert into public.review_links (project_id, token_hash, item_id, period_start, period_end, created_by, expires_at)
  values (p_project_id, public.collab_token_hash(v_token), p_item_id, p_period_start, p_period_end,
          (select auth.uid()), now() + make_interval(days => p_days));
  return v_token;
end;
$$;
revoke all on function public.create_review_link(uuid, uuid, date, date, integer) from public, anon;
grant execute on function public.create_review_link(uuid, uuid, date, date, integer) to authenticated;

-- The single definition of "what a review link shows": its post or period, not a suggestion,
-- and only states a client should see. Drafts and ideas are never shown.
create function public.review_scope_items(p_link_id uuid)
returns table (
  id uuid, title text, body text, planned_for date, scheduled_at timestamptz,
  status public.item_status, channel_name text, platform public.platform
)
language sql stable security definer set search_path = '' as $$
  select i.id, i.title, i.body, i.planned_for, i.scheduled_at, i.status, c.name, c.platform
    from public.review_links l
    join public.content_items i on i.project_id = l.project_id
    left join public.channels c on c.id = i.channel_id and c.project_id = i.project_id
   where l.id = p_link_id
     and not i.is_suggestion
     and i.status in ('in_review', 'approved', 'scheduled', 'published')
     and (
       (l.item_id is not null and i.id = l.item_id)
       or (l.item_id is null and i.planned_for between l.period_start and l.period_end)
     )
   order by i.planned_for nulls last, i.created_at;
$$;
revoke all on function public.review_scope_items(uuid) from public, anon, authenticated;
grant execute on function public.review_scope_items(uuid) to service_role;

-- A live link for a raw token, or nothing.
create function public.review_link_by_token(p_token text) returns public.review_links
language sql stable security definer set search_path = '' as $$
  select * from public.review_links
   where token_hash = public.collab_token_hash(coalesce(p_token, ''))
     and revoked_at is null and expires_at > now();
$$;
revoke all on function public.review_link_by_token(text) from public, anon, authenticated;

-- What the public page renders. No brand brain, rules, members or metrics: only the brand name,
-- the scope and the posts in scope. Server only (secret key).
create function public.review_page(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_link public.review_links := public.review_link_by_token(p_token);
begin
  if v_link.id is null then
    return null;
  end if;
  return jsonb_build_object(
    'brand', (select p.name from public.projects p where p.id = v_link.project_id),
    'item_scope', v_link.item_id is not null,
    'period_start', v_link.period_start,
    'period_end', v_link.period_end,
    'expires_at', v_link.expires_at,
    'items', coalesce((select jsonb_agg(to_jsonb(s) order by s.planned_for nulls last, s.title) from public.review_scope_items(v_link.id) s), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.review_page(text) from public, anon, authenticated;
grant execute on function public.review_page(text) to service_role;

-- Guest decision from the public page. Re-validates token, scope and transition inside one
-- transaction: in_review → approved, or in_review → drafting with a required comment.
-- The content_items guards skip secret-key writes, so this function is the only protection here.
create function public.review_decide(
  p_token text, p_item_id uuid, p_decision text, p_guest_name text, p_comment text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_link public.review_links := public.review_link_by_token(p_token);
  v_name text := btrim(coalesce(p_guest_name, ''));
  v_comment text := btrim(coalesce(p_comment, ''));
  v_project uuid;
  v_status public.item_status;
begin
  if v_link.id is null then
    return 'invalid_link';
  end if;
  if p_decision not in ('approve', 'request_changes') then
    return 'invalid_decision';
  end if;
  if char_length(v_name) not between 1 and 60 then
    return 'invalid_name';
  end if;
  if p_decision = 'request_changes' and char_length(v_comment) not between 1 and 2000 then
    return 'comment_required';
  end if;
  if char_length(v_comment) > 2000 then
    return 'comment_too_long';
  end if;
  if not exists (select 1 from public.review_scope_items(v_link.id) s where s.id = p_item_id) then
    return 'not_in_scope';
  end if;
  -- At most 30 guest actions per link per minute.
  if (select count(*) from public.item_events e
       where e.review_link_id = v_link.id and e.created_at > now() - interval '1 minute') >= 30 then
    return 'rate_limited';
  end if;

  select project_id, status into v_project, v_status
    from public.content_items where id = p_item_id and project_id = v_link.project_id
    for update;
  if v_status is distinct from 'in_review' then
    return 'not_in_review';
  end if;

  perform set_config('postbrain.review_link', v_link.id::text, true);
  perform set_config('postbrain.guest_name', v_name, true);
  if v_comment <> '' then
    insert into public.item_comments (project_id, item_id, author_id, guest_name, review_link_id, kind, body)
    values (v_project, p_item_id, null, v_name, v_link.id,
            case when p_decision = 'approve' then 'comment' else 'changes_requested' end::public.comment_kind,
            v_comment);
  end if;
  update public.content_items
     set status = case when p_decision = 'approve' then 'approved' else 'drafting' end::public.item_status
   where id = p_item_id;
  update public.review_links set last_used_at = now() where id = v_link.id;
  perform set_config('postbrain.review_link', '', true);
  perform set_config('postbrain.guest_name', '', true);
  return case when p_decision = 'approve' then 'approved' else 'changes_requested' end;
end;
$$;
revoke all on function public.review_decide(text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.review_decide(text, uuid, text, text, text) to service_role;

-- ---------- 3. comments ----------
create type public.comment_kind as enum ('comment', 'changes_requested');

create table public.item_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  guest_name text check (char_length(guest_name) between 1 and 60),
  review_link_id uuid references public.review_links (id) on delete set null,
  kind public.comment_kind not null default 'comment',
  body text not null check (char_length(body) between 1 and 2000),
  mentions uuid[] not null default '{}' check (cardinality(mentions) <= 20),
  created_at timestamptz not null default now(),
  constraint item_comments_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade,
  -- A row is a member's or a guest's, never both.
  constraint item_comments_author_or_guest check (guest_name is null or author_id is null)
);
create index item_comments_item_idx on public.item_comments (item_id, created_at);

alter table public.item_comments enable row level security;
create policy item_comments_select on public.item_comments for select to authenticated
  using (public.is_project_member(project_id));
-- Any member (reviewers included) comments only as themselves, never as a guest.
create policy item_comments_insert on public.item_comments for insert to authenticated
  with check (
    public.is_project_member(project_id) and author_id = (select auth.uid())
    and guest_name is null and review_link_id is null
  );
create policy item_comments_delete on public.item_comments for delete to authenticated
  using (author_id = (select auth.uid()));
-- No update policy: comments are immutable.
revoke update on public.item_comments from anon, authenticated;

-- Authorship is set by the database: signed-in users can't write as someone else or as a guest.
-- Mentions must be members of the brand (otherwise a mention could reveal the post to a stranger).
create function public.guard_item_comment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    if new.author_id is distinct from (select auth.uid()) or new.guest_name is not null or new.review_link_id is not null then
      raise exception 'comments are posted as yourself' using errcode = '42501';
    end if;
  elsif new.author_id is null and new.guest_name is null then
    raise exception 'a comment needs an author or a guest name' using errcode = '23514';
  end if;
  new.mentions := coalesce((select array_agg(distinct m) from unnest(new.mentions) m), '{}');
  if exists (
    select 1 from unnest(new.mentions) m
     where not exists (select 1 from public.project_members pm where pm.project_id = new.project_id and pm.user_id = m)
  ) then
    raise exception 'you can only mention people on this brand' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger item_comments_guard before insert on public.item_comments
  for each row execute function public.guard_item_comment();

-- ---------- 4. activity log ----------
create type public.item_event_kind as enum ('status_changed', 'commented', 'changes_requested');

create table public.item_events (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid not null,
  kind public.item_event_kind not null,
  actor_id uuid references public.profiles (id) on delete set null,
  guest_name text check (char_length(guest_name) <= 60),
  review_link_id uuid references public.review_links (id) on delete set null,
  comment_id uuid references public.item_comments (id) on delete set null,
  from_status public.item_status,
  to_status public.item_status,
  created_at timestamptz not null default now(),
  constraint item_events_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade
);
create index item_events_item_idx on public.item_events (item_id, created_at);
create index item_events_link_idx on public.item_events (review_link_id, created_at) where review_link_id is not null;

alter table public.item_events enable row level security;
create policy item_events_select on public.item_events for select to authenticated
  using (public.is_project_member(project_id));
-- No write policies or grants: rows come only from the triggers below (append-only).
revoke insert, update, delete on public.item_events from anon, authenticated;

-- Guest identity is only honoured for server code (no auth.uid()), set by review_decide().
create function public.log_item_event(
  p_project_id uuid, p_item_id uuid, p_kind public.item_event_kind,
  p_from public.item_status, p_to public.item_status, p_comment_id uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_server boolean := (select auth.uid()) is null;
begin
  insert into public.item_events (project_id, item_id, kind, actor_id, guest_name, review_link_id, comment_id, from_status, to_status)
  values (
    p_project_id, p_item_id, p_kind,
    public.notification_actor(),
    case when v_server then nullif(current_setting('postbrain.guest_name', true), '') end,
    case when v_server then nullif(current_setting('postbrain.review_link', true), '')::uuid end,
    p_comment_id, p_from, p_to
  );
end;
$$;
revoke all on function public.log_item_event(uuid, uuid, public.item_event_kind, public.item_status, public.item_status, uuid)
  from public, anon, authenticated;

create function public.log_item_status_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    perform public.log_item_event(new.project_id, new.id, 'status_changed', old.status, new.status, null);
  end if;
  return new;
end;
$$;
revoke all on function public.log_item_status_event() from public, anon, authenticated;
create trigger content_items_log_status after update of status on public.content_items
  for each row execute function public.log_item_status_event();

create function public.log_item_comment_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.log_item_event(
    new.project_id, new.item_id,
    case when new.kind = 'changes_requested' then 'changes_requested' else 'commented' end::public.item_event_kind,
    null, null, new.id
  );
  return new;
end;
$$;
revoke all on function public.log_item_comment_event() from public, anon, authenticated;
create trigger item_comments_log_event after insert on public.item_comments
  for each row execute function public.log_item_comment_event();
