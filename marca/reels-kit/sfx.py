# Biblioteca de efeitos sonoros sintetizados (sem material de terceiros).
# Cada efeito: f(tr, g=volume, tom=1.0) -> array. "tom" muda a altura (0.5 = oitava abaixo, 2 = oitava acima),
# para o mesmo efeito não soar igual em todo vídeo.
import numpy as np
from kit import SR, _lp

def _ru(tr, d): return tr.rng.standard_normal(int(SR * d))
def _sweep(tr, f0, f1, d, onda="sin"):
    x = tr.tt(d); f = np.geomspace(f0, f1, len(x)); ph = np.cumsum(f) / SR
    return np.sin(2 * np.pi * ph) if onda == "sin" else np.where(ph % 1 < .5, 1., -1.)
def _hp(s, k=1):
    for _ in range(k): s = np.diff(np.concatenate([[0], s]))
    return s

def laser(tr, g=.3, tom=1): x = tr.tt(.35); return _sweep(tr, 2400 * tom, 220 * tom, .35, "sq") * np.exp(-x * 7) * g * .5
def moeda(tr, g=.3, tom=1):
    a = _sweep(tr, 988 * tom, 988 * tom, .07, "sq") * .5; b = _sweep(tr, 1319 * tom, 1319 * tom, .35, "sq") * np.exp(-tr.tt(.35) * 8) * .5
    return np.concatenate([a, b]) * g
def vidro(tr, g=.25, tom=1):
    x = tr.tt(1.5); return sum(np.sin(2 * np.pi * f * tom * x) * a for f, a in ((2093, 1), (3520, .6), (5274, .35))) * np.exp(-x * 4) * g * .5
def gongo(tr, g=.4, tom=1):
    x = tr.tt(3.0); s = sum(np.sin(2 * np.pi * f * tom * x * (1 + .002 * np.sin(2 * np.pi * 3 * x))) * a for f, a in ((110, 1), (164, .7), (233, .5), (311, .4), (415, .25)))
    return s * np.exp(-x * 1.1) * tr.env(len(x), .01, .5) * g * .4
def sonar(tr, g=.25, tom=1):
    x = tr.tt(1.6); return np.sin(2 * np.pi * 1200 * tom * x) * np.exp(-x * 3) * (1 + .4 * np.exp(-((x - .45) ** 2) / .002)) * g * .5
def estalo(tr, g=.35, tom=1): x = tr.tt(.05); return _hp(_ru(tr, .05), 2) * np.exp(-x * 160) * g * .4
def carimbo(tr, g=.6, tom=1):
    x = tr.tt(.45); f = np.geomspace(140 * tom, 55 * tom, len(x)); b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 14)
    return (b + _lp(_ru(tr, .45), 900) * np.exp(-x * 40) * 3) * g * .6
def digital(tr, g=.25, tom=1):  # ruído digital / glitch
    x = tr.tt(.4); n = np.repeat(tr.rng.uniform(-1, 1, len(x) // 300 + 1), 300)[:len(x)]
    return n * (np.sin(2 * np.pi * 37 * tom * x) > 0) * tr.env(len(x), .002, .05) * g * .6
def sinos_vento(tr, g=.12, tom=1):
    out = np.zeros(int(SR * 2.4)); notas = [84, 88, 91, 93, 96, 100]
    for k in range(7):
        n = notas[int(tr.rng.integers(0, len(notas)))]; i = int(SR * (k * .22 + tr.rng.uniform(0, .08))); x = tr.tt(1.2)
        s = np.sin(2 * np.pi * tr.nf(n) * tom * x) * np.exp(-x * 4); j = min(len(out), i + len(s)); out[i:j] += s[:j - i]
    return out * g
def taiko(tr, g=.6, tom=1):
    x = tr.tt(.9); f = np.geomspace(90 * tom, 60 * tom, len(x)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 5) + _lp(_ru(tr, .9), 400) * np.exp(-x * 25) * 2) * g * .6
def explosao(tr, g=.6, tom=1):
    x = tr.tt(2.2); n = _lp(_ru(tr, 2.2), int(700 * tom)) * 3; f = np.geomspace(70 * tom, 28 * tom, len(x))
    return (n * np.exp(-x * 2.5) + np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 3)) * g * .5
def vento(tr, g=.2, tom=1, d=2.5):
    x = tr.tt(d); n = _lp(_ru(tr, d), int(500 * tom)) * 4; return n * (.6 + .4 * np.sin(2 * np.pi * .7 * x)) * np.sin(np.linspace(0, np.pi, len(x))) * g
def coracao(tr, g=.5, tom=1):
    a = tr.kick(.8); b = tr.kick(.5); out = np.zeros(int(SR * .7)); out[:len(a)] += a; i = int(SR * .2); out[i:i + len(b)] += b[:len(out) - i]
    return _lp(out, int(300 * tom)) * g
def zip_(tr, g=.25, tom=1): x = tr.tt(.25); return _hp(_ru(tr, .25)) * (np.sin(2 * np.pi * 60 * tom * x) > .2) * np.linspace(.3, 1, len(x)) * g * .5
def bloop(tr, g=.3, tom=1): x = tr.tt(.18); return _sweep(tr, 300 * tom, 900 * tom, .18) * np.exp(-x * 14) * g
def queda(tr, g=.3, tom=1): x = tr.tt(.9); return _sweep(tr, 1600 * tom, 120 * tom, .9) * tr.env(len(x), .01, .2) * g * .5
def subida(tr, g=.3, tom=1): x = tr.tt(.9); return _sweep(tr, 150 * tom, 1500 * tom, .9) * tr.env(len(x), .05, .1) * g * .5
def erro(tr, g=.3, tom=1):
    a = _sweep(tr, 196 * tom, 196 * tom, .18, "sq"); b = _sweep(tr, 147 * tom, 147 * tom, .3, "sq") * np.exp(-tr.tt(.3) * 4)
    return np.concatenate([a, np.zeros(int(SR * .05)), b]) * g * .35
def acerto(tr, g=.3, tom=1):
    return np.concatenate([_sweep(tr, f * tom, f * tom, .09, "sq") * .5 for f in (523, 659, 784)] + [_sweep(tr, 1047 * tom, 1047 * tom, .3, "sq") * np.exp(-tr.tt(.3) * 6) * .5]) * g
def tique_taque(tr, g=.2, tom=1, n=4):
    out = np.zeros(int(SR * n * .5))
    for k in range(n):
        x = tr.tt(.04); s = np.sin(2 * np.pi * (2200 if k % 2 else 1700) * tom * x) * np.exp(-x * 120); i = int(SR * k * .5); out[i:i + len(s)] += s
    return out * g
def caixa_reg(tr, g=.3, tom=1):  # "ka-ching"
    return np.concatenate([estalo(tr, 1) * .8, np.zeros(int(SR * .04)), vidro(tr, 1, tom * 1.2)]) * g
def papel(tr, g=.2, tom=1): x = tr.tt(.3); return _hp(_lp(_ru(tr, .3), int(3000 * tom))) * np.sin(np.linspace(0, np.pi, len(x))) * g * 4
def agua(tr, g=.2, tom=1):
    out = np.zeros(int(SR * .8))
    for k in range(5):
        i = int(SR * tr.rng.uniform(0, .5)); s = bloop(tr, .6, tom * tr.rng.uniform(.8, 1.6)); j = min(len(out), i + len(s)); out[i:j] += s[:j - i]
    return out * g

SFX = {"laser": laser, "moeda": moeda, "vidro": vidro, "gongo": gongo, "sonar": sonar, "estalo": estalo, "carimbo": carimbo,
       "digital": digital, "sinos_vento": sinos_vento, "taiko": taiko, "explosao": explosao, "vento": vento, "coracao": coracao,
       "zip": zip_, "bloop": bloop, "queda": queda, "subida": subida, "erro": erro, "acerto": acerto, "tique_taque": tique_taque,
       "caixa_registradora": caixa_reg, "papel": papel, "agua": agua}

# ---------- feira (10/12/2026) ----------
def _reed(tr, f, d):
    x = tr.tt(d); ph1 = np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 5.5 * x))) / SR; ph2 = ph1 * 1.0045
    return _lp(np.where(ph1 % 1 < .32, 1., -1.) + np.where(ph2 % 1 < .28, 1., -1.) * .8, 2600)
def fole(tr, g=.3, tom=1):  # sanfona: um "fom!" de acorde maior com o fole abrindo
    d = .55; x = tr.tt(d); s = sum(_reed(tr, 261.6 * tom * r, d) for r in (1, 1.26, 1.5, 2)) / 4
    return s * np.minimum(1, x / .03) * np.exp(-x * 3.2) * (1 + .3 * np.exp(-x * 20)) * g
def sacola(tr, g=.3, tom=1):  # sacola plástica amassando: chiado agudo em rajadas com estalinhos
    d = .5; x = tr.tt(d); n = _hp(_ru(tr, d)); am = np.repeat(tr.rng.uniform(0, 1, int(d * 60) + 1) ** 3, int(SR / 60) + 1)[:len(x)]
    cr = (tr.rng.uniform(0, 1, len(x)) > .9985) * tr.rng.uniform(-1, 1, len(x)) * 6
    return _lp(n * am * 2 + cr, int(9000 * min(tom, 2))) * np.sin(np.linspace(0, np.pi, len(x))) ** .5 * g
def porta_aco(tr, g=.35, tom=1):  # porta de enrolar de loja descendo: chacoalhar metálico acelerando + baque no chão
    d = 1.3; out = np.zeros(int(SR * d)); tk = 0.0; k = 0
    while tk < 1.0:
        i = int(SR * tk); x = tr.tt(.09); s = sum(np.sin(2 * np.pi * f * tom * x) for f in (523, 811, 1240)) * np.exp(-x * 45) * .35 + _hp(_ru(tr, .09)) * np.exp(-x * 60) * .5
        j = min(len(out), i + len(s)); out[i:j] += s[:j - i] * (.6 + .4 * tr.rng.uniform()); k += 1; tk += max(.035, .11 - k * .004)
    i = int(SR * 1.0); x = tr.tt(.3); bq = (np.sin(2 * np.pi * np.cumsum(np.geomspace(140 * tom, 60 * tom, len(x))) / SR) * 1.2 + _lp(_ru(tr, .3), 1200) * 2) * np.exp(-x * 14)
    out[i:i + len(bq)] += bq[:len(out) - i]; return out * g

SFX.update({"fole": fole, "sacola": sacola, "porta_aco": porta_aco})

# ---------- câmara escura e verão (10/12/2026, 2ª leva) ----------
def obturador(tr, g=.35, tom=1):  # câmera de filme: clique duplo da cortina + mola do avanço
    out = np.zeros(int(SR * .32))
    for i0, a in ((0, 1), (int(SR * .055), .7)):
        x = tr.tt(.04); s = (_hp(_ru(tr, .04)) * 1.4 + np.sin(2 * np.pi * 1900 * tom * x) * .5) * np.exp(-x * 140) * a; out[i0:i0 + len(s)] += s
    x = tr.tt(.18); mola = _lp(_ru(tr, .18), int(2500 * tom)) * np.exp(-x * 25) * .35; i0 = int(SR * .12); out[i0:i0 + len(mola)] += mola[:len(out) - i0]
    return out * g * .4
def pingo(tr, g=.3, tom=1):  # gota caindo na água: "plip" com chirp que sobe e cauda curta
    x = tr.tt(.22); f = np.geomspace(700 * tom, 2100 * tom, len(x)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 26)
    return (s + _lp(_ru(tr, .22), 3000) * np.exp(-x * 80) * .3) * g
def interruptor(tr, g=.4, tom=1):  # interruptor de parede: "tlec" seco com corpo de plástico
    x = tr.tt(.08); return (_hp(_ru(tr, .08)) * np.exp(-x * 220) * 1.5 + np.sin(2 * np.pi * 420 * tom * x) * np.exp(-x * 90) * .6) * g * .45
def gelo(tr, g=.3, tom=1):  # cubos de gelo batendo no copo / estalando: 3 tilintares agudos e um estalo
    out = np.zeros(int(SR * .5))
    for k, (dt, f) in enumerate(((0, 2650), (.07, 3320), (.16, 2210))):
        x = tr.tt(.3); s = sum(np.sin(2 * np.pi * f * tom * m * x) * a for m, a in ((1, 1), (2.76, .4), (5.4, .2))) * np.exp(-x * 22) * (.9 - k * .2)
        i = int(SR * dt); out[i:i + len(s)] += s[:len(out) - i]
    out[:int(SR * .03)] += _hp(_ru(tr, .03)) * np.exp(-tr.tt(.03) * 150) * .8
    return out * g * .55
def vibra(tr, g=.35, tom=1):  # celular vibrando em cima da mesa: dois zumbidos "bzz bzz"
    out = np.zeros(int(SR * .75))
    for i0 in (0, int(SR * .42)):
        x = tr.tt(.3); s = np.tanh(3 * np.sin(2 * np.pi * 165 * tom * x)) * (np.sin(2 * np.pi * 31 * x) > -.6) * np.sin(np.pi * np.clip(x / .3, 0, 1)) ** .3
        s = _lp(s, 1800) + _hp(_ru(tr, .3)) * .06; out[i0:i0 + len(s)] += s[:len(out) - i0]
    return out * g
def derreter(tr, g=.3, tom=1):  # algo derretendo e escorrendo: glissando que desce, molhado, com bolhinhas
    d = 1.1; x = tr.tt(d); f = np.geomspace(900 * tom, 140 * tom, len(x)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.sin(2 * np.pi * 9 * x))
    s = s * np.exp(-x * 1.6) * tr.env(len(x), .03, .2) * .5 + _lp(_ru(tr, d), 900) * np.exp(-x * 3) * .25
    return s * g * 1.8

SFX.update({"obturador": obturador, "pingo": pingo, "interruptor": interruptor, "gelo": gelo, "vibra": vibra, "derreter": derreter})

# ---------- metrô (11/12/2026) ----------
def chegada(tr, g=.3, tom=1):  # aviso de estação: três notas de vibrafone subindo (sol, si, ré), com trêmolo leve
    out = np.zeros(int(SR * 2.2))
    for k, (dt, f) in enumerate(((0, 784), (.28, 988), (.56, 1175))):
        x = tr.tt(1.6); s = (np.sin(2 * np.pi * f * tom * x) + .25 * np.sin(2 * np.pi * f * tom * 4 * x) * np.exp(-x * 8)) * np.exp(-x * 2.2) * (1 + .15 * np.sin(2 * np.pi * 6 * x))
        i = int(SR * dt); out[i:i + len(s)] += s[:len(out) - i] * (1 - k * .12)
    return out * g * .45
def portas(tr, g=.3, tom=1):  # porta pneumática: sopro de ar que abre e um baque de borracha no fim
    d = .9; x = tr.tt(d); s = _lp(_ru(tr, d), int(5000 * tom)) * np.sin(np.pi * np.clip(x / .75, 0, 1)) ** .6 * .5
    b = tr.tt(.2); baque = np.sin(2 * np.pi * 90 * tom * b) * np.exp(-b * 25); i = int(SR * .72); s[i:i + len(baque)] += baque[:len(s) - i] * .8
    return s * g
def freio(tr, g=.25, tom=1):  # freio de trem: chiado metálico agudo que desce e um sopro no fim
    d = 1.8; x = tr.tt(d); f = np.geomspace(2600 * tom, 1500 * tom, len(x)) * (1 + .01 * np.sin(2 * np.pi * 7 * x))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * .35 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * .12
    s = s * tr.env(len(x), .3, .5) + _lp(_ru(tr, d), 1200) * np.linspace(.1, .5, len(x))
    return s * g
def trilho(tr, g=.3, tom=1):  # a roda passando na emenda do trilho: "ta-tac" grave e metálico
    out = np.zeros(int(SR * .4))
    for dt, a in ((0, 1), (.13, .8)):
        x = tr.tt(.2); s = (np.sin(2 * np.pi * 70 * tom * x) * 1.2 + _lp(_ru(tr, .2), 2500) * .6 + np.sin(2 * np.pi * 1350 * tom * x) * .15) * np.exp(-x * 30) * a
        i = int(SR * dt); out[i:i + len(s)] += s[:len(out) - i]
    return out * g
SFX.update({"chegada": chegada, "portas": portas, "freio": freio, "trilho": trilho})

# ---------- máquina de garra (11/12/2026) ----------
def motor_garra(tr, g=.25, tom=1, d=1.2):  # motorzinho da garra andando/descendo: zumbido de servo com engrenagem e leve oscilação
    x = tr.tt(d); f = 180 * tom * (1 + .04 * np.sin(2 * np.pi * 3 * x))
    ph = np.cumsum(f) / SR; s = np.where(ph % 1 < .5, 1., -1.) * .25 + np.sin(2 * np.pi * ph * 2) * .3
    s = _lp(s, int(2200 * tom)) + _lp(_ru(tr, d), 3000) * .12 * (np.sin(2 * np.pi * 38 * tom * x) > 0)
    return s * tr.env(len(x), .06, .12) * g
def ficha(tr, g=.3, tom=1):  # ficha de fliperama caindo no moedeiro: tlim metálico + rolamento curto + baque
    out = np.zeros(int(SR * .7)); x = tr.tt(.5)
    tl = sum(np.sin(2 * np.pi * f * tom * x) * a for f, a in ((2637, 1), (3951, .5), (5600, .25))) * np.exp(-x * 14)
    out[:len(tl)] += tl * .6
    r = tr.tt(.3); rol = _lp(_ru(tr, .3), 4000) * (np.sin(2 * np.pi * 26 * r) > .3) * .25; i = int(SR * .12); out[i:i + len(rol)] += rol
    b = tr.tt(.15); bq = np.sin(2 * np.pi * 110 * tom * b) * np.exp(-b * 40); i = int(SR * .44); out[i:i + len(bq)] += bq[:len(out) - i] * .7
    return out * g
SFX.update({"motor_garra": motor_garra, "ficha": ficha})

# ---------- atletismo (12/12/2026) ----------
def largada(tr, g=.45, tom=1):  # tiro de largada: estalo seco forte + eco do estádio batendo em 3 arquibancadas
    out = np.zeros(int(SR * 1.4)); x = tr.tt(.08)
    b = _hp(_ru(tr, .08), 1) * np.exp(-x * 70) * 1.2 + np.sin(2 * np.pi * 95 * tom * x) * np.exp(-x * 40) * .8
    out[:len(b)] += b
    for k, (dt, a) in enumerate(((.18, .35), (.37, .2), (.6, .1))):
        e = _lp(b, int(2500 * tom)) * a; i = int(SR * dt); out[i:i + len(e)] += e[:len(out) - i]
    return out / (np.max(np.abs(out)) + 1e-9) * g
def torcida(tr, g=.3, tom=1, d=3.0):  # torcida de estádio: ruído de multidão (bandas de voz) que cresce e respira, com assobios
    x = tr.tt(d); s = np.zeros(len(x))
    for f0, a in ((350, 1), (700, .7), (1300, .4)):
        n = _lp(_ru(tr, d), int(f0 * 1.6 * tom)) - _lp(_ru(tr, d), int(f0 * .6 * tom)) * .5
        s += n * a * (1 + .25 * np.sin(2 * np.pi * (1.3 + f0 / 900) * x))
    for k in range(3):
        t0 = .3 + k * d / 3.5; w = tr.tt(.5); fs = np.linspace(1800, 2600, len(w)) * tom
        ap = np.sin(2 * np.pi * np.cumsum(fs) / SR) * np.sin(np.linspace(0, np.pi, len(w))) * .25; i = int(SR * t0)
        if i < len(s): s[i:i + len(ap)] += ap[:len(s) - i]
    return s / (np.max(np.abs(s)) + 1e-9) * tr.env(len(x), min(.8, d * .3), min(.8, d * .3)) * g
SFX.update({"largada": largada, "torcida": torcida})

# ---------- painel de aeroporto (14/12/2026) ----------
def flap(tr, g=.3, tom=1, d=1.4):  # letreiro split-flap girando: rajada de "tec-tec" de plaquinhas que desacelera e para num "tac" final
    out = np.zeros(int(SR * (d + .2))); r = tr.rng; tt = 0.0; k = 0
    while tt < d:
        x = tr.tt(.025); c = _hp(_ru(tr, .025), 1) * np.exp(-x * 260) * (.6 + .4 * r.random())
        c += np.sin(2 * np.pi * (900 + 500 * r.random()) * tom * x) * np.exp(-x * 300) * .25
        i = int(SR * tt); out[i:i + len(c)] += c[:len(out) - i]
        tt += .028 + .05 * (tt / d) ** 2 * (1 + .3 * r.random()); k += 1
    x = tr.tt(.08); fim = _hp(_ru(tr, .08), 1) * np.exp(-x * 90) * 1.3 + np.sin(2 * np.pi * 220 * tom * x) * np.exp(-x * 60) * .6
    i = int(SR * d); out[i:i + len(fim)] += fim[:len(out) - i]
    return out / (np.max(np.abs(out)) + 1e-9) * g
def aviso_aeroporto(tr, g=.25, tom=1):  # "plim-plom" de aviso de aeroporto: duas notas de sino (mi → dó) com cauda longa
    out = np.zeros(int(SR * 2.2))
    for dt, f in ((0, 659.3), (.42, 523.3)):
        x = tr.tt(1.7); s = sum(np.sin(2 * np.pi * f * m * tom * x) * a for m, a in ((1, 1), (2, .35), (3.01, .12))) * np.exp(-x * 2.6)
        s *= np.minimum(1, x / .01); i = int(SR * dt); out[i:i + len(s)] += s[:len(out) - i]
    return out / (np.max(np.abs(out)) + 1e-9) * g
SFX.update({"flap": flap, "aviso_aeroporto": aviso_aeroporto})
