import sys;sys.path.insert(0,'.')
from trilha import *
K=1.3
M=Mix(23.5*K)
M.add(boom(.7),(.25)*K);M.add(boom(.9),(.6)*K)
M.music('em',104,start_beat=4,pluck_from=4,c=.22)
for a,rev in [(1.9,7.0),(8.6,14.9)]:
    M.add(whoosh(.35,.3),(a-.08)*K)
    for i in range(3):M.add(tick(1200,.18),(a+1.3+i*1.3)*K)
    M.add(riser((rev-a-1.2)*K,.18),(a+1.0)*K)
    M.add(boom(1.0),(rev)*K);M.add(shimmer(.45),(rev)*K);M.add(ding(1568,.3),(rev)*K);M.add(ding(2093,.2),(rev+.1)*K)
for k in range(3):M.add(tick(900,.35),(12+k*.8)*K);M.add(boom(.4),(12+k*.8)*K)
M.add(whoosh(.4,.3),(16.3)*K);M.add(boom(.8),(16.4)*K)
for i in range(3):
    for j in range(6):M.add(tick(1600 if j<5 else 2200,.08),(17.4+i*.5+j*.07)*K)
M.add(riser(.6,.25),(19.6)*K);M.add(boom(1.0),(20.2)*K);M.add(shimmer(.3),(20.2)*K)
M.save('som9s.wav',fade_from=22.4*K);print('ok')
