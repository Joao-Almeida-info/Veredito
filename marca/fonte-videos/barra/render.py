import subprocess, numpy as np, math, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC='/mnt/user-data/uploads/161385.mp4'
FD='/mnt/skills/examples/canvas-design/canvas-fonts/'
W,H,FPS=1080,1920,30
SW,SH=720,1600
BAR=(360,1435)          # centro da barra de baixo no vídeo original
BTN=(510,1430)          # botão "Avisar quando baixar"
B=0.4                    # batida
fH=lambda s:ImageFont.truetype(FD+'BigShoulders-Bold.ttf',s)
fI=lambda s:ImageFont.truetype(FD+'InstrumentSans-Bold.ttf',s)
fM=lambda s:ImageFont.truetype(FD+'JetBrainsMono-Bold.ttf',s)
RGB=[(255,77,94),(255,176,32),(242,245,59),(53,224,122),(34,199,255),(106,107,255),(217,77,255)]
ease=lambda u:u*u*(3-2*u)
clamp=lambda v,a,b:max(a,min(b,v))

# (nome, início no vídeo final, duração, início no original, velocidade)
SEG=[('gancho',0.0,3.2,30.0,1.0),('abre',3.2,3.2,33.2,1.0)]
_t=6.4
for nome,s0,s1,sp in [('nav',4.0,5.0,1.0),('bf',5.0,8.0,1.0),('nav',8.0,8.6,1.0),('nav',8.6,12.1,3.5),('nav',12.1,12.5,1.0),('nav',12.5,14.4,3.0),('nav',14.4,14.95,1.0)]:
    d=(s1-s0)/sp;SEG.append((nome,round(_t,4),round(d,4),s0,sp));_t+=d
SEG.append(('nav',round(_t,4),round(14.4-_t,4),14.95,2.0))
SEG+= [('rola',14.4,6.4,22.0,3.3),('jogo',20.8,4.8,44.0,1.875)]
TOTAL=29.6;FIM=25.6
def out_t(src):
    for nome,t0,dur,s0,sp in SEG[2:]:
        if s0<=src<=s0+dur*sp:return t0+(src-s0)/sp
DRAGS=[(out_t(a),out_t(b)) for a,b in ((4.1,4.9),(8.0,8.5),(12.1,12.42),(14.4,14.9))]
PAGINAS=[(out_t(4.89),'Promoções',RGB[1]),(out_t(8.26),'Lista de desejos',RGB[4]),(out_t(12.42),'Resenhas',RGB[3]),(out_t(14.93),'Promoções',RGB[1])]
BF=(out_t(5.0),out_t(8.0))
import json;json.dump({'drags':DRAGS,'paginas':[p[0] for p in PAGINAS],'bf':BF,'total':TOTAL,'fim':FIM},open('cues.json','w'))
def foco_drag(t):
    f=0
    for a,b in DRAGS:
        if a-0.2<=t<=b+0.25:f=max(f,ease(clamp((t-(a-0.2))/0.2,0,1))*ease(clamp((b+0.25-t)/0.25,0,1)))
    return f

def frames(src0,dur,speed):
    n=int(round(dur*FPS))
    p=subprocess.Popen(['ffmpeg','-v','error','-ss',str(src0),'-i',SRC,'-t',str(dur*speed+0.5),'-an','-vf',f'setpts=PTS/{speed},fps={FPS},scale={SW}:{SH}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    last=None
    for k in range(n):
        b=p.stdout.read(SW*SH*3)
        if len(b)<SW*SH*3:
            yield last;continue
        last=Image.frombytes('RGB',(SW,SH),b);yield last
    p.stdout.close();p.wait()

def camera(img,scale,cx,cy,shake=(0,0)):
    # scale: px de saída por px do original; (cx,cy): ponto do original no centro da tela
    bg=img.resize((54,120)).resize((W,H),Image.BILINEAR).filter(ImageFilter.GaussianBlur(12))
    bg=Image.eval(bg,lambda v:int(v*.35))
    w,h=W/scale,H/scale
    cx=clamp(cx,min(w/2,SW/2),max(SW-w/2,SW/2));cy=clamp(cy,min(h/2,SH/2)-h*.22,max(SH-h/2,SH/2)+h*.22)
    x0,y0=cx-w/2,cy-h/2
    a0,b0=max(0,x0),max(0,y0);a1,b1=min(SW,x0+w),min(SH,y0+h)
    crop=img.crop((int(a0),int(b0),int(math.ceil(a1)),int(math.ceil(b1))))
    ow,oh=int(round((a1-a0)*scale)),int(round((b1-b0)*scale))
    crop=crop.resize((max(1,ow),max(1,oh)),Image.BILINEAR)
    bg.paste(crop,(int(round((a0-x0)*scale+shake[0])),int(round((b0-y0)*scale+shake[1]))))
    return sombra(bg)

SOMB=None
def sombra(im):
    global SOMB
    if SOMB is None:
        a=np.zeros((H,1),np.float32);a[:860,0]=np.linspace(.85,0,860)**1.2*255
        SOMB=Image.fromarray(np.repeat(a,W,1).astype(np.uint8),'L')
    im.paste((5,6,10),(0,0),SOMB);return im

def texto(d,xy,s,font,fill=(255,255,255),anchor='mm',stroke=10,sc=(8,10,16)):
    d.text(xy,s,font=font,fill=fill,anchor=anchor,stroke_width=stroke,stroke_fill=sc)

def rgb_texto(im,xy,s,font,anchor='mm',stroke=12):
    # texto com degradê RGB que anda
    d=ImageDraw.Draw(im);texto(d,xy,s,font,(0,0,0),anchor,stroke)
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).text(xy,s,font=font,fill=255,anchor=anchor)
    bb=m.getbbox()
    if not bb:return
    g=Image.new('RGB',(bb[2]-bb[0],1))
    for x in range(g.width):
        u=(x/g.width*1.2+T_ATUAL*0.6)%1*(len(RGB)-1);i=int(u);f=u-i;a,b=RGB[i],RGB[min(i+1,len(RGB)-1)]
        g.putpixel((x,0),tuple(int(a[c]+(b[c]-a[c])*f) for c in range(3)))
    g=g.resize((bb[2]-bb[0],bb[3]-bb[1]))
    im.paste(g,bb[:2],m.crop(bb))

def glitch(im,amt):
    if amt<=0:return im
    a=np.asarray(im).copy();k=int(amt)
    a[:,:,0]=np.roll(a[:,:,0],k,1);a[:,:,2]=np.roll(a[:,:,2],-k,1)
    return Image.fromarray(a)

def flash(im,a):
    if a<=0:return im
    return Image.blend(im,Image.new('RGB',im.size,(255,255,255)),min(1,a))

def pulso(t):  # batida: 1 no tempo forte, cai rápido
    ph=(t%B)/B;return math.exp(-ph*7)

def tremor(t,forca):
    if forca<=0:return (0,0)
    r=np.random.default_rng(int(t*FPS));return (r.uniform(-1,1)*forca,r.uniform(-1,1)*forca)

def chip(im,xy,s,cor):
    d=ImageDraw.Draw(im);f=fI(64);bb=d.textbbox((0,0),s,font=f);w=bb[2]-bb[0]+80;h=110
    x,y=xy[0]-w//2,xy[1]-h//2
    d.rounded_rectangle((x,y,x+w,y+h),55,fill=cor);d.text((xy[0],xy[1]-2),s,font=f,fill=(10,12,16),anchor='mm')

out=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','video_mudo.tmp.mp4'],stdin=subprocess.PIPE)
T_ATUAL=0.0
ultimo=None
for nome,t0,dur,s0,sp in SEG:
    for k,img in enumerate(frames(s0,dur,sp)):
        t=t0+k/FPS;T_ATUAL=t;u=k/(dur*FPS)
        p=pulso(t)
        if nome=='gancho':
            sc=1.2+0.12*ease(u)+0.03*p;fr=camera(img,sc,360,800,tremor(t,5*p))
            d=ImageDraw.Draw(fr)
            if t>0.15:texto(d,(W/2,280),'JOGOS ATÉ',fH(150),stroke=14)
            if t>0.5:rgb_texto(fr,(W/2,450),'-95% OFF',fH(250))
            if t>1.3:texto(d,(W/2,660),'e o site nem abriu ainda',fI(62),stroke=9)
            fr=flash(fr,(1-t/0.25) if t<0.25 else 0)
            fr=glitch(fr,18*max(0,1-(3.2-t)/0.3) if t>2.9 else 0)
        elif nome=='abre':
            sc=1.2+0.05*ease(u)+0.03*p
            fr=camera(img,sc,360,800,tremor(t,4*p))
            fr=flash(fr,max(0,1-(t-3.2)/0.3))
            d=ImageDraw.Draw(fr)
            a=min(1,u*4)
            texto(d,(W/2,260),'VEREDITO',fH(int(200*(0.8+0.2*a))),stroke=16)
            if u>0.2:texto(d,(W/2,400),'abre 8/12 à meia-noite',fI(62),fill=(255,176,32),stroke=9)
        elif nome in ('nav','bf'):
            f=foco_drag(t)
            if nome=='bf':
                ub=clamp((t-BF[0])/(BF[1]-BF[0]),0,1);fb=ease(clamp(ub/0.3,0,1))*ease(clamp((1-ub)/0.15,0,1))
                sc=1.2*(1-fb)+1.55*fb+0.03*p*fb;cx=360;cy=800*(1-fb)+845*fb
                fr=camera(img,sc,cx,cy,tremor(t,5*p*fb))
            else:
                sc=1.2*(1-f)+1.58*f+0.02*p*f;cy=800*(1-f)+(BAR[1]-230)*f
                # passada de leve na troca de página
                dx=0
                for tp,_,_ in PAGINAS:
                    if 0<=t-tp<0.35:dx=60*(1-ease((t-tp)/0.35))
                fr=camera(img,sc,BAR[0],cy,(dx,0))
            d=ImageDraw.Draw(fr)
            if nome=='bf':
                a=clamp((ub-0.12)/0.12,0,1)
                if a>0:
                    s2=1+0.25*(1-a)+0.06*p
                    d.rounded_rectangle((90,170,990,560),40,fill=(150,18,34))
                    texto(d,(W/2,280),'BLACK FRIDAY',fH(int(150*s2)),fill=(255,255,255),stroke=12,sc=(70,0,10))
                    texto(d,(W/2,445),'É HOJE',fH(int(190*s2)),fill=(255,214,64),stroke=14,sc=(70,0,10))
                if ub>0.55:texto(d,(W/2,640),'salva na lista e a gente avisa',fI(58),stroke=9)
            else:
                atual=None
                for tp,s3,c in PAGINAS:
                    if t>=tp:atual=(tp,s3,c)
                if f>0.5:
                    texto(d,(W/2,300),'desliza o dedo',fH(130),stroke=12)
                elif atual:
                    tp,s3,c=atual;a=ease(clamp((t-tp)/0.25,0,1))
                    chip(fr,(int(W/2+80*(1-a)),240),s3,c)
        elif nome=='rola':
            # rolagem hipnótica: câmera colada na barra, cores passando
            sc=1.22+0.06*math.sin(u*math.pi)+0.03*p
            fr=camera(img,sc,360,820,tremor(t,3*p))
            d=ImageDraw.Draw(fr)
            n1=int(4450*ease(min(1,u*1.6)));n2=int(1400*ease(min(1,max(0,u-0.25)*1.6)))
            texto(d,(W/2,230),f'{n1:,}'.replace(',','.')+' JOGOS',fH(150),stroke=14)
            if u>0.25:rgb_texto(fr,(W/2,390),f'{n2:,}'.replace(',','.')+' PROMOÇÕES',fH(118))
            if u>0.6:texto(d,(W/2,520),'preço conferido a cada 10 min',fI(54),stroke=8)
            fr=flash(fr,max(0,1-(t-14.4)/0.2))
        elif nome=='jogo':
            e=ease(clamp((u-0.45)/0.35,0,1))
            sc=1.2*(1-e)+1.45*e;cx=360*(1-e)+420*e;cy=800*(1-e)+1050*e
            fr=camera(img,sc*(1+0.02*p),cx,cy,tremor(t,3*p+ (8 if 0<=t-23.2<0.3 else 0)))
            d=ImageDraw.Draw(fr)
            if u<0.5:texto(d,(W/2,240),'Nota, preço e onde comprar',fI(66),stroke=9)
            if u>=0.5:
                rgb_texto(fr,(W/2,300),'O JOGO BAIXOU?',fH(170))
                texto(d,(W/2,450),'a gente te avisa',fH(110),fill=(255,255,255),stroke=12)
            if t>24.0:fr=glitch(fr,10*(t-24.0)/1.6)
        ultimo=fr;out.stdin.write(fr.tobytes())

# cartão final 22.4 - 26.4 sobre a barra borrada
base=ultimo.filter(ImageFilter.GaussianBlur(28));base=Image.eval(base,lambda v:int(v*.3))
for k in range(int(4.0*FPS)):
    t=FIM+k/FPS;T_ATUAL=t;u=k/(4.0*FPS);p=pulso(t)
    fr=base.copy();d=ImageDraw.Draw(fr)
    s=1+0.15*math.exp(-u*12)+0.015*p
    rgb_texto(fr,(W/2,700),'ABRE',fH(int(190*s)))
    rgb_texto(fr,(W/2,930),'8/12',fH(int(360*s)))
    if u>0.15:texto(d,(W/2,1170),'à meia-noite',fI(70),stroke=8)
    if u>0.3:
        texto(d,(W/2,1360),'Só 100 contas viram',fI(62),stroke=8)
        texto(d,(W/2,1440),'Fundadoras',fH(120),fill=(255,176,32),stroke=12)
    if u>0.45:texto(d,(W/2,1660),'vereditogame.com.br',fM(66),fill=(76,141,255),stroke=8)
    fr=flash(fr,max(0,1-(t-FIM)/0.25));fr=glitch(fr,16*math.exp(-u*25))
    out.stdin.write(fr.tobytes())
out.stdin.close();out.wait();print('video ok')
