"""Vídeo extra "Obrigado, colonos!" (comemoracao.js): começa no visual ANTIGO dos episódios, agradece aos colonos e,
como recompensa, a colônia ganha o visual NOVO (a mesma arte do Mundo ao vivo, lib/arte-nova.ts). Depois: tour da
reforma, a primeira colheita de morangos (votação SIM do ep. 7), festa na cantina e os créditos com o nome de cada um.

    python comemoracao.py                     # vídeo completo (narração + música)
    python comemoracao.py --sem-voz           # só música, tempos estimados (não gasta crédito)
    python comemoracao.py --previa 3 12 40    # só imagens de teste (segundos)
    python comemoracao.py --voz gemini        # voz reserva do Gemini (Flash primeiro)

Saída em saida/comemoracao/: obrigado_colonos.mp4 (1080x1920) e obrigado_colonos.txt (legenda do post).
"""
from __future__ import annotations

import argparse
import asyncio
import shutil
import time

from playwright.async_api import async_playwright

import config
import voz as vozes
from audio import ffmpeg, gerar_narracao, mixar
from musica_festa import gerar as gerar_musica
from navegador import _gravar, abrir_navegador, montar_ep, nova_aba, servidor

INICIO_FALA, SOBRA = 0.45, 0.9
# id (o comemoracao.js sabe desenhar), duração mínima (s) e a narração
ETAPAS = [   # (id, mínimo, fala, voz) — voz None = narrador; "lia"/"vega" = as vozes delas
    ("antigo", 6, "Cinquenta e dois colonos! A Operação Marte Zero bateu a marca, e isso merece festa!", None),
    ("obrigado", 6, "Cada comentário de vocês virou um colono, uma casa e uma luz acesa aqui em Marte. Valeu demais, galera!", None),
    ("presente", 7, "E pra agradecer, a colônia ganhou um presente gigante. Olha isso!", None),
    ("nova", 7, "Visual novo! Prédios reformados, ruas pavimentadas e plataformas de concreto!", None),
    ("casas", 7, "As casas viraram módulos de verdade, cada uma com a cor do traje do seu colono!", None),
    ("postes", 7, "Muro novo em volta da colônia, e de noite os postes acendem um por um!", None),
    ("robos", 6, "E os robôs? Tatu, Formiga, Espanador e Rodinha saíram tunados da oficina!", None),
    ("morangos", 8, "E tem mais: o morango que vocês votaram no episódio sete deu fruto!", None),
    ("colheita", 16, "Gente, olha isso! A primeira colheita de morangos de Marte. Que cheiro bom!", "lia"),
    ("festa", 9, "Festa na cantina! Capacete fora, e todo mundo provou o seu morango.", None),
    ("brinde", 5, "Um brinde aos colonos da Operação Marte Zero!", "vega"),
    ("creditos", 12, "Essa festa é de cada um de vocês. Procura o seu nome aí!", None),
    ("convite", 5, "Quer entrar na próxima festa? Comenta aí e ganha sua casa em Marte!", None),
]
LEGENDA = """🍓 A COLÔNIA GANHOU VISUAL NOVO!
Operação Marte Zero · Obrigado, colonos!

52 colonos chegaram pelos comentários, e a recompensa veio: a colônia inteira foi reformada.
🏠 Casas novas com cúpula e a cor de cada morador
🧱 Muro com postes, ruas pavimentadas e plataformas de concreto
🤖 Robôs saíram novinhos da oficina
🍓 E a primeira colheita de morangos de Marte (vocês votaram SIM no episódio 7)!

💬 Quer sua casa nova em Marte? Comenta aí e escreve a sua profissão: quem comenta entra na colônia 👇
🚀 Procure seu nome no mapa: link na bio

#operacaomartezero #marte #colonia #jogoindie"""


def pasta_ep():
    return sorted(p for p in config.SAIDA.glob("ep[0-9][0-9][0-9]") if (p / "linha_do_tempo.json").exists())[-1]


def linha_do_tempo(sem_voz: bool, motor: str | None):
    config.GEMINI_ETIQUETA = "[clear diction, warm and upbeat]"   # festa sem exagero (dono 12/12: "excited" ficou forçado)
    falas = vozes.gerar_falas({"cenas": [{"id": i, "fala": f, "voz": v} for i, _, f, v in ETAPAS]}, sem_voz, motor)
    t, etapas = 0.0, []
    for i, minimo, _, _ in ETAPAS:
        f = falas[i]
        ini, fala_ini = t, t + INICIO_FALA
        fim = max(fala_ini + f["duracao"] + SOBRA, ini + minimo)
        etapas.append({"id": i, "ini": round(ini, 3), "fim": round(fim, 3), "fala_ini": round(fala_ini, 3),
                       "palavras": [{"p": w["p"], "i": round(fala_ini + w["i"], 3), "f": round(fala_ini + w["f"], 3)}
                                    for w in f.get("palavras", [])]})
        t = fim
    ep = montar_ep(pasta_ep())
    mundo = ep["mundo"]
    # o Laboratório aparece com o progresso real (87% no fim do ep. 18)
    obras = [dict(o) for o in mundo["obras"]]
    lt = config.ler_json(pasta_ep() / "linha_do_tempo.json")
    for o in obras:
        if o["slug"] == lt.get("missao_obra") and o["status"] != "concluida":
            prog = lt.get("obra_progresso") or []
            ult = prog[-1] if prog else 0
            o["progresso"] = ult.get("ate", ult.get("progresso", 0)) if isinstance(ult, dict) else ult
            o["status"] = "andamento" if o["progresso"] else o["status"]
    nomes = [c["nome"] for c in mundo["colonos"]] + [a.get("nome") or "@" + a["handle"] for a in mundo["andarilhos"]]
    info = {"etapas": etapas, "duracao": round(t + 0.3, 3), "nomes": nomes, "populacao": config.ler_json(pasta_ep() / "dados.json")["populacao"],
            "mundo": {"base": mundo["base"], "praca": mundo["praca"], "obras": obras, "colonos": mundo["colonos"]}}
    return ep, info, falas


async def _gerar(previa, sem_voz, abas, motor, capa=False):
    destino = config.SAIDA / "comemoracao"
    destino.mkdir(parents=True, exist_ok=True)
    ep, info, falas = linha_do_tempo(sem_voz or bool(previa) or capa, motor)
    srv, url = servidor()
    quadros = destino / "quadros"
    try:
        async with async_playwright() as pw:
            browser, _ = await abrir_navegador(pw)

            async def aba():
                pagina, _ = await nova_aba(browser, url, ep)
                await pagina.add_script_tag(url="arte_nova.js")
                await pagina.add_script_tag(url="comemoracao.js")
                await pagina.wait_for_function("typeof window.carregarComemoracao === 'function'")
                return pagina, await pagina.evaluate("i => carregarComemoracao(i)", info)

            if capa:   # capa vertical (IG/TikTok/YouTube): o brinde com confete e o título
                pagina, _ = await aba()
                br = next(e for e in info["etapas"] if e["id"] == "brinde")
                linhas = [["52 COLONOS", 96, "#ffc83d"], ["E A COLÔNIA", 64, None], ["GANHOU", 64, None], ["VISUAL NOVO!", 80, "#ffc83d"]]
                u = await pagina.evaluate("([t, l]) => (desenharCapaComemoracao(t, l), document.getElementById('tela').toDataURL('image/png'))",
                                          [br["ini"] + 1.4, linhas])
                arq = destino / "capa_vertical.png"
                _gravar(arq, u)
                await browser.close()
                return [arq]

            if previa:
                pagina, _ = await aba()
                print("  etapas:", ", ".join(f"{e['id']} {e['ini']:.1f}-{e['fim']:.1f}" for e in info["etapas"]))
                saidas = []
                for t in previa:
                    u = await pagina.evaluate("t => (desenharComemoracao(t), document.getElementById('tela').toDataURL('image/jpeg', 0.85))", t)
                    arq = destino / f"previa_{t:05.1f}s.jpg"
                    _gravar(arq, u)
                    saidas.append(arq)
                await browser.close()
                return saidas

            shutil.rmtree(quadros, ignore_errors=True)
            quadros.mkdir()
            paginas = [await aba() for _ in range(abas)]
            total = paginas[0][1]["quadros"]
            print(f"  Obrigado, colonos: {info['duracao']:.1f}s · {total} quadros · {abas} abas")
            faixa, inicio = -(-total // abas), time.time()

            async def trabalhar(pagina, de, ate):
                for i in range(de, ate, 6):
                    urls = await pagina.evaluate(
                        "([a, b]) => { const r = []; for (let i = a; i < b; i++) r.push(quadroComemoracao(i)); return r; }",
                        [i, min(i + 6, ate)])
                    for k, u in enumerate(urls):
                        _gravar(quadros / f"{i + k:05d}.jpg", u)

            await asyncio.gather(*(trabalhar(p, j * faixa, min(total, (j + 1) * faixa)) for j, (p, _) in enumerate(paginas)))
            await browser.close()
            print(f"  filmado em {time.time() - inicio:.0f}s")
    finally:
        srv.shutdown()

    musica = destino / "musica.wav"
    gerar_musica(musica, info["duracao"])
    som = musica
    trilha = [{"audio": falas[e["id"]]["audio"], "fala_inicio": e["fala_ini"]} for e in info["etapas"] if falas[e["id"]].get("audio")]
    if trilha:
        narracao, som = destino / "narracao.wav", destino / "mix.wav"
        gerar_narracao(narracao, {"cenas": trilha, "duracao": info["duracao"]})
        mixar(musica, narracao, som, True)
        narracao.unlink(missing_ok=True)
    final = destino / "obrigado_colonos.mp4"
    ffmpeg("-framerate", config.FPS, "-i", f"{quadros.name}/%05d.jpg", "-i", som.name,
           "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", config.FPS,
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final.name, cwd=destino)
    shutil.rmtree(quadros, ignore_errors=True)
    musica.unlink(missing_ok=True)
    if som != musica:
        som.unlink(missing_ok=True)
    (destino / "obrigado_colonos.txt").write_text(LEGENDA, encoding="utf-8")
    return final


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--previa", type=float, nargs="+", metavar="SEGUNDOS")
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--abas", type=int, default=3)
    ap.add_argument("--voz", choices=["elevenlabs", "gemini"])
    ap.add_argument("--capa", action="store_true", help="só a capa vertical")
    a = ap.parse_args()
    r = asyncio.run(_gerar(a.previa, a.sem_voz, a.abas, a.voz, a.capa))
    for p in (r if isinstance(r, list) else [r]):
        print(p)
