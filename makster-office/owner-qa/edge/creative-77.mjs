// Independent preparation only. No Graph client, token, approval, or publishing route.
import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {Archive761} from './archive-761.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {ProductionService} from './production.mjs';
import {SmmService,smmId} from './smm-service.mjs';
import {templates} from './editorial-751-templates.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm.brandId==='makster-atelier'&&x.smm.kind===k);
const record=(key,kind,data)=>({id:smmId(key),title:kind,createdAt:new Date().toISOString(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind,...data}});
const actor={kind:'service',id:'engine77-editorial'};
const iso=()=>new Date().toISOString();
const day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
// These short, project-specific claims are based on visible details only; no inferred materials or hardware.
// A new project with no verified facts is an external creative brief, not an automatically completed publication.
const concepts={
 'PRJ-WHITE-BEDROOM-FURNITURE':{title:'Řemeslo ukryté v detailu.',cs:'Jemně tvarované bílé čelní plochy a dekorativní úchytky propojují komodu a stolek v jednom skutečném projektu. Klasický charakter nábytku se ukazuje právě v detailu.',ru:'Мастерство в деталях. Мягкие изгибы светлых фасадов и декоративные ручки объединяют комод и столик в одном реальном проекте. Характер классической мебели раскрывается в деталях.',tag:'nabytek',direction:'Heritage & Classic',detailPair:true,reviewed:['MK-WHITE-BEDROOM-FURNITURE-01','MK-WHITE-BEDROOM-FURNITURE-03']},
 'PRJ-STRIPED-BEDROOM':{title:'Klid v čistých liniích.',cs:'Světlá vestavěná skříň, jemné vodorovné členění a čisté linie. Nábytek na míru dává úložnému prostoru jednotný výraz a nechává vyniknout klid interiéru.',ru:'Спокойствие чистых линий. Светлый встроенный шкаф, тонкие горизонтальные линии и лаконичная геометрия. Мебель на заказ объединяет систему хранения и подчёркивает спокойный характер интерьера.',tag:'satniskrin',direction:'Architectural Photography',reviewed:['MK-STRIPED-BEDROOM-01','MK-STRIPED-BEDROOM-04']},
 'PRJ-COMPLETE-APARTMENT':{title:'Domov, který má vlastní rytmus.',cs:'Kuchyň a jídelní kout v jednom interiéru: světlé rámové plochy, kontrastní čalounění a přirozený rytmus prostoru. Individuální výroba pomáhá propojit nábytek s charakterem domova.',ru:'Дом со своим ритмом. Кухня и обеденная зона в одном интерьере: светлые рамочные поверхности, контрастная обивка и естественный ритм пространства. Индивидуальное изготовление помогает объединить мебель с характером дома.',tag:'interier',direction:'Warm Lifestyle',reviewed:[]},
 'PRJ-GLOSS-WALNUT-KITCHEN':{title:'Kontrast, který dává kuchyni hloubku.',cs:'Světlé a tmavé lesklé plochy, velké okno a ostrůvek. Pohledy ze skutečné realizace ukazují, jak kontrast pomáhá vyniknout proporcím kuchyně.',ru:'Контраст, который придаёт кухне глубину. Светлые и тёмные глянцевые поверхности, большое окно и остров. Разные ракурсы реального проекта показывают, как контраст подчёркивает пропорции кухни.',tag:'kuchynenamiru',direction:'Contemporary Luxury',reviewed:['MK-GLOSS-WALNUT-KITCHEN-01','MK-GLOSS-WALNUT-KITCHEN-03','MK-GLOSS-WALNUT-KITCHEN-04']}
};
export function inventory(s){
 const sources=rows(s,'engine761_source').map(x=>x.smm),packages=rows(s,'production_package'),projects=new Map();
 const used=new Map();for(const p of packages)for(const z of p.smm.current?.sourcePhotos||[]){if(!used.has(z.photoId))used.set(z.photoId,[]);used.get(z.photoId).push({packageId:p.id,version:p.smm.version,status:p.smm.status});}
 for(const x of sources){const key=x.projectId;if(!projects.has(key))projects.set(key,{projectId:key,photos:[],used:0});let p=projects.get(key);const history=used.get(x.photoId)||[];p.used+=history.length;p.photos.push({photoId:x.photoId,width:x.width,height:x.height,mime:x.mime,view:x.view,classification:x.classification,quality:x.visualReview,history,verified:x.sourceVerified===true});}
 return {total:sources.length,projects:[...projects.values()],counts:Object.fromEntries([...new Set(sources.map(x=>x.classification))].map(k=>[k,sources.filter(x=>x.classification===k).length])),cachedJpeg:rows(s,'engine75_source').length};
}
export function select(s){
 const inv=inventory(s),source=rows(s,'engine761_source').map(x=>x.smm);
 const active=rows(s,'production_package').filter(x=>!x.smm.archivedAt&&!x.smm.testOnly);
 const used=new Set(active.flatMap(p=>(p.smm.current?.sourcePhotos||[]).map(x=>x.photoId)));
 const projectUsed=new Map();for(const p of active)for(const id of new Set((p.smm.current?.sourcePhotos||[]).map(x=>x.projectId)))projectUsed.set(id,(projectUsed.get(id)||0)+1);
 const published=new Set([...rows(s,'engine76_job'),...rows(s,'meta_publish_job')].filter(j=>Object.values(j.smm.networks||{}).some(n=>n.externalId||n.attempts?.length||n.status==='SCHEDULED')).flatMap(j=>j.smm.material?.sourcePhotos||active.find(p=>p.id===j.smm.packageId)?.smm.current?.sourcePhotos?.map(x=>x.photoId)||[]));
 const pool=source.filter(x=>x.sourceVerified&&x.classification==='REAL_PHOTOGRAPH'&&['REVIEW_FOR_EDITORIAL','TONAL_OR_COMPOSITION_REVIEW'].includes(x.visualReview)&&!used.has(x.photoId)&&!published.has(x.photoId));const candidates=[];for(const p of inv.projects){const brief=concepts[p.projectId];if(!brief)continue;
 const photos=source.filter(x=>x.projectId===p.projectId&&x.sourceVerified&&x.classification==='REAL_PHOTOGRAPH'&&['REVIEW_FOR_EDITORIAL','TONAL_OR_COMPOSITION_REVIEW'].includes(x.visualReview)&&brief.reviewed.includes(x.photoId)&&!used.has(x.photoId)&&!published.has(x.photoId)&&x.width>=500&&x.height>=500);
 const wide=photos.find(x=>x.view==='WIDE')||(brief.detailPair?photos.find(x=>x.view==='DETAIL'):null),others=photos.filter(x=>x!==wide&&['ALTERNATE','DETAIL'].includes(x.view));if(!wide||!others.length)continue;
 candidates.push({projectId:p.projectId,brief,sources:[wide,...others.slice(0,2)],prior:projectUsed.get(p.projectId)||0});}
 candidates.sort((a,b)=>a.prior-b.prior||a.projectId.localeCompare(b.projectId));return {inventory:inv,eligiblePool:pool.length,waitingConceptReview:[...new Set(pool.map(x=>x.projectId))].filter(id=>!candidates.some(c=>c.projectId===id)),next:candidates[0]||null,candidates:candidates.map(x=>({projectId:x.projectId,photos:x.sources.map(y=>y.photoId),prior:x.prior}))};
}
export function frame(source,brand,index,direction){
 // No generative changes, cropping, invented details or perspective transformations.
 // Original ratio is preserved; landscape subjects get a generous editorial 4:3 canvas.
 if(!source?.width||!source?.height||source.width*source.height>10000000)throw Error('DECODE_LIMIT');
 const width=1080,height=['Contemporary Luxury','Heritage & Classic'].includes(direction)?720:810, data=new Uint8Array(width*height*4),bg=direction==='Architectural Photography'?[243,239,231]:[246,243,235];
 for(let i=0;i<data.length;i+=4){data[i]=bg[0];data[i+1]=bg[1];data[i+2]=bg[2];data[i+3]=255;}
 const box=height===720?{x:12,y:12,w:1056,h:600}:{x:index===0?36:20,y:index===0?26:20,w:index===0?1008:1040,h:index===0?674:700};
 const scale=Math.min(box.w/source.width,box.h/source.height),w=Math.floor(source.width*scale),h=Math.floor(source.height*scale),ox=box.x+Math.floor((box.w-w)/2),oy=box.y+Math.floor((box.h-h)/2);
 // Bilinear sampling: faithful full-frame photograph, very mild lift, no invented objects.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const fx=Math.max(0,Math.min(source.width-1,(x+.5)/scale-.5)),fy=Math.max(0,Math.min(source.height-1,(y+.5)/scale-.5)),sx=Math.floor(fx),sy=Math.floor(fy),nx=Math.min(sx+1,source.width-1),ny=Math.min(sy+1,source.height-1),tx=fx-sx,ty=fy-sy,b=((oy+y)*width+ox+x)*4;
 for(let k=0;k<3;k++){const a=source.data[(sy*source.width+sx)*4+k]*(1-tx)+source.data[(sy*source.width+nx)*4+k]*tx,c=source.data[(ny*source.width+sx)*4+k]*(1-tx)+source.data[(ny*source.width+nx)*4+k]*tx,v=a*(1-ty)+c*ty;data[b+k]=Math.round(Math.min(255,v+(direction==='Heritage & Classic'?16:4)*(1-v/255)));}data[b+3]=255;}
 // Copy the established real MA monogram, never synthesize brand artwork.
 const sz=76;for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){const a=((44+Math.floor(y*96/sz))*brand.width+930+Math.floor(x*96/sz))*4,b=((height-88+y)*width+width-24-sz+x)*4;data.set(brand.data.subarray(a,a+4),b);}
 return {width,height,data};
}
export function captions(brief){return Object.fromEntries(['instagram','facebook'].map(n=>[n,brief.title+'\n\n'+brief.cs+'\n\n'+brief.ru+'\n\nNavrhneme řešení také pro váš prostor. / Разработаем мебель для вашего пространства. '+(n==='instagram'?'Více v profilu. / Подробнее в профиле.':'https://www.maksteratelier.com/')+'\n\n#maksteratelier #nabyteknamiru #'+brief.tag]));}
async function persist(make,rec){for(let i=0;i<5;i++){const st=make();await st.get();try{await st.applySmmRecords([{table:'officeContent',value:rec}]);await st.commit();return;}catch(e){if(e.status!==409||i===4)throw e;}}}
async function create({make,archive,storage,decode,codec,selection}){
 const {brief,projectId,sources}=selection,packageId='engine77-'+hash(projectId+':'+sources.map(x=>x.sha256).join(':')).slice(0,24),id=smmId('production-package:'+packageId),key='engine77-run:'+packageId;
 let st=make(),s=await st.get();const prior=rows(s,'engine77_run').find(x=>x.id===smmId(key));
 if(prior?.smm.status==='OWNER_APPROVAL'||prior?.smm.status==='DRAFT_REVIEW_REQUIRED')return {status:prior.smm.status,packageId:id,reused:true};
 if(prior?.smm.status==='RUNNING'&&Date.parse(prior.smm.leaseUntil)>Date.now())return {status:'RUNNING',duplicatePrevented:true};
 if((prior?.smm.attempts||0)>=3)return {status:'RETRY_LIMIT'};
 const run=record(key,'engine77_run',{projectId,packageId:id,status:'RUNNING',attempts:(prior?.smm.attempts||0)+1,leaseUntil:new Date(Date.now()+300000).toISOString(),sourcePhotoIds:sources.map(x=>x.photoId),paidCalls:0,metaWrites:0});
 // CAS claim using same read revision; no concurrent claims.
 await st.applySmmRecords([{table:'officeContent',value:run}]);await st.commit();
 try{const logo=codec.decode(Buffer.from(templates[1],'base64'),{useTArray:true}),files=[];
 for(let i=0;i<sources.length;i++){const x=sources[i],raw=await archive.get(x),photo=await decode(raw,x.mime);if(photo.width!==x.width||photo.height!==x.height)throw Error('SOURCE_DECODE_DIMENSIONS');const out=frame(photo,logo,i,brief.direction),bytes=Buffer.from(codec.encode(out,88).data),check=codec.decode(bytes,{useTArray:true});if(check.width!==out.width||check.height!==out.height||bytes.length>1000000)throw Error('OUTPUT_QA_FAILED');files.push({id:'slide-'+(i+1),mime:'image/jpeg',width:out.width,height:out.height,sha256:hash(bytes),base64:bytes.toString('base64'),sourcePhotoIds:[x.photoId],classification:'ORIGINAL_DERIVATIVE',operations:['PRIVATE_ORIGINAL_SHA256_VERIFIED','FULL_FRAME_BILINEAR_NO_CROP','MILD_TONE_CORRECTION','EXISTING_BRAND_MONOGRAM','NOT_GENERATIVE_AI'],alt:brief.title});}
 const input={schema:'makster.content-package.v1',brandId:'makster-atelier',packageId,title:brief.title,language:'CS',sourcePhotoIds:sources.map(x=>x.photoId),files,items:[{id:'carousel',type:'CAROUSEL',title:brief.title,fileIds:files.map(x=>x.id),channels:['instagram','facebook'],captions:captions(brief)}],concept:brief.direction+' · оригинальные фото, без генеративного изменения; предложить ближайший свободный слот после визуальной проверки.',provenance:{creator:'MAKSTER 7.7 Creative Engine',method:'Non-generative, image geometry preserved; source hash and output dimensions checked',verifiedFacts:['All frames from one real project.','Photos individually screened, original file SHA-256 verified.','No material or hardware claims beyond visible details.','No generative AI, no music and no publication.']}};
 for(let attempt=0;attempt<5;attempt++){st=make();s=await st.get();if(rows(s,'production_package').some(p=>p.id===id))break;
 try{await new ProductionService(st,storage,{bilingualRequired:true}).import(input,'engine77-import-'+packageId,actor,await new SmmService(st,{MAKSTER_DIRECT_ONLY:true}).state());await st.commit();break;}catch(e){if(e.status!==409||attempt===4)throw e;}}
 // Rendering is not human visual QA. A separate review lane can submit only the exact imported version.
 const p=rows(await make().get(),'production_package').find(p=>p.id===id);if(!p)throw Error('IMPORT_RECEIPT_REQUIRED');
 const result={status:'DRAFT_REVIEW_REQUIRED',packageId:id,version:p.smm.version,signature:p.smm.current.signature,frames:files.length,geometry:'FULL_SOURCE_CONTAIN',paidCalls:0,metaWrites:0};
 await persist(make,{...run,smm:{...run.smm,...result,finishedAt:iso()}});return result;
 }catch(e){await persist(make,{...run,smm:{...run.smm,status:'ERROR',error:String(e.message||'FAILED').slice(0,160),finishedAt:iso()}});return {status:'ERROR',reason:String(e.message||'FAILED').slice(0,160)};}
}
export async function creativeRequest(req,o,{codec,decode}){
 const auth=(name,d)=>/^[a-f0-9]{64}$/.test(d||'')&&timingSafeEqual(Buffer.from(hash(req.headers.get(name)||'')),Buffer.from(d));
 if(!auth('x-makster-scheduler',o.schedulerHash)&&!auth('x-makster-bridge',o.bridgeHash))return Response.json({error:'AUTH_REQUIRED'},{status:401});
 if(req.method!=='POST')return Response.json({error:'METHOD_DISABLED'},{status:405});
 const make=()=>new CheckpointStore(o),archive=new Archive761(o),storage=new ProductionStorage(o);
 try{const b=await req.json(),s=await make().get(),choice=select(s);
 if(b.lane==='status')return Response.json({inventory:choice.inventory,eligiblePool:choice.eligiblePool,waitingConceptReview:choice.waitingConceptReview,candidates:choice.candidates,runs:rows(s,'engine77_run').map(x=>x.smm),metaWrites:0,paidCalls:0});
 if(!auth('x-makster-scheduler',o.schedulerHash))return Response.json({error:'SCHEDULER_REQUIRED'},{status:403});
 if(b.lane==='decode-test'){const matched=rows(s,'engine761_source').find(r=>r.smm.photoId===b.photoId);if(!matched)throw Error('SOURCE_MISSING');const raw=await archive.get(matched.smm),p=await decode(raw,matched.smm.mime);return Response.json({status:p.width===matched.smm.width&&p.height===matched.smm.height?'PASS':'FAIL',width:p.width,height:p.height,metaWrites:0});}
 if(b.lane==='render'){if(rows(s,'engine77_run').some(x=>x.smm.status==='DRAFT_REVIEW_REQUIRED'))return Response.json({status:'WAITING_VISUAL_QA',metaWrites:0});if(!choice.next)return Response.json({status:'WAITING_VISUALLY_SCREENED_CONCEPT',catalogue:choice.inventory.total,metaWrites:0});
 const work=create({make,archive,storage,codec,decode,selection:choice.next});if(typeof EdgeRuntime!=='undefined'&&typeof EdgeRuntime.waitUntil==='function'){EdgeRuntime.waitUntil(work.catch(()=>{}));return Response.json({status:'BACKGROUND_ACCEPTED',project:choice.next.projectId,metaWrites:0});}return Response.json(await work);}
 if(b.lane==='review-frames'){const p=rows(s,'production_package').find(x=>x.id===b.packageId&&x.smm.current.actorId===actor.id&&x.smm.status==='DRAFT');if(!p)throw Error('DRAFT_REQUIRED');const result=[];for(const f of p.smm.current.files){const raw=Buffer.from(await storage.get(f.path));if(hash(raw)!==f.sha256)throw Error('IMPORTED_HASH_MISMATCH');result.push({id:f.id,sha256:f.sha256,base64:raw.toString('base64')});}return Response.json({signature:p.smm.current.signature,files:result});}
 if(b.lane==='review-hold'){const st=make(),state=await st.get(),run=rows(state,'engine77_run').find(x=>x.smm.packageId===b.packageId&&x.smm.status==='DRAFT_REVIEW_REQUIRED'),p=rows(state,'production_package').find(x=>x.id===b.packageId);if(!run||!p||p.smm.status!=='DRAFT'||b.signature!==run.smm.signature||b.signature!==p.smm.current.signature||typeof b.reason!=='string'||!b.reason.trim())return Response.json({error:'EXACT_DRAFT_REQUIRED'},{status:409});await st.applySmmRecords([{table:'officeContent',value:{...run,smm:{...run.smm,status:'VISUAL_QA_HOLD',reason:b.reason.slice(0,300),reviewedAt:iso()}}}]);await st.commit();return Response.json({status:'VISUAL_QA_HOLD',packageId:p.id,metaWrites:0});}
 if(b.lane==='review-submit'){const st=make(),state=await st.get(),run=rows(state,'engine77_run').find(x=>x.smm.packageId===b.packageId&&x.smm.status==='DRAFT_REVIEW_REQUIRED'),p=rows(state,'production_package').find(x=>x.id===b.packageId);
 if(!run||!p||p.smm.status!=='DRAFT'||p.smm.current.actorId!==actor.id||b.signature!==run.smm.signature||b.signature!==p.smm.current.signature||b.visualReviewed!==true)return Response.json({error:'EXACT_DRAFT_VISUAL_QA_REQUIRED'},{status:409});
 for(const f of p.smm.current.files)if(hash(await storage.get(f.path))!==f.sha256)throw Error('IMPORTED_HASH_MISMATCH');
 await new ProductionService(st,storage,{bilingualRequired:true}).action({kind:'submit',packageId:p.id},'engine77-submit-'+p.id,actor,await new SmmService(st,{MAKSTER_DIRECT_ONLY:true}).state());
 await st.applySmmRecords([{table:'officeContent',value:{...run,smm:{...run.smm,status:'OWNER_APPROVAL',visualReviewedAt:iso(),ownerApproval:false}}}]);await st.commit();return Response.json({status:'OWNER_APPROVAL',packageId:p.id,metaWrites:0});}
 return Response.json({error:'LANE_DISABLED'},{status:400});}catch(e){return Response.json({error:e.status?e.message:String(e.message||'CREATIVE_FAILED').slice(0,160)},{status:e.status||503});}
}
