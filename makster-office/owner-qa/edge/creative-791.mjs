import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {Archive761} from './archive-761.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {ProductionService,inspectFile,validatePackage} from './production.mjs';
import {SmmService,smmId} from './smm-service.mjs';
import {pragueTime} from './operations-76.mjs';
import {storyCapability} from './story-761.mjs';
import {plan79} from './creative-79.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm.brandId==='makster-atelier'&&x.smm.kind===k);
const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status});};
const actor={kind:'service',id:'engine791-editorial'};
export const reference=Object.freeze({photoId:'MK-COMPLETE-APARTMENT-01',referenceSha:'5ad513cb817a1249b8c43b6d4676e5c0c6525ea38717a875d659197df323e527',style:'AI Premium · soft natural daylight, believable editorial interiors, real furniture',precision:'OPTIONAL',provider:'OFF',approvalRequired:true});
export const briefs791=[
 ['bathroom','2027-01-04','CAROUSEL',['MK-CLASSIC-BATHROOM-FURNITURE-01','MK-CLASSIC-BATHROOM-FURNITURE-02']],
 ['wine','2027-01-05','STORY',['MK-WINE-CELLAR-01','MK-WINE-CELLAR-02']],
 ['contrast','2027-01-06','CAROUSEL',['MK-GLOSS-WALNUT-KITCHEN-01','MK-GLOSS-WALNUT-KITCHEN-03','MK-GLOSS-WALNUT-KITCHEN-04']],
 ['ivory','2027-01-07','STORY',['MK-IVORY-CLASSIC-KITCHEN-03','MK-IVORY-CLASSIC-KITCHEN-06']],
 ['bedroom','2027-01-08','CAROUSEL',['MK-WOOD-PANEL-BEDROOM-01','MK-WOOD-PANEL-BEDROOM-02']],
 ['library','2027-01-11','CAROUSEL',['MK-DARK-WOOD-LIBRARY-03','MK-DARK-WOOD-LIBRARY-02']],
 ['materials','2027-01-12','STORY',['MK-BRAND-MAKSTER-04','MK-BRAND-MAKSTER-05']],
 ['wardrobe','2027-01-13','CAROUSEL',['MK-MAHOGANY-WARDROBE-01','MK-MAHOGANY-WARDROBE-03','MK-MAHOGANY-WARDROBE-05']],
 ['craft','2027-01-14','STORY',['MK-CLASSIC-CRAFT-02','MK-CLASSIC-CRAFT-03']],
 ['apartment','2027-01-15','CAROUSEL',['MK-COMPLETE-APARTMENT-01','MK-COMPLETE-APARTMENT-02']],
 ['premium-reel',null,'REEL',['MK-COMPLETE-APARTMENT-01','MK-COMPLETE-APARTMENT-02']],
 ['craft-reel',null,'REEL',['MK-CLASSIC-CRAFT-02','MK-CLASSIC-CRAFT-03','MK-CLASSIC-BATHROOM-FURNITURE-01','MK-MAHOGANY-WARDROBE-01']]
].map(([name,day,type,sources])=>Object.freeze({id:'engine791-'+name,day,type,sources}));
const pid=b=>smmId('production-package:'+b.id);
const sourceSet=new Set(briefs791.flatMap(x=>x.sources));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verify791(input,brief,sourceHashes){
 if(!brief||input?.packageId!==brief.id||!eq(input.sourcePhotoIds,brief.sources))fail('BRIEF_SOURCE_MISMATCH');
 if(!Array.isArray(input.items)||!Array.isArray(input.files)||input.items.some(x=>x.type!==brief.type))fail('FORMAT_MISMATCH');
 let expected=brief.type==='REEL'?1:brief.sources.length;
 if(input.files.length!==expected||input.items.length!==(brief.type==='STORY'?expected:1))fail('FRAME_COUNT_MISMATCH');
 if(brief.type==='CAROUSEL'&&(expected<2||expected>3))fail('CAROUSEL_2_TO_3_REQUIRED');
 const order=brief.type==='STORY'?input.items.map(i=>i.fileIds?.[0]):input.items[0].fileIds;
 if(!eq(order,input.files.map(f=>f.id))||input.items.some(i=>i.channels?.join(',')!=='instagram,facebook'))fail('ORDER_OR_CHANNEL_MISMATCH');
 for(const [i,f] of input.files.entries()){
  inspectFile(f);const reel=brief.type==='REEL',story=brief.type==='STORY';const ids=reel?brief.sources:[brief.sources[i]];
  if(!eq(f.sourcePhotoIds,ids)||!['AI_ENHANCED','ORIGINAL_DERIVATIVE'].includes(f.classification)||f.width!==1080||f.height!==(story||reel?1920:1350)||f.mime!==(reel?'video/mp4':'image/jpeg'))fail('EXACT_FORMAT_OR_PROVENANCE_REQUIRED');
  if(!f.operations.includes('PHOTO_FIRST_791')||!f.operations.includes('NO_CATALOG_BORDERS')||!f.operations.some(x=>x==='FULL_BLEED'||x==='PHOTO_DIPTYCH'))fail('PHOTO_FIRST_LAYOUT_REQUIRED');
  if(ids.some(id=>!sourceHashes[id]||!f.operations.includes('SOURCE_SHA256:'+sourceHashes[id])))fail('SOURCE_HASH_REQUIRED');
  if(f.classification==='AI_ENHANCED'&&(!f.operations.includes('REFERENCE_SHA256:'+reference.referenceSha)||!f.operations.some(x=>/^AI_INPUT_SHA256:[a-f0-9]{64}$/.test(x))))fail('AI_REFERENCE_PROVENANCE_REQUIRED');
  if(reel&&(f.durationSeconds<15||f.durationSeconds>40||!f.operations.includes('PHOTO_MONTAGE')||!f.operations.includes('MUSIC_CANDIDATE_NOT_CLEARED')))fail('REEL_HOLD_REQUIRED');
 }
 return {status:'TECHNICAL_PASS_VISUAL_OWNER_QA',ownerApproved:false,sendEligible:false};
}
export function quality791(review){const checks=['construction','functionality','recognizability','naturalLighting','artifactFree','composition','textAndLogo','referenceMatch'];const hold=checks.filter(k=>review?.[k]!=='PASS');return {status:hold.length?'HOLD_VISUAL_QA':'READY_FOR_OWNER_REVIEW',hold,ownerApproved:false,sendEligible:false};}
const clean=f=>{const {path,...safe}=f;return safe;};
const makeMedia=(p,f)=>({...clean(f),url:'/api/v1/smm/production/file/'+p.id+'/'+p.smm.version+'/'+f.id,sourceUrl:f.sourcePhotoIds.length===1?'/api/v1/smm/creative791/source/'+f.sourcePhotoIds[0]:null});
export async function plan791(s,storage){
 // Keep the 7.9 music, analytics and schedule intact; never schedule from this preview.
 const old=await plan79(s,storage);
 const drafts=await Promise.all(briefs791.map(async b=>{
  const p=rows(s,'production_package').find(p=>p.id===pid(b)),proof=rows(s,'engine791_review').find(r=>r.smm.packageId===p?.id&&r.smm.signature===p?.smm.current.signature);
  if(!p||!proof)return {...b,mediaVerified:false,state:'NEEDS_MATERIAL',sendEligible:false};
  const verified=await Promise.all(p.smm.current.files.map(async f=>{try{return hash(await storage.get(f.path))===f.sha256}catch{return false}}));const ok=verified.every(Boolean);
  return {...b,packageId:p.id,version:p.smm.version,title:p.title,state:ok?'OWNER_QA':'NEEDS_MATERIAL',status:p.smm.status,mediaVerified:ok,files:p.smm.current.files.map(f=>makeMedia(p,f)),items:p.smm.current.items,quality:quality791(proof.smm.visualReview),note:proof.smm.note,sendEligible:false};
 }));
 return {version:'7.9.1',standard:reference,plan:drafts.filter(b=>b.day).map(b=>({...b,scheduledAt:pragueTime(b.day,b.type==='STORY'?'12:00':'18:00')})),reels:drafts.filter(b=>!b.day),queue:old.queue,analytics:old.analytics,music:old.music,storyRegular:storyCapability(s),provider:{...old.provider,autonomousArtInference:false,rendering:'REUSABLE_PHOTO_FIRST'},metaWrites:0,ownerApprovalPersisted:false};
}
export async function request791(req,o){
 const ok=(name,d)=>/^[a-f0-9]{64}$/.test(d||'')&&timingSafeEqual(Buffer.from(hash(req.headers.get(name)||'')),Buffer.from(d));const scheduler=ok('x-makster-scheduler',o.schedulerHash),bridge=ok('x-makster-bridge',o.bridgeHash);
 if(!scheduler&&!bridge)return Response.json({error:'AUTH_REQUIRED'},{status:401});
 try{
  if(req.method!=='POST')fail('METHOD_DISABLED',405);const raw=await req.text();if(raw.length>1900000)fail('BODY_LIMIT',413);const b=JSON.parse(raw);
  if(!scheduler&&!['plan','source'].includes(b.lane))fail('SCHEDULER_REQUIRED',403);
  const st=new CheckpointStore(o),s=await st.get(),storage=new ProductionStorage(o),archive=new Archive761(o);
  if(b.lane==='plan')return Response.json(await plan791(s,storage),{headers:{'cache-control':'private, no-store'}});
  if(b.lane==='source'){if(!sourceSet.has(b.photoId))fail('SOURCE_NOT_IN_BRIEF',403);const a=rows(s,'engine761_source').find(r=>r.smm.photoId===b.photoId)?.smm;if(!a?.sourceVerified)fail('SOURCE_NOT_VERIFIED');return new Response(await archive.get(a),{headers:{'content-type':a.mime,'cache-control':'private, no-store','x-content-sha256':a.sha256}});}
  if(b.lane!=='ingest'||!scheduler)fail('LANE_DISABLED',403);
  const brief=briefs791.find(x=>x.id===b.input?.packageId);if(!brief)fail('UNKNOWN_BRIEF',404);
  const sourceHashes={};for(const id of brief.sources){const a=rows(s,'engine761_source').find(r=>r.smm.photoId===id)?.smm;if(!a?.sourceVerified)fail('SOURCE_REQUIRED');await archive.get(a);sourceHashes[id]=a.sha256;}
  verify791(b.input,brief,sourceHashes);
  if(typeof b.note!=='string'||b.note.length>1000)fail('VISUAL_NOTE_REQUIRED');
  let p=rows(s,'production_package').find(p=>p.id===pid(brief));if(p&&p.smm.current.actorId!==actor.id)fail('OWNERSHIP_CONFLICT');
  if(!p){await new ProductionService(st,storage,{bilingualRequired:true}).import(b.input,'engine791-'+brief.id,actor,await new SmmService(st,{MAKSTER_DIRECT_ONLY:true}).state());await st.commit();}
  const st2=new CheckpointStore(o);p=rows(await st2.get(),'production_package').find(p=>p.id===pid(brief));if(!p||p.smm.status!=='DRAFT'||p.smm.current.actorId!==actor.id)fail('DRAFT_RECEIPT_REQUIRED');
  if(!eq(p.smm.current.files.map(f=>f.sha256),b.input.files.map(f=>f.sha256)))fail('EXACT_DRAFT_HASH_REQUIRED');
  for(const f of p.smm.current.files)if(hash(await storage.get(f.path))!==f.sha256)fail('IMPORTED_HASH_MISMATCH');
  const rec={id:smmId('engine791-review:'+brief.id),title:'7.9.1 candidate only',createdAt:new Date().toISOString(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'engine791_review',packageId:p.id,signature:p.smm.current.signature,note:b.note,visualReview:{},ownerApproved:false}};
  await st2.applySmmRecords([{table:'officeContent',value:rec}]);await st2.commit();
  return Response.json({packageId:p.id,version:p.smm.version,status:p.smm.status,files:p.smm.current.files.length,quality:quality791({}),metaWrites:0,sendEligible:false});
 }catch(e){return Response.json({error:e.status?e.message:String(e.message||'FAILED').slice(0,160)},{status:e.status||503});}
}
