import {connectionRequest,MetaPrivateStore} from './meta-connection.mjs';
import {MetaPublishingService,metaConfiguration} from './meta-publishing.mjs';
import {ProductionService} from './production.mjs';
import {productionRequest} from './production-handler.mjs';
import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore,ORG} from './checkpoint.mjs';
import {SmmService} from './smm-service.mjs';
import {MarketingService} from './marketing.mjs';
import {buildMarketingToday} from './dashboard.mjs';
import {FoundationService,owned} from './foundation.mjs';
import {savePreparation,AI_POLICY} from './ai-workflow.mjs';
const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export function createHandler({bridgeHash,url,key,fetchImpl=fetch,openaiConfigured=false,metaEnv={},metaRuntime=null,directMode=false}){return async req=>{
 const route=new URL(req.url).searchParams.get('route')||'';if(route.startsWith('/connection/'))return connectionRequest(req,{bridgeHash,url,key,fetchImpl,metaRuntime:metaRuntime||{}});if(route.startsWith('/production/')||route.startsWith('/agent/'))return productionRequest(req,{bridgeHash,url,key,fetchImpl,directMode});
 const token=req.headers.get('x-makster-bridge')||'';
 const actual=createHash('sha256').update(token).digest('hex');
 if(!bridgeHash||!timingSafeEqual(Buffer.from(actual),Buffer.from(bridgeHash)))return json({error:'OWNER_AUTH_REQUIRED'},401);
 try{
  const path=new URL(req.url).searchParams.get('route');
  if(req.method==='GET'&&path==='/capabilities')return json({ownerAuthenticated:true,authentication:'VERCEL_AUTHENTICATION',isolatedLocalQA:false});
  const isAsset=/^\/media-assets\/[a-f0-9-]{36}$/.test(path||'');
  const isExport=/^\/drafts\/[a-f0-9-]{36}\/export$/.test(path||'');
  if(directMode&&isExport)return json({error:'RETIRED_EXTERNAL_HANDOFF'},410);
  if(!(req.method==='GET'&&(path==='/state'||isExport||isAsset))&&!(req.method==='POST'&&['/drafts','/drafts/preview','/briefs','/marketing/action','/ai/prepare','/foundation/action','/meta/action'].includes(path)))return json({error:'QA_ROUTE_DISABLED_NO_PUBLISHING'},404);
  const maxBody=path==='/foundation/action'?1100000:16384;
  if(Number(req.headers.get('content-length')||0)>maxBody)return json({error:'REQUEST_TOO_LARGE'},413);
  const raw=req.method==='POST'?await req.text():'';if(raw.length>maxBody)return json({error:'REQUEST_TOO_LARGE'},413);
  const body=raw?JSON.parse(raw):null,idempotency=req.headers.get('idempotency-key')||'';
  if(req.method==='POST'&&!/^[a-zA-Z0-9_-]{8,150}$/.test(idempotency))return json({error:'IDEMPOTENCY_KEY_REQUIRED'},400);
  for(let attempt=0;attempt<3;attempt++){
   const store=new CheckpointStore({url,key,fetchImpl});
   const service=new SmmService(store,{SUPABASE_URL:url,SUPABASE_SECRET_KEY:'SERVER_ONLY',DEMO_ORGANIZATION_ID:ORG,MAKSTER_DIRECT_ONLY:directMode});
   try{let result;if(isAsset){const state=await store.get(),a=state.officeContent.find(a=>owned(a)&&a.id===path.split('/')[2]&&a.smm.kind==='processed_asset');if(!a)return json({error:'ASSET_NOT_FOUND'},404);return new Response(Buffer.from(a.smm.jpegBase64,'base64'),{headers:{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-type-options':'nosniff'}});}
    if(path==='/state'){result=await service.state();result.version=directMode?'7.5.2-owner-qa':metaRuntime?'7.3.1-owner-qa':'7.3-owner-qa';result.meta=await new MetaPublishingService(store,{configuration:metaConfiguration(metaEnv),bilingualRequired:directMode}).read();if(metaRuntime)result.meta.runtime=await new MetaPrivateStore({url,key,fetchImpl}).rpc('status');if(directMode)result.meta.policy={...result.meta.policy,publishingAuthority:'META_DIRECT_ONLY',schedulerInstalled:true,oneTimeOnly:true};result.production=await new ProductionService(store,null).read();result.foundation=await new FoundationService(store).read(result);result.marketing=await new MarketingService(store).read(result);result.dashboard=buildMarketingToday(result,result.marketing);const state=await store.get();result.aiPreparation={status:openaiConfigured?'KEY_CONFIGURED_EXECUTION_DISABLED':'KEY_NOT_CONFIGURED',model:AI_POLICY.model,paidExecutionEnabled:false,proposedCapUsd:AI_POLICY.cycleCapUsd,preparations:state.officeContent.filter(x=>owned(x)&&x.smm?.kind==='live_cycle_preparation')};result.persistence='SUPABASE_PRIVATE_ATOMIC_QA_CHECKPOINT';result.authentication='VERCEL_AUTHENTICATION';result.checkpointRevision=store.revision;if(directMode){result.dashboard.sourceMode='META_DIRECT';result.foundation.channels=result.foundation.channels.map(x=>({...x,historySource:null}));}}
    else if(isExport)result=await service.exportDraft(path.split('/')[2]);
    else if(path==='/drafts/preview'){const state=structuredClone(await store.get());const previewStore={get:async()=>state,applySmmRecords:async()=>{},addGrowthAuditLog:async()=>{}};result=await new SmmService(previewStore,{}).draft({...body,acceptReuse:true},'preview-'+idempotency);result.previewOnly=true;}
    else if(path==='/ai/prepare'){const base=await service.state();result=await savePreparation(store,base,await new MarketingService(store).read(base),body,idempotency);}
    else if(path==='/meta/action'){if(directMode&&['schedule','cancel','retry'].includes(body?.kind)&&['de4b4f13-6f8f-48fa-afd5-990bd5d02228','e31cba38-8d9c-4001-a569-4426ef79a1fd'].includes(body?.jobId))return json({error:'ONE_TIME_PERMISSION_LOCKED'},409);const m=new MetaPublishingService(store,{configuration:metaConfiguration(metaEnv),bilingualRequired:directMode}),actor={kind:'owner'};if(body?.kind==='schedule')result=await m.schedule(body,actor);else if(body?.kind==='cancel')result=await m.cancel(body.jobId,body.network,actor);else if(body?.kind==='retry')result=await m.retry(body.jobId,body.network,actor);else if(body?.kind==='dry_run')result=await m.tick();else if(body?.kind==='connect')return json({error:'META_APP_CALLBACK_AND_PRIVATE_VAULT_NOT_CONFIGURED',connection:metaConfiguration(metaEnv)},503);else return json({error:'META_ACTION_DISABLED'},400);}
    else if(path==='/foundation/action')result=await new FoundationService(store).action(body,idempotency,await service.state());
    else if(path==='/marketing/action')result=await new MarketingService(store).action(body,idempotency,await service.state());
    else result=path==='/drafts'?await service.draft(body,idempotency):await service.brief(body,idempotency);
    await store.commit();return json(result,req.method==='POST'?201:200);
   }catch(e){if(e.status===409&&e.message==='QA_CONCURRENT_UPDATE_RETRY'&&attempt<2)continue;throw e;}
  }
 }catch(e){return json({error:e.status?e.message:'QA_OPERATION_FAILED'},e.status||500);}
};}

