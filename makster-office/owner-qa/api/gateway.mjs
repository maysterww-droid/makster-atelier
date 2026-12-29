import {blockedApprovalRequest} from '../creative-policy-742.mjs';
import {metaAuth} from '../server/meta-session.mjs';
// Vercel Deployment Protection authenticates ALL files and this API before invocation.
// Only a branch-scoped server token is forwarded. No Supabase service key leaves Supabase.
export default async function handler(req,res){
 const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(data));};
 if(process.env.VERCEL_ENV!=='preview'||!process.env.MAKSTER_QA_BRIDGE_TOKEN)return send(503,{error:'PROTECTED_QA_PREVIEW_ONLY'});
 const u=new URL(req.url,'https://qa.invalid'),raw=req.query?.route??u.searchParams.get('route');
 const route=Array.isArray(raw)?raw.join('/'):String(raw||'');
 const full=route.startsWith('api/')?'/'+route:'/api/'+route;
 if(req.method==='GET'&&full==='/api/v1/health')return send(200,{version:'7.7.1 · Creative Quality & Stories Launch',externalExecution:'OFF'});
 if(!full.startsWith('/api/v1/smm/'))return send(403,{error:'LEGACY_API_NOT_EXPOSED_IN_SMM_QA'});
 let path=full.slice('/api/v1/smm'.length);
 if(path.startsWith('/first-live/')){if(!['/first-live/status','/first-live/preflight'].includes(path))return send(403,{error:'DIRECT_SCHEDULER_ONLY'});path=path.replace('/first-live/','/independent751/direct-');}if(path.startsWith('/meta/auth/'))return metaAuth(req,res,path);
 if(path.startsWith('/agent/'))return send(403,{error:'USE_SCOPED_AGENT_ENDPOINT'});
 if(req.method==='POST'&&Buffer.byteLength(JSON.stringify(req.body||{}))>3800000)return send(413,{error:'PACKAGE_TOO_LARGE'});
 if(!['GET','POST'].includes(req.method))return send(405,{error:'METHOD_DISABLED'});
 if(req.method==='POST'){
  if(req.headers['x-makster-smm']!=='1')return send(403,{error:'SMM_CLIENT_HEADER_REQUIRED'});
  let origin;try{origin=new URL(req.headers.origin).host;}catch{return send(403,{error:'SAME_ORIGIN_REQUIRED'});}
  if(origin!==req.headers.host)return send(403,{error:'SAME_ORIGIN_REQUIRED'});
  if(blockedApprovalRequest(path,req.body||{}))return send(409,{error:'OWNER_REJECTED_CREATIVE'});
 }
 try{if(path.startsWith('/creative771/')){if(req.method!=='GET')return send(405,{error:'QA_READ_ONLY'});const tail=path.slice('/creative771/'.length);let body;if(['gallery','plan'].includes(tail))body={lane:tail};else{const m=/^image\/(kitchen|wardrobe|bedroom)\/([ABC])$/.exec(tail);if(!m)return send(404,{error:'QA_ROUTE_DISABLED'});body={lane:'image',example:m[1],variant:m[2]};}const r=await fetch('https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-quality771',{method:'POST',headers:{'content-type':'application/json','x-makster-bridge':process.env.MAKSTER_QA_BRIDGE_TOKEN},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});if(r.ok&&['image/webp','image/jpeg','image/png'].includes(r.headers.get('content-type'))){res.statusCode=200;res.setHeader('Content-Type',r.headers.get('content-type'));res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');return res.end(Buffer.from(await r.arrayBuffer()));}return send(r.status,await r.json());}if(path==='/independent751/video-launch'){const {launchVideo}=await import('../server/video-751.mjs');return send(200,await launchVideo(req.body||{}));}if(path.startsWith('/independent751/video-')&&path!=='/independent751/video-status')return send(403,{error:'SERVER_PROCESSOR_ONLY'});const r=await fetch('https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/'+ (path.startsWith('/operations76/')?'makster-office-qa76':'makster-office-qa751')+'?route='+encodeURIComponent(path),{method:req.method,headers:{'content-type':'application/json','x-makster-bridge':process.env.MAKSTER_QA_BRIDGE_TOKEN,'idempotency-key':String(req.headers['idempotency-key']||'')},...(req.method==='POST'?{body:JSON.stringify(req.body||{})}:{}),signal:AbortSignal.timeout(path.startsWith('/independent751/direct-')?120000:30000)});
  if(['image/jpeg','image/png','video/mp4'].includes(r.headers.get('content-type'))){res.statusCode=r.status;res.setHeader('Content-Type',r.headers.get('content-type'));res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');const bytes=Buffer.from(await r.arrayBuffer());if(r.headers.get('content-type')==='video/mp4'&&r.ok){res.setHeader('Accept-Ranges','bytes');const range=req.headers.range;if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);let start=m?.[1]?Number(m[1]):m?.[2]?Math.max(0,bytes.length-Number(m[2])):NaN;let end=m?.[1]&&m?.[2]?Math.min(bytes.length-1,Number(m[2])):bytes.length-1;if(!m||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=bytes.length||end<start){res.statusCode=416;res.setHeader('Content-Range','bytes */'+bytes.length);return res.end();}res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+bytes.length);res.setHeader('Content-Length',end-start+1);return res.end(bytes.subarray(start,end+1));}res.setHeader('Content-Length',bytes.length);}return res.end(bytes);}const data=await r.json();if(path==='/state'&&r.ok){try{const op=await fetch('https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa76?route='+encodeURIComponent('/operations76/status'),{headers:{'x-makster-bridge':process.env.MAKSTER_QA_BRIDGE_TOKEN},signal:AbortSignal.timeout(10000)});if(op.ok){const v=await op.json();data.operations={control:v.control,plan:v.plan,jobs:v.jobs,lastTick:v.lastTick};}}catch{} }return send(r.status,data);
 }catch{return send(503,{error:'QA_BACKEND_UNAVAILABLE'});}
}


