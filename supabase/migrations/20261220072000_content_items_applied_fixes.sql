-- Check with brain fixes the founder applied ([{from, to}]): they come from rules the brain already has, so
-- "learn from my edit" applies them to the AI draft before comparing, and never turns them into new rules.
alter table public.content_items
  add column applied_fixes jsonb not null default '[]'::jsonb
  check (jsonb_typeof(applied_fixes) = 'array' and octet_length(applied_fixes::text) <= 40000);
