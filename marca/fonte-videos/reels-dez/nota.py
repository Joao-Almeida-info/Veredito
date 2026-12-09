from kit import *
T = 20.5
# nota = % de quem recomenda na Steam ÷ 10 (dados de 30/11/2026)
J = [('app-1172470', 'Apex Legends', '6,8', 'Comum', '68% recomendam'),
     ('dota2', 'Dota 2', '8,0', 'Incomum', '80% recomendam'),
     ('cs2', 'Counter-Strike 2', '8,6', 'Raro', '86% recomendam, em 10 milhões de avaliações')]
C = [cartao(j[0], 420) for j in J]
D0, DUR = 2.0, 4.3
FIM = D0 + DUR * 3
def desenha(t):
    fr = fundo(t, T)
    if t < D0:
        s = back(min(1, t / .5))
        txt(fr, (W / 2, 820), 'NOTA', fH(int(200 * s)), st=16)
        rgbtxt(fr, (W / 2, 1010), 'POLÊMICA', fH(int(200 * s)))
        if t > .5: txt(fr, (W / 2, 1180), 'a raridade que esses jogos tiraram', fI(48), fill=(200, 204, 212), st=8)
        return fr
    if t < FIM:
        k = int((t - D0) // DUR); tl = t - D0 - k * DUR; cid, nome, nota, rar, obs = J[k]; cor = RAR[rar]
        ent = easeout(tl / .35); sai = ease(clamp((tl - (DUR - .25)) / .25, 0, 1)); cx = W / 2 + (1 - ent) * 700 - sai * 700
        cola(fr, C[k], cx, 700, 1.0, -3 * math.sin(t * 2))
        txt(fr, (cx, 200), nome, fI(60), st=8)
        rev = 1.4
        if tl >= rev:
            s = back(clamp((tl - rev) / .3, 0, 1))
            caixa(fr, (W / 2 - 330 * s, 1170 - 95 * s, W / 2 + 330 * s, 1170 + 95 * s), int(60 * s), cor + (255,))
            txt(fr, (W / 2 - 150, 1170), nota, fH(int(150 * s)), fill=(10, 12, 16), st=0)
            txt(fr, (W / 2 + 110, 1170), rar.upper(), fH(int(100 * s)), fill=(10, 12, 16), st=0)
            if tl > rev + .4: txt(fr, (W / 2, 1340), obs, fI(44), fill=(200, 204, 212), st=7)
            if k == 2 and tl > rev + .8: rgbtxt(fr, (W / 2, 1470), 'NEM ÉPICO?!', fH(120))
            sh = tremor(t, 18 * math.exp(-(tl - rev) * 9)); fr = desloca(fr, *sh)
        else:
            txt(fr, (W / 2, 1170), '?', fH(200), fill=(127, 168, 255), st=14)
        txt(fr, (W / 2, 110), '%d/3' % (k + 1), fM(36), fill=(127, 168, 255), st=5)
        return fr
    e = t - FIM; s = back(min(1, e / .6))
    rgbtxt(fr, (W / 2, 640), 'CONCORDA?', fH(int(200 * s)))
    if e > .9: txt(fr, (W / 2, 820), 'Comenta qual jogo merecia', fI(56), st=8)
    if e > 1.5: s3 = back(min(1, (e - 1.5) / .5)); txt(fr, (W / 2, 950), 'LENDÁRIO', fH(int(170 * s3)), fill=RAR['Lendário'], st=14)
    if e > 2.4: txt(fr, (W / 2, 1110), 'nota = % que recomenda na Steam ÷ 10', fI(38), fill=(150, 156, 170), st=6)
    if e > 3.0: segue(fr, t, 1400)
    return fr
tr = Trilha(T, 120, 11)
tr.musica('jazz'); tr.add(tr.impact(.7), D0)
for k in range(3):
    t0 = D0 + k * DUR; tr.add(tr.whoosh(.4, .3), t0 - .1); tr.add(tr.riser(.9, .15), t0 + .1); tr.add(tr.impact(.55), t0 + 1.4)
tr.add(tr.ai(.3), D0 + 2 * DUR + 2.2)
tr.add(tr.ding(.25), FIM + 1.5)
grava('reel-nota', T, desenha, tr)
