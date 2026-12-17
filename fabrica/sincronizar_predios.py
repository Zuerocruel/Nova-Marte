"""Gera fabrica/predios.js a partir de lib/predios.ts (a fonte única dos prédios e robôs do mapa).

O site importa lib/predios.ts; os episódios (render.html) carregam fabrica/predios.js, que é o mesmo código
dentro de um bloco `const PREDIOS = (() => { ... })()`, para não colidir com os nomes do diretor.js.
Roda sozinho antes de cada filmagem (navegador.servidor). Não edite o predios.js à mão.
"""
from __future__ import annotations

import re
from pathlib import Path

FABRICA = Path(__file__).resolve().parent
FONTE = FABRICA.parent / "lib" / "predios.ts"
SAIDA = FABRICA / "predios.js"


def gerar() -> Path:
    src = FONTE.read_text(encoding="utf-8")
    nomes = re.findall(r"^export (?:function|const) (\w+)", src, flags=re.M)
    corpo = re.sub(r"^// @ts-nocheck\n", "", src)
    corpo = re.sub(r"^export ", "", corpo, flags=re.M)
    js = ("// GERADO por fabrica/sincronizar_predios.py a partir de lib/predios.ts: NÃO edite aqui.\n"
          "const PREDIOS = (() => {\n" + corpo + "\nreturn { " + ", ".join(nomes) + " };\n})();\n")
    if not SAIDA.exists() or SAIDA.read_text(encoding="utf-8") != js:
        SAIDA.write_text(js, encoding="utf-8")
    return SAIDA


ARTE_FONTE = FABRICA.parent / "lib" / "arte-nova.ts"
ARTE_SAIDA = FABRICA / "arte_nova.js"


def gerar_arte() -> Path:
    """fabrica/arte_nova.js a partir de lib/arte-nova.ts (a arte nova do site, JS puro com @ts-nocheck), dentro de
    `const ARTE = (() => { ... })()`, para os vídeos desenharem com o mesmo código do Mundo ao vivo."""
    src = ARTE_FONTE.read_text(encoding="utf-8")
    nomes = re.findall(r"^export (?:function|const) (\w+)", src, flags=re.M)
    corpo = re.sub(r"^// @ts-nocheck\n", "", src)
    corpo = re.sub(r"^export ", "", corpo, flags=re.M)
    js = ("// GERADO por fabrica/sincronizar_predios.py a partir de lib/arte-nova.ts: NÃO edite aqui.\n"
          "const ARTE = (() => {\n" + corpo + "\nreturn { " + ", ".join(nomes) + " };\n})();\n")
    if not ARTE_SAIDA.exists() or ARTE_SAIDA.read_text(encoding="utf-8") != js:
        ARTE_SAIDA.write_text(js, encoding="utf-8")
    return ARTE_SAIDA


FAUNA_FONTE = FABRICA.parent / "lib" / "fauna.ts"
FAUNA_SAIDA = FABRICA / "fauna.js"


def gerar_fauna() -> Path:
    """fabrica/fauna.js a partir de lib/fauna.ts (os bichos de Marte), dentro de `const FAUNA = (() => { ... })()`."""
    src = FAUNA_FONTE.read_text(encoding="utf-8")
    nomes = re.findall(r"^export (?:function|const) (\w+)", src, flags=re.M)
    corpo = re.sub(r"^// @ts-nocheck\n", "", src)
    corpo = re.sub(r"^export ", "", corpo, flags=re.M)
    js = ("// GERADO por fabrica/sincronizar_predios.py a partir de lib/fauna.ts: NÃO edite aqui.\n"
          "const FAUNA = (() => {\n" + corpo + "\nreturn { " + ", ".join(nomes) + " };\n})();\n")
    if not FAUNA_SAIDA.exists() or FAUNA_SAIDA.read_text(encoding="utf-8") != js:
        FAUNA_SAIDA.write_text(js, encoding="utf-8")
    return FAUNA_SAIDA


if __name__ == "__main__":
    print(gerar_fauna())
    print(gerar())
    print(gerar_arte())
