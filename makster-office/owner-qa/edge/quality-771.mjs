// Private Owner QA comparison. No Meta client write methods, no scheduling, no content approval.
import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {Archive761} from './archive-761.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {candidate,plan14,pragueTime} from './operations-76.mjs';
import {regularStoryMaterial,storyCapability,TEST_PACKAGE} from './story-761.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm.brandId==='makster-atelier'&&x.smm.kind===k);
const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status});};
const idFor=x=>{const h=hash('quality771:'+x);return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32);};
const checks=['construction','hardware','proportions','materials','lighting','artifacts','composition','legibility','brand','diversity'];
// A visual comparison is evidence, not a reconstruction detector. Unknown never becomes PASS.
export function qualityGate(review){const errors=checks.filter(k=>review?.[k]!=='PASS');return {status:errors.length?'REVISION_REQUIRED':'READY_FOR_OWNER_QA',failedOrUnknown:errors,publicRelease:false};}
export const examples=[
 {id:'kitchen',title:'Кухня · глянцевые фасады',photoId:'MK-GLOSS-WALNUT-KITCHEN-01',packageId:'84743890-1a2a-464f-a6e4-adaeb6bbb7e0',note:'AI изменил рисунок древесины, длину отдельных ручек, контуры острова и оконного проёма.'},
 {id:'wardrobe',title:'Шкаф · горизонтальные линии',photoId:'MK-STRIPED-BEDROOM-01',packageId:'313759d1-4942-48e1-ac13-529bd8302d7d',note:'AI изменил порядок и толщину полос, форму ручек и геометрию двери справа.'},
 {id:'bedroom',title:'Классический комод',photoId:'MK-WHITE-BEDROOM-FURNITURE-01',packageId:'a1565883-a421-4d41-abc1-94300c4d4f6d',note:'AI изменил форму декоративных металлических ручек, изгиб ножек и рельеф фасадов.'}
];
const reserveTopics={'2027-01-11':'Библиотека · характер интерьера','2027-01-12':'Фурнитура и детали · серия Stories','2027-01-13':'Гардеробная · организация хранения','2027-01-14':'Производство · детали мастерства','2027-01-15':'Индивидуальный интерьер · общий вид и детали'};
const fixed=[
 ['2027-01-04','23f82009-417b-42c0-a1ca-2c9ad076e821',['carousel'],2],
 ['2027-01-05','c660d99f-e5b7-4280-ab03-a3b2d46be47b',['story-frame-1','story-frame-2'],2],
 ['2027-01-06','84743890-1a2a-464f-a6e4-adaeb6bbb7e0',['carousel'],1],
 ['2027-01-07','802f192a-b8a5-431c-a12e-f5fed98c86d3',['function-story-1','function-story-2','function-story-3'],2],
 ['2027-01-08','ba6b3501-eeff-45bc-a09d-341ceb998b20',['carousel'],2]
];
const safe=m=>({...m,files:m.files.map(({path,...f})=>({...f,url:'/api/v1/smm/production/file/'+m.packageId+'/'+m.version+'/'+f.id}))});
const source=(s,e)=>rows(s,'engine761_source').find(r=>r.smm.photoId===e.photoId)?.smm;
function comparison(s,e){const a=source(s,e),p=rows(s,'production_package').find(x=>x.id===e.packageId),run=rows(s,'engine77_run').find(x=>x.smm.packageId===e.packageId);const f=p?.smm.current.files.find(x=>x.sourcePhotoIds?.length===1&&x.sourcePhotoIds[0]===e.photoId);
 if(!a?.sourceVerified||!f||!run||run.smm.signature!==p.smm.current.signature||p.smm.current.actorId!=='engine77-editorial')fail('COMPARISON_SOURCE_OR_SERVER_RECEIPT_MISSING',404);
 const c=rows(s,'engine771_comparison').filter(x=>x.smm.example===e.id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).at(-1)?.smm;
 return {a,b:f,c,run:run.smm};
}
const locked=(s,m)=>rows(s,'engine76_job').some(r=>r.smm.packageId===m.packageId&&!['REVOKED','REVISION_REQUESTED'].includes(r.smm.status));
export function weekPlans(s,now=Date.now()){
 const first=fixed.map(([day,id,ids,v])=>{const format=ids.length>1?'STORY':'CAROUSEL',scheduledAt=pragueTime(day,format==='STORY'?'12:00':'18:00');try{const p=rows(s,'production_package').find(x=>x.id===id);if(p?.smm.version!==v)fail('VERSION_CHANGED');const items=ids.map(i=>p.smm.current.items.find(x=>x.id===i));if(items.some(i=>!i))fail('ITEM_CHANGED');const m=candidate(s,p,items);if(m.allowed.length!==2)fail('BOTH_PLATFORMS_REQUIRED');return{day,scheduledAt,format,material:m,state:'PROPOSED'};}catch(e){return{day,scheduledAt,format,material:null,state:'NEEDS_REVIEW',reason:e.message};}});
 const used=new Set(first.flatMap(x=>x.material?.sourcePhotos||[]));const projects=new Set(first.flatMap(x=>x.material?[x.material.project]:[]));
 const reserved=rows(s,'engine76_job').filter(x=>!['REVOKED','REVISION_REQUESTED'].includes(x.smm.status)).flatMap(x=>x.smm.material?.sourcePhotos||[]);for(const x of reserved)used.add(x);
 const copy={...s,officeContent:s.officeContent.filter(x=>x.smm?.kind!=='production_package'||(![...x.smm.current.sourcePhotos||[]].some(z=>used.has(z.photoId)||projects.has(z.projectId))&&x.id!==TEST_PACKAGE)).map(x=>{
 if(x.smm?.kind!=='production_package')return x;
 const items=x.smm.current.items,files=x.smm.current.files;
 // Never let an unsupported story series occupy a reserve slot and mask a valid one.
 const stories=items.filter(i=>i.type==='STORY');
 if(!stories.length||regularStoryMaterial({format:'STORY',files:stories.flatMap(i=>i.fileIds.map(id=>files.find(f=>f.id===id))).filter(Boolean)})&&stories.every(i=>i.fileIds.every(id=>files.some(f=>f.id===id))))return x;
 return {...x,smm:{...x.smm,current:{...x.smm.current,items:items.filter(i=>i.type!=='STORY')}}};
 })};
 const reserve=plan14(copy,'2027-01-11',now).filter(x=>x.day<='2027-01-17').map(x=>{if(x.material&&(x.material.allowed.length!==2||x.format==='STORY'&&!regularStoryMaterial(x.material)))return {...x,material:null,state:'NEEDS_MATERIAL',reason:'FORMAT_OR_CHANNEL_HOLD',topic:reserveTopics[x.day]};return x.material?x:{...x,topic:reserveTopics[x.day],reason:'NO_VERIFIED_DISTINCT_MATERIAL'};});
 return {first,reserve,storyRegular:storyCapability(s),metaWrites:0,ownerApprovalPersisted:false};
}
async function runPlan(s,storage){const plan=weekPlans(s);for(const x of [...plan.first,...plan.reserve]){if(!x.material)continue;let ok=true;try{for(const f of x.material.files)if(hash(await storage.get(f.path))!==f.sha256)throw Error('HASH');}catch{ok=false;}x.mediaVerified=ok;x.formatEligible=x.format!=='STORY'||regularStoryMaterial(x.material);x.sendEligible=ok&&x.formatEligible&&(x.format!=='STORY'||plan.storyRegular);x.sendEligible=x.sendEligible&&!locked(s,x.material)&&Date.parse(x.scheduledAt)>Date.now()+60000;x.material=safe(x.material);}return plan;}
const content=(b,m,h)=>new Response(b,{headers:{'content-type':m,'cache-control':'private, no-store','x-content-sha256':h,'x-content-type-options':'nosniff'}});
export async function qualityRequest(req,o){
 const ok=(name,d)=>/^[a-f0-9]{64}$/.test(d||'')&&timingSafeEqual(Buffer.from(hash(req.headers.get(name)||'')),Buffer.from(d));const scheduler=ok('x-makster-scheduler',o.schedulerHash),bridge=ok('x-makster-bridge',o.bridgeHash);
 if(!scheduler&&!bridge)return Response.json({error:'AUTH_REQUIRED'},{status:401});
 const make=()=>new CheckpointStore(o),storage=new ProductionStorage(o),archive=new Archive761(o);
 try{if(req.method!=='POST')fail('METHOD_DISABLED',405);const raw=await req.text();if(raw.length>1900000)fail('BODY_LIMIT',413);const b=JSON.parse(raw),s=await make().get();
 if(b.lane==='gallery'){return Response.json({version:'7.7.1',examples:examples.map(e=>{const {a,b,c,run}=comparison(s,e);return{...e,variants:[{id:'A',label:'Original',hash:a.sha256,mime:a.mime},{id:'B',label:'Autonomous Office',hash:b.sha256,mime:b.mime,serverRun:run.status},{id:'C',label:'Generative AI Premium',hash:c?.sha256||null,review:c?.review||null,status:c?.verdict?.status||'MISSING',note:e.note}].map(v=>({...v,url:v.hash?'/api/v1/smm/creative771/image/'+e.id+'/'+v.id:null}))};}),metaWrites:0});}
 if(b.lane==='plan')return Response.json(await runPlan(s,storage));
 const e=examples.find(x=>x.id===b.example);if(!e)fail('UNKNOWN_EXAMPLE',404);const {a,b:f,c}=comparison(s,e);
 if(b.lane==='image'){if(b.variant==='A')return content(await archive.get(a),a.mime,a.sha256);const v=b.variant==='B'?f:b.variant==='C'?c:null;if(!v)fail('VARIANT_MISSING',404);const bytes=await storage.get(v.path);if(hash(bytes)!==v.sha256)fail('VARIANT_HASH_MISMATCH');return content(bytes,v.mime,v.sha256);}
 if(b.lane!=='ingest-c'||!scheduler)fail('SCHEDULER_REQUIRED',403);
 if(typeof b.base64!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.base64)||!/^[a-f0-9]{64}$/.test(b.generatedOriginalSha||''))fail('INVALID_C');
 const bytes=Buffer.from(b.base64,'base64'),sha=hash(bytes);if(bytes.length<100||bytes.length>1000000||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||sha!==b.sha256)fail('C_HASH_OR_FORMAT_MISMATCH');
 const review={construction:'FAIL',hardware:'FAIL',proportions:'UNKNOWN',materials:'UNKNOWN',lighting:'PASS',artifacts:'UNKNOWN',composition:'PASS',legibility:'PASS',brand:'UNKNOWN',diversity:'PASS'},verdict=qualityGate(review);
 const path='owner-qa-771/'+e.id+'/'+sha+'.jpg',rec={id:idFor(e.id+':'+sha),title:'Owner QA comparison only',createdAt:new Date().toISOString(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'engine771_comparison',example:e.id,sourcePhotoId:e.photoId,originalSha:a.sha256,serverSha:f.sha256,sha256:sha,generatedOriginalSha:b.generatedOriginalSha,bytes:bytes.length,path,mime:'image/jpeg',provider:'ChatGPT active session',review,verdict,notes:e.note,classification:'AI_ENHANCED',publishable:false}};
 if(rows(s,'engine771_comparison').some(x=>x.id===rec.id))return Response.json({status:'REUSED',sha256:sha,verdict,metaWrites:0});
 // Exactly three bounded QA variants, no arbitrary write paths or package ingestion.
 if(rows(s,'engine771_comparison').length>=3)fail('QA_COMPARISON_LIMIT');
 await storage.ensure();await storage.put(path,bytes,'image/jpeg');if(hash(await storage.get(path))!==sha)fail('STORED_HASH_MISMATCH');
 for(let i=0;i<5;i++){const st=make();await st.get();try{await st.applySmmRecords([{table:'officeContent',value:rec}]);await st.commit();return Response.json({status:'STORED',sha256:sha,verdict,metaWrites:0});}catch(err){if(err.status!==409||i===4)throw err;}}
 }catch(e){return Response.json({error:e.message||'QA_FAILED'},{status:e.status||503});}
}
