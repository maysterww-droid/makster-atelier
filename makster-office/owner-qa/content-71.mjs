// Selecting a preview language never translates or modifies the stored bilingual draft.
export function captionForLanguage(text,language){const value=String(text||'');if(!['RU','CS'].includes(language))return null;const ru=value.indexOf('🇷🇺'),cs=value.indexOf('🇨🇿');if(ru<0||cs<0)return null;return(language==='RU'?value.slice(ru+4,cs):value.slice(cs+4)).trim();}
export function moveSlide(ids,id,to){const from=ids.indexOf(id);if(from<0||!Number.isInteger(to)||to<0||to>=ids.length)return [...ids];const next=[...ids];next.splice(from,1);next.splice(to,0,id);return next;}
