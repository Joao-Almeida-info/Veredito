import sys;sys.path.insert(0,'.')
from trilha import *
M=Mix(24.0)
M.music('dm',120,start_beat=3,mutes=[(15.0,15.5)],pluck_from=4,c=.2)
M.add(riser(.6,.3),0);M.add(boom(.8),.6);M.add(shimmer(.4),.6)
M.add(whoosh(.3,.25),1.5);M.roulette(2.3,3.55,2300);M.add(boom(1.0),3.6);M.add(shimmer(.45),3.6)
for k,a in enumerate([5.6,6.6,7.6]):M.add(whoosh(.3,.25),a-.05);M.add(ding([1568,1760,2093][k],.3),a+.3);M.add(boom(.5),a+.3)
for k in range(10):M.add(tick(1200+50*k,.08),8.0+k*.06)
M.add(whoosh(.3,.25),10.5);[M.add(ding(1046*(1.2**k),.15),11.4+k*.2) for k in range(3)]
M.add(riser(.5,.3),15.0);M.add(boom(1.0),15.5);M.add(shimmer(.5),15.5);M.add(boom(.8),15.75)
M.add(riser(.6,.25),19.9);M.add(boom(1.0),20.5);M.add(shimmer(.3),20.5)
M.save('som7.wav',fade_from=23.2);print('ok')
