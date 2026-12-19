-- In-app notifications (the sidebar bell). Additive.
--   1. notifications.read_at: when the user read it in the app. Telegram delivery (sent_at/error) is separate.
--   2. Users mark their own rows read only through mark_notifications_read(): no UPDATE policy, so no
--      other column (and no other user's row) can be changed from the browser.
--   3. Post events are now queued for every member who should hear about them, not only Telegram-linked
--      ones, so the bell works without the bot. /api/cron/notify already skips unlinked users
--      ("skipped: not linked"), so nothing extra is sent to Telegram.

alter table public.notifications add column read_at timestamptz;
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- p_ids null = mark all of the caller's notifications read. Returns how many changed.
create function public.mark_notifications_read(p_ids bigint[] default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_count integer;
begin
  if v_user is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  update public.notifications
     set read_at = now()
   where user_id = v_user
     and read_at is null
     and (p_ids is null or id = any (p_ids));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.mark_notifications_read(bigint[]) from public, anon;
grant execute on function public.mark_notifications_read(bigint[]) to authenticated;

-- Same rules as 20261219152500_telegram_bot.sql, minus the telegram_links join.
create or replace function public.enqueue_item_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := public.notification_actor();
  v_kind public.notification_kind;
  v_payload jsonb := jsonb_build_object('actor_id', v_actor);
begin
  if new.status = 'in_review' and old.status in ('idea', 'drafting') then
    -- Sent for review: everyone on the brand who can approve (any member), except the sender.
    insert into public.notifications (user_id, project_id, item_id, kind, payload)
    select m.user_id, new.project_id, new.id, 'review_requested', v_payload
      from public.project_members m
     where m.project_id = new.project_id and m.user_id is distinct from v_actor
    on conflict do nothing;
    return new;
  end if;

  if new.status = 'approved' and old.status = 'in_review' then
    v_kind := 'approved';
  elsif new.status = 'published' and old.status <> 'published' then
    v_kind := 'published';
  elsif new.publish_error is not null and new.publish_error is distinct from old.publish_error then
    v_kind := 'publish_failed';
    v_payload := v_payload || jsonb_build_object('error', new.publish_error);
  else
    return new;
  end if;

  -- Approved / published / failed: the author, the assignee, and the brand's owners and editors,
  -- as long as they are still members. Never the person who acted.
  insert into public.notifications (user_id, project_id, item_id, kind, payload)
  select m.user_id, new.project_id, new.id, v_kind, v_payload
    from public.project_members m
   where m.project_id = new.project_id
     and m.user_id is distinct from v_actor
     and (m.role in ('owner', 'editor') or m.user_id = new.created_by or m.user_id = new.assignee_id)
  on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.enqueue_item_notifications() from public, anon, authenticated;
