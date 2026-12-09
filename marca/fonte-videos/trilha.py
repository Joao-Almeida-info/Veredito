# Trilha e efeitos sintetizados (sem direitos autorais). Uso: from trilha import *; M=Mix(T); ...; M.save('x.wav')
import numpy as np, wave
SR=44100
_rng=np.random.default_rng(7)
def lp(x,c):
    y=np.empty_like(x);acc=0.0
    for i in range(len(x)):acc+=c*(x[i]-acc);y[i]=acc
    return y
def kick():
    n=int(.42*SR);t=np.arange(n)/SR;f=45+110*np.exp(-t*28);ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*7.5)+(_rng.standard_normal(n)*np.exp(-t*300))*.15
def clap():
    n=int(.25*SR);x=_rng.standard_normal(n);x=x-lp(x,.08);e=np.zeros(n)
    for k,o in enumerate([0,.011,.022]):i=int(o*SR);e[i:]+=np.exp(-np.arange(n-i)/SR*(60 if k<2 else 16))
    return x*e*.5
def hat(o=False):
    n=int((.18 if o else .05)*SR);x=_rng.standard_normal(n);x=x-lp(x,.5);return x*np.exp(-np.arange(n)/SR*(18 if o else 70))*.18
def pluck(f,dur=.22,g=.16,c=.18):
    n=int(dur*SR);t=np.arange(n)/SR;s=2*((t*f)%1)-1;s+=.5*(2*((t*f*1.005)%1)-1)
    return lp(s,c)*np.exp(-t*14)*g
def sub(f,dur):
    n=int(dur*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*f*t)*np.minimum(1,t/.01)*np.exp(-t*2.5)*.45
def whoosh(dur=.35,g=.25):
    n=int(dur*SR);x=_rng.standard_normal(n);t=np.linspace(0,1,n);e=np.sin(np.pi*t)**2
    return (x-lp(x,.3))*e*g*.6+lp(x,.12)*e*g
def boom(g=.9):
    n=int(1.2*SR);t=np.arange(n)/SR;f=38+60*np.exp(-t*10);ph=2*np.pi*np.cumsum(f)/SR
    nz=lp(_rng.standard_normal(n),.04);return (np.sin(ph)*np.exp(-t*3.2)+nz*np.exp(-t*6)*1.5)*g
def tick(f=2400,g=.12):
    n=int(.03*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*f*t)*np.exp(-t*160)*g
def key(g=.1):
    n=int(.03*SR);x=_rng.standard_normal(n);x=x-lp(x,.4);return x*np.exp(-np.arange(n)/SR*120)*g+tick(3200,g*.5)[:n]
def shimmer(g=.25):
    n=int(1.6*SR);t=np.arange(n)/SR;y=np.zeros(n)
    for k,f in enumerate([1318.5,1567.98,1975.5,2637,3135.96]):
        d=int(k*.06*SR);y[d:]+=np.sin(2*np.pi*f*t[:n-d])*np.exp(-t[:n-d]*2.6)
    return y*g/3
def ding(f=1760,g=.25):
    n=int(1.0*SR);t=np.arange(n)/SR;return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*4)*g
def buzz(g=.3,dur=.4):
    n=int(dur*SR);t=np.arange(n)/SR;s=np.sign(np.sin(2*np.pi*110*t))+.5*np.sign(np.sin(2*np.pi*117*t));return lp(s,.2)*np.minimum(1,t/.01)*np.exp(-t*3)*g
def sad(g=.3):
    y=[]
    for k,(f,d) in enumerate([(392,.22),(370,.22),(349,.22),(330,.7)]):
        n=int(d*SR);t=np.arange(n)/SR;vib=1+.012*np.sin(2*np.pi*6*t)*(k==3)
        s=2*((np.cumsum(f*vib)/SR)%1)-1;y.append(lp(s,.08)*np.minimum(1,t/.02)*np.exp(-t*(1.5 if k==3 else 4)))
    return np.concatenate(y)*g
def riser(dur,g=.3):
    n=int(dur*SR);t=np.linspace(0,1,n);x=_rng.standard_normal(n);y=np.empty(n);acc=0
    for i in range(n):a=.01+.4*t[i]**2;acc+=a*(x[i]-acc);y[i]=acc
    return y*t**1.5*g*3
PROGS={
 'am':[(220,[440,523.25,659.25]),(174.61,[349.23,440,523.25]),(261.63,[523.25,659.25,783.99]),(196,[392,493.88,587.33])],
 'em':[(164.81,[329.63,392,493.88]),(130.81,[261.63,329.63,392]),(196,[392,493.88,587.33]),(146.83,[293.66,369.99,440])],
 'dm':[(146.83,[293.66,349.23,440]),(116.54,[233.08,293.66,349.23]),(174.61,[349.23,440,523.25]),(130.81,[261.63,329.63,392])],
 'fm':[(174.61,[349.23,415.3,523.25]),(138.59,[277.18,349.23,415.3]),(207.65,[415.3,523.25,622.25]),(155.56,[311.13,392,466.16])],
}
class Mix:
    def __init__(s,T):s.T=T;s.N=int(SR*T);s.L=np.zeros(s.N);s.R=np.zeros(s.N)
    def add(s,sig,t,g=1.0,pan=0.0):
        i=int(t*SR);n=min(len(sig),s.N-i)
        if n<=0 or i<0:return
        s.L[i:i+n]+=sig[:n]*g*(1-max(pan,0));s.R[i:i+n]+=sig[:n]*g*(1+min(pan,0))
    def music(s,prog='am',bpm=120,start_beat=2,end=None,mutes=(),pluck_from=6,c=.18):
        B=60/bpm;P=PROGS[prog];end=end or s.T
        m=lambda t:any(a<=t<b for a,b in mutes)
        b=start_beat
        while b*B<end:
            t=b*B
            if not m(t):
                s.add(kick(),t,.95)
                if b%2==1:s.add(clap(),t,.8)
                root,ch=P[(b//4)%4]
                if b%4==0:s.add(sub(root/2,2*B*.98),t,1.0)
                for k in range(2):
                    tt=t+k*B/2
                    if not m(tt):s.add(hat(k==1 and b%4==3),tt,1,pan=.3)
                if b>=pluck_from:
                    for k in range(4):
                        tt=t+k*B/4
                        if not m(tt) and tt<end-.6:s.add(pluck(ch[(b*4+k)%3]*(2 if k==3 else 1),c=c),tt,1,pan=(-.4 if k%2 else .4))
            b+=1
    def roulette(s,a,b,base=2200):
        tt=a
        while tt<b:
            s.add(tick(base+400*((tt*7)%1),.13),tt,1,pan=((tt*13)%1-.5)*.6);tt+=0.045+0.13*((tt-a)/max(b-a,.1))**2
    def save(s,path,fade_from=None):
        L,R=s.L,s.R
        if fade_from:
            fe=np.ones(s.N);i0=int(fade_from*SR);fe[i0:]=np.linspace(1,0,s.N-i0);L=L*fe;R=R*fe
        m=max(np.abs(L).max(),np.abs(R).max());L=np.tanh(L/m*1.3)/np.tanh(1.3)*.89;R=np.tanh(R/m*1.3)/np.tanh(1.3)*.89
        st=np.stack([L,R],1);w=wave.open(path,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((st*32767).astype('<i2').tobytes());w.close()
