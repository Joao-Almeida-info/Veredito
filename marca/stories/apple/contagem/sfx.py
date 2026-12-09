# Efeitos leves para os rascunhos (a música entra pelo Instagram)
import sys, json; sys.path.insert(0, '/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/reels')
from kit import Trilha
def faz(T, eventos, saida):
    tr=Trilha(T,100,3)
    for nome,t in eventos:
        if nome=='tecla': tr.add(tr.tick(.05),t)
        elif nome=='erro': tr.add(tr.pop(260,.16),t)
        elif nome=='perto': tr.add(tr.pop(620,.14),t)
        elif nome=='certo': tr.add(tr.ding(.22),t); tr.add(tr.impact(.25),t)
        elif nome=='texto': tr.add(tr.impact(.32),t)
        elif nome=='pop': tr.add(tr.pop(700,.1),t)
        elif nome=='ding': tr.add(tr.ding(.14),t)
        elif nome=='woosh': tr.add(tr.whoosh(.5,.08),t)
    tr.salva(saida)
if __name__=='__main__':
    faz(float(sys.argv[1]), json.load(open(sys.argv[2])), sys.argv[3])
