import sys
sys.path.insert(0,'/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/st29')
exec(open('/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/st29/st.py').read().split('DUELOS=')[0])
from PIL import Image,ImageDraw
# 1: boas-vindas
im=base().convert('RGBA');d=ImageDraw.Draw(im)
t(d,(W/2,250),'CHEGOU AGORA?',fM(46),fill=(127,168,255),st=6)
t(d,(W/2,400),'BEM-VINDO',fH(190),st=16);rgbt(im,(W/2,580),'AO VEREDITO',fH(150))
d=ImageDraw.Draw(im)
itens=[('Resenhas de quem jogou','com as horas conferidas na Steam'),('Toda nota vira raridade','de Comum a Lendário'),('Preço de cada jogo','Steam, PlayStation, Xbox e Switch'),('Aviso quando baixar','o jogo da sua lista entrou em promoção')]
y=760
for i,(a,b) in enumerate(itens):
    L=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(L).rounded_rectangle((90,y,990,y+150),30,fill=(255,255,255,24),outline=(255,255,255,50),width=2);im.alpha_composite(L);d=ImageDraw.Draw(im)
    d.rounded_rectangle((120,y+33,204,y+117),20,fill=RGB[[1,6,4,3][i]])
    d.text((162,y+75),str(i+1),font=fH(60),fill=(10,12,16),anchor='mm')
    d.text((235,y+52),a,font=fI(44),fill=(242,243,245),anchor='lm');d.text((235,y+104),b,font=fI(32),fill=(168,173,184),anchor='lm')
    y+=175
t(d,(W/2,1560),'Abre 8/12 à meia-noite',fH(96),fill=(255,176,32),st=12)
rodape(d);im.convert('RGB').save('story-bemvindo.png')
# 2: como entro
im=base().convert('RGBA');d=ImageDraw.Draw(im)
t(d,(W/2,240),'VOCÊS PERGUNTARAM',fM(46),fill=(127,168,255),st=6)
t(d,(W/2,390),'COMO EU ENTRO',fH(150),st=14);rgbt(im,(W/2,540),'NO SITE?',fH(170))
d=ImageDraw.Draw(im)
passos=[('Até 8/12 o site fica fechado','estamos nos últimos ajustes'),('Toca em LEMBRAR aqui embaixo','o Instagram te avisa na hora'),('8/12 à meia-noite: link na bio','ou vereditogame.com.br'),('Cria sua conta grátis','as 100 primeiras viram Fundadoras')]
y=700
for i,(a,b) in enumerate(passos):
    L=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(L).rounded_rectangle((90,y,990,y+130),28,fill=(255,255,255,24),outline=(255,255,255,50),width=2);im.alpha_composite(L);d=ImageDraw.Draw(im)
    d.text((150,y+65),str(i+1),font=fH(80),fill=RGB[[0,1,4,3][i]],anchor='mm')
    d.text((215,y+45),a,font=fI(40),fill=(242,243,245),anchor='lm');d.text((215,y+92),b,font=fI(31),fill=(168,173,184),anchor='lm')
    y+=150
# espaço da contagem: 1320-1650
rodape(d);im.convert('RGB').save('story-comoentrar.png')
p=[Image.open(f).resize((360,640)) for f in ('story-bemvindo.png','story-comoentrar.png')];s=Image.new('RGB',(720,640));s.paste(p[0],(0,0));s.paste(p[1],(360,0));s.save('preview.jpg')
