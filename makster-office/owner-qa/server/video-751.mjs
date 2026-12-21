import {waitUntil} from '@vercel/functions';
import ffmpeg from 'ffmpeg-static';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {tracks} from '../edge/video-tracks-751.mjs';
const exec=promisify(execFile),hash=x=>createHash('sha256').update(x).digest('hex');
const host='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/';
const headers=()=>({'content-type':'application/json','x-makster-bridge':process.env.MAKSTER_QA_BRIDGE_TOKEN});
async function post(op,b){const r=await fetch(host+'makster-office-qa751?route='+encodeURIComponent('/independent751/'+op),{method:'POST',headers:headers(),body:JSON.stringify(b),signal:AbortSignal.timeout(60000)});const d=await r.json();if(!r.ok)throw Error(d.error||'VIDEO_EDGE_FAILURE');return d;}
export async function renderVideo(job) {let dir;try{dir=await mkdtemp(join(tmpdir(),'makster751-'));const o=job.options,t=tracks.find(x=>x.id===o.track&&x.licenseVerified&&x.commercial);if(!t)throw Error('UNVERIFIED_MUSIC_RIGHTS');
 const r=await fetch(host+'makster-office-qa731?route='+encodeURIComponent('/production/file/'+job.sourceId+'/'+job.sourceVersion+'/reel'),{headers:headers(),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('PRIVATE_SOURCE_UNAVAILABLE');const input=Buffer.from(await r.arrayBuffer());if(hash(input)!==job.sourceHash)throw Error('SOURCE_HASH_MISMATCH');
 const music=await readFile(new URL('../'+t.file,import.meta.url));if(hash(music)!==t.sha256)throw Error('MUSIC_HASH_MISMATCH');const a=join(dir,'video.mp4'),m=join(dir,'audio.mp3'),out=join(dir,'finished.mp4');await writeFile(a,input);await writeFile(m,music);
 const filters=['volume='+o.volume/100,...(o.fadeIn?['afade=t=in:st=0:d='+o.fadeIn]:[]),...(o.fadeOut?['afade=t=out:st='+(20-o.fadeOut)+':d='+o.fadeOut]:[])].join(',');
 await exec(ffmpeg,['-hide_banner','-nostdin','-v','error','-i',a,'-ss',String(o.start),'-i',m,'-map','0:v:0','-map','1:a:0','-t','20','-c:v','copy','-c:a','aac','-b:a','112k','-af',filters,'-movflags','+faststart','-y',out],{timeout:50000,maxBuffer:1000000});
 const inspect=await exec(ffmpeg,['-hide_banner','-nostdin','-i',out,'-map','0:v:0','-map','0:a:0','-f','null','-'],{timeout:50000,maxBuffer:2000000});const q=inspect.stderr;const d=/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(q);if(!d||!/Video: h264[^\n]*1080x1920/.test(q)||!/Audio: aac/.test(q))throw Error('MEDIA_CODEC_VALIDATION_FAILED');const duration=Number(d[1])*3600+Number(d[2])*60+Number(d[3]);if(Math.abs(duration-20)>.15)throw Error('MEDIA_DURATION_VALIDATION_FAILED');const bytes=await readFile(out);return await post('video-finish',{id:job.id,sha256:hash(bytes),base64:bytes.toString('base64'),qa:{width:1080,height:1920,video:'h264',audio:'aac',duration,decode:'PASS',trackHash:t.sha256,engine:'ffmpeg-static 5.3.0',track:t.title,at:new Date().toISOString()}});
 }catch(e){await post('video-error',{id:job.id,error:e.message?.split('\n')[0]||'RENDER_FAILED'}).catch(()=>{});return{status:'ERROR'};}finally{if(dir)await rm(dir,{recursive:true,force:true});}}
export async function launchVideo(body){const job=await post('video-claim',body);if(job.status==='CLAIMED'){waitUntil(renderVideo(job));return{id:job.id,status:'RUNNING',background:true};}return job;}
