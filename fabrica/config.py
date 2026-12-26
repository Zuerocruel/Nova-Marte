"""Configuração comum da Fábrica de Vídeos da Operação Marte Zero.

Tudo o que é caminho, constante de vídeo ou chave de ambiente mora aqui,
para os outros scripts não repetirem nada.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

# Windows: o console padrão não é UTF-8; sem isso "ã" e "→" quebram o print.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

FABRICA = Path(__file__).resolve().parent
RAIZ = FABRICA.parent

# .env tem prioridade menor que .env.local (mesmo padrão do Next.js)
load_dotenv(RAIZ / ".env")
load_dotenv(RAIZ / ".env.local", override=True)

USER_AGENT = "OperacaoMarteZeroPainel/1.0"   # só ASCII em cabeçalho HTTP

# ---------- vídeo ----------
LARGURA, ALTURA = 1080, 1920
FPS = 30
CASA = 16  # tamanho de uma casa em "pixels do mundo" (igual a components/Mundo.tsx)

# respiro antes/depois de cada fala, em segundos
PAUSA_ANTES = 0.25
PAUSA_DEPOIS = 0.45
CENA_MINIMA = 2.6       # nenhuma cena fica mais curta que isso
FINAL_EXTRA = 1.6       # música e imagem continuam um pouco depois da última fala

# ---------- site ----------
SITE_TELA = "operacao-marte-zero.vercel.app"         # como aparece escrito no vídeo
SITE_FALADO = "operação traço marte traço zero ponto vércel ponto app"   # como o narrador fala

# ---------- pastas ----------
CACHE_VOZ = FABRICA / "cache_voz"
SAIDA = FABRICA / "saida"
FONTES = FABRICA / "fontes"
MUSICA = FABRICA / "musica"     # coloque um .mp3/.wav aqui para trocar a trilha gerada
MUSICA_ESTILO = "calma"         # trilha dos EPISÓDIOS: "calma" = o pad de sempre; "energia" = suspense com pulso
MUSICA_ESTILO_EXTRAS = "energia"  # vídeos "Como se constrói" e de curiosidades (construcao.py): pedido do dono em 23/12
COLONIA_JSON = FABRICA / "colonia.json"

# ---------- ElevenLabs ----------
ELEVEN_URL = "https://api.elevenlabs.io"
ELEVEN_MODELO = "eleven_multilingual_v2"
# Voz do narrador: "Mark" (biblioteca da ElevenLabs). ELEVENLABS_VOICE_ID no .env troca a voz.
# Vozes da biblioteca só funcionam pela API em plano pago (Starter ou acima).
ELEVEN_VOZ_ID = "cBo6vpxtMw5JEsfjIpAL"
ELEVEN_VOZ_NOME = "Mark"
ELEVEN_AJUSTES = {             # narrador grave, firme e claro
    "stability": 0.50,
    "similarity_boost": 0.80,
    "style": 0.15,
    "use_speaker_boost": True,
    "speed": 1.0,
}

# ---------- Google AI Studio (Gemini TTS): voz reserva enquanto a ElevenLabs está sem créditos ----------
# Chave: GEMINI_API_KEY no .env.local (aistudio.google.com/apikey). Escolha do motor: fabricar.py --voz gemini
# ou VOZ_MOTOR=gemini no .env.local. O Gemini não devolve tempos por palavra: a legenda sai do texto,
# encaixada nas pausas reais do áudio (voz.tempos_por_pausas).
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_MODELO = os.environ.get("GEMINI_MODELO") or "gemini-3.8-flash-tts"
# quando a cota do dia do modelo principal acaba, a voz continua neste (pedido do dono, 10/12/2026).
# Para usar só o Lite num episódio: GEMINI_MODELO=gemini-3.8-flash-lite-tts python fabricar.py ...
GEMINI_MODELO_RESERVA = "gemini-3.8-flash-lite-tts"
GEMINI_MODELO_TRANSCRICAO = "gemini-3.8-flash"   # confere cada fala gerada (etiqueta lida, palavra engolida)
GEMINI_VOZ = "Charon"            # narrador: a mais parecida com o Mark entre 13 vozes masculinas testadas
# o dono preferiu a Charon crua (testes t_puro/t_rapido/teste_gemini) ao filtro que imitava o Mark
# (pitch 0.92 + treble -6 dB): só iguala o volume ao do Mark (-26,8 LUFS)
GEMINI_FILTRO = "loudnorm=I=-26.8:TP=-2:LRA=11"
GEMINI_VOZES_PERSONAGENS = {"vega": "Fenrir", "lia": "Aoede"}
# instrução de estilo junto do texto deixa a fala lenta (19 s contra 8 s no teste) ou é lida em voz alta;
# este modelo não aceita systemInstruction: vai só o texto
GEMINI_ESTILO = ""
GEMINI_ESTILO_PERSONAGEM = ""
# estrutura do episódio (auditoria de 23/12, aprovada para o ep. 25 em diante):
#   "historia"  = gancho → a história continua → placar/correio/chegadas → votação. A vinheta "Operação Marte Zero,
#                 episódio N" vira só um selo na tela (sem narrar) e a população não é narrada (vai no selo).
#   "classica"  = BACKUP do modelo até o ep. 24 (vinheta narrada, população, placar e correio antes da história).
#                 O código inteiro desse modelo também está na tag do git "modelo-classico-ep24".
ESTRUTURA_EPISODIO = "historia"
ESTRUTURA_DESDE = 25

# como a voz deve PRONUNCIAR um nome (a legenda continua com o texto original). 22/12: "É o Dg" saiu "é o drag"
PRONUNCIA = {r"\bDg\b": "Dê Gê", r"\blprudenciobelitardod\b": "Prudêncio Belitardo", r"\bastro_ana\b": "Astro Ana", r"\bconquin\.junin\b": "Junin"}
# etiqueta em inglês na frente da fala do narrador: não é lida em voz alta e segura o ritmo. Sem ela o Charon
# corria e engolia palavras (dono, ep. 18, 11/12/2026). Testado: fala completa, ritmo ~5% mais calmo.
GEMINI_ETIQUETA = "[clear diction]"   # "[narrating calmly, unhurried...]" deixou lento demais (ep. 18: 207 s)

# ---------- vozes dos fundadores (Correio da colônia: respondem os comentários) ----------
# Vozes padrão da ElevenLabs (qualquer plano), no mesmo modelo do narrador; mais "style" e menos
# "stability" = fala mais animada e expressiva.
VOZES_PERSONAGENS = {
    "vega": {"voice_id": "nPczCjzI2devNBz1zQrb", "nome": "Brian (Comandante Vega)"},
    "lia": {"voice_id": "cgSgspJ2msm6clMCkdW9", "nome": "Jessica (Doutora Lia)"},
}
AJUSTES_PERSONAGEM = {"stability": 0.35, "similarity_boost": 0.80, "style": 0.55, "use_speaker_boost": True, "speed": 1.05}

# ---------- vozes dos POVs (vídeos em primeira pessoa) ----------
# Flash v2.5 custa metade dos créditos por caractere do multilingual_v2. Vozes padrão da
# ElevenLabs (funcionam em qualquer plano e não precisam de voices_read na chave).
# Cada colono ganha sempre a mesma voz; homem/mulher vem de fabrica/vozes_pov.json.
POV_MODELO = "eleven_flash_v2_5"
POV_AJUSTES = {"stability": 0.45, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": True, "speed": 1.05}
POV_VOZES = {
    "m": [("Liam", "TX3LPaxmHKxFdv7VOQHJ"), ("Brian", "nPczCjzI2devNBz1zQrb"), ("Will", "bIHbv24MWmeRgasZH58o"),
          ("Eric", "cjVigY5qzO86Huf0OWal"), ("Chris", "iP95p4xoKVk53GoZ742B"), ("Daniel", "onwK4e9ZLuTAKqWW03F9"),
          ("Callum", "N2lVS1w4EtoT3dr4eOWO")],   # "Roger" saiu da biblioteca da ElevenLabs (404)
    "f": [("Laura", "FGY2WhTYpPnrIDTdsKH5"), ("Sarah", "EXAVITQu4vr4xnSDxMaL"), ("Jessica", "cgSgspJ2msm6clMCkdW9"),
          ("Alice", "Xb7hH8MSUJpSbSDYk0k2"), ("Matilda", "XrExE9yKIg1WjnnlVkGX"), ("Lily", "pFZP5JQG7iMjIs1ITVd8")],
}
VOZES_POV_JSON = FABRICA / "vozes_pov.json"


def env(nome: str, obrigatoria: bool = True) -> str:
    valor = (os.environ.get(nome) or "").strip().strip('"')
    if obrigatoria and not valor:
        raise SystemExit(f"Falta a variável {nome} no .env/.env.local da raiz do projeto.")
    return valor


def pasta_episodio(numero: int) -> Path:
    p = SAIDA / f"ep{numero:03d}"
    p.mkdir(parents=True, exist_ok=True)
    return p


def ler_json(caminho: Path):
    return json.loads(Path(caminho).read_text(encoding="utf-8"))


def gravar_json(caminho: Path, dados) -> None:
    Path(caminho).write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")


def colonia() -> dict:
    return ler_json(COLONIA_JSON)


def expedicao() -> dict:
    """Expedição Norte (fabrica/expedicao.json): quem está fora da colônia e quando o rover volta."""
    arq = FABRICA / "expedicao.json"
    return ler_json(arq) if arq.exists() else {}


def modulo() -> dict:
    """Módulo de pouso (fabrica/modulo.json): episódio da reforma e da pintura azul."""
    arq = FABRICA / "modulo.json"
    return ler_json(arq) if arq.exists() else {}


def ausentes(n: int) -> set[str]:
    """Códigos dos colonos que estão FORA da colônia no episódio n (partiram num episódio anterior)."""
    e = expedicao()
    return set(e.get("membros", [])) if e.get("ativa") and n > int(e.get("partiu_ep", 10**6)) else set()


def liderancas() -> dict:
    """Cargos de liderança de Nova Marte (fabrica/liderancas.json), por id."""
    return {c["id"]: c for c in ler_json(FABRICA / "liderancas.json")["cargos"]}


def cargos() -> dict:
    """Cargos da colônia (fabrica/cargos.json), por id."""
    return {c["id"]: c for c in ler_json(FABRICA / "cargos.json")["cargos"]}
