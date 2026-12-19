-- AI cost levers (docs/research/ai-costs.md). Additive only.

-- ---------- 1. cache and batch usage on ai_usage ----------
-- input_tokens stays "uncached input"; cache reads/writes are priced differently, so they get their own
-- columns. batch = the call ran through the Message Batches API (half price). Nullable: old rows predate them.
alter table public.ai_usage
  add column cache_read_tokens integer check (cache_read_tokens >= 0),
  add column cache_write_tokens integer check (cache_write_tokens >= 0),
  add column batch boolean not null default false;

-- ---------- 2. Autopilot batches ----------
-- Autopilot submits its draft-ahead requests as one Message Batch in a run and collects the results in a
-- later run (src/lib/autopilot/batch.ts). One open batch per brand. Server only: no client policies.
create table public.autopilot_batches (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null default 'draft' check (kind in ('draft')),
  -- Anthropic's message batch id (msgbatch_...).
  batch_id text not null unique,
  status text not null default 'submitted' check (status in ('submitted', 'collected', 'failed')),
  -- [{custom_id, item_id, usage_id}]: which content item and reserved ai_usage row each request belongs to.
  requests jsonb not null check (jsonb_typeof(requests) = 'array' and octet_length(requests::text) <= 20000),
  submitted_at timestamptz not null default now(),
  collected_at timestamptz,
  -- Per-request outcome counts once collected, e.g. {"saved": 3, "fallback": 1, "skipped": 0}.
  outcome jsonb
);
create unique index autopilot_batches_one_open on public.autopilot_batches (project_id, kind) where status = 'submitted';
alter table public.autopilot_batches enable row level security;
revoke all on public.autopilot_batches from anon, authenticated;
