-- Learning from the user's own AI assistant (MCP tools propose_rule and submit_draft, docs/api.md).
-- Additive only. The brain stays in Postbrain; the user writes wherever they like. We never read their chats:
-- the assistant sends only a proposed rule with the user's own words as evidence, or a finished draft.
--
-- Both writes are server-only functions keyed by the API key id, so the key's live brand access
-- (api_key_brands: membership, owner/editor role, key scope and brand list) is checked inside the database,
-- in the same transaction as the write.

-- ---------- 1. who wrote a draft option ----------
-- The assistant's name for options with label 'agent' ("Claude", "Cursor"); null for Postbrain's own drafts.
alter table public.draft_options add column agent_name text
  check (agent_name is null or (label = 'agent' and char_length(agent_name) between 1 and 40));

-- ---------- 2. rule dedupe key ----------
-- Lower case, punctuation and spacing collapsed. Never strips letters, so Uzbek (Latin and Cyrillic) and
-- Russian rules compare safely whatever the database locale treats as alphanumeric.
create function public.rule_text_key(p_text text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(lower(coalesce(p_text, '')), '[[:space:][:punct:]ʻʼ‘’“”«»„—–…`´]+', ' ', 'g'));
$$;
revoke all on function public.rule_text_key(text) from public, anon;
grant execute on function public.rule_text_key(text) to authenticated, service_role;

-- ---------- 3. propose_rule ----------
-- Inserts one proposed rule with source 'agent', or reports the existing rule with the same text (active,
-- proposed or dismissed: a dismissed rule is never proposed again). Limits per brand: 10 agent proposals
-- an hour and 20 waiting for an answer at once.
create function public.agent_propose_rule(
  p_key_id uuid,
  p_project_id uuid,
  p_kind public.rule_kind,
  p_text text,
  p_evidence text,
  p_item_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_text text := btrim(coalesce(p_text, ''));
  v_evidence text := btrim(coalesce(p_evidence, ''));
  v_key text;
  v_can_write boolean;
  v_existing record;
  v_id uuid;
begin
  select b.can_write into v_can_write from public.api_key_brands(p_key_id) b where b.project_id = p_project_id;
  if v_can_write is null then
    raise exception 'No such brand for this key.' using errcode = 'P0002';
  end if;
  if not v_can_write then
    raise exception 'Only owners and editors with a read-and-write key can propose rules.' using errcode = '42501';
  end if;
  if char_length(v_text) not between 3 and 500 then
    raise exception 'Write the rule in 3 to 500 characters.' using errcode = '22023';
  end if;
  if char_length(v_evidence) not between 1 and 600 then
    raise exception 'Add the user''s words as evidence (up to 600 characters).' using errcode = '22023';
  end if;
  if p_item_id is not null
     and not exists (select 1 from public.content_items i where i.id = p_item_id and i.project_id = p_project_id) then
    raise exception 'Post not found on this brand.' using errcode = 'P0002';
  end if;
  v_key := public.rule_text_key(v_text);
  if v_key = '' then
    raise exception 'Write the rule in words.' using errcode = '22023';
  end if;

  -- One writer per brand at a time, so two identical calls can't both insert.
  perform pg_advisory_xact_lock(hashtextextended('agent_rules:' || p_project_id::text, 0));

  select r.id, r.status into v_existing
    from public.brand_rules r
   where r.project_id = p_project_id and public.rule_text_key(r.text) = v_key
   order by r.created_at
   limit 1;
  if found then
    return jsonb_build_object('result', 'duplicate', 'rule_id', v_existing.id, 'status', v_existing.status);
  end if;

  if (select count(*) from public.brand_rules r
       where r.project_id = p_project_id and r.source = 'agent' and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many rule proposals for this brand in the last hour (10). Try again later.' using errcode = '54000';
  end if;
  if (select count(*) from public.brand_rules r
       where r.project_id = p_project_id and r.source = 'agent' and r.status = 'proposed') >= 20 then
    raise exception '20 proposed rules from assistants are waiting for an answer on this brand. Ask the user to review them in Postbrain (Brain) first.' using errcode = '54000';
  end if;

  insert into public.brand_rules (project_id, kind, text, evidence, source, status, item_id)
  values (p_project_id, p_kind, v_text, v_evidence, 'agent', 'proposed', p_item_id)
  returning id into v_id;
  return jsonb_build_object('result', 'proposed', 'rule_id', v_id, 'status', 'proposed');
end;
$$;
revoke all on function public.agent_propose_rule(uuid, uuid, public.rule_kind, text, text, uuid) from public, anon, authenticated;
grant execute on function public.agent_propose_rule(uuid, uuid, public.rule_kind, text, text, uuid) to service_role;

-- ---------- 4. submit_draft ----------
-- Stores the assistant's draft as the post's chosen option (one 'agent' option per post: a new submission
-- replaces the last one; Postbrain's own options stay, unpicked), sets the post text to it and moves
-- idea / in review → drafting. When the user edits and the post leaves editing, the editor's learn-from-edit
-- step compares the saved text with this chosen option, as for Postbrain's own drafts.
create function public.agent_submit_draft(p_key_id uuid, p_item_id uuid, p_body text, p_agent_name text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_item record;
  v_can_write boolean;
  v_name text := nullif(btrim(coalesce(p_agent_name, '')), '');
  v_option uuid;
begin
  select i.id, i.project_id, i.status into v_item from public.content_items i where i.id = p_item_id for update;
  if found then
    select b.can_write into v_can_write from public.api_key_brands(p_key_id) b where b.project_id = v_item.project_id;
  end if;
  -- Same answer for "doesn't exist" and "not yours", so ids can't be probed.
  if v_can_write is null then
    raise exception 'Post not found.' using errcode = 'P0002';
  end if;
  if not v_can_write then
    raise exception 'Only owners and editors with a read-and-write key can submit drafts.' using errcode = '42501';
  end if;
  if v_item.status not in ('idea', 'drafting', 'in_review') then
    raise exception 'This post is %; drafts can be submitted for ideas and posts in drafting or review.', v_item.status using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 20000 then
    raise exception 'The draft must be 1 to 20000 characters.' using errcode = '22023';
  end if;
  if v_name is not null and char_length(v_name) > 40 then
    raise exception 'agent_name is up to 40 characters.' using errcode = '22023';
  end if;

  delete from public.draft_options o where o.item_id = p_item_id and o.label = 'agent';
  update public.draft_options o set chosen = false where o.item_id = p_item_id and o.chosen;
  insert into public.draft_options (item_id, label, body, chosen, agent_name)
  values (p_item_id, 'agent', p_body, true, v_name)
  returning id into v_option;
  update public.content_items i set body = p_body, status = 'drafting' where i.id = p_item_id;
  return jsonb_build_object('option_id', v_option, 'status', 'drafting', 'previous_status', v_item.status);
end;
$$;
revoke all on function public.agent_submit_draft(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.agent_submit_draft(uuid, uuid, text, text) to service_role;
