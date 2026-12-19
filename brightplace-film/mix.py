import subprocess, os, numpy as np, sys
import json
HERE=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(HERE,'cache','sfx')+os.sep; SR=48000; BEAT=0.6733; B=lambda k: 7.0+k*BEAT; DUR=36.0; N=int(SR*DUR)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
cache={}
def sfx(i):
    if i not in cache: cache[i]=load(S+f'{i}.mp3')
    return cache[i]
bus=np.zeros((N,2),np.float32)
def put(i,at,g=0,length=None,fout=0.0,peak=False,fin=0.0,pan=0.0):
    s=(sfx(i) if isinstance(i,int) else i).copy()*10**(g/20)
    if length: s=s[:int(length*SR)]
    if fin: k=min(len(s),int(fin*SR)); s[:k]*=np.linspace(0,1,k)[:,None]
    if fout: k=min(len(s),int(fout*SR)); s[len(s)-k:]*=np.linspace(1,0,k)[:,None]
    if pan: s[:,0]*=1-max(0,pan); s[:,1]*=1+min(0,pan)
    if peak: at-=np.argmax(np.abs(s).sum(1))/SR
    a=int(at*SR)
    if a<0: s=s[-a:]; a=0
    e=min(N,a+len(s));
    if e>a: bus[a:e]+=s[:e-a]
# ---- music: Mixkit "Uplifting Bass" (726); drop at 14.629s -> 7.0s
m=load(os.path.join(HERE,'cache','music_726.mp3')); off=int((14.629-7.0)*SR); mus=m[off:off+N].copy()
env=np.ones(N,np.float32); t=np.arange(N)/SR
env[t<6.8]=10**(-6/20)                                  # quiet bed under the hook
env[(t>=6.8)&(t<7.0)]=0.0                                # breath before the drop
k=t>=34.6; env[k]=np.clip(1-(t[k]-34.6)/1.4,0,1)        # tail fade
mus*=env[:,None]; mus*=10**(-2/20)
# ---- hook
put(1177,0.0,-14,length=7.0,fin=1.0,fout=0.3)             # low room drone
put(1530,0.25,-10); put(1143,0.12,-9,peak=True); put(2299,0.3,-10)
FEE_T=[1.95,2.5,2.98,3.4,3.78,4.12,4.42,4.68]; wh=[1492,1490,1491,1492,1490,1491,1492,1490]; coin=[1993,2003]
for i,ft in enumerate(FEE_T):
    land=ft+0.2; pan=[-.5,.5,.6,-.6,.4,-.6,.1,-.1][i]
    put(wh[i],land,-11,peak=True,pan=pan)
    put(772,land,-10)
    put(coin[i%2],land+0.02,-14,pan=pan*0.5)
    put(2577,land+0.1,-20)
put(786,3.6,-15,length=3.2,fin=0.8,fout=0.2)            # suspense swell
put(2300,5.05,-7)                                         # "Real rent" sub knock
put(498,5.1,-9)                                           # heartbeat
put(677,5.95,-8,length=0.85,fout=0.1)                     # glass cracking tension
put(790,6.8,-6,peak=True)                                 # riser peaks into the breath
# ---- shatter + drop
put(759,7.0,-3,peak=True); put(3208,7.0,-7,peak=True); put(788,7.0,-5,peak=True,length=3.5,fout=1.2); put(1143,7.0,-8,peak=True); put(2300,7.0,-6,peak=True)
put(172,7.25,-12)                                         # glass debris settling
put(2350,7.15,-13)                                        # wordmark sparkle
put(2364,B(1.6),-17)
put(369,7.0,-27,fin=1.5,length=29,fout=1.5)               # golden-hour city air
# ---- feature beats
for b in [4,10,16,22]:
    put(1492,B(b),-10,peak=True); put(2299,B(b),-13)
# hook cuts + paper throw
for ct in [2.4,4.8]: put(1492,ct,-11,peak=True); put(2299,ct,-12)
put(2380,5.75,-9)
# UI beats: phone/window flies in, cursor clicks on taps, soft UI pops
UI=json.load(open(os.path.join(HERE,'uiclips.json')))
for i,c in enumerate(UI):
    s0=B(4+6*i); put(1474,s0+0.05,-16); put(2358,s0+0.55,-18)
    for tp in c.get('taps',[]): put(2568,s0+tp[0]+0.04,-7); put(1125,s0+tp[0]+0.08,-16)
    put(175,s0+0.45,-20)
# montage words
for kb in range(4):
    st=B(28)+kb*BEAT*0.9; put(3115,st,-11,peak=True); put(2299,st+0.02,-12)
# honest tag
put(1530,B(31.6)+0.05,-11); put(2350,B(31.6),-16)
for j in range(8): put(2577,B(32)+0.3+j*0.12,-21)
put(1120,B(33)+0.25,-9)
# end card
put(2900,B(39),-11,length=3.0,fout=1.2); put(3109,B(39)+0.3,-13,fout=1.5)
mix=mus+bus
pk=np.abs(mix).max(); mix*=0.89/pk if pk>0.89 else 1
wav=os.path.join(HERE,'mix.wav')
raw=os.path.join(HERE,'raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',raw],input=mix.astype(np.float32).tobytes(),check=True)
import re as _r
o=subprocess.run(['ffmpeg','-i',raw,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
I=float(_r.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]); g=-14.0-I+1.0
subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-af',f'volume={g}dB,alimiter=limit=0.84:attack=3:release=60:level=false','-ar',str(SR),wav],check=True)
print('ok')
