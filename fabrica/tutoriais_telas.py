"""Fotografa as telas reais do site (celular 412x915, 2x) para os tutoriais animados (tutoriais.py).

    python fabrica/tutoriais_telas.py          # salva PNG + caixas.json em saida/divulgacao/tutoriais/telas/

Nada é enviado: o formulário é preenchido com dados fictícios e NUNCA submetido; convite e central usam
respostas de demonstração (as mesmas do explicativos.py).
"""
from __future__ import annotations

import asyncio
import json

from playwright.async_api import async_playwright

import config
import explicativos as X

PASTA = config.SAIDA / "divulgacao" / "tutoriais" / "telas"
SITE = f"https://{config.SITE_TELA}"
CAIXAS: dict = {}


async def caixa(pg, nome, sel, base_sel=None):
    b = await pg.locator(sel).first.bounding_box()
    o = (await pg.locator(base_sel).first.bounding_box()) if base_sel else {"x": 0, "y": 0}
    CAIXAS.setdefault(nome.split(":")[0], {})[nome.split(":")[1]] = [round(b["x"] - o["x"]), round(b["y"] - o["y"]),
                                                                       round(b["width"]), round(b["height"])]


async def foto(pg, nome, sel=None, full=False):
    arq = PASTA / f"{nome}.png"
    if sel:
        await pg.locator(sel).first.screenshot(path=str(arq))
    else:
        await pg.screenshot(path=str(arq), full_page=full)
    print(" ", arq.name)


async def main():
    PASTA.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as pw:
        br = await pw.chromium.launch(channel="msedge")
        ctx = await br.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script("try{sessionStorage.setItem('omz_entrada','1')}catch(e){}")
        pg = await ctx.new_page()
        for chave in X.DEMO:
            await pg.route(f"**{chave}", lambda r, _q=None, c=chave: X._demo(r, c))
            await pg.route(f"**{chave}?*", lambda r, _q=None, c=chave: X._demo(r, c))
        await pg.route("**/api/apelido*", lambda r: r.fulfill(status=200, content_type="application/json", body='{"livre":true}'))
        css = "nextjs-portal{display:none!important} *{scroll-behavior:auto!important}"

        # ---- home (topo)
        await pg.goto(SITE + "/", wait_until="load", timeout=120000)
        await asyncio.sleep(2.5)
        await pg.add_style_tag(content=css)
        await foto(pg, "home")
        await caixa(pg, "home:criar", "a.btn.ouro >> nth=0")

        # ---- formulário de cadastro: vazio, preenchido, cargo escolhido
        form = "#criar form"
        await pg.add_style_tag(content=".topo{position:static!important}")
        await pg.locator(form).scroll_into_view_if_needed()
        await asyncio.sleep(0.8)
        await foto(pg, "form_vazio", form)
        # o boneco muda: 3 sorteios
        for i in range(3):
            await pg.locator(".boneco-sortear").click()
            await asyncio.sleep(0.4)
            await foto(pg, f"boneco_{i}", ".boneco")
            await caixa(pg, "boneco:preview", ".boneco-palco canvas", ".boneco")
        await pg.fill("#nome", "Ana")
        await pg.fill("#apelido", "astro_ana")
        await asyncio.sleep(1.2)
        await pg.fill("#whatsapp", "(11) 90000-0000")
        await pg.fill("#handle", "@astro.ana")
        await asyncio.sleep(0.5)
        await foto(pg, "form_dados", form)
        for n, s in [("boneco", ".boneco"), ("preview", ".boneco-palco canvas"), ("sortear", ".boneco-sortear"), ("nome", "#nome"), ("apelido", "#apelido"),
                     ("apelido_info", "#apelido-info"), ("whatsapp", "#whatsapp"), ("plataforma", "select[name=plataforma]"),
                     ("handle", "#handle"), ("cargos", ".cargos"), ("botanica", ".cargo:has(input[value=botanica])"),
                     ("guarda", ".cargo:has(input[value=guarda])"), ("consent", "label.check >> nth=0"),
                     ("aviso", "label.check >> nth=1"), ("botao", f"{form} > p > button.btn")]:
            await caixa(pg, f"form:{n}", s, form)
        await pg.locator(".cargo:has(input[value=botanica])").click()
        await pg.locator("label.check >> nth=0").locator("input").check()
        await pg.locator("label.check >> nth=1").locator("input").check()
        await foto(pg, "form_completo", form)

        # ---- entrar (login com nick + WhatsApp)
        await pg.goto(SITE + "/eu", wait_until="load", timeout=120000)
        await asyncio.sleep(2)
        await pg.add_style_tag(content=css)
        await foto(pg, "entrar_vazio", ".caixa")
        for n, q in [("nick", "#entrar-nick"), ("whats", "#entrar-whats"), ("botao", ".caixa button.btn")]:
            await caixa(pg, f"entrar:{n}", q, ".caixa")
        await pg.fill("#entrar-nick", "astro_ana")
        await pg.fill("#entrar-whats", "(11) 90000-0000")
        await foto(pg, "entrar_cheio", ".caixa")

        # ---- convite (colônia ao vivo, com a resposta de demonstração)
        await pg.goto(SITE + "/mundo", wait_until="load", timeout=120000)
        await asyncio.sleep(4)
        await pg.add_style_tag(content=css)
        await foto(pg, "mundo")
        box = pg.locator(".convite").first
        await box.scroll_into_view_if_needed()
        await asyncio.sleep(0.8)
        await foto(pg, "convite", ".convite")
        await caixa(pg, "convite:botao", ".convite .btn", ".convite")
        await caixa(pg, "convite:link", ".convite input", ".convite")
        await caixa(pg, "convite:trouxe", ".convite p.mudo >> nth=1", ".convite")
        await box.locator(".btn").click()
        await asyncio.sleep(0.3)
        await foto(pg, "convite_copiado", ".convite")

        # ---- central: a missão épica do convite
        await pg.goto(SITE + "/central", wait_until="load", timeout=120000)
        await asyncio.sleep(3)
        await pg.add_style_tag(content=css)
        ep = pg.locator(".missao:has-text('link de convite')").first
        if await ep.count():
            await ep.scroll_into_view_if_needed()
            await foto(pg, "epica_convite", ".missao:has-text('link de convite')")
            await caixa(pg, "epica:botao", ".missao:has-text('link de convite') .btn", ".missao:has-text('link de convite')")
        await br.close()
    (PASTA / "caixas.json").write_text(json.dumps(CAIXAS, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(CAIXAS, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
