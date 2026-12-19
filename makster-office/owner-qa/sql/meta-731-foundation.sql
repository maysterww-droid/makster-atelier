-- MAKSTER Office staging only. No changes to application production data or existing jobs.
create schema if not exists makster_office_private;
revoke all on schema makster_office_private from public, anon, authenticated;
create table makster_office_private.oauth_states (
 state_hash text primary key check(length(state_hash)=64), owner_hash text not null,
 expires_at timestamptz not null, used_at timestamptz
);
create table makster_office_private.meta_connection (
 singleton boolean primary key default true check(singleton), secret_id uuid,
 metadata jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
create table makster_office_private.publish_leases (
 job_id uuid not null, network text not null check(network in('instagram','facebook')),
 run_id uuid not null, lease_until timestamptz not null, phase text not null,
 intermediate jsonb not null default '{}'::jsonb, primary key(job_id,network)
);
create table makster_office_private.worker_runs (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 mode text not null default 'DRY_RUN' check(mode='DRY_RUN'), result jsonb not null
);
create table makster_office_private.deletion_receipts (
 confirmation_code uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
 status text not null default 'COMPLETED'
);
alter table makster_office_private.oauth_states enable row level security;
alter table makster_office_private.meta_connection enable row level security;
alter table makster_office_private.publish_leases enable row level security;
alter table makster_office_private.worker_runs enable row level security;
alter table makster_office_private.deletion_receipts enable row level security;
revoke all on all tables in schema makster_office_private from public,anon,authenticated;

create or replace function public.makster_office_meta_private(op text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,makster_office_private as $$
declare sid uuid; oldid uuid; st makster_office_private.oauth_states; result jsonb; checkpoint jsonb; job jsonb; pkg jsonb; n text; run uuid:=gen_random_uuid(); observations jsonb:='[]'; now_at timestamptz:=clock_timestamp(); approval boolean; acquired integer;
begin
 if op='state_put' then
  if length(args->>'stateHash')<>64 or length(args->>'ownerSession')<>64 then raise exception 'INVALID_STATE'; end if;
  insert into makster_office_private.oauth_states(state_hash,owner_hash,expires_at) values(args->>'stateHash',args->>'ownerSession',now()+interval '10 minutes'); return '{"ok":true}';
 elsif op='state_consume' then
  update makster_office_private.oauth_states set used_at=now() where state_hash=args->>'stateHash' and used_at is null and expires_at>now() returning * into st;
  if not found then return 'null'; end if;
  return jsonb_build_object('ownerSession',st.owner_hash,'expiresAt',extract(epoch from st.expires_at)*1000,'used',false);
 elsif op='grant_put' then
  if args->'metadata'->>'pageId' is distinct from '1237118069479016' or args->'metadata'->>'username' is distinct from 'maksteratelier' then raise exception 'MAKSTER_ACCOUNT_REQUIRED'; end if;
  select secret_id into oldid from makster_office_private.meta_connection where singleton;
  sid:=vault.create_secret((args->'grant')::text,'makster_office_meta_grant_'||gen_random_uuid()::text,'MAKSTER Office only; never expose to client');
  insert into makster_office_private.meta_connection(singleton,secret_id,metadata) values(true,sid,args->'metadata') on conflict(singleton) do update set secret_id=excluded.secret_id,metadata=excluded.metadata,updated_at=now();
  if oldid is not null then delete from vault.secrets where id=oldid; end if; return '{"ok":true}';
 elsif op='grant_get' then
  select d.decrypted_secret::jsonb into result from makster_office_private.meta_connection c join vault.decrypted_secrets d on d.id=c.secret_id where c.singleton; return coalesce(result,'null'::jsonb);
 elsif op='status' then
  select metadata||jsonb_build_object('hasToken',secret_id is not null,'updatedAt',updated_at) into result from makster_office_private.meta_connection where singleton;
  return jsonb_build_object('connection',coalesce(result,'{"status":"NOT_CONNECTED","hasToken":false}'::jsonb),'worker',jsonb_build_object('mode','DRY_RUN','lastRun',(select jsonb_build_object('at',created_at,'result',r.result) from makster_office_private.worker_runs r order by created_at desc limit 1),'cronInstalled',exists(select 1 from cron.job where jobname='makster-office-731-dry-run'),'cronActive',exists(select 1 from cron.job where jobname='makster-office-731-dry-run' and active)));
 elsif op='revoke_local' then
  select secret_id into oldid from makster_office_private.meta_connection where singleton;
  update makster_office_private.meta_connection set secret_id=null,metadata=metadata||'{"status":"AUTHORIZATION_REQUIRED","revoked":true}',updated_at=now() where singleton;
  if oldid is not null then delete from vault.secrets where id=oldid; end if; return '{"ok":true}';
 elsif op='deletion_receipt' then
  insert into makster_office_private.deletion_receipts default values returning confirmation_code into sid;return jsonb_build_object('confirmation_code',sid);
 elsif op='deletion_status' then
  select jsonb_build_object('status',status) into result from makster_office_private.deletion_receipts where confirmation_code=(args->>'code')::uuid;return coalesce(result,'{"status":"NOT_FOUND"}');
 elsif op='lease_claim' then
  if args->>'network' not in('instagram','facebook') then raise exception 'INVALID_NETWORK'; end if;
  insert into makster_office_private.publish_leases(job_id,network,run_id,lease_until,phase) values((args->>'jobId')::uuid,args->>'network',(args->>'runId')::uuid,now()+interval '90 seconds','CLAIMED') on conflict(job_id,network) do update set run_id=excluded.run_id,lease_until=excluded.lease_until,phase=case when makster_office_private.publish_leases.phase='DRY_RUN_COMPLETE' then 'CLAIMED' else 'RECONCILE_REQUIRED' end where makster_office_private.publish_leases.lease_until<now();
  get diagnostics acquired=row_count;return jsonb_build_object('acquired',acquired=1);
 elsif op='lease_stage' then
  if coalesce(args->'intermediate','{}'::jsonb)::text ~* 'access_token|bearer|secret|signedurl' then raise exception 'NO_SECRETS_IN_STAGE'; end if;
  update makster_office_private.publish_leases set phase=args->>'phase',intermediate=coalesce(args->'intermediate','{}') where job_id=(args->>'jobId')::uuid and network=args->>'network' and run_id=(args->>'runId')::uuid and lease_until>now();
  get diagnostics acquired=row_count;if acquired<>1 then raise exception 'LEASE_LOST'; end if;return '{"ok":true}';
 elsif op='worker_pause' or op='worker_resume' then
  perform cron.alter_job(jobid,active:=(op='worker_resume')) from cron.job where jobname='makster-office-731-dry-run';return jsonb_build_object('enabled',op='worker_resume','mode','DRY_RUN');
 elsif op='worker_tick' then
  if not pg_try_advisory_xact_lock(731001) then return '{"skipped":"WORKER_BUSY","externalCalls":0}'; end if;
  select data_json into checkpoint from public.makster_growth_sync_snapshots where id='70000000-0000-4000-a000-000000000001' and organization_id='3ac6478a-a986-451f-9425-ba383aaa4ceb';
  if checkpoint->>'scope'<>'MAKSTER_OFFICE_QA_601' or checkpoint->>'brandId'<>'makster-atelier' then raise exception 'CHECKPOINT_SCOPE_REQUIRED';end if;
  for job in select x from jsonb_array_elements(checkpoint->'state'->'officeContent') x where x->'smm'->>'scope'='MAKSTER_SMM_6' and x->'smm'->>'brandId'='makster-atelier' and x->'smm'->>'kind'='meta_publish_job' and (x->'smm'->>'scheduledAt')::timestamptz<=now_at limit 50 loop
   select x into pkg from jsonb_array_elements(checkpoint->'state'->'officeContent') x where x->>'id'=job->'smm'->>'packageId' and x->'smm'->>'kind'='production_package' and x->'smm'->>'brandId'='makster-atelier';
   approval:=coalesce(pkg->'smm'->>'status'='OWNER_APPROVED' and pkg->'smm'->'version'=job->'smm'->'version' and pkg->'smm'->'approval'->'version'=job->'smm'->'version' and pkg->'smm'->'approval'->>'actor'='owner' and not coalesce((pkg->'smm'->>'testOnly')::boolean,false) and pkg->'smm'->>'archivedAt' is null,false);
   for n in select jsonb_object_keys(job->'smm'->'networks') loop
    if job->'smm'->'networks'->n->>'status' in('SCHEDULED','RETRY') and coalesce((job->'smm'->'networks'->n->>'nextAttemptAt')::timestamptz,now_at)<=now_at then
     insert into makster_office_private.publish_leases(job_id,network,run_id,lease_until,phase) values((job->>'id')::uuid,n,run,now_at+interval '90 seconds','DRY_RUN') on conflict(job_id,network) do update set run_id=excluded.run_id,lease_until=excluded.lease_until,phase='DRY_RUN' where makster_office_private.publish_leases.lease_until<now_at and makster_office_private.publish_leases.phase='DRY_RUN_COMPLETE';
     get diagnostics acquired=row_count;
     if acquired=1 then
      observations:=observations||jsonb_build_array(jsonb_build_object('jobId',job->>'id','network',n,'approved',approval,'result',case when approval then 'DRY_RUN_PUBLICATION_OFF' else 'BLOCKED_APPROVAL' end));
      update makster_office_private.publish_leases set phase='DRY_RUN_COMPLETE',lease_until=now_at,intermediate=jsonb_build_object('checkedVersion',job->'smm'->'version','externalCalls',0) where job_id=(job->>'id')::uuid and network=n and run_id=run;
     end if;
    end if;
   end loop;
  end loop;
  result:=jsonb_build_object('mode','DRY_RUN','at',now_at,'timezone','Europe/Prague','observations',observations,'externalCalls',0,'publishingEnabled',false);
  insert into makster_office_private.worker_runs(id,result) values(run,result);return result;
 else raise exception 'OPERATION_NOT_ALLOWED';end if;
end $$;
revoke all on function public.makster_office_meta_private(text,jsonb) from public,anon,authenticated;
grant execute on function public.makster_office_meta_private(text,jsonb) to service_role;
-- The dedicated SQL dry-run never reads plaintext tokens or calls a network endpoint.
select cron.schedule('makster-office-731-dry-run','*/10 * * * *','select public.makster_office_meta_private(''worker_tick'',''{}''::jsonb);');
