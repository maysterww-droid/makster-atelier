// Stage 7.5.2: preserve each immutable network receipt; never infer complete delivery from one channel.
export function deliveryKey(j){return [j.smm.packageId,j.smm.itemId,j.smm.version].join(':')}
export function deliveryState(job,jobs,packages){
 const key=deliveryKey(job),p=packages.find(x=>x.id===job.smm.packageId),c=p&&(p.smm.version===job.smm.version?p.smm.current:p.smm.history?.find(v=>v.version===job.smm.version)?.current),item=c?.items?.find(i=>i.id===job.smm.itemId);
 const related=jobs.filter(j=>deliveryKey(j)===key),required=[...new Set((item?.channels||related.flatMap(j=>Object.keys(j.smm.networks||{}))).filter(n=>['instagram','facebook'].includes(n)))];
 const networks={};for(const n of required){const records=related.filter(j=>j.smm.networks?.[n]).map(j=>({jobId:j.id,...j.smm.networks[n]})),verified=records.filter(x=>x.status==='PUBLISHED'&&x.externalId&&x.url);networks[n]=verified.length===1?verified[0]:verified.length>1?{status:'RECONCILE_REQUIRED'}:records.at(-1)||{status:'NOT_SCHEDULED'};}
 const count=required.filter(n=>networks[n].status==='PUBLISHED'&&networks[n].externalId&&networks[n].url).length;
 return {key,required,networks,status:required.length&&count===required.length?'PUBLISHED':count?'PARTIALLY_PUBLISHED':Object.values(networks).some(n=>['PUBLISHING','PREPARING','RECONCILE_REQUIRED'].includes(n.status))?'PUBLISHING':Object.values(networks).some(n=>n.status==='FAILED')?'FAILED':'SCHEDULED'};
}
// Deterministic format QA, not a linguistic translation evaluator. Text is preserved byte-for-byte.
export function assertBilingualCaption(c){
 const fail=()=>{throw Object.assign(Error('BILINGUAL_CS_RU_CAPTION_REQUIRED'),{status:422})};
 if(typeof c!=='string'||c.length>2200)fail();
 const lines=c.trim().split(/\r?\n/),attribution=lines.map((l,i)=>({l,i})).filter(x=>/^\s*(Music|Hudba|Музыка)\s*:/iu.test(x.l));
 if(attribution.length>1||attribution.length===1&&(attribution[0].i!==lines.length-1||attribution[0].l.length>450))fail();
 const body=lines.slice(0,attribution[0]?.i??lines.length).join('\n').trim();
 const tags=[...body.matchAll(/#[\p{L}\p{N}_]+/gu)];
 if(!tags.length||new Set(tags.map(x=>x[0].toLowerCase())).size!==tags.length||!/^(?:#[\p{L}\p{N}_]+\s*)+$/u.test(body.slice(tags[0].index)))fail();
 const words=body.slice(0,tags[0].index).replace(/https?:\/\/\S+/g,'');const ru=words.search(/[А-Яа-яЁё]/u);
 if(ru<0||(words.slice(0,ru).match(/\p{Script=Latin}{2,}/gu)||[]).length<4||(words.slice(ru).match(/[А-Яа-яЁё]{2,}/gu)||[]).length<4)fail();
 return c;
}
export function assertItemBilingual(item){for(const n of item.channels||[])if(['instagram','facebook'].includes(n))assertBilingualCaption(item.captions?.[n]);return item;}
