import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {candidate,createJobs,pragueTime} from './operations-76.mjs';
import {storyCapability,regularStoryMaterial} from './story-761.mjs';
import {briefs791,reference} from './creative-791.mjs';
import {smmId} from './smm-service.mjs';
import {nextCycle80,budget80} from './autonomous-80.mjs';
import {isRejectedCreative} from '../creative-policy-742.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'||v instanceof Uint8Array?v:JSON.stringify(v)).digest('hex');
const fail=(code,status=409)=>{throw Object.assign(Error(code),{status});};
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm?.brandId==='makster-atelier'&&x.smm?.kind===k);
const record=(id,kind,more)=>({id,title:kind,createdAt:new Date().toISOString(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind,...more}});
const iso=t=>new Date(t).toISOString();
const channels=['instagram','facebook'];
const qaId=smmId('approval80-isolated-state');
const briefMap=new Map(briefs791.map(b=>[smmId('production-package:'+b.id),b]));
const pkg=(s,id)=>rows(s,'production_package').find(p=>p.id===id);
const jobs=s=>rows(s,'engine76_job');
const legacy=s=>rows(s,'meta_publish_job');
const control=s=>rows(s,'engine76_control')[0]?.smm||{paused:true,activated:false};
const safeToChange=j=>Object.values(j.smm.networks||{}).length>0&&Object.values(j.smm.networks).every(n=>['SCHEDULED','REVOKED','FAILED','MISSED'].includes(n.status)&&!n.externalId&&!(n.attempts||[]).length&&!n.frames?.some(f=>f.attempted||f.externalId));
const occupied=j=>!['REVOKED','REVISION_REQUESTED'].includes(j.smm.status)||!safeToChange(j);
const activeJobs=(s,id,version)=>jobs(s).filter(j=>j.smm.packageId===id&&j.smm.version===version&&occupied(j));
const receiptKey=(key)=>smmId('approval80-receipt:'+key);
const decisionKey=(id,version)=>smmId('approval80-decision:'+id+':'+version);
const currentProof=(s,p)=>rows(s,'engine791_review').find(r=>r.smm.packageId===p.id&&r.smm.signature===p.smm.current.signature&&r.smm.ownerApproved===false);
const currentBrief=(s,p)=>briefMap.has(p.id)&&p.smm.current.actorId==='engine791-editorial'&&currentProof(s,p)&&!p.smm.archivedAt&&!p.smm.testOnly&&!isRejectedCreative(p);
const fileUrl=(id,v,f)=>'/api/v1/smm/production/file/'+id+'/'+v+'/'+f.id;
const sourceUrl=f=>f.sourcePhotoIds?.length===1?'/api/v1/smm/creative791/source/'+f.sourcePhotoIds[0]:null;
const media=(p,version,files)=>files.map(({path,...f})=>({...f,url:fileUrl(p,version,f),sourceUrl:sourceUrl(f)}));
const listIds=p=>p.smm.current.items.map(i=>i.id);
const matchIds=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((id,i)=>id===b[i]);
const actualChannel=(n,format)=>{const frames=n.frames||[],storyVerified=format==='STORY'&&frames.length>0&&frames.every((f,i)=>f.index===i&&f.status==='PUBLISHED'&&f.storyVerified===true&&f.externalId)&&new Set(frames.map(f=>f.externalId)).size===frames.length;return n.status==='PUBLISHED'&&n.externalId&&(n.url||storyVerified)?'PUBLISHED':n.status==='PUBLISHED'?'RECONCILE_REQUIRED':n.status;};
export function aggregate80(networks,format){const a=Object.values(networks||{}).map(n=>actualChannel(n,format));if(!a.length)return 'UNKNOWN';if(a.every(n=>n==='PUBLISHED'))return 'PUBLISHED';if(a.some(n=>n==='PUBLISHED'))return 'PARTIALLY_PUBLISHED';if(a.some(n=>['FAILED','MISSED','RECONCILE_REQUIRED'].includes(n)))return 'FAILED';if(a.every(n=>n==='REVOKED'))return 'REVOKED';return 'SCHEDULED';}
const publicNetworks=(ns,format,scheduledAt)=>Object.fromEntries(Object.entries(ns||{}).map(([n,v])=>[n,{status:actualChannel(v,format),scheduledAt:v.scheduledAt||scheduledAt||null,url:v.url||null,lastError:v.lastError||null,frames:(v.frames||[]).map(f=>({index:f.index,status:f.status,url:f.url||null}))}]));
function docDate(b){return b?.day?pragueTime(b.day,b.type==='STORY'?'12:00':'18:00'):null;}
function decision(s,p){return rows(s,'engine80_decision').find(r=>r.id===decisionKey(p.id,p.smm.version))?.smm||null;}
function promoted(p){const q=structuredClone(p);q.smm.status='OWNER_APPROVAL';return q;}
function nextState(s,records){return {...s,officeContent:[...s.officeContent.filter(x=>!records.some(r=>r.id===x.id)),...records]};}
function formatBlock(s,m){if(m.format==='REEL'||m.format==='VIDEO')return 'REEL_RIGHTS_AND_ADAPTER_REQUIRED';if(m.format==='STORY'&&!storyCapability(s))return 'STORY_TEST_NOT_VERIFIED';if(m.format==='STORY'&&!regularStoryMaterial(m))return 'AI_STORY_ADAPTER_NOT_VERIFIED';return null;}
function describe(s,p,now,{qa=false,history=false}={}){
 const b=briefMap.get(p.id),d=decision(s,p),c=p.smm.current,ids=listIds(p),existing=activeJobs(s,p.id,p.smm.version);
 const status=existing.length?'SCHEDULED':d?.decision==='reject'?'REJECTED':p.smm.status==='REVISION_REQUESTED'?'REVISION_REQUESTED':history?'HISTORY':p.smm.status==='OWNER_APPROVED'?'OWNER_APPROVAL':d?.decision==='revoke'?'OWNER_APPROVAL':'OWNER_APPROVAL';
 const date=d?.scheduledAt||(qa?iso(now+86400000*(2+briefs791.indexOf(b))):docDate(b)||c.items[0]?.plannedAt||null);
 let digest=null,blocked=null;
 if(!history&&!existing.length&&!['REJECTED','REVISION_REQUESTED'].includes(status)){
  if(!currentBrief(s,p))blocked='UNVERIFIED_PREMIUM_VERSION';
  else if(['REEL','VIDEO'].includes(c.items[0]?.type))blocked='REEL_RIGHTS_AND_ADAPTER_REQUIRED';
  else try{const q=promoted(p),m=candidate(nextState(s,[q]),q,q.smm.current.items);digest=m.digest;blocked=formatBlock(s,m);}catch(e){blocked=e.message;}
 }
 return {id:p.id,version:p.smm.version,signature:c.signature,title:p.title,format:c.items[0]?.type,source:'7.9.1',status,scheduledAt:date,digest,blocked,allowDecision:!history&&currentBrief(s,p)&&!existing.length&&!['REJECTED','REVISION_REQUESTED'].includes(status),canApprove:!!digest&&!blocked&&status==='OWNER_APPROVAL',files:media(p.id,p.smm.version,c.files),items:c.items.map(i=>({id:i.id,type:i.type,title:i.title,fileIds:i.fileIds,channels:i.channels,captions:i.captions})),itemIds:ids,channels:channels.filter(n=>c.items.every(i=>i.channels?.includes(n))),comment:d?.comment||null,decision:d?{at:d.at,decision:d.decision}:null,history:p.smm.history.map(v=>({version:v.version,status:v.status,files:media(p.id,v.version,v.current.files),items:v.current.items})),historyOnly:history};
}
function jobCard(s,j,history=false){
 const v=j.smm,p=pkg(s,v.packageId),c=p?.smm.version===v.version?p.smm.current:p?.smm.history?.find(h=>h.version===v.version)?.current;
 const m=v.material,ids=v.itemIds||[v.itemId],files=m?.files||c?.files?.filter(f=>c.items.some(i=>ids.includes(i.id)&&i.fileIds.includes(f.id)))||[],format=m?.format||v.format||c?.items.find(i=>ids.includes(i.id))?.type||'PHOTO',ns=publicNetworks(v.networks,format,v.scheduledAt);
 return {id:j.id,jobId:j.id,packageId:v.packageId,version:v.version,digest:v.material?.digest||null,title:j.title,format,status:aggregate80(v.networks,format),scheduledAt:v.scheduledAt||null,channels:Object.keys(ns),availableChannels:channels.filter(n=>c?.items.filter(i=>ids.includes(i.id)).every(i=>i.channels?.includes(n))),networks:ns,files:media(v.packageId,v.version,files),items:c?.items?.filter(i=>ids.includes(i.id))||[],canRevoke:!history&&!v.storyTest&&safeToChange(j)&&v.status==='SCHEDULED',storyTest:!!v.storyTest,historyOnly:history,approvalAt:v.approval?.at||null};
}
export function view80(s,now=Date.now(),qa=false){
 const pkgs=rows(s,'production_package'),active=pkgs.filter(p=>currentBrief(s,p)),allJobs=jobs(s),queued=allJobs.filter(occupied).map(j=>jobCard(s,j)),live=queued.filter(j=>!['REVOKED'].includes(j.status));
 // Legacy receipts remain visible in history; do not treat old per-platform technical queue as a new authorization.
 const old=legacy(s).filter(j=>!allJobs.some(x=>x.smm.packageId===j.smm.packageId&&x.smm.version===j.smm.version&&(x.smm.itemIds||[]).includes(j.smm.itemId)));
 const grouped=new Map();for(const j of old){const k=j.smm.packageId&&j.smm.version&&j.smm.itemId?[j.smm.packageId,j.smm.version,j.smm.itemId].join(':'):j.id;if(!grouped.has(k)){const copy=structuredClone(j);copy.smm.networks=Object.fromEntries(Object.entries(copy.smm.networks||{}).map(([n,v])=>[n,{...v,scheduledAt:v.scheduledAt||j.smm.scheduledAt}]));grouped.set(k,copy);continue;}const oldJob=grouped.get(k);if(j.smm.scheduledAt&&(!oldJob.smm.scheduledAt||j.smm.scheduledAt<oldJob.smm.scheduledAt))oldJob.smm.scheduledAt=j.smm.scheduledAt;for(const [n,v] of Object.entries(j.smm.networks||{})){const prior=oldJob.smm.networks[n];if(!prior||actualChannel(v,j.smm.format)==='PUBLISHED')oldJob.smm.networks[n]={...v,scheduledAt:v.scheduledAt||j.smm.scheduledAt};}}
 const historicJobs=[...grouped.values()].map(j=>jobCard(s,j,true));
 const legacyPublished=historicJobs.filter(j=>['PUBLISHED','PARTIALLY_PUBLISHED'].includes(j.status));
 const materials=active.map(p=>describe(s,p,now,{qa})).filter(m=>m.status!=='SCHEDULED'),archive=pkgs.filter(p=>!active.includes(p)&&!allJobs.some(j=>j.smm.packageId===p.id&&occupied(j))).map(p=>({id:p.id,version:p.smm.version,title:p.title,status:'HISTORY',format:p.smm.current.items[0]?.type,files:media(p.id,p.smm.version,p.smm.current.files),historyOnly:true,items:p.smm.current.items}));
 const calendar=[...live,...legacyPublished,...materials.filter(m=>m.scheduledAt&&m.status==='OWNER_APPROVAL').map(m=>({...m,status:'PROPOSED'}))].sort((a,b)=>(a.scheduledAt||'9999').localeCompare(b.scheduledAt||'9999'));
 const stats={approval:materials.filter(m=>m.status==='OWNER_APPROVAL').length,revision:materials.filter(m=>m.status==='REVISION_REQUESTED').length,scheduled:live.filter(m=>['SCHEDULED','PARTIALLY_PUBLISHED'].includes(m.status)).length,published:[...live,...legacyPublished].filter(m=>m.status==='PUBLISHED').length};
 const analytics=rows(s,'engine76_metrics').sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).at(-1)?.smm||null;
 const ready=materials.filter(m=>m.scheduledAt&&m.status==='OWNER_APPROVAL'),coverage=briefs791.filter(b=>b.day).filter(b=>active.some(p=>briefMap.get(p.id)===b&&(!['REVISION_REQUESTED','REJECTED'].includes(describe(s,p,now,{qa}).status)))).length;
 return {version:'8.0',qa,stats,materials,calendar,archive,historicJobs:historicJobs.filter(j=>!legacyPublished.includes(j)).concat(allJobs.filter(j=>!occupied(j)).map(j=>jobCard(s,j,true))),control:{paused:!!control(s).paused,activated:!!control(s).activated},storyRegular:storyCapability(s),analytics:analytics?{at:analytics.at,profiles:analytics.profiles,byPlatform:analytics.byPlatform}:null,coverage:{ready:coverage,total:10,from:'2027-01-04',to:'2027-01-17',nextReady:ready.length,provider:'OFF',reference:reference.referenceSha},nextCycle:nextCycle80(s,now),budget:budget80,metaWrites:0};
}
function makeQa(s){const ids=briefs791.filter(b=>['engine791-bathroom','engine791-contrast','engine791-bedroom'].includes(b.id)).map(b=>smmId('production-package:'+b.id));const rs=rows(s,'production_package').filter(p=>ids.includes(p.id)&&currentBrief(s,p)).map(p=>{const q=structuredClone(p);q.smm.status='DRAFT';q.smm.approval=null;q.smm.reviewed=null;q.smm.comments=[];return q});if(rs.length!==3)fail('QA_FIXTURE_UNAVAILABLE',503);return {officeContent:[...rs,...rows(s,'engine791_review').filter(r=>ids.includes(r.smm.packageId))]};}
function exact(s,x){const p=pkg(s,x?.packageId);if(!p||!currentBrief(s,p))fail('MATERIAL_NOT_CURRENT',404);if(x.version!==p.smm.version||x.signature!==p.smm.current.signature||!matchIds(x.itemIds,listIds(p)))fail('VERSION_OR_SELECTION_CHANGED');return p;}
const note=x=>String(x||'').trim().slice(0,3000);
const decisionRecord=(p,decision,now,extra={})=>record(decisionKey(p.id,p.smm.version),'engine80_decision',{packageId:p.id,version:p.smm.version,signature:p.smm.current.signature,decision,actor:'owner',at:iso(now),...extra});
async function verifyFiles(storage,m){for(const f of m.files){let bytes;try{bytes=await storage.get(f.path)}catch{fail('MEDIA_UNAVAILABLE',503);}if(bytes.length!==f.byteLength||hash(bytes)!==f.sha256)fail('MEDIA_HASH_MISMATCH');}}
export async function action80(s,body,key,now,storage,{qa=false}={}){
 if(typeof key!=='string'||!/^[-A-Za-z0-9_]{12,100}$/.test(key))fail('IDEMPOTENCY_KEY_REQUIRED',422);const signature=hash(body),old=rows(s,'engine80_receipt').find(r=>r.id===receiptKey(key));if(old){if(old.smm.signature!==signature)fail('IDEMPOTENCY_CONFLICT');return{records:[],result:{...old.smm.result,reused:true}};}
 let records=[],result={ok:true,decision:body.action,qa};
 if(body.action==='approve'){
  if(!Array.isArray(body.selection)||!body.selection.length||body.selection.length>15||body.confirmation!=='APPROVE_EXACT_VERSION_NETWORKS_TIME')fail('EXACT_APPROVAL_REQUIRED',422);
  const selected=body.selection.map(x=>{const p=exact(s,x);if(activeJobs(s,p.id,p.smm.version).length)fail('ALREADY_SCHEDULED');if(!['DRAFT','OWNER_APPROVAL','OWNER_APPROVED'].includes(p.smm.status))fail('DECISION_NOT_AVAILABLE');const q=promoted(p);return{p:q,x}});
  const staged=nextState(s,selected.map(z=>z.p));const selections=selected.map(({p,x})=>{const m=candidate(staged,p,p.smm.current.items);if(formatBlock(staged,m))fail(formatBlock(staged,m));return {packageId:p.id,version:p.smm.version,itemIds:x.itemIds,digest:x.digest,scheduledAt:pragueTime(x.day,x.time),networks:x.networks};});
  const newJobs=createJobs(staged,selections,now);
  for(const [i,j] of newJobs.entries()){
   const p=selected[i].p;await verifyFiles(storage,j.smm.material);if(s.officeContent.some(r=>r.id===j.id))j.id=smmId('approval80-job:'+j.id+':'+key);
   p.smm.status='OWNER_APPROVED';p.smm.reviewed={version:p.smm.version,at:iso(now),actor:'owner'};p.smm.approval={actor:'owner',version:p.smm.version,at:iso(now),jobId:j.id,digest:j.smm.material.digest,scheduledAt:j.smm.scheduledAt,networks:j.smm.approval.networks};records.push(p,j,decisionRecord(p,'approve',now,{jobId:j.id,scheduledAt:j.smm.scheduledAt,networks:j.smm.approval.networks}));
  }
  result.jobs=newJobs.map(j=>({id:j.id,packageId:j.smm.packageId,version:j.smm.version,scheduledAt:j.smm.scheduledAt,networks:Object.keys(j.smm.networks)}));
 }else if(['revise','reject'].includes(body.action)){
  const p=structuredClone(exact(s,body.material));if(activeJobs(s,p.id,p.smm.version).length)fail('REVOKE_BEFORE_CHANGE');if(!['DRAFT','OWNER_APPROVAL','OWNER_APPROVED'].includes(p.smm.status))fail('DECISION_NOT_AVAILABLE');const comment=note(body.comment);if(!comment)fail('COMMENT_REQUIRED',422);p.smm.status='REVISION_REQUESTED';p.smm.reviewed=null;p.smm.approval=null;p.smm.comments=[...(p.smm.comments||[]),{text:(body.action==='reject'?'[Отклонено] ':'')+comment,version:p.smm.version,actor:'owner',createdAt:iso(now)}];records=[p,decisionRecord(p,body.action,now,{comment})];
 }else if(['revoke','reschedule'].includes(body.action)){
  const original=jobs(s).find(j=>j.id===body.jobId);if(!original||original.smm.version!==body.version||original.smm.material.digest!==body.digest)fail('JOB_VERSION_CHANGED');if(original.smm.storyTest)fail('TEST_SERIES_PROTECTED');if(!safeToChange(original)||original.smm.status!=='SCHEDULED')fail('SEND_ALREADY_STARTED_CANNOT_CHANGE');const q=structuredClone(original);for(const n of Object.values(q.smm.networks))n.status='REVOKED';q.smm.status='REVOKED';q.smm.revokedAt=iso(now);q.smm.revokedBy='owner';records.push(q);
  const p=structuredClone(pkg(s,q.smm.packageId));if(!p||p.smm.version!==q.smm.version||p.smm.current.signature!==q.smm.material.signature)fail('VERSION_OR_SELECTION_CHANGED');
  if(body.action==='reschedule'){
   if(q.smm.storyTest)fail('TEST_SERIES_PROTECTED');const tmp=nextState(s,[q]);const m=candidate(tmp,p,q.smm.itemIds.map(id=>p.smm.current.items.find(i=>i.id===id)));if(formatBlock(tmp,m))fail(formatBlock(tmp,m));const [j]=createJobs(tmp,[{packageId:p.id,version:p.smm.version,itemIds:m.itemIds,digest:m.digest,scheduledAt:pragueTime(body.day,body.time),networks:body.networks}],now);await verifyFiles(storage,j.smm.material);if(s.officeContent.some(r=>r.id===j.id))j.id=smmId('approval80-job:'+j.id+':'+key);p.smm.approval={actor:'owner',version:p.smm.version,at:iso(now),jobId:j.id,digest:j.smm.material.digest,scheduledAt:j.smm.scheduledAt,networks:j.smm.approval.networks};records.push(p,j,decisionRecord(p,'approve',now,{jobId:j.id,scheduledAt:j.smm.scheduledAt,networks:j.smm.approval.networks}));result.jobs=[{id:j.id,packageId:p.id,scheduledAt:j.smm.scheduledAt}];
  }else if(currentBrief(s,p)){p.smm.status='OWNER_APPROVAL';p.smm.approval=null;p.smm.reviewed=null;records.push(p,decisionRecord(p,'revoke',now,{scheduledAt:q.smm.scheduledAt}));}
 }else fail('ACTION_NOT_ALLOWED',400);
 records.push(record(receiptKey(key),'engine80_receipt',{signature,result}));return {records,result};
}
export async function request80(req,o){
 const auth=req.headers.get('x-makster-bridge')||'';if(!/^[a-f0-9]{64}$/.test(o.bridgeHash||'')||!timingSafeEqual(Buffer.from(hash(auth)),Buffer.from(o.bridgeHash)))return Response.json({error:'AUTH_REQUIRED'},{status:401});
 try{const raw=await req.text();if(raw.length>60000)fail('BODY_LIMIT',413);const b=JSON.parse(raw||'{}'),qa=b.lane==='qa-state'||b.lane==='qa-action';if(req.method!=='POST'||!['state','action','qa-state','qa-action'].includes(b.lane))fail('ROUTE_DISABLED',405);
  const make=o.make||(()=>new CheckpointStore(o)),storage=o.storage||new ProductionStorage(o),now=(o.now||Date.now)();
  for(let attempt=0;attempt<3;attempt++){const st=make(),real=await st.get();const saved=rows(real,'engine80_qa_state').find(r=>r.id===qaId),s=qa?(saved?.smm.state||makeQa(real)):real;
   if(b.lane.endsWith('state'))return Response.json(view80(s,now,qa),{headers:{'cache-control':'private, no-store'}});
   const {records,result}=await action80(s,b.action,b.key,now,storage,{qa});if(!records.length)return Response.json(result);
   try{await st.applySmmRecords((qa?[record(qaId,'engine80_qa_state',{state:nextState(s,records),isolated:true,metaWrites:0})]:records).map(value=>({table:'officeContent',value})));await st.commit();return Response.json(result);}catch(e){if(e.status!==409||attempt===2)throw e;}
  }
 }catch(e){return Response.json({error:e.status?e.message:'APPROVAL_BACKEND_UNAVAILABLE'},{status:e.status||503});}
}
