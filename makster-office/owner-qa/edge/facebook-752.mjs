import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore,ORG} from './checkpoint.mjs';
import {FirstLive75,TARGET,exactMaterial} from './first-live-75.mjs';
import {MetaPrivateStore,MetaReadTransport,PAGE_ID} from './meta-connection.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {owned} from './foundation.mjs';
import {smmId} from './smm-service.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const fail=(code,status=409)=>{throw Object.assign(Error(code),{status});};
const tag=(kind,more)=>({scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind,...more});
const iso=()=>new Date().toISOString();
const nrm=v=>String(v||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
export const FB_CAPTION='Klasika, která zůstává.\n\nTři rámová čela, tvarovaná římsa a jemné kovové úchytky. Klasická skříň s charakterem, vyrobená na míru. První snímek: skutečný projekt s AI úpravou světla a dekoru. Další fotografie zachycují původní detaily bez generování. Navrhneme nábytek i pro váš prostor.\n\nКлассика, которая остаётся.\n\nТри рамочных фасада, фигурный карниз и изящные металлические ручки. Классический шкаф с характером, изготовленный на заказ. Первый снимок — реальный проект с AI-обработкой света и декора. Остальные фотографии показывают оригинальные детали без генерации. Спроектируем мебель и для вашего пространства.\n\nhttps://www.maksteratelier.com/\n\n#maksteratelier #nabyteknamiru';
export const FB_JOB=smmId('first-live-752:'+TARGET.packageId+':2:facebook');
const IG_JOB=smmId('first-live-75:'+TARGET.packageId+':2:instagram');
const FROM=Date.parse('2026-12-23T23:00:00Z'),UNTIL=Date.parse('2026-12-24T23:00:00Z');
export const allowedDay=now=>now>=FROM&&now<UNTIL;
export const duplicate=t=>['tri ramova cela','tvarovana rimsa','klasika, ktera zustava','классика, которая остаётся','классика, которая остается','три рамочных фасада'].some(x=>nrm(t).includes(nrm(x)));
export function bilingualCaption(cs,ru,hashtags=[],attribution=null){
 const clean=s=>String(s||'').trim();
 if(!/[a-zá-ž]/i.test(clean(cs))||!/[а-яё]/i.test(clean(ru))||/#\w/.test(cs+' '+ru))fail('BILINGUAL_CAPTION_REQUIRED',422);
 const tags=[...new Set(hashtags.map(s=>clean(s).replace(/^#+/,'')))].filter(s=>/^[\p{L}\p{N}_]+$/u.test(s)).map(s=>'#'+s);
 const caption=[clean(cs),clean(ru),tags.join(' '),clean(attribution)].filter(Boolean).join('\n\n');
 if(caption.length>2200)fail('CAPTION_LIMIT',422);
 return caption;
}
export function bothStatus(networks,required=['instagram','facebook']){
 const good=required.filter(n=>networks[n]?.status==='PUBLISHED'&&networks[n]?.externalId&&networks[n]?.url).length;
 return good===required.length?'PUBLISHED':good?'PARTIALLY_PUBLISHED':'NOT_PUBLISHED';
}
function readScope(s){
 const {p,files}=exactMaterial(s),ig=s.officeContent.find(x=>owned(x)&&x.id===IG_JOB),j=s.officeContent.find(x=>owned(x)&&x.id===FB_JOB);
 if(p.smm.status!=='OWNER_APPROVED'||p.smm.approval?.version!==2||p.smm.approval?.actor!=='owner'||!p.smm.current.items.find(i=>i.id===TARGET.itemId)?.channels.includes('facebook')||ig?.smm.firstLive?.phase!=='VERIFIED'||ig.smm.networks.instagram.externalId!=='18462354136123002')fail('EXACT_APPROVED_PACKAGE_REQUIRED');
 if(s.officeContent.some(x=>owned(x)&&x.smm.kind==='meta_publish_job'&&x.id!==FB_JOB&&x.smm.packageId===p.id&&x.smm.networks?.facebook&&!['CANCELLED','FAILED'].includes(x.smm.networks.facebook.status)))fail('CONFLICTING_FACEBOOK_JOB');
 if(j&&(j.smm.packageId!==TARGET.packageId||j.smm.version!==2||j.smm.itemId!==TARGET.itemId||j.smm.facebookDirect?.signature!==TARGET.signature||j.smm.facebookDirect?.caption!==FB_CAPTION||Object.keys(j.smm.networks).join(',')!=='facebook'||j.smm.facebookDirect.pageId!==PAGE_ID))fail('FACEBOOK_SCOPE_CHANGED');
 return {p,files,ig,j};
}
const details='id,message,created_time,permalink_url,is_published,attachments{media_type,type,target,subattachments{target,media_type}}';
function attachmentIds(m){const a=m.attachments?.data||[];return a.flatMap(x=>x.subattachments?.data?.length?x.subattachments.data:[x]).map(x=>x.target?.id||null);}
function checkPost(m,j){const ids=attachmentIds(m);const expected=j.smm.facebookDirect.photoIds||[];return m.id&&m.is_published===true&&m.message===FB_CAPTION&&m.permalink_url&&ids.length===3&&expected.length===3&&expected.every(id=>ids.includes(id));}
export class Facebook752{
 constructor({makeStore,db,storage,transport,fetchImpl=fetch,now=()=>Date.now()}){Object.assign(this,{makeStore,db,storage,transport,fetchImpl,now});}
 async read(){const st=this.makeStore(),s=await st.get();return{st,...readScope(s)};}
 async account(){const g=await this.db.rpc('grant_get');if(!g)fail('META_AUTHORIZATION_REQUIRED');const t=await this.transport.inspectToken(g.token);if(!t?.is_valid||String(t.app_id)!==String(this.transport.appId)||t.expires_at&&t.expires_at*1000<=this.now()||t.data_access_expires_at&&t.data_access_expires_at*1000<=this.now())fail('META_AUTHORIZATION_EXPIRED');
 const [perm,pages]=await Promise.all([this.transport.permissions(g.token),this.transport.pages(g.token)]);const p=pages.find(x=>x.id===PAGE_ID);if(!['pages_show_list','pages_read_engagement','pages_manage_posts'].every(x=>perm.includes(x))||!p?.access_token||nrm(p.name)!=='makster atelier')fail('FACEBOOK_PAGE_PERMISSION_REQUIRED');
 const page=await this.transport.request(PAGE_ID,p.access_token,{fields:'id,name'});if(page.id!==PAGE_ID||nrm(page.name)!=='makster atelier')fail('FACEBOOK_PAGE_MISMATCH');
 return {token:p.access_token,permissions:perm,pageId:PAGE_ID};}
 async scan(a){let after;const items=[];for(let i=0;i<8;i++){const m=await this.transport.request(PAGE_ID+'/published_posts',a.token,{fields:'id,message,created_time,permalink_url',limit:'100',...(after?{after}:{})});if(!Array.isArray(m.data))fail('FACEBOOK_FEED_UNAVAILABLE');items.push(...m.data);if(!m.paging?.next)return items;after=m.paging.cursors?.after;if(!after)fail('FACEBOOK_DUPLICATE_SCAN_INCOMPLETE');}fail('FACEBOOK_DUPLICATE_SCAN_INCOMPLETE');}
 async media(files){const svc=new FirstLive75({storage:this.storage,fetchImpl:this.fetchImpl});return svc.checkFiles(files);}
 async save(expected,phase,mutate=()=>{},extra={}){
 for(let attempt=0;attempt<4;attempt++){const {st,j}=await this.read();if((j?.smm.facebookDirect.phase||'NONE')!==expected)fail('FACEBOOK_PHASE_CONFLICT');
 const at=iso(),row=j||{id:FB_JOB,title:'Klasika, která zůstává.',smm:tag('meta_publish_job',{semantic:TARGET.packageId+':'+TARGET.itemId+':facebook',packageId:TARGET.packageId,itemId:TARGET.itemId,version:2,format:'CAROUSEL',scheduledAt:at,timezone:'Europe/Prague',createdAt:at,networks:{facebook:{status:'SCHEDULED',attempts:[],externalId:null,url:null,lastError:null}},facebookDirect:{phase:'NONE',signature:TARGET.signature,caption:FB_CAPTION,captionSha256:hash(FB_CAPTION),pageId:PAGE_ID,authority:'Explicit owner instruction MAKSTER AI OFFICE 7.5.2 §1; 24.12.2026 only, Facebook organic only, exact v2, 0 Kč',authorizedAt:at,events:[]}})};
 mutate(row);row.smm.facebookDirect.phase=phase;row.smm.facebookDirect.events.push({phase,at,...extra});
 await st.applySmmRecords([{table:'officeContent',value:row}]);try{await st.commit();return row;}catch(e){if(e.status!==409||attempt===3)throw e;}}
 }
 public(j,ig){return {phase:j?.smm.facebookDirect.phase||'NONE',facebook:j?.smm.networks.facebook||null,instagram:ig?.smm.networks.instagram||null,aggregate:bothStatus({instagram:ig?.smm.networks.instagram,facebook:j?.smm.networks.facebook}),otherPublishing:'OFF',advertising:'OFF'};}
 async preflight(){if(!allowedDay(this.now()))fail('FACEBOOK_AUTHORIZATION_EXPIRED');const {files,j,ig}=await this.read();if(j)return this.public(j,ig);const a=await this.account(),feed=await this.scan(a);if(feed.some(x=>duplicate(x.message)))fail('POSSIBLE_FACEBOOK_DUPLICATE');const delivery=await this.media(files);const result={files:delivery.map(f=>f.id),duplicateScan:'PASS',feedCount:feed.length,permissions:a.permissions,metaWriteCalls:0,at:iso()};const row=await this.save('NONE','AUTHORIZED',j=>{j.smm.facebookDirect.preflight=result;});return {...this.public(row,ig),preflight:result};}
 async run(){
 if(!allowedDay(this.now()))fail('FACEBOOK_AUTHORIZATION_EXPIRED');
 const {files,j,ig}=await this.read();if(j?.smm.facebookDirect.phase!=='AUTHORIZED')fail('FACEBOOK_ONE_SHOT_NOT_AUTHORIZED_OR_ALREADY_USED');
 const a=await this.account();if((await this.scan(a)).some(x=>duplicate(x.message)))fail('POSSIBLE_FACEBOOK_DUPLICATE');const delivery=await this.media(files);
 if(!allowedDay(this.now()))fail('FACEBOOK_AUTHORIZATION_EXPIRED');
 await this.save('AUTHORIZED','PREPARING',j=>{j.smm.networks.facebook.status='PREPARING';j.smm.facebookDirect.photoIds=[];});
 let photoIds=[];
 try{for(const f of delivery){if(!allowedDay(this.now()))fail('FACEBOOK_AUTHORIZATION_EXPIRED');const r=await this.transport.request(PAGE_ID+'/photos',a.token,{url:f.url,published:'false',temporary:'true'},'POST');if(!/^\d+$/.test(r.id||''))fail('FACEBOOK_PHOTO_ID_MISSING');photoIds.push(r.id);await this.save('PREPARING','PREPARING',j=>{j.smm.facebookDirect.photoIds=[...photoIds];});}
 if(new Set(photoIds).size!==3||!allowedDay(this.now()))fail('FACEBOOK_THREE_PHOTOS_REQUIRED');
 if((await this.scan(a)).some(x=>duplicate(x.message)))fail('POSSIBLE_FACEBOOK_DUPLICATE');
 await this.save('PREPARING','PUBLISHING',j=>{j.smm.networks.facebook.status='PUBLISHING';j.smm.networks.facebook.attempts=[{id:FB_JOB,startedAt:iso(),result:'PENDING'}];});
 }catch(e){await this.save('PREPARING','PREPARATION_FAILED',j=>{j.smm.networks.facebook.status='FAILED';j.smm.networks.facebook.lastError=e.status?e.message:'PREPARATION_FAILED_NO_FEED_WRITE';}).catch(()=>{});throw e;}
 try{if(!allowedDay(this.now()))fail('FACEBOOK_AUTHORIZATION_EXPIRED');
 const r=await this.transport.request(PAGE_ID+'/feed',a.token,{message:FB_CAPTION,...Object.fromEntries(photoIds.map((id,i)=>['attached_media['+i+']',JSON.stringify({media_fbid:id})]))},'POST');
 if(!new RegExp('^'+PAGE_ID+'_\\d+$').test(r.id||''))fail('FACEBOOK_POST_ID_MISSING');
 await this.save('PUBLISHING','ID_RECEIVED',j=>{j.smm.networks.facebook.externalId=r.id;j.smm.networks.facebook.attempts[0].result='ID_RECEIVED';j.smm.networks.facebook.attempts[0].finishedAt=iso();});
 }catch(e){await this.save('PUBLISHING','RECONCILE_REQUIRED',j=>{j.smm.networks.facebook.status='RECONCILE_REQUIRED';j.smm.networks.facebook.lastError='VERIFY_EXTERNAL_BEFORE_ANY_RETRY';j.smm.networks.facebook.attempts[0].result='UNKNOWN';}).catch(()=>{});throw e;}
 return this.reconcile();
 }
 async reconcile(){const {j,ig}=await this.read();const phase=j?.smm.facebookDirect.phase;if(phase==='VERIFIED')return this.public(j,ig);if(!['PUBLISHING','ID_RECEIVED','RECONCILE_REQUIRED'].includes(phase))return this.public(j,ig);const a=await this.account();let m;
 const id=j.smm.networks.facebook.externalId;if(id)m=await this.transport.request(id,a.token,{fields:details});else{const found=(await this.scan(a)).filter(x=>x.message===FB_CAPTION&&Date.parse(x.created_time)>=FROM&&Date.parse(x.created_time)<UNTIL);if(found.length!==1)return{...this.public(j,ig),reconcile:'UNRESOLVED_NO_RETRY',matches:found.length};m=await this.transport.request(found[0].id,a.token,{fields:details});}
 if(!checkPost(m,j))return{...this.public(j,ig),reconcile:'NEEDS_REVIEW_NO_RETRY',attachmentCount:attachmentIds(m).length};
 const row=await this.save(phase,'VERIFIED',j=>{Object.assign(j.smm.networks.facebook,{status:'PUBLISHED',externalId:m.id,url:m.permalink_url,publishedAt:m.created_time,verifiedAt:iso(),lastError:null});Object.assign(j.smm.networks.facebook.attempts[0],{result:'VERIFIED',finishedAt:iso()});j.smm.facebookDirect.verified={at:iso(),publishedAt:m.created_time,externalId:m.id,photoCount:3,captionSha256:hash(m.message)};});return this.public(row,ig);}
}
export async function facebookRequest(req,{schedulerHash,url,key,metaRuntime,fetchImpl=fetch}){
 const provided=hash(req.headers.get('x-makster-scheduler')||'');if(!schedulerHash||!timingSafeEqual(Buffer.from(provided),Buffer.from(schedulerHash)))return Response.json({error:'SCHEDULER_AUTH_REQUIRED'},{status:401});
 try{if(req.method!=='POST'||!metaRuntime?.appId||!metaRuntime?.appSecret)fail('META_CONFIGURATION_REQUIRED',503);
 const b=await req.json();if(!['preflight','run','reconcile','status'].includes(b.lane)||Object.keys(b).length!==1)fail('LANE_DISABLED',400);
 const svc=new Facebook752({makeStore:()=>new CheckpointStore({url,key,fetchImpl}),db:new MetaPrivateStore({url,key,fetchImpl}),storage:new ProductionStorage({url,key,fetchImpl}),transport:new MetaReadTransport({...metaRuntime,fetchImpl}),fetchImpl});
 if(b.lane==='status'){const {j,ig}=await svc.read();return Response.json(svc.public(j,ig));}
 if(b.lane==='run'&&typeof EdgeRuntime!=='undefined'&&typeof EdgeRuntime.waitUntil==='function'){EdgeRuntime.waitUntil(svc.run().catch(()=>{}));return Response.json({status:'BACKGROUND_ACCEPTED'});}
 return Response.json(await svc[b.lane]());
 }catch(e){return Response.json({error:e.status?e.message:'FACEBOOK_OPERATION_FAILED',diagnostics:e.diagnostics||undefined},{status:e.status||503});}
}
