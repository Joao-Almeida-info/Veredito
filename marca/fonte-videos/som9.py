import sys;sys.path.insert(0,'.')
from trilha import *
M=Mix(23.5)
M.add(boom(.7),.25);M.add(boom(.9),.6)
M.music('em',124,start_beat=4,pluck_from=4,c=.22)
for a,rev in [(1.9,7.0),(8.6,14.9)]:
    M.add(whoosh(.35,.3),a-.08)
    for i in range(3):M.add(tick(1200,.18),a+1.3+i*1.3)
    M.add(riser(rev-a-1.2,.18),a+1.0)
    M.add(boom(1.0),rev);M.add(shimmer(.45),rev);M.add(ding(1568,.3),rev);M.add(ding(2093,.2),rev+.1)
for k in range(3):M.add(tick(900,.35),12+k*.8);M.add(boom(.4),12+k*.8)
M.add(whoosh(.4,.3),16.3);M.add(boom(.8),16.4)
for i in range(3):
    for j in range(6):M.add(tick(1600 if j<5 else 2200,.08),17.4+i*.5+j*.07)
M.add(riser(.6,.25),19.6);M.add(boom(1.0),20.2);M.add(shimmer(.3),20.2)
M.save('som9.wav',fade_from=22.4);print('ok')
