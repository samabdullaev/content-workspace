-- When the brand's month was last planned with AI (Plan with AI / setup's "Your first month").
-- Setup's "month" step used to infer this from waiting ideas, so accepting them ("Add all") made the step undone again.
alter table public.projects add column month_planned_at timestamptz;

-- Brands whose month was already planned: waiting AI-plan ideas, or ideas accepted from a plan (AI-made, dated after
-- the day they were created, which the setup's first post never is).
update public.projects p
set month_planned_at = now()
where exists (
  select 1 from public.content_items c
  where c.project_id = p.id
    and c.source = 'ai_plan'
    and (c.is_suggestion or c.planned_for > (c.created_at at time zone 'Asia/Tashkent')::date)
);
