"""Draw original explanatory diagrams. No input photograph is edited by Python.
Photo motion is composed by FFmpeg; Czech type is burned in for mobile viewing.
"""
import json,math,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from creative_sound import render_music
R=Path(sys.argv[1] if len(sys.argv)>1 else 'creative741').resolve()
FPS=30;W=1080;H=1920;DARK='#151b1b';GOLD='#b59358';WHITE='#f2e9db';SAGE='#83a394'
SANS='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
fonts={}
def font(n,b=False):
 k=(n,b)
 if k not in fonts:fonts[k]=ImageFont.truetype(BOLD if b else SANS,n)
 return fonts[k]
def text(d,xy,s,n=36,color=WHITE,width=950,b=False):
 x,y=xy;line=''
 for word in s.split():
  test=(line+' '+word).strip()
  if d.textlength(test,font=font(n,b))>width and line:d.text((x,y),line,font=font(n,b),fill=color);y+=n*1.35;line=word
  else:line=test
 d.text((x,y),line,font=font(n,b),fill=color)
def run(args):subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*args],check=True)
def mux(folder,duration,voice=None):
 track=folder/'music.wav';rights=render_music(track,duration,'educational' if voice else 'minimal')
 inputs=['-i',str(folder/'silent.mp4'),'-i',str(track)];filters='[1:a]volume=0.9[mix]'
 if voice:
  inputs+=['-i',str(voice)]
  filters=f'[2:a]apad,atrim=0:{duration},asplit=2[v][side];[1:a][side]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[duck];[duck][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[mix]'
 logo_index=3 if voice else 2
 inputs+=['-i',str(Path('public/media/monogram.webp').resolve())]
 filters+=';[mix]loudnorm=I=-18:TP=-3:LRA=7,alimiter=limit=0.7:level=false'+('' if voice else ',volume=0.5')+'[aout]'
 filters+=f';[{logo_index}:v]scale=72:72[logo];[0:v][logo]overlay=948:1780:format=auto[vout]'
 run([*inputs,'-filter_complex',filters,'-map','[vout]','-map','[aout]','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','128k','-t',str(duration),'-movflags','+faststart',str(folder/'reel-master.mp4')])
 # Existing protected Office intake has a 2 MB/file limit. Keep a separate master.
 run(['-i',str(folder/'reel-master.mp4'),'-c:v','libx264','-preset','slow','-b:v',str(int(1790000*8/duration-64000)),'-maxrate','800k','-bufsize','1600k','-c:a','aac','-b:a','64k','-pix_fmt','yuv420p','-threads','2','-movflags','+faststart',str(folder/'reel.mp4')])
 (folder/'sound-rights.json').write_text(json.dumps({**rights,'voiceAttribution':Path('creative74/VOICE_ATTRIBUTION.txt').read_text() if voice else None},ensure_ascii=False,indent=2))
def lab():
 folder=R/'samples/lab';folder.mkdir(parents=True,exist_ok=True)
 chapters=json.loads(Path('creative74/voice/chapters.json').read_text());duration=38
 proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-threads','2',str(folder/'silent.mp4')],stdin=subprocess.PIPE)
 for frame in range(duration*FPS):
  t=frame/FPS;scene=min(5,sum(t>=c['start'] for c in chapters)-1);scene=max(0,scene)
  start=chapters[scene]['start'];end=chapters[scene]['end'];u=max(0,min(1,(t-start)/(end-start)));wave=math.sin(u*math.pi*2)
  im=Image.new('RGB',(W,H),DARK);d=ImageDraw.Draw(im)
  text(d,(60,120),'MAKSTER LAB / ANIMOVANÝ PRINCIP',25,GOLD,b=True)
  title=['Tři směry. Jeden detail.','01 / BOČNĚ','02 / VÝŠKOVĚ','03 / DO HLOUBKY','Nejdřív model. Potom návod.','Detail dělá celek.'][scene]
  text(d,(60,225),title,70,b=True)
  if scene<4:
   # Cabinet stays fixed. Dashed reference and moving front expose each axis.
   d.rounded_rectangle((190,500,890,1280),18,fill='#263834',outline=SAGE,width=4)
   d.rectangle((230,540,850,1240),fill='#101b18',outline='#53766a',width=3)
   for y in [760,1020]:d.line((235,y,845,y),fill='#53766a',width=10)
   dx=60*wave if scene==1 else 0;dy=65*wave if scene==2 else 0;depth=70*wave if scene==3 else 0
   if scene==0:
    # Schematic opening around the left edge, no branded linkage claimed.
    angle=(.25+.75*(1-math.cos(u*math.pi*2))/2)*math.pi/2
    x=260;y=570;ww=500*math.cos(angle);shift=105*math.sin(angle)
    door=[(x,y),(x+ww,y-shift),(x+ww,1190-shift),(x,1190)]
   else:
    x=260+dx+depth;y=570+dy-depth*.3
    door=[(x,y),(x+500,y),(x+500,1190+dy-depth*.3),(x,1190+dy-depth*.3)]
    for yy in range(570,1191,32):d.line((260,yy,260,yy+15),fill='#a8b7ae',width=2)
   d.polygon(door,fill='#c0b49a',outline=GOLD,width=5)
   # Recessed front and two stylised hinge assemblies. These communicate the
   # adjustment axes, not a manufacturer's exact four-bar linkage or dimensions.
   if scene>0:
    d.rectangle((x+28,y+28,x+472,1190+dy-depth*.3-28),outline='#a3977e',width=4)
    d.line((x+30,y+32,x+468,y+32),fill='#e5dcc8',width=3)
   for yy in [700+dy,1070+dy]:
    cx=door[0][0]+35
    d.rounded_rectangle((212,yy-48,250,yy+48),5,fill='#626e6b',outline='#e5e9e3',width=2)
    for sy in [yy-30,yy+30]:
     d.ellipse((223,sy-7,237,sy+7),fill='#dce0d9');d.line((226,sy,234,sy),fill=DARK,width=2)
    d.ellipse((cx-28,yy-35,cx+28,yy+35),fill='#bec7c0',outline='#62726b',width=4)
    d.line((232,yy-14,cx,yy-8),fill='#d7ddd4',width=15)
    d.line((232,yy+14,cx,yy+8),fill='#6b7c73',width=10)
    for hx in [233,cx]:d.ellipse((hx-7,yy-7,hx+7,yy+7),fill=GOLD,outline=DARK,width=2)
   if scene in [1,2,3]:
    x1,y1,x2,y2=[(260,1380,760,1380),(970,600,970,1160),(290,1360,790,1210)][scene-1]
    d.line((x1,y1,x2,y2),fill=GOLD,width=8)
    ang=math.atan2(y2-y1,x2-x1)
    for x,y,a in [(x1,y1,ang+math.pi),(x2,y2,ang)]:d.polygon([(x,y),(x-28*math.cos(a-.5),y-28*math.sin(a-.5)),(x-28*math.cos(a+.5),y-28*math.sin(a+.5))],fill=GOLD)
    text(d,(60,420),['Mezera mezi dvířky','Horní hrany','Vzdálenost od korpusu'][scene-1],32,SAGE)
  elif scene==4:
   for i,s in enumerate(['Ověřit konkrétní kování.','Použít návod výrobce.','Nehádat směr otáčení šroubu.']):
    yy=600+i*210;d.line((60,yy-35,1020,yy-35),fill=GOLD,width=2);text(d,(75,yy),s,42)
  else:
   for i,(label,col) in enumerate([('BOČNĚ',GOLD),('VÝŠKOVĚ',SAGE),('DO HLOUBKY',WHITE)]):
    yy=620+i*190;d.ellipse((70,yy,120,yy+50),outline=col,width=4);text(d,(155,yy),label,48,col,b=True)
  if t<35.1:text(d,(60,1480),chapters[scene]['text'],35)
  else:text(d,(60,1480),'Nábytek na míru. S citem pro detail.',42)
  text(d,(60,1725),'Vlastní schéma, nikoli montážní návod.',23,GOLD)
  text(d,(60,1800),'MAKSTER ATELIER',28,GOLD,b=True)
  if frame in [210,330,450,630,990]:im.save(R/f'qa/lab-{frame}.png')
  proc.stdin.write(im.tobytes())
  if frame%180==0:print('lab',frame,flush=True)
 proc.stdin.close();assert proc.wait()==0
 mux(folder,duration,Path('creative74/voice/narration-aligned.wav'))
 def stamp(s):ms=round(s*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
 (folder/'captions.cs.srt').write_text('\n'.join(f"{i+1}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}\n" for i,c in enumerate(chapters)))
def advert():
 folder=R/'samples/advert';folder.mkdir(parents=True,exist_ok=True)
 sources=['processed/wardrobe-day.png','originals/detail-0.webp','processed/kitchen-left.png','originals/detail-1.webp','processed/library-upper.png','originals/detail-2.webp','samples/wardrobe/slide-2.jpg']
 titles=['Klasika v novém světle.','Profil má svůj podpis.','Když se den ztiší.','Skutečný detail.','Prostor pro příběhy.','Řád a charakter.','Skutečnost / AI styling.','Váš prostor. Váš příběh.']
 for i in range(8):
  title=folder/f'title-{i}.txt';title.write_text(titles[i]);note=folder/f'note-{i}.txt';note.write_text('AI světlo a dekor · skutečný projekt' if i in [0,2,4] else 'Původní fotografie MAKSTER' if i in [1,3,5] else 'Srovnání, nikoli nová realizace' if i==6 else 'maksteratelier.com')
  src=R/sources[i] if i<7 else Path('public/media/brand-logo.webp').resolve()
  # 3-second phrases align to 4 beats at 80 BPM. Real detail shots alternate
  # with generated styling; camera, type and line reveal move independently.
  stage=(f'scale=1800:-1,zoompan=z=1.02+0.0006*on:x=iw/2-iw/zoom/2+12*sin(on/30):y=ih/2-ih/zoom/2:d=90:s=1080x1300:fps=30,pad=1080:1920:0:0:color={DARK}' if i not in [4,7] else f'scale=1080:1000:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:300:color={DARK},fps=30,trim=duration=3')
  vf=stage+f",drawtext=fontfile={BOLD}:textfile={title}:fontcolor=0xf2e9db:fontsize=54:x=60+22*(1-t/3):y=1400:box=0,drawtext=fontfile={SANS}:textfile={note}:fontcolor=0xb59358:fontsize=28:x=60:y=1515,drawtext=fontfile={BOLD}:text=MAKSTER ATELIER:fontcolor=0xb59358:fontsize=28:x=60:y=1790,drawbox=x=60:y=1660:w=960:h=3:color=0xb59358:t=fill"
  if i in [1,3,5]:vf+=',fade=t=in:d=0.16'
  if i==7:vf+=',fade=t=out:st=2.3:d=0.7'
  run(['-loop','1','-i',str(src),'-vf',vf,'-t','3','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-threads','2',str(folder/f'scene-{i}.mp4')]);print('advert scene',i,flush=True)
 (folder/'concat.txt').write_text('\n'.join(f"file 'scene-{i}.mp4'" for i in range(8)))
 run(['-f','concat','-safe','0','-i',str(folder/'concat.txt'),'-c','copy',str(folder/'silent.mp4')]);mux(folder,24)
 (folder/'captions.cs.srt').write_text('\n'.join(f'{i+1}\n00:00:{i*3:02},000 --> 00:00:{(i+1)*3:02},000\n{s}\n' for i,s in enumerate(titles)))
if __name__=='__main__':
 if len(sys.argv)<3 or sys.argv[2]=='advert':advert()
 if len(sys.argv)<3 or sys.argv[2]=='lab':lab()
