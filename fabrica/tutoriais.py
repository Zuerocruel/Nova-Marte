"""Operação Marte Zero · tutoriais animados (vertical 1080x1920, 60–90 s): mini-episódios em pixel art com a Vega e a
Lia apresentando, e o passo a passo do site num celular desenhado na cena (dedo tocando, digitação, lupa).

    python fabrica/tutoriais_telas.py              # 1º: fotografa as telas reais do site (sem enviar nada)
    python fabrica/tutoriais.py cadastro           # vídeo completo (voz Gemini: narrador Charon, Vega Fenrir, Lia Aoede)
    python fabrica/tutoriais.py cargos --sem-voz   # prévia sem gastar cota de voz (tempos estimados)
    python fabrica/tutoriais.py convite --previa 3 12 40   # só imagens de teste (segundos)

Saída em saida/divulgacao/tutoriais/<nome>/: <nome>.mp4, capa_vertical.png e copies.txt. Nada é postado sozinho.
O formulário aparece preenchido com dados FICTÍCIOS (Ana, astro_ana); convite e central usam dados de demonstração.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import json
import shutil
import time
from pathlib import Path

from playwright.async_api import async_playwright

import config
import voz
from audio import ffmpeg, gerar_musica, gerar_narracao, mixar
from navegador import _gravar, abrir_navegador

PASTA = config.SAIDA / "divulgacao" / "tutoriais"
TELAS = PASTA / "telas"
INICIO_FALA, SOBRA = 0.25, 0.45
S = config.SITE_FALADO

# Cada cena: id, tipo (o tutoriais.js sabe desenhar), voz (None = narrador; vega/lia = fundadoras), fala, min (s),
# topo = (etiqueta, título) da faixa de cima, e celular = passos do celular (tempo: "pal" = na palavra da fala,
# "em" = fração da fala).
ROTEIROS = {
    "cadastro": {
        "serie": "COMO ENTRAR NA COLÔNIA",
        "isca": "SEU NOME EM MARTE EM 1 MINUTO!",
        "botao": "CRIAR MEU COLONO",
        "cenas": [
            {"id": "gancho", "tipo": "gancho_casa", "voz": "vega", "min": 5.5,
             "fala": "Ó... tá vendo essa casa vazia aí? Então. Ela tá esperando por você. Em um minutinho, ela pode ter o seu nome!"},
            {"id": "site", "tipo": "celular", "voz": "lia", "quem": "lia", "topo": ["PASSO 1", "ABRA O SITE"],
             "fala": f"Pega o celular aí, ó: {S}. Abriu? Agora toca em Criar meu colono.",
             "celular": [{"em": 0, "tela": "home", "entra": True}, {"em": 0.45, "rolar": 230}, {"pal": "toca", "toque": "home.criar"}]},
            {"id": "boneco", "tipo": "celular", "voz": None, "quem": "lia", "topo": ["PASSO 2", "MONTE SEU COLONO"],
             "fala": "Primeiro, monta o seu colono. Escolhe a pele, o cabelo, a roupa... É assim que você vai aparecer no mapa e nos episódios.",
             "celular": [{"em": 0, "tela": "form_dados", "rolar": 60, "desliza": True,
                          "vazios": [["form.nome", 3], ["form.apelido", 9], ["form.whatsapp", 15], ["form.handle", 10]],
                          "ocultos": ["form.apelido_info"]},
                         {"pal": "pele", "toque": "form.sortear", "sobre": "boneco_0"},
                         {"pal": "cabelo", "toque": "form.sortear", "sobre": "boneco_1"},
                         {"pal": "roupa", "toque": "form.sortear", "sobre": "boneco_2"},
                         {"pal": "mapa", "lupa": "form.preview", "dur": 2.4}]},
            {"id": "dados", "tipo": "celular", "voz": "lia", "quem": "lia", "topo": ["PASSO 3", "NOME E NICK"],
             "fala": "Agora coloca o seu nome. E inventa um nick, que é só seu, tá? É com ele que você entra na conta depois.",
             "celular": [{"em": 0, "rolar": 540},
                         {"pal": "nome", "toque": "form.nome", "digitar": "form.nome"},
                         {"pal": "nick", "toque": "form.apelido", "digitar": "form.apelido"},
                         {"pal": "entra", "mostrar": "form.apelido_info", "destaque": "form.apelido_info", "dur": 1.6}]},
            {"id": "arroba", "tipo": "celular", "voz": "vega", "quem": "vega", "topo": ["PASSO 4", "SEU @"],
             "fala": "Aí vem o seu WhatsApp e o seu arroba. Pode ser do Instagram, do TikTok ou do YouTube. É por ele que a gente te chama nos episódios!",
             "celular": [{"em": 0, "rolar": 760},
                         {"pal": "whatsapp", "toque": "form.whatsapp", "digitar": "form.whatsapp"},
                         {"pal": "arroba", "toque": "form.handle", "digitar": "form.handle"},
                         {"pal": "chama", "lupa": "form.handle", "dur": 2.2}]},
            {"id": "cargo", "tipo": "celular", "voz": None, "quem": "vega", "topo": ["PASSO 5", "ESCOLHA SEU CARGO"],
             "fala": "E agora, a parte mais legal: o seu cargo na colônia. Escolhe com carinho, viu? Porque depois não dá pra trocar.",
             "celular": [{"em": 0, "rolar": 1150},
                         {"pal": "cargo", "rolar": 1420},
                         {"pal": "carinho", "toque": "form.botanica", "depois": "form_completo"},
                         {"pal": "trocar", "destaque": "form.botanica", "dur": 2.0}]},
            {"id": "virar", "tipo": "celular", "voz": "lia", "quem": "lia", "topo": ["PASSO 6", "VIRAR PERSONAGEM"],
             "fala": "Marca ali que você concorda... e toca em Virar personagem!",
             "celular": [{"em": 0, "rolar": 2250}, {"em": 0, "tela": "form_dados", "atraso": 0.45},
                         {"pal": "concorda", "toque": "form.consent", "depois": "form_completo"},
                         {"pal": "virar", "toque": "form.botao", "flash": True, "sai": True}]},
            {"id": "chegada", "tipo": "chegada", "voz": None, "min": 7.5,
             "fala": "Pronto! Na hora você ganha uma casa na colônia... e o seu colono já começa a viver o dia lá em Marte."},
            {"id": "aovivo", "tipo": "aovivo", "voz": "vega", "min": 8,
             "fala": "Depois, procura o seu nome no mapa ao vivo. E se aparecer um problema da sua área... quem resolve no episódio pode ser você!"},
            {"id": "fim", "tipo": "cta", "voz": "lia", "min": 5.5,
             "fala": "É de graça, e leva um minutinho. O link tá no perfil. Vem morar em Marte com a gente!"},
        ],
        "legenda": ("SEU NOME EM MARTE EM 1 MINUTO! 🚀\n\nCrie o seu colono, escolha o seu cargo e ganhe uma casa na colônia da "
                    "Operação Marte Zero, a série diária em pixel art onde cada seguidor vira personagem.\n\n"
                    "É grátis: link na bio 👆\n\n"
                    "#marte #pixelart #operacaomartezero #colonia #jogoindie"),
    },
    "cargos": {
        "serie": "OS CARGOS DA COLÔNIA",
        "isca": "QUAL SERIA O SEU CARGO EM MARTE?",
        "botao": "ESCOLHER MEU CARGO",
        "cenas": [
            {"id": "gancho", "tipo": "fila", "voz": "vega", "min": 5.5,
             "fala": "Aqui em Marte, ninguém fica parado, não. Cada colono tem uma função. E aí... qual seria a sua?"},
            {"id": "obras", "tipo": "profissoes", "voz": None, "topo": ["PROFISSÕES", "CONSTRUIR E PILOTAR"],
             "itens": [["engenharia", "obras"], ["piloto", "naves"], ["rover", "rover"]],
             "fala": "Tem gente que levanta as obras, gente que pilota as naves de carga... e quem atravessa as dunas de rover."},
            {"id": "cuidar", "tipo": "profissoes", "voz": "lia", "topo": ["PROFISSÕES", "PLANTAR E CUIDAR"],
             "itens": [["botanica", "planta"], ["medicina", "saude"], ["cozinha", "batata"]],
             "fala": "Tem quem planta na estufa, quem cuida da saúde de todo mundo... e quem transforma batata em banquete!"},
            {"id": "descobrir", "tipo": "profissoes", "voz": None, "topo": ["PROFISSÕES", "DESCOBRIR"],
             "itens": [["ciencia", "cientistas"], ["geologia", "geologos"], ["astronomia", "astronomos"]],
             "fala": "Os cientistas, os geólogos e os astrônomos vão atrás dos mistérios de Marte. Do chão até o céu."},
            {"id": "manter", "tipo": "profissoes", "voz": "vega", "topo": ["PROFISSÕES", "MANTER TUDO DE PÉ"],
             "itens": [["robotica", "robos"], ["comunicacao", "terra"], ["energia", "energia"], ["guarda", "protege"]],
             "fala": "E tem quem conserta os robôs, quem fala com a Terra, quem segura a energia ligada... e quem protege a colônia."},
            {"id": "chamado", "tipo": "chamado", "voz": None, "min": 8,
             "fala": "E quando o problema do dia é da sua área? Quem é chamado pelo nome no episódio pode ser você. "
                     "Foi assim com o ChrisRock, da guarda, lá contra os vermes!"},
            {"id": "lideranca", "tipo": "lideranca", "voz": "lia", "min": 7,
             "fala": "E acima de tudo isso tem a liderança. A líder, o vice, os chefes de cada área... e cada um com traje e tag só deles."},
            {"id": "tag", "tipo": "tag_mapa", "voz": "vega", "min": 5.5,
             "fala": "O cargo aparece em cima da cabeça, ó. No mapa ao vivo e nos episódios, pra todo mundo ver."},
            {"id": "conquistar", "tipo": "conquistar", "voz": None, "min": 5.5,
             "fala": "E quem participa, comenta e convida mais gente pra colônia... concorre a um cargo de liderança."},
            {"id": "fim", "tipo": "cta", "voz": "lia", "min": 5,
             "fala": "Escolhe o seu cargo pelo link do perfil. Te vejo em Marte, hein!"},
        ],
        "legenda": ("QUAL SERIA O SEU CARGO EM MARTE? 🚀\n\nEngenharia, piloto de nave, botânica, medicina, guarda... e no topo, a "
                    "liderança da colônia, com traje e tag exclusivos.\n\nEscolha o seu: link na bio 👆\n\n"
                    "Comenta aqui qual você escolheria!\n\n#marte #pixelart #operacaomartezero #colonia #jogoindie"),
    },
    "convite": {
        "serie": "COMO CONVIDAR",
        "isca": "TRAGA SEUS AMIGOS PARA MARTE!",
        "botao": "COPIAR MEU LINK",
        "cenas": [
            {"id": "gancho", "tipo": "gancho_link", "voz": "lia", "min": 5.5,
             "fala": "Sabia que você tem um link que traz gente pra Marte? Pois é. E cada pessoa que chega conta pra você!"},
            {"id": "entrar", "tipo": "celular", "voz": None, "quem": "lia", "topo": ["PASSO 1", "ENTRE NA SUA CONTA"],
             "fala": "Primeiro, entra na sua conta. Coloca o seu nick e o WhatsApp que você usou no cadastro.",
             "celular": [{"em": 0, "tela": "entrar_cheio", "entra": True, "url": "/eu",
                          "vazios": [["entrar.nick", 9], ["entrar.whats", 15]]},
                         {"pal": "nick", "toque": "entrar.nick", "digitar": "entrar.nick"},
                         {"pal": "whatsapp", "toque": "entrar.whats", "digitar": "entrar.whats"},
                         {"em": 0.97, "toque": "entrar.botao"}]},
            {"id": "achar", "tipo": "celular", "voz": "lia", "quem": "lia", "topo": ["PASSO 2", "ACHE O SEU LINK"],
             "fala": "Depois abre a Colônia ao vivo e desce um pouquinho. Ó, o seu link de convite tá ali.",
             "celular": [{"em": 0, "tela": "mundo", "desliza": True, "url": "/mundo"},
                         {"pal": "desce", "tela": "convite", "desliza": True},
                         {"pal": "link", "destaque": "convite.link", "dur": 2.2}]},
            {"id": "copiar", "tipo": "celular", "voz": None, "quem": "vega", "topo": ["PASSO 3", "COPIE"],
             "fala": "Toca em Copiar. Pronto! O link já tá guardadinho no seu celular.",
             "celular": [{"pal": "copiar", "toque": "convite.botao", "depois": "convite_copiado"},
                         {"pal": "pronto", "lupa": "convite.botao", "dur": 2.0, "sai": True}]},
            {"id": "mandar", "tipo": "mandar", "voz": "vega", "min": 6, "topo": ["PASSO 4", "MANDE PARA A GALERA"],
             "fala": "Agora é só mandar! No grupo da família, pros amigos... ou posta nos seus stories."},
            {"id": "chegam", "tipo": "chegam", "voz": None, "min": 7,
             "fala": "Cada pessoa que se cadastrar pelo seu link vira colono, ganha uma casa... e aparece na sua conta."},
            {"id": "premio", "tipo": "celular", "voz": "lia", "quem": "lia", "topo": ["PRÊMIO", "MISSÃO ÉPICA"],
             "fala": "E olha que legal: trazer um colono novo vale uma missão épica de trezentas moedas! E quem mais convida ainda concorre a cargo de liderança.",
             "celular": [{"em": 0, "tela": "epica_convite", "entra": True, "url": "/central"},
                         {"pal": "missao", "lupa": "epica.botao", "dur": 1.5},
                         {"pal": "trezentas", "toque": "epica.botao", "moedas": True},
                         {"pal": "concorre", "coroa": True}]},
            {"id": "fim", "tipo": "cta", "voz": "vega", "min": 5,
             "fala": "Bora! Copia o seu link agora e traz a sua tripulação pra Marte!"},
        ],
        "legenda": ("TRAGA SEUS AMIGOS PARA MARTE! 🚀\n\nVocê tem um link de convite só seu: quem entra por ele vira colono, ganha "
                    "uma casa e conta para você. Trazer um colono novo vale a missão épica de 300 moedas, e quem mais convida "
                    "concorre a cargos de liderança.\n\nAche o seu link na Colônia ao vivo: link na bio 👆\n\n"
                    "#marte #pixelart #operacaomartezero #colonia #jogoindie"),
    },
}

TELAS_USADAS = ["home", "form_dados", "form_completo", "boneco_0", "boneco_1", "boneco_2", "entrar_cheio", "mundo",
                "convite", "convite_copiado", "epica_convite"]


def linha_do_tempo(nome: str, sem_voz: bool) -> tuple[dict, dict]:
    rot = ROTEIROS[nome]
    falas = voz.gerar_falas({"cenas": [{"id": c["id"], "fala": c["fala"], "voz": c.get("voz")} for c in rot["cenas"]]},
                            sem_voz, "gemini")
    t, cenas = 0.0, []
    for c in rot["cenas"]:
        f = falas[c["id"]]
        ini, fala_ini = t, t + INICIO_FALA
        fim = max(fala_ini + f["duracao"] + SOBRA, ini + c.get("min", 0))
        cenas.append({k: v for k, v in c.items() if k not in ("fala",)} | {
            "fala": c["fala"], "ini": round(ini, 3), "fim": round(fim, 3), "fala_ini": round(fala_ini, 3),
            "fala_fim": round(fala_ini + f["duracao"], 3),
            "palavras": [{"p": w["p"], "i": round(fala_ini + w["i"], 3), "f": round(fala_ini + w["f"], 3)}
                         for w in f.get("palavras", [])]})
        t = fim
    return {"nome": nome, "serie": rot["serie"], "isca": rot["isca"], "botao": rot["botao"], "cenas": cenas,
            "duracao": round(t + 0.3, 3), "fps": int(config.FPS), "site": config.SITE_TELA}, falas


def _data_uri(arq: Path) -> str:
    return "data:image/png;base64," + base64.b64encode(arq.read_bytes()).decode()


def pagina(info: dict, destino: Path) -> Path:
    dj = (config.FABRICA / "diretor.js").read_text(encoding="utf-8")
    a = dj.index("const PELES")
    sprites = dj[a:dj.index("\n};\n", dj.index("const MAPAS = {")) + 4]
    i0 = dj.index("// Acentos das MAI")   # a fonte desenha mal as maiúsculas acentuadas: o mesmo conserto dos episódios
    acentos = dj[i0:dj.index("})();", i0) + 5].replace("/Press Start 2P/.test(this.font)", "/(Press Start 2P|px P$)/.test(this.font)")
    traje =(config.FABRICA / "traje.js").read_text(encoding="utf-8")
    motor = (config.FABRICA / "tutoriais.js").read_text(encoding="utf-8")
    fonte = (config.FABRICA / "fontes" / "PressStart2P-Regular.ttf").as_uri()
    dados = {
        "INFO": info,
        "CX": json.loads((TELAS / "caixas.json").read_text(encoding="utf-8")),
        "IMGS": {n: _data_uri(TELAS / f"{n}.png") for n in TELAS_USADAS if (TELAS / f"{n}.png").exists()},
        "LIDS": config.ler_json(config.FABRICA / "liderancas.json")["cargos"],
        "PROFS": config.ler_json(config.FABRICA / "cargos.json")["cargos"],
    }
    html = (f"<!doctype html><meta charset='utf-8'><style>@font-face{{font-family:P;src:url('{fonte}')}}"
            "html,body{margin:0;background:#000}</style><canvas id=c></canvas><script>\n"
            + "".join(f"const {k} = {json.dumps(v, ensure_ascii=False)};\n" for k, v in dados.items())
            + acentos + "\n" + sprites + "\n" + traje + "\n" + motor + "\n</script>")
    arq = destino / "pagina.html"
    arq.write_text(html, encoding="utf-8")
    return arq


async def _gerar(nome: str, previa: list[float] | None, sem_voz: bool, abas: int = 3) -> list[Path] | Path:
    destino = PASTA / nome
    destino.mkdir(parents=True, exist_ok=True)
    info, falas = linha_do_tempo(nome, sem_voz or bool(previa))
    (destino / "linha_do_tempo.json").write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
    html = pagina(info, destino)
    quadros = destino / "quadros"
    async with async_playwright() as pw:
        browser, _ = await abrir_navegador(pw)

        async def aba():
            pg = await browser.new_page(viewport={"width": 540, "height": 960})
            await pg.goto(html.as_uri(), wait_until="load", timeout=180000)
            await pg.wait_for_function("window.PRONTO === true", timeout=180000)
            return pg

        if previa:
            pg = await aba()
            saidas = []
            for t in previa:
                u = await pg.evaluate("t => quadroEm(t)", t)
                arq = destino / f"previa_{t:05.1f}s.jpg"
                _gravar(arq, u)
                saidas.append(arq)
            await browser.close()
            return saidas

        shutil.rmtree(quadros, ignore_errors=True)
        quadros.mkdir()
        paginas = [await aba() for _ in range(abas)]
        total = int(info["duracao"] * info["fps"])
        print(f"  {nome}: {info['duracao']:.1f}s · {total} quadros · {abas} abas")
        faixa, inicio = -(-total // abas), time.time()

        async def trabalhar(pg, de, ate):
            for i in range(de, ate, 6):
                urls = await pg.evaluate(
                    "([a, b]) => { const r = []; for (let i = a; i < b; i++) r.push(quadro(i)); return r; }", [i, min(i + 6, ate)])
                for k, u in enumerate(urls):
                    _gravar(quadros / f"{i + k:05d}.jpg", u)

        await asyncio.gather(*(trabalhar(p, j * faixa, min(total, (j + 1) * faixa)) for j, p in enumerate(paginas)))
        await browser.close()
        print(f"  filmado em {time.time() - inicio:.0f}s")

    musica = destino / "musica.wav"
    gerar_musica(musica, info["duracao"])
    som = musica
    trilha = [{"audio": falas[c["id"]]["audio"], "fala_inicio": c["fala_ini"]} for c in info["cenas"] if falas[c["id"]].get("audio")]
    if trilha:
        narracao, som = destino / "narracao.wav", destino / "mix.wav"
        gerar_narracao(narracao, {"cenas": trilha, "duracao": info["duracao"]})
        mixar(musica, narracao, som, True)
        narracao.unlink(missing_ok=True)
    final = destino / f"{nome}{'_sem_voz' if sem_voz else ''}.mp4"
    ffmpeg("-framerate", config.FPS, "-i", f"{quadros.name}/%05d.jpg", "-i", som.name,
           "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", config.FPS,
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final.name, cwd=destino)
    # capa: o quadro do gancho com a isca (1,6 s)
    ffmpeg("-y", "-ss", "1.6", "-i", final.name, "-frames:v", "1", "capa_vertical.png", cwd=destino)
    shutil.rmtree(quadros, ignore_errors=True)
    musica.unlink(missing_ok=True)
    if som != musica:
        som.unlink(missing_ok=True)
    (destino / "copies.txt").write_text(ROTEIROS[nome]["legenda"], encoding="utf-8")
    return final


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("nome", choices=list(ROTEIROS))
    ap.add_argument("--previa", type=float, nargs="+", metavar="SEGUNDOS")
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--abas", type=int, default=3)
    a = ap.parse_args()
    r = asyncio.run(_gerar(a.nome, a.previa, a.sem_voz, a.abas))
    for p in (r if isinstance(r, list) else [r]):
        print(p)
