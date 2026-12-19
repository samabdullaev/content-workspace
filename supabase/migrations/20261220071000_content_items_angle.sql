-- The AI's planned angle for an idea (month plan, Autopilot, campaign chain, setup ideas): a direction, not facts.
-- It used to be stored in raw_input, which the editor labels "what actually happened" and the drafting prompt treats
-- as the founder's facts. raw_input now holds only what the founder (or their agent) wrote.
alter table public.content_items
  add column angle text check (angle is null or char_length(angle) <= 1000);

-- Untouched AI ideas (no drafts yet): their raw_input is the AI's angle, so move it.
update public.content_items c
set angle = left(c.raw_input, 1000), raw_input = null
where c.source in ('ai_plan', 'campaign')
  and c.raw_input is not null
  and c.status = 'idea'
  and not exists (select 1 from public.draft_options d where d.item_id = c.id);
