-- STAGING ONLY: do not run against production, nor overwrite any existing automation.
-- The staging Edge endpoint is restricted to SHA256 of this Vault secret.
-- Provision exactly once; deploy index-751 with the matching hash (never raw token).
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'makster_office_751_scheduler','Only staging Office 7.5.1 bounded cron invocation')
where not exists(select 1 from vault.secrets where name='makster_office_751_scheduler');
-- Existing deployed job is deliberately not overwritten by this file.
-- cron.schedule('makster-office-751-daily-creative','10 7 * * *', $cmd$...$cmd$)
-- Actual executed SQL uses pg_net and a lookup of the secret at execution time.
-- Dedicated daily lane: creative; test lanes: heartbeat, creative; first-live-guard at 23.12.2026 16:45,16:59,17:00 UTC.
-- The original guard was read-only; the current owner-approved replacement is below.

-- OWNER DECISION: COMPLETE METRICOOL INDEPENDENCE. Update only jobs introduced in 7.5.1.
-- Existing 731 dry-run and other tasks must not be modified.
select cron.schedule('makster-office-751-first-live-guard','45,55 16 23 12 *',$cmd$
select net.http_post(
 url:='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa751?route=/independent751/tick',
 headers:=jsonb_build_object('content-type','application/json','x-makster-scheduler',(select decrypted_secret from vault.decrypted_secrets where name='makster_office_751_scheduler')),
 body:=jsonb_build_object('lane','first-live-prepare'),timeout_milliseconds:=30000)
where now() >= '2026-12-23T16:45Z'::timestamptz and now() < '2026-12-23T17:00Z'::timestamptz
and exists(select 1 from public.makster_growth_sync_snapshots s cross join lateral jsonb_array_elements(s.data_json->'state'->'officeContent') r where s.id='70000000-0000-4000-a000-000000000001' and r->>'id'='de4b4f13-6f8f-48fa-afd5-990bd5d02228' and r->'smm'->'firstLive'->>'phase'='AUTHORIZED');
$cmd$);
select cron.schedule('makster-office-751-first-live-exact-guard','0 17 23 12 *',$cmd$
select net.http_post(url:='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa751?route=/independent751/tick',
headers:=jsonb_build_object('content-type','application/json','x-makster-scheduler',(select decrypted_secret from vault.decrypted_secrets where name='makster_office_751_scheduler')),
body:=jsonb_build_object('lane','first-live-dispatch'),timeout_milliseconds:=30000)
where now() >= '2026-12-23T17:00Z'::timestamptz and now() < '2026-12-23T17:01Z'::timestamptz;
$cmd$);
select cron.schedule('makster-office-751-first-live-reconcile','3,15 17 23 12 *',$cmd$
select net.http_post(url:='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa751?route=/independent751/tick',
headers:=jsonb_build_object('content-type','application/json','x-makster-scheduler',(select decrypted_secret from vault.decrypted_secrets where name='makster_office_751_scheduler')),
body:=jsonb_build_object('lane','first-live-reconcile'),timeout_milliseconds:=30000)
where now() >= '2026-12-23T17:03Z'::timestamptz and now() < '2026-12-23T17:16Z'::timestamptz;
$cmd$);
