# Trilhas próprias (sem direitos autorais) para os reels 3D, alinhadas às batidas de cada vídeo.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, numpy as np
from kit import Trilha, _cordas, _bumbo_leve, _escova, _arp_synth, _lp
def groove(tr, B, t0, t1, prog, forte=True):
    t=t0; i=0
    while t < t1-1e-3:
        root,ch=prog[i%4]
        tr.add(_cordas(tr,ch,min(4*B,t1-t)+.4,.06),t)
        for b in range(4):
            tb=t+b*B
            if tb>=t1-.05: break
            if forte: tr.add(_bumbo_leve(tr,.38),tb)
            if forte and b in (1,3): tr.add(tr.clap(.22),tb)
            tr.add(_escova(tr,.05),tb+B/2,.3)
            for s in (0,1): tr.add(_lp(tr.saw(tr.nf(root),B/2*.9,(-6,6),.25),500),tb+s*B/2)
            for s in range(4): tr.add(_arp_synth(tr,ch[s%3]+12*(1+s//3),B/4*.9),tb+s*B/4,.3 if s%2 else -.3)
        t+=4*B; i+=1
P1=((41,[65,69,72]),(43,[67,70,74]),(45,[64,69,72]),(38,[65,69,74]))   # synthwave dos Fundadores
P2=((45,[64,69,72]),(41,[65,69,72]),(48,[64,67,72]),(43,[62,67,71]))
