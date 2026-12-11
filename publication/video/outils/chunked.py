# Transcrit chaque passage où le micro est ouvert (entre deux silences numériques), un par un : pas de boucle d'hallucination.
import json, sys, wave, numpy as np, time
from faster_whisper import WhisperModel
D = sys.argv[1]; DUR = 806.47
sil = []; cur = None
for line in open(f"{D}/sil70.txt"):
    k, v = line.split(': '); v = float(v)
    if k == 'silence_start': cur = v
    else: sil.append((cur, v)); cur = None
if cur is not None: sil.append((cur, DUR))
opens = []; t = 0.0
for a, b in sil:
    if a - t >= 0.25: opens.append([t, a])
    t = b
if DUR - t >= 0.25: opens.append([t, DUR])
merged = []
for a, b in opens:
    if merged and a - merged[-1][1] <= 0.6: merged[-1][1] = b
    else: merged.append([a, b])
print(f"passages micro ouvert : {len(merged)} | durée : {sum(b-a for a,b in merged):.0f} s", flush=True)
w = wave.open(f"{D}/voix.wav"); sr = w.getframerate(); audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
model = WhisperModel("small", device="cpu", compute_type="int8")
pad = np.zeros(int(0.25 * sr), dtype=np.float32)
out = []; t0 = time.time()
for i, (a, b) in enumerate(merged):
    clip = np.concatenate([pad, audio[int(a*sr):int(b*sr)], pad])
    segs, _ = model.transcribe(clip, language="fr", beam_size=5, word_timestamps=True, condition_on_previous_text=False, temperature=0.0, vad_filter=False)
    words = [{'w': x.word, 's': round(a - 0.25 + x.start, 2), 'e': round(a - 0.25 + x.end, 2), 'p': round(x.probability, 2)} for s in segs for x in (s.words or [])]
    text = ''.join(x['w'] for x in words).strip(); p = round(sum(x['p'] for x in words) / len(words), 2) if words else 0
    out.append({'i': i, 's': round(a, 2), 'e': round(b, 2), 'text': text, 'p': p, 'words': words})
    print(f"{i:3d} [{a:6.1f}-{b:6.1f}] {b-a:4.1f}s p={p:.2f} | {text[:100]}", flush=True)
json.dump(out, open(f"{D}/regions.json", 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f"terminé en {time.time()-t0:.0f} s", flush=True)
