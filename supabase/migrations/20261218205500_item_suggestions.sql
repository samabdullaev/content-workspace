-- AI-proposed ideas are stored as items awaiting review, so they survive refreshes.
-- They stay out of the plan until the user accepts them (is_suggestion = false).
alter table public.content_items add column is_suggestion boolean not null default false;
create index content_items_suggestions_idx on public.content_items (project_id) where is_suggestion;
