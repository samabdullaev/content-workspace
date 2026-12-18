-- Postbrain initial schema (spec v3, docs/mvp-spec.md §9).
-- Enum values are the single source of truth; TypeScript types are generated from this schema.

-- ---------- enums ----------
create type public.project_type as enum ('personal', 'startup', 'community', 'other');
create type public.member_role as enum ('owner', 'editor', 'reviewer');
create type public.content_language as enum ('en', 'uz', 'uz_cyrl', 'ru');
create type public.platform as enum ('telegram', 'linkedin', 'instagram', 'youtube', 'x');
create type public.content_goal as enum (
  'awareness', 'reach', 'engagement', 'trust', 'value', 'traffic', 'sales', 'community_growth'
);
create type public.content_format as enum (
  'post', 'carousel', 'reels', 'stories', 'video', 'shorts', 'article', 'poll', 'poster', 'photo_dump', 'live', 'forward'
);
create type public.item_status as enum (
  'idea', 'drafting', 'in_review', 'approved', 'scheduled', 'published', 'archived'
);
create type public.idea_source as enum (
  'team', 'audience_request', 'event_feedback', 'comments', 'trend', 'other_brand', 'analytics',
  'ai_plan', 'campaign', 'capture_bot', 'mcp'
);
create type public.rule_kind as enum ('never', 'always', 'style');
create type public.rule_source as enum ('onboarding', 'edit', 'manual');
create type public.rule_status as enum ('proposed', 'active', 'dismissed');
create type public.option_label as enum ('typical', 'bold', 'rare');
create type public.campaign_type as enum ('event', 'launch', 'other');
create type public.campaign_status as enum ('planned', 'done', 'cancelled');
create type public.onboarding_path as enum ('import', 'scratch');

-- ---------- helpers ----------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type public.project_type not null default 'other',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_owner_idx on public.projects (owner_id);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index project_members_user_idx on public.project_members (user_id);

create table public.brand_profiles (
  project_id uuid primary key references public.projects (id) on delete cascade,
  message text,
  essence text,
  character text,
  "values" text[] not null default '{}',
  rational_benefits text,
  emotional_benefits text,
  attributes text,
  usp text,
  audience_demographics text,
  audience_psychographics text,
  audience_pains text,
  audience_goals text,
  voice_samples text[] not null default '{}',
  languages public.content_language[] not null default '{en}',
  main_goal text,
  kpi text,
  publishing_rhythm text,
  onboarding_path public.onboarding_path,
  updated_at timestamptz not null default now()
);

create table public.brand_rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind public.rule_kind not null default 'never',
  text text not null check (char_length(text) between 1 and 500),
  source public.rule_source not null default 'manual',
  status public.rule_status not null default 'active',
  created_at timestamptz not null default now()
);
create index brand_rules_project_idx on public.brand_rules (project_id, status);

create table public.channels (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  platform public.platform not null,
  name text not null check (char_length(name) between 1 and 80),
  handle text,
  language public.content_language not null default 'en',
  role text,
  external_id text,
  created_at timestamptz not null default now()
);
create index channels_project_idx on public.channels (project_id);

create table public.rubrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  channel_id uuid references public.channels (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  goal public.content_goal not null,
  format public.content_format not null,
  per_month integer not null default 4 check (per_month between 0 and 60),
  description text,
  default_framework text,
  reference_urls text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index rubrics_project_idx on public.rubrics (project_id);
create index rubrics_channel_idx on public.rubrics (channel_id);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  type public.campaign_type not null default 'event',
  starts_at timestamptz not null,
  details text,
  status public.campaign_status not null default 'planned',
  created_at timestamptz not null default now()
);
create index campaigns_project_idx on public.campaigns (project_id, starts_at);

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  rubric_id uuid references public.rubrics (id) on delete set null,
  channel_id uuid references public.channels (id) on delete set null,
  campaign_id uuid references public.campaigns (id) on delete set null,
  parent_id uuid references public.content_items (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  raw_input text,
  source public.idea_source not null default 'team',
  body text,
  language public.content_language not null default 'en',
  framework text,
  headline_type text,
  status public.item_status not null default 'idea',
  planned_for date,
  scheduled_at timestamptz,
  published_at timestamptz,
  external_post_id text,
  check_text boolean not null default false,
  check_media boolean not null default false,
  check_design boolean not null default false,
  assignee_id uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index content_items_project_idx on public.content_items (project_id, status);
create index content_items_planned_idx on public.content_items (project_id, planned_for);
create index content_items_due_idx on public.content_items (scheduled_at) where status = 'scheduled';
create index content_items_rubric_idx on public.content_items (rubric_id);
create index content_items_channel_idx on public.content_items (channel_id);
create index content_items_campaign_idx on public.content_items (campaign_id);
create index content_items_parent_idx on public.content_items (parent_id);

create table public.draft_options (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.content_items (id) on delete cascade,
  label public.option_label not null,
  body text not null,
  chosen boolean not null default false,
  created_at timestamptz not null default now()
);
create index draft_options_item_idx on public.draft_options (item_id);

-- Every AI call is logged: per-user daily cap and cost visibility.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  action text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, created_at);

-- ---------- updated_at triggers ----------
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger brand_profiles_updated_at before update on public.brand_profiles
  for each row execute function public.set_updated_at();
create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();

-- ---------- auth + project bootstrap triggers ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_new_project() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.project_members (project_id, user_id, role) values (new.id, new.owner_id, 'owner');
  insert into public.brand_profiles (project_id) values (new.id);
  return new;
end;
$$;
create trigger on_project_created after insert on public.projects
  for each row execute function public.handle_new_project();

-- ---------- access helpers (security definer avoids RLS recursion) ----------
create function public.is_project_member(p_project_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = p_project_id and m.user_id = (select auth.uid())
  );
$$;

create function public.can_edit_project(p_project_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = p_project_id and m.user_id = (select auth.uid())
      and m.role in ('owner', 'editor')
  );
$$;

create function public.is_project_owner(p_project_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.project_members m
    where m.project_id = p_project_id and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.brand_rules enable row level security;
alter table public.channels enable row level security;
alter table public.rubrics enable row level security;
alter table public.campaigns enable row level security;
alter table public.content_items enable row level security;
alter table public.draft_options enable row level security;
alter table public.ai_usage enable row level security;

-- profiles: see yourself and people you share a project with; edit only yourself
create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or exists (
    select 1 from public.project_members mine
    join public.project_members theirs on theirs.project_id = mine.project_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
  )
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- projects
create policy projects_select on public.projects for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_project_member(id));
create policy projects_insert on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy projects_update on public.projects for update to authenticated
  using (public.can_edit_project(id)) with check (public.can_edit_project(id));
create policy projects_delete on public.projects for delete to authenticated
  using (public.is_project_owner(id));

-- members: members can see the team; only owners manage it
create policy members_select on public.project_members for select to authenticated
  using (public.is_project_member(project_id));
create policy members_insert on public.project_members for insert to authenticated
  with check (public.is_project_owner(project_id));
create policy members_update on public.project_members for update to authenticated
  using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id));
create policy members_delete on public.project_members for delete to authenticated
  using (public.is_project_owner(project_id) and user_id <> (select auth.uid()));

-- brand profile: one row per project, created by trigger
create policy brand_profiles_select on public.brand_profiles for select to authenticated
  using (public.is_project_member(project_id));
create policy brand_profiles_update on public.brand_profiles for update to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- project-scoped tables: members read, owners/editors write
create policy brand_rules_select on public.brand_rules for select to authenticated
  using (public.is_project_member(project_id));
create policy brand_rules_write on public.brand_rules for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

create policy channels_select on public.channels for select to authenticated
  using (public.is_project_member(project_id));
create policy channels_write on public.channels for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

create policy rubrics_select on public.rubrics for select to authenticated
  using (public.is_project_member(project_id));
create policy rubrics_write on public.rubrics for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

create policy campaigns_select on public.campaigns for select to authenticated
  using (public.is_project_member(project_id));
create policy campaigns_write on public.campaigns for all to authenticated
  using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

-- content: reviewers may also update (to approve / send back)
create policy content_items_select on public.content_items for select to authenticated
  using (public.is_project_member(project_id));
create policy content_items_insert on public.content_items for insert to authenticated
  with check (public.can_edit_project(project_id));
create policy content_items_update on public.content_items for update to authenticated
  using (public.is_project_member(project_id)) with check (public.is_project_member(project_id));
create policy content_items_delete on public.content_items for delete to authenticated
  using (public.can_edit_project(project_id));

create policy draft_options_select on public.draft_options for select to authenticated using (
  exists (select 1 from public.content_items i where i.id = item_id and public.is_project_member(i.project_id))
);
create policy draft_options_write on public.draft_options for all to authenticated using (
  exists (select 1 from public.content_items i where i.id = item_id and public.can_edit_project(i.project_id))
) with check (
  exists (select 1 from public.content_items i where i.id = item_id and public.can_edit_project(i.project_id))
);

-- ai_usage: users see their own usage; rows are written by the server with the secret key
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));
