import numpy as np, wave
SR=44100;T=25.0;N=int(SR*T);L=np.zeros(N);Rr=np.zeros(N)
rng=np.random.default_rng(7)
def add(sig,t,g=1.0,pan=0.0):
    i=int(t*SR);n=min(len(sig),N-i)
    if n<=0:return
    L[i:i+n]+=sig[:n]*g*(1-max(pan,0));Rr[i:i+n]+=sig[:n]*g*(1+min(pan,0))
def env(n,a,d):
    t=np.arange(n)/SR;return np.minimum(1,t/max(a,1e-4))*np.exp(-t/d)
def lp(x,c):
    y=np.zeros_like(x);a=c;acc=0.0
    for i in range(len(x)):acc+=a*(x[i]-acc);y[i]=acc
    return y
def kick():
    n=int(.42*SR);t=np.arange(n)/SR;f=45+110*np.exp(-t*28);ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*7.5)*1.0+ (rng.standard_normal(n)*np.exp(-t*300))*.15
def clap():
    n=int(.25*SR);x=rng.standard_normal(n);x=x-lp(x,.08);e=np.zeros(n)
    for k,o in enumerate([0,.011,.022]):i=int(o*SR);e[i:]+=np.exp(-np.arange(n-i)/SR*(60 if k<2 else 16))
    return x*e*.5
def hat(o=False):
    n=int((.18 if o else .05)*SR);x=rng.standard_normal(n);x=x-lp(x,.5);return x*np.exp(-np.arange(n)/SR*(18 if o else 70))*.18
def pluck(f,dur=.22,g=.16):
    n=int(dur*SR);t=np.arange(n)/SR;s=2*((t*f)%1)-1;s+=.5*(2*((t*f*1.005)%1)-1)
    return lp(s,.18)*np.exp(-t*14)*g
def sub(f,dur):
    n=int(dur*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*f*t)*np.minimum(1,t/.01)*np.exp(-t*2.5)*.45
def whoosh(dur=.35,g=.25,up=True):
    n=int(dur*SR);x=rng.standard_normal(n);t=np.linspace(0,1,n);e=np.sin(np.pi*t)**2
    y=lp(x,.05+.25*(t if up else 1-t).mean());return (x-lp(x,.3))*e*g*.6+y*e*g
def boom(g=.9):
    n=int(1.2*SR);t=np.arange(n)/SR;f=38+60*np.exp(-t*10);ph=2*np.pi*np.cumsum(f)/SR
    nz=rng.standard_normal(n);nz=lp(nz,.04)
    return (np.sin(ph)*np.exp(-t*3.2)+nz*np.exp(-t*6)*1.5)*g
def tick(f=2400,g=.12):
    n=int(.03*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*f*t)*np.exp(-t*160)*g
def shimmer(g=.25):
    n=int(1.6*SR);t=np.arange(n)/SR;y=np.zeros(n)
    for k,f in enumerate([1318.5,1567.98,1975.5,2637,3135.96]):
        d=int(k*.06*SR);y[d:]+=np.sin(2*np.pi*f*t[:n-d])*np.exp(-t[:n-d]*2.6)
    return y*g/3
def sad(g=.3):
    y=[]
    for k,(f,d) in enumerate([(392,.22),(370,.22),(349,.22),(330,.7)]):
        n=int(d*SR);t=np.arange(n)/SR;vib=1+.012*np.sin(2*np.pi*6*t)*(k==3)
        s=2*((np.cumsum(f*vib)/SR)%1)-1;y.append(lp(s,.08)*np.minimum(1,t/.02)*np.exp(-t*(1.5 if k==3 else 4)))
    return np.concatenate(y)*g
def riser(dur,g=.3):
    n=int(dur*SR);t=np.linspace(0,1,n);x=rng.standard_normal(n);y=np.zeros(n);acc=0
    for i in range(n):
        a=.01+.4*t[i]**2;acc+=a*(x[i]-acc);y[i]=acc
    return y*t**1.5*g*3
# ----- música (120 BPM) -----
B=.5;prog=[(220,[440,523.25,659.25]),(174.61,[349.23,440,523.25]),(261.63,[523.25,659.25,783.99]),(196,[392,493.88,587.33])]
mute=lambda t:(14.7<=t<15.2)
for b in range(2,50):
    t=b*B
    if mute(t):continue
    add(kick(),t,.95)
    if b%2==1:add(clap(),t,.8)
    root,ch=prog[(b//4)%4]
    if b%4==0:add(sub(root/2,2*B*.98),t,1.0)
    for k in range(2):
        tt=t+k*B/2
        if not mute(tt):add(hat(k==1 and b%4==3),tt,1,pan=.3)
    if b>=6:
        for k in range(4):
            tt=t+k*B/4
            if not mute(tt) and tt<24.4:add(pluck(ch[(b*4+k)%3]*(2 if k==3 else 1)),tt,1,pan=(-.4 if k%2 else .4))
# ----- efeitos -----
add(riser(1.0,.35),0.0)
for i in range(5):add(whoosh(.25,.18),.12*i,1,pan=(-.5+.25*i)); add(tick(1800,.15),.12*i+.3)
add(boom(1.0),1.0)
add(whoosh(.25,.2),1.95);add(whoosh(.25,.2),2.45)
R=[3.0,5.5,8.0,10.5,13.5];ends=[5.5,8.0,10.5,13.5,16.5]
for k,a in enumerate(R):
    add(whoosh(.35,.3),a-.05)
    # roleta
    tt=a+.3
    while tt<a+1.18:
        add(tick(2200+400*((tt*7)%1),.13),tt,1,pan=((tt*13)%1-.5)*.6)
        tt+=0.045+0.13*((tt-a-.3)/.9)**2
    add(boom(.85 if k<3 else 1.0),a+1.2)
    if k==3:add(shimmer(.45),a+1.2)
    if k==4:add(sad(.35),a+1.3)
    add(whoosh(.3,.18,False),ends[k]-.3)
for k,a in enumerate([17,17.5,18,18.5,19]):add(tick(900+300*k,.22),a);add(tick(1800+600*k,.1),a+.02)
add(shimmer(.35),19.0);add(boom(.5),19.0)
add(whoosh(.4,.25),20.45)
for k in range(26):
    tt=20.5+1.2*((k+1)/26)**(1/0.55)
    if tt<21.7:add(tick(2000,.1),tt)
add(riser(.6,.25),21.9);add(boom(1.0),22.5);add(shimmer(.3),22.5)
for a in [22.75,23.05,23.35]:add(whoosh(.2,.15),a-.08)
# fade final
fe=np.ones(N);i0=int(24.0*SR);fe[i0:]=np.linspace(1,0,N-i0)
L*=fe;Rr*=fe
m=max(np.abs(L).max(),np.abs(Rr).max());L=np.tanh(L/m*1.3)/np.tanh(1.3)*.89;Rr=np.tanh(Rr/m*1.3)/np.tanh(1.3)*.89
st=np.stack([L,Rr],1);w=wave.open('som.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((st*32767).astype('<i2').tobytes());w.close();print('ok')
