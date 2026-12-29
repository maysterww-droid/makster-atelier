// Isolated private QA lane: no publishing client, no package or approval mutations.
import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore} from './checkpoint.mjs';
import {Archive761} from './archive-761.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {REVISION,profiles,chooseProfile,renderPrecision,preliminaryGate,diagnostic} from './precision-78.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const rows=(s,k)=>s.officeContent.filter(x=>x.smm?.scope==='MAKSTER_SMM_6'&&x.smm.brandId==='makster-atelier'&&x.smm.kind===k);
const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status});};
const idFor=x=>{const h=hash('precision78:'+x);return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32);};
const getRec=(s,e)=>rows(s,'engine78_precision').find(x=>x.id===idFor(e+':'+REVISION))?.smm;
function input(s,e){const p=profiles[e],a=rows(s,'engine761_source').find(r=>r.smm.photoId===p.photoId)?.smm,c=rows(s,'engine771_comparison').find(r=>r.smm.example===e&&r.smm.sha256===p.referenceSha)?.smm;
 if(!a?.sourceVerified||a.sha256!==p.sourceSha)fail('EXACT_ORIGINAL_REQUIRED');
 if(c&&(c.originalSha!==a.sha256||c.publishable!==false))fail('REFERENCE_PROVENANCE_MISMATCH');
 return {a,c};}
const clean=(e,r)=>r?{id:e,title:profiles[e].title,revision:r.revision,sourceSha:r.sourceSha,referenceSha:r.referenceSha,method:r.stats.method,stats:r.stats,gate:r.gate,width:r.width,height:r.height,elapsedMs:r.elapsedMs,files:Object.fromEntries(Object.entries(r.files).map(([v,f])=>[v,{sha256:f.sha256,bytes:f.bytes,url:'/api/v1/smm/precision78/image/'+e+'/'+v}]))}: {id:e,title:profiles[e].title,status:'NOT_RENDERED'};
const respond=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'private, no-store'}});
export async function precisionRequest(req,o,{codec,decode}={}){
 const ok=(name,d)=>/^[a-f0-9]{64}$/.test(d||'')&&timingSafeEqual(Buffer.from(hash(req.headers.get(name)||'')),Buffer.from(d));const scheduler=ok('x-makster-scheduler',o.schedulerHash),bridge=ok('x-makster-bridge',o.bridgeHash);
 if(!scheduler&&!bridge)return respond({error:'AUTH_REQUIRED'},401);
 try{
 if(req.method!=='POST')fail('METHOD_DISABLED',405);const raw=await req.text();if(raw.length>1024)fail('BODY_LIMIT',413);const b=JSON.parse(raw);
 if(!['gallery','image','render'].includes(b.lane))fail('LANE_DISABLED',400);
 if(b.lane==='render'&&!scheduler)fail('SCHEDULER_REQUIRED',403);
 const make=()=>new CheckpointStore(o),store=make(),s=await store.get(),storage=new ProductionStorage(o);
 if(b.lane==='gallery')return respond({version:'7.8',revision:REVISION,examples:Object.keys(profiles).map(e=>clean(e,getRec(s,e))),metaWrites:0,publicRelease:false});
 const e=b.example;if(!Object.hasOwn(profiles,e))fail('UNKNOWN_EXAMPLE',404);const old=getRec(s,e);
 if(b.lane==='image'){const f=old?.files?.[b.variant];if(!['D','mask','diff'].includes(b.variant)||!f)fail('VARIANT_MISSING',404);const bytes=await storage.get(f.path);if(hash(bytes)!==f.sha256)fail('VARIANT_HASH_MISMATCH');return new Response(bytes,{headers:{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-sha256':f.sha256,'x-content-type-options':'nosniff'}});}
 if(old){for(const f of Object.values(old.files))if(hash(await storage.get(f.path))!==f.sha256)fail('VARIANT_HASH_MISMATCH');return respond({status:'REUSED',result:clean(e,old),metaWrites:0});}
 if(rows(s,'engine78_precision').length>=3)fail('QA_COMPARISON_LIMIT');
 const t=Date.now(),{a,c}=input(s,e),archive=new Archive761(o),ab=await archive.get(a),cb=c?await storage.get(c.path):null;
 if(cb&&hash(cb)!==c.sha256)fail('REFERENCE_HASH_MISMATCH');
 const prof=chooseProfile(e,hash(ab),cb?hash(cb):null),source=await decode(ab,a.mime),reference=cb?await decode(cb,c.mime):null;
 const rendered=renderPrecision(source,reference,prof),d=codec.encode(rendered,94).data,gate=preliminaryGate(source,rendered,codec.decode(d,{useTArray:true}));
 const data={D:d,mask:codec.encode(diagnostic(source,rendered,'mask'),85).data,diff:codec.encode(diagnostic(source,rendered,'diff'),85).data},files={};
 await storage.ensure();
 for(const [v,bytes] of Object.entries(data)){const sha256=hash(bytes),path='owner-qa-78/'+e+'/'+REVISION+'/'+v+'-'+sha256+'.jpg';if(bytes.length>1500000)fail('QA_ASSET_LIMIT');await storage.put(path,bytes,'image/jpeg');if(hash(await storage.get(path))!==sha256)fail('STORED_HASH_MISMATCH');files[v]={path,sha256,bytes:bytes.length,mime:'image/jpeg'};}
 const r={scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'engine78_precision',revision:REVISION,example:e,sourcePhotoId:a.photoId,sourceSha:a.sha256,referenceSha:c?.sha256||null,maskProvenance:prof.maskVerified?'EXACT_SOURCE_MANUAL_SAFE_BACKGROUND_POLYGONS':'FULL_FRAME_PROTECTED',stats:rendered.stats,gate,files,width:source.width,height:source.height,elapsedMs:Date.now()-t,publishable:false};
 const rec={id:idFor(e+':'+REVISION),title:'Precision Photo Studio QA only',createdAt:new Date().toISOString(),smm:r};
 for(let attempt=0;attempt<5;attempt++){const st=make(),latest=await st.get();const existing=getRec(latest,e);if(existing)return respond({status:'REUSED',result:clean(e,existing),metaWrites:0});try{await st.applySmmRecords([{table:'officeContent',value:rec}]);await st.commit();return respond({status:'STORED',result:clean(e,r),metaWrites:0});}catch(err){if(err.status!==409||attempt===4)throw err;}}
 }catch(e){return respond({error:e.status?e.message:'PRECISION_PROCESSOR_FAILED'},Number.isInteger(e.status)&&e.status>=400&&e.status<=599?e.status:503);}
}
