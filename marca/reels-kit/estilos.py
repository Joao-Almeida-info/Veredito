# Estilos de trilha da fábrica (todos sintetizados aqui: sem música de terceiros).
# Cada estilo: f(tr, t0, t1, bpm, prog, energia) preenche a Trilha tr entre t0 e t1.
# prog = 4 acordes [(nota_baixo, [notas]), ...] em MIDI; energia 0..1.
import numpy as np
from kit import Trilha, SR, _lp

def _sq(tr, f, d, duty=.5, g=.1):
    x = tr.tt(d); return np.where((x * f) % 1 < duty, 1., -1.) * tr.env(len(x), .002, .02) * g
def _tri(tr, f, d, g=.1):
    x = tr.tt(d); return (2 * np.abs(2 * ((x * f) % 1) - 1) - 1) * tr.env(len(x), .003, .03) * g
def _ruido(tr, d, dec, g):
    x = tr.tt(d); return tr.rng.standard_normal(len(x)) * np.exp(-x * dec) * g
def _sub808(tr, f0, f1, d, g=.5):
    x = tr.tt(d); fr = np.geomspace(f0, f1, len(x)) if f0 != f1 else np.full(len(x), f0)
    return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(fr) / SR)) * np.exp(-x * 1.6) * tr.env(len(x), .004, .08) * g
def _piano(tr, n, d, g=.08):
    x = tr.tt(d); f = tr.nf(n); s = sum(np.sin(2 * np.pi * f * k * x) / k ** 1.6 for k in (1, 2, 3, 4))
    return s * np.exp(-x * 2.2) * tr.env(len(x), .003, .2) * g
def _timpano(tr, g=.6):
    x = tr.tt(1.6); f = np.geomspace(95, 70, len(x)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + _ruido(tr, 1.6, 30, .25)) * np.exp(-x * 2.5) * g
def _metais(tr, ch, d, g=.06):
    s = sum(tr.saw(tr.nf(n), d, (-7, 0, 7), 1) for n in ch) / len(ch); return _lp(s, 1400) * tr.env(len(s), .25, .4) * g

def chiptune(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        for b in range(4):
            tb = t + b * B
            if tb >= t1 - .05: break
            tr.add(_tri(tr, tr.nf(root - 12), B * .9, .22), tb)
            if b % 2 == 0: tr.add(_ruido(tr, .12, 40, .25 * e), tb)
            else: tr.add(_ruido(tr, .15, 18, .3 * e), tb)
            for s in range(4): tr.add(_sq(tr, tr.nf(ch[s % 3] + 12), B / 4 * .8, .25, .07), tb + s * B / 4, .2 if s % 2 else -.2)
        t += 4 * B; i += 1

def lofi(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    tr.add(_ruido(tr, t1 - t0, 0, .012), t0)  # chiado de vinil
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]; d = min(4 * B, t1 - t) + .6
        for k, n in enumerate(ch): tr.add(_piano(tr, n, d, .07), t + k * .03)
        tr.add(_lp(tr.saw(tr.nf(root), d, (0,), .12), 300), t)
        for b in range(4):
            tb = t + b * B
            if tb >= t1 - .05: break
            if b in (0, 2): tr.add(tr.kick(.45 * e + .1), tb + (.02 if b == 2 else 0))
            if b in (1, 3): tr.add(_lp(_ruido(tr, .2, 22, .25 * e + .05), 2500), tb)
            tr.add(tr.hat(.035), tb + B * .55, .3)
        t += 4 * B; i += 1

def trap(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        tr.add(tr.pad([c + 12 for c in ch], min(4 * B, t1 - t) + .3, .035), t)
        for b in range(4):
            tb = t + b * B
            if tb >= t1 - .05: break
            if b == 0: tr.add(_sub808(tr, tr.nf(root - 12) * 1.5, tr.nf(root - 12), B * 2, .5 * e + .15), tb)
            if b == 2: tr.add(tr.clap(.32 * e + .05), tb)
            n = 6 if b == 3 and i % 2 else 2
            for s in range(n): tr.add(tr.hat(.05), tb + s * B / n, .25 if s % 2 else -.25)
        t += 4 * B; i += 1

def funk(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    padrao = [0, .75, 1.5, 2, 2.75, 3.5]  # tamborzão
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        for p in padrao:
            tb = t + p * B
            if tb < t1 - .05: tr.add(tr.kick(.6 * e + .15), tb)
        for p in (1, 3):
            tb = t + p * B
            if tb < t1 - .05: tr.add(tr.clap(.3 * e + .05), tb)
        for s in range(8):
            tb = t + s * B / 2
            if tb < t1 - .05: tr.add(tr.hat(.04), tb, .2)
        tr.add(_sub808(tr, tr.nf(root - 12), tr.nf(root - 12), B * 1.5, .35 * e + .1), t)
        t += 4 * B; i += 1

def epico(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]; d = min(4 * B, t1 - t) + .5
        tr.add(_metais(tr, [root, root + 7] + ch, d, .07 + .05 * e), t)
        tr.add(tr.pad([c + 12 for c in ch], d, .05), t)
        tr.add(_timpano(tr, .5 * e + .15), t)
        if e > .5: tr.add(_timpano(tr, .3), t + 2 * B)
        t += 4 * B; i += 1

def suspense(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; root = prog[0][0]
    x = tr.tt(t1 - t0); dr = (np.sin(2 * np.pi * tr.nf(root - 12) * x) + .5 * np.sin(2 * np.pi * tr.nf(root - 11) * x)) * .08 * np.minimum(1, x / 1.5)
    tr.add(dr, t0)
    t = t0
    while t < t1 - .2:  # batimento cardíaco
        tr.add(tr.kick(.35 * e + .1), t); tr.add(tr.kick(.22 * e + .05), t + .22)
        tr.add(tr.tick(.06), t + B / 2)
        t += B

def piano(tr, t0, t1, bpm, prog, e):
    B = 60 / bpm; t = t0; i = 0
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        tr.add(_piano(tr, root, min(4 * B, t1 - t) + 1, .1), t)
        notas = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12]
        for b in range(4):
            if t + b * B < t1 - .1: tr.add(_piano(tr, notas[b], 1.4, .06), t + b * B, .2 if b % 2 else -.2)
        t += 4 * B; i += 1

def silencio(tr, t0, t1, bpm, prog, e):
    pass

def _ping(tr, f, d=1.6, g=.07):  # sonar: seno puro com ataque curto e cauda longa
    x = tr.tt(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) * tr.env(len(x), .002, .3) * g
def _bolha(tr, f0, g=.05):  # bolhinha: chirp curto que sobe
    x = tr.tt(.07); fr = np.geomspace(f0, f0 * 2.4, len(x))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * np.linspace(0, 1, len(x))) * g

def abismo(tr, t0, t1, bpm, prog, e):
    # dub submarino: drone grave que respira, acorde abafado com eco nos contratempos, sonar a cada compasso, bolhas.
    B = 60 / bpm; root = prog[0][0]
    x = tr.tt(t1 - t0); lfo = .6 + .4 * np.sin(2 * np.pi * x / (8 * B))
    dr = (np.sin(2 * np.pi * tr.nf(root - 24) * x) + .35 * np.sin(2 * np.pi * tr.nf(root - 12) * x * 1.003)) * .09 * lfo * np.minimum(1, x / 1.2)
    tr.add(dr, t0, -.1); tr.add(dr * .8, t0 + .013, .1)
    t = t0; i = 0
    while t < t1 - 1e-3:
        r, ch = prog[i % 4]
        tr.add(_lp(tr.pad([c for c in ch], min(4 * B, t1 - t) + .4, .045), 900), t)
        if t + .02 < t1: tr.add(_ping(tr, tr.nf(ch[2] + 24), 2.2, .05 + .03 * e), t + .02, .3 if i % 2 else -.3)
        for b in range(4):
            tb = t + b * B
            if tb >= t1 - .05: break
            if b in (0, 2): tr.add(_lp(tr.kick(.35 * e + .12), 400), tb)
            if b in (1, 3):  # acorde abafado com eco (3 repetições caindo)
                st = _lp(sum(tr.saw(tr.nf(n), .12, (-5, 5), 1) for n in ch) / len(ch), 1100) * .09 * (.5 + .5 * e)
                for k in range(3):
                    if tb + k * B * .75 < t1 - .05: tr.add(st * (.55 ** k), tb + k * B * .75, (.35, -.35, .2)[k])
            tr.add(tr.hat(.02 * e), tb + B / 2, .4)
        for k in range(3):  # bolhas
            tb = t + tr.rng.uniform(0, 4 * B)
            if tb < t1 - .1: tr.add(_bolha(tr, tr.rng.uniform(500, 1100), .035), tb, tr.rng.uniform(-.6, .6))
        t += 4 * B; i += 1

ESTILOS = {"chiptune": chiptune, "lofi": lofi, "trap": trap, "funk": funk, "epico": epico, "suspense": suspense, "piano": piano, "silencio": silencio, "abismo": abismo}
BPM = {"chiptune": 150, "lofi": 80, "trap": 140, "funk": 130, "epico": 90, "suspense": 70, "piano": 72, "silencio": 100, "synthwave": 128, "abismo": 84}

def _celesta(tr, n, d=1.8, g=.06):  # caixinha de música / celesta: fundamental + parcial 4 (metálico), cauda longa
    x = tr.tt(d); f = tr.nf(n)
    s = np.sin(2 * np.pi * f * x) + .35 * np.sin(2 * np.pi * f * 4 * x) * np.exp(-x * 6) + .12 * np.sin(2 * np.pi * f * 2.01 * x)
    return s * np.exp(-x * 2.6) * tr.env(len(x), .002, .25) * g

def astral(tr, t0, t1, bpm, prog, e):
    # céu noturno: caixinha de música em arpejo (subindo e descendo), pad estelar com brilho lento, sub grave
    # que respira a cada compasso, eco curto nas notas e um "shaker" leve só com energia alta. Sem bateria pesada.
    B = 60 / bpm; t = t0; i = 0
    padrao = [0, 1, 2, 3, 2, 1, 0, 2]  # índices no acorde (+12 no 3)
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]; d = min(4 * B, t1 - t) + .6
        tr.add(_lp(tr.pad([c + 12 for c in ch] + [ch[0] + 24], d, .03), 2600), t)
        x = tr.tt(d); tr.add(np.sin(2 * np.pi * tr.nf(root - 12) * x) * np.sin(np.pi * np.clip(x / d, 0, 1)) * .10, t)
        notas = ch[:3] + [ch[0] + 12]
        for s, k in enumerate(padrao):
            tb = t + s * B / 2
            if tb >= t1 - .08: break
            n = notas[k] + 12
            nota = _celesta(tr, n, 1.6, .05 + .02 * e)
            pan = (-.4, .4)[s % 2]
            tr.add(nota, tb, pan); tr.add(nota * .35, tb + B * .75, -pan)  # eco
            if e > .55 and s % 2: tr.add(_lp(_ruido(tr, .06, 60, .05 * e), 7000), tb, .5)
        t += 4 * B; i += 1

ESTILOS["astral"] = astral
BPM["astral"] = 76

# ---------- forró / baião (10/12/2026) ----------
def _palheta(tr, n, d, g=.05, vib=5.5):  # sanfona: duas palhetas levemente desafinadas (pulso), vibrato e fole que "respira"
    x = tr.tt(d); f = tr.nf(n); fv = f * (1 + .004 * np.sin(2 * np.pi * vib * x))
    ph1 = np.cumsum(fv) / SR; ph2 = np.cumsum(fv * 1.0045) / SR
    s = np.where(ph1 % 1 < .32, 1., -1.) + np.where(ph2 % 1 < .28, 1., -1.) * .8 + .4 * np.sin(2 * np.pi * ph1 * 2)
    return _lp(s, 2600) * tr.env(len(x), .025, .06) * (.85 + .15 * np.sin(2 * np.pi * 2.2 * x)) * g
def _zabumba(tr, g=.5):  # grave: pele solta, mais longo que o bumbo
    x = tr.tt(.45); f = np.geomspace(110, 52, len(x)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 7) + _lp(_ruido(tr, .45, 30, .3), 600)) * g
def _bacalhau(tr, g=.12):  # a varetinha batendo embaixo da zabumba
    x = tr.tt(.06); return (np.sin(2 * np.pi * 1700 * x) * .5 + _ruido(tr, .06, 90, .8)) * np.exp(-x * 70) * g
def _triangulo(tr, aberto, g=.05):
    d = .5 if aberto else .07; x = tr.tt(d)
    s = sum(np.sin(2 * np.pi * f * x) * a for f, a in ((4250, 1), (5930, .7), (7710, .5), (9100, .3)))
    return s * np.exp(-x * (6 if aberto else 60)) * tr.env(len(x), .001, .01) * g

def forro(tr, t0, t1, bpm, prog, e):
    # baião: zabumba (1, "a" do 1, 2), bacalhau nos contratempos, triângulo em semicolcheias (abre no contratempo),
    # baixo da sanfona no tempo e acorde no contratempo, e uma frase de sanfona em cada compasso (escala mixolídia).
    B = 60 / bpm; t = t0; i = 0
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        for meio in (0, 2):  # duas células de baião por compasso de 4 tempos
            for p, gz in ((0, .55), (.75, .4), (1, .3)):
                tb = t + (meio + p) * B
                if tb < t1 - .05: tr.add(_zabumba(tr, gz * (.5 + .5 * e)), tb)
            for p in (.5, 1.5):
                tb = t + (meio + p) * B
                if tb < t1 - .05: tr.add(_bacalhau(tr, .1 + .06 * e), tb, .25)
        for s in range(16):
            tb = t + s * B / 4
            if tb < t1 - .05: tr.add(_triangulo(tr, s % 4 == 2, (.045 if s % 4 == 2 else .028) * (.6 + .6 * e)), tb, -.35)
        for b in range(4):  # baixo (tempo) e acorde (contratempo) na mão esquerda
            tb = t + b * B
            if tb >= t1 - .05: break
            tr.add(_palheta(tr, root - 12 + (7 if b % 2 else 0), B * .45, .06), tb)
            if tb + B / 2 < t1 - .05: tr.add(sum(_palheta(tr, n, B * .3, .025) for n in ch), tb + B / 2, .15)
        topo = sorted(ch)[-1] + 12  # frase: sobe pelo acorde e desce com a sétima menor (sotaque de forró)
        frase = [(0, ch[0] + 12, .5), (.75, ch[1] + 12, .25), (1, ch[2] + 12, .5), (1.5, topo, .5), (2.5, topo - 2, .25), (2.75, ch[2] + 12, .5), (3.5, ch[1] + 12, .4)]
        if i % 2: frase = [(0, topo, .75), (.75, topo - 2, .25), (1, ch[2] + 12, .5), (2, ch[1] + 12, .75), (3, ch[0] + 12, .9)]
        for p, n, d in frase:
            tb = t + p * B
            if tb < t1 - .1: tr.add(_palheta(tr, n, d * B + .05, .05 + .03 * e), tb, .2)
        t += 4 * B; i += 1

ESTILOS["forro"] = forro
BPM["forro"] = 116

# ---------- bossa (10/12/2026, 2ª leva) ----------
def _nylon(tr, n, d, g=.06):  # violão de nylon: corda dedilhada (Karplus-Strong simplificado), quente e curta
    f = tr.nf(n); N = int(SR / f); L = int(SR * d); buf = tr.rng.uniform(-1, 1, N); out = np.zeros(L)
    for i in range(L):
        v = buf[i % N]; out[i] = v; buf[i % N] = .5 * (v + buf[(i + 1) % N]) * .996
    return _lp(out, 3200) * tr.env(L, .002, .05) * g
def _vassourinha(tr, d, g=.05):  # escovinha na caixa: chiado curto e macio
    x = tr.tt(d); return _lp(tr.rng.standard_normal(len(x)), 6000) * np.sin(np.pi * np.clip(x / d, 0, 1)) * g
def _aro(tr, g=.1):  # aro da caixa (rimshot baixinho), a "clave" da bossa
    x = tr.tt(.06); return (np.sin(2 * np.pi * 1250 * x) * .7 + tr.rng.standard_normal(len(x)) * .25) * np.exp(-x * 75) * g

def bossa(tr, t0, t1, bpm, prog, e):
    # bossa nova: baixo do violão no 1 e no 3 (alternando quinta), acordes sincopados (padrão do João, em colcheias),
    # aro da caixa na clave 3-2, vassourinha em semicolcheias e uma melodia curta de piano elétrico no fim do compasso.
    B = 60 / bpm; t = t0; i = 0
    acorde = (0, 1.5, 2.5, 3.5)  # onde o acorde do violão cai dentro do compasso (em tempos)
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]
        for b, n in ((0, root - 12), (2, root - 5)):
            tb = t + b * B
            if tb < t1 - .05: tr.add(_nylon(tr, n, B * 1.6, .11), tb, -.1)
        for p in acorde:
            tb = t + p * B
            if tb < t1 - .05:
                for k, n in enumerate(sorted(ch)): tr.add(_nylon(tr, n + 12, B * 1.1, .035), tb + k * .012, .15)
        for p in ((0, 1.5, 3) if i % 2 == 0 else (1, 2)):
            tb = t + p * B
            if tb < t1 - .05: tr.add(_aro(tr, .06 + .05 * e), tb, .3)
        for s in range(8):
            tb = t + s * B / 2
            if tb < t1 - .05: tr.add(_vassourinha(tr, B * .45, (.03 if s % 2 else .018) * (.6 + .6 * e)), tb, -.3)
        if i % 2 == 1:
            topo = sorted(ch)[-1] + 12
            for p, n in ((2.5, topo), (3, topo - 1), (3.5, topo - 3)):
                tb = t + p * B
                if tb < t1 - .2: tr.add(_piano(tr, n, 1.2, .035 + .02 * e), tb, .25)
        tr.add(tr.kick(.12 + .15 * e), t); t += 4 * B; i += 1

ESTILOS["bossa"] = bossa
BPM["bossa"] = 128

# ---------- metrô noturno (11/12/2026) ----------
def _rhodes(tr, n, d, g=.05):  # piano elétrico: seno com sino curto no ataque e trêmolo estéreo lento
    x = tr.tt(d); f = tr.nf(n); s = np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * f * 2 * x) * np.exp(-x * 3) + .2 * np.sin(2 * np.pi * f * 7 * x) * np.exp(-x * 25)
    return s * np.exp(-x * 1.1) * (1 + .18 * np.sin(2 * np.pi * 4.5 * x)) * tr.env(len(x), .004, .3) * g
def _emenda(tr, g=.2):  # percussão de trilho: batida grave abafada com um clique de metal
    x = tr.tt(.18); return (np.sin(2 * np.pi * 62 * x) * 1.1 + _lp(tr.rng.standard_normal(len(x)), 1800) * .4 + np.sin(2 * np.pi * 1500 * x) * .08) * np.exp(-x * 28) * g

def metro(tr, t0, t1, bpm, prog, e):
    # trem à noite: o ritmo é o trilho ("ta-tac" no 1 e no "e" do 1, de novo no 3), piano elétrico em acordes longos
    # com trêmolo, sub macio que segue o baixo, chimbal de vassoura nos contratempos e um ar de túnel ao fundo.
    B = 60 / bpm; t = t0; i = 0
    tr.add(_lp(tr.rng.standard_normal(int(SR * (t1 - t0))), 400) * .02, t0)  # ronco do túnel
    while t < t1 - 1e-3:
        root, ch = prog[i % 4]; d = min(4 * B, t1 - t) + .8
        for k, n in enumerate(sorted(ch)): tr.add(_rhodes(tr, n, d, .045), t + k * .02, (-.3, 0, .3, 0)[k % 4])
        x = tr.tt(d); tr.add(np.sin(2 * np.pi * tr.nf(root - 12) * x) * tr.env(len(x), .05, .4) * np.exp(-x * .5) * .14, t)
        for b in (0, 2):
            for p, a in ((0, 1), (.5, .75)):
                tb = t + (b + p) * B
                if tb < t1 - .05: tr.add(_emenda(tr, (.12 + .18 * e) * a), tb)
        for s in range(8):
            tb = t + s * B / 2
            if s % 2 and tb < t1 - .05: tr.add(_lp(_ruido(tr, .09, 40, .04 + .04 * e), 7000), tb, .35)
        if i % 2 == 1:
            topo = sorted(ch)[-1] + 12
            for p, n in ((1.5, topo), (2, topo - 2), (3, topo - 5)):
                tb = t + p * B
                if tb < t1 - .3: tr.add(_rhodes(tr, n, 1.4, .03 + .02 * e), tb, .2)
        t += 4 * B; i += 1

ESTILOS["metro"] = metro
BPM["metro"] = 92
