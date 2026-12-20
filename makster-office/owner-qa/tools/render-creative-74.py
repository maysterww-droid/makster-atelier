"""Local Creative 7.4 renderer. Originals immutable; photographic pixels are never synthesized.
AI reference supplies only a 16x16 smooth luminance field. Layout/motion/sound are explicitly
programmatic. Requires Pillow/numpy, ffmpeg; optional local Piper voice is provided as WAV.
"""
import argparse,base64,hashlib,json,math,subprocess,wave
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageFilter
P=argparse.ArgumentParser();P.add_argument('--repo',required=True);P.add_argument('--output',required=True);P.add_argument('--ai-reference');P.add_argument('--voice');P.add_argument('--stills-only',action='store_true');P.add_argument('--motion-only',action='store_true');P.add_argument('--film',choices=['both','advert','lab'],default='both');a=P.parse_args()
R=Path(a.repo);O=Path(a.output);O.mkdir(parents=True,exist_ok=True)
DARK='#111b1c';INK='#263a3c';GOLD='#b59358';PAPER='#f3efe6';SAGE='#c9d0bc';WHITE='#fffdf8';CLAY='#b16d4b'
FROOT=Path('/usr/share/fonts/truetype/artifacts');SANS='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';SERIF=str(FROOT/'playfair-display/PlayfairDisplay_400Regular.ttf')
fontcache={}
def font(n,style='sans'):
 k=(n,style)
 if k not in fontcache:fontcache[k]=ImageFont.truetype(SERIF if style=='serif' else BOLD if style=='bold' else SANS,n)
 return fontcache[k]
def txt(im,x,y,s,size=36,color=INK,width=900,style='sans',leading=1.2):
 d=ImageDraw.Draw(im);f=font(size,style);lines=[]
 for paragraph in s.split('\n'):
  line=''
  for w in paragraph.split():
   t=(line+' '+w).strip()
   if d.textlength(t,font=f)>width and line:lines.append(line);line=w
   else:line=t
  lines.append(line)
 for i,l in enumerate(lines):d.text((x,y+i*size*leading),l,font=f,fill=color)
 return y+len(lines)*size*leading
paths=[R/'public/media/projects'/('kitchen-beams-'+p+'.webp') for p in ['cover','wide','detail']]
original=[Image.open(p).convert('RGB') for p in paths];original_hashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
photos=[p.copy() for p in original];ai_used=False
if a.ai_reference:
 ref=Image.open(a.ai_reference).convert('RGB');src=original[0];sz=(16,16)
 # Deliberately discard every high-frequency/generated shape. Same source coordinate grid.
 ref_l=np.asarray(ref.resize(sz).convert('L'),dtype=float)+20;src_l=np.asarray(src.resize(sz).convert('L'),dtype=float)+20
 gain=np.clip(ref_l/src_l,.91,1.30);field=Image.fromarray(np.uint8(gain/1.30*255)).resize(src.size,Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(80));field=np.asarray(field,dtype=float)/255*1.30
 photos[0]=Image.fromarray(np.uint8(np.clip(np.asarray(src,dtype=float)*field[:,:,None],0,255)));ai_used=True
 photos[0].save(O/'geometry-preserved-light.jpg',quality=95)
logo=Image.open(R/'public/media/monogram.webp').convert('RGB');brand=Image.open(R/'public/media/brand-logo.webp').convert('RGB')
def pic(im,n,box,focus=(.5,.5),zoom=1):
 src=photos[n]
 if zoom!=1:
  w,h=src.size;cw,ch=w/zoom,h/zoom;cx,cy=focus[0]*w,focus[1]*h;left=max(0,min(w-cw,cx-cw/2));top=max(0,min(h-ch,cy-ch/2));src=src.crop((left,top,left+cw,top+ch))
 im.paste(ImageOps.fit(src,(box[2]-box[0],box[3]-box[1]),method=Image.Resampling.LANCZOS,centering=focus),box[:2])
def footer(im,n=1,dark=False):
 h=im.height;d=ImageDraw.Draw(im);color=WHITE if dark else INK
 d.line((54,h-112,1026,h-112),fill=GOLD,width=2);im.paste(logo.resize((54,54)),(54,h-84));txt(im,127,h-82,'MAKSTER ATELIER',22,color,style='bold');txt(im,127,h-48,'Nábytek na míru · Praha',17,color);txt(im,963,h-72,f'{n:02}',25,GOLD)
def base(h=1350,color=PAPER):return Image.new('RGB',(1080,h),color)
def line(im,xy,fill=GOLD,width=2):ImageDraw.Draw(im).line(xy,fill=fill,width=width)
def save(im,path):path.parent.mkdir(parents=True,exist_ok=True);im.convert('RGB').save(path,quality=92,optimize=True,subsampling=0);return path
captions={
 'editorial':'Staré trámy. Nový rytmus domova. Skutečná realizace MAKSTER: světlá kuchyň, tmavá pracovní plocha a původní charakter místnosti. Světelná úprava zachovává geometrii původní fotografie. Nejde o nový návrh ani rekonstrukci před/po.',
 'architectural':'Kuchyň nemusí přehlušit architekturu. Tři pohledy na skutečný projekt pod historickými trámy: celek, rytmus čel a návaznosti. Rozměry a materiálové specifikace zde netvrdíme — patří do konkrétního návrhu.',
 'scandinavian':'Klid není prázdnota. Světlá čela, tmavá linka pracovní plochy a teplý tón podlahy vytvářejí příjemný kontrast. Stejná skutečná realizace MAKSTER, tentokrát v teplé redakční kompozici.',
 'advert':'Dům má svůj příběh. Kuchyň do něj může přirozeně patřit. Skutečný projekt MAKSTER pod historickými trámy. Film využívá původní fotografie, virtuální kameru a vlastní hudební kompozici.',
 'lab':'MAKSTER LAB: tři osy seřízení kompatibilních nábytkových pantů. Bočně, výškově a do hloubky. Vlastní principové schéma podle dokumentace Blum CLIP top / CLIP top BLUMOTION; nejde o montážní návod ani tvrzení, že tyto panty jsou na fotografovaném projektu. Konkrétní postup ověřte v návodu výrobce.'}
source_ids=['MK-KITCHEN-UNDER-BEAMS-0'+str(n) for n in [1,2,3]]
index=[]
def package(slug,title,files,kind,copy,concept):
 fs=[]
 for i,p in enumerate(files):
  b=p.read_bytes();isvideo=p.suffix=='.mp4';meta={'id':('film' if isvideo else 'slide-'+str(i+1).zfill(2)),'mime':'video/mp4' if isvideo else 'image/jpeg','sha256':hashlib.sha256(b).hexdigest(),'width':1080,'height':1920 if isvideo or kind=='STORY' else 1350,'sourcePhotoIds':source_ids,'classification':'AI_ENHANCED' if ai_used and slug!='lab' else 'PROGRAMMATIC_COMPOSITION','operations':['CREATIVE74','ORIGINAL_PIXEL_GEOMETRY','EDITORIAL_LAYOUT','CZECH_TYPE','AUTHENTIC_LOGO']+(['AI_REFERENCE_LOW_FREQUENCY_LIGHT'] if ai_used and slug!='lab' else [])+(['CAMERA_MOTION','ORIGINAL_MUSIC','CZECH_SUBTITLES'] if isvideo else []),'alt':title,'base64':base64.b64encode(b).decode()}
  if isvideo:meta['durationSeconds']=float(probe(p)['format']['duration'])
  fs.append(meta)
 items=[{'id':slug+'-item','type':kind,'title':title,'fileIds':[f['id'] for f in fs],'channels':['instagram','facebook'],'captions':{'instagram':copy+' Více v profilu. #maksteratelier #nabyteknamiru #kuchyne','facebook':copy+' https://www.maksteratelier.com/'}}]
 verified=['Zdroj: skutečný projekt PRJ-KITCHEN-UNDER-BEAMS.','Původní fotografie zůstávají beze změny.','Úprava světla nepřenáší AI geometrii ani nové předměty.']
 if slug=='lab':verified+=['3D seřízení: boční, výškové a hloubkové; dokumentace Blum.','Zdroj: https://www.blum.com/eu/en/products/hingesystems/clip-top-blumotion/assembly/','Schéma je obecné; konkrétní model pantů v projektu nebyl ověřen.','Hlas: lokální Piper, cs_CZ-jirka-medium, dataset CC0.']
 if kind=='REEL':verified+=['Hudba: vlastní syntéza bez cizích nahrávek a samplů; komerční použití IG/FB povoleno.','Hlas i hudba vyžadují poslech a schválení vlastníkem.']
 data={'schema':'makster.content-package.v1','brandId':'makster-atelier','packageId':'creative74-'+slug,'title':'7.4 · '+title,'language':'CS','sourcePhotoIds':source_ids,'files':fs,'items':items,'provenance':{'creator':'Codex','model':'Codex; ChatGPT image generation (lighting reference only)','method':'CREATIVE74 / local renderer + original pixels; no paid AI API','verifiedFacts':verified},'concept':concept+' | Художественный образец. Без даты публикации. OWNER QA. Исходная AI-картинка с изменёнными деталями отклонена; используются только оригинальные пиксели мебели.'}
 assert sum(len(base64.b64decode(f['base64'])) for f in fs)<=2600000
 assert all(len(base64.b64decode(f['base64']))<=2000000 for f in fs)
 path=O/slug/'package.makster.json';path.parent.mkdir(exist_ok=True);path.write_text(json.dumps(data,ensure_ascii=False));(path.parent/'manifest.json').write_text(json.dumps({**data,'files':[{k:v for k,v in f.items() if k!='base64'} for f in fs]},ensure_ascii=False,indent=2));index.append({'slug':slug,'title':title,'files':[str(p.relative_to(O)) for p in files],'package':str(path.relative_to(O))})
if not a.motion_only:
 for direction in ['editorial','architectural','scandinavian']:
  folder=O/direction;files=[]
  for n in range(4):
   dark=direction=='architectural';im=base(color=DARK if dark else PAPER);c=WHITE if dark else INK;d=ImageDraw.Draw(im)
   if direction=='editorial':
    if n==0:
     pic(im,0,(0,0,1080,970),focus=(.5,.55));d=ImageDraw.Draw(im);d.rectangle((48,70,630,126),fill=PAPER);txt(im,70,81,'REALIZACE / HISTORICKÉ TRÁMY',22,INK,style='bold');txt(im,52,978,'Staré trámy.',83,INK,style='serif');txt(im,52,1080,'Nový rytmus domova.',53,INK,style='serif')
    elif n==1:
     txt(im,56,66,'01 / PROSTOR',24,GOLD,style='bold');txt(im,56,125,'Architektura\nmá první slovo.',75,INK,style='serif');pic(im,1,(56,355,1024,1135));txt(im,56,1155,'Skutečný projekt MAKSTER. Bez změny dispozice.',23,INK)
    elif n==2:
     txt(im,56,66,'02 / V SOUVISLOSTECH',24,GOLD,style='bold');pic(im,2,(56,150,680,1030),zoom=1.18);pic(im,0,(705,370,1024,890),focus=(.6,.64),zoom=1.6);txt(im,708,162,'Celek\na detail.',47,INK,width=300,style='serif');line(im,(730,950,980,950));txt(im,710,985,'Detail z původní\nfotografie.',24,INK,width=300);txt(im,56,1060,'Dobrý návrh patří do svého prostoru.',39,INK,width=900,style='serif')
    else:
     txt(im,56,80,'03 / VÁŠ PROSTOR',24,GOLD,style='bold');txt(im,56,175,'Jaký příběh\nmá váš domov?',84,INK,style='serif');pic(im,1,(560,550,1024,1160));txt(im,58,625,'Začněme\nrozhovorem.',48,INK,width=470,style='serif');txt(im,58,810,'Návrh kuchyně vychází\nz vašich potřeb a\nskutečného prostoru.',30,INK,width=450);txt(im,58,1050,'Napište MAKSTER →',29,GOLD,style='bold')
   elif direction=='architectural':
    for x in [54,540,1026]:line(im,(x,55,x,1200),fill='#2d4040',width=1)
    if n==0:
     txt(im,54,64,'MAKSTER / ARCHITECTURE NOTES',23,GOLD,style='bold');txt(im,54,143,'Respekt\nk prostoru.',98,WHITE,style='serif');pic(im,0,(54,445,1026,1135));txt(im,64,1145,'HISTORICKÉ TRÁMY / SOUČASNÁ KUCHYŇ',23,WHITE)
    elif n==1:
     txt(im,54,70,'01 / RYTMUS',24,GOLD,style='bold');pic(im,1,(54,160,770,1090));txt(im,800,195,'Celek\npřed\ndetailem.',38,WHITE,width=230,style='serif');line(im,(80,1115,740,1115));line(im,(80,1103,80,1127));line(im,(740,1103,740,1127));txt(im,100,1145,'Přesné zaměření. Žádné univerzální rozměry.',22,WHITE)
    elif n==2:
     txt(im,54,70,'02 / NÁVAZNOSTI',24,GOLD,style='bold');txt(im,54,142,'Tři vrstvy\njednoho interiéru.',68,WHITE,style='serif');pic(im,2,(54,390,1026,950),zoom=1.4);d=ImageDraw.Draw(im)
     for j,(label,col) in enumerate([('CHARAKTER',GOLD),('SVĚTLÁ ČELA',PAPER),('TMAVÁ LINKA','#566360')]):
      x=60+j*330;d.rectangle((x,1010,x+275,1030),fill=col);txt(im,x,1065,label,21,WHITE,width=300,style='bold')
    else:
     txt(im,54,75,'03 / DIALOG',24,GOLD,style='bold');txt(im,54,190,'Místnost\nnení katalog.',96,WHITE,style='serif');pic(im,0,(54,550,470,1135));txt(im,530,600,'Řešení na míru\nzačíná vaším\nprostorem.',43,WHITE,width=490,style='serif');txt(im,530,950,'Proberme váš projekt →',27,GOLD,width=470,style='bold')
   else:
    if n==0:
     im=base(color='#e4e6d9');pic(im,0,(140,260,1024,1130));d=ImageDraw.Draw(im);d.rectangle((48,80,820,300),fill=PAPER);txt(im,78,100,'Méně hluku.\nVíce domova.',77,INK,style='serif');txt(im,58,1150,'SVĚTLO / KLID / PŘIROZENÝ KONTRAST',23,INK,style='bold')
    elif n==1:
     txt(im,56,70,'01 / ATMOSFÉRA',24,GOLD,style='bold');pic(im,1,(56,170,700,1100));pic(im,2,(730,435,1026,965),zoom=1.45);txt(im,730,180,'Nechte\nprostor\ndýchat.',41,INK,width=290,style='serif');txt(im,58,1135,'Stejná realizace. Teplá redakční kompozice.',24,INK)
    elif n==2:
     txt(im,56,75,'02 / PALETA Z FOTOGRAFIE',24,GOLD,style='bold');txt(im,56,160,'Kontrast,\nkterý zklidňuje.',75,INK,style='serif');pic(im,2,(56,400,1026,950),zoom=1.2);d=ImageDraw.Draw(im)
     for j,(color,label) in enumerate([(PAPER,'SVĚTLÉ'),(INK,'TMAVÉ'),('#b68b61','TEPLÉ')]):
      x=56+j*330;d.ellipse((x,1010,x+85,1095),fill=color,outline=GOLD,width=2);txt(im,x+105,1030,label,22,INK,width=215,style='bold')
    else:
     txt(im,56,75,'03 / VAŠE KAŽDODENNOST',24,GOLD,style='bold');txt(im,56,180,'Kuchyň pro život.\nNe jen pro fotku.',76,INK,style='serif');pic(im,0,(56,495,640,1135));txt(im,700,570,'Co vám\ndoma\nusnadní den?',42,INK,width=320,style='serif');txt(im,700,995,'Napište nám →',26,GOLD,width=320,style='bold')
   footer(im,n+1,dark);files.append(save(im,folder/f'slide-{n+1:02}.jpg'))
  package(direction,{'editorial':'Premium Interior Editorial','architectural':'Architectural Photography','scandinavian':'Warm Scandinavian'}[direction],files,'CAROUSEL',captions[direction],direction)
 for n in range(3):
  im=base(1920,PAPER if n!=1 else DARK);c=INK if n!=1 else WHITE
  if n==0:
   pic(im,0,(0,0,1080,1390));d=ImageDraw.Draw(im);d.rectangle((48,80,670,146),fill=PAPER);txt(im,72,93,'SKUTEČNÁ REALIZACE MAKSTER',25,INK,style='bold');txt(im,56,1420,'Dům má příběh.',76,INK,style='serif');txt(im,56,1540,'Kuchyň do něj patří.',54,INK,style='serif');txt(im,56,1685,'Proberme váš prostor →',30,GOLD,style='bold')
  elif n==1:
   txt(im,56,130,'MALÝ DETAIL.\nVELKÝ ROZDÍL.',70,WHITE,style='serif');pic(im,2,(56,460,1026,1390),zoom=1.5);line(im,(250,1420,700,1530));txt(im,56,1580,'Dívejte se zblízka.\nPtejte se na konkrétní řešení.',38,WHITE,width=950);txt(im,56,1720,'Detail původní fotografie.',23,GOLD)
  else:
   txt(im,56,145,'Co dělá kuchyň\nvaším domovem?',78,INK,style='serif');pic(im,1,(56,470,1026,1200));
   for j,label in enumerate(['SVĚTLO','ÚLOŽNÝ PROSTOR','DETAILY']):
    y=1270+j*140;ImageDraw.Draw(im).rounded_rectangle((56,y,1026,y+105),radius=18,outline=GOLD,width=2);txt(im,90,y+27,label,30,INK,style='bold')
   txt(im,56,1730,'Napište nám svou odpověď.',28,INK)
  footer(im,n+1,n==1);p=save(im,O/f'story-{n+1}'/'story.jpg');package(f'story-{n+1}',f'Story {n+1} / '+['Příběh prostoru','Detail pod lupou','Otázka pro vás'][n],[p],'STORY',captions['editorial'],'standalone-story')

def probe(p):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
def music(path,duration,mode='premium'):
 sr=44100;t=np.arange(int(duration*sr))/sr;audio=np.zeros_like(t);bpm=80;beat=.75
 chords=[[146.832,184.997,220,277.183],[130.813,164.814,195.998,246.942],[174.614,220,261.626,329.628],[130.813,164.814,195.998,246.942]]
 for k in range(math.ceil(duration/3)):
  start=k*3;mask=(t>=start)&(t<start+3);u=t[mask]-start;env=np.minimum(u/.3,1)*np.minimum((3-u)/.8,1)
  for f in chords[k%4]:audio[mask]+=.023*env*(np.sin(2*np.pi*f*u)+.18*np.sin(2*np.pi*2*f*u))
  for b in range(4):
   ts=start+b*beat;sel=(t>=ts)&(t<ts+.65);u=t[sel]-ts;f=chords[k%4][b%4]*2;audio[sel]+=.06*np.exp(-u*6)*np.sin(2*np.pi*f*u)
  sel=(t>=start)&(t<start+.4);u=t[sel]-start;audio[sel]+=.08*np.exp(-u*13)*np.sin(2*np.pi*(44*u+30*(1-np.exp(-u*10))/10))
 fade=np.minimum(t/1.2,1)*np.minimum((duration-t)/1.8,1);audio*=fade;stereo=np.stack([audio,np.roll(audio,220)],axis=1);stereo=np.clip(stereo,-.8,.8)
 with wave.open(str(path),'wb') as w:w.setparams((2,2,sr,0,'NONE','not compressed'));w.writeframes(np.int16(stereo*32767).tobytes())

def diagram(im,axis,phase):
 d=ImageDraw.Draw(im);x=260;y=600;dx=int(math.sin(phase*math.pi*2)*22) if axis in [0,2] else 0;dy=int(math.sin(phase*math.pi*2)*22) if axis==1 else 0
 d.rounded_rectangle((190,530,890,1220),radius=9,outline='#55716e',width=8)
 if axis<2:
  d.rectangle((235+dx,575+dy,535+dx,1165+dy),fill=PAPER,outline=GOLD,width=6);d.rectangle((565,575,845,1165),fill='#9ba99c');d.rectangle((490+dx,815+dy,500+dx,930+dy),fill=INK)
  if axis==0:points=(200,1295,880,1295)
  else:points=(960,570,960,1165)
 else:
  d.rectangle((220,590,500,1180),fill='#708778');d.polygon([(575+dx,590),(640+dx,615),(640+dx,1195),(575+dx,1170)],fill=PAPER,outline=GOLD);d.line((485,720,590,720),fill=GOLD,width=12);d.line((485,1040,590,1040),fill=GOLD,width=12);points=(450,1300,780,1300)
 x1,y1,x2,y2=points;d.line(points,fill=GOLD,width=8)
 if y1==y2:
  d.polygon([(x1,y1),(x1+25,y1-15),(x1+25,y1+15)],fill=GOLD);d.polygon([(x2,y2),(x2-25,y2-15),(x2-25,y2+15)],fill=GOLD)
 else:
  d.polygon([(x1,y1),(x1-15,y1+25),(x1+15,y1+25)],fill=GOLD);d.polygon([(x2,y2),(x2-15,y2-25),(x2+15,y2-25)],fill=GOLD)

def render_movie(slug,duration,voice=None):
 folder=O/slug;folder.mkdir(exist_ok=True);silent=folder/'silent.mp4';fps=30
 voice_len=0;chapters=None
 if voice:
  with wave.open(str(voice)) as w:voice_len=w.getnframes()/w.getframerate()
  duration=max(24,min(38,math.ceil(voice_len+2)));chapterfile=voice.parent/'chapters.json';chapters=json.loads(chapterfile.read_text()) if chapterfile.exists() else None
 raw=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-threads','2',str(silent)]
 proc=subprocess.Popen(raw,stdin=subprocess.PIPE);total=int(duration*fps)
 ad_titles=[('Dům má příběh.','Skutečná realizace MAKSTER'),('Respekt k prostoru.','Historické trámy zůstávají hlavním motivem.'),('Rytmus a kontrast.','Světlá čela. Tmavá pracovní plocha.'),('Podívejte se blíž.','Detail původní fotografie'),('Všechno navazuje.','Celek před jednotlivostmi.'),('Každý prostor je jiný.','Proto začínáme rozhovorem.'),('Váš domov. Váš rytmus.','Nábytek na míru · Praha'),('MAKSTER ATELIER','Proberme váš projekt →')]
 edu_titles=[('Křivá mezera?','Tři osy seřízení kompatibilních pantů'),('01 / BOČNĚ','Úprava mezery mezi dvířky.'),('02 / VÝŠKOVĚ','Srovnání horních hran.'),('03 / DO HLOUBKY','Vzdálenost dvířek od korpusu.'),('Nejdřív návod.','Postup se liší podle konkrétního kování.'),('MAKSTER LAB','Detail dělá celek.')]
 for frame in range(total):
  t=frame/fps
  if slug=='advert':
   scene=min(7,int(t/3));local=(t%3)/3;eased=(1-math.cos(local*math.pi))/2;im=base(1920,DARK)
   if scene==7:
    im.paste(ImageOps.contain(brand,(960,800)),(60,400));txt(im,60,1300,'Prostor pro váš příběh.',65,WHITE,style='serif');txt(im,60,1510,'maksteratelier.com',34,GOLD)
   else:
    n=[0,1,0,2,1,2,0][scene];z=(1.02+.09*eased)*(1.35 if scene==3 else 1);pic(im,n,(0,0,1080,1440),focus=(.43+.08*eased,.53),zoom=z)
    d=ImageDraw.Draw(im);d.rectangle((0,1350,1080,1920),fill=DARK);txt(im,60,int(1400+22*(1-eased)),ad_titles[scene][0],70,WHITE,width=950,style='serif');txt(im,60,1590,ad_titles[scene][1],31,WHITE,width=950);txt(im,60,1710,'MAKSTER / '+str(scene+1).zfill(2),25,GOLD,style='bold');footer(im,scene+1,True)
    if scene in [2,4]:line(im,(60,1670,60+int(960*eased),1670),GOLD,3)
   # Short graphic wipes on beat, rather than a repeating slideshow dissolve.
   if local<.07 and scene in [2,4,6]:
    ImageDraw.Draw(im).rectangle((0,0,int(1080*(1-local/.07)),1920),fill=PAPER)
  else:
   fractions=([0]+[c['start']/duration for c in chapters[1:]]+[1]) if chapters else [0,.18,.36,.54,.73,.88,1];scene=min(5,next((i for i in range(6) if t/duration<fractions[i+1]),5));local=(t/duration-fractions[scene])/(fractions[scene+1]-fractions[scene]);im=base(1920,DARK)
   txt(im,60,135,'MAKSTER LAB / PRINCIP V DETAILU',23,GOLD,style='bold');txt(im,60,245,edu_titles[scene][0],76,WHITE,width=960,style='serif')
   if scene in [1,2,3]:diagram(im,scene-1,local)
   elif scene==0:pic(im,2,(100,470,980,1280),zoom=1.35+.06*local)
   elif scene==4:
    for j,s in enumerate(['Ověřte model pantu.','Postupujte podle výrobce.','Nehádejte směr otáčení šroubu.']):
     line(im,(70,600+j*220,1010,600+j*220));txt(im,85,650+j*220,s,40,WHITE,width=900)
   else:im.paste(ImageOps.contain(brand,(960,650)),(60,520))
   txt(im,60,1430,chapters[scene]['text'] if chapters else edu_titles[scene][1],35,WHITE,width=950);txt(im,60,1645,'Vlastní schéma principu. Nejde o montážní návod.',23,GOLD,width=950);footer(im,scene+1,True)
  fade=min(1,t/.35,(duration-t)/.55)
  if fade<1:im=Image.blend(Image.new('RGB',im.size,DARK),im,max(0,fade))
  proc.stdin.write(im.tobytes())
  if frame%180==0:print(slug,frame,'/',total,flush=True)
 proc.stdin.close();assert proc.wait()==0
 track=folder/'music.wav';music(track,duration);video=folder/'reel.mp4';inputs=['-i',str(silent),'-i',str(track)];filters='[1:a]volume=0.85,afade=t=in:d=1.2,afade=t=out:st='+str(duration-1.8)+':d=1.8[mix]';mapping='[mix]'
 if voice:
  inputs+=['-i',str(voice)];filters=f'[2:a]apad,atrim=0:{duration},asplit=2[v][side];[1:a][side]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[duck];[duck][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[mix]'
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*inputs,'-filter_complex',filters,'-map','0:v','-map',mapping,'-c:v','libx264','-preset','slow','-b:v',str(int((1820000*8/duration)-64000)),'-maxrate','850k','-bufsize','1700k','-c:a','aac','-b:a','64k','-t',str(duration),'-movflags','+faststart','-pix_fmt','yuv420p','-threads','2',str(video)],check=True)
 p=probe(video);(folder/'ffprobe.json').write_text(json.dumps(p,indent=2));assert len(video.read_bytes())<2000000;assert any(s['codec_type']=='audio' for s in p['streams']);assert (p['streams'][0]['width'],p['streams'][0]['height'])==(1080,1920)
 # Separate timed Czech captions for editable downstream workflows.
 srt=[];titles=ad_titles if slug=='advert' else edu_titles;step=duration/len(titles)
 def stamp(v):ms=int(v*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
 for j,(title,body) in enumerate(titles):srt.append(f'{j+1}\n{stamp(j*step)} --> {stamp((j+1)*step)}\n{title}\n{body}\n')
 if chapters:srt=[f"{j+1}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}\n" for j,c in enumerate(chapters)]
 (folder/'captions.cs.srt').write_text('\n'.join(srt));rights={'title':'MAKSTER / Quiet Lines '+slug,'rights':{'kind':'ORIGINAL_COMPOSITION','commercial':True,'platforms':['instagram','facebook'],'evidence':'Locally synthesized original score, renderer source and SHA-256; no external samples or recordings.'},'sha256':hashlib.sha256(track.read_bytes()).hexdigest(),'bpm':80,'voice':{'engine':'Piper local','voice':'cs_CZ-jirka-medium','datasetLicense':'CC0','review':'OWNER_LISTENING_REQUIRED'} if voice else None};(folder/'sound-rights.json').write_text(json.dumps(rights,indent=2))
 package(slug,'Reel / '+('Příběh prostoru' if slug=='advert' else 'MAKSTER LAB — 3 osy seřízení'),[video],'REEL',captions[slug],('Premium motion / original score' if slug=='advert' else 'Educational schematic / local Czech voice / sidechain ducking'))
if not a.stills_only:
 if a.film in ['both','advert']:render_movie('advert',24)
 if a.film in ['both','lab']:render_movie('lab',26,Path(a.voice) if a.voice else None)
assert [hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]==original_hashes
if a.motion_only:
 index=[{'slug':p.parent.name,'title':json.loads(p.read_text())['title'],'files':[x.name for x in p.parent.iterdir() if x.suffix in ['.jpg','.mp4'] and x.name!='silent.mp4'],'package':str((p.parent/'package.makster.json').relative_to(O))} for p in sorted(O.glob('*/manifest.json'))]
(O/'sample-index.json').write_text(json.dumps({'version':'7.4','project':'PRJ-KITCHEN-UNDER-BEAMS','samples':index,'originalHashes':original_hashes,'publishing':'OFF','newSubscriptionsCzk':0,'rawAiReferenceUse':'REJECTED_FOR_FURNITURE_PIXELS; LOW_FREQUENCY_LIGHT_ONLY','voice':'LOCAL_PIPER' if a.voice else 'UNAVAILABLE'},ensure_ascii=False,indent=2))
print('DONE',len(index),'packages',flush=True)
