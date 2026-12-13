"""Imagens da loja no ESTILO NOVO (13/12/2026): as mesmas peças da arte nova do Mundo ao vivo, ampliadas. Sem IA.

    python loja_nova.py                # todas as imagens da loja → ../public/itens/<slug>.png
    python loja_nova.py --so outdoor-holografico seu-foguete   # só estas
    python loja_nova.py --previa       # grava em saida/loja_nova/ (não mexe no site)

A arte vem de lib/arte-nova.ts (sincronizar_predios.gerar_arte → arte_nova.js); o desenho de cada card está em
loja_nova.js. Os trajes pagos saem de lib/trajes-pagos.json (o mesmo arquivo que o site usa).
"""
from __future__ import annotations

import argparse
import asyncio
import json

from playwright.async_api import async_playwright

import config
from navegador import _gravar, abrir_navegador, montar_ep, nova_aba, servidor
from loja import ultimo_episodio
from sincronizar_predios import gerar_arte

PUBLICO = config.FABRICA.parent / "public"
TRAJES = config.FABRICA.parent / "lib" / "trajes-pagos.json"


async def _gerar(vazio: bool) -> tuple[list[dict], dict]:
    gerar_arte()
    ep = montar_ep(config.pasta_episodio(ultimo_episodio()))
    srv, url = servidor()
    try:
        async with async_playwright() as pw:
            browser, _ = await abrir_navegador(pw)
            pagina, _ = await nova_aba(browser, url, ep)
            trajes = json.loads(TRAJES.read_text(encoding="utf-8"))["trajes"]
            await pagina.evaluate("t => { window.TRAJES_PAGOS = t; }", trajes)
            await pagina.add_script_tag(url="arte_nova.js")
            await pagina.add_script_tag(url="loja_nova.js")
            await pagina.wait_for_function("typeof window.gerarLojaNova === 'function'")
            pecas = await pagina.evaluate("gerarOutdoorVazioNovo()" if vazio else "gerarLojaNova()")
            tela = await pagina.evaluate("window.OUTDOOR_TELA")
            await browser.close()
    finally:
        srv.shutdown()
    return pecas, tela


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--so", nargs="+", help="só estes slugs")
    ap.add_argument("--previa", action="store_true", help="grava em saida/loja_nova/ em vez de public/itens/")
    a = ap.parse_args()
    pecas, tela = asyncio.run(_gerar(False))
    pecas += asyncio.run(_gerar(True))[0]
    for p in pecas:
        slug = p["nome"].split("/")[-1][:-4]
        if a.so and slug not in a.so:
            continue
        destino = (config.FABRICA / "saida" / "loja_nova" / f"{slug}.png") if a.previa else (PUBLICO / p["nome"])
        destino.parent.mkdir(parents=True, exist_ok=True)
        _gravar(destino, p["url"])
        print(destino)
    print("OUTDOOR_TELA (CSS .outdoor-tela):", {k: f"{v * 100:.1f}%" for k, v in tela.items()})
