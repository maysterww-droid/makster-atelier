// Layout composition only: accepted AI styling and real original photos remain unchanged.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {resolve} from 'node:path';
const [root,out,logo]=process.argv.slice(2).map(p=>resolve(p));
fs.mkdirSync(out,{recursive:true});
const paper='#f6f1e7',ink='#302a22',gold='#785a2c';
const serif='/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_400Regular.ttf',sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const text=(x,y,s,size=32,color=ink,f=sans)=>['-font',f,'-pointsize',String(size),'-fill',color,'-gravity','NorthWest','-annotate',`+${x}+${y}`,s];
const photo=(path,w,h,x,y)=>['(',path,'-auto-orient','-resize',`${w}x${h}`,')','-gravity','NorthWest','-geometry',`+${x}+${y}`,'-composite'];
const src=root+'/originals/project-0.webp',ai=root+'/processed/wardrobe-day.png',detail=root+'/originals/detail-0.webp';
const mark=[...photo(logo,160,100,54,1210),...text(240,1247,'NÁBYTEK NA MÍRU · MAKSTER ATELIER',22,gold)];
function render(name,args){execFileSync('magick',['-size','1080x1350','xc:'+paper,...args,...mark,'-sampling-factor','4:4:4','-quality','90',out+'/'+name],{stdio:'pipe'});}
render('slide-1.jpg',[...photo(ai,970,940,165,44),...text(54,1018,'Klasika, která zůstává.',68,ink,serif),...text(54,1130,'AI SVĚTLO A DEKOR · SKUTEČNÝ PROJEKT',24,gold)]);
render('slide-2.jpg',[...text(54,70,'Světlo mění atmosféru.',63,ink,serif),...text(54,170,'Stejný projekt. Dva pohledy.',30),...photo(src,474,650,54,300),...photo(ai,474,650,552,300),...text(54,1000,'PŮVODNÍ FOTOGRAFIE',23,gold),...text(552,1000,'AI SVĚTLO A DEKOR',23,gold),...text(54,1105,'AI styling není nově dokončená realizace.',29)]);
render('slide-3.jpg',[...photo(detail,535,1020,54,75),...text(625,325,'Detail',70,ink,serif),...text(625,415,'s charakterem.',45,ink,serif),...text(625,570,'Skutečný detail',29),...text(625,615,'bez generování.',29),...text(625,790,'Napište nám.',31,gold)]);
