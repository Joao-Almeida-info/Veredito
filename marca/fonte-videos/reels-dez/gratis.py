from kit import *
T = 17.3
# nota = % de quem recomenda na Steam ÷ 10 (dados de 30/11/2026); todos de graça na Steam
J = [('app-304930', 'Unturned', '9,1', 'Raro', '91% recomendam, em 565 mil avaliações'),
     ('app-440', 'Team Fortress 2', '9,1', 'Raro', '91% recomendam, em 1,2 milhão de avaliações'),
     ('app-3419430', 'Bongo Cat', '9,7', 'Lendário', '97% recomendam. É um gato batendo tambor.')]
C = [cartao(j[0], 420) for j in J]
D0, DUR = 2.0, 4.3
FIM = D0 + DUR * 3
VERDE = (107, 216, 138)
def desenha(t):
    fr = fundo(t, T)
    if t < D0:
        s = back(min(1, t / .5))
        txt(fr, (W / 2, 820), 'DE GRAÇA', fH(int(190 * s)), st=16)
        rgbtxt(fr, (W / 2, 1010), 'E NOTA ALTA', fH(int(170 * s)))
        if t > .5: txt(fr, (W / 2, 1180), '3 jogos que custam R$ 0 na Steam', fI(48), fill=(200, 204, 212), st=8)
        return fr
    if t < FIM:
        k = int((t - D0) // DUR); tl = t - D0 - k * DUR; cid, nome, nota, rar, obs = J[k]; cor = RAR[rar]
        ent = easeout(tl / .45); sai = ease(clamp((tl - (DUR - .3)) / .3, 0, 1)); cx = W / 2 + (1 - ent) * 700 - sai * 700
        cola(fr, C[k], cx, 700, 1.0, -2 * math.sin(t * 1.5))
        txt(fr, (cx, 200), nome, fI(60), st=8)
        caixa(fr, (cx - 120, 1075 - 42, cx + 120, 1075 + 42), 42, VERDE + (255,))
        txt(fr, (cx, 1075), 'R$ 0', fH(60), fill=(10, 12, 16), st=0)
        rev = 1.4
        if tl >= rev:
            s = back(clamp((tl - rev) / .35, 0, 1))
            caixa(fr, (W / 2 - 360 * s, 1230 - 95 * s, W / 2 + 360 * s, 1230 + 95 * s), int(60 * s), cor + (255,))
            dx = 40 if len(rar) > 5 else 0; txt(fr, (W / 2 - 170 - dx, 1230), nota, fH(int(150 * s)), fill=(10, 12, 16), st=0)
            txt(fr, (W / 2 + 110 + dx, 1230), rar.upper(), fH(int(100 * s)), fill=(10, 12, 16), st=0)
            if tl > rev + .4: txt(fr, (W / 2, 1400), obs, fI(42), fill=(200, 204, 212), st=7)
        else:
            txt(fr, (W / 2, 1230), '?', fH(200), fill=AZUL, st=14)
        txt(fr, (W / 2, 110), '%d/3' % (k + 1), fM(36), fill=AZUL, st=5)
        return fr
    u = (t - FIM) / (T - FIM); s = back(min(1, u * 3))
    txt(fr, (W / 2, 640), 'E VOCÊ?', fH(int(190 * s)), st=16)
    rgbtxt(fr, (W / 2, 800), 'Qual jogo grátis', fH(int(100 * s)))
    rgbtxt(fr, (W / 2, 910), 'você mais jogou?', fH(int(100 * s)))
    txt(fr, (W / 2, 1060), 'Comenta aqui embaixo 👇'.replace(' 👇', ''), fI(54), st=8)
    txt(fr, (W / 2, 1160), 'nota = % que recomenda na Steam ÷ 10', fI(38), fill=(150, 156, 170), st=6)
    segue(fr, t, 1400)
    return fr
tr = Trilha(T, 84, 12)
tr.musica('lofi')
for k in range(3):
    t0 = D0 + k * DUR; tr.add(tr.whoosh(.4, .15), t0 - .1); tr.add(tr.ding(.22 if k < 2 else .32), t0 + 1.4)
grava('reel-gratis', T, desenha, tr)
