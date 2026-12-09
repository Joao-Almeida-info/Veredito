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

from scipy.signal import lfilter as lf
beat=0.85
mel=[(69,2),(72,1),(76,2),(74,1),(72,3),(69,1),(67,1),(69,1),(64,4)]
t=0.6
for n,d in mel:add(flute(n,d*beat*1.02,.18),t,.15);t+=d*beat
chords=[[57,60,64],[53,57,60],[55,59,62],[52,55,59],[57,60,64]]
for k,c in enumerate(chords):
    add(pad([n-12 for n in c],3.6,.045),k*3.0,-.1)
    for j in range(4):add(harp(c[j%3]+(12 if j==3 else 0),.06),k*3.0+j*.75,-.35+j*.2)
# fogueira: chiado baixo + estalos
ruido=lf([1],[1,-.985],rng.standard_normal(N))*.012
mod=1+.4*np.sin(2*np.pi*.7*np.arange(N)/SR)
L+=ruido*mod;R+=ruido*mod*.9
for k in range(140):
    tt=rng.uniform(0,T-.1);x=np.arange(int(SR*.03))/SR;s=rng.standard_normal(len(x))*np.exp(-x*(180+rng.uniform(0,200)))*rng.uniform(.05,.25)
    add(np.diff(np.concatenate([[0],s])),tt,rng.uniform(-.6,.6))
m=np.stack([L,R],1);m/=np.abs(m).max()*1.15
fo=int(.4*SR);m[:fo]*=np.linspace(0,1,fo)[:,None];m[-fo:]*=np.linspace(1,0,fo)[:,None]
import wave
wv=wave.open('fogueira.wav','wb');wv.setnchannels(2);wv.setsampwidth(2);wv.setframerate(SR);wv.writeframes((m*32767).astype('<i2').tobytes());wv.close();print('ok')
