"""Original, sample-free sound beds for MAKSTER. No network or paid API calls."""
import argparse,hashlib,json,math,wave
from pathlib import Path
import numpy as np
PROFILES={'premium':{'pad':.023,'pluck':.045,'pulse':.045},'minimal':{'pad':.006,'pluck':.065,'pulse':.075},'educational':{'pad':.015,'pluck':.025,'pulse':.018}}
def render_music(output,duration=24,style='premium'):
 if style not in PROFILES or not 1<=duration<=180:raise ValueError('INVALID_SOUND_PROFILE')
 p=PROFILES[style];sr=44100;t=np.arange(int(duration*sr))/sr;signal=np.zeros_like(t);chords=[[146.832,184.997,220,277.183],[130.813,164.814,195.998,246.942],[174.614,220,261.626,329.628],[130.813,164.814,195.998,246.942]]
 for k in range(math.ceil(duration/3)):
  start=k*3;mask=(t>=start)&(t<start+3);u=t[mask]-start;env=np.minimum(u/.3,1)*np.minimum((3-u)/.8,1)
  for f in chords[k%4]:signal[mask]+=p['pad']*env*(np.sin(2*np.pi*f*u)+.18*np.sin(2*np.pi*2*f*u))
  for b in range(4):
   sel=(t>=start+b*.75)&(t<start+b*.75+.65);u=t[sel]-start-b*.75;f=chords[k%4][b]*2;signal[sel]+=p['pluck']*np.exp(-u*6)*np.sin(2*np.pi*f*u)
  sel=(t>=start)&(t<start+.4);u=t[sel]-start;signal[sel]+=p['pulse']*np.exp(-u*13)*np.sin(2*np.pi*(44*u+30*(1-np.exp(-u*10))/10))
 signal*=np.minimum(t/1.2,1)*np.minimum((duration-t)/1.8,1);stereo=np.stack([signal,np.roll(signal,220)],axis=1);assert np.max(np.abs(stereo))<1
 out=Path(output);out.parent.mkdir(parents=True,exist_ok=True)
 with wave.open(str(out),'wb') as w:w.setparams((2,2,sr,0,'NONE','not compressed'));w.writeframes(np.int16(stereo*32767).tobytes())
 rights={'title':'MAKSTER / Quiet Lines / '+style,'style':style,'bpm':80,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'rights':{'kind':'ORIGINAL_COMPOSITION','commercial':True,'platforms':['instagram','facebook'],'evidence':'Original synthesis from this source, no external recordings or samples.'},'peak':float(np.max(np.abs(stereo)))};out.with_suffix('.rights.json').write_text(json.dumps(rights,indent=2));return rights
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--style',choices=PROFILES,default='premium');p.add_argument('--duration',type=float,default=24);p.add_argument('--output',required=True);a=p.parse_args();print(json.dumps(render_music(a.output,a.duration,a.style)))
