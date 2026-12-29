-- Optional idempotent install in existing MAKSTER Office staging project only.
-- No Meta write calls; no changes to publication cron #14 or ChatGPT Automations.
select cron.schedule('makster-office-77-creative','55 6 * * *',$job$
select net.http_post(
 url:='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-creative77',
 headers:=jsonb_build_object('Content-Type','application/json','x-makster-scheduler',
 (select decrypted_secret from vault.decrypted_secrets where name='makster_office_751_scheduler')),
 body:='{"lane":"render"}'::jsonb,timeout_milliseconds:=60000);
$job$)
where not exists(select 1 from cron.job where jobname='makster-office-77-creative');
