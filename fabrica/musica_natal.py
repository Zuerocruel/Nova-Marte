"""Trilha de Natal própria, sintetizada (sem arquivo de ninguém): duas melodias de DOMÍNIO PÚBLICO arranjadas aqui.

    python musica_natal.py saida.wav 120 85     # 120 s; troca para a parte lenta aos 85 s

- Parte 1 (festa): "Jingle Bells" (J. Pierpont, 1857) em caixinha de música + guizos + baixo + acordes suaves, 116 BPM.
- Parte 2 (emoção, da hora em que a luz azul aparece): "Noite Feliz" (F. Gruber, 1818) lenta, celesta e pad, 66 BPM.
Sem numpy: soma nota por nota num array de floats e grava WAV 16 bits estéreo.
"""
from __future__ import annotations

import array
import math
import random
import sys
import wave
from pathlib import Path

SR = 44100
N = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(nome: str) -> float:   # "E5", "F#4"
    n, o = nome[:-1], int(nome[-1])
    s = N[n[0]] + (1 if "#" in n else -1 if "b" in n[1:] else 0)
    return 440.0 * 2 ** ((s + 12 * (o + 1) - 69) / 12)


def caixinha(buf, t0, dur, f, vol):
    """Caixinha de música/celesta: fundamental + 2ª e 4ª harmônicas, ataque curto e queda exponencial."""
    i0, n = int(t0 * SR), int((dur + 1.2) * SR)
    for i in range(n):
        if i0 + i >= len(buf):
            break
        t = i / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 3.2)
        w = 2 * math.pi * f * t
        buf[i0 + i] += vol * env * (math.sin(w) + 0.32 * math.sin(2 * w) * math.exp(-t * 6) + 0.12 * math.sin(4 * w) * math.exp(-t * 9))


def baixo(buf, t0, dur, f, vol):
    i0, n = int(t0 * SR), int(dur * SR)
    for i in range(n):
        if i0 + i >= len(buf):
            break
        t = i / SR
        env = min(1.0, t / 0.01) * math.exp(-t * 2.2)
        buf[i0 + i] += vol * env * (math.sin(2 * math.pi * f * t) + 0.25 * math.sin(4 * math.pi * f * t))


def pad(buf, t0, dur, fs, vol):
    i0, n = int(t0 * SR), int(dur * SR)
    for i in range(n):
        if i0 + i >= len(buf):
            break
        t = i / SR
        env = min(1.0, t / 0.35, (dur - t) / 0.35 if dur - t < 0.35 else 1.0)
        buf[i0 + i] += vol * env * sum(math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 2.003 * t) for f in fs) / len(fs)


def guizo(buf, t0, vol, rnd):
    """Guizo: rajada de ruído agudo com várias campaninhas metálicas, bem curta."""
    i0, n = int(t0 * SR), int(0.09 * SR)
    fs = [5200 + rnd.random() * 2600 for _ in range(4)]
    for i in range(n):
        if i0 + i >= len(buf):
            break
        t = i / SR
        env = math.exp(-t * 55)
        buf[i0 + i] += vol * env * (0.5 * (rnd.random() * 2 - 1) + 0.5 * sum(math.sin(2 * math.pi * f * t) for f in fs) / 4)


ACORDE = {"C": ["C4", "E4", "G4"], "F": ["F3", "A3", "C4"], "G": ["G3", "B3", "D4"], "D7": ["D4", "F#4", "C5"],
          "G7": ["G3", "B3", "F4"], "Am": ["A3", "C4", "E4"]}
RAIZ = {"C": "C3", "F": "F2", "G": "G2", "D7": "D3", "G7": "G2", "Am": "A2"}

# Jingle Bells (refrão), em Dó: (nota, tempos); 16 compassos de 4 tempos, um acorde por compasso
JINGLE = [("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("G5", 1), ("C5", 1.5), ("D5", 0.5), ("E5", 4),
          ("F5", 1), ("F5", 1), ("F5", 1.5), ("F5", 0.5), ("F5", 1), ("E5", 1), ("E5", 1), ("E5", 0.5), ("E5", 0.5),
          ("E5", 1), ("D5", 1), ("D5", 1), ("E5", 1), ("D5", 2), ("G5", 2),
          ("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("G5", 1), ("C5", 1.5), ("D5", 0.5), ("E5", 4),
          ("F5", 1), ("F5", 1), ("F5", 1), ("F5", 1), ("F5", 1), ("E5", 1), ("E5", 1), ("E5", 0.5), ("E5", 0.5),
          ("G5", 1), ("G5", 1), ("F5", 1), ("D5", 1), ("C5", 4)]
JINGLE_AC = ["C", "C", "C", "C", "F", "C", "D7", "G", "C", "C", "C", "C", "F", "C", "G7", "C"]

# Noite Feliz, em Dó, 3/4: 24 compassos de 3 tempos, um acorde por compasso
NOITE = [("G4", 1.5), ("A4", 0.5), ("G4", 1), ("E4", 3), ("G4", 1.5), ("A4", 0.5), ("G4", 1), ("E4", 3),
         ("D5", 2), ("D5", 1), ("B4", 3), ("C5", 2), ("C5", 1), ("G4", 3),
         ("A4", 2), ("A4", 1), ("C5", 1.5), ("B4", 0.5), ("A4", 1), ("G4", 1.5), ("A4", 0.5), ("G4", 1), ("E4", 3),
         ("A4", 2), ("A4", 1), ("C5", 1.5), ("B4", 0.5), ("A4", 1), ("G4", 1.5), ("A4", 0.5), ("G4", 1), ("E4", 3),
         ("D5", 2), ("D5", 1), ("F5", 1.5), ("D5", 0.5), ("B4", 1), ("C5", 3), ("E5", 3),
         ("C5", 1.5), ("G4", 0.5), ("E4", 1), ("G4", 1.5), ("F4", 0.5), ("D4", 1), ("C4", 6)]
NOITE_AC = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "F", "C", "C", "F", "F", "C", "C", "G", "G", "C", "C", "C", "G7", "C", "C"]


def tocar(buf, ini, fim, melodia, acordes, bpm, por_compasso, festa, rnd):
    bt = 60.0 / bpm
    volta = sum(d for _, d in melodia) * bt
    t = ini
    while t < fim:
        tt = t
        for nota, d in melodia:   # melodia
            if tt >= fim:
                break
            caixinha(buf, tt, d * bt, hz(nota), 0.16 if festa else 0.14)
            if not festa:
                caixinha(buf, tt, d * bt, hz(nota) / 2, 0.05)
            tt += d * bt
        for c, ac in enumerate(acordes):   # acordes, baixo e guizos
            tc = t + c * por_compasso * bt
            if tc >= fim:
                break
            pad(buf, tc, min(por_compasso * bt, fim - tc), [hz(x) for x in ACORDE[ac]], 0.05 if festa else 0.07)
            if festa:
                for b in range(por_compasso):
                    if b % 2 == 0:
                        baixo(buf, tc + b * bt, bt * 1.8, hz(RAIZ[ac]), 0.11)
                for e in range(por_compasso * 2):   # guizo em colcheia, mais forte no tempo
                    guizo(buf, tc + e * bt / 2, 0.06 if e % 2 else 0.1, rnd)
            else:
                baixo(buf, tc, por_compasso * bt, hz(RAIZ[ac]), 0.06)
        t += volta


def gerar(destino: Path, duracao: float, troca: float) -> Path:
    rnd = random.Random(25)
    a = array.array("f", [0.0]) * int(duracao * SR + SR)
    b = array.array("f", [0.0]) * int(duracao * SR + SR)
    tocar(a, 0.0, troca + 1.5, JINGLE, JINGLE_AC, 116, 4, True, rnd)
    tocar(b, max(0.0, troca - 0.2), duracao + 1, NOITE, NOITE_AC, 66, 3, False, rnd)
    cf = int(1.5 * SR); ti = int(troca * SR)
    n = int(duracao * SR)
    out = array.array("h")
    eco = int(0.21 * SR)
    mix = array.array("f", [0.0]) * n
    for i in range(n):
        ga = 1.0 if i < ti else max(0.0, 1 - (i - ti) / cf)
        gb = 0.0 if i < ti else min(1.0, (i - ti) / cf)
        mix[i] = a[i] * ga + b[i] * gb
    for i in range(eco, n):   # um eco leve para soar "sala"
        mix[i] += 0.22 * mix[i - eco]
    pico = max(1e-6, max(abs(x) for x in mix))
    g = 0.7 / pico
    fi, fo = int(0.05 * SR), int(2.5 * SR)
    for i in range(n):
        e = min(1.0, i / fi, (n - i) / fo)
        v = int(max(-32767, min(32767, mix[i] * g * e * 32767)))
        out.append(v); out.append(v)
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
    return destino


if __name__ == "__main__":
    print(gerar(Path(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])))
