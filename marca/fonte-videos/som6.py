import sys;sys.path.insert(0,'.')
from trilha import *
M=Mix(24.0)
M.music('em',120,start_beat=2,mutes=[(6.55,7.95)],pluck_from=4,c=.2)
M.add(riser(.6,.3),0);M.add(boom(.8),.6);M.add(shimmer(.4),.6)
for k in range(100):
    a=1.9+3.9*(k/100)**.75
    M.add(tick(800+18*k,.07),a)
M.add(boom(1.0),5.8);M.add(shimmer(.4),5.8)
M.add(boom(1.0),6.6);M.add(buzz(.4,.6),6.6);M.add(tick(300,.4),6.9);M.add(boom(.9),7.2);M.add(sad(.25),7.25)
M.add(boom(.6),8.0);M.add(shimmer(.4),8.0);M.roulette(10.0,10.7,2400);M.add(ding(1568,.25),10.7);M.add(ding(1760,.2),12.0);M.add(shimmer(.35),12.0)
for k,a in enumerate([14.2,14.9,15.6,16.3]):M.add(ding(784*(1.2**k),.2),a);M.add(boom(.35),a)
M.add(boom(.8),18.0);M.add(ding(2093,.2),18.0)
M.add(riser(.6,.25),19.9);M.add(boom(1.0),20.5);M.add(shimmer(.3),20.5)
M.save('som6.wav',fade_from=23.2);print('ok')
