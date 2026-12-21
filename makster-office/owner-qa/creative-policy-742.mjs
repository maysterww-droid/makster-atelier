// Owner QA 7.4.2: retain rejected material as evidence; never approve or queue it.
// No change to historical approval decisions or files.
export const LEGACY_74_LAB_RECORD_ID='90bd9ea4-4135-4c72-ac17-bcf30e194885';
export const LEGACY_LAB_PACKAGE_ID='creative741-lab';
export const LEGACY_LAB_RECORD_ID='2ae5d5f5-4bb0-4c56-a58b-60c0894500de';
export const LEGACY_SHOWCASE_PACKAGE_ID='creative742-showcase';
export const LEGACY_SHOWCASE_RECORD_ID='2c674f7f-9cf4-4388-a04b-099e69ca03ac';
export const REJECTION_REASON='Не принято владельцем: прежняя озвучка Piper и плоская схема. Только история; нужен новый выпуск и отдельное согласование.';
export const isRejectedCreative=p=>p?.id===LEGACY_74_LAB_RECORD_ID||p?.id===LEGACY_SHOWCASE_RECORD_ID||p?.packageId===LEGACY_SHOWCASE_PACKAGE_ID||p?.id===LEGACY_LAB_RECORD_ID||p?.packageId===LEGACY_LAB_PACKAGE_ID||
 (p?.smm?.current?.files||p?.files||[]).some(f=>f.operations?.includes('LOCAL_CZECH_PIPER')&&f.operations?.includes('ORIGINAL_ANIMATED_SCHEMATIC'));
export const isShowcase=p=>/^CREATIVE74[23]\s*\/\s*SHOWCASE\b/.test(p?.smm?.current?.provenance?.method||p?.provenance?.method||'');
export const isLab=p=>/^CREATIVE74[23]\s*\/\s*LAB\b/.test(p?.smm?.current?.provenance?.method||p?.provenance?.method||'');
export const blockedApprovalRequest=(path,body={})=>{
 if(path==='/production/action'&&['submit','review','approve'].includes(body.kind))return (Array.isArray(body.packageIds)?body.packageIds:[body.packageId]).some(id=>[LEGACY_LAB_RECORD_ID,LEGACY_SHOWCASE_RECORD_ID,LEGACY_74_LAB_RECORD_ID].includes(id));
 if(path.startsWith('/meta/')&&[LEGACY_LAB_RECORD_ID,LEGACY_SHOWCASE_RECORD_ID,LEGACY_74_LAB_RECORD_ID].includes(body.packageId))return true;
 return false;
};

export const rejectionReason=p=>p?.id===LEGACY_SHOWCASE_RECORD_ID||p?.packageId===LEGACY_SHOWCASE_PACKAGE_ID?'Музыка не принята владельцем. Новый монтаж и согласование обязательны.':REJECTION_REASON;
