"""MAKSTER production: explicit Codex editorial plan, real catalog sources, no AI API.
Images are programmatic photographic compositions. Originals stay untouched.
Motion uses FFmpeg (installed separately), H264/1080x1920/30fps with Czech titles.
"""
import argparse,base64,hashlib,json,math,subprocess,textwrap
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageEnhance
ap=argparse.ArgumentParser();ap.add_argument('--repo',required=True);ap.add_argument('--context',required=True);ap.add_argument('--output',required=True);ap.add_argument('--motion',action='store_true');ap.add_argument('--photos-only',action='store_true');ap.add_argument('--motion-only',action='store_true');a=ap.parse_args()
repo=Path(a.repo);out=Path(a.output);out.mkdir(parents=True,exist_ok=True);context=json.loads(Path(a.context).read_text());catalog=context.get('catalog',context.get('media',[]));byid={p['photoId']:p for p in catalog}
GOLD='#c6a363';DARK='#10191d';CREAM='#f1eddf';WHITE='#fffdf7';MUTED='#bfc9c9';W=1080
fonts=Path('/usr/share/fonts/truetype/artifacts');sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';serif=str(fonts/'playfair-display/PlayfairDisplay_400Regular.ttf')
def font(n,style='sans'):return ImageFont.truetype(serif if style=='serif' else bold if style=='bold' else sans,n)
def text(d,xy,string,size=34,color=WHITE,width=920,style='sans',spacing=12):
 words=string.split();lines=[];line='';f=font(size,style)
 for word in words:
  candidate=(line+' '+word).strip()
  if d.textlength(candidate,font=f)>width and line:lines.append(line);line=word
  else:line=candidate
 if line:lines.append(line)
 d.multiline_text(xy,'\n'.join(lines),font=f,fill=color,spacing=spacing);return len(lines)*(size+spacing)
def source(pid):
 p=byid[pid];url=p.get('socialUrl') or '';path=(repo/'public'/urlparse(url).path.lstrip('/')).resolve()
 if not path.is_relative_to((repo/'public').resolve()) or not path.is_file():raise ValueError('Missing permitted site derivative '+pid)
 im=Image.open(path).convert('RGB');im=ImageEnhance.Color(im).enhance(.94);im=ImageEnhance.Contrast(im).enhance(1.035);return im
logo=Image.open(repo/'public/media/monogram.webp').convert('RGB')
def pic(canvas,pid,box,focus=(.5,.5),detail=False):
 im=source(pid)
 if detail:
  sw,sh=im.size;x,y=focus;cw,ch=sw*.64,sh*.56;left=max(0,min(sw-cw,x*sw-cw/2));top=max(0,min(sh-ch,y*sh-ch/2));im=im.crop((left,top,left+cw,top+ch))
 im=ImageOps.fit(im,(box[2]-box[0],box[3]-box[1]),method=Image.Resampling.LANCZOS,centering=focus);canvas.paste(im,box[:2])
def footer(im,n,light=False):
 d=ImageDraw.Draw(im);H=im.height;color=DARK if light else WHITE
 im.paste(ImageOps.fit(logo,(64,64)),(55,H-110));d.text((138,H-103),'MAKSTER ATELIER',font=font(24,'bold'),fill=color);d.text((138,H-67),'Nábytek na míru · Praha',font=font(21),fill=color);d.text((970,H-95),n,font=font(23),fill=GOLD)
def base(H,kicker,light=False):
 im=Image.new('RGB',(1080,H),CREAM if light else DARK);d=ImageDraw.Draw(im);d.line((55,65,1025,65),fill=GOLD,width=2);d.text((55,87),kicker.upper(),font=font(22,'bold'),fill=GOLD);return im,d
plans=[
 {'date':'2026-12-21','slug':'beams','prefix':'MK-KITCHEN-UNDER-BEAMS-','title':'Dům má příběh. Kuchyň do něj patří.','short':'Prostor s charakterem','detail':'Když rozhodují návaznosti','question':'Co si ověřit před návrhem?','points':['Výšku a polohu trámů.','Návaznost pracovní plochy.','Prostor pro každodenní pohyb.'],'copy':'Historické trámy nemusí z interiéru zmizet, aby vznikla současná kuchyň. V tomto skutečném projektu MAKSTER ukazujeme celek i návaznosti, které dávají prostoru jednotný výraz. Při novém zadání si nejprve projděme geometrii místnosti — ne jen barvu dvířek.'},
 {'date':'2026-12-23','slug':'mint','prefix':'MK-MINT-CLASSIC-KITCHEN-','title':'Jemný odstín. Výrazný celek.','short':'Mentolový akcent','detail':'Povrch, světlo, skutečný detail','question':'Vzorek rozhodne lépe než displej.','points':['Prohlédněte odstín ve svém světle.','Porovnejte jej s pracovní deskou.','Ptejte se na konkrétní údržbu.'],'copy':'Mentolový akcent, lakovaná čela, osvětlené vitríny a žulová pracovní deska — charakteristické prvky této realizace MAKSTER. V karuselu se přibližujeme ke skutečným povrchům. Barevnost ale vždy posuzujte také na vzorku v místnosti, kde budete žít.'},
 {'date':'2026-12-25','slug':'ivory','prefix':'MK-IVORY-CLASSIC-KITCHEN-','title':'Klasika, která propojí domov.','short':'Slonová kost a vitráž','detail':'Charakter je v detailech','question':'Jak udržet jednotný výraz?','points':['Sledujte vazbu kuchyně a jídelny.','Vybírejte detaily v kontextu celku.','Nechte dekoru prostor vyniknout.'],'copy':'Kuchyň nemusí končit u poslední skříňky. Tento skutečný interiér MAKSTER propojuje kuchyň a jídelní zónu v odstínu slonové kosti. Řezbářský dekor a vitráže jsou součástí doloženého projektu; detailní záběry ukazují jejich skutečnou podobu.'},
 {'date':'2026-12-28','slug':'walnut','prefix':'MK-GLOSS-WALNUT-KITCHEN-','title':'Ostrůvek jako srdce prostoru.','short':'Ořechový dekor a lesk','detail':'Od celku k místu setkávání','question':'Než si vyberete ostrůvek…','points':['Ověřte průchody kolem něj.','Promyslete způsob jeho využití.','Rozsah vybavení řešte v návrhu.'],'copy':'Ořechový dekor, lesklá čela, ostrůvek a vestavné spotřebiče — skutečná realizace MAKSTER. Namísto univerzálního rozměru ukazujeme řešení konkrétního prostoru. V nové kuchyni je důležité nejdřív určit, jak chcete ostrůvek používat a jak se kolem něj budete pohybovat.'},
 {'date':'2026-12-30','slug':'grey','prefix':'MK-GREY-NEOCLASSICAL-KITCHEN-','title':'Klid šedé. Kouzlo světla.','short':'Šedá neoklasika','detail':'Vitrína mění atmosféru','question':'Povrch si prohlédněte zblízka.','points':['Změňte úhel pohledu.','Porovnejte denní a večerní světlo.','Vnímejte čela i navazující části.'],'copy':'Šedá neoklasická kuchyň ze skutečného portfolia MAKSTER: lakovaná čela, osvětlené vitríny a vestavné spotřebiče. V detailních záběrech vynikne rytmus čel a světlo vitrín. Inspiraci přizpůsobíme vašemu prostoru.'},
 {'date':'2027-01-01','slug':'classic','prefix':'MK-CLASSIC-WALNUT-KITCHEN-','title':'Nový rok. Domov s vlastním rukopisem.','short':'Tmavé dřevo, klasický výraz','detail':'Rám, rytmus, propojení','question':'Dobrý návrh začíná otázkami.','points':['Co má kuchyň každý den zvládnout?','Co potřebujete mít po ruce?','Jaký výraz vám bude blízký i za roky?'],'copy':'Nový rok může začít dobrou otázkou: jak se chceme doma cítit? Skutečná klasická kuchyň MAKSTER s tmavými dřevěnými dvířky, prosklenými vitrínami a stolovým ostrůvkem nabízí jednu z možností. Nejde o univerzální recept — řešení vzniká podle konkrétního domova.'}
]
reels=[
 {'date':'2026-12-22','slug':'worktop','project':1,'title':'Pracovní deska: tři otázky před výběrem.','chapters':[('Nejdřív materiál.','V této realizaci: žulová pracovní deska.'),('Prohlédněte návaznosti.','Spáry, hrany a spojení posuzujte v konkrétním návrhu.'),('Ptejte se na péči.','Vyžádejte si návod výrobce pro přesný typ povrchu.'),('Vyberme řešení pro vás.','Napište MAKSTER. Nábytek na míru v Praze.')],'copy':'Pracovní deska není jen odstín na malé fotografii. V tomto MAKSTER LAB videu vycházíme ze skutečné kuchyně se žulovou pracovní deskou a ukazujeme tři otázky pro vaše zadání. Konkrétní vlastnosti a péči vždy ověřujte pro vybraný výrobek u jeho výrobce.'},
 {'date':'2026-12-24','slug':'fronts','project':4,'title':'Fasáda není jen barva.','chapters':[('Stejný odstín. Jiné světlo.','Vzorek si prohlédněte ve dne i večer.'),('Změňte úhel pohledu.','Vnímejte odlesk a povrch — nejen barvu.'),('Přibližte se k detailu.','Zkontrolujte hrany a návaznosti v návrhu.'),('Vaše kuchyň. Vaše volba.','Napište MAKSTER. Společně projdeme možnosti.')],'copy':'Jak vybírat vzhled kuchyňských čel? Podívejte se na vzorek v různém světle, z více úhlů a ve vazbě na ostatní části interiéru. Ukázky pocházejí ze skutečné šedé kuchyně MAKSTER s lakovanými čely. Řešení přizpůsobíme vašemu prostoru.'},
 {'date':'2026-12-29','slug':'cost','project':3,'title':'Proč nemá každá kuchyň stejnou cenu?','chapters':[('Rozměry a členění.','Porovnávejte nabídky se stejným zadáním.'),('Povrchy a detaily.','Ujasněte si, co přesně je součástí návrhu.'),('Vybavení a rozsah práce.','Ptejte se, co cena zahrnuje — a co ne.'),('Začněme konkrétním prostorem.','Napište MAKSTER. Probereme vaše zadání.')],'copy':'Samotná fotografie ani délka linky nestačí k porovnání dvou cen. U nabídky si sjednoťte rozměry, členění, zvolené povrchy, vybavení a rozsah realizace. Vizuální příklad: skutečná kuchyň MAKSTER s ořechovým dekorem a ostrůvkem. Konkrétní řešení a nabídku připravíme podle vašeho prostoru.'},
 {'date':'2026-12-31','slug':'function','project':0,'title':'Krásná kuchyň musí také fungovat.','chapters':[('Začněte místností.','Zaměřte výšky, rohy a skutečné překážky.'),('Ověřte návaznosti.','Projďte otevírání a místa, kde se části potkávají.'),('Myslete na běžný den.','Promyslete pracovní plochu a pohyb v prostoru.'),('Návrh pro váš způsob života.','Napište MAKSTER. Praha a okolí.')],'copy':'Dobrý vzhled a promyšlené používání patří k sobě. Na skutečné kuchyni pod historickými trámy připomínáme kontrolu prostoru, návazností a každodenního pohybu. Grafické ukazatele jsou ilustrační kontrolní body, nikoli výrobní výkres nebo tvrzení o neověřeném mechanismu.'}
]
for p in plans:p['ids']=[x['photoId'] for x in catalog if x['type']=='REAL' and x['photoId'].startswith(p['prefix'])][:3]
plans[2]['ids']=['MK-IVORY-CLASSIC-KITCHEN-01','MK-IVORY-CLASSIC-KITCHEN-02','MK-IVORY-CLASSIC-KITCHEN-05']
plans[3]['ids']=['MK-GLOSS-WALNUT-KITCHEN-02','MK-GLOSS-WALNUT-KITCHEN-05','MK-GLOSS-WALNUT-KITCHEN-06']
files=[]
def save(im,path,ids,ops):
 im.save(path,quality=91,optimize=True,subsampling=0);b=path.read_bytes();return {'id':path.stem,'mime':'image/jpeg','sha256':hashlib.sha256(b).hexdigest(),'width':im.width,'height':im.height,'sourcePhotoIds':ids,'classification':'PROGRAMMATIC_COMPOSITION','operations':ops,'alt':'Fotografie skutečného projektu MAKSTER · redakční kompozice','base64':base64.b64encode(b).decode()}
def item(fid,title,typ,date,copy):return {'id':fid,'title':title,'type':typ,'fileIds':[],'channels':['instagram','facebook'],'plannedAt':date+'T09:00:00Z','captions':{'instagram':copy+'\n\nPlánujete nábytek na míru? Napište MAKSTER. Odkaz na web v profilu. #MAKSTER #NabytekNaMiru #Praha','facebook':copy+'\n\nPlánujete nábytek na míru? Napište MAKSTER a probereme vaše zadání. https://www.maksteratelier.com/'}}
def package(p,fs,items):
 ids=list(dict.fromkeys(pid for f in fs for pid in f['sourcePhotoIds']));r={'schema':'makster.content-package.v1','brandId':'makster-atelier','packageId':'makster722-'+p['slug']+'-'+p['date'],'title':p['title'],'language':'CS','sourcePhotoIds':ids,'concept':'Рабочий контент на согласование. Реальные фотографии MAKSTER, разные редакционные композиции, натуральная цветокоррекция и увеличенные реальные фрагменты. Геометрия и материалы мебели не изменены.','provenance':{'creator':'Codex · MAKSTER marketing executor','model':'Codex','method':'External Codex editorial work; local Pillow/FFmpeg; no paid or generative AI API','verifiedFacts':[byid[ids[0]].get('descriptionCs',''),'Photo IDs and rights: existing MAKSTER catalog.','Originals unchanged; image details are real crops.','Publication history reviewed as dated Office snapshot, not LIVE.']},'items':items,'files':fs};folder=out/p['slug'];folder.mkdir(exist_ok=True);(folder/'package.makster.json').write_text(json.dumps(r,ensure_ascii=False));(folder/'manifest.json').write_text(json.dumps({**r,'files':[{k:v for k,v in f.items() if k!='base64'} for f in fs]},ensure_ascii=False,indent=2));return r
for idx,p in ([] if a.motion_only else enumerate(plans)):
 folder=out/p['slug'];folder.mkdir(exist_ok=True);ids=p['ids'];light=idx%2==1;color=DARK if light else WHITE
 im,d=base(1350,'Realizace / '+p['short'],light)
 if idx%3==0:
  pic(im,ids[0],(0,170,1080,1000));d=ImageDraw.Draw(im);text(d,(55,1030),p['title'],67,color,width=970,style='serif',spacing=5)
 elif idx%3==1:
  text(d,(55,155),p['title'],78,color,width=900,style='serif',spacing=4);pic(im,ids[0],(55,395,1025,1160));pic(im,ids[2],(735,850,1025,1160),detail=True);d=ImageDraw.Draw(im);d.rectangle((730,845,1030,1165),outline=GOLD,width=5)
 else:
  pic(im,ids[0],(0,150,700,1160));pic(im,ids[1],(720,440,1080,1160),detail=True);text(d,(738,165),p['short'],46,color,width=295,style='serif');d.rectangle((40,895,665,1135),fill=CREAM if light else DARK);text(d,(65,920),p['title'],57,color,width=575,style='serif',spacing=4)
 footer(im,'01',light);fs=[save(im,folder/'slide-01.jpg',([ids[0]] if idx%3==0 else [ids[0],ids[2]] if idx%3==1 else ids[:2]),['COLOR_GRADE','EDITORIAL_LAYOUT','TYPE','LOGO'])]
 im,d=base(1350,'Pod lupou / '+p['short'],not light);color2=WHITE if light else DARK;text(d,(55,150),p['detail'],70,color2,style='serif',spacing=5)
 pic(im,ids[2],(55,365,1025,925),focus=(.5,.52),detail=True);pic(im,ids[1],(55,955,410,1160));d=ImageDraw.Draw(im);d.line((465,995,980,995),fill=GOLD,width=3);d.ellipse((450,980,480,1010),fill=GOLD);text(d,(465,1030),'Skutečný detail z fotografie našeho projektu.',32,color2,width=520);footer(im,'02',not light);fs.append(save(im,folder/'slide-02.jpg',ids,['COLOR_GRADE','REAL_DETAIL_MAGNIFICATION','COLLAGE','GRAPHIC_POINTER','TYPE','LOGO']))
 im,d=base(1350,'MAKSTER / Průvodce výběrem',light);text(d,(55,145),p['question'],66,color,width=940,style='serif',spacing=4);pic(im,ids[1],(735,440,1025,1150));
 for n,point in enumerate(p['points']):
  y=425+n*235;d.line((55,y-15,665,y-15),fill=GOLD,width=2);d.text((55,y+8),'0'+str(n+1),font=font(38,'serif'),fill=GOLD);text(d,(150,y+10),point,36,color,width=505)
 footer(im,'03',light);fs.append(save(im,folder/'slide-03.jpg',ids[1:2],['COLOR_GRADE','EDUCATIONAL_LAYOUT','TYPE','LOGO']))
 it=item(p['slug']+'-carousel',p['title'],'CAROUSEL',p['date'],p['copy']);it['fileIds']=[f['id'] for f in fs];package(p,fs,[it]);print('CAROUSEL '+p['date']+' '+p['slug'],flush=True)
for r in ([] if a.photos_only else reels):
 p=plans[r['project']];ids=p['ids'];folder=out/r['slug'];folder.mkdir(exist_ok=True);fs=[];items=[]
 for n in range(3):
  im,d=base(1920,'MAKSTER LAB / '+['Inspirace','Detail','Otázka pro vás'][n]);text(d,(60,165),r['chapters'][n][0],85,width=950,style='serif',spacing=8);pic(im,ids[n],(60,490,1020,1390),detail=n==1);d=ImageDraw.Draw(im);text(d,(60,1450),r['chapters'][n][1],43,width=950,spacing=13);text(d,(60,1670),'Napište MAKSTER · Praha',31,color=GOLD);footer(im,'S'+str(n+1));f=save(im,folder/('story-'+str(n+1)+'.jpg'),[ids[n]],['COLOR_GRADE','REAL_DETAIL_MAGNIFICATION' if n==1 else 'CROP','EDITORIAL_LAYOUT','TYPE','LOGO']);fs.append(f)
 it=item(r['slug']+'-stories',r['title']+' · Stories','STORY',r['date'],r['copy']); # schema supports one Story per item, grouped by the package
 for n,f in enumerate(fs):
  st=item(r['slug']+'-story-'+str(n+1),r['chapters'][n][0],'STORY',r['date'],r['chapters'][n][1]);st['fileIds']=[f['id']];items.append(st)
 if a.motion:
  # Render each photo scene independently; text overlay remains separate from camera motion.
  segments=[]
  for n,(title,body) in enumerate(r['chapters']):
   bg=Image.new('RGB',(1080,1920),DARK);pic(bg,ids[n%3],(0,130,1080,1380),detail=n==1);bgpath=folder/('motion-photo-'+str(n)+'.jpg');bg.save(bgpath,quality=94)
   over=Image.new('RGBA',(1080,1920),(0,0,0,0));od=ImageDraw.Draw(over);od.rectangle((0,1320,1080,1920),fill=DARK);od.rectangle((0,0,1080,145),fill=DARK);od.text((60,65),'MAKSTER LAB / '+str(n+1).zfill(2),font=font(27,'bold'),fill=GOLD);text(od,(60,1355),title,63,width=950,style='serif',spacing=4);text(od,(60,1540),body,36,width=950,spacing=9);
   for k,label in enumerate(['PROSTOR','DETAIL','VAŠE VOLBA']):
    x=60+k*330;od.rounded_rectangle((x,1730,x+285,1775),radius=12,outline=GOLD,width=2);od.text((x+15,1741),label,font=font(18,'bold'),fill=GOLD)
    if k<2:od.line((x+290,1752,x+325,1752),fill=GOLD,width=2);od.polygon([(x+325,1752),(x+317,1747),(x+317,1757)],fill=GOLD)
   over.paste(ImageOps.fit(logo,(64,64)),(60,1810));od.text((148,1812),'MAKSTER ATELIER',font=font(26,'bold'),fill=GOLD);od.text((148,1855),'Nábytek na míru · Praha',font=font(23),fill=WHITE);ovpath=folder/('motion-overlay-'+str(n)+'.png');over.save(ovpath)
   seg=folder/('segment-'+str(n)+'.mp4');vf="[0:v]scale=1296:2304,zoompan=z='1.01+on*0.00015':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=195:s=1080x1920:fps=30,format=yuv420p[photo];[photo][1:v]overlay=x=0:y='max(0,22-44*t)':shortest=1,fade=t=in:st=0:d=0.25,fade=t=out:st=6.25:d=0.25[v]"
   subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(bgpath),'-loop','1','-framerate','30','-i',str(ovpath),'-filter_complex_threads','1','-filter_complex',vf,'-map','[v]','-t','6.5','-an','-c:v','libx264','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-threads','2',str(seg)],check=True);segments.append(seg)
  concat=folder/'segments.txt';concat.write_text(''.join("file '"+p.name+"'\n" for p in segments));video=folder/'reel.mp4';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(concat),'-c','copy','-movflags','+faststart',str(video)],check=True)
  probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]));vs=next(v for v in probe['streams'] if v['codec_type']=='video');duration=float(probe['format']['duration']);assert (vs['width'],vs['height'])==(1080,1920) and vs['r_frame_rate']=='30/1' and 20<=duration<=40;b=video.read_bytes();fs.insert(0,{'id':'reel','mime':'video/mp4','sha256':hashlib.sha256(b).hexdigest(),'width':1080,'height':1920,'durationSeconds':duration,'sourcePhotoIds':ids,'classification':'PROGRAMMATIC_COMPOSITION','operations':['COLOR_GRADE','CAMERA_ZOOM','PAN','ANIMATED_CZECH_TITLES','TRANSITIONS','BRAND_LOGO','NO_SYNTHETIC_VOICE'],'alt':r['title'],'base64':base64.b64encode(b).decode()});it=item(r['slug']+'-reel',r['title'],'REEL',r['date'],r['copy']);it['fileIds']=['reel'];items.insert(0,it);(folder/'ffprobe.json').write_text(json.dumps(probe,indent=2));print('MP4 '+r['date']+' '+str(len(b))+' bytes',flush=True)
 package(r,fs,items)
(out/'production-plan.json').write_text(json.dumps({'period':['2026-12-19','2027-01-01'],'timezone':'Europe/Prague','paidCalls':0,'publishing':'OFF','carousels':[{k:v for k,v in p.items() if k!='points'} for p in plans],'reels':reels},ensure_ascii=False,indent=2))
