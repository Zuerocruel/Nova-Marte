"""Teaser da loja "O lote vazio" (lote_vazio.js): um lote vazio de Marte ganha vida com os itens reais da loja.

    python lote_vazio.py --previa 1 6 12              # imagens de teste (tempos estimados, não gasta voz)
    python lote_vazio.py                              # vídeo completo (voz do VOZ_MOTOR do .env.local)
    python lote_vazio.py --previa 1 6 --com-voz       # prévia nos tempos da voz (gera ou usa o cache)

Saída em saida/loja_teaser/: o_lote_vazio.mp4 (1080x1920), capa_vertical.png e o_lote_vazio.txt (legenda do post).
Imagens reais usadas: trechos dos episódios (saida/epNNN) e o topo da página da loja (loja.png, fotografada do site).
"""
from __future__ import annotations

import argparse
import array
import asyncio
import math
import random
import shutil
import time
import wave

from playwright.async_api import async_playwright

import config
import voz as vozes
from audio import ffmpeg, gerar_ambiente, gerar_narracao, mixar
from navegador import _gravar, abrir_navegador, montar_ep, nova_aba, servidor

DESTINO = config.SAIDA / "loja_teaser"
SITE = "https://operacao-marte-zero.vercel.app/loja"
# (id, duração mínima, respiro antes da fala, sobra depois, narração)
ETAPAS = [
    ("vazio", 3.2, 0.3, 0.1, "Esse lote em Marte tá vazio. Por enquanto."),
    ("chega", 4.4, 0.25, 0.55, "Primeiro chega alguém. Depois, uma luz acesa."),
    ("itens", 7.0, 0.35, 0.45, "Aí aparece um foguete no quintal. Um rover na porta. E um cachorro que já se acha dono de tudo."),
    ("longe", 4.4, 0.2, 0.2, "De longe dá pra ver: cada canto daqui tem o jeito de alguém."),
    ("sozinho", 2.6, 0.2, 0.35, "Marte não se constrói sozinho."),
    ("convite", 6.0, 0.1, 1.6, "Deixa a sua marca e ajuda a Operação Marte Zero a continuar crescendo. A loja da colônia tá aberta."),
]
TRECHOS = [(1, 11.0, 660, "EPISÓDIO 1"), (14, 36.8, 600, "EPISÓDIO 14"), (19, 123.3, 640, "EPISÓDIO 19")]   # ep., segundo, topo do recorte
LEGENDA = """Todo mundo aqui começou com um pedaço de terra vazio. 🔴

Foguete, rover, pet, bandeira… o que você colocaria no seu?
💬 Conta aqui nos comentários
🚀 Loja da colônia: link na bio

#operacaomartezero #marte #colonia #pixelart #jogoindie"""


def linha_do_tempo(sem_voz: bool):
    config.GEMINI_ETIQUETA = "[clear diction, warm and curious]"
    falas = vozes.gerar_falas({"cenas": [{"id": e[0], "fala": e[4]} for e in ETAPAS]}, sem_voz)
    t, etapas = 0.0, []
    for i, minimo, antes, sobra, _ in ETAPAS:
        f, ini = falas[i], t + antes
        t2 = max(ini + f["duracao"] + sobra, t + minimo)
        etapas.append({"id": i, "ini": round(t, 3), "fim": round(t2, 3), "fala_ini": round(ini, 3), "fala_fim": round(ini + f["duracao"], 3),
                       "palavras": [{"p": w["p"], "i": round(ini + w["i"], 3), "f": round(ini + w["f"], 3)} for w in f.get("palavras", [])]})
        t = t2
    ep = montar_ep(config.pasta_episodio(19))
    m = ep["mundo"]
    info = {"etapas": etapas, "duracao": round(t, 3), "mundo": {"base": m["base"], "praca": m["praca"], "obras": m["obras"],
            "crateras": m["crateras"], "colonos": [{"x": c["x"], "y": c["y"], "seed": c["seed"]} for c in m["colonos"]]}}
    return ep, info, falas


async def materiais(browser, info) -> None:
    """Fotografa o topo da loja no ar e recorta os trechos dos episódios (só uma vez)."""
    loja = DESTINO / "loja.png"
    if not loja.exists():
        pg = await browser.new_page(viewport={"width": 540, "height": 960}, device_scale_factor=2)
        await pg.goto(SITE, wait_until="networkidle")
        await pg.wait_for_timeout(9000)   # espera a abertura do site terminar
        await pg.screenshot(path=str(loja))
        await pg.close()
    base = DESTINO.relative_to(config.FABRICA).as_posix()
    info["loja"], info["trechos"] = f"{base}/loja.png", []
    for n, seg, topo, rot in TRECHOS:
        pasta = DESTINO / f"trecho_{n:03d}_{int(seg * 10)}_{topo}"
        if not pasta.exists():
            pasta.mkdir(parents=True)
            ffmpeg("-ss", seg, "-i", config.pasta_episodio(n) / f"episodio_{n:03d}.mp4", "-t", 3.6,
                   "-vf", f"crop=1080:400:0:{topo},fps=30", "-q:v", 2, pasta / "%03d.jpg")
        info["trechos"].append({"rotulo": rot, "fotos": [f"{base}/{pasta.name}/{p.name}" for p in sorted(pasta.glob("*.jpg"))]})


def _wav(destino, amostras, sr):
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(array.array("h", (int(max(-1, min(1, v)) * 32767) for v in amostras)).tobytes())


def quando(info, etapa, inicio):
    e = next(x for x in info["etapas"] if x["id"] == etapa)
    return next((w["i"] for w in e["palavras"] if w["p"].lower().startswith(inicio)), e["ini"] + 1)


def trilha(destino, info) -> None:
    """Trilha futurista que ganha uma camada por acontecimento, quase some em "Marte não se constrói sozinho" e volta cheia."""
    sr, b, dur = 22050, 60 / 96, info["duracao"]
    ini = {e["id"]: e["ini"] for e in info["etapas"]}
    t_luz, t_fog, t_rov = quando(info, "chega", "luz"), quando(info, "itens", "foguete"), quando(info, "itens", "rover")
    acordes = [(110.0, 130.81, 164.81), (87.31, 130.81, 174.61), (130.81, 164.81, 196.0), (98.0, 146.83, 196.0)]
    rnd = random.Random(5)
    ruido = [rnd.uniform(-1, 1) for _ in range(sr)]
    out, sin, exp, tau = [], math.sin, math.exp, 2 * math.pi

    def sobe(t, a, d=0.6):
        return max(0.0, min(1.0, (t - a) / d))

    for i in range(int(dur * sr)):
        t = i / sr
        some = 1 - sobe(t, ini["sozinho"] - 0.15, 0.3) * (1 - sobe(t, ini["convite"], 0.08))
        c = t % (4 * b)
        ac = acordes[int(t / (4 * b)) % 4]
        env = min(1, c / 0.4) * min(1, (4 * b - c) / 0.3)
        v = 0.085 * sin(tau * 55 * t) * (1 + 0.3 * sin(tau * 0.2 * t)) * (0.5 + 0.5 * some)
        pad = sobe(t, 0.6, 2.5) * env * (0.35 + 0.65 * some)
        for f in ac:
            v += 0.035 * pad * (sin(tau * f * 2 * t) + 0.6 * sin(tau * f * 2.006 * t))
        g = sobe(t, t_luz, 0.8) * some          # arpejo: quando a luz acende
        if g:
            n = int(t / (b / 4))
            u = t - n * b / 4
            v += 0.06 * g * sin(tau * ac[(0, 1, 2, 1, 2, 0, 1, 2)[n % 8]] * (8 if n % 8 > 4 else 4) * t) * exp(-11 * u) * min(1, u * 300)
        g = sobe(t, t_fog, 0.05) * some         # baixo: no pouso do foguete
        if g:
            u = t % (b / 2)
            v += 0.17 * g * (sin(tau * ac[0] / 2 * t) + 0.35 * sin(tau * ac[0] * t)) * exp(-4 * u) * min(1, u * 200)
        g = sobe(t, t_rov, 0.05) * some         # bateria: na chegada do rover
        if g:
            n = int(t / b)
            u = t - n * b
            v += 0.42 * g * sin(tau * (46 * u + 4.2 * (1 - exp(-28 * u)))) * exp(-8 * u)
            if n % 2:
                v += 0.1 * g * ruido[i % sr] * exp(-18 * u)
            v += 0.035 * g * (ruido[(i * 7) % sr] - ruido[(i * 7 + 1) % sr]) * exp(-60 * (t % (b / 2)))
        g = (sobe(t, ini["longe"], 1) if t < ini["sozinho"] else sobe(t, ini["convite"], 0.1)) * some   # sinos: a colônia inteira
        if g:
            n = int(t / b)
            u = t - n * b
            f = ac[(2, 1, 0, 2)[n % 4]] * 4
            v += 0.055 * g * (sin(tau * f * t) + 0.4 * sin(tau * 2 * f * t)) * exp(-3 * u) * min(1, u * 200)
        out.append(v * 0.8)
    bruto = destino.with_name("_trilha.wav")
    _wav(bruto, out, sr)
    ffmpeg("-i", bruto, "-af", "aformat=sample_rates=44100:channel_layouts=stereo,aecho=0.8:0.6:310|470:0.25|0.18,"
           f"afade=t=in:d=0.5,afade=t=out:st={dur - 1.4:.2f}:d=1.4", destino)
    bruto.unlink()


def efeitos(destino, info) -> None:
    sr = 22050
    n = int(info["duracao"] * sr)
    out, rnd, tau, sin, exp, pi = [0.0] * n, random.Random(9), 2 * math.pi, math.sin, math.exp, math.pi
    ini = {e["id"]: e["ini"] for e in info["etapas"]}

    def som(t0, d, f):   # f(segundos, 0..1, ruído grave)
        a, est = int(t0 * sr), 0.0
        for i in range(int(d * sr)):
            if 0 <= a + i < n:
                u = i / sr
                est += 0.12 * (rnd.uniform(-1, 1) - est)
                out[a + i] += f(u, u / d, est)

    tl, tc = quando(info, "chega", "luz"), quando(info, "itens", "cachorro")
    tf, tr = quando(info, "itens", "foguete") + 0.25, quando(info, "itens", "rover") + 0.25
    som(ini["chega"] + 1.5, max(0.5, tl - ini["chega"] - 1.6),
        lambda u, k, r: 0.1 * sin(tau * (180 * u + 160 * u * u)) * sin(pi * k) + 0.4 * r * sin(pi * k))            # a casa sobe
    som(tl, 1.4, lambda u, k, r: 0.3 * (sin(tau * 880 * u) + 0.6 * sin(tau * 1318.5 * u)) * exp(-4 * u))             # a luz acende
    som(tf - 1.5, 2.6, lambda u, k, r: 3.0 * r * (min(1, u / 1.3) ** 2 if u < 1.5 else exp(-4 * (u - 1.5))))          # pouso do foguete
    som(tf, 0.6, lambda u, k, r: 0.8 * sin(tau * (70 * u - 35 * u * u)) * exp(-8 * u))
    som(tr - 1.3, 1.4, lambda u, k, r: (0.18 * sin(tau * (70 * u - 12 * u * u)) + 0.9 * r) * sin(pi * k))            # rover chegando
    som(tr + 0.75, 0.3, lambda u, k, r: 0.5 * sin(tau * 130 * u) * exp(-20 * u))                                   # bandeira
    for j in range(4):
        som(tc - 0.3 + j * 0.39, 0.12, lambda u, k, r: 0.3 * sin(tau * (320 * u + 900 * u * u)) * exp(-22 * u))     # bola quicando
    for j in range(3):
        som(ini["sozinho"] + j * 0.62, 0.5, lambda u, k, r: 1.8 * r * sin(pi * k) + 0.6 * sin(tau * 60 * u) * exp(-12 * u))
    bruto = destino.with_name("_fx.wav")
    _wav(bruto, out, sr)
    ffmpeg("-i", bruto, "-af", "aformat=sample_rates=44100:channel_layouts=stereo,aecho=0.8:0.5:90:0.2", destino)
    bruto.unlink()


async def gerar(previa, com_voz, abas):
    DESTINO.mkdir(parents=True, exist_ok=True)
    ep, info, falas = linha_do_tempo(bool(previa) and not com_voz)
    print(f"  {info['duracao']:.1f}s ·", " · ".join(f"{e['id']} {e['ini']:.1f}-{e['fim']:.1f}" for e in info["etapas"]))
    srv, url = servidor()
    quadros = DESTINO / "quadros"
    try:
        async with async_playwright() as pw:
            browser, _ = await abrir_navegador(pw)
            await materiais(browser, info)

            async def aba():
                pg, _ = await nova_aba(browser, url, ep)
                await pg.add_script_tag(url="lote_vazio.js")
                return pg, (await pg.evaluate("i => carregarLote(i)", info))["quadros"]

            pg, total = await aba()
            _gravar(DESTINO / "capa_vertical.png", await pg.evaluate("capaLote()"))
            if previa:
                for s in previa:
                    _gravar(DESTINO / f"previa_{s:05.2f}.jpg", await pg.evaluate(
                        "t => (desenharLote(t), document.getElementById('tela').toDataURL('image/jpeg', 0.9))", s))
                await browser.close()
                return
            shutil.rmtree(quadros, ignore_errors=True)
            quadros.mkdir()
            pgs = [pg] + [(await aba())[0] for _ in range(abas - 1)]
            faixa, inicio = -(-total // abas), time.time()

            async def filmar(p, de, ate):
                for i in range(de, ate, 5):
                    urls = await p.evaluate("([a, b]) => { const r = []; for (let i = a; i < b; i++) r.push(quadroLote(i)); return r; }", [i, min(i + 5, ate)])
                    for k, u in enumerate(urls):
                        _gravar(quadros / f"{i + k:05d}.jpg", u)

            await asyncio.gather(*(filmar(p, j * faixa, min(total, (j + 1) * faixa)) for j, p in enumerate(pgs)))
            await browser.close()
            print(f"  {total} quadros filmados em {time.time() - inicio:.0f}s")
    finally:
        srv.shutdown()
    mus, nar, fxs, amb, mix = (DESTINO / f"{n}.wav" for n in ("musica", "narracao", "efeitos", "ambiente", "mix"))
    trilha(mus, info)
    efeitos(fxs, info)
    gerar_ambiente(amb, info["duracao"])
    gerar_narracao(nar, {"cenas": [{"audio": falas[e["id"]]["audio"], "fala_inicio": e["fala_ini"]} for e in info["etapas"]], "duracao": info["duracao"]})
    mixar(mus, nar, mix, True, fxs, amb)
    final = DESTINO / "o_lote_vazio.mp4"
    ffmpeg("-framerate", config.FPS, "-i", "quadros/%05d.jpg", "-i", mix.name, "-vf", "scale=out_range=tv,format=yuv420p",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", config.FPS, "-c:a", "aac", "-b:a", "192k",
           "-shortest", "-movflags", "+faststart", final.name, cwd=DESTINO)
    for p in (mus, nar, fxs, amb, mix):
        p.unlink()
    shutil.rmtree(quadros)
    (DESTINO / "o_lote_vazio.txt").write_text(LEGENDA, encoding="utf-8")
    print(final)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--previa", type=float, nargs="+", metavar="SEGUNDOS")
    ap.add_argument("--com-voz", action="store_true")
    ap.add_argument("--abas", type=int, default=3)
    a = ap.parse_args()
    asyncio.run(gerar(a.previa, a.com_voz, a.abas))
