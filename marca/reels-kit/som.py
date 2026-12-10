# Trilha própria (sem direitos autorais) a partir de uma receita JSON.
# uso: python3 som.py receita.json saida.wav
# receita: {"T":12, "seed":40, "estilo":"synthwave"|"chiptune"|"lofi"|"trap"|"funk"|"epico"|"suspense"|"piano"|"silencio",
#           "bpm":opcional, "energia":0..1, "acordes":[[baixo,[n1,n2,n3]],x4] opcional (MIDI),
#           "progressao":"P1"|"P2", "batida":0.45, "forte":true,   (só synthwave)
#           "musica":[[0,12]],   # trechos com groove (padrão: o vídeo todo)
#           "efeitos":[["impact",1.3,0.8],["whoosh",1.25,0.5,0.35],["pop",2.0,700,0.3],["ding",8.3,0.35],
#                      ["tick",0.5,0.2],["riser",7.6,0.7,0.25],["sino",8.35,84,0.08],["pad",9,[57,60,64],2.5,0.06]]}
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trilhas import Trilha, groove, P1, P2
from estilos import ESTILOS, BPM
r = json.load(open(sys.argv[1]))
T = float(r["T"]); tr = Trilha(T, seed=int(r.get("seed", 40)))
prog = P2 if r.get("progressao") == "P2" else P1
ac = r.get("acordes")
if isinstance(ac, list) and len(ac) >= 1:
    try: prog = tuple((int(a[0]), [int(n) for n in a[1]][:4]) for a in ac[:4]); prog = (prog * 4)[:4]
    except Exception: pass
estilo = str(r.get("estilo", "synthwave"))
e = min(max(float(r.get("energia", .7)), 0), 1)
for a, b in r.get("musica", [[0, T]]):
    a, b = float(a), min(float(b), T)
    if estilo in ESTILOS:
        bpm = min(max(float(r.get("bpm", BPM[estilo])), 50), 180)
        ESTILOS[estilo](tr, a, b, bpm, prog, e)
    else:
        B = min(max(float(r.get("batida", .45)), .3), .8)
        groove(tr, B, a, b, prog, forte=bool(r.get("forte", True)))
def ok(t): return 0 <= float(t) < T
for e in r.get("efeitos", []):
    n, t = e[0], float(e[1])
    if not ok(t): continue
    a = e[2:]
    if n == "impact": tr.add(tr.impact(*(a or [.7])), t)
    elif n == "whoosh": tr.add(tr.whoosh(*(a or [.4, .3])), t)
    elif n == "pop": tr.add(tr.pop(*(a or [800, .3])), t)
    elif n == "ding": tr.add(tr.ding(*(a or [.3])), t)
    elif n == "tick": tr.add(tr.tick(*(a or [.2])), t)
    elif n == "riser": tr.add(tr.riser(*(a or [.7, .2])), t)
    elif n == "sino": tr.add(tr.sino(*(a or [79, .06])), t)
    elif n == "pad": tr.add(tr.pad(*(a or [[57, 60, 64], 2, .05])), t)
if not (tr.L.any() or tr.R.any()): tr.L[0] = tr.R[0] = 1e-4
tr.salva(sys.argv[2]); print("som ok", T)
