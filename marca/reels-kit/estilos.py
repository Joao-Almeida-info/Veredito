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
