# Kit para os reels de dezembro: fundo, textos, capas, trilha e saída em vídeo.
import glob, random, math, subprocess, os, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S = '/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/'
FD = '/mnt/skills/examples/canvas-design/canvas-fonts/'
fH = lambda s: ImageFont.truetype(FD + 'BigShoulders-Bold.ttf', max(2, int(s)))
fI = lambda s: ImageFont.truetype(FD + 'InstrumentSans-Bold.ttf', max(2, int(s)))
fM = lambda s: ImageFont.truetype(FD + 'JetBrainsMono-Bold.ttf', max(2, int(s)))
W, H, FPS = 1080, 1920, 30
TAU = 2 * math.pi
RGB = [(255, 77, 94), (255, 176, 32), (242, 245, 59), (53, 224, 122), (34, 199, 255), (106, 107, 255), (217, 77, 255)]
RAR = {'Lendário': (255, 181, 71), 'Épico': (185, 140, 255), 'Raro': (90, 169, 255), 'Incomum': (107, 216, 138), 'Comum': (195, 199, 207)}
ease = lambda u: u * u * (3 - 2 * u)
clamp = lambda v, a, b: max(a, min(b, v))
def easeout(u): u = clamp(u, 0, 1); return 1 - (1 - u) ** 3
def back(u):
    u = clamp(u, 0, 1); c = 1.7; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2

def grad(w):
    g = Image.new('RGB', (max(1, w), 1))
    for x in range(g.width):
        u = x / max(1, g.width - 1) * (len(RGB) - 1); i = int(u); f = u - i; a, b = RGB[i], RGB[min(i + 1, 6)]
        g.putpixel((x, 0), tuple(int(a[j] + (b[j] - a[j]) * f) for j in range(3)))
    return g

_WALL = None
def parede():
    global _WALL
    if _WALL is None:
        random.seed(9); caps = sorted(glob.glob(S + 'capas/st/app-*.jpg')); random.shuffle(caps)
        cw, ch = 200, 300; wall = Image.new('RGB', (W + 1000, H + 1000), (7, 8, 12)); k = 0
        for r in range(int((H + 1000) / (ch + 14)) + 1):
            for c in range(int((W + 1000) / (cw + 14)) + 2):
                im = Image.open(caps[k % len(caps)]).convert('RGB').resize((cw, ch)); k += 1
                wall.paste(im, (c * (cw + 14) - (r % 2) * (cw // 2), r * (ch + 14)))
        wall = wall.rotate(-9, resample=Image.BICUBIC).crop((300, 300, 300 + W + 400, 300 + H + 400))
        _WALL = Image.blend(wall, Image.new('RGB', wall.size, (7, 8, 12)), .84)
    return _WALL

def fundo(t, T):
    ox = int(200 + 140 * math.sin(TAU * t / T)); oy = int(200 + 100 * math.sin(TAU * t / T + 1.3))
    fr = parede().crop((ox, oy, ox + W, oy + H)).convert('RGBA')
    caixa(fr, (0, 0, W, 10), 0, (31, 99, 230, 255))
    return fr

def txt(im, xy, s, f, fill=(242, 243, 245), a='mm', st=10, sc=(7, 8, 12)):
    ImageDraw.Draw(im).text(xy, s, font=f, fill=fill, anchor=a, stroke_width=st, stroke_fill=sc)

AZUL = (127, 168, 255)
def arcotxt(im, xy, s, f, a='mm', st=14):
    # texto em degradê RGB (só para o reel de Fundadores)
    d = ImageDraw.Draw(im); d.text(xy, s, font=f, fill=(7, 8, 12), anchor=a, stroke_width=st, stroke_fill=(7, 8, 12))
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text(xy, s, font=f, fill=255, anchor=a); bb = m.getbbox()
    if bb: im.paste(grad(bb[2] - bb[0]).resize((bb[2] - bb[0], bb[3] - bb[1])), bb[:2], m.crop(bb))
def rgbtxt(im, xy, s, f, a='mm', st=14):
    # destaque em cor sólida da marca (sem arco-íris)
    txt(im, xy, s, f, fill=AZUL, a=a, st=st)

def capa_img(nome):
    for p in (S + 'capas/st/' + nome + '.jpg', S + 'img/' + nome + '.jpg'):
        if os.path.exists(p): return Image.open(p).convert('RGB')
    raise FileNotFoundError(nome)

def cartao(nome, w=420):
    h = int(w * 1.5); im = capa_img(nome).resize((w, h), Image.LANCZOS)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), int(w * .067), fill=255)
    c = Image.new('RGBA', (w + 60, h + 60), (0, 0, 0, 0)); sh = Image.new('RGBA', c.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((30, 40, w + 30, h + 40), 30, fill=(0, 0, 0, 170)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    c.alpha_composite(sh); c.paste(im, (30, 30), m); return c

def cola(fr, c, cx, cy, s=1.0, ang=0.0, alpha=1.0):
    if s <= 0.01 or alpha <= 0: return
    cc = c.resize((max(1, int(c.width * s)), max(1, int(c.height * s))), Image.BICUBIC)
    if ang: cc = cc.rotate(ang, resample=Image.BICUBIC, expand=True)
    if alpha < 1:
        a = cc.getchannel('A').point(lambda v: int(v * alpha)); cc.putalpha(a)
    fr.alpha_composite(cc, (int(cx - cc.width / 2), int(cy - cc.height / 2)))

def caixa(fr, box, r, fill, outline=None, width=0):
    x0, y0, x1, y1 = box
    if x1 - x0 < 2 or y1 - y0 < 2: return
    r = max(0, min(int(r), int((x1 - x0) / 2), int((y1 - y0) / 2)))
    L = Image.new('RGBA', fr.size, (0, 0, 0, 0)); ImageDraw.Draw(L).rounded_rectangle(box, r, fill=fill, outline=outline, width=width); fr.alpha_composite(L)

def tremor(t, forca, seed=0):
    if forca <= 0: return (0, 0)
    r = np.random.default_rng(int(t * FPS) + seed * 9999); return (r.uniform(-1, 1) * forca, r.uniform(-1, 1) * forca)

def desloca(fr, dx, dy):
    if not dx and not dy: return fr
    out = Image.new('RGBA', fr.size, (7, 8, 12, 255)); out.alpha_composite(fr, (int(dx), int(dy))); return out

def segue(fr, t, y=1790):
    # selo "Segue pra não perder" pulsando de leve
    p = 1 + 0.04 * math.sin(t * 6)
    f = fI(int(46 * p)); d = ImageDraw.Draw(fr); s = 'Segue @vereditogame_ pra não perder'
    w = d.textlength(s, font=f) + 70
    caixa(fr, (W / 2 - w / 2, y - 45 * p, W / 2 + w / 2, y + 45 * p), int(45 * p), (31, 99, 230, 235))
    d = ImageDraw.Draw(fr); d.text((W / 2, y), s, font=f, fill=(255, 255, 255), anchor='mm')

# ---------- som ----------
SR = 44100
class Trilha:
    def __init__(self, T, bpm=128, seed=5):
        self.T = T; self.N = int(SR * T); self.L = np.zeros(self.N); self.R = np.zeros(self.N); self.B = 60 / bpm; self.rng = np.random.default_rng(seed)
    def tt(self, d): return np.arange(int(SR * d)) / SR
    def add(self, s, t, pan=0.0, g=1.0):
        i = int(t * SR)
        if i >= self.N or i < 0: return
        j = min(self.N, i + len(s)); s = s[:j - i] * g; self.L[i:j] += s * (1 - max(0, pan)); self.R[i:j] += s * (1 + min(0, pan))
    nf = staticmethod(lambda n: 440 * 2 ** ((n - 69) / 12))
    def env(self, n, a=.004, r=.05):
        e = np.ones(n); ai = min(n, max(1, int(a * SR))); ri = min(n, max(1, int(r * SR))); e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
    def saw(self, f, d, det=(0,), g=.1):
        x = self.tt(d); s = sum(2 * ((x * f * 2 ** (c / 1200)) % 1) - 1 for c in det) / len(det); return s * self.env(len(x)) * g
    def kick(self, g=.85):
        x = self.tt(.3); f = np.geomspace(150, 42, len(x)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 9) * g
    def clap(self, g=.3):
        x = self.tt(.2); n = self.rng.standard_normal(len(x)); return n * np.exp(-x * 24) * g * .5
    def hat(self, g=.08):
        x = self.tt(.05); n = np.diff(np.concatenate([[0], self.rng.standard_normal(len(x))])); return n * np.exp(-x * 70) * g
    def whoosh(self, d=.5, g=.3):
        x = self.tt(d); n = self.rng.standard_normal(len(x)); cs = np.cumsum(np.concatenate([[0], n])); ks = np.linspace(40, 3, len(x)).astype(int)
        idx = np.arange(len(x)); lo = np.clip(idx - ks, 0, None); out = (cs[idx + 1] - cs[lo]) / np.maximum(1, idx + 1 - lo)
        return out * np.sin(np.linspace(0, np.pi, len(x))) ** 1.5 * g * 4
    def pop(self, f=900, g=.3):
        x = self.tt(.12); fr = np.geomspace(f * 1.8, f, len(x)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-x * 35) * g
    def ai(self, g=.35):  # "ai": tom que despenca, com vibrato
        x = self.tt(.55); fr = np.geomspace(700, 180, len(x)) * (1 + .03 * np.sin(2 * np.pi * 14 * x)); s = np.sin(2 * np.pi * np.cumsum(fr) / SR)
        s = np.sign(s) * np.abs(s) ** .6; return s * self.env(len(x), .01, .2) * g
    def ding(self, g=.3):
        x = self.tt(1.2); s = sum(np.sin(2 * np.pi * self.nf(n) * x) * a for n, a in ((88, 1), (95, .5), (100, .3))); return s * np.exp(-x * 3.5) * g
    def impact(self, g=.8):
        g *= .5; x = self.tt(1.4); f = np.geomspace(120, 30, len(x)); b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 2.4)
        return (b + self.rng.standard_normal(len(x)) * np.exp(-x * 6) * .3) * g
    def tick(self, g=.25):
        x = self.tt(.06); return np.sin(2 * np.pi * 2000 * x) * np.exp(-x * 80) * g
    def riser(self, d, g=.2):
        g *= .4; x = self.tt(d); f = np.geomspace(200, 2000, len(x)); ph = np.cumsum(f) / SR; s = (2 * (ph % 1) - 1) * .5 + self.rng.standard_normal(len(x)) * .3; return s * (x / d) ** 2 * g
    def pad(self, notas, d, g=.05):
        x = self.tt(d); s = sum(np.sin(2 * np.pi * self.nf(n) * x) + .3 * np.sin(2 * np.pi * self.nf(n) * 2.003 * x) for n in notas) / len(notas)
        return s * self.env(len(x), min(.6, d / 3), min(.9, d / 2)) * g
    def sino(self, n, g=.05):
        x = self.tt(1.6); return (np.sin(2 * np.pi * self.nf(n) * x) + .2 * np.sin(2 * np.pi * self.nf(n) * 3 * x)) * np.exp(-x * 2.2) * self.env(len(x), .005, .3) * g
    def batida(self, t0, t1, prog=((45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])), arp=.05, kick=True):
        # versão calma (lo-fi): acorde longo, baixo macio e uma nota por tempo
        B = 60 / 84; t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]; d = min(4 * B, t1 - t) + .8
            self.add(self.pad([c + 12 for c in ch], d, .07), t)
            self.add(self.pad([root + 12], d, .09), t)
            notas = [ch[0] + 24, ch[2] + 12, ch[1] + 24, ch[2] + 24]
            for b in range(4):
                if t + b * B < t1 - .2: self.add(self.sino(notas[b]), t + b * B, .3 if b % 2 else -.3)
            t += 4 * B; i += 1
    def batida_antiga(self, t0, t1, prog=((45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])), arp=.05, kick=True):
        B = self.B; t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]
            for b in range(4):
                tb = t + b * B
                if tb >= t1: break
                if kick: self.add(self.kick(), tb)
                if kick and b in (1, 3): self.add(self.clap(), tb)
                self.add(self.hat(), tb + B / 2, .4)
                if kick:
                    for s in range(2): self.add(self.saw(self.nf(root + (12 if s else 0)), B / 2 * .9, (-8, 8), .14), tb + s * B / 2)
                notas = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
                for s in range(4): self.add(self.saw(self.nf(notas[(b * 4 + s) % 4]), B / 4 * .85, (-12, 0, 12), arp), tb + s * B / 4, .25 if s % 2 else -.25)
            t += 4 * B; i += 1
    def salva(self, path):
        m = np.stack([self.L, self.R], 1); m = np.tanh(m * 1.0); m /= np.abs(m).max() * 1.1
        fo = int(.5 * SR); m[-fo:] *= np.linspace(1, 0, fo)[:, None]
        w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype('<i2').tobytes()); w.close()

def grava(nome, T, desenha, trilha):
    trilha.salva(nome + '.wav')
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', nome + '.wav',
                          '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', nome + '.tmp.mp4'], stdin=subprocess.PIPE)
    for f in range(int(T * FPS)):
        fr = desenha(f / FPS); p.stdin.write(fr.convert('RGB').tobytes())
    p.stdin.close(); p.wait(); os.replace(nome + '.tmp.mp4', nome + '.mp4'); print('ok', nome)

# ---------- uma música diferente por vídeo ----------
from scipy.signal import lfilter, butter
def _lp(x, fc):
    b, a = butter(2, min(.99, fc / (SR / 2))); return lfilter(b, a, x)
def _ep(self, n, d, g=.05):  # piano elétrico (tremolo)
    x = self.tt(d); f = self.nf(n)
    s = (np.sin(2 * np.pi * f * x + .8 * np.sin(2 * np.pi * f * x)) * np.exp(-x * 2.5)) * (1 + .25 * np.sin(2 * np.pi * 5 * x))
    return s * self.env(len(x), .004, .2) * g
def _pizz(self, n, g=.08):  # pizzicato curtinho
    x = self.tt(.35); f = self.nf(n); s = np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * 2 * f * x); return s * np.exp(-x * 14) * g
def _caixinha(self, n, g=.05):  # caixinha de música
    x = self.tt(2.0); f = self.nf(n); s = np.sin(2 * np.pi * f * x) + .35 * np.sin(2 * np.pi * f * 4.07 * x) * np.exp(-x * 6); return s * np.exp(-x * 1.8) * g
def _cordas(self, notas, d, g=.05):  # cordas suaves (serra filtrada)
    x = self.tt(d); s = sum(2 * ((x * self.nf(n) * 2 ** (c / 1200)) % 1) - 1 for n in notas for c in (-7, 0, 7)) / (3 * len(notas))
    return _lp(s, 1400) * self.env(len(x), min(.8, d / 3), min(1.0, d / 2)) * g
def _tambor(self, g=.25):  # tambor grave e macio
    x = self.tt(.6); f = np.geomspace(90, 50, len(x)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 6) * g
def _bumbo_leve(self, g=.3):
    x = self.tt(.25); f = np.geomspace(110, 45, len(x)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 14) * g
def _escova(self, g=.04):
    x = self.tt(.12); return _lp(self.rng.standard_normal(len(x)), 6000) * np.exp(-x * 30) * g
def _arp_synth(self, n, d, g=.04):
    x = self.tt(d); s = sum(2 * ((x * self.nf(n) * 2 ** (c / 1200)) % 1) - 1 for c in (-10, 10)) / 2
    return _lp(s, 2200) * self.env(len(x), .005, d * .6) * g
def musica(self, estilo, t0=0.0, t1=None):
    t1 = self.T if t1 is None else t1
    if estilo == 'lofi':
        return self.batida(t0, t1)
    if estilo == 'jazz':  # nota polêmica: acordes com sétima, baixo andando, escovinha
        B = 60 / 92; prog = ((50, [60, 65, 69, 72]), (55, [59, 62, 65, 69]), (48, [59, 64, 67, 71]), (45, [60, 64, 67, 71]))
        t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]
            for n in ch: self.add(_ep(self, n, 4 * B + .5, .035), t + (.02 * ch.index(n)), -.15)
            for b, iv in enumerate((0, 7, 12, 10)):
                tb = t + b * B
                if tb < t1: self.add(_lp(self.saw(self.nf(root + iv - 12), B * .9, (0,), .22), 350), tb)
                if tb < t1: self.add(_escova(self), tb + B / 2, .3); self.add(_escova(self, .025), tb + B * .83, .3)
            t += 4 * B; i += 1
        return
    if estilo == 'epico':  # duelo: cordas + tambor grave
        B = 60 / 90; prog = ((38, [62, 65, 69]), (34, [62, 65, 70]), (36, [60, 64, 67]), (33, [61, 64, 69]))
        t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]; d = 4 * B + .6
            self.add(_cordas(self, ch, d, .09), t); self.add(_cordas(self, [root + 12], d, .08), t)
            for b in (0, 2, 2.5):
                if t + b * B < t1: self.add(_tambor(self, .3 if b == 0 else .18), t + b * B)
            t += 4 * B; i += 1
        return
    if estilo == 'fofo':  # amigo: pizzicato brincalhão em dó maior
        B = 60 / 112; prog = ((48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67]))
        mel = [0, 2, 1, 2]; t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]
            for b in range(4):
                tb = t + b * B
                if tb >= t1: break
                self.add(_pizz(self, root, .14), tb)
                self.add(_pizz(self, ch[mel[b]] + 12, .07), tb + B / 2, .3 if b % 2 else -.3)
                if b == 3: self.add(_pizz(self, ch[2] + 12, .05), tb + B * .75, .3)
            t += 4 * B; i += 1
        return
    if estilo == 'synth':  # fundadores: synthwave com bumbo leve
        B = 60 / 104; prog = ((41, [65, 69, 72]), (43, [67, 70, 74]), (45, [64, 69, 72]), (38, [65, 69, 74]))
        t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]
            self.add(_cordas(self, ch, 4 * B + .4, .06), t)
            for b in range(4):
                tb = t + b * B
                if tb >= t1: break
                self.add(_bumbo_leve(self), tb)
                if b in (1, 3): self.add(_escova(self, .06), tb)
                self.add(_lp(self.saw(self.nf(root), B / 2 * .9, (-6, 6), .25), 500), tb); self.add(_lp(self.saw(self.nf(root), B / 2 * .9, (-6, 6), .25), 500), tb + B / 2)
                for s in range(4): self.add(_arp_synth(self, ch[s % 3] + 12 * (1 + s // 3), B / 4 * .9), tb + s * B / 4, .3 if s % 2 else -.3)
            t += 4 * B; i += 1
        return
    if estilo == 'misterio':  # adivinha: caixinha de música + drone grave
        B = 60 / 76; prog = ((40, [64, 67, 71]), (36, [64, 67, 72]), (38, [62, 66, 69]), (35, [63, 66, 71]))
        frase = [2, 1, 0, 1, 2, 0, 1, 0]; t = t0; i = 0
        while t < t1 - 1e-3:
            root, ch = prog[i % 4]; d = 4 * B + .5
            self.add(_cordas(self, [root, root + 7], d, .07), t)
            for k in range(8):
                tk = t + k * B / 2
                if tk < t1 - .3: self.add(_caixinha(self, ch[frase[k]] + 12), tk, .25 if k % 2 else -.25)
            t += 4 * B; i += 1
        return
    raise ValueError(estilo)
Trilha.musica = musica

# SEM_MUSICA=1: só efeitos sonoros (a música entra pelo Instagram)
if os.environ.get('SEM_MUSICA'):
    Trilha.musica = lambda self, *a, **k: None
    _grava0 = grava
    def grava(nome, T, desenha, trilha): _grava0(nome + '-sfx', T, desenha, trilha)
