-- The language of the app's own words (menus, buttons), separate from the language posts are written in
-- (brand_profiles.languages). Null = follow the browser. The pb_lang cookie mirrors it for rendering.
alter table public.profiles
  add column ui_language text check (ui_language is null or ui_language in ('en', 'uz'));
