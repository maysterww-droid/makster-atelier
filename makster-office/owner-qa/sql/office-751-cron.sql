-- STAGING ONLY: do not run against production, nor overwrite any existing automation.
-- The staging Edge endpoint is restricted to SHA256 of this Vault secret.
-- Provision exactly once; deploy index-751 with the matching hash (never raw token).
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'makster_office_751_scheduler','Only staging Office 7.5.1 bounded cron invocation')
where not exists(select 1 from vault.secrets where name='makster_office_751_scheduler');
-- Existing deployed job is deliberately not overwritten by this file.
-- cron.schedule('makster-office-751-daily-creative','10 7 * * *', $cmd$...$cmd$)
-- Actual executed SQL uses pg_net and a lookup of the secret at execution time.
-- Dedicated daily lane: creative; test lanes: heartbeat, creative; first-live-guard at 23.12.2026 16:45,16:59,17:00 UTC.
-- first-live-guard is read-only and fail closed, not a publishing executor.
