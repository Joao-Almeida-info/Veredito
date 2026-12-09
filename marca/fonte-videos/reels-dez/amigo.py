from kit import *
import glob
T = 12.5
caps = sorted(glob.glob(S + 'capas/st/app-*.jpg'))[:60]
MINI = []
for p in caps:
    im = Image.open(p).convert('RGB').resize((150, 225)); m = Image.new('L', (150, 225), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 149, 224), 12, fill=255)
    c = Image.new('RGBA', (150, 225), (0, 0, 0, 0)); c.paste(im, (0, 0), m); MINI.append(c)
def desenha(t):
    fr = fundo(t, T)
    s = back(min(1, t / .5))
    txt(fr, (W / 2, 250), 'MARCA AQUELE AMIGO', fH(int(120 * s)), st=14)
    rgbtxt(fr, (W / 2, 390), 'QUE COMPRA NA PROMOÇÃO', fH(int(92 * s)))
    txt(fr, (W / 2, 500), 'e não joga nenhum', fH(int(92 * s)), st=12)
    # biblioteca enchendo
    n = int(clamp((t - 1.2) / 5.2, 0, 1) * 36)
    for i in range(n):
        r, c = divmod(i, 6); x = 95 + c * 160 + 75; y = 640 + r * 120 + 112
        cola(fr, MINI[i], x, y, .72, (i * 37 % 9) - 4)
    lib = int(347 * ease(clamp((t - 1.2) / 5.2, 0, 1)))
    caixa(fr, (100, 1450, 980, 1640), 40, (20, 22, 30, 235), (255, 255, 255, 60), 2)
    txt(fr, (330, 1510), 'BIBLIOTECA', fM(36), fill=(168, 173, 184), st=0); txt(fr, (330, 1580), str(lib), fH(90), st=0)
    txt(fr, (760, 1510), 'JOGADOS', fM(36), fill=(168, 173, 184), st=0)
    if t > 6.6:
        s2 = back(clamp((t - 6.6) / .3, 0, 1)); txt(fr, (760, 1580), '2', fH(int(90 * s2)), fill=(255, 77, 94), st=0)
        fr = desloca(fr, *tremor(t, 16 * math.exp(-(t - 6.6) * 8)))
    if t > 7.8:
        segue(fr, t, 1780)
    return fr
tr = Trilha(T, 124, 3)
tr.musica('fofo')
for i in range(0, 36, 3): tr.add(tr.pop(800 + i * 15, .18), 1.2 + i / 36 * 5.2)
tr.add(tr.ai(.45), 6.6); tr.add(tr.impact(.6), 6.6)
grava('reel-amigo', T, desenha, tr)
