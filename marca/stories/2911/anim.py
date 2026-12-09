import glob,random,math,subprocess,os,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
S='/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/'
FD='/mnt/skills/examples/canvas-design/canvas-fonts/'
fH=lambda s:ImageFont.truetype(FD+'BigShoulders-Bold.ttf',s);fI=lambda s:ImageFont.truetype(FD+'InstrumentSans-Bold.ttf',s);fM=lambda s:ImageFont.truetype(FD+'JetBrainsMono-Bold.ttf',s)
W,H,FPS,T=1080,1920,30,10.0
TAU=2*math.pi
RGB=[(255,77,94),(255,176,32),(242,245,59),(53,224,122),(34,199,255),(106,107,255),(217,77,255)]
def grad(w):
    g=Image.new('RGB',(w,1))
    for x in range(w):
        u=x/max(1,w-1)*(len(RGB)-1);i=int(u);f=u-i;a,b=RGB[i],RGB[min(i+1,6)];g.putpixel((x,0),tuple(int(a[j]+(b[j]-a[j])*f) for j in range(3)))
    return g
random.seed(9);caps=sorted(glob.glob(S+'capas/st/app-*.jpg'));random.shuffle(caps)
cw,ch=200,300;wall=Image.new('RGB',(W+1000,H+1000),(7,8,12));k=0
for r in range(int((H+1000)/(ch+14))+1):
    for c in range(int((W+1000)/(cw+14))+2):
        im=Image.open(caps[k%len(caps)]).convert('RGB').resize((cw,ch));k+=1
        wall.paste(im,(c*(cw+14)-(r%2)*(cw//2),r*(ch+14)))
wall=wall.rotate(-9,resample=Image.BICUBIC).crop((300,300,300+W+400,300+H+400))
wall=Image.blend(wall,Image.new('RGB',wall.size,(7,8,12)),.82)
def t(d,xy,s,f,fill=(242,243,245),a='mm',st=10):d.text(xy,s,font=f,fill=fill,anchor=a,stroke_width=st,stroke_fill=(7,8,12))
def rgbt(im,xy,s,f):
    d=ImageDraw.Draw(im);d.text(xy,s,font=f,fill=(7,8,12),anchor='mm',stroke_width=14,stroke_fill=(7,8,12))
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).text(xy,s,font=f,fill=255,anchor='mm');bb=m.getbbox()
    im.paste(grad(bb[2]-bb[0]).resize((bb[2]-bb[0],bb[3]-bb[1])),bb[:2],m.crop(bb))
def capa(nome):
    p=S+'capas/st/'+nome+'.jpg';im=Image.open(p if os.path.exists(p) else S+'img/'+nome+'.jpg').convert('RGB').resize((420,630),Image.LANCZOS)
    m=Image.new('L',(420,630),0);ImageDraw.Draw(m).rounded_rectangle((0,0,419,629),28,fill=255)
    c=Image.new('RGBA',(480,690),(0,0,0,0));sh=Image.new('RGBA',(480,690),(0,0,0,0));ImageDraw.Draw(sh).rounded_rectangle((30,40,450,670),30,fill=(0,0,0,170))
    sh=sh.filter(ImageFilter.GaussianBlur(14));c.alpha_composite(sh);c.paste(im,(30,30),m);return c
DUELOS=[('hades','Hades','hollow','Hollow Knight'),('stardew','Stardew Valley','terraria','Terraria'),('elden','Elden Ring','w3','The Witcher 3')]
i=int(sys.argv[1]);a,na,b,nb=DUELOS[i]
over=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(over)
over.paste(grad(W).resize((W,14)),(0,0))
t(d,(W/2,200),'ESTE OU AQUELE · %d/3'%(i+1),fM(40),fill=(127,168,255),st=6)
t(d,(W/2,320),'SÓ PODE',fH(150),st=14);rgbt(over,(W/2,470),'ESCOLHER UM',fH(150))
t(d,(270,1345),na,fI(50),st=8);t(d,(W-270,1345),nb,fI(50),st=8)
t(d,(W/2,1800),'@vereditogame_ · abre 8/12',fI(44),fill=(168,173,184),st=6)
ca,cb=capa(a),capa(b)
out=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','musica.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest',f'duelo{i+1}.tmp.mp4'],stdin=subprocess.PIPE)
B=0.5
for f in range(int(T*FPS)):
    tt=f/FPS;w=lambda k,ph=0:math.sin(TAU*k*tt/T+ph)
    ox=int(200+120*w(1));oy=int(200+90*w(1,1.3))
    fr=wall.crop((ox,oy,ox+W,oy+H)).convert('RGBA')
    for c,x0,ang,ph in ((ca,40,5,0),(cb,W-40-480,-5,math.pi)):
        s=1+0.02*w(2,ph);ag=ang+2.2*w(1,ph);dy=16*w(2,ph+.7);dx=8*w(1,ph+.3)
        cc=c.resize((int(480*s),int(690*s)),Image.BICUBIC).rotate(ag,resample=Image.BICUBIC,expand=True)
        fr.alpha_composite(cc,(int(x0+240-cc.width/2+dx),int(600+345-cc.height/2+dy)))
    p=math.exp(-((tt%B)/B)*6);r=int(85*(1+0.1*p))
    dd=ImageDraw.Draw(fr);dd.ellipse((W/2-r,935-r,W/2+r,935+r),fill=(255,176,32),outline=(7,8,12),width=8);dd.text((W/2,935),'VS',font=fH(int(110*(1+0.1*p))),fill=(10,12,16),anchor='mm')
    fr.alpha_composite(over)
    out.stdin.write(fr.convert('RGB').tobytes())
out.stdin.close();out.wait();os.replace(f'duelo{i+1}.tmp.mp4',f'story-duelo-{i+1}.mp4');print('ok',i+1)
