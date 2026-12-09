from kit import *
T = 17.5
P = [('app-3240220', 'GTA V', 'rdr2', 'Red Dead 2'), ('portal2', 'Portal 2', 'app-220', 'Half-Life 2'), ('bg3', "Baldur's Gate 3", 'elden', 'Elden Ring')]
C = [(cartao(a, 400), cartao(b, 400)) for a, _, b, _ in P]
D0, DUR = 2.0, 4.3
FIM = D0 + DUR * 3  # 11.6
def desenha(t):
    fr = fundo(t, T)
    if t < D0:
        s = back(min(1, t / .5))
        txt(fr, (W / 2, 820), 'SÓ PODE', fH(int(190 * s)), st=16)
        rgbtxt(fr, (W / 2, 1010), 'ESCOLHER UM', fH(int(170 * s)))
        txt(fr, (W / 2, 1180), 'rodada 2', fM(44), fill=(127, 168, 255), st=6)
        return fr
    if t < FIM:
        k = int((t - D0) // DUR); tl = t - D0 - k * DUR; a, na, b, nb = P[k]; ca, cb = C[k]
        ent = easeout(tl / .4); sai = ease(clamp((tl - (DUR - .25)) / .25, 0, 1))
        off = (1 - ent) * 600 + sai * 900
        cola(fr, ca, 290 - off, 860 + 14 * math.sin(t * 2.2), 1.0, 5 + 2 * math.sin(t * 1.7))
        cola(fr, cb, W - 290 + off, 860 + 14 * math.sin(t * 2.2 + 3), 1.0, -5 - 2 * math.sin(t * 1.7 + 1))
        txt(fr, (W / 2, 250), 'RODADA %d/3' % (k + 1), fM(44), fill=(127, 168, 255), st=6)
        rgbtxt(fr, (W / 2, 370), 'QUAL VOCÊ JOGA?', fH(120))
        p = math.exp(-((tl % .5) / .5) * 6); r = int(88 * (1 + .12 * p))
        if ent > .6:
            d = ImageDraw.Draw(fr); d.ellipse((W / 2 - r, 860 - r, W / 2 + r, 860 + r), fill=(255, 176, 32), outline=(7, 8, 12), width=8)
            d.text((W / 2, 860), 'VS', font=fH(int(110 * (1 + .12 * p))), fill=(10, 12, 16), anchor='mm')
        for x0, n, l in ((290 - off, na, 'A'), (W - 290 + off, nb, 'B')):
            caixa(fr, (x0 - 46, 1240, x0 + 46, 1332), 46, (31, 99, 230, 255)); txt(fr, (x0, 1286), l, fH(70), st=0)
            txt(fr, (x0, 1400), n, fI(50), st=8)
        return fr
    u = (t - FIM) / (T - FIM); s = back(min(1, u * 3))
    txt(fr, (W / 2, 700), 'Comenta seus votos', fI(int(66 * s)), st=9)
    rgbtxt(fr, (W / 2, 880), '1A  2B  3A', fH(int(220 * s)))
    txt(fr, (W / 2, 1060), '(assim mesmo)', fI(44), fill=(168, 173, 184), st=6)
    segue(fr, t, 1400)
    return fr
tr = Trilha(T, 128, 8)
tr.musica('epico'); tr.add(tr.impact(.7), D0)
for k in range(3): tr.add(tr.whoosh(.45, .35), D0 + k * DUR - .15); tr.add(tr.pop(700, .35), D0 + k * DUR + .5)
tr.add(tr.ding(.3), FIM + .1)
grava('reel-duelo2', T, desenha, tr)
