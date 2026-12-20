// Collection membership is explicit and must not hide or mutate earlier work.
export function creativeCollection(p){
 const method=p?.smm?.current?.provenance?.method||'';
 if(/^CREATIVE741(?:\s|\/|$)/.test(method))return 'creative741';
 if(/^CREATIVE74(?:\s|\/|$)/.test(method))return 'creative74';
 return 'previous';
}
export function creativeGroups(packages){
 const result={creative741:[],creative74:[],previous:[]};
 for(const p of packages||[])if(!p.smm?.testOnly&&!p.smm?.archivedAt)result[creativeCollection(p)].push(p);
 return result;
}
export function processingLabel(f){
 if(f.classification==='DESIGN_VISUALIZATION')return 'Концептуальная визуализация';
 if(f.classification==='AI_ENHANCED')return f.operations?.includes('AI_REFERENCE_LOW_FREQUENCY_LIGHT')?'Свет по AI-референсу · геометрия исходника':f.operations?.includes('GENERATIVE_STYLING_REGION')?'AI-свет и декор · реальный проект · Owner QA':'AI-обработка';
 return f.classification==='ORIGINAL_DERIVATIVE'?'Реальная фотография · кадрирование':'Программная композиция / схема';
}
