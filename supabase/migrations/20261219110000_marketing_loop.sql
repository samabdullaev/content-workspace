-- Full marketing loop: per-channel instructions, platform fields, results, library snippets.
-- Additive only. RLS follows the existing pattern: members read, owners/editors write.

-- 1. Channels: how to write for this channel (language and channel already exist).
alter table public.channels add column instructions text check (char_length(instructions) <= 1000);

-- 2. Posts: platform-specific extras (e.g. YouTube title/description/tags/thumbnail brief), validated in code.
alter table public.content_items add column platform_fields jsonb not null default '{}'::jsonb;

-- 3. Results: manual metrics per published post. Rows, not columns, so later captures don't overwrite earlier ones.
create type public.metric_source as enum ('manual');
create table public.post_metrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  item_id uuid not null,
  captured_at timestamptz not null default now(),
  views integer check (views >= 0),
  reactions integer check (reactions >= 0),
  shares integer check (shares >= 0),
  comments integer check (comments >= 0),
  clicks integer check (clicks >= 0),
  leads integer check (leads >= 0),
  felt_right boolean,
  note text check (char_length(note) <= 500),
  source public.metric_source not null default 'manual',
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  constraint post_metrics_item_same_project_fkey foreign key (item_id, project_id)
    references public.content_items (id, project_id) on delete cascade
);
create index post_metrics_item_idx on public.post_metrics (item_id, captured_at desc);
create index post_metrics_project_idx on public.post_metrics (project_id, captured_at desc);
alter table public.post_metrics enable row level security;
create policy post_metrics_select on public.post_metrics for select to authenticated
  using (public.is_project_member(project_id));
create policy post_metrics_write on public.post_metrics for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- Channel size per month, so views can be compared to audience size.
create table public.channel_snapshots (
  project_id uuid not null references public.projects (id) on delete cascade,
  channel_id uuid not null,
  captured_on date not null,
  subscribers integer not null check (subscribers >= 0),
  primary key (channel_id, captured_on),
  constraint channel_snapshots_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete cascade
);
alter table public.channel_snapshots enable row level security;
create policy channel_snapshots_select on public.channel_snapshots for select to authenticated
  using (public.is_project_member(project_id));
create policy channel_snapshots_write on public.channel_snapshots for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- Rules can now come from results ("what worked").
alter type public.rule_source add value if not exists 'results';

-- 4. Library v0: text assets only (snippets inserted verbatim by code, glossary terms, reference posts).
-- Files (logos, photos, documents) come later with Storage; the kind enum already names them.
create type public.asset_kind as enum ('snippet', 'glossary', 'reference_post', 'logo', 'colour', 'font', 'photo', 'template', 'document');
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind public.asset_kind not null,
  name text not null check (char_length(name) between 1 and 120),
  text_value text check (char_length(text_value) <= 4000),
  storage_path text check (char_length(storage_path) <= 300),
  mime_type text check (char_length(mime_type) <= 100),
  size_bytes integer check (size_bytes between 0 and 10485760),
  channel_id uuid,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assets_one_value check ((storage_path is null) <> (text_value is null)),
  constraint assets_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete set null (channel_id)
);
create index assets_project_idx on public.assets (project_id, kind);
create trigger assets_updated_at before update on public.assets
  for each row execute function public.set_updated_at();
alter table public.assets enable row level security;
create policy assets_select on public.assets for select to authenticated
  using (public.is_project_member(project_id));
create policy assets_write on public.assets for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));
