"""Auditoria de tensão de uma Parte da Expedição Norte (estudo "Arquitetura de Retenção e Tensão", 09/12/2026).

Roda ANTES de gastar voz: lê partes/parteNN/roteiro.json (e saida/parteNN/linha_do_tempo.json, se a parte já tem
voz, para usar os tempos reais) e aplica os testes do formato/molde-episodio.md, seção "Motor de tensão":

  1. Segundo zero      — os primeiros ~30 s têm número/hora concreta e nada de saudação, resumo ou clima genérico?
  2. Blueprint         — os campos de tensão (gancho_paradoxo, contador, alivios, regra_do_mundo, dilema) estão preenchidos?
  3. Contador          — o contador de realidade aparece em falas espalhadas pela parte (início, meio e fim)?
  4. Mudança de estado — em cada janela de ~90 s algo mensurável muda (HUD, relógio, revelação, bloco novo)?
  5. Exposição passiva — frases que dizem o sentimento ("sente medo") em vez de mostrar o corpo/o contador.
  6. Causalidade       — "e depois / então / em seguida" (lista) contra "mas / só que / por isso / portanto" (tensão).
  7. Alívio com custo  — toda vitória ("conseguiu", "funciona", "a salvo"…) abre um custo em até 3 falas?
  8. Corte final       — a última fala é a pergunta de duas opções, sem alívio nos últimos ~20 s?

Uso:  python motor/auditar.py --parte 7        (sai com código 1 se algum teste REPROVA)
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import longo  # noqa: E402

JANELA = 90.0      # s: uma mudança de estado mensurável por janela
INICIO = 30.0      # s: o "segundo zero"
FIM = 20.0         # s: os últimos segundos não podem aliviar

NUMERO = re.compile(r"\d|\b(um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quinze|"
                    r"dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|cem|mil|meia|"
                    r"metade|dobro|terceir[ao]|segund[ao]|primeir[ao])\b", re.I)
ABERTURA_PROIBIDA = re.compile(r"\b(olá|oi,|bem-vind|neste vídeo|nesse vídeo|no último episódio|na parte anterior|"
                               r"era uma vez|o dia estava|a manhã estava|fazia frio|o céu estava)\b", re.I)
SENTIMENTO = re.compile(r"\b(sent(e|iu|ia|em) (muito |um |uma )?(medo|pânico|desespero|alívio|raiva|tristeza|"
                        r"esperança|culpa|saudade)|(fica|ficou|está|estava|tá) (com medo|apavorad\w*|desesperad\w*|"
                        r"aterrorizad\w*|nervos\w*|aliviad\w*|ansios\w*|triste)|com muito medo|morrendo de medo|"
                        r"um medo enorme|o medo toma)\b", re.I)
LISTA = re.compile(r"\b(e depois|depois disso|em seguida|e então|então,|aí você|e aí)\b", re.I)
TENSAO = re.compile(r"\b(mas|só que|porém|por isso|portanto|até que|a não ser|senão|enquanto isso)\b", re.I)
ALIVIO = re.compile(r"\b(conseguiu|consegue|conseguem|funcionou|volta a funcionar|deu certo|a salvo|estão salvos|segur[oa]s agora|"
                    r"respira(m)? aliviad\w*|alívio|finalmente|resolvid[oa]|pronto,|vitória)\b", re.I)
CUSTO = re.compile(r"\b(mas|só que|porém|custo|custa|perde|perdeu|sobra(m)?|restam?|menos|acaba|falta(m)?|"
                   r"agora (o|a|os|as) \w+ (está|estão|vai|vão)|e o preço|em troca)\b|-\s?\d|\d+\s?%", re.I)


def tempos(n: int, falas: list[dict]) -> tuple[list[tuple[float, float]], bool]:
    """(início, fim) de cada fala: reais se a parte já tem linha do tempo com as mesmas falas, senão estimados."""
    lt = longo.pasta_saida(n) / "linha_do_tempo.json"
    if lt.exists():
        cenas = {c["id"]: c for c in longo.ler_json(lt)["cenas"]}
        if all(f["id"] in cenas and cenas[f["id"]].get("audio") for f in falas):
            return [(cenas[f["id"]]["inicio"], cenas[f["id"]]["fim"]) for f in falas], True
    out, t = [], 1.0
    for f in falas:
        d = longo.estimar(f)["duracao"] / (f.get("tempo") or 1.0)
        out.append((t, t + d))
        t += d + f["pausa"]
    return out, False


def auditar(n: int) -> int:
    rot = longo.ler_json(longo.pasta_parte(n) / "roteiro.json")
    falas = longo.falas_planas(rot)
    ts, reais = tempos(n, falas)
    total = ts[-1][1]
    campos = rot.get("campos", {})
    ten = campos.get("tensao", {})
    rel: list[tuple[str, str, list[str]]] = []   # (nível, teste, detalhes)

    def ref(i: int) -> str:
        return f"{longo.mmss(ts[i][0])} [{falas[i]['ref']}] {falas[i]['legenda'][:90]}"

    # 1. segundo zero
    ini = [i for i in range(len(falas)) if ts[i][0] < INICIO]
    txt = " ".join(falas[i]["legenda"] for i in ini)
    det = []
    if not NUMERO.search(" ".join(falas[i]["legenda"] for i in ini[:2])):
        det.append("as 2 primeiras falas não têm número, hora ou contagem concreta")
    if ABERTURA_PROIBIDA.search(txt):
        det.append(f"abertura com saudação/resumo/clima genérico: \"{ABERTURA_PROIBIDA.search(txt).group(0)}\"")
    rel.append(("REPROVA" if det else "ok", "1. Segundo zero", det))

    # 2. blueprint de tensão
    falta = [k for k in ("gancho_paradoxo", "contador", "alivios", "regra_do_mundo", "dilema") if not ten.get(k)]
    if ten.get("dilema") and not all(ten["dilema"].get(x) for x in ("a", "b")):
        falta.append("dilema.a/b")
    rel.append(("REPROVA" if falta else "ok", "2. Blueprint (campos.tensao)",
                [f"falta: {', '.join(falta)} (modelo em formato/blueprint.json)"] if falta else []))

    # 3. contador de realidade
    pal = [p.lower() for p in (ten.get("contador") or {}).get("palavras", [])]
    if pal:
        usos = [i for i, f in enumerate(falas) if any(p in f["legenda"].lower() for p in pal)]
        terc = {min(2, int(ts[i][0] / total * 3)) for i in usos}
        det = [f"aparece em {len(usos)} falas; terços da parte com ele: {sorted(x + 1 for x in terc)} de [1, 2, 3]"]
        rel.append(("ok" if len(usos) >= 3 and len(terc) == 3 else "ATENÇÃO", "3. Contador de realidade", det))
    else:
        rel.append(("ATENÇÃO", "3. Contador de realidade", ["sem campos.tensao.contador.palavras para conferir"]))

    # 4. mudança de estado a cada ~90 s
    marcos = []
    for i, f in enumerate(falas):
        ant = falas[i - 1] if i else None
        if (not ant or f["hud"] != ant["hud"] or f["relogio"] != ant["relogio"] or f["revela"]
                or f["primeira_do_bloco"]):
            marcos.append(ts[i][0])
    marcos.append(total)
    buracos = [(a, b) for a, b in zip(marcos, marcos[1:]) if b - a > JANELA]
    rel.append(("ATENÇÃO" if buracos else "ok", f"4. Mudança de estado (≤ {JANELA:.0f} s)",
                [f"{longo.mmss(a)} → {longo.mmss(b)}: {b - a:.0f} s sem HUD, relógio, revelação ou bloco novo"
                 for a, b in buracos]))

    # 5. exposição passiva
    det = [ref(i) for i, f in enumerate(falas) if SENTIMENTO.search(f["legenda"])]
    rel.append(("ATENÇÃO" if det else "ok", "5. Exposição passiva (sentimento dito)", det))

    # 6. causalidade
    nl = sum(len(LISTA.findall(f["legenda"])) for f in falas)
    nt = sum(len(TENSAO.findall(f["legenda"])) for f in falas)
    det = [f"conectores de tensão (mas/só que/por isso…): {nt} · de lista (e depois/então/em seguida…): {nl}"]
    det += [ref(i) for i, f in enumerate(falas) if LISTA.search(f["legenda"])][:8]
    rel.append(("ok" if nt >= 2 * max(1, nl) else "ATENÇÃO", "6. Causalidade (portanto/mas)", det))

    # 7. alívio sempre com custo
    det = []
    for i, f in enumerate(falas):
        if ALIVIO.search(f["legenda"]) and not any(CUSTO.search(falas[j]["legenda"]) or falas[j]["hud"] != f["hud"]
                                                    for j in range(i, min(len(falas), i + 4))):
            det.append(ref(i))
    rel.append(("ATENÇÃO" if det else "ok", "7. Alívio com custo (em até 3 falas)", det))

    # 8. corte final
    ult = falas[-1]["legenda"]
    det = []
    if "?" not in ult or not re.search(r"\bou\b", ult, re.I):
        det.append("a última fala não é uma pergunta com 'ou'")
    if falas[-1]["cena"] != "pergunta":
        det.append(f"a última cena é '{falas[-1]['cena']}', não 'pergunta'")
    det += ["alívio no fim: " + ref(i) for i in range(len(falas)) if ts[i][0] > total - FIM and ALIVIO.search(falas[i]["legenda"])]
    rel.append(("REPROVA" if det else "ok", "8. Corte final no dilema", det))

    print(f"Auditoria de tensão · Parte {n}: {rot['titulo']} · {longo.mmss(total)} "
          f"({'tempos reais' if reais else 'tempos estimados'}) · {len(falas)} falas\n")
    for nivel, nome, det in rel:
        print(f"{'✅' if nivel == 'ok' else '⚠️' if nivel == 'ATENÇÃO' else '❌'} {nome}: {nivel}")
        for d in det:
            print(f"     · {d}")
    rep = sum(1 for r in rel if r[0] == "REPROVA")
    print(f"\n{rep} reprovado(s), {sum(1 for r in rel if r[0] == 'ATENÇÃO')} para olhar. "
          "Atenção não trava: é para ler e decidir.")
    return 1 if rep else 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--parte", type=int, required=True)
    sys.exit(auditar(ap.parse_args().parte))
