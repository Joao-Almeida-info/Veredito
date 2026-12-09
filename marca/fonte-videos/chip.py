import numpy as np, wave
SR=44100;T=18.0;N=int(SR*T);L=np.zeros(N);R=np.zeros(N)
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
add(sweep(60,1800,.55,.10),0);add(noise(.5,.05,4),0)
# jingle do título (lá menor)
for k,n in enumerate([69,72,76,81,79,81]):add(sq(nf(n),.11,.25,.10),.65+k*.12)
# ficha
add(sq(nf(83),.07,.5,.13),2.05);add(sq(nf(88),.3,.5,.13),2.12)
# música: 150 bpm, colcheia de 0.2s
b=60/150/2
prog=[(57,[69,72,76]),(53,[65,69,72]),(48,[67,72,76]),(55,[67,71,74])]
def bar(t0,root,ch,dr=True):
    for i in range(8):
        add(tri(nf(root if i%2==0 else root+12),b*.9,.22),t0+i*b)
        add(sq(nf(ch[i%3]+12),b*.45,.125,.045),t0+i*b+b/2,.3)
        if dr:
            if i%4==0:add(sweep(150,45,.12,.18),t0+i*b)
            if i%4==2:add(noise(.15,.10,25),t0+i*b)
            add(noise(.03,.03,80),t0+i*b+b/2,-.3)
t=2.6
while t<17.25:
    for root,ch in prog:
        if t>=17.25:break
        bar(t,root,ch,dr=not(6.6<=t<8.4));t+=8*b
# melodia por cima nas fases
mel=[76,74,72,74,76,76,76,None,74,74,74,None,76,79,79,None]
for k,n in enumerate(mel):
    if n:add(sq(nf(n+12),b*.8,.5,.05),10.2+k*b,-.2)
# cursor das fases
for k in range(4):add(sq(nf(84),.05,.25,.12),3.0+k*.85);add(sq(nf(91),.06,.25,.10),3.06+k*.85)
add(sweep(400,2400,.25,.10),6.35)
# carregando
for k in range(17):add(sq(nf(60+k),.05,.5,.08),6.8+k*1.5/17)
# 13 dias
add(noise(.9,.22,4),8.4);add(sweep(220,30,.6,.25),8.4)
for k,n in enumerate([69,73,76,81]):add(sq(nf(n),.25,.5,.09),8.6+k*.07)
# letras
for k in range(int((13.6-10.2)*6)):add(sq(nf(96),.02,.5,.04),10.2+k/6)
# fanfarra final
for k,n in enumerate([72,76,79,84,79,84]):add(sq(nf(n),.16 if k<5 else .6,.5,.11),13.6+k*.14)
# desligar
add(sweep(1800,50,.45,.12),17.3);add(noise(.4,.06,6),17.3)
m=np.max(np.abs(np.stack([L,R])));L/=m/0.89;R/=m/0.89
fade=int(SR*.3);L[-fade:]*=np.linspace(1,0,fade);R[-fade:]*=np.linspace(1,0,fade)
d=(np.stack([L,R],1)*32767).astype('<i2')
w=wave.open('chip12.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes());w.close();print('ok')
