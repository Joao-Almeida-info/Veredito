from kit import *
T = 9.0
def desenha(t):
    fr = fundo(t, T)
    s = back(min(1, t / .5))
    txt(fr, (W / 2, 260), 'FUNDADORES', fM(48), fill=(127, 168, 255), st=6)
    # grade de 100 vagas acendendo em RGB
    n = int(clamp((t - .3) / 3.2, 0, 1) * 100)
    for i in range(100):
        r, c = divmod(i, 10); x = 165 + c * 83; y = 380 + r * 83
        if i < n:
            col = RGB[(i + int(t * 10)) % 7]; caixa(fr, (x - 32, y - 32, x + 32, y + 32), 16, col + (255,))
        else:
            caixa(fr, (x - 32, y - 32, x + 32, y + 32), 16, (44, 50, 66, 255))
    txt(fr, (W / 2, 1270), 'SÓ 100 VAGAS', fH(120), fill=(255, 176, 32), st=12)
    if t > 3.7:
        s2 = back(clamp((t - 3.7) / .3, 0, 1)); p = 1 + .05 * math.sin((t - 3.7) * 7)
        txt(fr, (W / 2, 1450), 'FALTAM', fH(int(120 * s2)), st=12)
        arcotxt(fr, (W / 2, 1600), '3 DIAS', fH(int(210 * s2 * p)))
        fr = desloca(fr, *tremor(t, 14 * math.exp(-(t - 3.7) * 8)))
    if t > 4.8:
        txt(fr, (W / 2, 1745), 'Abre 8/12 à meia-noite · ativa o sininho do perfil', fI(40), fill=(200, 204, 212), st=6)
        segue(fr, t, 1840)
    return fr
tr = Trilha(T, 126, 21)
tr.musica('synth')
for i in range(0, 100, 10): tr.add(tr.tick(.2), .4 + i / 100 * 3.2)
tr.add(tr.riser(1.3, .25), 2.4); tr.add(tr.impact(.85), 3.7)
grava('reel-faltam3', T, desenha, tr)
