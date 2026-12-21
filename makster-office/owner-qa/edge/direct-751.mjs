import {CheckpointStore,ORG} from './checkpoint.mjs';
import {FirstLive75,TARGET,exactMaterial} from './first-live-75.mjs';
import {MetaPrivateStore,MetaReadTransport} from './meta-connection.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {owned} from './foundation.mjs';
import {smmId} from './smm-service.mjs';
const directJob=smmId('first-live-75:'+TARGET.packageId+':2:instagram');
const cutoff='2026-12-21T12:44:00.000Z';
const fail=(s,status=409)=>{throw Object.assign(Error(s),{status});};
const tag=(kind,more)=>({scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind,...more});
const rows=(s,k)=>s.officeContent.filter(x=>owned(x)&&x.smm.kind===k);
const cutoverId=smmId('office751-metricool-cutover');
const start=Date.parse(TARGET.scheduledAt),end=Date.parse(TARGET.deadline);
const nowIso=()=>new Date().toISOString();
export function directPermit(s,stage='preflight'){
 const c=rows(s,'engine751_cutover').find(x=>x.id===cutoverId)?.smm;
 if(!c||c.activeArchitecture!=='META_DIRECT_ONLY'||c.ownerDecision!=='COMPLETE_METRICOOL_INDEPENDENCE'||c.futureScheduledCount!==0||Date.parse(c.checkedAt)<Date.parse(cutoff))fail('ONE_TIME_CUTOVER_RECORD_REQUIRED');
 const {p,files}=exactMaterial(s),j=rows(s,'meta_publish_job').find(j=>j.id===directJob),f=j?.smm.firstLive,n=j?.smm.networks?.instagram;
 if(p.smm.status!=='OWNER_APPROVED'||p.smm.approval?.version!==2||p.smm.approval.actor!=='owner'||j?.smm.packageId!==TARGET.packageId||j?.smm.itemId!==TARGET.itemId||j.smm.version!==TARGET.version||j.smm.format!=='CAROUSEL'||j.smm.scheduledAt!==TARGET.scheduledAt||j.smm.timezone!=='Europe/Prague'||Object.keys(j.smm.networks||{}).join(',')!=='instagram'||f?.signature!==TARGET.signature||!f.authorizedAt||!f.authority?.includes('Explicit owner instruction MAKSTER AI OFFICE 7.5'))fail('EXACT_ONE_TIME_PERMISSION_REQUIRED');
 if(['prepare','dispatch'].includes(stage)&&(!n||n.status!=='SCHEDULED'||n.externalId||n.attempts?.length||!(stage==='prepare'?f.phase==='AUTHORIZED':f.phase==='PREPARED')))fail('ONE_TIME_PERMISSION_ALREADY_USED_OR_WRONG_PHASE');
 return{p,files,j,c};
}
export function directWindow(stage,now){if(stage==='prepare')return now>=Date.parse(TARGET.prepareFrom)&&now<start;if(stage==='dispatch')return now>=start&&now<end;if(stage==='reconcile')return now>=end&&now<Date.parse('2026-12-24T00:00:00Z');return stage==='preflight';}
export async function saveEvent(make,lane,data){for(let i=0;i<3;i++){try{const st=make();await st.get();const r={id:smmId('engine751-direct:'+lane+':'+nowIso()),title:'Meta direct scheduler',createdAt:nowIso(),smm:tag('engine751_direct_event',{lane,at:nowIso(),...data,otherPublishing:'OFF',paidCalls:0})};await st.applySmmRecords([{table:'officeContent',value:r}]);await st.commit();return;}catch(e){if(i===2)throw e;}}}
export async function directExecute({lane,url,key,metaRuntime,fetchImpl=fetch,now=()=>Date.now()}){
 const make=()=>new CheckpointStore({url,key,fetchImpl});
 if(!directWindow(lane,now()))return {status:'OUTSIDE_AUTHORIZED_WINDOW',metaWriteCalls:0};
 if(!metaRuntime?.appId||!metaRuntime?.appSecret)return {status:'META_CONFIGURATION_REQUIRED'};
 const service=new FirstLive75({makeStore:make,db:new MetaPrivateStore({url,key,fetchImpl}),storage:new ProductionStorage({url,key,fetchImpl}),transport:new MetaReadTransport({...metaRuntime,fetchImpl}),fetchImpl,now,gate:async()=>{const {state}=await service.read();directPermit(state,lane);}});
 try{
  const {state,job}=await service.read();const grant=directPermit(state,lane);
  if(lane==='preflight'){const r=await service.preflight({});return {...r,cutoverCheckedAt:grant.c.checkedAt,source:'SUPABASE_SERVER',publishing:'ONE_SHOT_ONLY',target:TARGET.scheduledAt};}
  if(lane==='prepare'){const p=await service.prepare({});await saveEvent(make,lane,{status:p.phase,metaPublishCalls:0});return p;}
  if(lane==='dispatch'){const p=await service.dispatch({});await saveEvent(make,lane,{status:p.phase,externalId:p.network?.externalId||null,url:p.network?.url||null});return p;}
  // Reconciliation is read-only against Meta. Never retries media_publish.
  const phase=job.smm.firstLive.phase;
  if(job.smm.networks.instagram.externalId){const p=await service.reconcile();await saveEvent(make,lane,{status:p.phase,externalId:p.network.externalId,url:p.network.url});return p;}
  if(['PUBLISHING','RECONCILE_REQUIRED'].includes(phase)){
   const a=await service.checkAccount({checkDuplicates:false});const m=await service.transport.request(a.accountId+'/media',a.token,{fields:'id,caption,media_type,timestamp,permalink,children{id,media_type}',limit:'100'},'GET');if(!Array.isArray(m.data))fail('META_MEDIA_UNAVAILABLE');
   const found=m.data.filter(x=>x.caption===TARGET.caption&&x.media_type==='CAROUSEL_ALBUM'&&x.children?.data?.length===3&&/^\d+$/.test(x.id||'')&&x.permalink&&Date.parse(x.timestamp)>=start&&Date.parse(x.timestamp)<end+120000);
   if(found.length===1){const x=found[0],j=await service.transition(phase,'VERIFIED',j=>{Object.assign(j.smm.networks.instagram,{externalId:x.id,url:x.permalink,status:'PUBLISHED',lastError:null});Object.assign(j.smm.networks.instagram.attempts[0]||{}, {result:'VERIFIED_EXISTING_EXTERNAL',finishedAt:nowIso()});j.smm.firstLive.verified={at:nowIso(),childCount:3,externalId:x.id};});await saveEvent(make,lane,{status:'VERIFIED',externalId:x.id,url:x.permalink});return service.public(j);}
   await saveEvent(make,lane,{status:'RECONCILE_REQUIRED_NO_RETRY',matches:found.length});return {status:'RECONCILE_REQUIRED_NO_RETRY'};
  }
  if(['AUTHORIZED','PREPARING','PREPARED','ARMED'].includes(phase)){const j=await service.transition(phase,'MISSED_OR_BLOCKED',j=>{j.smm.networks.instagram.status='FAILED';j.smm.networks.instagram.lastError='NEW_OWNER_DECISION_REQUIRED';});await saveEvent(make,lane,{status:'MISSED_OR_BLOCKED',metaPublishCalls:0});return service.public(j);}
  return service.public(job);
 }catch(e){await saveEvent(make,lane,{status:'BLOCKED_OR_ERROR',error:e.status?e.message:'DIRECT_OPERATION_FAILED'}).catch(()=>{});return {status:'BLOCKED_OR_ERROR',reason:e.status?e.message:'DIRECT_OPERATION_FAILED'};}
}
export async function directAnalytics({url,key,metaRuntime,fetchImpl=fetch}){
 try{const db=new MetaPrivateStore({url,key,fetchImpl}),transport=new MetaReadTransport({...metaRuntime,fetchImpl}),grant=await db.rpc('grant_get');if(!grant)return {status:'AUTHORIZATION_REQUIRED'};
 const pages=await transport.pages(grant.token),page=pages[0],ig=page?.instagram_business_account;if(ig?.username?.toLowerCase()!=='maksteratelier'||!/^\d+$/.test(ig.id||'')||!page.access_token)return {status:'ACCOUNT_NOT_VERIFIED'};
 const results=await Promise.allSettled([transport.request(ig.id,page.access_token,{fields:'username,followers_count,media_count'}),transport.request(page.id,page.access_token,{fields:'name,followers_count,fan_count'})]);const number=x=>Number.isFinite(x)?x:null;
 return {status:results.some(x=>x.status==='fulfilled')?'AVAILABLE_FIELDS_ONLY':'META_DATA_UNAVAILABLE',at:nowIso(),source:'META_GRAPH_API',instagram:results[0].status==='fulfilled'?{followers:number(results[0].value.followers_count),mediaCount:number(results[0].value.media_count)}:null,facebook:results[1].status==='fulfilled'?{followers:number(results[1].value.followers_count),fans:number(results[1].value.fan_count)}:null,reach:null,views:null,insights:'NOT_VERIFIED',paidCalls:0};
 }catch(e){return {status:e.status?e.message:'META_DATA_UNAVAILABLE',source:'META_GRAPH_API'};}
}
