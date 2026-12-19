-- Account history import ("Your accounts" setup step, Channels → Import history).
-- Additive only. Members read; every write is server code (admin client) after its own owner/editor
-- check, re-checked right before writing (same pattern as market_briefs). No user write policies.

-- Rules can now come from the brand's own post history.
alter type public.rule_source add value if not exists 'history';

-- One import-and-learn run. The newest finished run holds the current "what we learned" result.
create table public.history_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  status text not null default 'running' check (status in ('running', 'learning', 'done', 'failed')),
  -- Plain-language error when the run failed; never a stack trace.
  message text check (char_length(message) <= 500),
  -- What we learned: findings, style profile, snippet suggestions (src/lib/history/learn.ts, zod-checked on read).
  insights jsonb check (insights is null or (jsonb_typeof(insights) = 'object' and octet_length(insights::text) <= 100000)),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index history_runs_project_idx on public.history_runs (project_id, created_at desc);
create trigger history_runs_lock_created_by before insert or update on public.history_runs
  for each row execute function public.lock_created_by();
alter table public.history_runs enable row level security;
create policy history_runs_select on public.history_runs for select to authenticated
  using (public.is_project_member(project_id));

-- One account read within a run (Telegram channel, YouTube channel or website), with live progress.
create table public.history_imports (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.history_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  channel_id uuid,
  platform text not null check (platform in ('telegram', 'youtube', 'website', 'instagram', 'linkedin', 'x')),
  -- The handle or URL that was read, as normalised by code.
  account text not null check (char_length(account) between 1 and 300),
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  posts_found integer not null default 0 check (posts_found >= 0),
  oldest_at timestamptz,
  message text check (char_length(message) <= 500),
  -- Numbers computed in code from the posts read (approximate public counters).
  stats jsonb check (stats is null or (jsonb_typeof(stats) = 'object' and octet_length(stats::text) <= 50000)),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint history_imports_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete set null (channel_id)
);
create index history_imports_run_idx on public.history_imports (run_id);
create index history_imports_channel_idx on public.history_imports (channel_id, finished_at desc);
alter table public.history_imports enable row level security;
create policy history_imports_select on public.history_imports for select to authenticated
  using (public.is_project_member(project_id));

-- The brand's own past posts: imported from public pages, pasted by the user, or a website summary.
create table public.imported_posts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  channel_id uuid,
  platform text not null check (platform in ('telegram', 'youtube', 'website', 'instagram', 'linkedin', 'x')),
  -- Message id, video id, page URL, or a hash of pasted text.
  external_id text not null check (char_length(external_id) between 1 and 300),
  url text check (char_length(url) <= 500),
  posted_at timestamptz,
  text text not null default '' check (char_length(text) <= 10000),
  -- Public counters at import time; approximate (Telegram rounds 1.2K). Null = not shown.
  views integer check (views >= 0),
  reactions integer check (reactions >= 0),
  forwards integer check (forwards >= 0),
  -- photo, video, document, poll, voice, link_preview, forwarded (Telegram); video (YouTube).
  media text[] not null default '{}' check (cardinality(media) <= 10),
  source text not null check (source in ('import', 'paste', 'web_summary')),
  imported_at timestamptz not null default now(),
  constraint imported_posts_unique unique (project_id, platform, external_id),
  constraint imported_posts_channel_same_project_fkey foreign key (channel_id, project_id)
    references public.channels (id, project_id) on delete set null (channel_id)
);
create index imported_posts_channel_idx on public.imported_posts (channel_id, posted_at desc);
create index imported_posts_project_idx on public.imported_posts (project_id, platform);
alter table public.imported_posts enable row level security;
create policy imported_posts_select on public.imported_posts for select to authenticated
  using (public.is_project_member(project_id));
