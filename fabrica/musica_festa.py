"""Trilha de festa (vídeo "Obrigado, colonos!"): 120 bpm em dó maior, bumbo, palma, chimbal, baixo saltitante,
acordes no contratempo e melodia de sino. Gerada em Python puro, sem arquivo de música."""
from __future__ import annotations

import array
import math
import random
import wave
from pathlib import Path

from audio import ffmpeg

SR = 22050


def gerar(destino: Path, duracao: float) -> str:
    b = 0.5                                     # uma batida (120 bpm)
    acordes = [(261.63, 329.63, 392.00), (196.00, 246.94, 293.66), (220.00, 261.63, 329.63), (174.61, 220.00, 261.63)]
    raizes = [65.41, 49.00, 55.00, 43.65]
    melodia = [0, 2, 4, 2, 5, 4, 2, 0, 1, 2, 4, 7, 5, 4, 2, 4]   # graus da escala (2 compassos de colcheias)
    escala = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50]
    rnd = random.Random(7)
    ruido = [rnd.uniform(-1, 1) for _ in range(SR)]
    n = int(duracao * SR)
    out = array.array("h", bytes(2 * n))
    ant = 0.0
    for i in range(n):
        t = i / SR
        bat = t / b
        nb = int(bat)
        tb = (bat - nb) * b                     # tempo desde a batida
        comp = int(t / (4 * b))
        ac = acordes[comp % 4]
        intro = t < 4 * b
        v = 0.0
        if not intro:
            v += 0.55 * math.sin(2 * math.pi * (50 * tb + 120 / 25 * (1 - math.exp(-25 * tb)))) * math.exp(-7 * tb)
            if nb % 2 == 1:
                v += 0.22 * ruido[i % SR] * math.exp(-16 * tb)
            t8 = (t / (b / 2)) % 1 * (b / 2)
            if int(t / (b / 2)) % 2 == 1:
                hh = ruido[(i * 7) % SR] - ant
                v += 0.10 * hh * math.exp(-45 * t8)
        ant = ruido[(i * 7) % SR]
        # baixo: colcheias, oitava alternando
        e8 = int(t / (b / 2))
        t8 = t - e8 * (b / 2)
        f = raizes[comp % 4] * (2 if e8 % 2 else 1)
        x = 2 * math.pi * f * t
        v += 0.20 * (math.sin(x) + 0.25 * math.sin(3 * x)) * math.exp(-5 * t8) * (0.5 if intro else 1)
        # acordes no contratempo
        if e8 % 2 == 1:
            for fa in ac:
                y = 2 * math.pi * fa * t
                v += 0.045 * (math.sin(y) + 0.4 * math.sin(2 * y)) * math.exp(-9 * t8)
        # melodia de sino
        if t >= 2 * b:
            g = melodia[e8 % 16]
            fm = escala[g]
            v += 0.10 * math.sin(2 * math.pi * fm * t) * math.exp(-6 * t8) + 0.03 * math.sin(4 * math.pi * fm * t) * math.exp(-10 * t8)
        out[i] = int(max(-1, min(1, v * 0.55)) * 32767)
    bruto = destino.with_name("_festa_bruto.wav")
    with wave.open(str(bruto), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
    ffmpeg("-y", "-i", bruto, "-af", f"aformat=sample_rates=44100:channel_layouts=stereo,aecho=0.8:0.5:60:0.25,"
           f"afade=t=in:d=0.4,afade=t=out:st={max(0, duracao - 2.0):.2f}:d=2.0", destino)
    bruto.unlink(missing_ok=True)
    return "festa (gerada)"
