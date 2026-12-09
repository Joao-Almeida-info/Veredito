import numpy as np, wave
SR=44100;T=20.0;N=int(SR*T);L=np.zeros(N);R=np.zeros(N)
def tt(d):return np.arange(int(SR*d))/SR
def env(n,a=.005,r=.05):
    e=np.ones(n);ai=min(n,max(1,int(a*SR)));ri=min(n,max(1,int(r*SR)));e[:ai]=np.linspace(0,1,ai);e[-ri:]*=np.linspace(1,0,ri);return e
def sq(f,d,duty=.5,g=.15):
    x=tt(d);ph=(x*f)%1;s=np.where(ph<duty,1.0,-1.0);return s*env(len(x))*g
def sweep(f0,f1,d,g=.15,duty=.5):
    x=tt(d);f=np.geomspace(f0,f1,len(x));ph=np.cumsum(f)/SR%1;return np.where(ph<duty,1.,-1.)*env(len(x),.002,.03)*g
def tri(f,d,g=.25):
    x=tt(d);ph=(x*f)%1;return (4*np.abs(ph-.5)-1)*env(len(x),.003,.03)*g
def noise(d,g=.2,dec=20):
    x=tt(d);rng=np.random.default_rng(int(d*1e4));s=np.sign(rng.standard_normal(len(x)));s=np.repeat(s[::8],8)[:len(x)];return s*np.exp(-x*dec)*g
def add(sig,t,pan=0):
    i=int(t*SR);j=min(N,i+len(sig));
    if i>=N:return
    L[i:j]+=sig[:j-i]*(1-max(0,pan));R[i:j]+=sig[:j-i]*(1+min(0,pan))
nf=lambda n:440*2**((n-69)/12)
# ligar
add(sweep(60,1800,.38,.10),0);add(noise(.35,.05,6),0)
for k,n in enumerate([69,76,81]):add(sq(nf(n),.08,.25,.10),.42+k*.09)
add(sq(nf(83),.07,.5,.13),.75);add(sq(nf(88),.25,.5,.13),.82)
b=60/150/2
prog=[(57,[69,72,76]),(53,[65,69,72]),(48,[67,72,76]),(55,[67,71,74])]
def bar(t0,root,ch,dr=True):
    for i in range(8):
        add(tri(nf(root if i%2==0 else root+12),b*.9,.22),t0+i*b)
        add(sq(nf(ch[i%3]+12),b*.45,.125,.04),t0+i*b+b/2,.3)
        if dr:
            if i%4==0:add(sweep(150,45,.12,.18),t0+i*b)
            if i%4==2:add(noise(.15,.10,25),t0+i*b)
            add(noise(.03,.03,80),t0+i*b+b/2,-.3)
t=1.0
while t<19.35:
    for root,ch in prog:
        if t>=19.35:break
        bar(t,root,ch,dr=not(9.4<=t<9.8));t+=8*b
mel=[76,None,79,None,81,79,76,None,74,None,76,None,72,None,None,None]
for rep in range(2):
    for k,n in enumerate(mel):
        if n:add(sq(nf(n+12),b*.8,.5,.045),2.6+rep*16*b+k*b,-.2)
for tj in [2.0,3.45,4.9,6.35,7.8]:add(sweep(300,1200,.18,.10,.25),tj)
for tl in [2.55,4.0,5.45,6.9]:
    add(sweep(180,60,.07,.14),tl)
    for k,n in enumerate([72,76,79]):add(sq(nf(n+12),.06,.5,.07),tl+.05+k*.05)
for tc in [2.23,3.66,5.09,6.54,7.95]:add(sq(nf(95),.05,.5,.08),tc);add(sq(nf(100),.18,.5,.08),tc+.05)
add(sq(nf(60),.06,.5,.14),8.15);add(noise(.06,.1,40),8.15)
for k,n in enumerate([72,76,79,84,88,91]):add(sq(nf(n),.07,.5,.08),8.22+k*.06)
add(noise(.9,.22,4),9.4);add(sweep(220,30,.6,.25),9.4)
for k,n in enumerate([69,73,76,81]):add(sq(nf(n),.25,.5,.09),9.6+k*.07)
for k in range(int((15.0-12.3)*6)):add(sq(nf(96),.02,.5,.04),12.3+k/6)
add(sweep(300,1200,.2,.10,.25),16.6)
for k,n in enumerate([72,76,79,84,79,84]):add(sq(nf(n),.14 if k<5 else .5,.5,.11),16.75+k*.12)
add(sweep(1800,50,.45,.12),19.4);add(noise(.4,.06,6),19.4)
m=np.max(np.abs(np.stack([L,R])));L/=m/0.89;R/=m/0.89
fade=int(SR*.3);L[-fade:]*=np.linspace(1,0,fade);R[-fade:]*=np.linspace(1,0,fade)
d=(np.stack([L,R],1)*32767).astype('<i2')
w=wave.open('chip13.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes());w.close();print('ok')
