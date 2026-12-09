import sys,glob
from PIL import Image
ts=sys.argv[1:];W=270;H=480;n=len(ts);cols=min(7,n);rows=(n+cols-1)//cols
im=Image.new('RGB',(W*cols,H*rows),'#000')
for k,t in enumerate(ts):
  f=Image.open('f%s.jpg'%t).resize((W,H));im.paste(f,((k%cols)*W,(k//cols)*H))
im.save('sheet.jpg',quality=85)
