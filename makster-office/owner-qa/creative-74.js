import {creativeGroups} from './creative-collections.mjs';
import {DIRECTIONS,LAB_TOPICS,creativeBrief} from './creative-engine-74.mjs';
import {isRejectedCreative,isShowcase,isLab,REJECTION_REASON} from './creative-policy-742.mjs';
window.MaksterCreative742={isRejectedCreative,isShowcase,isLab,REJECTION_REASON};
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let current;
function tiles(packages){return packages.length?'<div class="creative-grid">'+packages.map(p=>{
 const f=p.smm.current.files[0],item=p.smm.current.items[0],video=f?.mime==='video/mp4',blocked=isRejectedCreative(p);
 return '<article class="creative-tile">'+(video?'<video controls playsinline preload="metadata" data-creative-audio src="'+h(f.url)+'" aria-label="'+h(p.title)+'"></video>':'<img loading="lazy" src="'+h(f?.url)+'" alt="'+h(p.title)+'">')+
 '<h4>'+h(item?.title||p.title)+'</h4><p>'+ (blocked?'Не принято · архив':h(p.smm.status==='OWNER_APPROVAL'?'Ожидает вашего решения':p.smm.status==='DRAFT'?'Подготовлено':p.smm.status))+'</p>'+
 (blocked?'<p class="creative-status creative-block">'+h(REJECTION_REASON)+'</p>':'')+
 '<button class="secondary" data-fullscreen-package="'+h(p.id)+'" data-fullscreen-item="'+h(item?.id)+'">Открыть крупно'+(video?' · со звуком':' · '+item?.fileIds?.length+' кадра')+'</button>'+
 (blocked?'':'<button data-creative-review>Центр согласования</button>')+'</article>';
}).join('')+'</div>':'<p class="creative-status">В рабочей медиатеке этого раздела пока нет переданных материалов.</p>'}
export function renderCreativeStudio(data,manual){
 current=data;const packages=(data.production?.packages||[]).filter(p=>!p.smm.testOnly&&!p.smm.archivedAt);
 const blocked=packages.filter(isRejectedCreative),showcase=packages.filter(p=>isShowcase(p)&&!isRejectedCreative(p)),lab=packages.filter(p=>isLab(p)&&!isRejectedCreative(p)),groups=creativeGroups(packages.filter(p=>!isRejectedCreative(p)&&!isShowcase(p)&&!isLab(p))),accepted=groups.creative741.filter(p=>p.smm.current.items.some(i=>i.type==='CAROUSEL')),oldReel=groups.creative741.filter(p=>p.smm.current.items.some(i=>i.type==='REEL'));
 return `<div class="page-intro"><span class="eyebrow">MAKSTER ATELIER · STUDIO</span><h2>Свет. Материал. Характер.</h2><p>Художественная работа с реальными проектами. Публикации выключены.</p></div>
 <section class="creative-lane"><h3>AI Photo Studio</h3><p>Только реальные проекты, оригиналы и сравнения. Добавленные свет и декор обозначаются как AI styling.</p>${tiles(accepted)}</section>
 <section class="creative-lane"><h3>MAKSTER SHOWCASE</h3><p>Light Luxury · рекламные карусели и Reels, крупные фотографии, чешские титры, музыка без озвучки.</p>${tiles(showcase)}${oldReel.length?`<details class="card creative-manual"><summary>Рекламные образцы 7.4.1 · ${oldReel.length}</summary><div class="card-body">${tiles(oldReel)}</div></details>`:''}</section>
 <section class="creative-lane"><h3>MAKSTER LAB</h3><p>Образовательные ролики — только после проверки фактов и качества визуализации. Нет обязательной квоты.</p>${tiles(lab)}<details class="card creative-manual"><summary>Темы и требования</summary><div class="card-body"><p>${LAB_TOPICS.map(h).join(' · ')}</p><p>Реалистичные 3D-разрезы, макро фурнитуры, реальные материалы. Тема без убедительной визуализации откладывается.</p></div></details></section>
 <details class="card creative-manual"><summary>Не принятые образцы · ${blocked.length}</summary><div class="card-body"><p class="creative-status creative-block">${h(REJECTION_REASON)}</p>${tiles(blocked)}</div></details>
 <details class="card creative-manual"><summary>Предыдущая серия 7.4 · ${groups.creative74.length}</summary><div class="card-body">${tiles(groups.creative74)}</div></details>
 <section class="card"><h3>Art Direction</h3><div class="card-body"><label>Серия<select id="creativeSeries742"><option value="photo">AI Photo Studio</option><option value="showcase">MAKSTER SHOWCASE</option><option value="lab">MAKSTER LAB</option></select></label><label>Направление задания<select id="creativeDirection74">${DIRECTIONS.map(d=>`<option value="${d.id}">${h(d.name)}</option>`).join('')}</select></label><label id="creativeLabTopic742" hidden>Тема LAB<select id="creativeTopic742">${LAB_TOPICS.map(t=>`<option>${h(t)}</option>`).join('')}</select></label><p>Светлые кремовые, песочные и древесные тона, графит и приглушённое золото. Не изменять конструкцию и пропорции мебели.</p><button id="creativeBrief74">Передать задание исполнителю</button></div></section>
 <section class="card"><h3>Sound Studio</h3><div class="card-body"><p>Озвучка Piper исключена. До выбора естественного чешского голоса — оригинальная музыка и титры. Коммерческие права и источник музыки обязательны.</p><p>Новые подписки и платные API: OFF. Генеративная обработка выполняется доступным внешним исполнителем, не встроенным сервисом.</p></div></section>
 <section class="card"><h3>Передача готовых материалов</h3><div class="card-body"><p>Приёмник сохраняет версии и историю без публикации или утверждения. Непринятый LAB — только черновой архив.</p><a href="/creative-transfer.html">Открыть защищённый приёмник пакетов</a></div></section>
 <details class="card creative-manual"><summary>Дополнительно · ручной редактор</summary>${manual}</details>`;
}
async function post(path,body,key=crypto.randomUUID()){const r=await fetch('/api/v1/smm/production/'+path,{method:'POST',headers:{'content-type':'application/json','x-makster-smm':'1','idempotency-key':key},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error||'CREATIVE_REQUEST_FAILED');return d;}
let busy=false;
document.addEventListener('change',e=>{if(e.target.id==='creativeSeries742')document.getElementById('creativeLabTopic742').hidden=e.target.value!=='lab'});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-creative-review'))return window.MaksterOffice.open('production-approval');if(b.id!=='creativeBrief74'||busy)return;busy=true;b.disabled=true;try{
 const direction=document.getElementById('creativeDirection74').value,series=document.getElementById('creativeSeries742').value,topic=document.getElementById('creativeTopic742').value,brief=series==='lab'?null:creativeBrief({direction,media:current.media});
 const request=series==='lab'?`MAKSTER LAB: ${topic}. Проверить первичные источники; реалистичные 3D/макро/сравнение, без квоты. Если качество недостаточно, отложить.`:series==='photo'?`AI PHOTO: проект ${brief.projectId}; фото ${brief.sourcePhotoIds.join(', ')}; направление ${direction}. Карусель и сравнение с оригиналами.`:`SHOWCASE: проект ${brief.projectId}; фото ${brief.sourcePhotoIds.join(', ')}; направление ${direction}. Reel 15–30 сек и художественная карусель при достойном качестве.`;
 await post('action',{kind:'brief',goal:`Creative 7.4.2 / Light Luxury. ${request} Сохранять оригинал, геометрию, маркировку. Piper и плоские схемы запрещены. До Owner QA не назначать календарь и не публиковать. Платные API OFF.`});
 window.MaksterOffice.notify('✓ Задание сохранено. Исполнитель должен принять его; платные API выключены.');
 }catch(err){window.MaksterOffice.notify(err.message)}finally{busy=false;b.disabled=false}
});
