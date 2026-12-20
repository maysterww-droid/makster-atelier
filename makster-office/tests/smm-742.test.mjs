import test from 'node:test';
import assert from 'node:assert/strict';
import {smmId} from '../owner-qa/edge/smm-service.mjs';
import {LEGACY_LAB_RECORD_ID,LEGACY_LAB_PACKAGE_ID,isRejectedCreative,isShowcase,blockedApprovalRequest} from '../owner-qa/creative-policy-742.mjs';
import {approvalValid} from '../owner-qa/edge/meta-publishing.mjs';
import {ProductionService} from '../owner-qa/edge/production.mjs';
import gateway from '../owner-qa/api/gateway.mjs';
const approved={smm:{version:1,status:'OWNER_APPROVED',approval:{version:1,actor:'owner'},current:{files:[],provenance:{method:'CREATIVE742 / SHOWCASE / test'}}}};
test('7.4.2 fixed archive record agrees with existing deterministic package identity',()=>{assert.equal(smmId('production-package:'+LEGACY_LAB_PACKAGE_ID),LEGACY_LAB_RECORD_ID);assert.ok(isRejectedCreative({id:LEGACY_LAB_RECORD_ID}));assert.ok(isRejectedCreative({packageId:LEGACY_LAB_PACKAGE_ID}));assert.ok(isRejectedCreative({files:[{operations:['LOCAL_CZECH_PIPER','ORIGINAL_ANIMATED_SCHEMATIC']}]}));assert.equal(isRejectedCreative(approved),false);assert.equal(isShowcase(approved),true)});
test('7.4.2 archive cannot become Meta-eligible even with historical approval',()=>{assert.equal(approvalValid({...approved,id:LEGACY_LAB_RECORD_ID},1),false);assert.equal(approvalValid(approved,1),true)});
test('7.4.2 blocks single/batch approval and staging for archived Lab but not other packages',()=>{for(const kind of ['submit','review','approve'])assert.equal(blockedApprovalRequest('/production/action',{kind,packageId:LEGACY_LAB_RECORD_ID}),true);assert.ok(blockedApprovalRequest('/production/action',{kind:'approve',packageIds:['another',LEGACY_LAB_RECORD_ID]}));assert.ok(blockedApprovalRequest('/meta/action',{kind:'schedule',packageId:LEGACY_LAB_RECORD_ID}));assert.equal(blockedApprovalRequest('/production/action',{kind:'approve',packageId:'another'}),false);assert.equal(blockedApprovalRequest('/production/import',{packageId:LEGACY_LAB_PACKAGE_ID}),false)});
test('7.4.2 legacy Lab record is retained, no review or approval side effects',async()=>{
 const p={id:LEGACY_LAB_RECORD_ID,title:'Rejected',smm:{...approved.smm,scope:'MAKSTER_SMM_6',brandId:'makster-atelier',kind:'production_package',status:'OWNER_APPROVAL',approval:null}},state={officeContent:[p]};
 const svc=new ProductionService({get:async()=>state,applySmmRecords:async()=>{throw Error('must not modify')},addGrowthAuditLog:async()=>{throw Error('must not audit success')}},{});
 await assert.rejects(svc.performAction({kind:'review',packageId:p.id,versions:{[p.id]:1}},'review-denied',{kind:'owner',id:'owner'},{}),/OWNER_REJECTED_CREATIVE/);
 assert.equal(state.officeContent[0].smm.status,'OWNER_APPROVAL');
});
function res(){return{headers:{},setHeader(k,v){this.headers[k]=v},end(b){this.body=b}}}
test('7.4.2 gateway blocks denied archive action and supports private video seeking',async()=>{
 const env=process.env.VERCEL_ENV,token=process.env.MAKSTER_QA_BRIDGE_TOKEN,previous=global.fetch;
 process.env.VERCEL_ENV='preview';process.env.MAKSTER_QA_BRIDGE_TOKEN='test-only';
 try{
  global.fetch=async()=>{throw Error('rejected operation reached backend')};
  let r=res();await gateway({url:'/api/gateway?route=v1/smm/production/action',method:'POST',headers:{host:'qa.invalid',origin:'https://qa.invalid','x-makster-smm':'1'},body:{kind:'approve',packageIds:[LEGACY_LAB_RECORD_ID]}},r);
  assert.equal(r.statusCode,409);assert.match(r.body,/OWNER_REJECTED_CREATIVE/);
  global.fetch=async()=>new Response(new Uint8Array([0,1,2,3,4,5]),{headers:{'content-type':'video/mp4'}});
  r=res();await gateway({url:'/api/gateway?route=v1/smm/production/file/test',method:'GET',headers:{range:'bytes=2-4'}},r);
  assert.equal(r.statusCode,206);assert.equal(r.headers['Content-Range'],'bytes 2-4/6');assert.equal(r.headers['Cache-Control'],'private, no-store');assert.deepEqual([...r.body],[2,3,4]);
  r=res();await gateway({url:'/api/gateway?route=v1/smm/production/file/test',method:'GET',headers:{range:'bytes=99-'}},r);assert.equal(r.statusCode,416);
 }finally{if(env===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env;if(token===undefined)delete process.env.MAKSTER_QA_BRIDGE_TOKEN;else process.env.MAKSTER_QA_BRIDGE_TOKEN=token;global.fetch=previous}
});
