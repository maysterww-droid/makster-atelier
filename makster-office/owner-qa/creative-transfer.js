import {isRejectedCreative,REJECTION_REASON} from './creative-policy-742.mjs';
const input=document.getElementById('package'),result=document.getElementById('result'),button=document.getElementById('accept'),picker=document.getElementById('packageFile');
async function post(route,body){const r=await fetch('/api/v1/smm/production/'+route,{method:'POST',headers:{'content-type':'application/json','x-makster-smm':'1','idempotency-key':crypto.randomUUID()},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error||'IMPORT_FAILED');return d;}
async function intake(raw){
 if(new TextEncoder().encode(raw).length>3800000)throw Error('PACKAGE_TOO_LARGE');
 const {_officeRevision:revision,...pkg}=JSON.parse(raw);
 if(!pkg.provenance?.method?.startsWith('CREATIVE74'))throw Error('CREATIVE74_PACKAGE_REQUIRED');
 if(revision){
  if(!/^[a-f0-9-]{36}$/.test(revision.id)||revision.version!==pkg.baseVersion)throw Error('REVISION_ID_REQUIRED');
  const response=await fetch('/api/v1/smm/production/state');if(!response.ok)throw Error('STATE_REQUIRED');
  const state=await response.json(),current=state.packages?.find(p=>p.id===revision.id);if(!current)throw Error('PACKAGE_NOT_FOUND');
  if(current.smm.version===revision.version&&current.smm.status==='OWNER_APPROVAL'){
   if(current.smm.reviewed)throw Error('MATERIAL_LOCKED_FOR_REVIEW');
   await post('action',{kind:'withdraw',packageId:revision.id});
  }
 }
 const record=await post('import',pkg);
 if(isRejectedCreative(pkg))return pkg.title+' · сохранено только для истории · версия '+record.version+'. '+REJECTION_REASON;
 try{await post('action',{kind:'submit',packageId:record.id});return pkg.title+' · на согласовании · версия '+record.version;}
 catch(e){return pkg.title+' · сохранено, но передача на согласование не подтверждена: '+e.message;}
}
button.addEventListener('click',async()=>{
 if(button.disabled)return;button.disabled=true;const entries=picker.files.length?[...picker.files].map(f=>({name:f.name,read:()=>f.text(),size:f.size})):[{name:'JSON',read:()=>input.value,size:new TextEncoder().encode(input.value).length}];
 const lines=[];result.textContent='Сохранение…';
 for(const entry of entries){
  try{if(entry.size>3800000)throw Error('PACKAGE_TOO_LARGE');lines.push('✓ '+await intake(await entry.read()));}
  catch(e){lines.push('✕ '+entry.name+' · '+e.message);}
  result.textContent=lines.join('\n\n')+'\n\nПубликаций: 0.';
 }
 input.value='';picker.value='';button.disabled=false;
});
picker.addEventListener('change',()=>{input.value='';result.textContent=picker.files.length?'Выбрано файлов: '+picker.files.length+'. Сохранение требует нажатия кнопки.':'Ожидает пакет'});
