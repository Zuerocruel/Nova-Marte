"""ATENÇÃO (2/12): o dono quer as Partes em 1080p, então o padrão agora é subir pelo YouTube Studio
(o dono arrasta o arquivo, o Claude preenche título/descrição/thumb/playlist). Este script (540p) é só reserva.

Publica uma Parte da série longa no YouTube (vídeo normal 16:9, NÃO Shorts) pelo mesmo fluxo do n8n.

    python motor/publicar_yt.py --parte 1 --ensaio     # compacta e mostra o que iria, sem enviar
    python motor/publicar_yt.py --parte 1              # envia e agenda para daqui a 30 min

O webhook do n8n aceita até 15 MB: o vídeo vai em 960x540 (exatamente 2x a pixel art, sem borrar), 2 passadas.
Título, descrição e tags saem de partes/parteNN/embalagem.md (título recomendado + bloco da descrição).
O resultado fica em saida/publicacoes.json (separado do controle dos Shorts). Nunca reenvia sozinho.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

MOTOR = Path(__file__).resolve().parent
LONGOS = MOTOR.parent
RAIZ = LONGOS.parent
FUSO_BR = timezone(timedelta(hours=-3))
LIMITE = 13_600_000
REGISTRO = LONGOS / "saida" / "publicacoes.json"


def env() -> None:
    for linha in (RAIZ / ".env.local").read_text(encoding="utf-8").splitlines():
        if "=" in linha and not linha.lstrip().startswith("#"):
            k, v = linha.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"'))


def registro() -> dict:
    return json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else {}


def anotar(parte: int, **campos) -> None:
    r = registro()
    r.setdefault(str(parte), {}).update(campos, em=datetime.now(timezone.utc).isoformat(timespec="seconds"))
    REGISTRO.write_text(json.dumps(r, ensure_ascii=False, indent=2), encoding="utf-8")


def embalagem(parte: int) -> dict:
    md = (LONGOS / "partes" / f"parte{parte:02d}" / "embalagem.md").read_text(encoding="utf-8")
    titulo = re.search(r"^1\. \*\*(.+?)\*\*", md, re.M).group(1).strip()
    desc = re.search(r"## Descrição.*?\n```\n(.*?)\n```", md, re.S).group(1).strip()
    tags = "expedição norte, operação marte zero, marte, sobrevivência, pixel art, simulação, espaço"
    return {"titulo": titulo[:100], "descricao": desc[:5000], "tags": tags}


def compactar(parte: int) -> Path:
    s = LONGOS / "saida" / f"parte{parte:02d}"
    orig, dest = s / f"parte{parte:02d}.mp4", s / f"parte{parte:02d}_yt.mp4"
    if dest.exists() and dest.stat().st_mtime > orig.stat().st_mtime and dest.stat().st_size < 15_000_000:
        return dest
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(orig)],
                               capture_output=True, text=True).stdout)
    vk = int((LIMITE * 8 / dur - 96_000) / 1000)
    base = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(orig), "-vf", "scale=960:540:flags=neighbor", "-c:v", "libx264",
            "-preset", "slow", "-tune", "animation", "-b:v", f"{vk}k", "-passlogfile", str(s / "ffpass")]
    subprocess.run(base + ["-pass", "1", "-an", "-f", "null", "NUL" if os.name == "nt" else "/dev/null"], check=True, cwd=s)
    subprocess.run(base + ["-pass", "2", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(dest)], check=True, cwd=s)
    return dest


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--parte", type=int, required=True)
    ap.add_argument("--ensaio", action="store_true")
    ap.add_argument("--minutos", type=int, default=30)
    a = ap.parse_args()
    env()
    st = registro().get(str(a.parte), {}).get("status")
    if st in ("enviando", "agendado", "conferir", "publicado") and not a.ensaio:
        print(f"Parte {a.parte} já está '{st}': nada é reenviado sozinho (apague em saida/publicacoes.json se precisar).")
        return 1
    video = compactar(a.parte)
    e = embalagem(a.parte)
    quando = (datetime.now(FUSO_BR) + timedelta(minutes=max(20, a.minutos), seconds=59)).replace(second=0, microsecond=0)
    chave = "omz-longo-p%02d-%s" % (a.parte, hashlib.sha1(f"{e['titulo']}|{video.stat().st_size}".encode()).hexdigest()[:12])
    campos = {**e, "publicar_em": quando.isoformat(), "publicar_em_utc": quando.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
              "episodio": f"longo-{a.parte}", "chave": chave}
    print(f"vídeo: {video.name} ({video.stat().st_size / 1e6:.1f} MB) · título: {e['titulo']} · agendado: {campos['publicar_em']}")
    if a.ensaio:
        print("ENSAIO: nada enviado.\n" + e["descricao"][:400] + "…")
        return 0
    import requests
    url = os.environ["N8N_WEBHOOK_PUBLICAR"].strip()
    h = {"X-Painel-Chave": os.environ["N8N_PAINEL_CHAVE"].strip()}
    anotar(a.parte, status="enviando", chave=chave, publicar_em=campos["publicar_em"], titulo=e["titulo"])
    with open(video, "rb") as f:
        r = requests.post(url, headers=h, data=campos, files={"video": (video.name, f, "video/mp4")}, timeout=(15, 600))
    print(f"n8n: HTTP {r.status_code} {r.text[:200]}")
    if not r.ok:
        anotar(a.parte, status="erro", detalhe=f"HTTP {r.status_code}: {r.text[:200]}")
        return 1
    status = os.environ.get("N8N_WEBHOOK_STATUS") or url.rstrip("/").removesuffix("/publicar") + "/status"
    fim = time.monotonic() + 20 * 60
    while time.monotonic() < fim:
        time.sleep(15)
        try:
            s = requests.get(status, headers=h, params={"chave": chave}, timeout=20).json()
        except Exception:
            continue
        if s.get("status") == "agendado":
            anotar(a.parte, status="agendado", **{k: s[k] for k in ("video_id", "url") if s.get(k)})
            print(f"🕒 agendado para {campos['publicar_em']} {s.get('url') or ''}")
            return 0
        if s.get("status") in ("falhou", "conferir"):
            break
    anotar(a.parte, status="conferir", detalhe="o n8n recebeu mas não confirmou; ver no YouTube Studio")
    print("⚠ CONFERIR no YouTube Studio (o n8n recebeu, mas não confirmou o ID).")
    return 2


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
