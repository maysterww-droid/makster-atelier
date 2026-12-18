// Reordering preserves photo identity and never mutates the saved draft.
export function moveSlide(ids,id,to){const from=ids.indexOf(id);if(from<0||!Number.isInteger(to)||to<0||to>=ids.length)return [...ids];const next=[...ids];next.splice(from,1);next.splice(to,0,id);return next;}
