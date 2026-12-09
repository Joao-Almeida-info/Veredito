import numpy as np, wave
from scipy.signal import lfilter
SR=44100;T=15.0;N=int(SR*T);L=np.zeros(N);R=np.zeros(N)
nf=lambda n:440*2**((n-69)/12)
rng=np.random.default_rng(3)
def add(sig,t,pan=0):
    i=int(t*SR);j=min(N,i+len(sig))
    if i>=N:return
    L[i:j]+=sig[:j-i]*(1-max(0,pan));R[i:j]+=sig[:j-i]*(1+min(0,pan))
def flute(n,d,g=.22):
    x=np.arange(int(SR*d))/SR;f=nf(n)
    vib=1+.006*np.sin(2*np.pi*5.2*x)*np.clip((x-.25)/.3,0,1)
    ph=2*np.pi*np.cumsum(f*vib)/SR
    s=np.sin(ph)+.18*np.sin(2*ph)+.06*np.sin(3*ph)
    br=lfilter([.05],[1,-.95],rng.standard_normal(len(x)))*.6
    a=np.clip(x/.08,0,1);r=np.clip((d-x)/.18,0,1);env=a*r*(1-.15*np.clip(x/d,0,1))
    return (s+br)*env*g
def pad(ns,d,g=.05):
    x=np.arange(int(SR*d))/SR;s=sum(np.sin(2*np.pi*nf(n)*x)+.3*np.sin(4*np.pi*nf(n)*x) for n in ns)
    env=np.clip(x/.8,0,1)*np.clip((d-x)/.8,0,1);return s*env*g
def harp(n,g=.08):
    x=np.arange(int(SR*1.2))/SR;f=nf(n);s=np.sin(2*np.pi*f*x)+.4*np.sin(4*np.pi*f*x)*np.exp(-x*6);return s*np.exp(-x*3.5)*g
beat=0.75
mel=[(74,2),(78,1),(81,2),(83,1),(81,3),(79,1),(78,1),(76,1),(74,2),(71,1),(74,1),(76,1),(78,3)]
t=0.0
for n,d in mel:add(flute(n,d*beat*1.02),t,.15);t+=d*beat
chords=[[62,66,69],[59,62,66],[55,59,62],[57,61,64],[62,66,69]]
for k,c in enumerate(chords):
    add(pad([n-12 for n in c],4*beat+.6),k*4*beat,-.1)
    for i in range(4):add(harp(c[i%3]+(12 if i==3 else 0)),k*4*beat+i*beat,-.35+i*.2)
# vento
wn=lfilter([.02],[1,-.985],rng.standard_normal(N));tt=np.arange(N)/SR;wn*=(.6+.4*np.sin(2*np.pi*tt*3/T))*1.4
L+=wn*.9;R+=np.roll(wn,500)*.9
# passarinhos
for tb in [3.1,9.4]:
    for k in range(3):
        x=np.arange(int(SR*.09))/SR;f=3200+1400*np.sin(np.pi*x/.09);s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*x/.09)*.05;add(s,tb+k*.13,.6)
m=np.max(np.abs(np.stack([L,R])));L/=m/0.85;R/=m/0.85
fi=int(SR*.4);L[:fi]*=np.linspace(0,1,fi);R[:fi]*=np.linspace(0,1,fi);fo=int(SR*.8);L[-fo:]*=np.linspace(1,0,fo);R[-fo:]*=np.linspace(1,0,fo)
d=(np.stack([L,R],1)*32767).astype('<i2')
w=wave.open('flute14.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes());w.close();print('ok')
