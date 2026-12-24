import {Buffer} from 'node:buffer';
import {createHash} from 'node:crypto';
import {CheckpointStore} from './checkpoint.mjs';
import {ProductionService} from './production.mjs';
import {ProductionStorage} from './production-storage.mjs';
import {SmmService,smmId} from './smm-service.mjs';
import {owned} from './foundation.mjs';
import {cleanAttribution} from './engine-75.mjs';
import {tracks} from './video-tracks-751.mjs';
const actor={kind:'service',id:'video751'};
const sourceId='467e8844-05e1-4dc1-add4-fa5ffc5d5628',sourceHash='aacfbe820b35c330258e3de4ebf0c4aa4b9d1bac9c3a4d27af9cb4955818947f';
const rows=(s,k)=>s.officeContent.filter(x=>owned(x)&&x.smm.kind===k);
const hash=v=>createHash('sha256').update(v).digest('hex');
const now=()=>new Date().toISOString();
const die=(error,status=409)=>Response.json({error},{status});
const save=async(st,r)=>{await st.applySmmRecords([{table:'officeContent',value:r}]);await st.commit();};
export function settings(input={}){const num=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d;const t=tracks.find(t=>t.id===input.track&&t.commercial===true&&t.licenseVerified)||tracks.find(t=>t.id==='USUAN1100806');if(input.track&&input.track!==t.id)throw Error('TRACK_NOT_VERIFIED');return{track:t.id,start:num(input.start,0,0,t.duration-20),volume:num(input.volume,65,0,100),fadeIn:num(input.fadeIn,1,0,5),fadeOut:num(input.fadeOut,1.5,0,5),duration:20};}
export async function videoRequest(req,{url,key,fetchImpl=fetch}){
 const route=new URL(req.url).searchParams.get('route'),st=new CheckpointStore({url,key,fetchImpl}),s=await st.get(),store=new ProductionStorage({url,key,fetchImpl}),op=route.split('/').at(-1);const body=await req.text();if(body.length>3000000)return die('BODY_LIMIT',413);const b=body?JSON.parse(body):{};
 if(op==='video-status')return Response.json({runs:rows(s,'engine751_video').map(r=>r.smm),tracks:tracks.map(t=>({id:t.id,title:t.title,genre:t.genre,license:t.license,platformClearance:t.platformClearance}))});
 if(op==='video-claim'){const opt=settings(b),id=smmId('engine751-video:'+sourceHash+':'+JSON.stringify(opt)),old=rows(s,'engine751_video').find(r=>r.id===id);if(old&&(['OWNER_APPROVAL','RUNNING'].includes(old.smm.status)&&!(old.smm.status==='RUNNING'&&Date.parse(old.smm.leaseUntil)<Date.now())||old.smm.attempts>=2))return Response.json({id,status:old.smm.status,reused:true});const p=rows(s,'production_package').find(p=>p.id===sourceId&&p.smm.version===1&&p.smm.current.files[0]?.sha256===sourceHash);if(!p)return die('SOURCE_VERSION_CHANGED');const run={id,title:'Server video export',createdAt:now(),smm:{scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'engine751_video',status:'RUNNING',sourceId,sourceVersion:1,sourceHash,options:opt,attempts:(old?.smm.attempts||0)+1,createdAt:now(),leaseUntil:new Date(Date.now()+300000).toISOString(),paidCalls:0,publishCalls:0}};await save(st,run);return Response.json({id,status:'CLAIMED',sourceId,sourceVersion:1,sourceHash,options:opt});}
 const run=rows(s,'engine751_video').find(r=>r.id===b.id);if(!run||run.smm.status!=='RUNNING')return die('RUN_NOT_ACTIVE');
 if(op==='video-error'){await save(st,{...run,smm:{...run.smm,status:'ERROR',error:String(b.error||'FAILED').slice(0,120),finishedAt:now()}});return Response.json({status:'ERROR'});}
 if(op!=='video-finish')return die('ROUTE_DISABLED',404);
 const p=rows(s,'production_package').find(x=>x.id===sourceId&&x.smm.version===run.smm.sourceVersion&&x.smm.current.files[0]?.sha256===run.smm.sourceHash);if(!p)return die('SOURCE_VERSION_CHANGED');
 const opt=run.smm.options,t=tracks.find(t=>t.id===opt.track);const bytes=Buffer.from(b.base64||'','base64');if(bytes.length<10000||bytes.length>2000000||hash(bytes)!==b.sha256||b.qa?.width!==1080||b.qa?.height!==1920||b.qa?.video!=='h264'||b.qa?.audio!=='aac'||Math.abs(b.qa?.duration-20)>.15||b.qa?.decode!=='PASS'||b.qa?.trackHash!==t.sha256)return die('VIDEO_TECHNICAL_QA_FAILED');
 const c=p.smm.current,base=await new SmmService(st,{}).state(),title='MAKSTER SHOWCASE / Klasika, která zůstává.',sourcePhotoIds=c.sourcePhotos.map(x=>x.photoId);
 const cs='Klasika, která zůstává. Rámová čela, tvarovaná římsa a jemné kovové úchytky. Skutečný projekt; první a předposlední záběr mají AI úpravu světla a dekoru. Ostatní záběry vycházejí z původních fotografií. Navrhneme nábytek i pro váš prostor.';
 const ru='Классика, которая остаётся. Рамочные фасады, фигурный карниз и изящные металлические ручки. Реальный проект; в первом и предпоследнем кадрах свет и декор обработаны с AI. Остальные кадры основаны на оригинальных фотографиях. Разработаем мебель и для вашего пространства.';
 const cp=n=>cleanAttribution(cs+' '+(n==='instagram'?'Více v profilu.':'https://www.maksteratelier.com/')+'\n\n'+ru+' '+(n==='instagram'?'Подробнее в профиле.':'https://www.maksteratelier.com/')+'\n\n#maksteratelier #nabyteknamiru',t);
 const input={schema:'makster.content-package.v1',brandId:'makster-atelier',packageId:'engine751-video-'+run.id,language:'CS',title,concept:'Owner QA alternative soundtrack export of original '+sourceId+' version 1. Original package unchanged. Platform Content ID clearance NOT VERIFIED; not authorized for publication.',sourcePhotoIds,files:[{id:'reel',mime:'video/mp4',width:1080,height:1920,durationSeconds:20,sha256:b.sha256,base64:b.base64,sourcePhotoIds,classification:'AI_ENHANCED',operations:['ORIGINAL_VIDEO_VERSION_1','REPLACE_AUDIO_ONLY','H264_STREAM_COPY','AAC_ENCODE','VOLUME_AND_FADES','SERVER_VALIDATED_DECODE','LICENSE_CC_BY_4_0'],alt:title}],items:[{id:'showcase-reel',type:'REEL',title,fileIds:['reel'],channels:['instagram','facebook'],captions:{instagram:cp('instagram'),facebook:cp('facebook')}}],provenance:{creator:'MAKSTER 7.5.1 server sound processor',method:'FFmpeg server stream-copy video, replace licensed track, normalize and fade; technical decode check',verifiedFacts:['Source SHA256 '+sourceHash,'Track SHA256 '+t.sha256,'Source package preserved; new soundtrack variant requires Owner QA.','Meta Content ID and ad clearance not verified; no publish.']}};
 const r=await new ProductionService(st,store,{bilingualRequired:true}).import(input,'engine751_video_'+run.id,actor,base);await st.commit();const fin=new CheckpointStore({url,key,fetchImpl});await fin.get();await new ProductionService(fin,store).action({kind:'submit',packageId:r.id},'engine751_video_submit_'+run.id,actor,base);await fin.commit();const end=new CheckpointStore({url,key,fetchImpl});await save(end,{...run,smm:{...run.smm,status:'OWNER_APPROVAL',finishedAt:now(),packageId:r.id,version:r.version,sha256:b.sha256,bytes:bytes.length,qa:b.qa}});return Response.json({status:'OWNER_APPROVAL',packageId:r.id,version:r.version});
}

