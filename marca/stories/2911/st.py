import glob,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
S='/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/'
FD='/mnt/skills/examples/canvas-design/canvas-fonts/'
fH=lambda s:ImageFont.truetype(FD+'BigShoulders-Bold.ttf',s);fI=lambda s:ImageFont.truetype(FD+'InstrumentSans-Bold.ttf',s);fM=lambda s:ImageFont.truetype(FD+'JetBrainsMono-Bold.ttf',s)
W,H=1080,1920
RGB=[(255,77,94),(255,176,32),(242,245,59),(53,224,122),(34,199,255),(106,107,255),(217,77,255)]
def grad(w):
    g=Image.new('RGB',(w,1))
    for x in range(w):
        u=x/max(1,w-1)*(len(RGB)-1);i=int(u);f=u-i;a,b=RGB[i],RGB[min(i+1,6)];g.putpixel((x,0),tuple(int(a[j]+(b[j]-a[j])*f) for j in range(3)))
    return g
def base():
    random.seed(9);caps=sorted(glob.glob(S+'capas/st/app-*.jpg'));random.shuffle(caps)
    cw,ch=200,300;wall=Image.new('RGB',(W+800,H+800),(7,8,12));k=0
    for r in range(int((H+800)/(ch+14))+1):
        for c in range(int((W+800)/(cw+14))+2):
            im=Image.open(caps[k%len(caps)]).convert('RGB').resize((cw,ch));k+=1
            wall.paste(im,(c*(cw+14)-(r%2)*(cw//2),r*(ch+14)))
    wall=wall.rotate(-9,resample=Image.BICUBIC).crop((400,400,400+W,400+H))
    bg=Image.blend(wall,Image.new('RGB',(W,H),(7,8,12)),.82)
    d=ImageDraw.Draw(bg);bg.paste(grad(W).resize((W,14)),(0,0))
    return bg
def t(d,xy,s,f,fill=(242,243,245),a='mm',st=10):d.text(xy,s,font=f,fill=fill,anchor=a,stroke_width=st,stroke_fill=(7,8,12))
def rgbt(im,xy,s,f):
    d=ImageDraw.Draw(im);d.text(xy,s,font=f,fill=(7,8,12),anchor='mm',stroke_width=14,stroke_fill=(7,8,12))
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).text(xy,s,font=f,fill=255,anchor='mm');bb=m.getbbox()
    im.paste(grad(bb[2]-bb[0]).resize((bb[2]-bb[0],bb[3]-bb[1])),bb[:2],m.crop(bb))
def rodape(d):
    t(d,(W/2,1800),'@vereditogame_ · abre 8/12',fI(44),fill=(168,173,184),st=6)
def capa(nome,ang):
    import os
    p=S+'capas/st/'+nome+'.jpg'
    im=Image.open(p if os.path.exists(p) else S+'img/'+nome+'.jpg').convert('RGB').resize((420,630),Image.LANCZOS)
    m=Image.new('L',(420,630),0);ImageDraw.Draw(m).rounded_rectangle((0,0,419,629),28,fill=255)
    c=Image.new('RGBA',(460,670),(0,0,0,0));sh=Image.new('RGBA',(460,670),(0,0,0,0));ImageDraw.Draw(sh).rounded_rectangle((20,30,440,660),30,fill=(0,0,0,170))
    sh=sh.filter(ImageFilter.GaussianBlur(14));c.alpha_composite(sh);c.paste(im,(20,20),m)
    return c.rotate(ang,resample=Image.BICUBIC,expand=True)
DUELOS=[('hades','Hades','hollow','Hollow Knight'),('stardew','Stardew Valley','terraria','Terraria'),('elden','Elden Ring','w3','The Witcher 3')]
for i,(a,na,b,nb) in enumerate(DUELOS):
    im=base().convert('RGBA');d=ImageDraw.Draw(im)
    t(d,(W/2,200),'ESTE OU AQUELE · %d/3'%(i+1),fM(40),fill=(127,168,255),st=6)
    t(d,(W/2,320),'SÓ PODE',fH(150),st=14);rgbt(im,(W/2,470),'ESCOLHER UM',fH(150))
    ca=capa(a,5);cb=capa(b,-5)
    im.alpha_composite(ca,(40,600));im.alpha_composite(cb,(W-40-cb.width,600))
    d=ImageDraw.Draw(im)
    d.ellipse((W/2-85,850,W/2+85,1020),fill=(255,176,32),outline=(7,8,12),width=8);d.text((W/2,935),'VS',font=fH(110),fill=(10,12,16),anchor='mm')
    t(d,(270,1340),na,fI(50),st=8);t(d,(W-270,1340),nb,fI(50),st=8)
    rodape(d)
    im.convert('RGB').save('story-duelo-%d.png'%(i+1))
# contagem regressiva
im=base().convert('RGBA');d=ImageDraw.Draw(im)
logo=Image.open('/home/claude/veredito/marca/veredito-icone.png').convert('RGBA').resize((180,180));im.alpha_composite(logo,(W//2-90,230))
t(d,(W/2,520),'O VEREDITO',fH(160),st=14);t(d,(W/2,680),'ABRE EM',fH(160),st=14)
t(d,(W/2,1290),'Toca em LEMBRAR',fH(110),fill=(255,176,32),st=12)
t(d,(W/2,1400),'e o Instagram te avisa na hora',fI(52),st=8)
t(d,(W/2,1470),'que o site abrir',fI(52),st=8)
rgbt(im,(W/2,1640),'8/12 · MEIA-NOITE',fH(110))
rodape(ImageDraw.Draw(im))
im.convert('RGB').save('story-contagem.png')
s=Image.new('RGB',(W*4//4,H//4));
prev=[Image.open(f).resize((270,480)) for f in ['story-contagem.png','story-duelo-1.png','story-duelo-2.png','story-duelo-3.png']]
s=Image.new('RGB',(1080,480));[s.paste(p,(i*270,0)) for i,p in enumerate(prev)];s.save('preview.jpg')
