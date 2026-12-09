import glob,random,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
S='/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/'
FD='/mnt/skills/examples/canvas-design/canvas-fonts/'
fH=lambda s:ImageFont.truetype(FD+'BigShoulders-Bold.ttf',s);fI=lambda s:ImageFont.truetype(FD+'InstrumentSans-Bold.ttf',s);fR=lambda s:ImageFont.truetype(FD+'InstrumentSans-Regular.ttf',s);fM=lambda s:ImageFont.truetype(FD+'JetBrainsMono-Bold.ttf',s)
W,H=3240,1440;TW=1080
RGB=[(255,77,94),(255,176,32),(242,245,59),(53,224,122),(34,199,255),(106,107,255),(217,77,255)]
random.seed(4);caps=sorted(glob.glob(S+'capas/st/app-*.jpg'));random.shuffle(caps)
# parede de capas inclinada
cw,ch=240,360;wall=Image.new('RGB',(W+900,H+900),(7,8,12));k=0
for r in range(int((H+900)/ (ch+18))+1):
    off=(r%2)*(cw//2)
    for c in range(int((W+900)/(cw+18))+2):
        im=Image.open(caps[k%len(caps)]).convert('RGB').resize((cw,ch));k+=1
        m=Image.new('L',(cw,ch),0);ImageDraw.Draw(m).rounded_rectangle((0,0,cw-1,ch-1),18,fill=255)
        wall.paste(im,(c*(cw+18)-off,r*(ch+18)),m)
wall=wall.rotate(-9,resample=Image.BICUBIC,expand=False)
bg=wall.crop((450,450,450+W,450+H))
bg=Image.blend(bg,Image.new('RGB',(W,H),(7,8,12)),.72)
# brilho RGB no centro
glow=Image.new('RGB',(W,H),(0,0,0));gd=ImageDraw.Draw(glow)
for i,c in enumerate(RGB):gd.ellipse((900+i*190,300,1500+i*190,1140),fill=c)
glow=glow.filter(ImageFilter.GaussianBlur(160))
bg=Image.blend(bg,Image.composite(glow,bg,Image.new('L',(W,H),255)),.35)
# sombra no centro de cada parte para o texto
sh=Image.new('L',(W,H),0);sd=ImageDraw.Draw(sh)
sd.rectangle((0,0,W,H),fill=70)
bg.paste((7,8,12),(0,0),sh)
d=ImageDraw.Draw(bg)
# faixa RGB em cima
for x in range(W):
    u=x/W*(len(RGB)-1);i=int(u);f=u-i;a,b=RGB[i],RGB[min(i+1,6)]
    d.line([(x,0),(x,16)],fill=tuple(int(a[j]+(b[j]-a[j])*f) for j in range(3)))
def t(xy,s,font,fill=(242,243,245),anchor='mm',st=10):d.text(xy,s,font=font,fill=fill,anchor=anchor,stroke_width=st,stroke_fill=(7,8,12))
def rgbt(xy,s,font,anchor='mm'):
    m=Image.new('L',(W,H),0);ImageDraw.Draw(m).text(xy,s,font=font,fill=255,anchor=anchor);bb=m.getbbox()
    d.text(xy,s,font=font,fill=(7,8,12),anchor=anchor,stroke_width=14,stroke_fill=(7,8,12))
    g=Image.new('RGB',(bb[2]-bb[0],1))
    for x in range(g.width):
        u=x/g.width*(len(RGB)-1);i=int(u);f=u-i;a,b=RGB[i],RGB[min(i+1,6)];g.putpixel((x,0),tuple(int(a[j]+(b[j]-a[j])*f) for j in range(3)))
    bg.paste(g.resize((bb[2]-bb[0],bb[3]-bb[1])),bb[:2],m.crop(bb))
# parte 1: marca
logo=Image.open('/home/claude/veredito/marca/veredito-icone.png').convert('RGBA').resize((300,300))
bg.paste(logo,(TW//2-150,380),logo)
t((TW/2,800),'VEREDITO',fH(210),st=14)
t((TW/2,950),'resenhas de quem jogou',fI(62),fill=(200,204,212),st=8)
# parte 2: abre
t((TW+TW/2,430),'ABRE',fH(230),st=14)
rgbt((TW+TW/2,700),'8/12',fH(420))
t((TW+TW/2,960),'à meia-noite',fI(66),fill=(255,176,32),st=8)
# parte 3: fundadores
t((2*TW+TW/2,430),'SÓ 100',fH(230),st=14)
t((2*TW+TW/2,620),'viram Fundadores',fI(74),fill=(255,176,32),st=8)
for i in range(10):
    x=2*TW+TW/2-5*58+i*58+4;y=720
    d.rounded_rectangle((x,y,x+46,y+46),12,fill=RGB[i%7] if i==0 else (44,50,66))
t((2*TW+TW/2,900),'link na bio',fM(64),fill=(76,141,255),st=8)
bg.save('banner-inteiro.png')
for i,n in enumerate(['1-esquerda','2-meio','3-direita']):bg.crop((i*TW,0,(i+1)*TW,H)).save('tiktok-banner-'+n+'.png')
s=bg.resize((1080,480));s.save('preview.png')
