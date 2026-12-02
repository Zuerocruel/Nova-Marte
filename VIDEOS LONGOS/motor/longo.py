"""Motor dos VÍDEOS LONGOS (série secundária "Expedição Norte", só YouTube, 16:9).

Separado da fábrica dos Shorts: lê partes/parteNN/roteiro.json e gera saida/parteNN/parteNN.mp4.

    python motor/longo.py --parte 1 --md               # roteiro.md para ler/aprovar (com tempos estimados)
    python motor/longo.py --parte 1 --sem-voz          # vídeo de prévia sem narração (não gasta créditos)
    python motor/longo.py --parte 1 --previa 5 60 300  # PNGs de instantes soltos (usa a última linha do tempo)
    python motor/longo.py --parte 1                    # voz (ElevenLabs) + filmagem + montagem
    python motor/longo.py --parte 1 --a-partir-de montagem

Etapas: voz → tempo → filmagem → montagem. A voz fica em cache (motor/cache_voz/): mudar uma fala só regenera ela.

Voz: modelo eleven_v3 (emoção pelas [marcas] em inglês no começo/meio da fala, que não aparecem na legenda).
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
}


# camadas extras por cenário: passos, ventilação do traje (dentro do capacete), respiração ofegante nas crises
DENTRO_TRAJE = {"frente", "dunas", "caminhada", "topo", "partindo", "marcas", "traje", "trilha", "crista", "porDoSol",
                "medida", "luzes", "embacado", "recarga", "escotilha", "noite", "dupla", "baliza", "treno", "redemoinho",
                "abrindo", "descida", "tubo", "jardim", "sensor", "anel", "desenho", "tampa",
                "ligados", "fita", "inventario", "escuro", "lago", "pedras", "claraboia"}
AMBIENTE2 = {"caminhada": [("passos", 0.7)], "dunas": [("passos", 0.3)], "trilha": [("passos", 0.6), ("areia", 0.5)],
             "crista": [("respira", 1.3), ("areia", 0.7)], "embacado": [("respira", 1.1)], "traje": [("respira", 1.0)],
             "medida": [("areia", 0.35)], "noite": [("gelo", 0.6)], "escotilha": [("gelo", 0.4)], "luzes": [("gelo", 0.4)],
             "descida": [("respira", 0.8)], "jardim": [("gelo", 0.5)], "tampa": [("respira", 0.9)],
             "fita": [("respira", 1.1)], "escuro": [("respira", 0.9)], "lago": [("gelo", 0.6)], "pedras": [("respira", 1.2)],
             "claraboia": [("vento", 0.2)]}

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
            out.append({"id": f"{bi:02d}-{fi:02d}", "ref": f"{b['id']}-{fi}", "bloco": b["id"], "bloco_nome": b["nome"],
                        "primeira_do_bloco": fi == 0, "texto": f["t"], "legenda": limpo(f["t"]), "cena": f["c"],
                        "p": f.get("p", {}), "relogio": relogio, "hud": dict(hud), "pausa": pausa, "tempo": tempo, "ajustes": ajustes,
                        "revela": bool(f.get("revela")),
                        "voz": rot.get("vozes", {}).get(f.get("voz", "narrador"), f.get("voz", "narrador")), "radio": bool(f.get("radio")), "intercom": bool(f.get("intercom")), "mix": f.get("mix", 1.0),
                        "sons": f.get("sons", []), "tom": tags, "cam": f.get("cam")})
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


def gerar_voz(falas: list[dict], sem_voz: bool) -> dict:
    if sem_voz:
        print("  sem voz: tempos estimados")
        return {f["id"]: estimar(f) for f in falas}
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


def duracao(arq: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                       capture_output=True, text=True)
    return round(float(r.stdout.strip()), 3)


# ------------------------------------------------------------------ linha do tempo
def linha_do_tempo(rot: dict, falas: list[dict], vozes: dict) -> dict:
    t = ABERTURA * (1.6 if rot.get("ritmo") == "tenso" else 1)
    cenas, capitulos = [], []
    for i, f in enumerate(falas):
        v = vozes[f["id"]]
        k = f.get("tempo", 1.0)
        if f["primeira_do_bloco"]:
            capitulos.append({"t": round(t, 2), "nome": f"{f['relogio']} — {f['bloco_nome']}" if f["relogio"] else f["bloco_nome"]})
        ini = t
        fim_voz = ini + v["duracao"] / k
        pausa = max(f["pausa"], 1.5) if i + 1 < len(falas) and falas[i + 1].get("revela") else f["pausa"]
        fim = fim_voz + pausa
        cenas.append({**{q: f[q] for q in ("id", "ref", "bloco", "cena", "p", "relogio", "hud", "voz", "radio", "intercom", "mix", "sons", "tom", "cam", "revela")},
                      "tempo": k,
                      "texto": f["legenda"], "inicio": round(ini, 3), "fim_voz": round(fim_voz, 3), "fim": round(fim, 3),
                      "palavras": [{"p": w["p"], "i": round(ini + w["i"] / k, 3), "f": round(ini + w["f"] / k, 3)} for w in v["palavras"]],
                      "audio": v["audio"]})
        t = fim
    # cenas seguidas com o mesmo cenário viram um "plano" contínuo (a animação não recomeça a cada frase)
    for i, c in enumerate(cenas):
        c["plano_ini"] = cenas[i - 1]["plano_ini"] if i and cenas[i - 1]["cena"] == c["cena"] else c["inicio"]
    for i in range(len(cenas) - 1, -1, -1):
        c = cenas[i]
        c["plano_fim"] = cenas[i + 1]["plano_fim"] if i + 1 < len(cenas) and cenas[i + 1]["cena"] == c["cena"] else c["fim"]
    total = t + FIM
    cenas[-1]["fim"] = cenas[-1]["plano_fim"] = round(total, 3)
    return {"parte": rot["parte"], "titulo": rot["titulo"], "fps": FPS, "duracao": round(total, 3), "ritmo": rot.get("ritmo", ""),
            "cenas": cenas, "capitulos": capitulos, "sfx": efeitos(cenas) + transicoes(cenas), "ambiente": ambientes(cenas),
            "musica": trilha(cenas, total)}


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


def transicoes(cenas: list[dict]) -> list[dict]:
    """Whoosh curto chegando em cada troca de cenário; impacto grave no começo de cada bloco (capítulo)."""
    out = []
    for i, c in enumerate(cenas[1:], 1):
        if c["bloco"] != cenas[i - 1]["bloco"]:
            out.append({"tipo": "impacto", "t": round(c["inicio"] - 0.05, 3), "vol": 0.8})
        elif c["cena"] != cenas[i - 1]["cena"]:
            out.append({"tipo": "whoosh", "t": round(max(0, c["inicio"] - 0.5), 3), "vol": 0.55})
    return out


TENSAO = {"urgent", "tense", "scared", "breathless", "shaky", "panicked", "alarmed", "shouting", "firm", "serious"}
CALMA = {"calm", "quietly", "softly", "tired", "warm", "gentle", "chuckles", "relieved", "hopeful", "sighs"}
MISTERIO = {"uneasy", "whispers", "mysterious", "hushed", "nervous"}
CENA_MISTERIO = {"pulsos", "estatica", "chao", "marcas", "planeta", "mapa", "tubo", "jardim", "anel", "desenho", "tampa",
                 "escuro", "lago", "claraboia"}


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
        tipo, vol = AMBIENTE.get(c["cena"], ("vento", 0.4))
        if c["cena"] == "acampamento":
            vol = 0.35 + 0.65 * c["p"].get("tempestade", 0.5)
        out.append({"tipo": tipo, "t": c["plano_ini"], "dur": round(c["plano_fim"] - c["plano_ini"], 3), "vol": vol})
        camadas = list(AMBIENTE2.get(c["cena"], []))
        if c["cena"] in DENTRO_TRAJE:
            camadas.append(("suporte", 1.5))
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
              f"- **Twist:** {c['twist']}", f"- **Pergunta final:** {c['pergunta']}", "", "## Roteiro", ""]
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
    for cena in lt["cenas"]:
        if cena["inicio"] < 60 and cena["fim"] - cena["inicio"] > 9:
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
    "gota": ("aevalsrc=0.5*sin(2*PI*(1500-2600*t)*t)*exp(-28*t):s=44100:d=0.22", "aecho=0.6:0.4:40:0.25"),
    "whoosh": ("anoisesrc=color=pink:amplitude=0.8:d=0.75", "bandpass=f=1400:t=h:w=2200,"
               "volume='if(lt(t\\,0.5)\\,pow(t/0.5\\,3)\\,exp(-(t-0.5)*16))':eval=frame,volume=1.6"),
    "impacto": ("aevalsrc=0.95*sin(2*PI*(62-30*t)*t)*exp(-2.6*t)+0.3*(random(0)-0.5)*exp(-14*t):s=44100:d=2.6",
                "lowpass=f=260,aecho=0.8:0.5:90|170:0.3|0.18"),
    "metal": ("aevalsrc=0.5*sin(2*PI*310*t)*exp(-5*t)+0.35*sin(2*PI*787*t)*exp(-7*t)+0.2*sin(2*PI*1453*t)*exp(-11*t):s=44100:d=1.6",
              "aecho=0.7:0.5:60:0.3"),
    "subida": ("aevalsrc=0.22*sin(2*PI*(90*t+14*t*t*t))*pow(t/2.9\\,2)+0.3*(random(0)-0.5)*pow(t/2.9\\,4):s=44100:d=2.9",
               "highpass=f=120,lowpass=f=5000,aecho=0.8:0.6:80|140:0.35|0.2,afade=t=out:st=2.8:d=0.1"),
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
    voz_wav, fx_wav, amb_wav, mix = saida / "voz.wav", saida / "efeitos.wav", saida / "ambiente.wav", saida / "mix.wav"
    if voz:
        mixar(voz, voz_wav)
    else:
        ff("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", dur, voz_wav)
    mixar(efeitos, fx_wav)
    mixar(amb, amb_wav)
    # ambiente abaixa quando a voz entra (sidechain); efeitos ficam por cima, sem abaixar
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


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--parte", type=int, required=True)
    ap.add_argument("--md", action="store_true", help="só gera o roteiro.md (tempos estimados, ou reais se já tem voz)")
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--previa", type=float, nargs="+")
    ap.add_argument("--a-partir-de", choices=ETAPAS, default="voz")
    ap.add_argument("--abas", type=int, default=4)
    ap.add_argument("--thumb", nargs=2, metavar=("SEGUNDO", "FRASE"), help='thumb do YouTube: --thumb 562 "36 HORAS"')
    a = ap.parse_args()
    n = a.parte
    rot = ler_json(pasta_parte(n) / "roteiro.json")
    falas = falas_planas(rot)
    saida = pasta_saida(n)
    faz = lambda e: ETAPAS.index(e) >= ETAPAS.index(a.a_partir_de)

    if a.md:
        com_voz = all((CACHE / f"{chave(f)}.json").exists() for f in falas)
        vozes = {f["id"]: ({**ler_json(CACHE / f"{chave(f)}.json"), "audio": "cache"} if com_voz else estimar(f)) for f in falas}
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
    if faz("voz"):
        print("1/4 voz")
        gravar_json(saida / "voz.json", gerar_voz(falas, a.sem_voz))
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
