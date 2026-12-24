import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {CheckpointStore,ORG} from './checkpoint.mjs';
import {SmmService} from './smm-service.mjs';
import {ProductionService,POLICY} from './production.mjs';
import {AgentWorkflow} from './agent-workflow.mjs';
import {ProductionStorage} from './production-storage.mjs';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function productionRequest(req,{bridgeHash,url,key,fetchImpl=fetch,directMode=false}){const path=new URL(req.url).searchParams.get('route')||'',agentPath=path.startsWith('/agent/'),op=agentPath?path.slice(6):path.slice('/production'.length),provided=req.headers.get('x-makster-bridge')||'',actual=createHash('sha256').update(provided).digest('hex'),owner=!!bridgeHash&&timingSafeEqual(Buffer.from(actual),Buffer.from(bridgeHash));if(!owner&&!agentPath)return json({error:'OWNER_AUTH_REQUIRED'},401);
 try{if(!['GET','POST'].includes(req.method))return json({error:'METHOD_DISABLED'},405);if(Number(req.headers.get('content-length')||0)>POLICY.maxBody)return json({error:'PACKAGE_TOO_LARGE'},413);const raw=req.method==='POST'?await req.text():'';if(new TextEncoder().encode(raw).length>POLICY.maxBody)return json({error:'PACKAGE_TOO_LARGE'},413);const body=raw?JSON.parse(raw):null,keyId=req.headers.get('idempotency-key')||'';if(req.method==='POST'&&!/^[a-zA-Z0-9_-]{8,150}$/.test(keyId))return json({error:'IDEMPOTENCY_KEY_REQUIRED'},400);
 for(let attempt=0;attempt<3;attempt++){const store=new CheckpointStore({url,key,fetchImpl}),service=new ProductionService(store,new ProductionStorage({url,key,fetchImpl}),{bilingualRequired:directMode});try{if(req.method==='POST'&&agentPath&&['/pair/start','/pair/poll'].includes(op)){const w=new AgentWorkflow(service),result=op==='/pair/start'?await w.startPair(body):await w.pollPair(body);await store.commit();return json(result,201);}const actor=owner?{kind:'owner',id:'owner'}:await service.authenticate((req.headers.get('authorization')||'').replace(/^Bearer /,''));if(!owner)await store.commit();let result;
 if(req.method==='GET'&&op==='/context'){if(actor.kind==='agent'&&(!actor.scopes.includes('catalog:read')||!actor.scopes.includes('plan:read')))return json({error:'SCOPE_REQUIRED'},403);const base=await new SmmService(store,{MAKSTER_DIRECT_ONLY:directMode}).state();result=await service.context(base);}
 else if(req.method==='GET'&&op.startsWith('/source/')){if(actor.kind==='agent'&&!actor.scopes.includes('catalog:read'))return json({error:'SCOPE_REQUIRED'},403);const photoId=decodeURIComponent(op.slice(8)),base=await new SmmService(store,{MAKSTER_DIRECT_ONLY:directMode}).state(),p=base.media.find(p=>p.photoId===photoId);if(!p)return json({error:'SOURCE_NOT_FOUND'},404);result={photoId:p.photoId,originalUrl:p.originalUrl,socialUrl:p.socialUrl,originalDownload:'REQUIRES_EXTERNAL_DRIVE_AUTH',folderPublicAccess:false};}
 else if(req.method==='GET'&&op==='/state'&&owner)result=await service.read();
 else if(req.method==='GET'&&/^\/file\/[a-f0-9-]{36}\/\d+\/[-a-zA-Z0-9_]{3,100}$/.test(op)){const [, ,pid,version,fid]=op.split('/'),f=await service.file(pid,Number(version),fid,actor);return new Response(f.bytes,{headers:{'content-type':f.mime,'cache-control':'private, no-store','x-content-type-options':'nosniff','content-disposition':'inline'}});}
 else if(req.method==='POST'&&op==='/import'){result=await service.import(body,keyId,actor,await new SmmService(store,{MAKSTER_DIRECT_ONLY:directMode}).state());}
 else if(req.method==='POST'&&op==='/action'){if(body?.kind==='issue_agent')return json({error:'DEVICE_PAIRING_REQUIRED_NO_BROWSER_TOKEN'},403);result=await service.action(body,keyId,actor,await new SmmService(store,{MAKSTER_DIRECT_ONLY:directMode}).state());}
 else return json({error:'AGENT_ROUTE_DISABLED_NO_PUBLISHING'},404);
 await store.commit();return json(result,req.method==='POST'?201:200);
 }catch(e){if(e.status===409&&e.message==='QA_CONCURRENT_UPDATE_RETRY'&&attempt<2)continue;throw e;}}
 }catch(e){return json({error:e.status?e.message:'PRODUCTION_OPERATION_FAILED'},e.status||500);}}

