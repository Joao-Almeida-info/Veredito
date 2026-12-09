from kit import *
T = 13.6
J = [('app-227300', 'Euro Truck Simulator 2', 'R$ 16,74', 'R$ 66,99'),
     ('app-1771300', 'Kingdom Come: Deliverance II', 'R$ 98,67', 'R$ 299,00'),
     ('app-377160', 'Fallout 4', 'R$ 14,99', 'R$ 59,99')]
CART = [cartao(j[0], 440) for j in J]
D0, DUR = 1.6, 3.2           # início dos jogos e tempo de cada um
FIM = D0 + DUR * 3            # 11.2
def preco(fr, xy, s, cor, risco=0.0, esc=1.0):
    f = fH(int(120 * esc)); d = ImageDraw.Draw(fr); txt(fr, xy, s, f, fill=cor, st=12)
    if risco > 0:
        w = d.textlength(s, font=f); x0 = xy[0] - w / 2 - 10; y = xy[1]
        d.line((x0, y, x0 + (w + 20) * risco, y), fill=(255, 77, 94), width=12)
def desenha(t):
    fr = fundo(t, T)
    if t < D0:
        u = t / D0; s = back(min(1, u * 2.2))
        txt(fr, (W / 2, 820), 'VOCÊ', fH(int(190 * s)), st=16)
        rgbtxt(fr, (W / 2, 1010), 'PERDEU ESSA?', fH(int(170 * s)))
        if t > .6: txt(fr, (W / 2, 1180), 'os preços da Black Friday já acabaram', fI(48), fill=(200, 204, 212), st=8)
        return fr
    if t < FIM:
        k = int((t - D0) // DUR); u = (t - D0 - k * DUR) / DUR; cid, nome, bf, hoje = J[k]
        tl = (t - D0 - k * DUR)
        ent = easeout(tl / .35); sai = ease(clamp((tl - (DUR - .25)) / .25, 0, 1))
        cx = W / 2 + (1 - ent) * 700 - sai * 700
        cola(fr, CART[k], cx, 720, 1.0, 4 * math.sin(t * 2))
        txt(fr, (cx, 220), nome, fI(54 if len(nome) < 22 else 46), st=8)
        txt(fr, (W / 2, 1270), 'NA BLACK FRIDAY', fM(40), fill=(107, 216, 138), st=6)
        jump = 1.15  # momento em que o preço sobe
        if tl < jump:
            preco(fr, (W / 2, 1390), bf, (107, 216, 138))
        else:
            v = clamp((tl - jump) / .2, 0, 1)
            preco(fr, (W / 2, 1390), bf, (120, 126, 140), risco=v, esc=.75)
            s = back(clamp((tl - jump - .1) / .3, 0, 1))
            txt(fr, (W / 2, 1520), 'HOJE', fM(40), fill=(255, 77, 94), st=6)
            if s > 0: preco(fr, (W / 2, 1640), hoje, (255, 77, 94), esc=1.25 * s)
            sh = tremor(t, 22 * math.exp(-(tl - jump - .1) * 8) if tl > jump + .1 else 0)
            fr = desloca(fr, *sh)
        txt(fr, (W / 2, 120), '%d/3' % (k + 1), fM(36), fill=(127, 168, 255), st=5)
        return fr
    u = (t - FIM) / (T - FIM); s = back(min(1, u * 3))
    txt(fr, (W / 2, 620), 'Da próxima vez,', fI(int(70 * s)), st=9)
    rgbtxt(fr, (W / 2, 780), 'A GENTE TE AVISA', fH(int(150 * s)))
    # sininho
    d = ImageDraw.Draw(fr); bx, by = W / 2, 1000 + 6 * math.sin(t * 14) * (1 if u < .5 else 0)
    d.pieslice((bx - 90, by - 100, bx + 90, by + 80), 180, 360, fill=(255, 176, 32)); d.rectangle((bx - 90, by - 10, bx + 90, by + 50), fill=(255, 176, 32))
    d.rounded_rectangle((bx - 115, by + 40, bx + 115, by + 75), 16, fill=(255, 176, 32)); d.ellipse((bx - 28, by + 70, bx + 28, by + 120), fill=(255, 176, 32))
    txt(fr, (W / 2, 1290), 'Promoção de Inverno da Steam: 17/12', fI(50), fill=(127, 200, 255), st=8)
    txt(fr, (W / 2, 1380), 'Veredito abre 8/12', fI(50), st=8)
    segue(fr, t, 1620)
    return fr
tr = Trilha(T, 128)
tr.batida(0, D0, kick=False, arp=.05); tr.add(tr.riser(1.2, .25), .4); tr.add(tr.impact(.7), D0)
tr.batida(D0, FIM, arp=.045)
for k in range(3):
    t0 = D0 + k * DUR; tr.add(tr.whoosh(.4, .3), t0 - .1); tr.add(tr.ai(.4), t0 + 1.25); tr.add(tr.impact(.45), t0 + 1.25)
tr.add(tr.ding(.35), FIM + .15); tr.batida(FIM, T, kick=False, arp=.04)
grava('reel-perdeu', T, desenha, tr)
