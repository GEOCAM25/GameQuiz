import numpy as np, wave, subprocess
SR=24000
beat=.62
bars=12
T=bars*4*beat
n=int(T*SR)
mix=np.zeros(n,dtype=np.float64)
def note(midi,start,dur,amp,kind='bell'):
    f=440*2**((midi-69)/12); tt=np.arange(int(dur*SR))/SR
    if kind=='pad':
        sig=np.sin(2*np.pi*f*tt)+.16*np.sin(2*np.pi*2.003*f*tt)+.08*np.sin(2*np.pi*3*f*tt)
        env=np.minimum(1,tt/.36)*np.minimum(1,(dur-tt)/.5)*(.85+.15*np.sin(2*np.pi*.31*tt))
    else:
        sig=np.sin(2*np.pi*f*tt)+.24*np.exp(-tt*3)*np.sin(2*np.pi*2.005*f*tt)+.10*np.exp(-tt*7)*np.sin(2*np.pi*3.01*f*tt)
        env=np.minimum(tt/.018,1)*np.exp(-tt*(2.5 if kind=='bell' else 1.65))*np.minimum(1,(dur-tt)/.18)
    data=sig*env*amp; pos=int(start*SR)
    ix=(np.arange(len(data))+pos)%n
    np.add.at(mix,ix,data)
# Original 12-bar impressionistic progression, soft plucks and luminous pads.
chords=[[48,55,62,64,69],[45,52,59,60,64],[41,48,55,57,62],[43,50,57,59,64],[46,53,60,62,65],[48,55,62,65,69],[45,52,60,62,67],[43,50,55,59,62],[40,47,55,57,62],[41,48,55,60,64],[43,50,57,62,65],[48,55,62,64,69]]
motifs=[[72,76,74,69],[67,72,71,64],[65,69,74,72],[67,74,71,69],[70,77,74,65],[76,74,79,72],[72,76,74,67],[71,74,67,64],[64,67,74,71],[65,72,69,67],[74,77,72,67],[76,74,69,72]]
for b,ch in enumerate(chords):
    st=b*4*beat
    for j,p in enumerate(ch):note(p,st+(j%3)*.012,4*beat+.58,.025 if j else .06,'pad')
    for j,p in enumerate(ch[1:]):note(p+12,st+(j+.5)*beat,.95,.06,'pluck')
    for j,p in enumerate(motifs[b]):note(p,st+([0.25,1.25,2.5,3.25][j])*beat,1.3,.10 if j==0 else .075)
# subtle circular room reflections for smooth looping
mix=mix+.14*np.roll(mix,int(.18*SR))+.07*np.roll(mix,int(.37*SR))
mix=np.tanh(mix*1.25)*.82
with wave.open('/tmp/gq-life.wav','wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/gq-life.wav','-codec:a','libmp3lame','-b:a','96k','audio/life.mp3'],check=True)
