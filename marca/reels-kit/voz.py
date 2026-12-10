"""voz.py — narração com o Piper (voz pt_BR "faber", CC0), sem internet na hora de falar.
Uso: python3 voz.py receita.json saida.wav saida_fala.json
receita = {"T": segundos do vídeo, "falas": ["frase 1", {"texto": "frase 2", "t": 3.2}], "velocidade": 1.0, "pausa": 0.25, "inicio": 0.3}
- cada fala começa em "t" (se dado) ou logo depois da anterior (+pausa). *palavra* = ênfase (só visual; a voz lê sem asteriscos).
- velocidade > 1 fala mais rápido. Saída: wav mono 44,1 kHz com a narração no tempo certo + fala.json para window.FALA.
Modelo: variável PIPER_MODELO ou ~/piper-voz/pt_BR-faber-medium.onnx (o workflow baixa)."""
import sys, json, os, wave, io, re
import numpy as np
from scipy.signal import resample_poly

SR = 44100
MODELO = os.environ.get("PIPER_MODELO", os.path.expanduser("~/piper-voz/pt_BR-faber-medium.onnx"))

def sintetiza(voz, texto, vel):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        try:
            try: from piper_tts import SynthesisConfig
            except ImportError: from piper import SynthesisConfig
            voz.synthesize_wav(texto, w, syn_config=SynthesisConfig(length_scale=1.0 / vel))
        except (ImportError, AttributeError, TypeError):
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(voz.config.sample_rate)
            voz.synthesize(texto, w, length_scale=1.0 / vel)
    buf.seek(0)
    with wave.open(buf, "rb") as r:
        sr = r.getframerate(); a = np.frombuffer(r.readframes(r.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    g = np.gcd(sr, SR)
    return resample_poly(a, SR // g, sr // g).astype(np.float32)

def apara(a, lim=0.012):
    idx = np.where(np.abs(a) > lim)[0]
    if not len(idx): return a, 0
    i0, i1 = max(0, idx[0] - int(.02 * SR)), min(len(a), idx[-1] + int(.04 * SR))
    return a[i0:i1], i0

def palavras(texto, t0, t1):
    ws = texto.split()
    peso = [len(re.sub(r"[*]", "", w)) + 1.5 + (3 if re.search(r"[,;:]$", w) else 0) + (4 if re.search(r"[.!?…]$", w) else 0) for w in ws]
    tot = sum(peso) or 1; t = t0; out = []
    for w, p in zip(ws, peso):
        d = (t1 - t0) * p / tot
        out.append({"p": w.replace("*", ""), "t0": round(t, 3), "t1": round(t + d, 3), "e": w.startswith("*") and w.rstrip(",.!?;:…").endswith("*")})
        t += d
    return out

def main(rec, saida, saida_json):
    R = json.load(open(rec)); T = float(R.get("T", 15)); vel = float(R.get("velocidade", 1.05))
    try: from piper_tts import PiperVoice
    except ImportError: from piper import PiperVoice
    voz = PiperVoice.load(MODELO)
    pista = np.zeros(int(T * SR) + SR, np.float32); t = float(R.get("inicio", .3)); F = []
    for f in R.get("falas", []):
        if isinstance(f, str): f = {"texto": f}
        texto = f["texto"]; t = float(f.get("t", t))
        a, _ = apara(sintetiza(voz, texto.replace("*", ""), float(f.get("velocidade", vel))))
        i = int(t * SR); a = a[: max(0, len(pista) - i)]; pista[i:i + len(a)] += a
        d = len(a) / SR
        F.append({"t0": round(t, 3), "t1": round(t + d, 3), "texto": texto.replace("*", ""), "palavras": palavras(texto, t, t + d)})
        t = t + d + float(R.get("pausa", .25))
    pk = np.max(np.abs(pista)) or 1; pista = pista / pk * 0.7
    pista = pista[: int(T * SR)]
    with wave.open(saida, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(pista, -1, 1) * 32767).astype(np.int16).tobytes())
    json.dump(F, open(saida_json, "w"), ensure_ascii=False)
    fim = F[-1]["t1"] if F else 0
    print("voz ok", round(fim, 2), "de", T, "(passou do fim!)" if fim > T else "")

if __name__ == "__main__":
    main(*sys.argv[1:4])
