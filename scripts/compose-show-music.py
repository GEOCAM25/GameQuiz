"""Original GameQuiz contest cues, no sampled music. Run from repo root."""
import numpy as np, wave, subprocess, tempfile, pathlib
SR=24000
rng=np.random.default_rng(20261230)
def tone(dst,midi,start,dur,amp,kind="pluck"):
 t=np.arange(int(dur*SR))/SR; f=440*2**((midi-69)/12)
 if kind=="brass":
  sig=np.sin(2*np.pi*f*t)+.28*np.sin(2*np.pi*2*f*t)+.12*np.sin(2*np.pi*3*f*t)
  env=np.minimum(t/.035,1)*np.minimum((dur-t)/.2,1)*(1+.04*np.sin(2*np.pi*5*t))
 else:
  sig=np.sin(2*np.pi*f*t)+.20*np.sin(2*np.pi*2*f*t)
  env=np.minimum(t/.012,1)*np.exp(-t*(5 if kind=="pluck" else 2))*np.minimum((dur-t)/.08,1)
 off=int(start*SR);idx=np.arange(len(t))+off;ok=idx<len(dst);dst[idx[ok]]+=amp*sig[ok]*env[ok]
def kick(dst,st,a=.08):
 t=np.arange(int(.16*SR))/SR;y=np.sin(2*np.pi*(48*t+27*(1-np.exp(-t*19))/19))*np.exp(-t*25)*a
 off=int(st*SR);n=min(len(y),len(dst)-off)
 if n>0:dst[off:off+n]+=y[:n]
def snare(dst,st,a=.05):
 t=np.arange(int(.1*SR))/SR;y=np.diff(np.r_[0,rng.normal(0,1,len(t))])*.5*np.exp(-t*33)*a
 off=int(st*SR);n=min(len(y),len(dst)-off)
 if n>0:dst[off:off+n]+=y[:n]
def encode(dst,name):
 dst=dst+.09*np.roll(dst,int(.085*SR))
 dst=np.tanh(dst*1.4)*.82
 with tempfile.NamedTemporaryFile(suffix=".wav") as f:
  with wave.open(f.name,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((dst*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f.name,'-codec:a','libmp3lame','-b:a','96k','audio/'+name+'.mp3'],check=True)
# Tension cue: sparse pulse and chromatic climb, accelerates near reveal.
show=np.zeros(int(9.1*SR))
steps=[0,.73,1.43,2.10,2.74,3.35,3.92,4.44,4.91,5.34,5.73,6.08,6.40,6.69,6.95,7.19,7.41,7.61,7.80,7.97,8.13,8.28,8.42,8.55,8.67,8.79,8.90]
for i,st in enumerate(steps):
 kick(show,st,.085);snare(show,st+.12 if i<10 else st+.05,.028+.002*i)
 midi=[45,45,48,47,45,51,48,50,52,51,55,54,57,56,59,58,60,61,64,63,66,65,68,67,70,69,71][i]
 tone(show,midi,st,.30,.06);tone(show,midi+12,st+.02,.25,.037)
for i,(st,ch) in enumerate([(0,[33,45,52]),(2.1,[36,48,55]),(4.45,[38,50,57]),(6.65,[40,52,59])]):
 for pitch in ch:tone(show,pitch,st,2,.048,'brass')
encode(show,'show-suspense')
# Prize fanfare: cheerful original six-note motif followed by a bright chord.
prize=np.zeros(int(3.7*SR))
mel=[(0,72,.19),(.20,76,.21),(.46,74,.22),(.71,79,.35),(1.12,81,.33),(1.52,76,.28),(1.86,79,.85)]
for st,p,d in mel:
 tone(prize,p,st,d,.12,'brass');tone(prize,p-12,st,d,.045,'brass')
for st,ch,d in [(0,[48,55,64],.74),(.76,[50,57,65],.76),(1.58,[48,55,60],1.35),(2.25,[55,67,72],.8)]:
 for p in ch:tone(prize,p,st,d,.045,'brass')
for st in [0,.47,.96,1.5,1.86]:kick(prize,st,.10);snare(prize,st+.09,.05)
encode(prize,'show-prize')
