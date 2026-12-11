"""voz.py — narração com o Piper, sem internet na hora de falar.
Uso: python3 voz.py receita.json saida.wav saida_fala.json

receita = {"T": segundos, "falas": [...], "velocidade": 1.05, "pausa": 0.25, "inicio": 0.3, "personagem": "narrador"}
cada fala: "texto"  ou  {"texto": "...", "t": 3.2, "personagem": "mascote", "voz": "faber", "tom": 4, "efeito": "radio",
                         "emocao": "animado", "velocidade": 1.1, "volume": 1.0}
- *palavra* = ênfase visual (a voz lê sem asteriscos).
- NOMES EM INGLÊS: pronuncia.json ensina o narrador a falar (Hollow Knight → "Rólou Náit"); num caso só, {Nome|como fala}.
- PAUSAS: "..." ou "…" = 0,6 s; "[pausa 1.2]" = o tempo que quiser; ". " no meio da fala = 0,3 s. A legenda espera junto.
- VOZES (modelos Piper pt_BR): "faber" (CC0, masculina, a mais natural) e "edresson" (CC BY 4.0, masculina, mais crua;
  se usar, credite "Voz: Edresson Casanova, CC BY 4.0" na descrição do post).
- tom: semitons (+ agudo, − grave), sem mudar a velocidade. efeito: radio, telefone, megafone, robo, eco, caverna, sussurro, tv.
- emocao: calmo, normal, animado, tenso (mexe no ritmo e na variação da fala).
- Padrão: o personagem "narrador" (a voz que o dono aprovou). Os campos da fala ainda o ajustam, se preciso.
Saída: wav mono 44,1 kHz no tempo certo + fala.json (window.FALA, com "personagem" em cada frase).
Modelos: ~/piper-voz/pt_BR-<voz>-<qualidade>.onnx (o workflow baixa) ou PIPER_DIR."""
import sys, json, os, wave, io, re
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt

SR = 44100
DIR = os.environ.get("PIPER_DIR", os.path.expanduser("~/piper-voz"))
MODELOS = {"faber": "pt_BR-faber-medium.onnx", "edresson": "pt_BR-edresson-low.onnx"}
EMOCAO = {  # length_scale (×), noise_scale, noise_w
    "calmo": (1.12, .55, .6), "normal": (1.0, .667, .8), "animado": (.9, .8, 1.0), "tenso": (.96, .45, .5)}
PERSONAGENS = {  # o dono escolheu: só o narrador (os outros testados em 10/12 não agradaram)
    "narrador": {"voz": "faber", "tom": -1.5, "efeito": "sala", "emocao": "calmo"},
}
_cache = {}

# ---------- pronúncia de nomes em inglês (pronuncia.json + {Legenda|como fala} no roteiro) ----------
CHAVE = re.compile(r"\{([^|{}]*)\|([^{}]*)\}")
def _carrega_pron():
    try: d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pronuncia.json"), encoding="utf-8"))
    except Exception: return []
    L = "A-Za-zÀ-ÿ0-9"
    return [(re.compile(r"(?<![" + L + "])" + re.escape(k) + r"(?![" + L + "])", re.I), v) for k, v in sorted(d.items(), key=lambda kv: -len(kv[0])) if not k.startswith("_")]
PRON = _carrega_pron()
def legenda(t): return CHAVE.sub(lambda m: m.group(1), t)
def falado(t):
    partes, ult, out = [], 0, ""
    for m in CHAVE.finditer(t):  # trecho com pronúncia manual fica protegido do dicionário
        partes.append((t[ult:m.start()], True)); partes.append((m.group(2), False)); ult = m.end()
    partes.append((t[ult:], True))
    for txt, dic in partes:
        if dic:
            for rx, v in PRON: txt = rx.sub(v, txt)
        out += txt
    return out

def carrega(voz):
    if voz not in _cache:
        try: from piper_tts import PiperVoice
        except ImportError: from piper import PiperVoice
        m = os.path.join(DIR, MODELOS.get(voz, voz if voz.endswith(".onnx") else MODELOS["faber"]))
        if not os.path.exists(m): m = os.path.join(DIR, MODELOS["faber"])
        _cache[voz] = PiperVoice.load(m)
    return _cache[voz]

def sintetiza(voz, texto, ls, ns, nw):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        try:
            try: from piper_tts import SynthesisConfig
            except ImportError: from piper import SynthesisConfig
            voz.synthesize_wav(texto, w, syn_config=SynthesisConfig(length_scale=ls, noise_scale=ns, noise_w_scale=nw))
        except (ImportError, AttributeError, TypeError):
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(voz.config.sample_rate)
            voz.synthesize(texto, w, length_scale=ls, noise_scale=ns, noise_w=nw)
    buf.seek(0)
    with wave.open(buf, "rb") as r:
        sr = r.getframerate(); a = np.frombuffer(r.readframes(r.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return a, sr

def reamostra(a, de, para):
    de, para = int(round(de)), int(round(para)); g = np.gcd(de, para)
    return resample_poly(a, para // g, de // g).astype(np.float32)

# ---------- efeitos (numpy/scipy, determinísticos) ----------
def _bp(a, lo, hi, ordem=4): return sosfilt(butter(ordem, [lo, hi], "band", fs=SR, output="sos"), a)
def _hp(a, f): return sosfilt(butter(2, f, "high", fs=SR, output="sos"), a)
def _rev(a, dur, dec, mix, seed=3):
    n = int(dur * SR); rng = np.random.default_rng(seed); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * dec)
    ir[0] = 1.0; ir /= np.sqrt(np.sum(ir ** 2))
    w = np.convolve(a, ir)[: len(a) + n]; s = np.zeros_like(w); s[: len(a)] = a
    return (s * (1 - mix) + w * mix).astype(np.float32)
def efeito(a, nome):
    if not nome: return a
    if nome == "radio": return np.tanh(_bp(a, 400, 3600) * 3.2) * .45
    if nome == "telefone": return np.tanh(_bp(a, 500, 3000, 6) * 2) * .5
    if nome == "megafone": return _rev(np.tanh(_bp(a, 700, 4200) * 5) * .4, .25, 18, .25)
    if nome == "tv": return _rev(_bp(a, 180, 7000) * 1.1, .2, 25, .15)
    if nome == "robo":
        t = np.arange(len(a)) / SR; r = a * (.55 + .45 * np.sin(2 * np.pi * 55 * t))
        q = np.round(r * 24) / 24; return _rev(q * .9, .15, 30, .15)
    if nome == "eco":
        d = int(.23 * SR); o = np.concatenate([a, np.zeros(d * 3, np.float32)])
        for k, g in ((1, .45), (2, .22), (3, .1)): o[k * d: k * d + len(a)] += a * g
        return o
    if nome == "caverna": return _rev(a, 1.6, 3.2, .45)
    if nome == "sala": return _rev(a, .35, 14, .12)
    if nome == "sussurro":
        rng = np.random.default_rng(9); env = np.abs(a); env = np.convolve(env, np.ones(441) / 441, "same")
        return (_hp(rng.standard_normal(len(a)).astype(np.float32), 1500) * env * 2.2 + _hp(a, 900) * .35).astype(np.float32)
    return a

def apara(a, lim=0.012):
    idx = np.where(np.abs(a) > lim)[0]
    if not len(idx): return a
    return a[max(0, idx[0] - int(.02 * SR)): min(len(a), idx[-1] + int(.04 * SR))]

PAUSA_RE = re.compile(r"(\.\.\.|…|\[pausa(?:\s+[\d.,]+)?\]|(?<=[.!?])\s+(?=\S))")
def pedacos(texto):
    """Quebra a fala nas pausas: "..." ou "…" = 0,6 s; "[pausa 1.2]" = o tempo pedido; fim de frase no meio (". ", "! ", "? ") = 0,3 s.
    Devolve [(trecho, pausa_depois)]. As reticências continuam na legenda; [pausa] some dela."""
    out, ult = [], 0
    for m in PAUSA_RE.finditer(texto):
        g = m.group(0).strip()
        if g in ("...", "…"): trecho, pausa = texto[ult:m.end()], .6
        elif g.startswith("[pausa"):
            n = re.findall(r"[\d.,]+", g); trecho, pausa = texto[ult:m.start()], float(n[0].replace(",", ".")) if n else .8
        else: trecho, pausa = texto[ult:m.start()], .3
        if trecho.strip(): out.append((trecho.strip(), pausa))
        elif out and g: out[-1] = (out[-1][0], max(out[-1][1], pausa))  # "... [pausa 2]" vale 2 s, não soma
        ult = m.end()
    if texto[ult:].strip(): out.append((texto[ult:].strip(), 0))
    return out or [(texto, 0)]

def fala_audio(f, vel_padrao):
    p = dict(PERSONAGENS.get(f.get("personagem") or "", {})); p.update({k: v for k, v in f.items() if v is not None})
    ls, ns, nw = EMOCAO.get(p.get("emocao", "normal"), EMOCAO["normal"])
    vel = float(p.get("velocidade", vel_padrao)); k = 2 ** (float(p.get("tom", 0)) / 12); voz = carrega(p.get("voz", "faber"))
    partes, trechos, pos = [], [], 0
    for trecho, pausa in pedacos(p["texto"]):
        fala = falado(re.sub(r"(\.\.\.|…)$", ".", trecho.replace("*", "")))
        # tom sem mudar a duração: pede ao Piper uma fala k× mais lenta e depois toca k× mais rápido
        a, sr = sintetiza(voz, fala, ls / vel * k, ns, nw)
        a = apara(reamostra(a, sr * k, SR) if abs(k - 1) > 1e-3 else reamostra(a, sr, SR))
        trechos.append((legenda(trecho), pos / SR, len(a) / SR)); partes += [a, np.zeros(int(pausa * SR), np.float32)]; pos += len(a) + int(pausa * SR)
    a = efeito(np.concatenate(partes), p.get("efeito"))
    pk = np.max(np.abs(a)) or 1
    return (a / pk * .8 * float(p.get("volume", 1))).astype(np.float32), p.get("personagem") or p.get("voz", "faber"), trechos

def palavras(texto, t0, t1):
    ws = texto.split()
    peso = [len(w.replace("*", "")) + 1.5 + (3 if re.search(r"[,;:]$", w) else 0) + (4 if re.search(r"[.!?…]$", w) else 0) for w in ws]
    tot = sum(peso) or 1; t = t0; out = []
    for w, p in zip(ws, peso):
        d = (t1 - t0) * p / tot
        out.append({"p": w.replace("*", ""), "t0": round(t, 3), "t1": round(t + d, 3), "e": w.startswith("*") and w.rstrip(",.!?;:…").endswith("*")})
        t += d
    return out

def main(rec, saida, saida_json):
    R = json.load(open(rec)); T = float(R.get("T", 15)); vel = float(R.get("velocidade", 1.05))
    pista = np.zeros(int(T * SR) + 4 * SR, np.float32); t = float(R.get("inicio", .3)); F = []
    for f in R.get("falas", []):
        if isinstance(f, str): f = {"texto": f}
        f = dict(f); f.setdefault("personagem", R.get("personagem") or "narrador")
        if "voz" in R and "voz" not in f and not f.get("personagem"): f["voz"] = R["voz"]
        t = float(f.get("t", t)); a, quem, trechos = fala_audio(f, vel)
        i = int(t * SR); a = a[: max(0, len(pista) - i)]; pista[i:i + len(a)] += a
        d = trechos[-1][1] + trechos[-1][2] if trechos else 0
        pal = [w for tr, o, du in trechos for w in palavras(tr, t + o, t + o + du)]
        F.append({"t0": round(t, 3), "t1": round(t + d, 3), "texto": legenda(re.sub(r"\s*\[pausa[^\]]*\]\s*", " ", f["texto"])).replace("*", "").strip(), "personagem": quem, "palavras": pal})
        t = t + d + float(f.get("pausa", R.get("pausa", .25)))
    pk = np.max(np.abs(pista)) or 1; pista = (pista / pk * .75)[: int(T * SR)]
    with wave.open(saida, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(pista, -1, 1) * 32767).astype(np.int16).tobytes())
    json.dump(F, open(saida_json, "w"), ensure_ascii=False)
    fim = F[-1]["t1"] if F else 0
    print("voz ok", round(fim, 2), "de", T, "(passou do fim!)" if fim > T else "")

if __name__ == "__main__":
    main(*sys.argv[1:4])
