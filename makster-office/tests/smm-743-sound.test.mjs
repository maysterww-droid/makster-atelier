import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const root=new URL('../owner-qa/',import.meta.url);
const file=name=>readFileSync(new URL(name,root));
const expected={
 'A_Cinematic_Piano.mp3':'8ea3ff0a1c063158471cbccf9ba600d9938221583af33d3f6ffe36e3d6b8f6a6',
 'B_Luxury_Lounge.mp3':'58d64b0661324a498000c1bb48a77687d7e1699f814b634f5078c5daac7375b6',
 'C_Modern_Ambient.mp3':'77590170a46d66cc331f0148b4d506be1473499eee2a83310a0a840d91c577d4'
};
const local=new Map(), listeners={}, window={};
const doc={addEventListener:(e,fn)=>{listeners[e]=fn},getElementById:()=>({textContent:''}),querySelectorAll:()=>[]};
runInNewContext(file('sound-743.js').toString(),{window,document:doc,localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)}});
test('Sound Studio uses three checksummed licensed real audio assets and does not require user upload',()=>{
 const html=window.Sound743.markup();
 for(const [name,sha] of Object.entries(expected)){
  assert.equal(createHash('sha256').update(file(name)).digest('hex'),sha);
  assert.ok(html.includes('src="/'+name+'"'));
  assert.ok(file('build.mjs').toString().includes(name));
 }
 assert.doesNotMatch(html,/type="file"/);assert.match(html,/CC BY 4\.0/);
 assert.match(html,/Без музыки/);assert.match(html,/sound-743-license\.txt/);
});
test('choosing and saving music is only a local preference',()=>{
 listeners.change({target:{id:'soundChoice743',value:'piano'}});
 listeners.click({target:{id:'saveSound743'}});
 const p=JSON.parse(local.get('makster-sound743'));
 assert.equal(p.track,'piano');assert.deepEqual(p.saved,['piano']);
 assert.equal(Object.keys(p).sort().join(','),'saved,track,volume');
 assert.doesNotMatch(file('sound-743.js').toString(),/\bfetch\(|\/meta\/|\/production\//);
});
test('7.4.3 SHOWCASE is routed to its video studio; rejected predecessor stays rejected',async()=>{
 const p=await import('../owner-qa/creative-policy-742.mjs');
 assert.equal(p.isShowcase({provenance:{method:'CREATIVE743 / SHOWCASE / photo film'}}),true);
 assert.equal(p.isRejectedCreative({packageId:'creative742-showcase'}),true);
});
