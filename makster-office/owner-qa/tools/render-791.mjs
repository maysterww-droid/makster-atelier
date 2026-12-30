// Photo-first renderer for future approved creative inputs. No network, AI API, scheduler or publication.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {briefs791,reference,verify791} from '../edge/creative-791.mjs';
import {validatePackage} from '../edge/production.mjs';
import {assertItemBilingual} from '../delivery-752.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const cfg=JSON.parse(readFileSync(process.argv[2],'utf8')),out=resolve(process.argv[3]),office=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const logo=join(office,'brand-monogram.webp'),font=process.env.MAKSTER79_SERIF||'/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf';
const run=(bin,args)=>execFileSync(bin,args,{stdio:['ignore','pipe','pipe'],maxBuffer:3000000});
mkdirSync(out,{recursive:true});
function source(id){const x=cfg.sources[id];if(!x?.path||!existsSync(x.path)||hash(readFileSync(x.path))!==x.sha)throw Error('SOURCE_HASH_MISMATCH '+id);return x;}
function art(id){const x=source(id),a=cfg.art?.[id];if(!a)return {...x,ai:false};if(!a.path||!a.sha||hash(readFileSync(a.path))!==a.sha)throw Error('ART_HASH_MISMATCH '+id);return{...x,path:a.path,ai:true,aiSha:a.sha};}
function frame(src,dest,w,h,title,gravity='Center',mode='FULL_BLEED'){
 const info=run('magick',['identify','-format','%w %h',src]).toString().split(' ').map(Number);
 const args=[];
 if(mode==='PHOTO_DIPTYCH'){
  // Two photographic framings of the same source; no new material or padded catalogue area.
  const top=Math.max(Math.round(h*.44),Math.min(Math.round(h*.56),Math.round(w*info[1]/info[0]))),bottom=h-top-4;
  args.push('(',src,'-auto-orient','-resize',w+'x'+top+'^','-gravity','Center','-extent',w+'x'+top,')','(','-size',w+'x4','xc:#d6c6ad',')','(',src,'-auto-orient','-resize',w+'x'+bottom+'^','-gravity',gravity,'-extent',w+'x'+bottom,')','-append');
 }else args.push(src,'-auto-orient','-resize',w+'x'+h+'^','-gravity',gravity,'-extent',w+'x'+h);
 const story=h===1920,y=story?270:38,logoSize=story?80:74,accent=title?Math.min(story?260:220,Math.round(h*.19)):140;
 // Small text band over photograph; safe 270px from bottom for Stories/Reels.
 if(title){if(title.length>32)throw Error('TITLE_TOO_LONG');args.push('(','-size',w+'x'+accent,'gradient:#00000000-#000000bc',')','-gravity','south','-geometry','+0+'+(story?195:0),'-composite','-font',font,'-pointsize',story?'60':'54','-fill','#fff9ed','-gravity','southwest','-annotate','+46+'+(story?y+24:64),title);}
 args.push('(',logo,'-resize',logoSize+'x'+logoSize,')','-gravity','southeast','-geometry','+38+'+y,'-composite','-strip','-sampling-factor','4:2:0','-quality','90',dest);
 run('magick',args);const dims=run('magick',['identify','-format','%wx%h',dest]).toString();if(dims!==w+'x'+h)throw Error('FRAME_GEOMETRY');
}
function bytesFile(id,path,ids,classification,operations,extra){const b=readFileSync(path);return{id,mime:'image/jpeg',width:1080,height:1350,sha256:hash(b),base64:b.toString('base64'),sourcePhotoIds:ids,classification,operations,alt:id,...extra};}
function ops(ids,artworks,mode){return ['PHOTO_FIRST_791','NO_CATALOG_BORDERS',mode,'MAKSTER_MONOGRAM',...ids.map(id=>'SOURCE_SHA256:'+source(id).sha),...(artworks.length?['REFERENCE_SHA256:'+reference.referenceSha,...artworks.map(a=>'AI_INPUT_SHA256:'+a.aiSha)]:[])];}
function build(b){const meta=cfg.briefs[b.id];if(!meta)throw Error('NO_BRIEF '+b.id);const dir=join(out,b.id);mkdirSync(dir,{recursive:true});let files=[],items=[];
 if(b.type!=='REEL'){
  const h=b.type==='STORY'?1920:1350;
  b.sources.forEach((id,i)=>{const a=art(id),d=join(dir,'frame-'+(i+1)+'.jpg'),mode=meta.modes?.[i]||'FULL_BLEED';frame(a.path,d,1080,h,meta.labels?.[i]||'',meta.gravity?.[i]||'Center',mode);files.push(bytesFile('frame-'+(i+1),d,[id],a.ai?'AI_ENHANCED':'ORIGINAL_DERIVATIVE',ops([id],a.ai?[a]:[],mode),{height:h}));});
  items=b.type==='STORY'?files.map((f,i)=>({id:'story-'+(i+1),seriesId:b.id,type:b.type,title:meta.labels?.[i]||meta.title,fileIds:[f.id],channels:['instagram','facebook'],captions:meta.captions})):[{id:'carousel',type:'CAROUSEL',title:meta.title,fileIds:files.map(f=>f.id),channels:['instagram','facebook'],captions:meta.captions}];
 }else{
  const music=cfg.music;if(!music||hash(readFileSync(music.path))!==music.sha)throw Error('MUSIC_CANDIDATE_HASH_REQUIRED');
  const shots=meta.shots||b.sources.map((_,i)=>i),parts=[],arts=[];let cover=meta.labels?.[0]||'';
  for(let i=0;i<shots.length;i++){const id=b.sources[shots[i]],a=meta.useOriginal?{...source(id),ai:false}:art(id);if(a.ai&&!arts.some(z=>z.aiSha===a.aiSha))arts.push(a);const img=join(dir,'shot-'+i+'.jpg'),part=join(dir,'shot-'+i+'.mp4');
   frame(a.path,img,1080,1920,i===0?cover:'',meta.gravity?.[i]||'Center',meta.modes?.[i]||'FULL_BLEED');
   run('ffmpeg',['-hide_banner','-v','error','-y','-i',img,'-vf',"scale=2160:3840,zoompan=z='1.0+0.00042*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=1080x1920:fps=24,format=yuv420p",'-frames:v','96','-c:v','libx264','-preset','fast','-crf','20','-threads','2',part]);parts.push(part);
  }
  const list=join(dir,'parts.txt');writeFileSync(list,parts.map(p=>"file '"+p+"'").join('\n'));
  const dest=join(dir,'reel.mp4');run('ffmpeg',['-hide_banner','-v','error','-y','-f','concat','-safe','0','-i',list,'-i',music.path,'-map','0:v:0','-map','1:a:0','-t','20','-c:v','libx264','-preset','fast','-b:v','430k','-maxrate','460k','-bufsize','900k','-threads','2','-c:a','aac','-b:a','80k','-af','afade=t=in:d=0.5,afade=t=out:st=18.5:d=1.5','-movflags','+faststart',dest]);run('ffmpeg',['-hide_banner','-v','error','-i',dest,'-f','null','-']);
  const p=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',dest]));if(p.streams[0].width!==1080||p.streams[0].height!==1920||p.streams[0].codec_name!=='h264'||p.streams[1].codec_name!=='aac'||Math.abs(+p.format.duration-20)>.1)throw Error('VIDEO_QA_FAILED');
  writeFileSync(join(dir,'probe.json'),JSON.stringify(p,null,2));files=[bytesFile('reel',dest,b.sources,arts.length?'AI_ENHANCED':'ORIGINAL_DERIVATIVE',[...ops(b.sources,arts,'FULL_BLEED'),'PHOTO_MONTAGE','MUSIC_CANDIDATE_NOT_CLEARED','H264_AAC_FULL_DECODE','NO_SYNTHETIC_VOICE'],{mime:'video/mp4',height:1920,durationSeconds:20})];
  items=[{id:'reel-item',type:'REEL',title:meta.title,fileIds:['reel'],channels:['instagram','facebook'],captions:meta.captions}];
 }
 const input={schema:'makster.content-package.v1',brandId:'makster-atelier',packageId:b.id,title:meta.title,language:'CS',sourcePhotoIds:b.sources,files,items,concept:'7.9.1 Photo-first creative candidate. Real archive photographs, AI-enhanced where indicated. Owner QA required; no release.',provenance:{creator:'MAKSTER Office 7.9.1',method:'Photo-first layout. Supplied AI edits are explicitly labelled; no autonomous inference.',verifiedFacts:b.sources.map(id=>id+' '+source(id).sha)}};
 items.forEach(assertItemBilingual);
 const hashes=Object.fromEntries(b.sources.map(id=>[id,source(id).sha]));verify791(input,b,hashes);validatePackage(input,{media:b.sources.map(photoId=>({photoId,type:source(photoId).type}))});
 const payload=JSON.stringify({lane:'ingest',input,note:meta.note||'Сравнить с исходниками. AI-кадры — только кандидаты.'});if(Buffer.byteLength(payload)>1850000)throw Error('INGEST_BODY_LIMIT '+b.id+' '+payload.length);writeFileSync(join(dir,'ingest.json'),payload);console.log(b.id,files.map(f=>f.id+':'+f.base64.length).join(' '),payload.length);
}
// Future briefs may be locally rendered from a verified manifest, but staging ingest remains
// restricted to the exact server-approved brief list. Never silently schedule a new cycle.
const localFuture=cfg.futureBriefs||[];
if(!Array.isArray(localFuture)||localFuture.some(b=>!/^engine791-future-[a-z0-9-]+$/.test(b.id)||!['CAROUSEL','STORY','REEL'].includes(b.type)||!Array.isArray(b.sources)||b.sources.length<2||b.sources.length>5||new Set(b.sources).size!==b.sources.length))throw Error('FUTURE_BRIEF_INVALID');
for(const b of [...briefs791,...localFuture]){if(process.env.MAKSTER791_ONLY&&process.env.MAKSTER791_ONLY!==b.id)continue;build(b);}
