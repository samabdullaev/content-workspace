-- When learning from the post's edit last finished (rules proposed or not). Setup waits for proposed rules after
-- "send for approval"; without this it couldn't tell "still learning" from "done, nothing to learn" and kept
-- showing "learning…" for 90 s.
alter table public.content_items add column learned_at timestamptz;
