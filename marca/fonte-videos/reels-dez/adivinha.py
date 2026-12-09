from kit import *
T = 16.0
CAPA = capa_img('cp')  # Cyberpunk 2077
# recorte de cima da capa (cabelo e jaqueta), sem o nome do jogo
CROP = CAPA.crop((20, 0, 280, 210)).resize((880, 711), Image.LANCZOS)
FULL = cartao('cp', 520)
REV = 11.5
def desenha(t):
    fr = fundo(t, T)
    if t < REV:
        txt(fr, (W / 2, 230), 'ADIVINHA O JOGO', fH(130), st=14)
        rgbtxt(fr, (W / 2, 370), 'ANTES DE VER', fH(110))
        u = clamp((t - .5) / (REV - .5), 0, 1); blur = 34 * (1 - u) ** 1.4 + 3
        im = CROP.filter(ImageFilter.GaussianBlur(blur)).convert('RGBA')
        m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 50, fill=255); im.putalpha(m)
        fr.alpha_composite(im, (100, 500))
        seg = int(REV - t) + 1 if t > REV - 5 else None
        if seg and seg <= 5:
            p = 1 + .2 * math.exp(-((t % 1)) * 6)
            caixa(fr, (W / 2 - 110 * p, 1340 - 110 * p, W / 2 + 110 * p, 1340 + 110 * p), int(110 * p), (255, 176, 32, 255))
            txt(fr, (W / 2, 1340), str(seg), fH(int(160 * p)), fill=(10, 12, 16), st=0)
        else:
            txt(fr, (W / 2, 1340), 'comenta seu chute', fI(60), st=8)
            txt(fr, (W / 2, 1420), 'antes da resposta', fI(60), st=8)
        txt(fr, (W / 2, 1560), 'a imagem vai clareando...', fI(44), fill=(168, 173, 184), st=6)
        return fr
    u = (t - REV) / (T - REV); s = back(min(1, u * 3))
    fr = flash_im(fr, max(0, 1 - (t - REV) / .25))
    cola(fr, FULL, W / 2, 820, .9 * s, 0)
    rgbtxt(fr, (W / 2, 260), 'CYBERPUNK 2077', fH(int(130 * s)))
    txt(fr, (W / 2, 1420), 'Acertou? Comenta 🟩 ou 🟥'.replace(' 🟩 ou 🟥', ': SIM ou NÃO'), fI(54), st=8)
    txt(fr, (W / 2, 1510), 'No Veredle é todo dia, a partir de 8/12', fI(44), fill=(200, 204, 212), st=6)
    segue(fr, t, 1680)
    return fr
def flash_im(fr, a):
    if a <= 0: return fr
    return Image.blend(fr, Image.new('RGBA', fr.size, (255, 255, 255, 255)), min(1, a))
tr = Trilha(T, 110, 17)
tr.musica('misterio')
for k in range(5): tr.add(tr.tick(.3), REV - 5 + k)
tr.add(tr.riser(2.0, .25), REV - 2); tr.add(tr.impact(.8), REV); tr.add(tr.ding(.35), REV + .1)
grava('reel-adivinha', T, desenha, tr)
