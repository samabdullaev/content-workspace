-- Each rubric gets one colour from a fixed, named palette (docs/design/design-direction.md).
create type public.rubric_color as enum ('butter', 'rose', 'sky', 'lilac', 'peach', 'mint');
alter table public.rubrics add column color public.rubric_color not null default 'butter';
