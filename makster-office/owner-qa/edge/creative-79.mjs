import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {Archive761} from './archive-761.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {ProductionService} from './production.mjs';
import {SmmService,smmId} from './smm-service.mjs';
import {candidate,pragueTime} from './operations-76.mjs';
import {regularStoryMaterial,storyCapability} from './story-761.mjs';
import {weekPlans} from './quality-771.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm.brandId==='makster-atelier'&&x.smm.kind===k);
const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status});};
const actor={kind:'service',id:'engine79-editorial'};
export const briefs=[
 {id:'engine79-ergonomics',day:'2027-01-07',type:'STORY',sources:['MK-IVORY-CLASSIC-KITCHEN-03','MK-IVORY-CLASSIC-KITCHEN-06']},
 {id:'engine79-materials',day:'2027-01-12',type:'STORY',sources:['MK-BRAND-MAKSTER-04','MK-BRAND-MAKSTER-05']},
 {id:'engine79-wardrobe',day:'2027-01-13',type:'CAROUSEL',sources:['MK-MAHOGANY-WARDROBE-01','MK-MAHOGANY-WARDROBE-03','MK-MAHOGANY-WARDROBE-05']},
 {id:'engine79-craft',day:'2027-01-14',type:'STORY',sources:['MK-CLASSIC-CRAFT-02','MK-CLASSIC-CRAFT-03']},
 {id:'engine79-apartment',day:'2027-01-15',type:'CAROUSEL',sources:['MK-COMPLETE-APARTMENT-01','MK-COMPLETE-APARTMENT-02']},
 {id:'engine79-showcase',day:null,type:'REEL',sources:['MK-CLASSIC-WOOD-OFFICE-04','MK-CLASSIC-WOOD-OFFICE-05','MK-WHITE-BEDROOM-FURNITURE-02','MK-WHITE-BEDROOM-FURNITURE-04','MK-STRIPED-BEDROOM-05']},
 {id:'engine79-premium-reel',day:null,type:'REEL',sources:['MK-COMPLETE-APARTMENT-01','MK-COMPLETE-APARTMENT-02']}
];
// The accepted style is a direction, not approval of any newly generated image.
export const premiumStandard=Object.freeze({referencePhoto:'MK-COMPLETE-APARTMENT-01',referenceStatus:'OWNER_APPROVED_STYLE_REFERENCE_IMAGE_NOT_RECOVERED',lighting:'soft natural daylight, warm neutral color, photoreal editorial',preserve:'construction, functionality, recognizable real furniture',minorDetailVariation:'manual comparison required',precision:'OPTIONAL',newMaterialApproval:'REQUIRED'});
export const musicCandidates=[
 {id:'warm-acoustic',title:'Warm Acoustic',genre:'Acoustic',duration:24,sha256:'eccc6234277b94829643bea44e188a11d433751b3925b15866a4973ddeefb8a6'},
 {id:'elegant-jazz',title:'Elegant Jazz',genre:'Elegant Jazz',duration:24,sha256:'ef2e71a8ecd3c6b3c7393f72b496663118be59f5556ba863ce7854eb2f74b402'}
];
const musicBucket='creative-studio-private',musicPath=t=>'makster-office/creative79/music/'+t.id+'-'+t.sha256+'.mp3';
const musicMeta=t=>({id:t.id,title:t.title,genre:t.genre,duration:t.duration,origin:'Original Sound generation · recovered',rights:'OWNER_QA_AND_PLATFORM_CLEARANCE_REQUIRED',sendEligible:false});
async function musicRead(storage,t){const r=await storage.request('object/authenticated/'+musicBucket+'/'+musicPath(t));if(!r.ok)fail('MUSIC_NOT_AVAILABLE',404);const bytes=Buffer.from(await r.arrayBuffer());if(hash(bytes)!==t.sha256)fail('MUSIC_HASH_MISMATCH');return bytes;}
async function musicIngest(storage,t,data){const bytes=Buffer.from(data||'','base64');if(bytes.length<10000||bytes.length>1000000||hash(bytes)!==t.sha256)fail('MUSIC_HASH_MISMATCH');const bucket=await storage.request('bucket/'+musicBucket);if(!bucket.ok||(await bucket.json()).public!==false)fail('PRIVATE_MUSIC_REQUIRED');const r=await storage.request('object/'+musicBucket+'/'+musicPath(t),{method:'POST',headers:{'content-type':'audio/mpeg','x-upsert':'false'},body:bytes});if(!r.ok&&r.status!==409&&r.status!==400)fail('MUSIC_UPLOAD_FAILED');await musicRead(storage,t);return {...musicMeta(t),verified:true};}
const allowedIds=new Set(briefs.flatMap(b=>b.sources));
const pid=b=>smmId('production-package:'+b.id);
const rec=(b,p,review)=>({id:smmId('engine79-review:'+b.id),title:'7.9 editorial review',createdAt:new Date().toISOString(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'engine79_review',packageId:p.id,signature:p.smm.current.signature,version:p.smm.version,review,ownerApproved:false}});
export function premiumReview(x){return x?.construction==='PASS'&&x?.functionality==='PASS'&&x?.recognizability==='PASS'&&x?.artifacts==='PASS'&&x?.composition==='PASS'&&x?.text==='PASS'&&x?.minorChangesReviewed===true;}
export function verifyBrief(input,b){
 if(!b||!input||input.packageId!==b.id||JSON.stringify(input.sourcePhotoIds)!==JSON.stringify(b.sources))fail('BRIEF_SOURCE_MISMATCH');
 if(!Array.isArray(input.items)||input.items.some(i=>i.type!==b.type)||input.items.length!==(b.type==='STORY'?b.sources.length:1))fail('BRIEF_FORMAT_MISMATCH');
 if(!Array.isArray(input.files)||!input.files.length)fail('BRIEF_FILES_REQUIRED');
 if(b.type==='STORY'&&(input.files.length!==b.sources.length||input.files.some((f,i)=>f.classification!=='ORIGINAL_DERIVATIVE'||f.mime!=='image/jpeg'||f.width!==1080||f.height!==1920||f.sourcePhotoIds?.length!==1||f.sourcePhotoIds[0]!==b.sources[i]||input.items[i].fileIds?.length!==1||input.items[i].fileIds[0]!==f.id)))fail('STORY_REAL_PHOTO_REQUIRED');
 if(b.type==='CAROUSEL'&&(input.files.length!==b.sources.length||input.files.some((f,i)=>f.sourcePhotoIds?.length!==1||f.sourcePhotoIds[0]!==b.sources[i])))fail('CAROUSEL_PROVENANCE_MISMATCH');
 if(b.type==='CAROUSEL'&&(input.items[0].fileIds?.join()!==input.files.map(f=>f.id).join()||input.files.some(f=>f.mime!=='image/jpeg'||!['AI_ENHANCED','ORIGINAL_DERIVATIVE'].includes(f.classification))))fail('CAROUSEL_FILE_ORDER_REQUIRED');
 if(b.type==='REEL'&&(input.files.length!==1||input.items[0].fileIds?.[0]!==input.files[0].id||input.files[0].mime!=='video/mp4'||input.files[0].width!==1080||input.files[0].height!==1920||input.files[0].durationSeconds<15||input.files[0].durationSeconds>40||JSON.stringify(input.files[0].sourcePhotoIds)!==JSON.stringify(b.sources)))fail('REEL_PROVENANCE_OR_FORMAT_REQUIRED');
}
const safe=m=>({...m,files:m.files.map(({path,...f})=>({...f,url:'/api/v1/smm/production/file/'+m.packageId+'/'+m.version+'/'+f.id}))});
export async function plan79(s,storage){
 const newIds=new Set(briefs.map(pid));
 const old=weekPlans({...s,officeContent:s.officeContent.filter(x=>!newIds.has(x.id))}),plan=[...old.first,...old.reserve];
 for(const b of briefs.filter(b=>b.day)){const entry={day:b.day,scheduledAt:pragueTime(b.day,b.type==='STORY'?'12:00':'18:00'),format:b.type,material:null,state:'NEEDS_MATERIAL'};
 try{const p=rows(s,'production_package').find(p=>p.id===pid(b)),proof=rows(s,'engine79_review').find(r=>r.smm.packageId===p?.id&&r.smm.signature===p?.smm.current.signature);if(!proof||!premiumReview(proof.smm.review))fail('CREATIVE_REVIEW_REQUIRED');entry.material=candidate(s,p,p.smm.current.items);entry.state='PROPOSED';}catch(e){entry.reason=e.message;}
 const i=plan.findIndex(x=>x.day===b.day);if(i>=0){if(!plan[i].jobId)plan[i]=entry;}else plan.push(entry);}
 plan.sort((a,b)=>a.day.localeCompare(b.day));const used=new Set();
 for(const x of plan){if(!x.material)continue;const m=x.material;
 try{if(m.sourcePhotos.some(p=>used.has(p)))fail('REPEATED_SOURCE');for(const f of m.files){if(hash(await storage.get(f.path))!==f.sha256)fail('MEDIA_HASH_MISMATCH');}x.mediaVerified=true;x.formatEligible=x.format!=='STORY'||regularStoryMaterial(m);x.reviewEligible=x.formatEligible&&m.allowed.length===2&&(x.format!=='STORY'||storyCapability(s))&&Date.parse(x.scheduledAt)>Date.now()+60000;x.sendEligible=false;x.ownerApprovalRequired=true;for(const p of m.sourcePhotos)used.add(p);}catch(e){x.mediaVerified=false;x.sendEligible=false;x.reason=e.message;}x.material=safe(m);}
 const draftFor=b=>{const p=rows(s,'production_package').find(p=>p.id===pid(b));if(!p)return null;return {briefId:b.id,day:b.day,format:b.type,packageId:p.id,title:p.title,version:p.smm.version,status:p.smm.status,signature:p.smm.current.signature,files:p.smm.current.files.map(({path,...f})=>({...f,url:'/api/v1/smm/production/file/'+p.id+'/'+p.smm.version+'/'+f.id})),items:p.smm.current.items,sendEligible:false};};
 const reel=draftFor(briefs.at(-1)),drafts=briefs.map(draftFor).filter(Boolean);
 const metrics=rows(s,'engine76_metrics').sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).at(-1)?.smm;
 const music=await Promise.all(musicCandidates.map(async t=>{try{await musicRead(storage,t);return {...musicMeta(t),verified:true,url:'/api/v1/smm/creative79/music/'+t.id};}catch{return {...musicMeta(t),verified:false};}}));
 const queue=rows(s,'engine76_job').map(j=>({title:j.title,scheduledAt:j.smm.scheduledAt,status:j.smm.status,version:j.smm.version,networks:Object.fromEntries(Object.entries(j.smm.networks||{}).map(([k,v])=>[k,v.status]))}));
 return {version:'7.9',artDirection:'AI_PREMIUM_C',standard:premiumStandard,precision:'OPTIONAL',plan,storyRegular:storyCapability(s),reel,drafts,music,queue,analytics:metrics?{at:metrics.at,profiles:metrics.profiles,posts:metrics.posts,byPlatform:metrics.byPlatform,byProject:metrics.byProject,byFormat:metrics.byFormat}:null,provider:{status:'WAITING_PROVIDER_APPROVAL',paidCalls:0,capKc:0},metaWrites:0,ownerApprovalPersisted:false};
}
export async function request79(req,o){
 const ok=(name,d)=>/^[a-f0-9]{64}$/.test(d||'')&&timingSafeEqual(Buffer.from(hash(req.headers.get(name)||'')),Buffer.from(d));const scheduler=ok('x-makster-scheduler',o.schedulerHash),bridge=ok('x-makster-bridge',o.bridgeHash);
 if(!scheduler&&!bridge)return Response.json({error:'AUTH_REQUIRED'},{status:401});
 const make=()=>new CheckpointStore(o),storage=new ProductionStorage(o),archive=new Archive761(o);
 try{if(req.method!=='POST')fail('METHOD_DISABLED',405);const raw=await req.text();if(raw.length>1900000)fail('BODY_LIMIT',413);const b=JSON.parse(raw);if(!scheduler&&!['plan','music'].includes(b.lane))fail('SCHEDULER_REQUIRED',403);const st=make(),s=await st.get();
 if(b.lane==='plan')return Response.json(await plan79(s,storage),{headers:{'cache-control':'private, no-store'}});
 if(b.lane==='music'){const track=musicCandidates.find(x=>x.id===b.id);if(!track)fail('UNKNOWN_MUSIC',404);return new Response(await musicRead(storage,track),{headers:{'content-type':'audio/mpeg','cache-control':'private, no-store'}});}
 if(!scheduler)fail('SCHEDULER_REQUIRED',403);
 if(b.lane==='music-ingest'){const track=musicCandidates.find(x=>x.id===b.id);if(!track)fail('UNKNOWN_MUSIC',404);return Response.json(await musicIngest(storage,track,b.base64));}
 if(b.lane==='source'){if(!allowedIds.has(b.photoId))fail('SOURCE_NOT_IN_BRIEF',403);const a=rows(s,'engine761_source').find(r=>r.smm.photoId===b.photoId)?.smm;if(!a?.sourceVerified)fail('SOURCE_NOT_VERIFIED');const bytes=await archive.get(a);return Response.json({photoId:a.photoId,sha256:a.sha256,mime:a.mime,base64:Buffer.from(bytes).toString('base64')});}
 const brief=briefs.find(x=>x.id===(b.input?.packageId||b.briefId));if(!brief)fail('UNKNOWN_BRIEF',404);
 if(b.lane==='ingest'){verifyBrief(b.input,brief);if(rows(s,'production_package').some(p=>p.id===pid(brief)))fail('PACKAGE_ALREADY_IMPORTED');for(const id of brief.sources){const a=rows(s,'engine761_source').find(r=>r.smm.photoId===id)?.smm;if(!a?.sourceVerified)fail('SOURCE_REQUIRED');await archive.get(a);}
 await new ProductionService(st,storage,{bilingualRequired:true}).import(b.input,'engine79-'+brief.id,actor,await new SmmService(st,{MAKSTER_DIRECT_ONLY:true}).state());await st.commit();const p=rows(await make().get(),'production_package').find(x=>x.id===pid(brief));if(!p)fail('IMPORT_RECEIPT_REQUIRED');return Response.json({packageId:p.id,version:p.smm.version,signature:p.smm.current.signature,status:p.smm.status,metaWrites:0});}
 if(b.lane==='submit'){const p=rows(s,'production_package').find(p=>p.id===pid(brief));if(!p||p.smm.status!=='DRAFT'||p.smm.current.actorId!==actor.id||b.signature!==p.smm.current.signature||!premiumReview(b.review))fail('EXACT_DRAFT_REVIEW_REQUIRED');for(const f of p.smm.current.files)if(hash(await storage.get(f.path))!==f.sha256)fail('IMPORTED_HASH_MISMATCH');await new ProductionService(st,storage,{bilingualRequired:true}).action({kind:'submit',packageId:p.id},'engine79-submit-'+brief.id,actor,await new SmmService(st,{MAKSTER_DIRECT_ONLY:true}).state());await st.applySmmRecords([{table:'officeContent',value:rec(brief,p,b.review)}]);await st.commit();return Response.json({packageId:p.id,status:'OWNER_APPROVAL',metaWrites:0});}
 fail('LANE_DISABLED',400);}catch(e){return Response.json({error:e.status?e.message:String(e.message||'FAILED').slice(0,160)},{status:e.status||503});}
}

