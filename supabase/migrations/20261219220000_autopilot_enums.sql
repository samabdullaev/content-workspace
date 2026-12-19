-- Autopilot (src/lib/autopilot): new enum values, in their own migration so the next one can use them.
-- Additive only.

-- Results read automatically from the public Telegram preview (t.me/s), approximate counters.
alter type public.metric_source add value if not exists 'telegram_preview';

-- Weekly "N posts ready for your OK" bot message.
alter type public.notification_kind add value if not exists 'autopilot_ready';
