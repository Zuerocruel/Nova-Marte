"""Voz: narração com a ElevenLabs (eleven_multilingual_v2) + tempos palavra por palavra.

Usa o endpoint /with-timestamps, que devolve o áudio e o início/fim de cada caractere.
Desses tempos saem a legenda dourada sincronizada e os focos de câmera.

Cache: cada fala vira cache_voz/<hash>.mp3 + <hash>.json. O hash leva voz, modelo,
ajustes e texto, então uma fala repetida (abertura, gancho, missão refeita) não gasta
crédito de novo.

Voz: ELEVENLABS_VOICE_ID no .env, se existir. Senão procura "Sergio" nas vozes da conta
e, se não achar, na biblioteca pública (e adiciona à conta). Último recurso: uma voz
masculina grave em português que já esteja na conta.

Modo --sem-voz: estima os tempos pelo tamanho do texto e não gera áudio (prévia grátis).
"""
from __future__ import annotations

import base64
import hashlib
import json
import re
import subprocess
import time
from pathlib import Path

import requests

import config

ARQ_VOZ = config.CACHE_VOZ / "_voz_escolhida.json"


class ErroVoz(SystemExit):
    pass


class SemPermissao(Exception):
    pass


class ElevenLabs:
    def __init__(self) -> None:
        chave = config.env("ELEVENLABS_API_KEY")
        if not chave.startswith("sk_"):
            raise ErroVoz(
                "ELEVENLABS_API_KEY no .env.local não é uma chave de API válida (deveria começar com 'sk_').\n"
                "Parece ser o ID da chave. Na ElevenLabs: Developers → API Keys → Create API Key,\n"
                "copie o valor 'sk_...' mostrado na criação e troque no .env.local.")
        self.s = requests.Session()
        self.s.headers.update({"xi-api-key": chave, "User-Agent": config.USER_AGENT})

    def _req(self, metodo: str, caminho: str, **kw):
        r = self.s.request(metodo, config.ELEVEN_URL + caminho, timeout=kw.pop("timeout", 60), **kw)
        if r.status_code == 402:
            raise ErroVoz("ElevenLabs: esta voz exige plano pago (vozes da biblioteca não funcionam pela API "
                          "no plano gratuito). Assine o Starter ou defina ELEVENLABS_VOICE_ID com uma voz padrão.")
        if r.status_code == 401 and "missing_permissions" in r.text:
            raise SemPermissao(r.text[:300])
        if r.status_code in (401, 403):
            raise ErroVoz(f"ElevenLabs recusou a chave ({r.status_code}): {r.text[:300]}")
        if r.status_code == 429:
            raise ErroVoz("ElevenLabs: limite de uso atingido (429). Tente de novo mais tarde.")
        r.raise_for_status()
        return r.json()

    def creditos(self) -> tuple[int, int] | None:
        """None quando a chave não tem a permissão user_read (chave restrita)."""
        try:
            s = self._req("GET", "/v1/user/subscription")
        except SemPermissao:
            return None
        return s["character_count"], s["character_limit"]

    # ---------- escolha da voz ----------
    def escolher_voz(self) -> dict:
        fixa = config.env("ELEVENLABS_VOICE_ID", obrigatoria=False)
        if fixa:
            return {"voice_id": fixa, "nome": "ELEVENLABS_VOICE_ID"}
        if config.ELEVEN_VOZ_ID:   # voz definida no config: usa direto (não precisa de voices_read)
            return {"voice_id": config.ELEVEN_VOZ_ID, "nome": config.ELEVEN_VOZ_NOME}
        if ARQ_VOZ.exists():
            return config.ler_json(ARQ_VOZ)

        alvo = config.ELEVEN_VOZ_NOME.lower()
        minhas = self._req("GET", "/v2/voices", params={"page_size": 100, "search": config.ELEVEN_VOZ_NOME})["voices"]
        voz = next(({"voice_id": v["voice_id"], "nome": v["name"]} for v in minhas
                    if v["name"].lower().startswith(alvo)), None)

        if not voz:  # biblioteca pública → adiciona à conta
            lib = self._req("GET", "/v1/shared-voices",
                            params={"search": config.ELEVEN_VOZ_NOME, "language": "pt", "page_size": 30})["voices"]
            lib = [v for v in lib if v["name"].lower().startswith(alvo)]
            lib.sort(key=lambda v: ("deep" not in v["name"].lower(), v.get("gender") != "male"))
            if lib:
                v = lib[0]
                r = self._req("POST", f"/v1/voices/add/{v['public_owner_id']}/{v['voice_id']}",
                              json={"new_name": v["name"]})
                voz = {"voice_id": r.get("voice_id", v["voice_id"]), "nome": v["name"]}
                print(f"  voz '{v['name']}' adicionada à sua conta ElevenLabs")

        if not voz:  # voz grave masculina em português já na conta
            todas = self._req("GET", "/v2/voices", params={"page_size": 100})["voices"]
            def nota(v):
                lab = {k: str(x).lower() for k, x in (v.get("labels") or {}).items()}
                texto = " ".join(lab.values()) + " " + (v.get("description") or "").lower() + " " + v["name"].lower()
                return (("brazil" in texto or "portug" in texto) * 4 + (lab.get("gender") == "male") * 2
                        + any(p in texto for p in ("deep", "grave", "narrat", "resonant")))
            todas.sort(key=nota, reverse=True)
            if todas and nota(todas[0]) >= 6:
                voz = {"voice_id": todas[0]["voice_id"], "nome": todas[0]["name"]}
            else:
                nomes = ", ".join(f"{v['name']} ({v['voice_id']})" for v in todas[:15])
                raise ErroVoz("Não achei a voz 'Sergio' nem uma voz masculina em português na conta.\n"
                              f"Vozes disponíveis: {nomes}\nDefina ELEVENLABS_VOICE_ID no .env.local.")
        config.CACHE_VOZ.mkdir(exist_ok=True)
        config.gravar_json(ARQ_VOZ, voz)
        return voz

    # ---------- síntese ----------
    def sintetizar(self, voice_id: str, texto: str, modelo: str | None = None, ajustes: dict | None = None) -> dict:
        return self._req("POST", f"/v1/text-to-speech/{voice_id}/with-timestamps",
                         params={"output_format": "mp3_44100_128"},
                         json={"text": texto, "model_id": modelo or config.ELEVEN_MODELO,
                               "language_code": "pt", "voice_settings": ajustes or config.ELEVEN_AJUSTES},
                         timeout=180)


class Gemini:
    """Google AI Studio (Gemini TTS): voz reserva quando a ElevenLabs está sem créditos.

    Devolve só o áudio (PCM 24 kHz); os tempos da legenda saem de tempos_por_pausas()."""

    def __init__(self) -> None:
        chave = config.env("GEMINI_API_KEY", obrigatoria=False)
        if not chave:
            raise ErroVoz("Falta GEMINI_API_KEY no .env.local. Crie a chave em aistudio.google.com/apikey "
                          "(Get API key → Create API key) e cole no .env.local como GEMINI_API_KEY=...")
        self.modelo = config.GEMINI_MODELO
        self.s = requests.Session()
        self.s.headers.update({"x-goog-api-key": chave, "Content-Type": "application/json",
                               "User-Agent": config.USER_AGENT})

    def sintetizar(self, voz: str, texto: str, estilo: str) -> tuple[bytes, int]:
        """(PCM 16 bits mono, taxa) da fala. Espera e tenta de novo no limite por minuto."""
        corpo = {"contents": [{"parts": [{"text": f"{estilo}:\n{texto}" if estilo else texto}]}],
                 "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {
                     "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}}}}
        for tentativa in range(8):
            url = f"{config.GEMINI_URL}/models/{self.modelo}:generateContent"
            try:
                r = self.s.post(url, json=corpo, timeout=240)
            except requests.RequestException as e:
                print(f"    rede: {type(e).__name__}; tentando de novo…")
                time.sleep(10)
                continue
            if r.status_code == 429:
                # o Google diz quanto esperar (retryDelay); espera curta = limite por minuto, senão é a cota do dia
                m = re.search(r'"retryDelay":\s*"(\d+)', r.text)
                espera = int(m.group(1)) + 2 if m else None
                if (espera is None or espera > 120) and self.modelo != config.GEMINI_MODELO_RESERVA:
                    print(f"    cota do dia do {self.modelo} acabou: continuando no {config.GEMINI_MODELO_RESERVA}")
                    self.modelo = config.GEMINI_MODELO_RESERVA
                    continue
                if espera is None or espera > 120:
                    raise ErroVoz("Gemini: cota do AI Studio esgotada por hoje. As falas já geradas ficam no cache; "
                                  "rode de novo depois (ou ative o faturamento no AI Studio).\n" + r.text[:600])
                print(f"    limite por minuto do Gemini: esperando {espera}s…")
                time.sleep(espera)
                continue
            if r.status_code >= 500:
                time.sleep(10)
                continue
            if r.status_code != 200:
                raise ErroVoz(f"Gemini recusou ({r.status_code}): {r.text[:500]}")
            partes = ((r.json().get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
            dado = next((p["inlineData"] for p in partes if "inlineData" in p), None)
            if not dado:   # às vezes o modelo devolve texto em vez de áudio: tenta de novo
                time.sleep(3)
                continue
            m = re.search(r"rate=(\d+)", dado.get("mimeType", ""))
            return base64.b64decode(dado["data"]), int(m.group(1)) if m else 24000
        raise ErroVoz("Gemini: não consegui gerar o áudio depois de várias tentativas.")


def sem_ruido_final(pcm: bytes, taxa: int) -> bytes:
    """O Gemini fecha a fala com um estouro de ~0,16 s (o "chiado de rádio" que o dono ouve): uns 40 ms fortes, um
    silêncio ABSOLUTO de 10-30 ms e mais ~100 ms fortes até o fim, grudado na voz, sem pausa antes. A regra antiga
    (cortar depois do último silêncio) não via o estouro no áudio cru e, depois do loudnorm, achava "silêncio" no fim
    da última palavra e cortava a sílaba junto ("quinze por cen-", dono, ep. 18, 11/12/2026). Agora o corte é pela
    assinatura do estouro, no áudio cru, e só ele sai."""
    import array
    a = array.array("h", pcm[: len(pcm) - len(pcm) % 2])
    q = taxa // 100   # blocos de 10 ms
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
    f = int(taxa * 0.01)   # fade de 10 ms só para não estalar
    for k in range(f):
        idx = corte - f + k
        if 0 <= idx < len(a):
            a[idx] = int(a[idx] * (1 - k / f))
    return a[:corte].tobytes()


def sotaque_de_portugal(api: "Gemini", mp3) -> bool:
    """O Gemini às vezes fala com sotaque de Portugal (dono, ep. 21: "o final ficou com português de Portugal").
    Pedir sotaque no estilo deixa a fala lenta e às vezes lê o pedido; então outra IA ouve e, se for de Portugal, regrava."""
    try:
        corpo = {"contents": [{"parts": [
            {"inline_data": {"mime_type": "audio/mp3", "data": base64.b64encode(Path(mp3).read_bytes()).decode()}},
            {"text": "Este áudio é português do Brasil ou de Portugal? Preste atenção no 's' chiado no fim das sílabas, nas vogais átonas engolidas e no 'te/de'. Responda só BRASIL ou PORTUGAL."}]}]}
        r = api.s.post(f"{config.GEMINI_URL}/models/{config.GEMINI_MODELO_TRANSCRICAO}:generateContent", json=corpo, timeout=120)
        return "PORTUGAL" in r.json()["candidates"][0]["content"]["parts"][0]["text"].upper()
    except Exception:
        return False


def conferir_fala(api: "Gemini", mp3, texto: str) -> str | None:
    """Transcreve a fala gerada (Gemini Flash comum, outra cota) e diz o que está errado: a etiqueta lida em voz alta
    ("Clear diction..." no começo) ou palavras engolidas. None = fala certa (ou a conferência falhou: não trava)."""
    try:
        corpo = {"contents": [{"parts": [
            {"inline_data": {"mime_type": "audio/mp3", "data": base64.b64encode(Path(mp3).read_bytes()).decode()}},
            {"text": "Transcreva exatamente o que é falado neste áudio, palavra por palavra, sem corrigir nada. Escreva tudo por extenso, só com letras: números, símbolos e endereços de site como são falados. Só a transcrição."}]}]}
        r = api.s.post(f"{config.GEMINI_URL}/models/{config.GEMINI_MODELO_TRANSCRICAO}:generateContent", json=corpo, timeout=120)
        ouvido = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    except Exception:
        return None
    import unicodedata   # sem acento na comparação ("vércel", escrito assim para a pronúncia, é ouvido "vercel")
    norm = lambda t: re.findall(r"[a-z]+", unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode())
    ouv = norm(ouvido.lower().replace("pra ", "para "))
    p0 = (norm(texto) or [""])[0][:4]   # algo dito ANTES da primeira palavra da fala = a etiqueta lida ("Clara dicção")
    if ouv and ouv[0][:4] != p0 and any(o[:4] == p0 for o in ouv[1:25]):   # 25: o estilo ("Say this in...") também pode ser lido
        return "etiqueta lida em voz alta"
    numeros = {"um", "dois", "tres", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze",
               "quatorze", "catorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove", "vinte", "trinta",
               "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa", "cem", "cento", "mil", "por", "menos", "graus"}
    # nomes podem soar diferente (Hiago → Iago, VinnY → Vinnie): não contam como palavra engolida
    nomes = {n for w in re.findall(r"[A-ZÀ-Þ][A-Za-zÀ-ÿ]*", texto) for n in norm(w)}   # sem acento, como o resto (Gegê = gege)
    # número escrito por extenso no texto TEM que ser ouvido igual ("cinquenta e dois" saiu "quinhentos e dois", 11/12);
    # só se ignora número quando o texto tem algarismo (aí a transcrição por extenso não bate letra a letra)
    com_digito = bool(re.search(r"\d", texto))
    falta = [w for w in norm(texto) if len(w) >= 4 and (w not in numeros or com_digito) and w not in nomes
             and not any(o[:5] == w[:5] for o in ouv)]
    return f"palavras engolidas {falta}" if falta else None


def cauda_suja(mp3) -> bool:
    """Chiado de rádio que escapou do corte: um silêncio (>= 20 ms) e depois algo forte até o fim, nos últimos 0,3 s."""
    import array
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-ar", "44100", "-"],
                         capture_output=True).stdout
    a = array.array("h", pcm[: len(pcm) - len(pcm) % 2])
    q = 441
    n = len(a) // q
    r = [(sum(x * x for x in a[i * q:(i + 1) * q]) / q) ** 0.5 for i in range(max(0, n - 30), n)]
    if not r or r[-1] < 2000:   # fala de verdade termina sumindo; o chiado termina forte, cortado
        return False
    return any(r[k] < 413 and r[k + 1] < 413 for k in range(len(r) - 2))


def pcm_para_mp3(pcm: bytes, taxa: int, destino) -> None:
    """PCM → MP3 44,1 kHz, sem o silêncio do começo e do fim (e sem o ruído que o Gemini põe no fim)."""
    pcm = sem_ruido_final(pcm, taxa)
    corta = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04"
    tratado = subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(taxa), "-ac", "1", "-i", "pipe:0",
                              "-af", f"{corta},areverse,{corta},areverse,{config.GEMINI_FILTRO}", "-ar", "44100",
                              "-f", "s16le", "-ac", "1", "-"], input=pcm, capture_output=True, check=True).stdout
    # (o segundo corte depois do loudnorm saiu: cortava a última sílaba. O que escapar, cauda_suja pega e gera de novo.)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "44100", "-ac", "1", "-i", "pipe:0",
                    "-b:a", "128k", str(destino)], input=tratado, check=True)


def silencios(caminho, minimo: float = 0.16) -> list[tuple[float, float]]:
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", str(caminho), "-af",
                          f"silencedetect=noise=-36dB:d={minimo}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    return list(zip(ini, fim))


def tempos_por_pausas(texto: str, duracao: float, pausas: list[tuple[float, float]]) -> tuple[list, list]:
    """Tempo de cada caractere sem alinhamento da API. Cada pausa real do áudio cai num espaço entre
    palavras (de preferência depois de pontuação): o casamento é feito de uma vez para a fala toda,
    na ordem, pela posição esperada. Entre duas âncoras os caracteres dividem o tempo pelo tamanho."""
    peso = [0.0 if ch == " " else 0.4 if not ch.isalnum() else 1.0 for ch in texto]
    pausas = [(a, b) for a, b in pausas if 0.05 < a and b < duracao - 0.05]
    fala_total = (duracao - sum(b - a for a, b in pausas)) or duracao
    total = sum(peso) or 1
    # espaços entre palavras: (índice, fração do texto antes, custo extra se não há pontuação)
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
    # programação dinâmica: pausa i → espaço j (crescente); pular uma pausa custa 0.08
    P, C, INF = len(fracs), len(cand), float("inf")
    melhor = [[INF] * (C + 1) for _ in range(P + 1)]   # melhor[i][j]: i pausas resolvidas, próximos espaços a partir de j
    escolha = [[None] * (C + 1) for _ in range(P + 1)]
    for j in range(C + 1):
        melhor[P][j] = 0.0
    for i in range(P - 1, -1, -1):
        for j in range(C, -1, -1):
            op = (0.08 + melhor[i + 1][j], ("pula", j))
            if j < C:
                op = min(op, (melhor[i][j + 1], ("avanca", j + 1)))
                custo = abs(cand[j][1] - fracs[i]) + cand[j][2] + melhor[i + 1][j + 1]
                op = min(op, (custo, ("casa", j)))
            melhor[i][j], escolha[i][j] = op
    ancoras, i, j = [(0, 0.0)], 0, 0
    while i < P:
        acao, x = escolha[i][j]
        if acao == "avanca":
            j = x
            continue
        if acao == "casa":
            k = cand[x][0]
            ancoras += [(k, pausas[i][0]), (k + 1, pausas[i][1])]   # o espaço ocupa a pausa
            j = x + 1
        i += 1
    ancoras.append((len(texto), duracao))
    inicios, fins = [0.0] * len(texto), [0.0] * len(texto)
    for (c0, t0), (c1, t1) in zip(ancoras, ancoras[1:]):
        soma = sum(peso[c0:c1])
        t = t0
        for k in range(c0, c1):
            inicios[k] = t
            t += (t1 - t0) * (peso[k] / soma if soma else 1 / (c1 - c0))
            fins[k] = t
    return [round(x, 3) for x in inicios], [round(x, 3) for x in fins]


# ---------------------------------------------------------------- tempos
def palavras_de(caracteres: list[str], inicios: list[float], fins: list[float]) -> list[dict]:
    """Agrupa os tempos por caractere em palavras (separadas por espaço)."""
    palavras, atual = [], None
    for ch, i, f in zip(caracteres, inicios, fins):
        if ch.isspace():
            if atual:
                palavras.append(atual)
                atual = None
            continue
        if atual is None:
            atual = {"p": "", "i": i, "f": f}
        atual["p"] += ch
        atual["f"] = f
    if atual:
        palavras.append(atual)
    return palavras


def estimar(texto: str) -> dict:
    """Tempos aproximados (≈14 caracteres/s, pausas na pontuação) para a prévia sem voz."""
    inicios, fins, t = [], [], 0.0
    for ch in texto:
        passo = 1 / 14.5 + (0.32 if ch in ".!?" else 0.16 if ch in ",:;" else 0)
        inicios.append(t)
        t += passo
        fins.append(t)
    return {"duracao": round(t, 3), "inicio_caracteres": inicios, "total_caracteres": len(texto),
            "palavras": palavras_de(list(texto), inicios, fins), "audio": None, "estimado": True}


def duracao_mp3(caminho) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", str(caminho)], capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


def chave_cache(voice_id: str, texto: str, modelo: str | None = None, ajustes: dict | None = None) -> str:
    base = json.dumps([voice_id, modelo or config.ELEVEN_MODELO, ajustes or config.ELEVEN_AJUSTES, texto],
                      ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(base.encode("utf-8")).hexdigest()[:20]


def falar(api: "ElevenLabs", voz: dict, texto: str, modelo: str, ajustes: dict) -> dict:
    """Uma fala avulsa (POV) com cache: {audio, duracao, gerado}."""
    config.CACHE_VOZ.mkdir(exist_ok=True)
    h = chave_cache(voz["voice_id"], texto, modelo, ajustes)
    mp3, meta = config.CACHE_VOZ / f"{h}.mp3", config.CACHE_VOZ / f"{h}.json"
    gerado = not (mp3.exists() and meta.exists())
    if gerado:
        r = api.sintetizar(voz["voice_id"], texto, modelo, ajustes)
        mp3.write_bytes(base64.b64decode(r["audio_base64"]))
        config.gravar_json(meta, {"texto": texto, "voz": voz, "modelo": modelo, "duracao": round(duracao_mp3(mp3), 3)})
    return {"audio": str(mp3), "duracao": config.ler_json(meta)["duracao"], "gerado": gerado}


def motor_de_voz(motor: str | None = None) -> str:
    return (motor or config.env("VOZ_MOTOR", obrigatoria=False) or "elevenlabs").lower()


def gerar_falas(roteiro: dict, sem_voz: bool = False, motor: str | None = None) -> dict:
    """Devolve {id_da_cena: {duracao, palavras, inicio_caracteres, audio}}."""
    if sem_voz:
        print("  modo sem voz: tempos estimados, sem áudio de narração")
        return {c["id"]: estimar(c["fala"]) for c in roteiro["cenas"]}
    if motor_de_voz(motor) == "gemini":
        return gerar_falas_gemini(roteiro)

    config.CACHE_VOZ.mkdir(exist_ok=True)
    api = ElevenLabs()
    voz = api.escolher_voz()
    print(f"  voz: {voz['nome']} ({voz['voice_id']})")

    def voz_da_cena(c: dict) -> tuple[dict, dict | None]:   # narrador ou um fundador (Correio da colônia)
        p = config.VOZES_PERSONAGENS.get(c.get("voz") or "")
        return (p, config.AJUSTES_PERSONAGEM) if p else (voz, None)

    pendentes = [c for c in roteiro["cenas"]
                 if not (config.CACHE_VOZ / f"{chave_cache(voz_da_cena(c)[0]['voice_id'], c['fala'], None, voz_da_cena(c)[1])}.json").exists()]
    if pendentes:
        custo = sum(len(c["fala"]) for c in pendentes)
        conta = api.creditos()
        if conta is None:
            print(f"  {len(pendentes)} falas novas = {custo} caracteres (saldo não verificado: a chave não tem user_read)")
        else:
            usados, limite = conta
            print(f"  {len(pendentes)} falas novas = {custo} caracteres (conta: {usados}/{limite} usados)")
            if usados + custo > limite:
                raise ErroVoz("Créditos da ElevenLabs insuficientes para este episódio.")

    falas = {}
    for c in roteiro["cenas"]:
        vc, ajustes = voz_da_cena(c)
        h = chave_cache(vc["voice_id"], c["fala"], None, ajustes)
        mp3, meta = config.CACHE_VOZ / f"{h}.mp3", config.CACHE_VOZ / f"{h}.json"
        if meta.exists() and mp3.exists():
            print(f"  [{c['id']}] cache")
        else:
            print(f"  [{c['id']}] gerando ({len(c['fala'])} caracteres)…")
            r = api.sintetizar(vc["voice_id"], c["fala"], None, ajustes)
            mp3.write_bytes(base64.b64decode(r["audio_base64"]))
            al = r.get("alignment") or r["normalized_alignment"]
            config.gravar_json(meta, {
                "texto": c["fala"], "voz": vc,
                "duracao": round(duracao_mp3(mp3), 3),
                "caracteres": al["characters"],
                "inicio_caracteres": al["character_start_times_seconds"],
                "fim_caracteres": al["character_end_times_seconds"],
            })
        m = config.ler_json(meta)
        falas[c["id"]] = {
            "duracao": m["duracao"],
            "audio": str(mp3),
            # só usa os tempos por caractere para as marcas se o alinhamento bater com o texto
            "inicio_caracteres": m["inicio_caracteres"] if "".join(m["caracteres"]) == c["fala"] else [],
            "total_caracteres": len(c["fala"]),
            "palavras": palavras_de(m["caracteres"], m["inicio_caracteres"], m["fim_caracteres"]),
        }
    return falas


def gerar_falas_gemini(roteiro: dict) -> dict:
    """Mesmo formato do gerar_falas da ElevenLabs, com a voz do Google AI Studio."""
    config.CACHE_VOZ.mkdir(exist_ok=True)
    api = None
    print(f"  voz: Gemini {config.GEMINI_MODELO} ({config.GEMINI_VOZ})")
    falas = {}
    for c in roteiro["cenas"]:
        personagem = config.GEMINI_VOZES_PERSONAGENS.get(c.get("voz") or "")
        nome = personagem or config.GEMINI_VOZ
        estilo = config.GEMINI_ESTILO_PERSONAGEM if personagem else config.GEMINI_ESTILO
        estilo = c.get("estilo_voz") or estilo   # ex.: forçar português do Brasil numa fala que saiu com sotaque de Portugal
        dita = c["fala"]   # o que a voz recebe: com a pronúncia dos nomes (config.PRONUNCIA); a legenda segue c["fala"]
        for padrao, som in config.PRONUNCIA.items():
            dita = re.sub(padrao, som, dita)
        chave_de = lambda modelo: chave_cache(f"gemini:{nome}", dita, modelo,
                                              {"estilo": estilo, "filtro": config.GEMINI_FILTRO, "fim": "estouro",
                                               **({} if personagem else {"etiqueta": config.GEMINI_ETIQUETA})})
        # vale o cache de qualquer dos dois modelos (o principal primeiro)
        modelos = list(dict.fromkeys([config.GEMINI_MODELO, config.GEMINI_MODELO_RESERVA]))
        h = next((chave_de(m) for m in modelos
                  if (config.CACHE_VOZ / f"{chave_de(m)}.json").exists() and (config.CACHE_VOZ / f"{chave_de(m)}.mp3").exists()), None)
        if h:
            print(f"  [{c['id']}] cache")
            mp3, meta = config.CACHE_VOZ / f"{h}.mp3", config.CACHE_VOZ / f"{h}.json"
        else:
            api = api or Gemini()
            print(f"  [{c['id']}] gerando no Gemini ({len(c['fala'])} caracteres)…")
            texto = dita if personagem else f"{config.GEMINI_ETIQUETA} {dita}"
            for tentativa in range(4):   # o chiado de rádio às vezes vem depois de um silêncio curto demais para o corte
                if tentativa >= 2:   # a etiqueta insiste em ser lida nessa fala: vai sem ela
                    texto = dita
                pcm, taxa = api.sintetizar(nome, texto, estilo)
                h = chave_de(api.modelo)   # o modelo que de fato falou (pode ter virado o reserva)
                mp3, meta = config.CACHE_VOZ / f"{h}.mp3", config.CACHE_VOZ / f"{h}.json"
                pcm_para_mp3(pcm, taxa, mp3)
                problema = "chiado no fim da fala" if cauda_suja(mp3) else conferir_fala(api, mp3, dita)
                if not problema and sotaque_de_portugal(api, mp3):
                    problema = "sotaque de Portugal"
                if not problema:
                    break
                print(f"    {problema}: gerando de novo ({tentativa + 1}/4)")
            dur = round(duracao_mp3(mp3), 3)
            ini, fim = tempos_por_pausas(c["fala"], dur, silencios(mp3))
            config.gravar_json(meta, {"texto": c["fala"], "voz": {"voice_id": f"gemini:{nome}", "nome": nome},
                                      "motor": "gemini", "modelo": api.modelo, "duracao": dur, "caracteres": list(c["fala"]),
                                      "inicio_caracteres": ini, "fim_caracteres": fim})
        m = config.ler_json(meta)
        falas[c["id"]] = {"duracao": m["duracao"], "audio": str(mp3), "inicio_caracteres": m["inicio_caracteres"],
                          "total_caracteres": len(c["fala"]),
                          "palavras": palavras_de(m["caracteres"], m["inicio_caracteres"], m["fim_caracteres"])}
    return falas


# ---------------------------------------------------------------- respiros
def respirar(roteiro: dict, falas: dict) -> dict:
    """Cenas com "respiros" (segundos, um por troca de tomada): abre um silêncio na fala bem na pausa entre um passo
    e o seguinte, para a animação de cada passo ter tempo de acontecer (dono, ep. 17: "a construção está muito
    rápida, mal dá pra entender"). As palavras depois do corte andam junto; a troca de tomada (trechosDasEtapas)
    segue o tempo da palavra, não a fração do texto."""
    for c in roteiro["cenas"]:
        resp, tms = c.get("respiros"), c.get("tomadas") or []
        f = falas.get(c["id"])
        if not resp or not f or len(tms) < 2:
            continue
        texto, ws = c["fala"], f["palavras"]
        pos, posicoes = 0, []
        for w in ws:   # onde cada palavra começa no texto
            i = texto.find(w["p"], pos)
            i = pos if i < 0 else i
            posicoes.append(i)
            pos = i + len(w["p"])
        pausas = silencios(f["audio"], 0.08) if f.get("audio") else []
        cortes = []   # (tempo do corte, segundos de silêncio)
        for tm, seg in zip(tms[1:], resp):
            alvo = tm["frac"][0] * len(texto)
            k = next((j for j, p0 in enumerate(posicoes) if p0 >= alvo - 1), len(ws) - 1)
            if k == 0 or seg <= 0:
                continue
            t = (ws[k - 1]["f"] + ws[k]["i"]) / 2
            if pausas:   # cai no meio da pausa real mais perto
                a, b = min(pausas, key=lambda pb: abs((pb[0] + pb[1]) / 2 - t))
                if abs((a + b) / 2 - t) < 0.6:
                    t = (a + b) / 2
            cortes.append((t, float(seg)))
        if not cortes:
            continue
        mais = lambda x: x + sum(sg for tc, sg in cortes if x >= tc)
        f["palavras"] = [{**w, "i": round(mais(w["i"]), 3), "f": round(mais(w["f"]), 3)} for w in ws]
        f["inicio_caracteres"] = [round(mais(x), 3) for x in f.get("inicio_caracteres") or []]
        f["duracao"] = round(f["duracao"] + sum(sg for _, sg in cortes), 3)
        if f.get("audio"):
            orig = Path(f["audio"])
            marca = hashlib.sha1(json.dumps([round(x, 3) for par in cortes for x in par]).encode()).hexdigest()[:8]
            dest = orig.with_name(f"{orig.stem}_resp{marca}.mp3")
            if not dest.exists():
                pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(orig), "-f", "s16le", "-ac", "1", "-ar", "44100", "-"],
                                     capture_output=True, check=True).stdout
                partes, ant = [], 0
                for tc, sg in cortes:
                    b = int(tc * 44100) * 2
                    partes += [pcm[ant:b], bytes(int(sg * 44100) * 2)]
                    ant = b
                partes.append(pcm[ant:])
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "44100", "-ac", "1", "-i", "pipe:0",
                                "-b:a", "128k", str(dest)], input=b"".join(partes), check=True)
            f["audio"] = str(dest)
        print(f"  [{c['id']}] respiros: " + ", ".join(f"+{sg:g}s em {tc:.1f}s" for tc, sg in cortes))
    return falas


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--episodio", type=int, required=True)
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--voz", choices=["elevenlabs", "gemini"])
    a = ap.parse_args()
    pasta = config.pasta_episodio(a.episodio)
    config.gravar_json(pasta / "voz.json", gerar_falas(config.ler_json(pasta / "roteiro.json"), a.sem_voz, a.voz))
