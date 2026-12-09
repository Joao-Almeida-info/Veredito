import numpy as np,wave
SR=44100;T=10.0;N=int(SR*T);L=np.zeros(N);rng=np.random.default_rng(3);B=0.5
def tt(d):return np.arange(int(SR*d))/SR
nf=lambda n:440*2**((n-69)/12)
def add(s,t):
    i=int(t*SR);j=min(N,i+len(s));L[i:j]+=s[:j-i]
def tri(f,d,g):x=tt(d);s=2*np.abs(2*((x*f)%1)-1)-1;e=np.exp(-x*5);return s*e*g
def kick():x=tt(.25);f=np.geomspace(120,45,len(x));return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*12)*.5
def hat():x=tt(.04);return np.diff(np.concatenate([[0],rng.standard_normal(len(x))]))*np.exp(-x*80)*.05
prog=[[57,60,64,69],[53,57,60,65],[48,52,55,60],[55,59,62,67]]
for bar in range(5):
    ch=prog[bar%4]
    for b in range(4):
        t0=bar*2+b*B
        add(kick(),t0) if b in (0,2) else None
        add(hat(),t0+B/2)
        for s in range(2):add(tri(nf(ch[(b*2+s)%4]+12),.4,.12),t0+s*B/2)
    add(tri(nf(ch[0]-12),1.9,.18),bar*2)
m=np.tanh(L*1.2);m/=np.abs(m).max()*1.25
fo=int(.05*SR);m[:fo]*=np.linspace(0,1,fo);m[-fo:]*=np.linspace(1,0,fo)
w=wave.open('musica.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
