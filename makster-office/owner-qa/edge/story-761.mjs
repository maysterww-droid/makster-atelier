// One explicitly approved first-test series; regular series unlock only after both verified receipts.
// No automatic retry of any publish call, including an uncertain response.
import {randomUUID} from 'node:crypto';
export const TEST_PACKAGE='bf12c28c-efeb-491a-aea4-4ed266af8a8b';
export const TEST_VERSION=2;
const iso=t=>new Date(t).toISOString();
const channels=['instagram','facebook'];
const ids=rows=>rows.map(x=>x.post_id||x.id).filter(Boolean).map(String);
const okId=id=>/^\d+(?:_\d+)?$/.test(id||'');
const assert=(condition,code)=>{if(!condition)throw Error(code);};
const testAllowed=(j,n)=>j.smm.storyTest===true&&j.smm.approval?.storyTest===true&&j.smm.packageId===TEST_PACKAGE&&j.smm.version===TEST_VERSION&&j.smm.material.format==='STORY'&&j.smm.material.files.length===2&&j.smm.material.files.every(f=>f.classification==='ORIGINAL_DERIVATIVE'&&f.mime==='image/jpeg'&&f.width===1080&&f.height===1920)&&j.smm.approval.networks.length===2&&channels.every(x=>j.smm.approval.networks.includes(x))&&channels.includes(n);
export function assertStoryTest(j){if(!channels.every(n=>testAllowed({...j,smm:{...j.smm,storyTest:true,approval:{...j.smm.approval,storyTest:true}}},n)))throw Object.assign(Error('ONLY_EXACT_FIRST_STORY_SERIES'),{status:409});}
// Proof must come from the exact first series, both platforms, each ordered frame, no ambiguous receipt.
export function storyCapability(s){return s.officeContent.some(j=>j.smm?.kind==='engine76_job'&&j.smm.brandId==='makster-atelier'&&j.smm.scope==='MAKSTER_SMM_6'&&channels.every(n=>testAllowed(j,n)&&j.smm.networks[n]?.status==='PUBLISHED'&&j.smm.networks[n].frames?.length===2&&j.smm.networks[n].frames.every((f,i)=>f.index===i&&f.status==='PUBLISHED'&&f.storyVerified===true&&okId(f.externalId))&&new Set(j.smm.networks[n].frames.map(f=>f.externalId)).size===2));}
export function regularStoryMaterial(m){return m.format==='STORY'&&m.files.length>=1&&m.files.length<=5&&m.files.every(f=>f.classification==='ORIGINAL_DERIVATIVE'&&f.mime==='image/jpeg'&&f.width===1080&&f.height===1920);}
const regularAllowed=(j,n,s)=>j.smm.approval?.actor==='owner'&&channels.includes(n)&&j.smm.approval.networks.includes(n)&&regularStoryMaterial(j.smm.material)&&storyCapability(s);
// A concurrent or uncertain other-platform send could have cross-posted. No second route until confirmed.
export const otherPlatformSafe=(j,n)=>Object.entries(j.smm.networks||{}).filter(([k])=>k!==n).every(([,v])=>['SCHEDULED','PUBLISHED','REVOKED'].includes(v.status)||v.status==='FAILED'&&!v.attempts?.length&&!v.frames?.some(f=>f.attempted));
export async function storyPreflight(graph,material){
 const result={at:iso(Date.now()),accountType:null,platforms:{},metaWrites:0};
 try{const a=await graph.account();result.accountType=a.accountType;for(const n of channels){try{await graph.preflight(a,n,'STORY','',material.files,{storyTest:true});const active=await graph.scan(a,n,true);result.platforms[n]={readiness:'READ_ONLY_PASS',active:active.length,accountType:n==='instagram'?a.accountType:null};}catch(e){result.platforms[n]={readiness:'BLOCKED',reason:e.message};}}}catch(e){for(const n of channels)result.platforms[n]={readiness:'BLOCKED',reason:e.message};}
 return result;
}
export async function dispatchStory(svc,initial,n,guard){
 let j=initial;const m=j.smm.material,phase=j.smm.networks[n].status,at=Date.parse(j.smm.scheduledAt),t=svc.now();const set=(expected,fn,opts={})=>svc.update(j.id,n,expected,fn,opts);
 const originalState=(await svc.read()).s;if(!testAllowed(j,n)&&!regularAllowed(j,n,originalState))return {status:'BLOCKED_FORMAT_QA'};
 // Reconcile only exact known external IDs. Never continue a partially sent series automatically.
 if(['PUBLISHING','RECONCILE_REQUIRED'].includes(phase)){
  const current=j.smm.networks[n],f=current.frames.find(x=>x.status==='PUBLISHING'||x.status==='RECONCILE_REQUIRED');
  if(!f?.externalId)return {status:'RECONCILE_REQUIRED_NO_RETRY'};
  try{const a=await svc.graph.account(),receipt=await svc.graph.verify(a,n,'STORY',f.prepared,'',f.externalId,1);
   if(receipt){const all=current.frames.every(x=>x.index===f.index||x.status==='PUBLISHED');await set([phase],x=>{Object.assign(x.frames[f.index],receipt,{status:'PUBLISHED',verifiedAt:iso(svc.now())});const attempt=x.attempts.find(a=>a.frame===f.index&&['PENDING','UNKNOWN','ID_RECEIVED'].includes(a.result));if(attempt)attempt.result='VERIFIED';x.status=all?'PUBLISHED':'FAILED';x.lastError=all?null:'PARTIAL_SERIES_NO_AUTOMATIC_CONTINUATION';if(all)Object.assign(x,{externalId:x.frames[0].externalId,url:x.frames[0].url,publishedAt:x.frames[0].publishedAt,verifiedAt:iso(svc.now())});});return {status:all?'PUBLISHED':'FAILED'};}
  }catch{}return {status:'RECONCILE_REQUIRED_NO_RETRY'};
 }
 if(phase==='PREPARING'){if(t-Date.parse(j.smm.networks[n].startedAt)>180000)await set([phase],x=>Object.assign(x,{status:'FAILED',lastError:'STORY_PREPARATION_INTERRUPTED_NO_RETRY'})).catch(()=>{});return {status:'PREPARING'};}
 if(t<at)return {status:'NOT_DUE'};
 if(t>at+5*60000){await set([phase],x=>Object.assign(x,{status:'MISSED',lastError:'MISSED_WINDOW_NEW_APPROVAL_REQUIRED'}));return {status:'MISSED'};}
 if(!otherPlatformSafe(j,n))return {status:'BLOCKED_OTHER_PLATFORM_UNCERTAIN'};
 let lock=false;
 try{
  const fresh=(await svc.read()).s;if(!guard(fresh,j,n))return {status:'BLOCKED'};
  const a=await svc.graph.account(),files=await svc.graph.preflight(a,n,'STORY','',m.files,{storyTest:true});
  // Record both platform baselines before first write, to detect cross-posts or changes by another publisher.
  const baseline=Object.fromEntries(await Promise.all(channels.map(async k=>[k,ids(await svc.graph.scan(a,k,true))])));
  j=await set(['SCHEDULED'],(x,q)=>{assert(otherPlatformSafe(q,n),'OTHER_PLATFORM_UNCERTAIN');x.status='PREPARING';x.startedAt=iso(svc.now());q.smm.storyBaseline??=baseline;},{guard:true});lock=true;
  const checkActive=async()=>{const current=(await svc.read()).s,latest=current.officeContent.find(x=>x.id===j.id);assert(latest&&guard(current,latest,n),'AUTHORIZATION_OR_PAUSE');assert(otherPlatformSafe(latest,n),'OTHER_PLATFORM_UNCERTAIN');const v=latest.smm.networks[n],known=new Set([...latest.smm.storyBaseline[n],...v.frames.filter(x=>x.status==='PUBLISHED').map(x=>x.externalId)]);const active=ids(await svc.graph.scan(a,n,true));assert(active.every(id=>known.has(id))&&v.frames.filter(x=>x.status==='PUBLISHED').every(f=>active.includes(f.externalId)),'STORY_EXTERNAL_CHANGE_OR_CROSSPOST');};
  for(let i=0;i<files.length;i++){
   await checkActive();assert(svc.now()<=at+5*60000,'STORY_WINDOW_EXPIRED');
   const p=await svc.graph.prepare(a,n,'STORY',[files[i]],'');let ready=await svc.graph.ready(a,n,p);for(let z=0;!ready&&z<3;z++){await new Promise(r=>setTimeout(r,1500));ready=await svc.graph.ready(a,n,p);}assert(ready,'STORY_CONTAINER_NOT_READY');
   await checkActive();
   j=await set(['PREPARING'],x=>{x.status='PUBLISHING';Object.assign(x.frames[i],{prepared:p,status:'PUBLISHING',attempted:true});x.attempts.push({id:randomUUID(),frame:i,at:iso(svc.now()),result:'PENDING'});},{guard:true});
   const state=(await svc.read()).s;if(!guard(state,j,n)||svc.now()>at+5*60000){await set(['PUBLISHING'],x=>{x.status='FAILED';x.lastError='STOPPED_BEFORE_SEND';x.frames[i].status='FAILED';});return {status:'STOPPED'};}
   let id;
   try{id=await svc.graph.publish(a,n,'STORY',p,'');assert(okId(id),'STORY_ID_MISSING');await set(['PUBLISHING'],x=>{Object.assign(x.frames[i],{externalId:id,status:'RECONCILE_REQUIRED'});x.status='RECONCILE_REQUIRED';x.attempts.at(-1).result='ID_RECEIVED';});}
   catch{await set(['PUBLISHING'],x=>{x.status='RECONCILE_REQUIRED';x.frames[i].status='RECONCILE_REQUIRED';x.lastError='UNKNOWN_STORY_RESULT_NO_RETRY';x.attempts.at(-1).result='UNKNOWN';}).catch(()=>{});return {status:'RECONCILE_REQUIRED'};}
   const receipt=await svc.graph.verify(a,n,'STORY',p,'',id,1);if(!receipt)return {status:'RECONCILE_REQUIRED'};
   j=await set(['RECONCILE_REQUIRED'],x=>{Object.assign(x.frames[i],receipt,{status:'PUBLISHED',verifiedAt:iso(svc.now())});x.attempts.at(-1).result='VERIFIED';x.status=i===files.length-1?'PUBLISHED':'PREPARING';if(x.status==='PUBLISHED')Object.assign(x,{externalId:x.frames[0].externalId,url:x.frames[0].url,publishedAt:x.frames[0].publishedAt,verifiedAt:iso(svc.now())});}); 
  }
  return {status:'PUBLISHED',frames:files.length};
 }catch(e){if(lock)await set(['PREPARING'],x=>Object.assign(x,{status:'FAILED',lastError:e.message})).catch(()=>{});return {status:'BLOCKED',reason:e.message};}
}

