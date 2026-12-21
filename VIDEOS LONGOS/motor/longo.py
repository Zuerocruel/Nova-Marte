"""Motor dos VÍDEOS LONGOS (série secundária "Expedição Norte", só YouTube, 16:9).

Separado da fábrica dos Shorts: lê partes/parteNN/roteiro.json e gera saida/parteNN/parteNN.mp4.

    python motor/longo.py --parte 1 --md               # roteiro.md para ler/aprovar (com tempos estimados)
    python motor/longo.py --parte 1 --sem-voz          # vídeo de prévia sem narração (não gasta créditos)
    python motor/longo.py --parte 1 --previa 5 60 300  # PNGs de instantes soltos (usa a última linha do tempo)
    python motor/longo.py --parte 1                    # voz (ElevenLabs) + filmagem + montagem
    python motor/longo.py --parte 1 --a-partir-de montagem

Etapas: voz → tempo → filmagem → montagem. A voz fica em cache (motor/cache_voz/): mudar uma fala só regenera ela.

Voz: --voz gemini (Google AI Studio, voz reserva desde a Parte 5; ou "voz_motor": "gemini" no roteiro.json) ou
modelo eleven_v3 (emoção pelas [marcas] em inglês no começo/meio da fala, que não aparecem na legenda).
Som: cada fala pode agendar efeitos ("sons"); cada cenário tem um ambiente próprio (vento, tempestade, barraca,
estática, espaço, respiração no capacete). Regra do dono: o som é dito uma vez e depois age sozinho, na pausa.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import functools
import hashlib
import http.server
import json
import math
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

MOTOR = Path(__file__).resolve().parent
RAIZ_LONGOS = MOTOR.parent
RAIZ = RAIZ_LONGOS.parent
CACHE = MOTOR / "cache_voz"
FPS = 30
LARGURA, ALTURA = 1920, 1080

MODELO = "eleven_v3"
AJUSTES = {"stability": 0.5, "similarity_boost": 0.8, "use_speaker_boost": True}
VOZES = {   # vozes nativas brasileiras (desde a Parte 2); a Vega e o Batata só aparecem pelo rádio / gravador
    "narrador": {"voice_id": "dX7gRq1dIvLTgUaWpEFn", "nome": "Rafael Valente"},
    "callum": {"voice_id": "N2lVS1w4EtoT3dr4eOWO", "nome": "Callum"},   # narrador da Parte 1 (roteiro: "narrador": "callum")
    "vega": {"voice_id": "l5wTjEH1vxiX3OmxRV3i", "nome": "Tatiana"},       # a Comandante Vega é mulher
    "batata": {"voice_id": "td1pAqucJKi0fIG1UBXD", "nome": "Luiz"},
    "vinny": {"voice_id": "6TTixGON25Rq6y6JrW7V", "nome": "Will Brian"},
    # vozes da Parte 1 (o roteiro dela aponta para estas em "vozes", para refazer igual ao que foi publicado)
    "vega_p1": {"voice_id": "nPczCjzI2devNBz1zQrb", "nome": "Brian"},
    "batata_p1": {"voice_id": "TX3LPaxmHKxFdv7VOQHJ", "nome": "Liam"},
}
# ritmo "tenso" (desde a Parte 2): voz mais solta (stability 0 = Creative no v3), narrador desacelerado sem mudar o tom
# (rubberband) e pausas que dependem da emoção da fala, para a frase "assentar" com o ambiente e a trilha
TEMPO_VOZ = {"narrador": 0.92, "outros": 0.97}
SUSSURRO = ("whisper", "quiet", "soft", "uneasy", "scared", "nervous", "hushed")
CORRIDA = ("urgent", "panick", "breathless", "shouting", "desperate")
PAUSA = 0.45          # silêncio padrão depois de cada fala (s); a fala pode pedir mais ("pausa")
ABERTURA = 0.8        # respiro antes da primeira fala
ABERTURA_V2 = 0.25    # "abertura_v2" no roteiro.json: o vídeo já começa falando
PRIMEIRO_MINUTO = 60.0
PAUSA_MAX_V2 = 0.6    # no primeiro minuto da abertura v2, nenhuma pausa entre falas passa disso
FIM = 4.0             # tela final depois da pergunta
VELOCIDADE = 1.25     # pedido do dono (2/12): toda parte sai acelerada 1,25x; o original fica em parteNN_1x.mp4
TAG = re.compile(r"\[[^\]]*\]\s*")

# ambiente de cada cenário: (tipo, volume)
AMBIENTE = {
    "radio": ("estatica", 0.35), "frente": ("vento", 0.55), "roverPainel": ("vento", 0.35), "gravacao": ("vento", 0.5),
    "acampamento": ("tempestade", 1.0), "barraca": ("barraca", 1.0), "item": ("barraca", 0.7), "alcance": ("barraca", 0.7),
    "semente": ("barraca", 0.7), "chao": ("barraca", 0.5), "fato": ("barraca", 0.45), "vazamento": ("barraca", 0.8),
    "filtro": ("barraca", 0.8), "estatica": ("estatica", 0.8), "mapa": ("espaco", 1.0), "planeta": ("espaco", 1.0),
    "pulsos": ("estatica", 0.35), "dunas": ("vento", 0.35), "caminhada": ("capacete", 1.0), "traje": ("coracao", 1.0),
    "topo": ("capacete", 0.8), "partindo": ("capacete", 1.0), "marcas": ("vento", 0.4), "pergunta": ("espaco", 0.7),
    # Parte 2
    "trilha": ("capacete", 0.8), "dupla": ("vento", 0.4), "recarga": ("capacete", 0.6), "baliza": ("vento", 0.5),
    "treno": ("vento", 0.45), "medida": ("vento", 0.4), "redemoinho": ("tempestade", 0.45), "embacado": ("capacete", 1.0),
    "crista": ("vento", 0.6), "porDoSol": ("vento", 0.35), "noite": ("espaco", 0.8), "escotilha": ("vento", 0.3),
    "luzes": ("espaco", 0.9),
    # Parte 3 (debaixo da escotilha): o zumbido grave da caverna, com eco
    "abrindo": ("vento", 0.35), "descida": ("caverna", 0.7), "tubo": ("caverna", 1.0), "jardim": ("caverna", 0.8),
    "sensor": ("caverna", 0.6), "anel": ("caverna", 0.9), "desenho": ("caverna", 0.7), "tampa": ("caverna", 0.8),
    # Parte 4 (o túnel gelado, o lago e a claraboia)
    "ligados": ("caverna", 0.7), "fita": ("caverna", 0.6), "inventario": ("caverna", 0.6), "escuro": ("caverna", 1.0),
    "lago": ("caverna", 1.0), "pedras": ("caverna", 0.9), "claraboia": ("caverna", 0.7),
    # Parte 5 (a subida pela claraboia e a superfície de noite)
    "escada": ("caverna", 0.6), "degrau": ("caverna", 0.5), "caderno": ("caverna", 0.5), "borda": ("vento", 0.75), "trajeVazio": ("vento", 0.55),
    "poco": ("caverna", 0.9), "saida": ("vento", 0.8),
    # Parte 6 (a coisa debaixo da areia)
    "perseguicao": ("vento", 0.9), "verme": ("vento", 0.7),
}


# camadas extras por cenário: passos, ventilação do traje (dentro do capacete), respiração ofegante nas crises
DENTRO_TRAJE = {"frente", "dunas", "caminhada", "topo", "partindo", "marcas", "traje", "trilha", "crista", "porDoSol",
                "medida", "luzes", "embacado", "recarga", "escotilha", "noite", "dupla", "baliza", "treno", "redemoinho",
                "abrindo", "descida", "tubo", "jardim", "sensor", "anel", "desenho", "tampa",
                "ligados", "fita", "inventario", "escuro", "lago", "pedras", "claraboia",
                "escada", "degrau", "borda", "trajeVazio", "caderno", "perseguicao", "verme"}
AMBIENTE2 = {"caminhada": [("passos", 0.7)], "dunas": [("passos", 0.3)], "trilha": [("passos", 0.6), ("areia", 0.5)],
             "crista": [("respira", 1.3), ("areia", 0.7)], "embacado": [("respira", 1.1)], "traje": [("respira", 1.0)],
             "medida": [("areia", 0.35)], "noite": [("gelo", 0.6)], "escotilha": [("gelo", 0.4)], "luzes": [("gelo", 0.4)],
             "descida": [("respira", 0.8)], "jardim": [("gelo", 0.5)], "tampa": [("respira", 0.9)],
             "fita": [("respira", 1.1)], "escuro": [("respira", 0.9)], "lago": [("gelo", 0.6)], "pedras": [("respira", 1.2)],
             "claraboia": [("vento", 0.2)], "escada": [("respira", 1.0), ("vento", 0.15)], "degrau": [("respira", 0.7)],
             "borda": [("gelo", 0.3)], "trajeVazio": [("gelo", 0.3)], "perseguicao": [("respira", 1.3), ("areia", 0.6)], "verme": [("respira", 1.1), ("areia", 0.4)]}

# ------------------------------------------------------------------ util
def ler_env() -> None:
    for nome in (".env.local", ".env"):
        arq = RAIZ / nome
        if not arq.exists():
            continue
        for linha in arq.read_text(encoding="utf-8").splitlines():
            if "=" in linha and not linha.lstrip().startswith("#"):
                k, v = linha.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def ler_json(p: Path):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def gravar_json(p: Path, d) -> None:
    Path(p).write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")


def pasta_parte(n: int) -> Path:
    return RAIZ_LONGOS / "partes" / f"parte{n:02d}"


def pasta_saida(n: int) -> Path:
    p = RAIZ_LONGOS / "saida" / f"parte{n:02d}"
    p.mkdir(parents=True, exist_ok=True)
    return p


def limpo(texto: str) -> str:
    """Texto sem as marcas de emoção ([urgent]...): é o que vai para a legenda e para o roteiro.md."""
    return TAG.sub("", texto).strip()


def ritmo_tenso(f: dict, tags: list[str], ultima: bool) -> tuple[float, float]:
    """(pausa depois da fala, tempo da voz) no ritmo tenso: corrida = respiro curto; sussurro = silêncio longo;
    frase curta ganha tempo para pesar; fim de capítulo respira mais."""
    tl = [m.lower() for m in tags]
    tem = lambda grupo: any(m.startswith(x) for m in tl for x in grupo)
    corre, baixo = tem(CORRIDA), tem(SUSSURRO)
    pausa = 0.45 if corre else 1.15 if baixo else 0.95 if tem(("tense", "serious", "firm")) else 0.8
    if len(limpo(f["t"])) < 28:
        pausa += 0.35
    pausa = max(pausa, f.get("pausa", 0) * 1.7) + (1.3 if ultima else 0)
    base = TEMPO_VOZ["narrador" if f.get("voz", "narrador") == "narrador" else "outros"]
    tempo = 1.0 if corre else base - (0.03 if baixo else 0)
    return round(min(pausa, 4.5), 2), tempo


def falas_planas(rot: dict) -> list[dict]:
    """As falas em ordem, cada uma com o bloco, o relógio e o HUD herdados da anterior."""
    out, relogio, hud = [], "", {}
    tenso = rot.get("ritmo") == "tenso"
    ajustes = {**AJUSTES, "stability": rot.get("estabilidade", AJUSTES["stability"])}
    for bi, b in enumerate(rot["blocos"]):
        for fi, f in enumerate(b["falas"]):
            relogio = f.get("r", relogio)
            hud = {**hud, **f.get("h", {})}
            tags = re.findall(r"\[([^\]]+)\]", f["t"])
            pausa, tempo = ritmo_tenso(f, tags, fi == len(b["falas"]) - 1) if tenso else (f.get("pausa", PAUSA), 1.0)
            # a parte pode pedir a voz mais lenta e silêncios maiores (o Gemini fala mais rápido que a ElevenLabs)
            if tempo != 1.0:
                tempo = round(tempo * rot.get("tempo_mult", 1.0), 3)
            if rot.get("sem_esticar"):
                tempo = 1.0
            pausa = round(min(pausa * rot.get("pausa_mult", 1.0), 5.5), 2)
            if "pausa_fixa" in f:       # direção de voz: a pausa exata depois da fala
                pausa = f["pausa_fixa"]
            out.append({"id": f"{bi:02d}-{fi:02d}", "ref": f"{b['id']}-{fi}", "bloco": b["id"], "bloco_nome": b["nome"],
                        "primeira_do_bloco": fi == 0, "texto": f["t"], "legenda": limpo(f["t"]), "cena": f["c"],
                        "p": f.get("p", {}), "relogio": relogio, "hud": dict(hud), "pausa": pausa, "tempo": tempo, "ajustes": ajustes,
                        "revela": bool(f.get("revela")),
                        "voz": rot.get("vozes", {}).get(f.get("voz", "narrador"), f.get("voz", "narrador")), "radio": bool(f.get("radio")), "intercom": bool(f.get("intercom")), "mix": f.get("mix", 1.0),
                        "sons": f.get("sons", []), "tom": tags, "cam": f.get("cam"),
                        "tom_voz": f.get("tom_voz", "")})
    return out


def mmss(s: float) -> str:
    return f"{int(s // 60)}:{int(s % 60):02d}"


# ------------------------------------------------------------------ voz (ElevenLabs, cache próprio)
def chave(f: dict) -> str:
    v = VOZES[f["voz"]]["voice_id"]
    return hashlib.sha1(json.dumps([v, MODELO, f.get("ajustes", AJUSTES), f["texto"]], ensure_ascii=False).encode()).hexdigest()[:20]


def palavras_de(chars, ini, fim) -> list[dict]:
    """Agrupa os tempos por caractere em palavras, pulando as [marcas] de emoção."""
    ps, atual, dentro = [], None, False
    for ch, a, b in zip(chars, ini, fim):
        if ch == "[":
            dentro = True
        if dentro:
            if ch == "]":
                dentro = False
            continue
        if ch.isspace():
            if atual:
                ps.append(atual)
            atual = None
            continue
        if atual is None:
            atual = {"p": ch, "i": a, "f": b}
        else:
            atual["p"] += ch
            atual["f"] = b
    if atual:
        ps.append(atual)
    return ps


def estimar(f: dict) -> dict:
    ws = f["legenda"].split()
    dur = max(0.6, len(f["legenda"]) / 14.0)
    passo = dur / max(1, len(ws))
    return {"duracao": dur, "palavras": [{"p": w, "i": i * passo, "f": (i + 1) * passo} for i, w in enumerate(ws)], "audio": None}


def creditos(s) -> tuple[int, int] | None:
    try:
        r = s.get("https://api.elevenlabs.io/v1/user/subscription", timeout=30)
        r.raise_for_status()
        j = r.json()
        return j["character_count"], j["character_limit"]
    except Exception:
        return None


def gerar_voz(falas: list[dict], sem_voz: bool, motor: str = "elevenlabs") -> dict:
    if sem_voz:
        print("  sem voz: tempos estimados")
        return {f["id"]: estimar(f) for f in falas}
    if motor == "gemini":
        ler_env()
        return gerar_voz_gemini(falas)
    import requests
    ler_env()
    chave_api = os.environ.get("ELEVENLABS_API_KEY", "")
    if not chave_api.startswith("sk_"):
        raise SystemExit("Falta ELEVENLABS_API_KEY (sk_...) no .env.local da raiz.")
    CACHE.mkdir(exist_ok=True)
    s = requests.Session()
    s.headers.update({"xi-api-key": chave_api})
    pend = [f for f in falas if not (CACHE / f"{chave(f)}.json").exists()]
    custo = sum(len(f["texto"]) for f in pend)
    cred = creditos(s)
    print(f"  voz: {MODELO} · {len(pend)} falas novas = {custo} caracteres" + (f" (conta: {cred[0]}/{cred[1]})" if cred else ""))
    if cred and cred[0] + custo > cred[1]:
        raise SystemExit("  créditos da ElevenLabs insuficientes para esta parte")
    out = {}
    for f in falas:
        h = chave(f)
        mp3, meta = CACHE / f"{h}.mp3", CACHE / f"{h}.json"
        if not meta.exists():
            r = s.post(f"https://api.elevenlabs.io/v1/text-to-speech/{VOZES[f['voz']]['voice_id']}/with-timestamps",
                       params={"output_format": "mp3_44100_128"}, timeout=240,
                       json={"text": f["texto"], "model_id": MODELO, "language_code": "pt", "voice_settings": f.get("ajustes", AJUSTES)})
            r.raise_for_status()
            j = r.json()
            mp3.write_bytes(base64.b64decode(j["audio_base64"]))
            al = j.get("alignment") or j["normalized_alignment"]
            ps = palavras_de(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"])
            gravar_json(meta, {"texto": f["texto"], "voz": f["voz"], "duracao": duracao(mp3), "palavras": ps})
            print(f"  [{f['id']}] {f['voz']}: gerada")
        m = ler_json(meta)
        out[f["id"]] = {"duracao": m["duracao"], "palavras": m["palavras"], "audio": str(mp3)}
    return out


# ------------------------------------------------------------------ voz reserva: Google AI Studio (Gemini TTS)
# Desde a Parte 5 (créditos da ElevenLabs no fim): mesma configuração da voz dos Shorts (voz crua, só o volume
# igualado), cada personagem com a sua voz. O modelo não aceita instrução de estilo (fica lento ou lê em voz alta):
# vai só o texto, com as [marcas] trocadas por pontuação. A cota grátis é de poucos pedidos por dia, então as falas
# de uma mesma voz vão juntas num pedido só e o áudio é cortado de volta nas pausas entre elas.
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_MODELO = os.environ.get("GEMINI_MODELO") or "gemini-3.8-flash-tts"
# quando a cota do dia do modelo principal acaba, a voz continua neste (pedido do dono, 10/12/2026)
GEMINI_MODELO_RESERVA = "gemini-3.8-flash-lite-tts"
GEMINI_MODELO_PRINCIPAL = GEMINI_MODELO
GEMINI_VOZES = {"narrador": "Charon", "batata": "Puck", "vinny": "Iapetus", "vega": "Kore", "enzo": "Achird"}
GEMINI_FILTRO = "loudnorm=I=-17:TP=-2:LRA=11"   # o nível do narrador das Partes 1–4 (ElevenLabs, ~-17 LUFS)
# juntar falas num pedido só (economiza a cota grátis, mas o corte nas pausas às vezes erra a fala): só com GEMINI_JUNTAR=1
GEMINI_JUNTAR = os.environ.get("GEMINI_JUNTAR") == "1"
ESTILO_COLONOS = ""     # "estilo_colonos": a mesma etiqueta em todas as falas dos colonos (voz constante de uma fala para a outra)
SEM_ESTICAR = False      # "sem_esticar": nada de rubberband na voz (o Gemini esticado soa estranho)
EMOCAO_COLONOS = False   # "emocao_colonos" do roteiro.json: etiqueta de emoção nas falas dos colonos (Gemini)
MIX_LIMPO = False        # "mix_limpo": sem ventilação do traje, sem whoosh nas trocas, respiração baixa, ambiente sem "bombear"
ALIEN = False            # "alien": cama de som alienígena (drones, gemidos distantes, sinos no pulso de 7 s)
ALONGA = 1.0          # "alonga_pausas" do roteiro.json: quanto os silêncios de dentro das falas do Gemini crescem
GEMINI_LOTE = 1500                              # caracteres por pedido (~1,5 min de áudio)
PAUSAS_GEMINI = {"short pause": ",", "pause": "...", "long pause": "... ..."}


def motor_voz(rot: dict, pedido: str | None = None) -> str:
    ler_env()
    return (pedido or rot.get("voz_motor") or "elevenlabs").lower()


def texto_gemini(texto: str, emocao: bool = False) -> str:
    """Texto para o Gemini: [pausas] viram pontuação. Com emocao=True (vozes dos colonos), a primeira marca de emoção
    vai na frente como etiqueta em inglês ("[scared whisper] ..."): o modelo interpreta e não lê em voz alta."""
    if emocao and ESTILO_COLONOS:
        return f"[{ESTILO_COLONOS}] {texto_gemini(texto)}"
    if emocao:
        tags = [t for t in re.findall(r"\[([^\]]*)\]", texto) if t.strip().lower() not in PAUSAS_GEMINI]
        base = texto_gemini(texto)
        return f"[{tags[0].strip()}] {base}" if tags else base
    def troca(m):
        return " " + PAUSAS_GEMINI.get(m.group(1).strip().lower(), "") + " "
    s = re.sub(r"\[([^\]]*)\]", troca, texto)
    s = re.sub(r"\s+([,.!?…])", r"\1", re.sub(r"\s+", " ", s)).strip()
    s = re.sub(r"^[,. ]+", "", s)
    s = re.sub(r"([.!?…,])\s*,", r"\1", s)
    s = re.sub(r"[.…](?:\s*\.){3,}", "...", s)          # "olha... [long pause]" não vira uma fila de pontos
    s = re.sub(r"([!?]|[^.]\.)\s*\.\.\.", r"\1", s)     # depois de ponto final, a pausa já existe
    s = re.sub(r",\s*\.\.\.", "...", s)
    return re.sub(r"\s+", " ", s).strip()


def texto_da_fala(f: dict) -> str:
    """O texto que vai para o Gemini. "tom_voz" na fala (Parte 12 em diante) troca o tom base só naquele momento forte."""
    if f.get("tom_voz"):
        return f"[{f['tom_voz']}] {texto_gemini(f['texto'])}"
    return texto_gemini(f["texto"], emocao_gemini(f))


def emocao_gemini(f: dict) -> bool:
    return (EMOCAO_COLONOS or bool(ESTILO_COLONOS)) and f["voz"].split("_")[0] != "narrador"


def chave_gemini(f: dict, modelo: str | None = None) -> str:
    """Chave do cache. Sem modelo: a de uma fala já gerada no principal ou no reserva; senão, a do modelo em uso."""
    if modelo is None:
        for m in dict.fromkeys([GEMINI_MODELO_PRINCIPAL, GEMINI_MODELO_RESERVA]):
            if (CACHE / f"{chave_gemini(f, m)}.json").exists():
                return chave_gemini(f, m)
        modelo = GEMINI_MODELO
    v = GEMINI_VOZES[f["voz"].split("_")[0]]
    extra = ["pt-BR"] if emocao_gemini(f) or f.get("tom_voz") else []   # falas novas dos colonos: idioma fixo (o cache antigo não tinha)
    return hashlib.sha1(json.dumps(["gemini", v, modelo, GEMINI_FILTRO, texto_da_fala(f), *extra],
                                   ensure_ascii=False).encode()).hexdigest()[:20]


def chave_de(f: dict, motor: str) -> str:
    return chave_gemini(f) if motor == "gemini" else chave(f)


def gemini_sintetizar(s, voz: str, texto: str) -> tuple[bytes, int]:
    global GEMINI_MODELO
    import requests
    corpo = {"contents": [{"parts": [{"text": texto}]}],
             "generationConfig": {"responseModalities": ["AUDIO"],
                                  "speechConfig": {"languageCode": "pt-BR", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}}}}
    for _ in range(8):
        try:
            r = s.post(f"{GEMINI_URL}/models/{GEMINI_MODELO}:generateContent", json=corpo, timeout=400)
        except requests.RequestException as e:
            print(f"    rede: {type(e).__name__}; tentando de novo…")
            time.sleep(10)
            continue
        if r.status_code == 429:
            m = re.search(r'"retryDelay":\s*"(\d+)', r.text)
            espera = int(m.group(1)) + 2 if m else None
            if (espera is None or espera > 120) and GEMINI_MODELO != GEMINI_MODELO_RESERVA:
                print(f"    cota do dia do {GEMINI_MODELO} acabou: continuando no {GEMINI_MODELO_RESERVA}")
                GEMINI_MODELO = GEMINI_MODELO_RESERVA
                continue
            if espera is None or espera > 120:
                raise SystemExit("Gemini: cota do AI Studio esgotada por hoje. As falas já geradas ficam no cache "
                                 "(motor/cache_voz); rode de novo amanhã ou ative o faturamento.\n" + r.text[:400])
            print(f"    limite por minuto do Gemini: esperando {espera}s…")
            time.sleep(espera)
            continue
        if r.status_code >= 500:
            time.sleep(10)
            continue
        if r.status_code != 200:
            raise SystemExit(f"Gemini recusou ({r.status_code}): {r.text[:500]}")
        partes = ((r.json().get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
        dado = next((p["inlineData"] for p in partes if "inlineData" in p), None)
        if not dado:
            time.sleep(3)
            continue
        m = re.search(r"rate=(\d+)", dado.get("mimeType", ""))
        return base64.b64decode(dado["data"]), int(m.group(1)) if m else 24000
    raise SystemExit("Gemini: não consegui gerar o áudio depois de várias tentativas.")


def silencios(arq: Path, minimo: float = 0.12, ruido: str = "-36dB") -> list[tuple[float, float]]:
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", str(arq), "-af", f"silencedetect=noise={ruido}:d={minimo}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    return list(zip(ini, fim))


def cortes_do_lote(textos: list[str], dur: float, sil: list[tuple[float, float]]) -> list[float] | None:
    """Onde cortar o áudio de um lote em len(textos) falas: escolhe, em ordem, as pausas reais que caem mais perto
    da posição esperada (pelo tamanho do texto) e que são mais longas (a quebra entre falas pausa mais)."""
    n = len(textos)
    if n == 1:
        return []
    peso = [len(x) + 6 for x in textos]
    esperado, ac = [], 0
    for p in peso[:-1]:
        ac += p
        esperado.append(ac / sum(peso))
    cand = [((a + b) / 2, b - a) for a, b in sil if 0.3 < a and b < dur - 0.3]
    if len(cand) < n - 1:
        return None
    INF = float("inf")
    custo = lambda i, j: abs(cand[j][0] / dur - esperado[i]) * 6 - min(cand[j][1], 1.4)
    melhor = [[INF] * len(cand) for _ in range(n - 1)]
    de = [[-1] * len(cand) for _ in range(n - 1)]
    for j in range(len(cand)):
        melhor[0][j] = custo(0, j)
    for i in range(1, n - 1):
        mel, arg = INF, -1
        for j in range(len(cand)):
            if j - 1 >= 0 and melhor[i - 1][j - 1] < mel:
                mel, arg = melhor[i - 1][j - 1], j - 1
            if mel < INF:
                melhor[i][j], de[i][j] = mel + custo(i, j), arg
    j = min(range(len(cand)), key=lambda q: melhor[n - 2][q])
    if melhor[n - 2][j] == INF:
        return None
    esc = []
    for i in range(n - 2, -1, -1):
        esc.append(cand[j][0])
        j = de[i][j]
    return esc[::-1]


def tempos_por_pausas(texto: str, dur: float, pausas: list[tuple[float, float]]) -> tuple[list, list]:
    """Tempo de cada caractere sem alinhamento da API (cópia do método da fábrica dos Shorts): cada pausa real do
    áudio cai num espaço entre palavras, de preferência depois de pontuação; entre âncoras, divide pelo tamanho."""
    peso = [0.0 if ch == " " else 0.4 if not ch.isalnum() else 1.0 for ch in texto]
    pausas = [(a, b) for a, b in pausas if 0.05 < a and b < dur - 0.05]
    fala_total = (dur - sum(b - a for a, b in pausas)) or dur
    total = sum(peso) or 1
    cand, acum = [], 0.0
    for k, ch in enumerate(texto):
        acum += peso[k]
        if ch == " " and k > 0:
            cand.append((k, acum / total, 0.0 if texto[k - 1] in ",.!?:;…" else 0.03))
    fracs, usado, antes = [], 0.0, 0.0
    for a, b in pausas:
        antes += a - usado
        usado = b
        fracs.append(antes / fala_total)
    P, C, INF = len(fracs), len(cand), float("inf")
    melhor = [[INF] * (C + 1) for _ in range(P + 1)]
    escolha = [[None] * (C + 1) for _ in range(P + 1)]
    for j in range(C + 1):
        melhor[P][j] = 0.0
    for i in range(P - 1, -1, -1):
        for j in range(C, -1, -1):
            op = (0.08 + melhor[i + 1][j], ("pula", j))
            if j < C:
                op = min(op, (melhor[i][j + 1], ("avanca", j + 1)))
                op = min(op, (abs(cand[j][1] - fracs[i]) + cand[j][2] + melhor[i + 1][j + 1], ("casa", j)))
            melhor[i][j], escolha[i][j] = op
    ancoras, i, j = [(0, 0.0)], 0, 0
    while i < P:
        acao, x = escolha[i][j]
        if acao == "avanca":
            j = x
            continue
        if acao == "casa":
            k = cand[x][0]
            ancoras += [(k, pausas[i][0]), (k + 1, pausas[i][1])]
            j = x + 1
        i += 1
    ancoras.append((len(texto), dur))
    ini, fim = [0.0] * len(texto), [0.0] * len(texto)
    for (c0, t0), (c1, t1) in zip(ancoras, ancoras[1:]):
        soma = sum(peso[c0:c1])
        t = t0
        for k in range(c0, c1):
            ini[k] = t
            t += (t1 - t0) * (peso[k] / soma if soma else 1 / max(1, c1 - c0))
            fim[k] = t
    return ini, fim


def gerar_voz_gemini(falas: list[dict]) -> dict:
    import requests
    chave_api = os.environ.get("GEMINI_API_KEY", "")
    if not chave_api:
        raise SystemExit("Falta GEMINI_API_KEY no .env.local da raiz.")
    CACHE.mkdir(exist_ok=True)
    s = requests.Session()
    s.headers.update({"x-goog-api-key": chave_api, "Content-Type": "application/json"})
    pend = [f for f in falas if not (CACHE / f"{chave_gemini(f)}.json").exists()]
    pend = list({chave_gemini(f): f for f in pend}.values())   # fala repetida (ex.: o flash da abertura) só gasta um pedido
    lotes = []   # por voz, na ordem do roteiro, até GEMINI_LOTE caracteres
    for voz in GEMINI_VOZES:
        fs = [f for f in pend if f["voz"].split("_")[0] == voz]
        atual = []
        for f in fs:
            if atual and (not GEMINI_JUNTAR or sum(len(texto_gemini(x["texto"])) for x in atual) + len(texto_gemini(f["texto"])) > GEMINI_LOTE or len(atual) >= 30):
                lotes.append((voz, atual))
                atual = []
            atual.append(f)
        if atual:
            lotes.append((voz, atual))
    print(f"  voz: Gemini {GEMINI_MODELO} · {len(pend)} falas novas em {len(lotes)} pedidos "
          f"({', '.join(f'{v}={GEMINI_VOZES[v]}' for v in GEMINI_VOZES)})")
    tmp = CACHE / "_lote"
    tmp.mkdir(exist_ok=True)
    for n_lote, (voz, fs) in enumerate(lotes, 1):
        textos = [texto_da_fala(f) for f in fs]
        print(f"  [lote {n_lote}/{len(lotes)}] {voz}: {len(fs)} falas, {sum(map(len, textos))} caracteres…")
        pcm, taxa = gemini_sintetizar(s, GEMINI_VOZES[voz], "\n\n".join(textos))
        bruto = tmp / f"lote{n_lote:02d}.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(taxa), "-ac", "1", "-i", "pipe:0", str(bruto)], input=pcm, check=True)
        dur = duracao(bruto)
        cortes = None
        for minimo, ruido in ((0.18, "-36dB"), (0.12, "-36dB"), (0.08, "-32dB")):
            cortes = cortes_do_lote(textos, dur, silencios(bruto, minimo, ruido))
            if cortes is not None:
                break
        if cortes is None:
            raise SystemExit(f"  lote {n_lote}: não achei as pausas entre as falas ({bruto})")
        limites = [0.0] + cortes + [dur]
        for f, txt, a, b in zip(fs, textos, limites, limites[1:]):
            h = chave_gemini(f, GEMINI_MODELO)   # o modelo que de fato falou (pode ter virado o reserva)
            mp3 = CACHE / f"{h}.mp3"
            mp3_do_lote(bruto, a, b, mp3)
            if cauda_suja(mp3):
                print(f"    ⚠ [{f['id']}] chiado no fim escapou do corte: conferir")
            d = duracao(mp3)
            leg = limpo(f["texto"])
            ini, fim = tempos_por_pausas(leg, d, silencios(mp3, 0.16))
            ps = [{"p": w["p"], "i": round(w["i"], 3), "f": round(w["f"], 3)} for w in palavras_de(list(leg), ini, fim)]
            ritmo = len(txt) / max(0.1, d)
            gravar_json(CACHE / f"{h}.json", {"texto": f["texto"], "texto_gemini": txt, "voz": f["voz"], "motor": "gemini",
                                              "voz_gemini": GEMINI_VOZES[voz], "duracao": d, "palavras": ps})
            alerta = "  ⚠ ritmo fora do normal: conferir o corte" if not (7 <= ritmo <= 24) else ""
            print(f"    [{f['id']}] {d:5.2f}s · {ritmo:4.1f} car/s · {leg[:60]}{alerta}")
    out = {}
    for f in falas:
        h = chave_gemini(f)
        if ALONGA > 1 or MIX_LIMPO:
            m = alongar_pausas(h, ALONGA)
            out[f["id"]] = {"duracao": m["duracao"], "palavras": m["palavras"], "audio": m["audio"]}
            continue
        m = ler_json(CACHE / f"{h}.json")
        out[f["id"]] = {"duracao": m["duracao"], "palavras": m["palavras"], "audio": str(CACHE / f"{h}.mp3")}
    return out


def sem_estouro(pcm: bytes, taxa: int) -> bytes:
    """O Gemini fecha a fala com um estouro de ~0,16 s (o "chiado de rádio"): uns 40 ms fortes, um silêncio ABSOLUTO de
    10-30 ms e mais ~100 ms fortes até o fim, grudado na voz. Corta pela assinatura do estouro, no áudio CRU (antes do
    mp3 e do loudnorm), e só ele sai. Mesmo corte de fabrica/voz.sem_ruido_final (11/12); a regra antiga, de cortar
    depois do último silêncio no mp3, deixava o chiado passar na Parte 8 (dono, 12/12)."""
    import array
    a = array.array("h", pcm[: len(pcm) - len(pcm) % 2])
    q = taxa // 100
    n = len(a) // q
    base = max(0, n - 35)
    r = [(sum(x * x for x in a[i * q:(i + 1) * q]) / q) ** 0.5 for i in range(base, n)]
    corte = None
    for z in range(len(r) - 3, max(-1, len(r) - 26), -1):
        if r[z] >= 5:
            continue
        depois = r[z + 1:]
        if not depois or min(depois) < 2000 or sum(depois) / len(depois) < 7000:
            continue
        z0 = z
        while z0 - 1 >= 0 and r[z0 - 1] < 5:
            z0 -= 1
        s0 = z0
        while s0 - 1 >= 0 and r[s0 - 1] > 6000 and z0 - s0 < 12:
            s0 -= 1
        if 2 <= z0 - s0 <= 12:
            corte = (base + s0) * q
            break
    if corte is None:
        return pcm
    f = int(taxa * 0.01)
    for k in range(f):
        idx = corte - f + k
        if 0 <= idx < len(a):
            a[idx] = int(a[idx] * (1 - k / f))
    return a[:corte].tobytes()


def cauda_suja(mp3) -> bool:
    """Chiado que escapou do corte: um silêncio (>= 20 ms) e depois algo forte até o fim, nos últimos 0,3 s."""
    import array
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-ar", "44100", "-"], capture_output=True).stdout
    a = array.array("h", pcm[: len(pcm) - len(pcm) % 2])
    q = 441
    n = len(a) // q
    r = [(sum(x * x for x in a[i * q:(i + 1) * q]) / q) ** 0.5 for i in range(max(0, n - 30), n)]
    if not r or r[-1] < 2000:
        return False
    return any(r[k] < 413 and r[k + 1] < 413 for k in range(len(r) - 2))


def mp3_do_lote(bruto: Path, a: float, b: float, mp3: Path) -> None:
    """Um trecho do lote cru vira o mp3 da fala: sem o estouro do Gemini, sem silêncio nas pontas, no nível do narrador."""
    taxa = 24000
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", str(bruto), "-f", "s16le", "-ac", "1",
                          "-ar", str(taxa), "-"], capture_output=True, check=True).stdout
    pcm = sem_estouro(pcm, taxa)
    corta = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(taxa), "-ac", "1", "-i", "pipe:0",
                    "-af", f"{corta},areverse,{corta},areverse,{GEMINI_FILTRO}", "-ar", "44100", "-b:a", "128k", str(mp3)],
                   input=pcm, check=True)


def sem_ruido_final(pcm: bytes, taxa: int) -> bytes:
    """O Gemini fecha toda fala com ~0,16 s de ruído (um chiado mais alto que a voz) depois de um silêncio. Corta tudo
    depois do último silêncio (>= 50 ms) quando o que sobra depois dele tem até 0,3 s, com um fade curto."""
    import array
    a = array.array("h", pcm)
    q = taxa // 100   # quadros de 10 ms
    n = len(a) // q
    nivel = []
    for i in range(n):
        bloco = a[i * q:(i + 1) * q]
        nivel.append((sum(x * x for x in bloco) / len(bloco)) ** 0.5 / 32768)
    quieto = [v < 0.0126 for v in nivel]   # -38 dB (antes do ruído às vezes sobra um resto de respiração)
    ini_busca = max(0, n - 45)
    corte, i = None, n - 1
    while i >= ini_busca:   # o último trecho de >= 50 ms em silêncio que começa nos 0,45 s finais
        if quieto[i]:
            j = i
            while j - 1 >= 0 and quieto[j - 1]:
                j -= 1
            if i - j + 1 >= 5 and i < n - 1 and n - 1 - i <= 30:   # o ruído final dura ~0,16 s; fala de verdade é maior
                corte = j + 6
                break
            i = j - 1
        else:
            i -= 1
    if corte is None:
        return pcm
    fim = min(len(a), corte * q)
    f = int(taxa * 0.02)
    for k in range(f):
        idx = fim - f + k
        if 0 <= idx < len(a):
            a[idx] = int(a[idx] * (1 - k / f))
    return a[:fim].tobytes()


def alongar_pausas(h: str, fator: float) -> dict:
    """Silêncios de dentro da fala mais longos (o Gemini fala corrido, sem respirar nas [pausas]): cada silêncio
    de 0,12 s ou mais cresce (fator - 1) vezes, até +0,9 s. Cópia {h}_p{fator}.mp3 ao lado do cache; as palavras
    andam junto para a legenda continuar casada."""
    meta = ler_json(CACHE / f"{h}.json")
    dest = CACHE / f"{h}_e{fator:g}.mp3"   # _e = mp3 já sem o estouro (12/12); _r = regra antiga
    dj = dest.with_suffix(".json")
    if dj.exists() and dest.exists():
        return ler_json(dj)
    mp3, d, taxa = CACHE / f"{h}.mp3", meta["duracao"], 44100
    ps = meta["palavras"]
    def depois_de_pontuacao(a, b):   # o silêncio cai entre duas palavras e a de antes termina em pontuação
        m = (a + b) / 2
        return any(p0["f"] - 0.15 <= m <= p1["i"] + 0.15 and re.search(r"[.,!?…:;]$", p0["p"]) for p0, p1 in zip(ps, ps[1:]))
    extras = [(a, b, min(0.7, (b - a) * (fator - 1) + 0.05)) for a, b in silencios(mp3, 0.2)
              if 0.05 < a and b < d - 0.05 and depois_de_pontuacao(a, b)] if fator > 1 else []
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-ar", str(taxa), "-"],
                         capture_output=True, check=True).stdout
    out, pos = bytearray(), 0
    for a, b, e in extras:
        meio = int((a + b) / 2 * taxa) * 2
        out += pcm[pos:meio] + bytes(int(e * taxa) * 2)
        pos = meio
    out += pcm[pos:]
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(taxa), "-ac", "1", "-i", "pipe:0", "-b:a", "128k", str(dest)],
                   input=bytes(out), check=True)
    mover = lambda t: t + sum(e for a, b, e in extras if (a + b) / 2 < t)
    dur = duracao(dest)
    res = {"duracao": dur, "audio": str(dest), "extra": round(sum(e for *_, e in extras), 2),
           "palavras": [{**w, "i": round(min(mover(w["i"]), dur - 0.05), 3), "f": round(min(mover(w["f"]), dur), 3)} for w in meta["palavras"]]}
    gravar_json(dj, res)
    return res


def duracao(arq: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                       capture_output=True, text=True)
    return round(float(r.stdout.strip()), 3)


def envelope(audio: str | None, k: float = 1.0) -> list[float]:
    """Volume da fala quadro a quadro (0..1, FPS por segundo): a boca dos colonos abre pelo som de verdade."""
    if not audio or not Path(audio).exists():
        return []
    cache = Path(audio).with_suffix(".vol.json")
    if cache.exists():
        return ler_json(cache)
    import array
    taxa = FPS * 200
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(audio), "-ac", "1", "-ar", str(taxa), "-f", "s16le", "-"], capture_output=True)
    a = array.array("h", r.stdout)
    rms = [(sum(x * x for x in a[i:i + 200]) / 200) ** 0.5 for i in range(0, len(a) - 199, 200)]
    ref = sorted(rms)[int(len(rms) * 0.95)] if rms else 1
    vol = [round(min(1.0, v / (ref or 1)), 2) for v in rms]
    if k != 1.0:
        vol = [vol[min(len(vol) - 1, int(i * k))] for i in range(int(len(vol) / k))]
    gravar_json(cache, vol)
    return vol


# ------------------------------------------------------------------ linha do tempo
def linha_do_tempo(rot: dict, falas: list[dict], vozes: dict) -> dict:
    # abertura v2 (estudo de retenção de 16/12): metade do público saía antes dos 30 s. O vídeo começa já com imagem e
    # voz (sem o 1,3 s de silêncio) e o primeiro minuto não tem pausa longa entre as falas.
    v2 = bool(rot.get("abertura_v2"))
    t = ABERTURA_V2 if v2 else ABERTURA * (1.6 if rot.get("ritmo") == "tenso" else 1)
    cenas, capitulos = [], []
    for i, f in enumerate(falas):
        v = vozes[f["id"]]
        k = f.get("tempo", 1.0)
        if f["primeira_do_bloco"]:
            capitulos.append({"t": round(t, 2), "nome": f"{f['relogio']} — {f['bloco_nome']}" if f["relogio"] else f["bloco_nome"]})
        ini = t
        fim_voz = ini + v["duracao"] / k
        pausa = max(f["pausa"], 1.5) if i + 1 < len(falas) and falas[i + 1].get("revela") else f["pausa"]
        if v2 and ini < PRIMEIRO_MINUTO:
            pausa = min(pausa, PAUSA_MAX_V2)
        fim = fim_voz + pausa
        cenas.append({**{q: f[q] for q in ("id", "ref", "bloco", "cena", "p", "relogio", "hud", "voz", "radio", "intercom", "mix", "sons", "tom", "cam", "revela")},
                      "tempo": k,
                      "texto": f["legenda"], "inicio": round(ini, 3), "fim_voz": round(fim_voz, 3), "fim": round(fim, 3),
                      "palavras": [{"p": w["p"], "i": round(ini + w["i"] / k, 3), "f": round(ini + w["f"] / k, 3)} for w in v["palavras"]],
                      "audio": v["audio"], **({"vol": envelope(v["audio"], k)} if (f.get("voz") or "narrador").split("_")[0] != "narrador" else {})})
        t = fim
    # cenas seguidas com o mesmo cenário viram um "plano" contínuo (a animação não recomeça a cada frase)
    for i, c in enumerate(cenas):
        c["plano_ini"] = cenas[i - 1]["plano_ini"] if i and cenas[i - 1]["cena"] == c["cena"] else c["inicio"]
    for i in range(len(cenas) - 1, -1, -1):
        c = cenas[i]
        c["plano_fim"] = cenas[i + 1]["plano_fim"] if i + 1 < len(cenas) and cenas[i + 1]["cena"] == c["cena"] else c["fim"]
    total = t + FIM
    cenas[-1]["fim"] = cenas[-1]["plano_fim"] = round(total, 3)
    return {"parte": rot["parte"], "titulo": rot["titulo"], "fps": FPS, "duracao": round(total, 3), "ritmo": rot.get("ritmo", ""), "abertura_v2": bool(rot.get("abertura_v2")),
            "cenas": cenas, "capitulos": capitulos, "sfx": efeitos(cenas) + transicoes(cenas), "ambiente": ambientes(cenas),
            "musica": trilha(cenas, total), "festa": festa_radio(rot, cenas)}


def festa_radio(rot: dict, cenas: list[dict]) -> list[dict]:
    """Trechos em que o rádio está ligado na festa da colônia: [{de, em, ate, ate_em, vol}] → [{t, dur, vol}].
    em/ate_em = fração da fala (0 = início, 1 = fim da voz)."""
    por = {c["id"]: c for c in cenas}
    pos = lambda c, u: c["inicio"] + (c["fim_voz"] - c["inicio"]) * u if u <= 1 else c["fim"]
    out = []
    for z in rot.get("festa_radio", []):
        a, b = por.get(z["de"]), por.get(z["ate"])
        if a and b:
            t0, t1 = pos(a, z.get("em", 0)), pos(b, z.get("ate_em", 1))
            out.append({"t": round(t0, 3), "dur": round(t1 - t0, 3), "vol": z.get("vol", 0.6)})
    return out


def trecho_festa(d: Path, dur: float, vol: float) -> Path:
    """A festa ouvida pelo rádio do traje: a trilha do vídeo "Obrigado, colonos!", conversa de muita gente, risadas,
    copos batendo; tudo pelo filtro do rádio, com um fio de estática por baixo."""
    arq = d / f"festa_{dur:.2f}_{vol:.2f}.wav"
    if arq.exists():
        return arq
    sys.path.insert(0, str(RAIZ / "fabrica"))
    import musica_festa
    musica = d / f"_festa_musica_{dur:.2f}.wav"
    musica_festa.gerar(musica, dur + 1.0)
    D = dur + 1.0
    grafo = (f"[0]volume=0.8[m];"
             f"anoisesrc=seed=5:color=pink:amplitude=0.7:d={D}[c];[c]bandpass=f=750:t=h:w=900,"
             f"volume='0.35+0.15*sin(t*2.3)*sin(t*0.7)+0.1*sin(t*5.1)':eval=frame[conversa];"
             f"anoisesrc=seed=9:color=pink:amplitude=0.8:d={D}[r];[r]bandpass=f=1100:t=h:w=700,tremolo=f=7:d=0.9,"
             f"volume='0.7*pow(max(0\\,sin(t*0.83)*sin(t*1.91+1)),6)':eval=frame[risos];"
             f"aevalsrc='0.35*sin(2*PI*3520*t)*exp(-30*mod(t\\,2.9))+0.25*sin(2*PI*4180*t)*exp(-34*mod(t+1.3\\,3.7))"
             f"+0.2*sin(2*PI*3950*t)*exp(-38*mod(t+0.6\\,5.3))':s=44100:d={D}[copos];"
             f"anoisesrc=seed=3:color=white:amplitude=0.12:d={D}[e];[e]bandpass=f=2400:t=h:w=2200[est];"
             f"[m][conversa][risos][copos]amix=4:normalize=0,highpass=f=320,lowpass=f=3100,acrusher=bits=10:mix=0.2[radio];"
             f"[radio][est]amix=2:normalize=0,volume={vol * 3:.2f},afade=t=in:d=0.35,afade=t=out:st={dur - 0.3:.2f}:d=0.3,"
             f"aformat=sample_rates=44100:channel_layouts=stereo[o]")
    ff("-i", musica, "-filter_complex", grafo, "-map", "[o]", "-t", dur, arq)
    musica.unlink(missing_ok=True)
    return arq


def efeitos(cenas: list[dict]) -> list[dict]:
    """Os sons agendados em cada fala ("sons"). 'pulsos417' vira 4 + 1 + 7 pulsos de rádio; 'assobio' dura até a
    fala indicada em 'ate'; os repetidos ('cada') seguem até 'vezes' ou até a fala de 'ate'."""
    por_ref = {c["ref"]: c for c in cenas}
    sfx = []
    for c in cenas:
        if c.get("revela"):
            sfx.append({"tipo": "subida", "t": round(max(0.0, c["inicio"] - 2.9), 3), "vol": 0.8})
            sfx.append({"tipo": "impacto", "t": round(c["inicio"] - 0.04, 3), "vol": 0.55})
        for s in c.get("sons", []):
            base = c["fim_voz"] if s.get("de") == "fim" else c["inicio"]
            if "kf" in s:     # numa fração da cena (a mesma que a animação usa: kf = 0 no início, 1 no fim)
                base = c["inicio"] + (c["fim"] - c["inicio"]) * s["kf"]
            if s.get("na"):   # no começo de uma palavra da fala
                w = next((w for w in c.get("palavras", []) if re.sub(r"[^\wà-ú]", "", w["p"].lower()).startswith(s["na"].lower())), None)
                base = w["i"] if w else base
            t0 = max(0.0, base + s.get("t", 0.0))
            vol = s.get("vol", 1.0)
            ate = por_ref[s["ate"]]["inicio"] if s.get("ate") else None
            if s["s"] == "assobio":
                sfx.append({"tipo": "assobio", "t": round(t0, 3), "dur": round((ate or t0 + 4) - t0, 3), "vol": vol})
                continue
            tempos = [t0]
            if s.get("cada"):
                n = s.get("vezes") or 999
                while len(tempos) < n and (ate is None or tempos[-1] + s["cada"] < ate):
                    tempos.append(tempos[-1] + s["cada"])
            for tt in tempos:
                if s["s"] in ("pulsos417", "batidas417"):   # 4 + 1 + 7: pulsos de rádio ou batidas no metal
                    k, tipo, passo, vao = tt, *(("pulso", 0.17, 0.55) if s["s"] == "pulsos417" else ("metal", 0.32, 0.9))
                    for grupo in (4, 1, 7):
                        for _ in range(grupo):
                            sfx.append({"tipo": tipo, "t": round(k, 3), "vol": vol}); k += passo
                        k += vao
                else:
                    sfx.append({"tipo": s["s"], "t": round(tt, 3), "vol": vol})
    return sfx


CAVERNA_ALIEN = {"poco", "escada", "degrau", "caderno", "lago", "claraboia", "semente", "ligados", "fita", "pedras", "tubo", "escuro"}


def transicoes(cenas: list[dict]) -> list[dict]:
    """Whoosh curto chegando em cada troca de cenário; impacto grave no começo de cada bloco (capítulo)."""
    out = []
    for i, c in enumerate(cenas[1:], 1):
        if c["bloco"] != cenas[i - 1]["bloco"]:
            out.append({"tipo": "impacto", "t": round(c["inicio"] - 0.05, 3), "vol": 0.8})
        elif c["cena"] != cenas[i - 1]["cena"] and not MIX_LIMPO:
            out.append({"tipo": "whoosh", "t": round(max(0, c["inicio"] - 0.5), 3), "vol": 0.55})
    return out


TENSAO = {"urgent", "tense", "scared", "breathless", "shaky", "panicked", "alarmed", "shouting", "firm", "serious"}
CALMA = {"calm", "quietly", "softly", "tired", "warm", "gentle", "chuckles", "relieved", "hopeful", "sighs"}
MISTERIO = {"uneasy", "whispers", "mysterious", "hushed", "nervous"}
CENA_MISTERIO = {"pulsos", "estatica", "chao", "marcas", "planeta", "mapa", "tubo", "jardim", "anel", "desenho", "tampa",
                 "escuro", "lago", "claraboia", "degrau", "borda", "trajeVazio", "caderno"}


def humor(cs: list[dict]) -> str:
    conta = {"tensao": 0, "calma": 0, "misterio": 0}
    for c in cs:
        for m in c.get("tom", []):
            m = m.lower().split()[0]
            conta["tensao"] += m in TENSAO
            conta["calma"] += m in CALMA
            conta["misterio"] += m in MISTERIO
        conta["misterio"] += 2 * (c["cena"] in CENA_MISTERIO)
    return max(conta, key=lambda k: (conta[k], k == "misterio")) if any(conta.values()) else "calma"


def trilha(cenas: list[dict], total: float) -> list[dict]:
    """Trilha de fundo por clima (tensão, calma, mistério): um trecho por sequência de cenários com o mesmo clima,
    que atravessa os cortes sem recomeçar; entre climas, cruza em 2 s."""
    planos = []
    for c in cenas:
        if planos and planos[-1]["ini"] == c["plano_ini"]:
            planos[-1]["cs"].append(c)
        else:
            planos.append({"ini": c["plano_ini"], "fim": c["plano_fim"], "cs": [c]})
    out = []
    for pl in planos:
        h = "silencio" if pl["cs"][0]["cena"] == "pergunta" else humor(pl["cs"])
        for c in pl["cs"]:
            c["clima"] = h   # a imagem usa o mesmo clima da trilha (cor, vinheta)
        if out and out[-1]["humor"] == h:
            out[-1]["fim"] = pl["fim"]
        else:
            out.append({"humor": h, "ini": pl["ini"], "fim": pl["fim"]})
    out[-1]["fim"] = total
    return [{"tipo": s["humor"], "t": round(max(0.0, s["ini"] - 1.0), 3), "dur": round(s["fim"] - s["ini"] + 2.0, 3)}
            for s in out if s["humor"] != "silencio"]


def ambientes(cenas: list[dict]) -> list[dict]:
    """Um trecho de ambiente por plano (cenário contínuo), com o tipo e o volume do cenário."""
    out, vistos = [], set()
    for c in cenas:
        if c["plano_ini"] in vistos:
            continue
        vistos.add(c["plano_ini"])
        tipo, vol = c["p"].get("_amb") or AMBIENTE.get(c["cena"], ("vento", 0.4))   # "_amb": a mesma cena pode ser fora ou dentro (ex.: cabine)
        if c["cena"] == "acampamento":
            vol = 0.35 + 0.65 * c["p"].get("tempestade", 0.5)
        out.append({"tipo": tipo, "t": c["plano_ini"], "dur": round(c["plano_fim"] - c["plano_ini"], 3), "vol": vol})
        camadas = list(AMBIENTE2.get(c["cena"], []))
        if c["cena"] in DENTRO_TRAJE and not MIX_LIMPO:
            camadas.append(("suporte", 1.5))
        if MIX_LIMPO:   # a respiração vira um fundo baixo, não um chiado que sobe quando a voz para
            camadas = [(t2, v2 * 0.3 if t2 == "gelo" else v2) for t2, v2 in camadas if t2 not in ("respira", "areia", "suporte")]
        if ALIEN:
            embaixo = c["cena"] in CAVERNA_ALIEN or (c["cena"] == "dupla" and c["p"].get("caverna"))
            camadas.append(("alien", 1.0 if embaixo else 0.45))
        for t2, v2 in camadas:   # camadas extras (passos, areia, ventilação do traje...)
            out.append({"tipo": t2, "t": c["plano_ini"], "dur": round(c["plano_fim"] - c["plano_ini"], 3), "vol": v2})
    return out


# ------------------------------------------------------------------ roteiro.md (para ler e aprovar)
def escrever_md(n: int, rot: dict, lt: dict) -> Path:
    c = rot["campos"]
    linhas = [f"# Expedição Norte · Parte {n}: {rot['titulo']}", "",
              f"Você é o **{rot['voce']}** (o nome só aparece pelo rádio). Parceiro: **{rot['parceiro']}**. "
              f"Duração {'estimada' if not lt['cenas'][0].get('audio') else 'real'}: **{mmss(lt['duracao'])}**.", "",
              "Voz: narrador intenso (eleven_v3, emoção entre [colchetes]); a Vega e o Batata pelo rádio. "
              "Os sons são ditos uma vez e depois agem sozinhos, nas pausas.", "",
              "## Campos do molde", "",
              f"- **Relógio-motivo:** {c['relogio_motivo']}", f"- **Plantado no início:** {c['plantado']}",
              f"- **Anomalia:** {c['anomalia']}", "- **Fatos reais:** " + "; ".join(c["fatos_reais"]),
              "- **Loops abertos:** " + "; ".join(c["loops"]), f"- **Cruzamento com os Shorts:** {c['cruzamento']}",
              f"- **Twist:** {c['twist']}", f"- **Pergunta final:** {c['pergunta']}", ""]
    ten = c.get("tensao")
    if ten:   # blueprint de tensão (formato/blueprint.json)
        linhas += ["## Blueprint de tensão", "",
                   f"- **Gancho paradoxal:** {ten.get('gancho_paradoxo', '')}",
                   f"- **Contador de realidade:** {(ten.get('contador') or {}).get('objeto', '')} → mede {(ten.get('contador') or {}).get('mede', '')}",
                   *[f"- **Alívio:** {x.get('vitoria', '')} → **custo:** {x.get('custo', '')}" for x in ten.get("alivios", [])],
                   f"- **Regra do mundo:** {(ten.get('regra_do_mundo') or {}).get('teste', '')} → {(ten.get('regra_do_mundo') or {}).get('descoberta', '')} ({(ten.get('regra_do_mundo') or {}).get('escala', '')})",
                   f"- **Dilema:** A) {((ten.get('dilema') or {}).get('a') or {}).get('acao', '')}, perde {((ten.get('dilema') or {}).get('a') or {}).get('perda', '')} · "
                   f"B) {((ten.get('dilema') or {}).get('b') or {}).get('acao', '')}, risco {((ten.get('dilema') or {}).get('b') or {}).get('risco', '')}", ""]
    linhas += ["## Roteiro", ""]
    bloco = None
    falas = {f["id"]: f for f in falas_planas(rot)}
    for cena in lt["cenas"]:
        if cena["bloco"] != bloco:
            bloco = cena["bloco"]
            b = next(x for x in rot["blocos"] if x["id"] == bloco)
            pct = 100 * cena["inicio"] / lt["duracao"]
            linhas += ["", f"### {mmss(cena['inicio'])} ({pct:.0f}%) · {b['nome']}", ""]
        visual = f"[{cena['cena']}" + (f" · {', '.join(f'{k}={v}' for k, v in cena['p'].items())}" if cena["p"] else "") + "]"
        quem = "" if cena["voz"] in ("narrador", "callum") else f" **({cena['voz'].split('_')[0].upper()}{', rádio' if cena['radio'] else ', intercom' if cena.get('intercom') else ''})**"
        sons = ", ".join(s["s"] for s in cena.get("sons", []))
        linhas.append(f"- `{mmss(cena['inicio'])}` {visual} {cena['relogio']}{quem} — {falas[cena['id']]['texto']}"
                      + (f" 🔊 {sons}" if sons else "") + "  ")
        linhas.append(f"  **{cena['texto'].upper()}**")
    planos, alertas = [], []   # imagem "parada" = mesmo cenário com os mesmos parâmetros (troca de fase conta como imagem nova)
    for cena in lt["cenas"]:
        chave_img = (cena["cena"], json.dumps({k: v for k, v in cena["p"].items() if k not in ("contagem", "timer", "luz", "pct")}, sort_keys=True))
        if planos and planos[-1][3] == chave_img and planos[-1][1] == cena["inicio"]:
            planos[-1][1] = cena["fim"]
        else:
            planos.append([cena["inicio"], cena["fim"], cena["cena"], chave_img])
    for ini, fim, nome, _ in planos:
        if fim - ini > 15 and nome != "pergunta":
            alertas.append(f"- ⚠ `{mmss(ini)}` cenário **{nome}** fica {fim - ini:.0f}s na tela: troque de cenário ou mostre o que a fala diz (máx. ~15 s)")
    lim = 6 if rot.get("abertura_v2") else 9   # abertura v2: no primeiro minuto, fala de até ~6 s
    for cena in lt["cenas"]:
        if cena["inicio"] < 60 and cena["fim"] - cena["inicio"] > lim:
            alertas.append(f"- ⚠ `{mmss(cena['inicio'])}` fala de {cena['fim'] - cena['inicio']:.0f}s no primeiro minuto: quebre em frases curtas")
    linhas += ["", "## Ritmo (retenção)", "", "Câmera automática: cada fala vira tomadas de 2–4 s; regra: nenhum cenário parado mais de ~15 s, "
               "e no primeiro minuto nenhuma fala acima de ~9 s.", ""] + (alertas or ["- ✔ sem alertas"])
    linhas += ["", "## Checklist", ""] + [f"- [x] {x}" for x in rot.get("checklist", [])]
    arq = pasta_parte(n) / "roteiro.md"
    arq.write_text("\n".join(linhas) + "\n", encoding="utf-8")
    return arq


# ------------------------------------------------------------------ filmagem (Chrome/Edge headless, quadro a quadro)
class _Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def servidor():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_Quieto, directory=str(MOTOR)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/render.html"


async def _abrir(pw):
    for canal in ("chrome", "msedge", None):
        try:
            return await (pw.chromium.launch(channel=canal, headless=True) if canal else pw.chromium.launch(headless=True))
        except Exception:
            continue
    raise SystemExit("Nenhum navegador (Chrome/Edge) encontrado.")


async def _aba(browser, url, lt):
    pg = await browser.new_page(viewport={"width": LARGURA, "height": ALTURA}, device_scale_factor=1)
    erros = []
    pg.on("pageerror", lambda e: erros.append(str(e)))
    await pg.goto(url)
    await pg.wait_for_function("window.pronto === true")
    await pg.evaluate("lt => carregar(lt)", lt)
    if erros:
        raise RuntimeError("erro no longo.js: " + erros[0])
    return pg


async def _filmar(n: int, abas: int) -> None:
    from playwright.async_api import async_playwright
    saida = pasta_saida(n)
    lt = ler_json(saida / "linha_do_tempo.json")
    quadros = saida / "quadros"
    shutil.rmtree(quadros, ignore_errors=True)
    quadros.mkdir()
    total = math.ceil(lt["duracao"] * FPS)
    srv, url = servidor()
    try:
        async with async_playwright() as pw:
            b = await _abrir(pw)
            pgs = [await _aba(b, url, lt) for _ in range(abas)]
            tms = await pgs[0].evaluate("() => LT.cenas.map((c) => c.tomadas.map((s) => [+s.ini.toFixed(2), +s.fim.toFixed(2), s.nome]))")
            lt["tomadas"] = tms
            gravar_json(saida / "linha_do_tempo.json", lt)
            durs = [b_ - a_ for cena in tms for a_, b_, _ in cena]
            print(f"  {len(durs)} tomadas · média {sum(durs) / len(durs):.1f}s · maior {max(durs):.1f}s")
            feitos, t0, faixa = 0, time.time(), math.ceil(total / abas)

            async def trabalhar(pg, de, ate):
                nonlocal feitos
                for i in range(de, ate, 6):
                    urls = await pg.evaluate("([a,b]) => { const r=[]; for (let i=a;i<b;i++) r.push(quadro(i)); return r; }", [i, min(i + 6, ate)])
                    for k, u in enumerate(urls):
                        (quadros / f"{i + k:06d}.jpg").write_bytes(base64.b64decode(u.split(",", 1)[1]))
                    antes = feitos * 20 // total
                    feitos += len(urls)
                    if feitos * 20 // total > antes:
                        el = time.time() - t0
                        print(f"  {feitos}/{total} quadros · {feitos / el:.0f} q/s · faltam ~{(total - feitos) / max(1, feitos / el):.0f}s")
            await asyncio.gather(*(trabalhar(pg, j * faixa, min(total, (j + 1) * faixa)) for j, pg in enumerate(pgs)))
            await b.close()
    finally:
        srv.shutdown()


async def _thumb(n: int, t: float, frase: str) -> Path:
    from playwright.async_api import async_playwright
    saida = pasta_saida(n)
    lt = ler_json(saida / "linha_do_tempo.json")
    srv, url = servidor()
    try:
        async with async_playwright() as pw:
            b = await _abrir(pw)
            pg = await _aba(b, url, lt)
            u = await pg.evaluate("([t, n, f]) => thumb(t, n, f)", [t, n, frase])
            await b.close()
    finally:
        srv.shutdown()
    png = saida / "thumb_1920.png"
    png.write_bytes(base64.b64decode(u.split(",", 1)[1]))
    final = saida / f"thumb_parte{n:02d}.jpg"   # 1280x720 e < 2 MB (limite do YouTube)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(png), "-vf", "scale=1280:720:flags=neighbor", "-q:v", "3", str(final)], check=True)
    return final


async def _previa(n: int, tempos: list[float]) -> list[Path]:
    from playwright.async_api import async_playwright
    saida = pasta_saida(n)
    lt = ler_json(saida / "linha_do_tempo.json")
    srv, url = servidor()
    out = []
    try:
        async with async_playwright() as pw:
            b = await _abrir(pw)
            pg = await _aba(b, url, lt)
            for t in tempos:
                u = await pg.evaluate("t => (desenhar(t), document.getElementById('tela').toDataURL('image/png'))", t)
                d = saida / f"previa_{t:07.2f}s.png"
                d.write_bytes(base64.b64decode(u.split(",", 1)[1]))
                out.append(d)
            await b.close()
    finally:
        srv.shutdown()
    return out


# ------------------------------------------------------------------ som
# efeitos curtos sintetizados (sem banco de sons); fórmulas do aevalsrc com t em segundos
SFX = {
    "tic": ("aevalsrc=0.9*sin(2*PI*3100*t)*exp(-90*t)+0.5*sin(2*PI*5200*t)*exp(-140*t):s=44100:d=0.18",
            "aecho=0.7:0.6:70|160:0.35|0.2,lowpass=f=4200"),
    "pulso": ("aevalsrc=0.45*sin(2*PI*1050*t)*lt(t\\,0.1)+0.05*(random(0)-0.5):s=44100:d=0.14", "highpass=f=400,lowpass=f=2800"),
    "bipe": ("aevalsrc=0.35*sin(2*PI*1760*t)*lt(t\\,0.11):s=44100:d=0.14", "afade=t=out:st=0.09:d=0.05"),
    "alarme": ("aevalsrc=0.32*sin(2*PI*if(lt(t\\,0.2)\\,1400\\,1050)*t)*lt(t\\,0.4):s=44100:d=0.45", "afade=t=out:st=0.36:d=0.08"),
    "corte": ("anoisesrc=color=white:amplitude=0.6:d=0.7", "highpass=f=900,afade=t=out:st=0.05:d=0.6"),
    "ziper": ("anoisesrc=color=white:amplitude=0.5:d=1.0", "highpass=f=1800,tremolo=f=38:d=0.9,afade=t=in:d=0.05,afade=t=out:st=0.7:d=0.3"),
    "clique": ("aevalsrc=0.7*sin(2*PI*2100*t)*exp(-220*t):s=44100:d=0.06", "anull"),
    "fita": ("anoisesrc=color=pink:amplitude=1.0:d=0.55", "volume=2.5,bandpass=f=3200:t=h:w=2500,tremolo=f=55:d=0.8,afade=t=out:st=0.3:d=0.25"),
    "batida": ("aevalsrc=0.9*sin(2*PI*85*t)*exp(-22*t)+0.25*(random(0)-0.5)*exp(-40*t):s=44100:d=0.3", "lowpass=f=900"),
    # pedrinha batendo na rocha: estalo agudo + dois quiques menores, com o eco comprido da chaminé (dono 12/12)
    "pedra": ("aevalsrc=0.8*sin(2*PI*2600*t)*exp(-60*t)+0.5*sin(2*PI*3900*t)*exp(-80*t)+0.45*(random(0)-0.5)*exp(-90*t)"
              "+gte(t\\,0.09)*0.4*sin(2*PI*3100*(t-0.09))*exp(-70*(t-0.09))+gte(t\\,0.09)*0.2*(random(0)-0.5)*exp(-110*(t-0.09))"
              "+gte(t\\,0.16)*0.2*sin(2*PI*3400*(t-0.16))*exp(-80*(t-0.16)):s=44100:d=2.2",
              "highpass=f=450,aecho=0.8:0.75:230|520|990:0.5|0.34|0.2,afade=t=out:st=1.7:d=0.5"),
    "gota": ("aevalsrc=0.5*sin(2*PI*(1500-2600*t)*t)*exp(-28*t):s=44100:d=0.22", "aecho=0.6:0.4:40:0.25"),
    "whoosh": ("anoisesrc=color=pink:amplitude=0.8:d=0.75", "bandpass=f=1400:t=h:w=2200,"
               "volume='if(lt(t\\,0.5)\\,pow(t/0.5\\,3)\\,exp(-(t-0.5)*16))':eval=frame,volume=1.6"),
    "impacto": ("aevalsrc=0.95*sin(2*PI*(62-30*t)*t)*exp(-2.6*t)+0.3*(random(0)-0.5)*exp(-14*t):s=44100:d=2.6",
                "lowpass=f=260,aecho=0.8:0.5:90|170:0.3|0.18"),
    "metal": ("aevalsrc=0.5*sin(2*PI*310*t)*exp(-5*t)+0.35*sin(2*PI*787*t)*exp(-7*t)+0.2*sin(2*PI*1453*t)*exp(-11*t):s=44100:d=1.6",
              "aecho=0.7:0.5:60:0.3"),
    "subida": ("aevalsrc=0.22*sin(2*PI*(90*t+14*t*t*t))*pow(t/2.9\\,2)+0.3*(random(0)-0.5)*pow(t/2.9\\,4):s=44100:d=2.9",
               "highpass=f=120,lowpass=f=5000,aecho=0.8:0.6:80|140:0.35|0.2,afade=t=out:st=2.8:d=0.1"),
    # ronco grave que corre debaixo da areia (a coisa que segue as pegadas)
    "ronco": ("aevalsrc=0.5*sin(2*PI*38*t)+0.35*sin(2*PI*57*t)+0.9*(random(0)-0.5):s=44100:d=2.8",
              "lowpass=f=150,volume=1.4,tremolo=f=9:d=0.5,afade=t=in:d=0.5,afade=t=out:st=1.8:d=1.0"),
    # Parte 9: o pássaro-lira e o que ele imita, a festa desligando, o lápis, a areia, a coisa no fundo
    "passaro": ("aevalsrc=0.4*sin(2*PI*2700*t+7*sin(2*PI*13*t))*pow(sin(PI*mod(t\\,0.3)/0.3)\\,2)*lt(t\\,1.2)"
                "+0.35*sin(2*PI*(3600-1500*mod(t\\,0.11)/0.11)*t)*gte(t\\,1.25)*lt(t\\,1.9)"
                "+0.3*sin(2*PI*2200*t+3*sin(2*PI*40*t))*pow(sin(PI*mod(t\\,0.5)/0.5)\\,4)*gte(t\\,1.95):s=44100:d=2.6",
                "highpass=f=1200,volume=3,aecho=0.7:0.5:120|260:0.25|0.12,afade=t=out:st=2.3:d=0.3"),
    "motosserra": ("aevalsrc=0.3*(sin(2*PI*(95*t+40*t*t))+0.5*sin(4*PI*(95*t+40*t*t))+0.33*sin(6*PI*(95*t+40*t*t))+0.25*sin(8*PI*(95*t+40*t*t)))"
                   "+0.25*(random(0)-0.5):s=44100:d=1.6", "highpass=f=180,lowpass=f=4200,tremolo=f=26:d=0.35,afade=t=in:d=0.08,afade=t=out:st=1.2:d=0.4"),
    "alarme_carro": ("aevalsrc=0.3*sin(2*PI*1150*t+60*sin(2*PI*3*t)):s=44100:d=1.7", "afade=t=in:d=0.03,afade=t=out:st=1.4:d=0.3"),
    "camera": ("aevalsrc=0.8*sin(2*PI*2400*t)*exp(-150*t)+0.3*(random(0)-0.5)*exp(-120*t)+gte(t\\,0.09)*0.6*sin(2*PI*1800*(t-0.09))*exp(-160*(t-0.09))"
               "+0.12*(random(0)-0.5)*gte(t\\,0.14)*lt(t\\,0.5):s=44100:d=0.6", "highpass=f=500,lowpass=f=7000"),
    "desliga": ("aevalsrc=0.35*sin(2*PI*(520*t-230*t*t))*(1-t/1.1)+0.5*sin(2*PI*70*t)*exp(-12*t):s=44100:d=1.1", "lowpass=f=2600,afade=t=out:st=0.8:d=0.3"),
    "lapis": ("anoisesrc=color=white:amplitude=0.6:d=0.45", "bandpass=f=3600:t=h:w=2400,volume=2,tremolo=f=34:d=0.7,afade=t=in:d=0.03,afade=t=out:st=0.25:d=0.2"),
    "areiao": ("anoisesrc=color=brown:amplitude=0.95:d=1.6", "lowpass=f=1600,volume=2,afade=t=in:d=0.03,afade=t=out:st=0.25:d=1.3"),
    "rugido": ("aevalsrc=0.5*sin(2*PI*29*t+3*sin(2*PI*0.7*t))+0.4*sin(2*PI*43*t+2*sin(2*PI*1.1*t))+0.6*(random(0)-0.5):s=44100:d=3.6",
               "lowpass=f=230,volume=1.6,tremolo=f=5:d=0.4,aecho=0.8:0.7:400|900:0.4|0.25,afade=t=in:d=0.6,afade=t=out:st=2.4:d=1.2"),
    "placas": ("aevalsrc=0.4*sin(2*PI*150*t+5*sin(2*PI*23*t))*(0.5+0.5*sin(2*PI*31*t))+0.15*(random(0)-0.5):s=44100:d=1.3",
               "lowpass=f=1500,afade=t=in:d=0.1,afade=t=out:st=0.9:d=0.4"),
    "estatica": ("anoisesrc=color=white:amplitude=0.5:d=1.2", "bandpass=f=2200:t=h:w=2400,volume='0.6*(0.5+0.5*abs(sin(t*23)))*min(1,(1.2-t)*4)':eval=frame"),   # rajada curta de chiado de rádio
    "toc": ("aevalsrc=0.6*sin(2*PI*420*t)*exp(-60*t)+0.3*(random(0)-0.5)*exp(-80*t):s=44100:d=0.15", "lowpass=f=2500"),
    "ping": ("aevalsrc=0.4*sin(2*PI*1320*t)*exp(-3*t):s=44100:d=1.6", "volume=2.5,aecho=0.8:0.6:300|650:0.35|0.2"),
    "estalo": ("anoisesrc=color=white:amplitude=0.5:d=0.3", "highpass=f=1500,afade=t=out:st=0.05:d=0.25"),
    "passo_areia": ("anoisesrc=color=brown:amplitude=0.9:d=0.3", "lowpass=f=900,highpass=f=120,volume='exp(-16*t)':eval=frame,volume=1.6"),
    "engole": ("aevalsrc=0.8*sin(2*PI*(170-110*t)*t)*exp(-4*t)+0.3*(random(0)-0.5)*exp(-6*t):s=44100:d=0.9", "lowpass=f=600"),
    "motor": ("aevalsrc=0.22*sin(2*PI*(170+50*t)*t)+0.12*sin(2*PI*(340+100*t)*t)+0.18*(random(0)-0.5):s=44100:d=4.5",
              "lowpass=f=1400,afade=t=in:d=0.8,afade=t=out:st=3.2:d=1.3"),
}
# ambientes (camas longas); {d} = duração
AMB = {
    "vento": "anoisesrc=color=brown:amplitude=0.6:d={d}[a];anoisesrc=color=pink:amplitude=0.4:d={d}[b];"
             "[a]lowpass=f=520,volume='0.45+0.35*sin(t*0.53)*sin(t*0.21)':eval=frame[a2];"
             "[b]bandpass=f=1300:t=h:w=500,volume='0.5*pow(max(0\\,sin(t*0.23)*sin(t*0.61+1))\\,2)':eval=frame[b2];[a2][b2]amix=2:normalize=0",
    "tempestade": "anoisesrc=color=pink:amplitude=0.6:d={d}[a];[a]bandpass=f=700:t=h:w=900,volume='1.4+1.1*abs(sin(t*0.9)*sin(t*0.37))':eval=frame",
    "barraca": "anoisesrc=color=brown:amplitude=0.5:d={d}[a];sine=f=118:d={d}[b];[a]lowpass=f=230,volume='0.35+0.2*abs(sin(t*0.8))':eval=frame[a2];"
               "[b]volume=0.035[b2];[a2][b2]amix=2:normalize=0",
    "estatica": "anoisesrc=color=white:amplitude=0.4:d={d}[a];[a]bandpass=f=2400:t=h:w=2600,volume='0.5+0.25*abs(sin(t*7.3)*sin(t*3.1))':eval=frame",
    "espaco": "sine=f=41:d={d}[a];sine=f=61.5:d={d}[b];anoisesrc=color=brown:amplitude=0.4:d={d}[c];[c]lowpass=f=300,volume=0.35[c2];"
              "[a][b][c2]amix=3:normalize=0,volume='0.5*(0.7+0.3*sin(t*0.4))':eval=frame",
    # ventilação do suporte de vida dentro do capacete: chiado baixo constante + zumbido leve
    "suporte": "anoisesrc=color=pink:amplitude=0.3:d={d}[a];sine=f=96:d={d}[b];[a]bandpass=f=420:t=h:w=300,volume=0.45[a2];"
               "[b]volume=0.025,tremolo=f=0.3:d=0.3[b2];[a2][b2]amix=2:normalize=0",
    # respiração ofegante (crises): inspira/expira rápido, ~0.55 Hz
    "respira": "anoisesrc=color=pink:amplitude=0.6:d={d}[a];[a]bandpass=f=1100:t=h:w=1400,"
               "volume='0.9*pow(max(0\\,sin(2*PI*t*0.55))\\,3)+0.5*pow(max(0\\,sin(2*PI*t*0.55+2.6))\\,4)':eval=frame",
    # areia raspando (trenó / descida)
    "areia": "anoisesrc=color=white:amplitude=0.4:d={d}[a];[a]highpass=f=2500,lowpass=f=7000,volume='0.35+0.3*abs(sin(t*1.7)*sin(t*0.9))':eval=frame",
    # frio da noite: estalos de gelo esparsos
    "gelo": "anoisesrc=color=white:amplitude=0.9:d={d}[a];[a]highpass=f=3000,volume='gt(random(0)\\,0.985)*0.9':eval=frame,aecho=0.6:0.5:45:0.3",
    # drone grave que bate devagar, gemidos distantes (FM lenta, eco longo) e sinos de vidro no pulso de 7 s
    "alien": "sine=f=49:d={d}[a];sine=f=49.6:d={d}[b];"
             "aevalsrc='0.3*sin(2*PI*330*t+5*sin(2*PI*t/9))*pow(max(0\\,sin(2*PI*t/17))\\,8)':s=44100:d={d}[c];"
             "aevalsrc='0.22*sin(2*PI*1244*t)*exp(-2.2*mod(t\\,7))+0.16*sin(2*PI*1866*t)*exp(-3*mod(t\\,7))+0.1*sin(2*PI*2797*t)*exp(-4*mod(t\\,7))':s=44100:d={d}[e];"
             "[a][b]amix=2:normalize=0,volume=0.35,lowpass=f=200[ab];[c]aecho=0.8:0.85:900|1700:0.45|0.3,lowpass=f=1800[c2];"
             "[e]aecho=0.8:0.8:500|1100:0.4|0.25,volume=0.55[e2];[ab][c2][e2]amix=3:normalize=0",
    "caverna": "sine=f=38:d={d}[a];sine=f=57.3:d={d}[b];anoisesrc=color=brown:amplitude=0.5:d={d}[c];"
               "[a]volume='0.35+0.2*sin(2*PI*t/7)':eval=frame[a2];[b]volume='0.18+0.12*sin(2*PI*t/7+1)':eval=frame[b2];"
               "[c]lowpass=f=220,volume=0.4,aecho=0.8:0.7:240|520:0.4|0.25[c2];[a2][b2][c2]amix=3:normalize=0",
    "capacete": "anoisesrc=color=pink:amplitude=0.5:d={d}[a];anoisesrc=color=brown:amplitude=0.5:d={d}[b];"
                "[a]bandpass=f=900:t=h:w=1200,volume='0.7*pow(max(0\\,sin(2*PI*t*0.3))\\,2)':eval=frame[a2];[b]lowpass=f=300,volume=0.25[b2];[a2][b2]amix=2:normalize=0",
    "passos": "anoisesrc=color=brown:amplitude=0.9:d={d}[a];[a]highpass=f=180,lowpass=f=1500,"
              "volume='0.9*exp(-26*mod(t\\,0.62))+0.6*exp(-30*mod(t+0.31\\,0.62))':eval=frame",
    "coracao": "aevalsrc=0.8*sin(2*PI*52*t)*exp(-28*mod(t\\,0.72))+0.55*sin(2*PI*48*t)*exp(-28*mod(t-0.22\\,0.72))*gte(mod(t\\,0.72)\\,0.22):s=44100:d={d}[c];"
               "anoisesrc=color=pink:amplitude=0.5:d={d}[a];[a]bandpass=f=900:t=h:w=1200,volume='0.38*pow(max(0\\,sin(2*PI*t*0.55))\\,2)':eval=frame[a2];[c][a2]amix=2:normalize=0",
}


# trilha de fundo (sintetizada, estéreo com leve desafinação entre os canais); {d} = duração
def _musica() -> dict:
    """Trilha sintetizada, estéreo (canal direito levemente desafinado). {d} = duração do trecho.
    tensão: drone grave serrilhado + segunda menor que incha + batida de coração + cluster agudo em trêmolo, crescendo.
    mistério: sub grave + sinos de trítono com eco longo + nota que incha e corta.
    calma: pad de acordes (Rém, Si♭, Fá, Dó) que trocam devagar, cruzando em seno² (nunca dá clique)."""
    def serra(f, a):   # 4 harmônicos = timbre de cordas graves
        return f"{a}*(sin(2*PI*{f}*t)+0.5*sin(2*PI*{2*f}*t)+0.33*sin(2*PI*{3*f}*t)+0.22*sin(2*PI*{4*f}*t))"

    def tensao(dt):
        cresce = "(0.5+0.5*t/{d})"
        coracao = ("0.6*sin(2*PI*44*t)*(exp(-16*mod(t\\,0.86))+0.7*exp(-16*(mod(t\\,0.86)-0.25))*gte(mod(t\\,0.86)\\,0.25))")
        agudo = (f"(0.018*sin(2*PI*{880 + dt}*t)+0.014*sin(2*PI*{932.33 + dt}*t))*(0.5+0.5*sin(2*PI*6.5*t))*pow(t/{{d}}\\,1.5)")
        menor = f"0.06*sin(2*PI*{58.27 + dt}*t)*pow(sin(2*PI*0.045*t)\\,2)"
        return f"({serra(55 + dt, 0.11)}+{menor}+{agudo})*{cresce}+{coracao}*{cresce}"

    def misterio(dt):
        sinos = "+".join(f"0.07*sin(2*PI*{f + dt}*t)*exp(-1.3*mod(t+{o}\\,{per}))"
                         for f, per, o in ((587.33, 3.7, 0.0), (830.61, 5.3, 1.9), (698.46, 7.1, 4.2)))
        incha = f"0.05*sin(2*PI*{220 + dt}*t)*pow(mod(t\\,6.4)/6.4\\,3)"
        return f"0.22*sin(2*PI*{49 + dt / 2}*t)+0.08*sin(2*PI*{73.42 + dt}*t)*pow(sin(2*PI*0.06*t)\\,2)+{sinos}+{incha}"

    def calma(dt):
        acordes = [(73.42, 110, 146.83, 174.61), (58.27, 116.54, 146.83, 174.61), (87.31, 130.81, 174.61, 220), (65.41, 130.81, 164.81, 196)]
        def camada(desloc, pares):   # cada camada toca 2 acordes, alternando a cada 16 s, e some no ponto da troca
            idx = f"mod(floor((t+{desloc})/16)\\,2)"
            notas = "+".join(f"{a}*sin(2*PI*if(eq({idx}\\,0)\\,{acordes[pares[0]][n] + dt}\\,{acordes[pares[1]][n] + dt})*t)"
                             for n, a in enumerate((0.16, 0.1, 0.08, 0.06)))
            return f"({notas})*pow(sin(PI*(t+{desloc})/16)\\,2)"
        return f"{camada(0, (0, 2))}+{camada(8, (1, 3))}"

    filtros = {"tensao": "lowpass=f=2400,aecho=0.8:0.6:140|260:0.3|0.18",
               "misterio": "aecho=0.8:0.7:500|900:0.35|0.25",
               "calma": "lowpass=f=1500,aecho=0.8:0.6:180|330:0.28|0.16"}
    return {nome: f"aevalsrc='{fn(0)}|{fn(0.4)}':s=44100:d={{d}},{filtros[nome]}"
            for nome, fn in (("tensao", tensao), ("misterio", misterio), ("calma", calma))}


MUSICA = _musica()
VOL_MUSICA = {"tensao": 0.42, "calma": 0.3, "misterio": 0.4}


def trecho_musica(d: Path, tipo: str, dur: float) -> Path:
    arq = d / f"mus_{tipo}_{dur:.2f}_{VOL_MUSICA[tipo]}.wav"
    if not arq.exists():
        ff("-filter_complex", MUSICA[tipo].format(d=dur) + f",volume={VOL_MUSICA[tipo]},afade=t=in:d=2,afade=t=out:st={max(0, dur - 2)}:d=2,"
           "aformat=sample_rates=44100:channel_layouts=stereo[o]", "-map", "[o]", "-t", dur, arq)
    return arq


def ff(*args) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, args)], check=True)


def gerar_sfx(d: Path) -> None:
    for nome, (fonte, filtro) in SFX.items():
        arq = d / f"{nome}.wav"
        if not arq.exists():
            ff("-f", "lavfi", "-i", fonte, "-af", f"{filtro},aformat=channel_layouts=stereo", "-ar", 44100, arq)


def trecho_assobio(d: Path, dur: float) -> Path:
    arq = d / f"assobio_{dur:.2f}.wav"
    if not arq.exists():
        ff("-f", "lavfi", "-i", f"sine=f=2750:d={dur}", "-f", "lavfi", "-i", f"anoisesrc=color=white:amplitude=0.3:d={dur}",
           "-filter_complex", "[0]vibrato=f=7:d=0.3,volume=0.12[a];[1]highpass=f=3500,volume=0.3[b];[a][b]amix=2:normalize=0,"
           f"afade=t=in:d=0.3,afade=t=out:st={max(0, dur - 0.25)}:d=0.25,alimiter=limit=0.2:level=false,aformat=channel_layouts=stereo", "-ar", 44100, arq)
    return arq


def trecho_ambiente(d: Path, tipo: str, dur: float, vol: float) -> Path:
    """Cama de ambiente em estéreo: o mesmo desenho de som com ruído diferente em cada lado (rajadas que passam
    de um ouvido para o outro), em vez do mesmo sinal duplicado."""
    arq = d / f"amb2_{tipo}_{dur:.2f}_{vol:.2f}.wav"
    if not arq.exists():
        lados = []
        for semente in (11, 23):
            grafo = AMB[tipo].format(d=dur + 0.6).replace("anoisesrc=", f"anoisesrc=seed={semente}:")
            lado = d / f"_lado{semente}.wav"
            ff("-filter_complex", f"{grafo},volume={vol},afade=t=in:d=0.5,afade=t=out:st={dur}:d=0.6,"
                                  "aformat=sample_rates=44100:channel_layouts=mono[o]", "-map", "[o]", "-t", dur + 0.6, lado)
            lados.append(lado)
        ff("-i", lados[0], "-i", lados[1], "-filter_complex", "[0][1]join=inputs=2:channel_layout=stereo[o]", "-map", "[o]", arq)
    return arq


def montar(n: int, sem_voz: bool) -> Path:
    saida = pasta_saida(n)
    lt = ler_json(saida / "linha_do_tempo.json")
    dur = lt["duracao"]
    sd = saida / "sfx"
    sd.mkdir(exist_ok=True)
    gerar_sfx(sd)

    def mixar(itens: list[tuple[str, float, str]], destino: Path) -> None:
        """itens = (arquivo, início em s, filtro extra). Mistura tudo numa faixa do tamanho do vídeo."""
        filtros, rot = [], []
        for k, (arq, t0, extra) in enumerate(itens):
            filtros.append(f"[{k}:a]{extra + ',' if extra else ''}adelay={int(t0 * 1000)}:all=1,"
                           f"aformat=sample_rates=44100:channel_layouts=stereo[v{k}]")
            rot.append(f"[v{k}]")
        script = destino.with_suffix(".filtro.txt")
        script.write_text(";\n".join(filtros) + f";\n{''.join(rot)}amix=inputs={len(rot)}:normalize=0,apad=whole_dur={dur}[o]", encoding="utf-8")
        cmd = []
        for arq, _, _ in itens:
            cmd += ["-i", arq]
        ff(*cmd, "-/filter_complex", script, "-map", "[o]", "-t", dur, destino)

    RADIO = "highpass=f=320,lowpass=f=3100,acrusher=bits=10:mix=0.25,volume=1.4"
    INTERCOM = "highpass=f=180,lowpass=f=5200,volume=1.15"   # comunicador do traje, de perto: limpo, só um pouco abafado
    lento = lambda c: f"rubberband=tempo={c['tempo']}:formant=preserved" if c.get("tempo", 1.0) != 1.0 else ""
    voz = [(c["audio"], c["inicio"], ",".join(x for x in (lento(c), RADIO if c.get("radio") else INTERCOM if c.get("intercom") else "", f"volume={c.get('mix', 1.0)}" if c.get("mix", 1.0) != 1.0 else "") if x))
           for c in lt["cenas"] if c.get("audio")]
    efeitos = [(str(trecho_assobio(sd, s["dur"])) if s["tipo"] == "assobio" else str(sd / f"{s['tipo']}.wav"), s["t"],
                f"volume={s.get('vol', 1.0)}" if s.get("vol", 1.0) != 1.0 else "") for s in lt["sfx"]]
    amb = [(str(trecho_ambiente(sd, a["tipo"], a["dur"], a["vol"])), a["t"], "") for a in lt["ambiente"]]
    amb += [(str(trecho_musica(sd, m["tipo"], m["dur"])), m["t"], "") for m in lt.get("musica", [])]
    amb += [(str(trecho_festa(sd, z["dur"], z["vol"])), z["t"], "") for z in lt.get("festa", [])]
    voz_wav, fx_wav, amb_wav, mix = saida / "voz.wav", saida / "efeitos.wav", saida / "ambiente.wav", saida / "mix.wav"
    if voz:
        mixar(voz, voz_wav)
    else:
        ff("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", dur, voz_wav)
    mixar(efeitos, fx_wav)
    mixar(amb, amb_wav)
    # ambiente abaixa quando a voz entra (sidechain); efeitos ficam por cima, sem abaixar
    if MIX_LIMPO:   # ambiente constante (nada sobe quando a voz para) e volume final igualado sem compressão dinâmica
        cru = saida / "mix_cru.wav"
        ff("-i", voz_wav, "-i", fx_wav, "-i", amb_wav, "-filter_complex", "[0][1][2]amix=3:normalize=0:weights=1 0.9 0.6[o]",
           "-map", "[o]", "-ar", 44100, cru)
        med = subprocess.run(["ffmpeg", "-v", "info", "-i", str(cru), "-af", "ebur128=peak=true", "-f", "null", "-"],
                             capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", med)[-1])
        ff("-i", cru, "-af", f"volume={-15 - lufs:.2f}dB,alimiter=limit=0.84:attack=5:release=60:level=false", "-ar", 44100, mix)
    else:
        ff("-i", voz_wav, "-i", fx_wav, "-i", amb_wav, "-filter_complex",
           "[0]asplit=2[v][sc];[2][sc]sidechaincompress=threshold=0.03:ratio=7:attack=30:release=900[a];"
           "[v][1][a]amix=3:normalize=0:weights=1 0.9 0.75,loudnorm=I=-15:TP=-1.5:LRA=13[o]", "-map", "[o]", "-ar", 44100, mix)
    final = saida / (f"parte{n:02d}" + ("_previa_sem_voz" if sem_voz else "") + ".mp4")
    normal = final.with_name(final.stem + "_1x.mp4") if VELOCIDADE != 1 else final
    ff("-framerate", FPS, "-i", saida / "quadros" / "%06d.jpg", "-i", mix, "-c:v", "libx264", "-preset", "medium", "-crf", 18,
       "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", normal)
    shutil.rmtree(saida / "quadros", ignore_errors=True)
    if VELOCIDADE != 1:   # 1080p, 1,25x (vídeo e voz juntos)
        ff("-i", normal, "-filter_complex", f"[0:v]setpts=PTS/{VELOCIDADE}[v];[0:a]atempo={VELOCIDADE}[a]", "-map", "[v]", "-map", "[a]",
           "-r", FPS, "-c:v", "libx264", "-preset", "medium", "-crf", 18, "-tune", "animation", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final)
    return final


# ------------------------------------------------------------------ principal
ETAPAS = ["voz", "tempo", "filmagem", "montagem"]


AUDITA_DESDE = 7   # partes antigas (1-6) foram escritas antes do estudo de tensão


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--parte", type=int, required=True)
    ap.add_argument("--md", action="store_true", help="só gera o roteiro.md (tempos estimados, ou reais se já tem voz)")
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--previa", type=float, nargs="+")
    ap.add_argument("--a-partir-de", choices=ETAPAS, default="voz")
    ap.add_argument("--abas", type=int, default=4)
    ap.add_argument("--voz", choices=["elevenlabs", "gemini"], help="motor da voz (padrão: voz_motor do roteiro.json, senão elevenlabs)")
    ap.add_argument("--thumb", nargs=2, metavar=("SEGUNDO", "FRASE"), help='thumb do YouTube: --thumb 562 "36 HORAS"')
    ap.add_argument("--sem-auditoria", action="store_true", help="gera a voz mesmo com a auditoria de tensão reprovando")
    ap.add_argument("--ate", choices=ETAPAS, default=ETAPAS[-1], help="para depois desta etapa (ex.: --ate tempo = voz + linha do tempo, para ver prévias antes de filmar)")
    a = ap.parse_args()
    n = a.parte
    rot = ler_json(pasta_parte(n) / "roteiro.json")
    global VELOCIDADE, ALONGA
    global EMOCAO_COLONOS, MIX_LIMPO, ALIEN
    EMOCAO_COLONOS, MIX_LIMPO, ALIEN = bool(rot.get("emocao_colonos")), bool(rot.get("mix_limpo")), bool(rot.get("alien"))
    global ESTILO_COLONOS
    ESTILO_COLONOS = rot.get("estilo_colonos", "")
    VELOCIDADE = rot.get("velocidade", VELOCIDADE)   # a parte pode sair sem acelerar (voz do Gemini já é rápida)
    ALONGA = rot.get("alonga_pausas", ALONGA)
    falas = falas_planas(rot)
    saida = pasta_saida(n)
    faz = lambda e: ETAPAS.index(a.a_partir_de) <= ETAPAS.index(e) <= ETAPAS.index(a.ate)
    motor = motor_voz(rot, a.voz)

    if a.md:
        com_voz = all((CACHE / f"{chave_de(f, motor)}.json").exists() for f in falas)
        vozes = {f["id"]: ({**ler_json(CACHE / f"{chave_de(f, motor)}.json"), "audio": "cache"} if com_voz else estimar(f)) for f in falas}
        print(escrever_md(n, rot, linha_do_tempo(rot, falas, vozes)))
        return
    if a.thumb:
        print(asyncio.run(_thumb(n, float(a.thumb[0]), a.thumb[1])))
        return
    if a.previa:
        for p in asyncio.run(_previa(n, a.previa)):
            print(p)
        return
    t0 = time.time()
    # auditoria de tensão (motor/auditar.py) antes de gastar voz: da Parte 7 em diante, reprovação trava a voz
    if faz("voz") and not a.sem_voz:
        import auditar
        if auditar.auditar(n) and n >= AUDITA_DESDE and not a.sem_auditoria:
            sys.exit("auditoria reprovou: corrija o roteiro (ou --sem-auditoria, com o ok do dono)")
    if faz("voz"):
        print(f"1/4 voz ({'Google Gemini' if motor == 'gemini' else 'ElevenLabs'})")
        gravar_json(saida / "voz.json", gerar_voz(falas, a.sem_voz, motor))
    if faz("tempo"):
        print("2/4 linha do tempo")
        lt = linha_do_tempo(rot, falas, ler_json(saida / "voz.json"))
        gravar_json(saida / "linha_do_tempo.json", lt)
        escrever_md(n, rot, lt)
        (saida / "capitulos.txt").write_text("\n".join(f"{mmss(c['t'] / VELOCIDADE)} {c['nome']}" for c in lt["capitulos"]) + "\n",
                                             encoding="utf-8")
        print(f"  duração: {mmss(lt['duracao'] / VELOCIDADE)} (já em {VELOCIDADE}x) · {len(lt['cenas'])} falas · {len(lt['sfx'])} efeitos · {len(lt['capitulos'])} capítulos")
    if faz("filmagem"):
        print("3/4 filmagem")
        asyncio.run(_filmar(n, a.abas))
    if faz("montagem"):
        print("4/4 montagem")
        sem = all(not c.get("audio") for c in ler_json(saida / "linha_do_tempo.json")["cenas"])
        print(f"  pronto: {montar(n, sem)}")
    print(f"Pronto em {time.time() - t0:.0f}s")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
