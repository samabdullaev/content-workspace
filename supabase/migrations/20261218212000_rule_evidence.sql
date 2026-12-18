-- Why a rule was proposed: the short before → after edit it was learned from.
alter table public.brand_rules add column evidence text check (char_length(evidence) <= 600);
