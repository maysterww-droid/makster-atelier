// Image generation happens in the active ChatGPT session. This tool only composes
// approved photographic regions, unchanged real details and precise Czech type.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'creative741');
const mag=(...args)=>execFileSync('magick',args,{stdio:'pipe'});
const font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const serif='/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_400Regular.ttf';
const dark='#151b1b',paper='#f2e9db',gold='#b59358';
const out=(s,n)=>`${root}/samples/${s}/slide-${n}.jpg`;
const text=(x,y,s,size=34,color=paper,f=font)=>['-font',f,'-pointsize',String(size),'-fill',color,'-gravity','NorthWest','-annotate',`+${x}+${y}`,s];
const photo=(path,w,h,x,y,gravity='Center')=>['(',path,'-auto-orient','-resize',`${w}x${h}^`,'-gravity',gravity,'-extent',`${w}x${h}`,')','-gravity','NorthWest','-geometry',`+${x}+${y}`,'-composite'];
const logo=['(',resolve('public/media/monogram.webp'),'-resize','54x54',')','-gravity','NorthWest','-geometry','+54+1260','-composite'];
const finish=(p,args)=>mag('-size','1080x1350',`xc:${dark}`,...args,...logo,...text(126,1272,'MAKSTER ATELIER',24,gold),'-sampling-factor','4:4:4','-quality','92',p);
const specs=[
 {slug:'wardrobe',i:0,hero:'wardrobe-day.png',title:'Klasika, která\nzůstává.',label:'DENNÍ SVĚTLO / AI STYLING',detail:'Profil má svůj podpis.',copy:'Tři dveře, rámová čela a skutečný detail římsy. Světlo a dekor na prvním snímku jsou upraveny pomocí AI. Nejde o fotografii nově zařízeného pokoje.'},
 {slug:'kitchen',i:1,hero:'kitchen-left.png',title:'Když se den\nztiší.',label:'VEČERNÍ ATMOSFÉRA / AI VÝŘEZ',detail:'Rytmus čel. Hloubka detailu.',copy:'Skutečná kuchyň MAKSTER ve večerním AI stylingu. Použit je jen levý výřez; přegenerovaná technika byla odmítnuta a není v upraveném záběru. Původní celkový pohled a detail zůstávají fotografické.'},
 {slug:'library',i:2,hero:'library-upper.png',title:'Prostor\npro příběhy.',label:'KNIHOVNA / AI STYLING VÝŘEZU',detail:'Řád, který má charakter.',copy:'Skutečná knihovna MAKSTER. AI doplnila knihy, keramiku a atmosférické světlo do ověřeného horního výřezu. Celý generovaný snímek se změněným schodišťovým prvkem byl odmítnut. Dekor není doložená realizace.'}
];
for(const s of specs){
 mkdirSync(`${root}/samples/${s.slug}`,{recursive:true});
 const src=`${root}/originals/project-${s.i}.webp`,ai=`${root}/processed/${s.hero}`;
 if(s.slug==='library')finish(out(s.slug,1),[...text(54,58,s.label,22,gold),...text(54,150,s.title,99,paper,serif),...photo(ai,1080,620,0,500),...text(54,1150,'Knihy a dekor doplněny pomocí AI.',28)]);
 else finish(out(s.slug,1),[...photo(ai,1080,1110,0,0),'-fill','#151b1be8','-draw','rectangle 0,920 1080,1250',...text(54,949,s.title,72,paper,serif),...text(54,1160,s.label,22,gold)]);
 const compOriginal=s.slug==='library'?`${root}/processed/library-original-upper.png`:s.slug==='kitchen'?`${root}/processed/kitchen-original-left.png`:src;
 if(s.slug==='library')mag(src,'-crop','1536x626+0+106','+repage',compOriginal);
 if(s.slug==='kitchen')mag(src,'-crop','1015x1025+0+0','+repage',compOriginal);
 finish(out(s.slug,2),[...text(54,60,'STEJNÝ PROJEKT / SROVNÁNÍ',24,gold),...text(54,129,'Světlo mění atmosféru.',56,paper,serif),...photo(compOriginal,470,800,54,300),...photo(ai,470,800,556,300),...text(54,1126,'PŮVODNÍ FOTOGRAFIE',22),...text(556,1126,'AI SVĚTLO A DEKOR',22,gold),...text(54,1180,'AI styling není nově dokončená realizace.',25)]);
 finish(out(s.slug,3),[...photo(`${root}/originals/detail-${s.i}.webp`,1080,945,0,0),...text(54,982,s.detail,52,paper,serif),...text(54,1080,'SKUTEČNÝ DETAIL / BEZ GENEROVÁNÍ',23,gold),...text(54,1150,'Nábytek pro váš prostor. Napište nám.',29)]);
 console.log(s.slug,'3 slides rendered');
}
writeFileSync(`${root}/copy.cs.json`,JSON.stringify(specs,null,2));
