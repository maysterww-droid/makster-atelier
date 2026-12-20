import test from 'node:test';
import assert from 'node:assert/strict';
import {creativeGroups,processingLabel} from '../owner-qa/creative-collections.mjs';
const p=(method,extra={})=>({smm:{current:{provenance:{method}},...extra}});
test('new creative collection does not swallow 7.4 or working history',()=>{
 const a=p('CREATIVE741 / generative regions'),b=p('CREATIVE74 / original pixels'),c=p('REAL_CATALOG');
 const grouped=creativeGroups([a,b,c,p('CREATIVE741',{testOnly:true}),p('CREATIVE74',{archivedAt:'2026-12-20'})]);
 assert.deepEqual(grouped,{creative741:[a],creative74:[b],previous:[c]});
 assert.equal(creativeGroups([p('CREATIVE7410 / unrelated')]).previous.length,1);
});
test('labels distinguish genuine generated regions from reference-only light',()=>{
 assert.match(processingLabel({classification:'AI_ENHANCED',operations:['GENERATIVE_STYLING_REGION']}),/AI-свет и декор/);
 assert.match(processingLabel({classification:'AI_ENHANCED',operations:['AI_REFERENCE_LOW_FREQUENCY_LIGHT']}),/AI-референсу/);
 assert.match(processingLabel({classification:'ORIGINAL_DERIVATIVE'}),/Реальная фотография/);
 assert.match(processingLabel({classification:'PROGRAMMATIC_COMPOSITION'}),/схема/);
});
