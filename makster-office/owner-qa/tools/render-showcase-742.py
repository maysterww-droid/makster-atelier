"""Compose unchanged photos into an editorial film. FFmpeg only for photo movement, crop and text.
Input is an existing approved 7.4.1 QA pack, no image generation or external calls.
Usage: python tools/render-showcase-742.py /path/accepted741 /path/output /path/authentic-brand-logo.webp
"""
import subprocess, sys
from pathlib import Path
from creative_sound import render_music
root,out,logo=map(lambda s:Path(s).resolve(),sys.argv[1:4])
out.mkdir(parents=True,exist_ok=True)
serif='/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_400Regular.ttf'
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
paper='0xf6f1e7'; ink='0x302a22'; gold='0x785a2c'
def ff(args):subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-filter_threads','2','-filter_complex_threads','2',*args],check=True)
def txt(fs, size, x, y, color, text, name):
 p=out/(name+'.txt');p.write_text(text,encoding='utf-8')
 return f"drawtext=fontfile={fs}:textfile={p}:fontsize={size}:fontcolor={color}:x={x}:y={y}"
# Crop only camera framing, never warp photos. Each cut is exactly 4 beats (80 BPM).
shots=[
 ('processed/wardrobe-day.png',1080,1350,0,0,'Klasika, která zůstává.', 'AI světlo a dekor · skutečný projekt',1420,1580,64,1),
 ('originals/detail-0.webp',1080,1630,0,0,'Detail s charakterem.', 'Původní fotografie MAKSTER',1665,1760,62,2),
 ('processed/kitchen-left.png',992,1002,44,350,'Světlo mění atmosféru.', 'AI světlo a dekor · výřez projektu',130,1510,57,3),
 ('originals/detail-1.webp',1080,860,0,500,'Materiál. Řemeslo.', 'Skutečný detail kuchyně',200,1430,76,4),
 ('processed/library-upper.png',1080,850,0,490,'Prostor pro příběhy.', 'AI světlo a dekor · výřez projektu',170,1445,74,5),
 ('originals/detail-2.webp',1080,1110,0,240,'Vlastní rytmus.', 'Původní fotografie knihovny',1460,1585,80,6),
]
srt=[]; clips=[]
for i,(src,w,h,x,y,title,note,ty,ny,tz,_) in enumerate(shots):
 a=(1000,1000)
 vf=f"scale={w*2}:{h*2}:force_original_aspect_ratio=increase,crop={w*2}:{h*2},zoompan=z='1.0+0.035*on/89':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=90:s={w}x{h}:fps=30,pad=1080:1920:{x}:{y}:color={paper}"
 vf+=','+txt(serif,tz,58,ty,ink,title,f'title{i}')
 vf+=','+txt(sans,35,60,ny,gold,note,f'note{i}')
 # Deliberately change editorial layout / framing with each project.
 if i not in (1,):vf+=',drawbox=x=60:y=1760:w=960:h=2:color=0xae9163:t=fill,'+txt(sans,26,60,1793,ink,'MAKSTER ATELIER',f'brand{i}')
 clip=out/f'clip-{i:02d}.mp4';clips.append(clip)
 ff(['-i',str(root/src),'-vf',vf,'-t','3','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','2',str(clip)])
 srt.append((i*3,(i+1)*3,title+'\n'+note))
 print('Rendered',src,flush=True)
clip=out/'clip-06.mp4';clips.append(clip)
vf=f"scale=800:600:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:610:color={paper},fps=30,"+txt(serif,69,'(w-tw)/2',270,ink,'Váš prostor. Váš příběh.','endtitle')+','+txt(sans,33,'(w-tw)/2',1340,gold,'Nábytek na míru','endnote')+','+txt(sans,29,'(w-tw)/2',1520,ink,'maksteratelier.com','endweb')
ff(['-loop','1','-i',str(logo),'-vf',vf,'-t','3','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','2',str(clip)])
srt.append((18,21,'Váš prostor. Váš příběh.\nmaksteratelier.com'))
def stamp(t):return f'00:00:{t:02},000'
(out/'captions.cs.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{c}' for i,(a,b,c) in enumerate(srt))+'\n',encoding='utf-8')
listing=out/'concat.txt';listing.write_text('\n'.join(f"file '{p.name}'" for p in clips))
music=out/'music.wav';render_music(music,21,'premium')
ff(['-f','concat','-safe','0','-i',str(listing),'-i',str(music),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-19:TP=-3:LRA=7,alimiter=limit=0.7:level=false','-c:a','aac','-b:a','128k','-movflags','+faststart','-t','21',str(out/'reel-master.mp4')])
ff(['-i',str(out/'reel-master.mp4'),'-c:v','libx264','-preset','slow','-b:v','540k','-maxrate','750k','-bufsize','1500k','-c:a','aac','-b:a','64k','-pix_fmt','yuv420p','-threads','2','-movflags','+faststart',str(out/'reel.mp4')])
print('Showcase done',flush=True)
