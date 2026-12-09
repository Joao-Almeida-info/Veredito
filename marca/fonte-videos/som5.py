import sys;sys.path.insert(0,'.')
from trilha import *
M=Mix(24.0)
M.music('am',120,start_beat=3,pluck_from=4,c=.22)
M.add(riser(.7,.3),0);M.add(whoosh(.3,.3),.45);M.add(boom(.9),.7)
for a in [1.5,5.5,9.5]:
    M.add(whoosh(.35,.3),a-.05);M.add(boom(1.0),a+.35);M.add(buzz(.25,.3),a+.35)
    for o,f in [(1.0,880),(1.5,880),(2.0,880)]:M.add(ding(f,.22),a+o)
    M.add(ding(1760,.28),a+2.5);M.add(whoosh(.3,.2),a+3.7)
M.add(whoosh(.3,.25),13.45);M.add(tick(700,.3),15.2);M.add(ding(1568,.25),15.4)
for k,a in enumerate([18.3,18.55,18.8]):M.add(boom(.4),a);M.add(ding(1046*(1.25**k),.15),a)
M.add(riser(.6,.25),19.9);M.add(boom(1.0),20.5);M.add(shimmer(.3),20.5)
M.save('som5.wav',fade_from=23.2);print('ok')
