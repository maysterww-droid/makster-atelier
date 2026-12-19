"""Deterministic production renderer. Art direction/text by external Codex; no AI API.
Reads actual MAKSTER site derivatives without modifying originals. Produces 3 carousel
slides + 3 standalone Stories and a self-contained manifest package for one import.
"""
from PIL import Image,ImageDraw,ImageFont,ImageOps
from pathlib import Path
import hashlib,base64,json,textwrap,argparse
ap=argparse.ArgumentParser();ap.add_argument('--repo',required=True);ap.add_argument('--output',required=True);ap.add_argument('--large-detail',action='store_true');a=ap.parse_args();repo=Path(a.repo);out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
W=1080;BG='#101a21';GOLD='#d8b772';WHITE='#f6f0e5';MUTED='#b4c3c4'
fonts='/usr/share/fonts/truetype/dejavu/'
def font(n,serif=False,bold=False):return ImageFont.truetype(fonts+('DejaVuSerif' if serif else 'DejaVuSans')+('-Bold' if bold else '')+'.ttf',n)
paths=['kitchen-oak-light-cover.webp','kitchen-oak-light-wide.webp','kitchen-oak-light-detail.webp'];sources=[Image.open(repo/'public/media/projects'/p).convert('RGB') for p in paths];ids=['MK-KITCHEN-OAK-LIGHT-01','MK-KITCHEN-OAK-LIGHT-02','MK-KITCHEN-OAK-LIGHT-03'];logo=Image.open(repo/'public/media/monogram.webp').convert('RGB')
files=[]
def base(height,label):
 im=Image.new('RGB',(W,height),BG);d=ImageDraw.Draw(im);d.line((58,72,1020,72),fill=GOLD,width=2);d.text((60,95),label.upper(),font=font(23,bold=True),fill=GOLD);return im,d
def txt(d,xy,s,n=40,color=WHITE,width=850,serif=False,spacing=15):
 f=font(n,serif);x,y=xy
 for para in s.split('\n'):
  line=''
  for word in para.split():
   t=(line+' '+word).strip()
   if d.textlength(t,font=f)>width and line:d.text((x,y),line,font=f,fill=color);y+=n+spacing;line=word
   else:line=t
  if line:d.text((x,y),line,font=f,fill=color);y+=n+spacing
 return y

def pic(im,source,box,crop=None):
 src=sources[source];src=src.crop(crop) if crop else src;im.paste(ImageOps.fit(src,(box[2]-box[0],box[3]-box[1]),method=Image.Resampling.LANCZOS),box[:2])
def footer(im,d,n,height):
 im.paste(ImageOps.fit(logo,(72,72)),(60,height-112));d.text((153,height-104),'MAKSTER ATELIER',font=font(24,bold=True),fill=GOLD);d.text((153,height-66),'Nábytek na míru · Praha',font=font(21),fill=MUTED);d.text((965,height-93),n,font=font(28),fill=GOLD)
def save(im,name,pids,ops):
 p=out/(name+'.jpg');im.save(p,quality=88,optimize=True);b=p.read_bytes();files.append({'id':name,'mime':'image/jpeg','sha256':hashlib.sha256(b).hexdigest(),'width':im.width,'height':im.height,'sourcePhotoIds':pids,'classification':'PROGRAMMATIC_COMPOSITION','operations':ops,'alt':name.replace('-',' '),'base64':base64.b64encode(b).decode()})
# Editorial cover: one large hero plus a genuinely different detailed inset.
im,d=base(1350,'Realizace MAKSTER / 01');txt(d,(60,145),'Světlo. Klid.\nVaše kuchyně.',76,serif=True,spacing=7)
pic(im,0,(60,355,1020,1135));pic(im,2,(706,800,986,1090));d.rectangle((700,794,992,1096),outline=GOLD,width=5);d.rectangle((60,1050,650,1135),fill=BG);txt(d,(82,1065),'Skutečný projekt, vlastní charakter.',27,width=550);footer(im,d,'01',1350);save(im,'carousel-emotion',[ids[0],ids[2]],['CROP','EDITORIAL_LAYOUT','DETAIL_INSET','TYPOGRAPHY','BRAND_LOGO'])
# Material / lighting proof: real close-up crop, labelled without invented specs.
im,d=base(1350,'Nábytek pod lupou / 02');txt(d,(60,150),'Velký rozdíl\nv malých detailech.',64,serif=True,spacing=6)
s=sources[2];sw,sh=s.size;crop=(0,int(sh*.38),int(sw*.65),int(sh*.73))
if a.large_detail:
 pic(im,2,(60,335,1020,840),crop);pic(im,1,(60,870,490,1100));pic(im,2,(520,870,1020,1100));d.rectangle((60,335,1020,840),outline=GOLD,width=4)
else:
 pic(im,1,(60,335,490,1035));pic(im,2,(520,335,1020,820));pic(im,2,(520,850,1020,1100),crop)
d.line((680,750,970,750),fill=GOLD,width=4);d.ellipse((668,738,692,762),fill=GOLD)
if a.large_detail:
 txt(d,(60,1140),'Skutečný detail. Bez změny konstrukce.',28,width=940)
else:
 d.rectangle((538,1085,1000,1140),fill=BG);txt(d,(542,1100),'Zvětšený skutečný detail',25,width=450);txt(d,(60,1060),'Matná čela.\nDubový dekor.\nIntegrované světlo.',27,width=420,spacing=8)
footer(im,d,'02',1350);save(im,'carousel-detail',ids,['CROP','REAL_DETAIL_MAGNIFICATION','COLLAGE','POINTER','TYPOGRAPHY','BRAND_LOGO'])
# Educational slide: a practical checklist, never false project dimensions.
im,d=base(1350,'MAKSTER LAB / 03');txt(d,(60,150),'Než řeknete:\n„To je moje kuchyně.“',61,serif=True,spacing=7);pic(im,0,(710,350,1020,1090))
for j,(title,body) in enumerate([('01 / Prostor','Ověřte rozměry a návaznosti v místnosti.'),('02 / Povrch','Barvu i dekor porovnejte na skutečném vzorku.'),('03 / Světlo','Prohlédněte pracovní plochu při denním i večerním světle.')]):
 y=370+j*235;d.line((60,y-15,660,y-15),fill=GOLD,width=2);txt(d,(60,y),title,32,color=GOLD,width=600);txt(d,(60,y+62),body,31,width=590,spacing=12)
txt(d,(60,1125),'Probereme váš prostor, ne jen obrázek.',29,width=940);footer(im,d,'03',1350);save(im,'carousel-guide',[ids[0]],['CROP','EDUCATIONAL_INFOGRAPHIC','TYPOGRAPHY','BRAND_LOGO'])
# Independent Stories, each has its own intent and content.
im,d=base(1920,'Inspirace / skutečný projekt');txt(d,(60,170),'Kuchyně,\nve které chcete být.',70,serif=True);pic(im,0,(60,410,1020,1510));d.rectangle((60,1430,1020,1540),fill=BG);txt(d,(90,1460),'Světlá kuchyň s dubovým dekorem',34,width=880);txt(d,(60,1600),'Plánujete vlastní?\nNapište MAKSTER. Odkaz v profilu.',37,width=940);footer(im,d,'S1',1920);save(im,'story-inspiration',[ids[0]],['CROP','EDITORIAL_LAYOUT','TYPOGRAPHY','BRAND_LOGO'])
im,d=base(1920,'Detail / MAKSTER LAB');txt(d,(60,170),'Podívejte se\nzblízka.',82,serif=True);pic(im,2,(60,425,1020,1170));pic(im,2,(60,1200,1020,1500),crop);d.rectangle((60,1200,1020,1500),outline=GOLD,width=4);txt(d,(60,1560),'Příjemné světlo.\nDetail, který stojí za pozornost.',37,width=940);footer(im,d,'S2',1920);save(im,'story-detail',[ids[2]],['REAL_DETAIL_MAGNIFICATION','COLLAGE','TYPOGRAPHY','BRAND_LOGO'])
im,d=base(1920,'Rada / před objednávkou');txt(d,(60,170),'Vyberte dekor.\nOvěřte vzorek.',77,serif=True);pic(im,1,(60,440,1020,1230))
for j,t in enumerate(['Porovnejte povrch naživo.','Zkontrolujte jej při jiném světle.','Rozhodujte podle svého prostoru.']):
 y=1305+j*108;d.ellipse((60,y+10,84,y+34),fill=GOLD);txt(d,(115,y),t,33,width=900)
txt(d,(60,1660),'Napište nám. Odkaz v profilu.',34);footer(im,d,'S3',1920);save(im,'story-advice',[ids[1]],['CROP','EDUCATIONAL_CHECKLIST','TYPOGRAPHY','BRAND_LOGO'])
cs='Světlá kuchyň, dubový dekor a integrované světlo — skutečný projekt MAKSTER ATELIER. V karuselu ukazujeme celek, zvětšený skutečný detail a tři věci, které si ověřit před objednávkou.\n\nPlánujete nábytek na míru v Praze? Napište MAKSTER a probereme váš prostor.'
items=[{'id':'kitchen-carousel','title':'Světlá kuchyň: celek, detail a praktický průvodce','type':'CAROUSEL','fileIds':[f['id'] for f in files[:3]],'channels':['instagram','facebook'],'plannedAt':'2026-12-21T09:00:00Z','captions':{'instagram':cs+'\n\nOdkaz na web v profilu. #MAKSTER #KuchyneNaMiru #Praha','facebook':cs+'\n\nhttps://www.maksteratelier.com/'}}]
for f,date,t in zip(files[3:],['2026-12-22','2026-12-24','2026-12-29'],['Inspirace: vaše nová kuchyně','Detail: integrované světlo','Rada: ověřte si dekor na vzorku']):
 items.append({'id':f['id'],'title':t,'type':'STORY','fileIds':[f['id']],'channels':['instagram','facebook'],'plannedAt':date+'T09:00:00Z','captions':{'instagram':t+'. Napište MAKSTER. Odkaz v profilu.','facebook':t+'. Napište MAKSTER. https://www.maksteratelier.com/'}})
from datetime import date,timedelta
plan=[]
themes=['Kuchyně: celek a skutečné detaily','Jak porovnávat povrchy','Skutečný detail osvětlení','Vzorek vs. fotografie','Co ověřit před objednávkou','Světlo na pracovní ploše','Dekor ve vlastním prostoru','Jak připravit zadání kuchyně','Údržba: co ověřit u výrobce','Inspirace pro světlý interiér','Kontrolní seznam před schůzkou','Proč porovnávat vzorky','Organizace pracovního prostoru','Otázky k cenové nabídce']
for n in range(14):
 day=date(2026,12,19)+timedelta(days=n);types=['PHOTO'] if day.weekday() in [0,2,4] else ['REEL','STORY'] if day.weekday() in [1,3] else []
 for typ in types:
  prepared=any(i['plannedAt'].startswith(day.isoformat()) and (i['type']==typ or typ=='PHOTO' and i['type']=='CAROUSEL') for i in items)
  plan.append({'date':day.isoformat(),'type':typ,'topic':themes[len(plan)%len(themes)],'status':'PREPARED' if prepared else 'BLOCKED_VIDEO' if typ=='REEL' else 'PLANNED_NOT_PRODUCED'})
pkg={'schema':'makster.content-package.v1','brandId':'makster-atelier','packageId':'makster72-kitchen-editorial-20261219','title':'Светлая кухня — комплект Codex: 3 слайда + 3 Stories','language':'CS','sourcePhotoIds':ids,'concept':'Три разные редакционные задачи: эмоциональный образ, визуальное доказательство деталей с реальным макрофрагментом, полезный чек-лист. Stories самостоятельные. Мебель и материалы фотографий не изменены.','provenance':{'creator':'Codex · внешний AI-агент','model':'Codex','method':'AI art direction and Czech copy; deterministic Pillow composition; no image-generation API','verifiedFacts':['Реальный проект «Светлая кухня с дубом» из существующего каталога MAKSTER.','Описание каталога CS: Matná čela · dubový dekor · integrované světlo.','Увеличенные фрагменты вырезаны из исходных фотографий; геометрия мебели не менялась.','Образовательные советы — проверочные вопросы, а не неподтверждённые характеристики проекта.']},'items':items,'plan14':plan,'files':files}
(out/'package.makster.json').write_text(json.dumps(pkg,ensure_ascii=False));manifest={**pkg,'files':[{k:v for k,v in f.items() if k!='base64'} for f in files]};(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));(out/'caption-cs.txt').write_text(cs+'\nhttps://www.maksteratelier.com/')
print(json.dumps({'files':len(files),'packageBytes':(out/'package.makster.json').stat().st_size,'planSlots':len(plan)}))
