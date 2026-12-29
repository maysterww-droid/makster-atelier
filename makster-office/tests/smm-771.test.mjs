import test from 'node:test';
import assert from 'node:assert/strict';
import {qualityGate,weekPlans,examples,qualityRequest} from '../owner-qa/edge/quality-771.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const all=Object.fromEntries(['construction','hardware','proportions','materials','lighting','artifacts','composition','legibility','brand','diversity'].map(k=>[k,'PASS']));
test('7.7.1: quality gate fails closed for absent, unknown or failed geometry; even all-pass not a release',()=>{
 assert.equal(qualityGate({}).status,'REVISION_REQUIRED');
 for(const k of Object.keys(all)){const failed=qualityGate({...all,[k]:'FAIL'});assert.deepEqual(failed.failedOrUnknown,[k]);assert.equal(failed.publicRelease,false);}
 assert.equal(qualityGate({...all,construction:'UNKNOWN'}).status,'REVISION_REQUIRED');
 assert.deepEqual(qualityGate(all),{status:'READY_FOR_OWNER_QA',failedOrUnknown:[],publicRelease:false});
});
test('7.7.1: proposal weeks maintain exact Prague wall times even without materials and have no owner approval side effect',()=>{
 const s={officeContent:[]},before=JSON.stringify(s);
 const q=weekPlans(s,Date.parse('2026-12-29T08:00:00Z'));
 assert.equal(q.first.length,5);assert.equal(q.reserve.length,5);
 assert.deepEqual(q.first.map(x=>[x.day,x.scheduledAt.slice(11,16),x.format]),[
 ['2027-01-04','17:00','CAROUSEL'],['2027-01-05','11:00','STORY'],['2027-01-06','17:00','CAROUSEL'],['2027-01-07','11:00','STORY'],['2027-01-08','17:00','CAROUSEL']]);
 assert.equal(q.reserve.filter(x=>x.topic&&x.material===null).length,5);
 assert.equal(q.ownerApprovalPersisted,false);assert.equal(q.metaWrites,0);assert.equal(q.storyRegular,false);
 assert.equal(JSON.stringify(s),before);
});
test('7.7.1: comparison projects are unique and private; failed or missing review is never eligible for release',()=>{
 assert.equal(examples.length,3);for(const field of ['id','photoId','packageId'])assert.equal(new Set(examples.map(x=>x[field])).size,3);
 const code=readFileSync(new URL('../owner-qa/edge/quality-771.mjs',import.meta.url),'utf8');
 assert.match(code,/publishable:false/);assert.match(code,/b.lane!==.ingest-c.\|\|!scheduler/);assert.doesNotMatch(code,/\.publish\(|\.owner\(/);
});
test('7.7.1: private endpoint rejects unauthenticated requests before state/storage access',async()=>{
 const hash=createHash('sha256').update('test-only-token').digest('hex');
 const opts={schedulerHash:hash,bridgeHash:hash};
 const r=await qualityRequest(new Request('https://test.invalid',{method:'POST',body:'{"lane":"gallery"}'}),opts);
 assert.equal(r.status,401);assert.equal((await r.json()).error,'AUTH_REQUIRED');
});
test('7.7.1: protected route is GET-only; explicit owner confirmation remains required for story and weekly selection',()=>{
 const gateway=readFileSync(new URL('../owner-qa/api/gateway.mjs',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../owner-qa/quality771.js',import.meta.url),'utf8');
 assert.match(gateway,/VERCEL_ENV!=='preview'/);assert.match(gateway,/path.startsWith\('\/creative771\/'\)\)\{if\(req.method!=='GET'\)/);
 assert.match(ui,/APPROVE_EXACT_STORY_TEST/);assert.match(ui,/2026-12-31T11:00:00.000Z/);assert.match(ui,/APPROVE_EXACT_SCHEDULE/);
});
