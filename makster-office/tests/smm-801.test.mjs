import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync(new URL('../owner-qa/approval80.js',import.meta.url),'utf8');
const packageOf=(id,format,blocked=null)=>({id,title:id,format,status:'OWNER_APPROVAL',canApprove:!blocked,allowDecision:true,blocked,version:1,files:[],items:[],channels:['instagram','facebook']});
const waiting=[...Array.from({length:4},(_,i)=>packageOf('story-'+i,'STORY','STORY_TEST_NOT_VERIFIED')),...Array.from({length:2},(_,i)=>packageOf('reel-'+i,'REEL','REEL_RIGHTS_AND_ADAPTER_REQUIRED'))];
const ready=Array.from({length:6},(_,i)=>packageOf('carousel-'+i,'CAROUSEL'));
const data=(approved=false)=>({materials:approved?waiting:[...ready,...waiting],stats:{approval:approved?6:12,revision:0,scheduled:approved?9:3,published:2},calendar:[],archive:[],historicJobs:[],control:{paused:false}});
async function app(fixture){
 const listeners={},root={innerHTML:'',id:'test'},dlg={innerHTML:'',setAttribute(){},showModal(){this.open=true}};
 const document={addEventListener(n,f){listeners[n]=f},getElementById(n){return n==='detail80'?dlg:null}};
 const window={scrollTo(){}};
 vm.runInNewContext(js,{window,document,fetch:async(url,opts)=>{assert.equal(opts.method,'GET');return{ok:true,json:async()=>fixture}},crypto:{randomUUID:()=> 'test'}});
 await window.Office80.mount('home',root);
 const click=dataset=>listeners.click({target:{closest:()=>({dataset})}});
 return{root,dlg,click,mount:()=>window.Office80.mount('home',root)};
}
test('8.0.1 before batch: actionable count is six, technical wait count six, not legacy twelve',async()=>{const {root,click}=await app(data());assert.match(root.innerHTML,/data-filter80="approval"><strong>6<\/strong>/);assert.match(root.innerHTML,/data-filter80="waiting"><strong>6<\/strong>/);click({go80:'approval',filter80:'approval'});assert.equal((root.innerHTML.match(/data-pick80=/g)||[]).length,6);assert.doesNotMatch(root.innerHTML,/data-open80="story-/);});
test('8.0.1 after six approvals: zero actionable, nine scheduled, six technical waiting, empty approval',async()=>{const {root,click}=await app(data(true));assert.match(root.innerHTML,/data-filter80="approval"><strong>0<\/strong>/);assert.match(root.innerHTML,/data-filter80="scheduled"><strong>9<\/strong>/);assert.match(root.innerHTML,/data-filter80="waiting"><strong>6<\/strong>/);assert.match(root.innerHTML,/Все доступные материалы согласованы/);click({go80:'approval',filter80:'approval'});assert.match(root.innerHTML,/Все доступные материалы согласованы/);assert.doesNotMatch(root.innerHTML,/data-batch80|data-open80=/);click({filterOnly80:'waiting'});assert.equal((root.innerHTML.match(/data-open80=/g)||[]).length,6);assert.equal((root.innerHTML.match(/status80 TECHNICAL_WAIT/g)||[]).length,6);assert.doesNotMatch(root.innerHTML,/data-batch80|data-pick80=/);assert.match(root.innerHTML,/результаты теста 31.12/);});
test('8.0.1 blocked details explain prerequisites and do not offer publish permission',async()=>{const {root,dlg,click}=await app(data(true));click({go80:'approval',filter80:'waiting'});click({open80:'story-0'});assert.match(dlg.innerHTML,/Ожидает проверки/);assert.match(dlg.innerHTML,/Согласование публикации пока недоступно/);assert.doesNotMatch(dlg.innerHTML,/data-approve80=|data-approve80>|name="day"/);assert.match(dlg.innerHTML,/data-revise80/);});
