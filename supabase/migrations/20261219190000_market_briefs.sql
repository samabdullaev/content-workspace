-- Market research briefs (marketing loop stage 2). One row per research run; the newest row is the current brief.
-- Rows are written by server code with the signed-in user's session, so RLS applies. Briefs are history:
-- there are no update or delete policies (a project delete cascades).
create table public.market_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  -- The structured brief after code verified its citations (src/lib/ai/research.ts).
  brief jsonb not null check (jsonb_typeof(brief) = 'object' and octet_length(brief::text) <= 200000),
  -- [{title, url, kind}] sources the brief cites: web search results or public Telegram channels.
  sources jsonb not null default '[]' check (jsonb_typeof(sources) = 'array' and octet_length(sources::text) <= 50000),
  -- Per-channel numbers computed in code from public Telegram previews (approximate).
  channel_stats jsonb not null default '[]' check (jsonb_typeof(channel_stats) = 'array' and octet_length(channel_stats::text) <= 100000),
  -- What the user asked for: channel handles and notes, so "Run again" can start from them.
  inputs jsonb not null default '{}' check (jsonb_typeof(inputs) = 'object' and octet_length(inputs::text) <= 10000),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index market_briefs_project_idx on public.market_briefs (project_id, created_at desc);
create trigger market_briefs_lock_created_by before insert or update on public.market_briefs
  for each row execute function public.lock_created_by();

alter table public.market_briefs enable row level security;
create policy market_briefs_select on public.market_briefs for select to authenticated
  using (public.is_project_member(project_id));
create policy market_briefs_insert on public.market_briefs for insert to authenticated
  with check (public.can_edit_project(project_id));
