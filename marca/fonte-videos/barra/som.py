import numpy as np, wave
import json
C=json.load(open('cues.json'))
SR=44100;T=C['total'];N=int(SR*T);L=np.zeros(N);R=np.zeros(N)
B=60/150  # 0.4 s por batida, compasso = 1.6 s
rng=np.random.default_rng(7)
def tt(d):return np.arange(int(SR*d))/SR
def env(n,a=.004,r=.06):
    e=np.ones(n);ai=min(n,max(1,int(a*SR)));ri=min(n,max(1,int(r*SR)));e[:ai]=np.linspace(0,1,ai);e[-ri:]*=np.linspace(1,0,ri);return e
def add(sig,t,pan=0.0,g=1.0):
    i=int(t*SR)
    if i>=N:return
    j=min(N,i+len(sig));s=sig[:j-i]*g
    L[i:j]+=s*(1-max(0,pan));R[i:j]+=s*(1+min(0,pan))
nf=lambda n:440*2**((n-69)/12)
def saw(f,d,det=(0,),g=.1):
    x=tt(d);s=sum(2*((x*f*2**(c/1200))%1)-1 for c in det)/len(det);return s*env(len(x),.004,.05)*g
def kick(g=.9):
    x=tt(.32);f=np.geomspace(160,42,len(x));ph=np.cumsum(f)/SR;return np.sin(2*np.pi*ph)*np.exp(-x*9)*g
def clap(g=.35):
    x=tt(.22);n=rng.standard_normal(len(x));e=np.exp(-x*22)
    for k in (1,2):e+=np.exp(-np.clip(x-.012*k,0,None)*60)*(x>.012*k)*.6
    return n*e*g*.5
def hat(g=.12,d=.05):
    x=tt(d);n=rng.standard_normal(len(x));n=np.diff(np.concatenate([[0],n]));return n*np.exp(-x*70)*g
def whoosh(d=.7,g=.35,up=True):
    x=tt(d);n=rng.standard_normal(len(x));
    # filtro simples variando: média móvel de tamanho decrescente
    out=np.zeros_like(n);k0,k1=(40,3) if up else (3,40)
    ks=np.linspace(k0,k1,len(x)).astype(int);cs=np.cumsum(np.concatenate([[0],n]))
    idx=np.arange(len(x));lo=np.clip(idx-ks,0,None);out=(cs[idx+1]-cs[lo])/np.maximum(1,idx+1-lo)
    e=np.sin(np.linspace(0,np.pi,len(x)))**1.5
    return out*e*g*4
def pop(f=900,g=.35):
    x=tt(.12);fr=np.geomspace(f*1.8,f,len(x));ph=np.cumsum(fr)/SR;return np.sin(2*np.pi*ph)*np.exp(-x*35)*g
def ding(g=.3):
    x=tt(1.2);s=sum(np.sin(2*np.pi*nf(n)*x)*a for n,a in ((88,1),(95,.5),(100,.3)));return s*np.exp(-x*3.5)*g
def riser(d,g=.25):
    x=tt(d);f=np.geomspace(200,2400,len(x));ph=np.cumsum(f)/SR;s=(2*(ph%1)-1)*.5+rng.standard_normal(len(x))*.3
    return s*(x/d)**2*g
def impact(g=1.0):
    x=tt(1.6);f=np.geomspace(120,30,len(x));ph=np.cumsum(f)/SR;b=np.sin(2*np.pi*ph)*np.exp(-x*2.2)
    n=rng.standard_normal(len(x))*np.exp(-x*6)*.35;return (b+n)*g
prog=[(45,[57,60,64]),(41,[57,60,65]),(48,[55,60,64]),(43,[55,59,62])]  # Am F C G
def compasso(t0,i,kick_on=True,bass=True,arp=True,hats=True,clap_on=True,arpg=.05):
    root,ch=prog[i%4]
    for b in range(4):
        tb=t0+b*B
        if kick_on:add(kick(),tb)
        if clap_on and b in (1,3):add(clap(),tb)
        if hats:
            add(hat(.10),tb+B/2,.4);add(hat(.05),tb+B/4,-.4);add(hat(.05),tb+3*B/4,-.4)
        if bass:
            for s in range(2):add(saw(nf(root+(12 if s else 0)),B/2*.9,(-8,8),.16),tb+s*B/2)
        if arp:
            notas=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+24]
            for s in range(4):add(saw(nf(notas[(b*4+s)%4]),B/4*.85,(-12,0,12),arpg),tb+s*B/4,.25 if s%2 else -.25)
# 0 - 3.2 gancho: arpejo e chimbal, sobe pro drop
for i in range(2):compasso(i*1.6,i,kick_on=False,bass=False,clap_on=False,arpg=.06)
add(riser(1.6),1.6)
def slide(d,g=.22):
    # som de deslizar o dedo na barra: assobio que sobe + chiado suave
    x=tt(d+.12);f=np.geomspace(500,1400,len(x));ph=np.cumsum(f)/SR
    e=np.sin(np.linspace(0,np.pi,len(x)))**.8
    return (np.sin(2*np.pi*ph)*.6+whoosh(d+.12,1)[:len(x)]*.15)*e*g
def alerta(g=.28):
    out=np.zeros(int(SR*.9))
    for k,f in enumerate((1318,988,1318,988)):
        x=tt(.2);s=np.sign(np.sin(2*np.pi*f*x))*env(len(x),.003,.04)*.5;i=int(k*.2*SR);out[i:i+len(s)]+=s[:len(out)-i]
    return out*g
FIM=C['fim']
t=3.2;i=0
while t<FIM-.01:
    quebra=FIM-1.6<=t<FIM-.01
    compasso(t,i,kick_on=not quebra,bass=not quebra,clap_on=not quebra,hats=True,arpg=.055 if t<14.4 else .07)
    t+=1.6;i+=1
add(riser(1.6,.3),FIM-1.6)
add(impact(),FIM)
for n in (57,60,64,69):add(saw(nf(n),T-FIM,(-10,0,10),.05),FIM)
for b in range(int((T-FIM)/B)):add(hat(.06),FIM+b*B+B/2,.3)
add(whoosh(.6,.4),2.6);add(impact(.7),3.2)
add(whoosh(.5,.3),6.0)
for a,b in C['drags']:add(slide(b-a),a-.05)
for tp in C['paginas']:add(whoosh(.35,.10),tp-.05)
bf0=C['bf'][0];add(impact(.55),bf0+.36);add(alerta(),bf0+.4)
add(whoosh(.5,.35),14.0);add(whoosh(.5,.35),20.4);add(ding(.35),23.2)
m=np.stack([L,R],1);m=np.tanh(m*1.3);m/=np.abs(m).max()*1.08
fo=int(.8*SR);m[-fo:]*=np.linspace(1,0,fo)[:,None]
w=wave.open('trilha.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
print('ok',T)
