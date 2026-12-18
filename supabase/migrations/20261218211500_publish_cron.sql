-- Every minute, ask the app to publish posts whose scheduled time has come.
-- The endpoint URL and its secret live in Supabase Vault (set once outside git):
--   select vault.create_secret('<CRON_SECRET>', 'publish_cron_secret');
--   select vault.create_secret('https://postbrain-app.vercel.app/api/cron/publish', 'publish_cron_url');
create extension if not exists pg_cron;
create extension if not exists pg_net;

create function public.trigger_publish_cron() returns void
language plpgsql security definer set search_path = '' as $$
declare
  endpoint text;
  secret text;
begin
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'publish_cron_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'publish_cron_secret';
  if endpoint is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := endpoint,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;

revoke all on function public.trigger_publish_cron() from public, anon, authenticated;

select cron.schedule('postbrain-publish', '* * * * *', 'select public.trigger_publish_cron()');
