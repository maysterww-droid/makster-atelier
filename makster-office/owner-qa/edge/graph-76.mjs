import {createHash} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {ProductionStorage} from './production-storage.mjs';
const PAGE='1237118069479016', USER='maksteratelier', VERSION='v27.0';
const hash=x=>createHash('sha256').update(x).digest('hex');
const fail=x=>{throw Error(x)};
export class Graph76{
 constructor({url,key,appId,appSecret,fetchImpl=fetch}){Object.assign(this,{url,key,appId,appSecret,fetch:fetchImpl});this.storage=new ProductionStorage({url,key,fetchImpl});}
 async api(path,token,params={},method='GET'){
  const u=new URL('https://graph.facebook.com/'+VERSION+'/'+path);if(method==='GET')u.search=new URLSearchParams(params);
  const r=await this.fetch(u,{method,headers:{authorization:'Bearer '+token,...(method==='POST'?{'content-type':'application/x-www-form-urlencoded'}:{})},...(method==='POST'?{body:new URLSearchParams(params)}:{}),redirect:'error',signal:AbortSignal.timeout(15000)});
  const d=await r.json();if(!r.ok||d.error)fail('META_'+(Number.isInteger(d.error?.code)?d.error.code:r.status));return d;
 }
 async account(){
  if(!this.appId||!this.appSecret)fail('META_CONFIG_REQUIRED');
  const r=await this.fetch(this.url+'/rest/v1/rpc/makster_office_meta_private',{method:'POST',headers:{apikey:this.key,authorization:'Bearer '+this.key,'content-type':'application/json'},body:JSON.stringify({op:'grant_get',args:{}}),signal:AbortSignal.timeout(15000)});
  const g=await r.json();if(!r.ok||!g?.token)fail('META_AUTH_REQUIRED');
  const d=(await this.api('debug_token',this.appId+'|'+this.appSecret,{input_token:g.token})).data;
  if(!d?.is_valid||String(d.app_id)!==String(this.appId)||[d.expires_at,d.data_access_expires_at].some(x=>x&&x*1000<=Date.now()))fail('META_TOKEN_INVALID');
  const permissions=(await this.api('me/permissions',g.token)).data.filter(x=>x.status==='granted').map(x=>x.permission);
  let page,after;for(let i=0;i<5;i++){const p=await this.api('me/accounts',g.token,{fields:'id,name,tasks,access_token,instagram_business_account',limit:'100',...(after?{after}:{})});page=p.data?.find(x=>x.id===PAGE);if(page||!p.paging?.next)break;after=p.paging.cursors?.after;if(!after)break;}
  if(!page?.access_token||!page.tasks?.some(t=>['CREATE_CONTENT','PROFILE_PLUS_CREATE_CONTENT','MANAGE','PROFILE_PLUS_FULL_CONTROL'].includes(t))||!page.instagram_business_account?.id)fail('META_PAGE_TASK_REQUIRED');
  const ig=await this.api(page.instagram_business_account.id,page.access_token,{fields:'id,username'});if(ig.username!==USER||ig.id!==page.instagram_business_account.id)fail('META_ACCOUNT_MISMATCH');
  const p={token:page.access_token,igId:ig.id,pageId:PAGE,permissions,expiresAt:d.expires_at||null};
  try{const t=await this.api(ig.id,p.token,{fields:'account_type'});p.accountType=t.account_type||null;}catch{p.accountType=null;}
  return p;
 }
 async quota(a){const q=(await this.api(a.igId+'/content_publishing_limit',a.token,{fields:'config,quota_usage'})).data?.[0];if(!Number.isFinite(q?.quota_usage)||!Number.isFinite(q?.config?.quota_total))fail('META_QUOTA_UNAVAILABLE');return {used:q.quota_usage,total:q.config.quota_total};}
 async scan(a,n,story=false){let after;const out=[];for(let i=0;i<5;i++){const path=n==='instagram'?a.igId+(story?'/stories':'/media'):PAGE+(story?'/stories':'/published_posts');const fields=story?(n==='instagram'?'id,media_type,timestamp':'post_id,media_id,status,creation_time,url'):n==='instagram'?'id,caption,media_type,timestamp,permalink,children{id}':'id,message,created_time,permalink_url';const x=await this.api(path,a.token,{fields,limit:'100',...(after?{after}:{})});if(!Array.isArray(x.data))fail('META_SCAN_UNAVAILABLE');out.push(...x.data);if(!x.paging?.next)return out;after=x.paging.cursors?.after;if(!after)break;}fail('META_SCAN_INCOMPLETE');}
 async media(files){const out=[];for(const f of files){if(!/^[-a-zA-Z0-9_/]+$/.test(f.path)||f.path.includes('..')||!['image/jpeg','video/mp4'].includes(f.mime))fail('MEDIA_INVALID');const {url}=await this.storage.sign(f.path,600);if(new URL(url).origin!==this.url)fail('MEDIA_ORIGIN');const r=await this.fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok||!r.headers.get('content-type')?.startsWith(f.mime))fail('MEDIA_UNAVAILABLE');const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length!==f.byteLength||hash(bytes)!==f.sha256)fail('MEDIA_HASH_MISMATCH');out.push({...f,url});}return out;}
 async preflight(a,n,format,caption,files,{storyTest=false}={}){const required=n==='instagram'?['pages_show_list','pages_read_engagement','instagram_basic','instagram_content_publish']:['pages_show_list','pages_read_engagement','pages_manage_posts'];if(!required.every(x=>a.permissions.includes(x)))fail('META_PERMISSIONS');if(n==='instagram'){const q=await this.quota(a);if(q.used+(format==='STORY'?files.length:1)>q.total)fail('META_QUOTA');}
  if(format==='STORY'){if(n==='instagram'&&!['BUSINESS','IG_BUSINESS'].includes(a.accountType)&&!(storyTest&&a.accountType===null))fail('IG_STORY_BUSINESS_UNVERIFIED');await this.scan(a,n,true);}
  else if((await this.scan(a,n)).some(x=>(x.caption||x.message||'').trim()===caption.trim()))fail('EXTERNAL_DUPLICATE');
  return this.media(files);
 }
 async prepare(a,n,format,files,caption){const req=(p,b,m='POST')=>this.api(p,a.token,b,m);const ids=[];if(n==='instagram'){
  if(format==='CAROUSEL'){for(const f of files){const x=await req(a.igId+'/media',{image_url:f.url,is_carousel_item:'true'});if(!/^\d+$/.test(x.id||''))fail('IG_CHILD_ID');ids.push(x.id);}const x=await req(a.igId+'/media',{media_type:'CAROUSEL',children:ids.join(','),caption});return {container:x.id,ids};}
  const f=files[0],x=await req(a.igId+'/media',{[f.mime==='video/mp4'?'video_url':'image_url']:f.url,...(format==='STORY'?{media_type:'STORIES'}:format==='REEL'?{media_type:'REELS',caption}:{caption})});return {container:x.id,ids:[]};
 }if(format==='REEL')fail('FB_REEL_NOT_VALIDATED');
 for(const f of files){const x=await req(PAGE+'/photos',{url:f.url,published:'false',...(format==='STORY'?{}:{temporary:'true'})});if(!/^\d+$/.test(x.id||''))fail('FB_PHOTO_ID');ids.push(x.id);}return {ids};
 }
 async ready(a,n,p){if(n==='facebook')return true;if(!/^\d+$/.test(p.container||''))fail('IG_CONTAINER_ID');const r=await this.api(p.container,a.token,{fields:'status_code'});if(['ERROR','EXPIRED'].includes(r.status_code))fail('META_CONTAINER_REJECTED');return r.status_code==='FINISHED';}
 async publish(a,n,format,p,caption){if(n==='instagram'){const r=await this.api(a.igId+'/media_publish',a.token,{creation_id:p.container},'POST');return r.id||null;}
 if(format==='STORY'){const r=await this.api(PAGE+'/photo_stories',a.token,{photo_id:p.ids[0]},'POST');return r.success!==false&&r.post_id?r.post_id:null;}
 const r=await this.api(PAGE+'/feed',a.token,{message:caption,...Object.fromEntries(p.ids.map((id,i)=>['attached_media['+i+']',JSON.stringify({media_fbid:id})]))},'POST');return r.id||null;}
 async verify(a,n,format,p,caption,id,count){if(!id)return null;if(format==='STORY'){const list=await this.scan(a,n,true);const hit=list.find(x=>x.id===id||x.post_id===id);return hit&&(!hit.status||['PUBLISHED','published'].includes(hit.status))?{externalId:id,url:hit.url||hit.permalink_url||hit.permalink||null,publishedAt:hit.timestamp||hit.creation_time||null,storyVerified:true}:null;}
 if(n==='instagram'){const x=await this.api(id,a.token,{fields:'id,caption,media_type,permalink,timestamp,children{id}'});return x.id===id&&x.caption===caption&&x.permalink&&(format!=='CAROUSEL'||x.media_type==='CAROUSEL_ALBUM'&&x.children?.data?.length===count)?{externalId:id,url:x.permalink,publishedAt:x.timestamp}:null;}
 const x=await this.api(id,a.token,{fields:'id,message,created_time,permalink_url,is_published,attachments{target,subattachments{target}}'});const ids=(x.attachments?.data||[]).flatMap(y=>y.subattachments?.data?.length?y.subattachments.data:[y]).map(y=>y.target?.id);return x.id===id&&x.message===caption&&x.is_published===true&&x.permalink_url&&p.ids.length===ids.length&&p.ids.every(v=>ids.includes(v))?{externalId:id,url:x.permalink_url,publishedAt:x.created_time}:null;
 }
 async analytics(receipts){const a=await this.account(),num=x=>Number.isFinite(x)?x:null,read=async(p,q)=>{try{return await this.api(p,a.token,q)}catch(e){return {unavailable:e.message}}};
 const profile=await Promise.all([read(a.igId,{fields:'followers_count,media_count'}),read(PAGE,{fields:'followers_count,fan_count'})]);const out=[];
 for(const r of receipts.slice(-12)){const n=r.network,id=r.externalId;const fields=n==='instagram'?'like_count,comments_count':'reactions.limit(0).summary(true),comments.limit(0).summary(true)';const v=await read(id,{fields});const metrics={reactions:num(n==='instagram'?v.like_count:v.reactions?.summary?.total_count),comments:num(n==='instagram'?v.comments_count:v.comments?.summary?.total_count),reach:null,views:null,saved:null,clicks:null};const unavailable={};for(const [k,m] of Object.entries(n==='instagram'?{reach:'reach',views:'views',saved:'saved'}:{reach:'post_impressions_unique',views:'post_video_views',clicks:'post_clicks'})){const x=await read(id+'/insights',{metric:m});const value=x.data?.[0]?.total_value?.value??x.data?.[0]?.values?.at(-1)?.value;metrics[k]=num(value);if(metrics[k]===null)unavailable[k]=x.unavailable||'NOT_RETURNED';}out.push({...r,metrics,unavailable});}
 let quota=null;try{quota=await this.quota(a)}catch{};let storyRead={};for(const n of ['instagram','facebook'])try{storyRead[n]={readable:true,count:(await this.scan(a,n,true)).length}}catch(e){storyRead[n]={readable:false,reason:e.message}} 
 return {at:new Date().toISOString(),source:'META_GRAPH',permissions:a.permissions,accountType:a.accountType,expiresAt:a.expiresAt,quota,storyRead,profiles:{instagram:{followers:num(profile[0].followers_count),mediaCount:num(profile[0].media_count)},facebook:{followers:num(profile[1].followers_count),fans:num(profile[1].fan_count)}},posts:out};
 }
}

