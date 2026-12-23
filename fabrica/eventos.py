"""Clima de Marte e Problema do Dia (sem IA, só templates de fabrica/marte.json).

- Estação: cada episódio é um dia na colônia. O episódio 1 foi o pouso, no começo da primavera;
  as estações seguem a ordem da Terra, comprimidas e muito mais extremas.
- Problema do Dia: um imprevisto (água, oxigênio, manutenção, ataque selvagem, clima) que surge
  e é resolvido no mesmo episódio, EM PARALELO à obra. Não mexe no tempo das construções.

Para não repetir: o mesmo problema não volta antes de 8 episódios, a mesma categoria nunca
aparece dois dias seguidos (o histórico vem dos roteiro.json dos episódios anteriores), e
problemas de uma obra ("requer") só aparecem depois que ela fica pronta.

    python eventos.py --de 2 --ate 40      # mostra estação, temperatura e problema de cada episódio
"""
from __future__ import annotations

import json
import random
from functools import lru_cache

import config

SEM_REPETIR = 8          # episódios até o mesmo problema poder voltar


@lru_cache(maxsize=1)
def marte() -> dict:
    return json.loads((config.FABRICA / "marte.json").read_text(encoding="utf-8"))


# ---------------------------------------------------------------- estação
def estacao(n: int) -> tuple[dict, int]:
    """(estação, dia dentro da estação) do episódio n. Episódio 1 = dia 'inicio.dia' da estação 'inicio'."""
    m = marte()
    ests = m["estacoes"]
    i = next(k for k, e in enumerate(ests) if e["id"] == m["inicio"]["estacao"])
    dia = m["inicio"]["dia"] + (n - 1)
    while dia > ests[i]["episodios"]:
        dia -= ests[i]["episodios"]
        i = (i + 1) % len(ests)
    return ests[i], dia


TENDENCIA = {             # onde a estação começa e termina dentro da sua faixa (0 = mais frio, 1 = mais quente)
    "primavera": (0.0, 1.0),  # esquenta
    "verao": (0.8, 0.9),      # quente o tempo todo (para Marte)
    "outono": (1.0, 0.0),     # esfria
    "inverno": (0.2, 0.0),    # frio o tempo todo
}


def temperatura(n: int, est: dict) -> int:
    """Temperatura do dia (°C): segue a tendência da estação, com uns 10 graus de variação de um dia para o outro."""
    lo, hi = est["temp"]
    _, dia = estacao(n)
    a, b = TENDENCIA.get(est["id"], (0.5, 0.5))
    k = a + (b - a) * (dia - 1) / max(1, est["episodios"] - 1)
    ruido = random.Random(f"temp:{n}").uniform(-0.12, 0.12)
    c = lo + (hi - lo) * min(1.0, max(0.0, k + ruido))
    return int(round(c / 5) * 5)


def temp_falada(c: int, extenso) -> str:
    return ("menos " if c < 0 else "") + extenso(abs(c)) + " graus"


# ---------------------------------------------------------------- problema do dia
def historico(n: int) -> list[dict]:
    """Problemas dos episódios anteriores (do mais recente ao mais antigo), lidos dos roteiro.json."""
    saida = []
    for k in range(n - 1, max(0, n - 1 - SEM_REPETIR), -1):
        arq = config.SAIDA / f"ep{k:03d}" / "roteiro.json"
        if arq.exists():
            p = json.loads(arq.read_text(encoding="utf-8")).get("problema")
            if p:
                saida.append(p)
    return saida


def historico_herois(n: int, quantos: int = 8) -> list[dict]:
    """Problemas (com heroi_codigo) dos últimos episódios."""
    arqs = [config.SAIDA / f"ep{k:03d}" / "roteiro.json" for k in range(max(1, n - quantos), n)]
    return [p for a in arqs if a.exists() and (p := config.ler_json(a).get("problema"))]


def candidatos(est: dict, concluidas: set[str], hist: list[dict]) -> list[tuple[dict, float]]:
    recentes = {h["id"] for h in hist}
    ontem = hist[0]["categoria"] if hist else None
    m = marte()
    protege = m.get("obras_da_categoria", {})
    saida = []
    for p in m["problemas"]:
        peso = float(p.get("peso", {}).get(est["id"], 1))
        # obra da categoria pronta → esse tipo de problema fica mais raro (ex.: Extrator de Gelo → menos falta de água)
        if p["categoria"] not in m.get("nao_protege", []) and protege.get(p["categoria"]) in concluidas:
            peso *= float(m.get("fator_protecao", 0.4))
        if peso <= 0 or p["id"] in recentes or p["categoria"] == ontem:
            continue
        if p.get("requer") and p["requer"] not in concluidas:
            continue
        saida.append((p, peso))
    return saida


def escolher(n: int, d: dict, hist: list[dict] | None = None) -> dict | None:
    """Problema do episódio n (None no episódio 1). Mesmo episódio → mesmo sorteio."""
    if n < 2:
        return None
    est, _ = estacao(n)
    concluidas = {o["slug"] for o in d.get("obras", []) if o.get("status") == "concluida"}
    hist = historico(n) if hist is None else hist
    rnd = random.Random(f"problema:{n}")
    # Fúria de Marte comprada: o pedido mais antigo da fila escolhe o evento (pelo número do pedido) e
    # passa na frente do sorteio. Um por episódio; os outros esperam os próximos.
    fila = (d.get("servicos") or {}).get("eventos-furia-marte") or []
    furia = fila[0] if fila else None
    if furia:
        # o comprador escolhe o evento na loja (opção do pedido); sem escolha, sai pelo número do pedido
        evs = marte()["furia"]["eventos"]
        pid = marte()["furia"]["por_opcao"].get(furia.get("opcao") or "") or evs[furia["pedido"] % len(evs)]
        p = next(x for x in marte()["problemas"] if x["id"] == pid)
    elif str(n) in (marte().get("forcar_problema") or {}):   # o dono escolheu o problema deste episódio
        pid = marte()["forcar_problema"][str(n)]
        p = next(x for x in marte()["problemas"] if x["id"] == pid)
    else:
        opcoes = candidatos(est, concluidas, hist) or candidatos(est, concluidas, hist[:1]) \
            or candidatos(est, concluidas, [])
        p = rnd.choices([o for o, _ in opcoes], weights=[w for _, w in opcoes])[0]

    # quem resolve: SEMPRE alguém com o cargo certo para o problema (ex.: falta de água → Geologia, Rover,
    # Estufa). Entre os colonos do cargo, sorteia um; se nenhum colono tem o cargo, chama o fundador da
    # área (colonia.json → fundadores[].cargos) e, em último caso, a Comandante Vega.
    colonos = [c for c in d.get("mundo", []) if c.get("falado") and not c.get("ausente")]
    cargos = config.cargos()
    # o problema pode exigir cargos específicos (ex.: besouros-de-ferrugem → só a guarda da colônia)
    if p.get("cargos"):
        serve = lambda cargo: cargo in p["cargos"]
    else:
        serve = lambda cargo: p["categoria"] in cargos.get(cargo or "", {}).get("categorias", [])
    do_cargo = [c for c in colonos if serve(c.get("cargo"))]
    if n >= 19 and len(do_cargo) > 1:
        # nome não se repete (dono, ep. 19): nem quem já é chamado nas boas-vindas de hoje, nem herói recente
        ja = {c["codigo"] for c in d.get("novos", [])} | {h.get("heroi_codigo") for h in historico_herois(n)}
        do_cargo = [c for c in do_cargo if c["codigo"] not in ja] or do_cargo
    if do_cargo:
        c = rnd.choice(do_cargo)
        cg = cargos[c["cargo"]]
        # a narração apresenta o cargo ("Ana, da equipe de Geologia, ...")
        heroi = {"falado": f"{c['falado']}, {cg['equipe']},", "nome": c["nome"], "foco": f"colono:{c['codigo']}",
                 "colono": c["codigo"], "cargo": cg["id"]}
    else:
        funds = d["fundadores"]
        f = next((x for x in funds if any(serve(cg) for cg in x.get("cargos", []))), funds[0])
        cg = next((cargos[x] for x in f.get("cargos", []) if serve(x)), None)
        heroi = {"falado": f.get("falado", f["nome"]), "nome": f["curto"], "foco": f"fundador:{f['id']}",
                 **({"cargo": cg["id"]} if cg else {})}
    fixo_h = next((a for a in d.get("andarilhos", []) if a["handle"] == p.get("heroi_fixo")), None)
    if fixo_h:   # a história já escolheu quem resolve (ep. 23: o Enzo sai no resgate)
        cg = cargos[fixo_h["cargo"]]
        heroi = {"falado": f"{fixo_h['nome']}, {cg['equipe']},", "nome": fixo_h["nome"], "foco": f"andarilho:{fixo_h['handle']}", "cargo": cg["id"]}
    # lugar do problema: a obra ligada a ele, se já estiver pronta (ex.: radiação → Abrigo; água → Extrator)
    alvo = p.get("alvo", "base")
    for obra, lugar in p.get("alvo_com", {}).items():
        if obra in concluidas:
            alvo = lugar
    obra_cat = marte().get("obras_da_categoria", {}).get(p["categoria"])
    if alvo in ("base", "colonia") and obra_cat in concluidas:
        alvo = f"obra:{obra_cat}"
    alerta, solucao = rnd.choice(p["alerta"]), rnd.choice(p["solucao"])
    # problema que volta: o episódio pode fixar a fala nova (com animação própria) em vez do sorteio
    vs = {int(k): v for k, v in (p.get("variante_desde") or {}).items() if k.isdigit() and int(k) <= n}
    fixo = vs[max(vs)] if vs else None
    if fixo:
        alerta, solucao = p["alerta"][fixo[0]], p["solucao"][fixo[1]]
    reacao = p.get("reacao") or ("recolher" if p["categoria"] in ("clima", "ataque") and alvo == "colonia" else "heroi")
    return {"id": p["id"], "categoria": p["categoria"], "titulo": p["titulo"], "isca": p.get("isca"), "reacao": reacao,
            "rotulo": p.get("rotulo") or marte()["categorias"][p["categoria"]], "alvo": alvo, "sem_rotulo": bool(p.get("sem_rotulo")),
            "alerta": alerta, "solucao": solucao, "heroi": heroi,
            **({"furia": {"pedido": furia["pedido"], "codigo": furia["codigo"], "nome": furia["nome"],
                          "falado": furia["falado"]}} if furia else {})}


if __name__ == "__main__":
    import argparse
    from roteiro import extenso
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--de", type=int, default=2)
    ap.add_argument("--ate", type=int, default=30)
    a = ap.parse_args()
    col = config.colonia()
    obras = [{"slug": o["slug"], "status": "concluida"} for o in col["obras"]]
    d = {"fundadores": col["fundadores"], "obras": obras, "mundo": [
        {"falado": "Ana", "nome": "Ana S.", "codigo": "A1", "cargo": "geologia"},
        {"falado": "Rui", "nome": "Rui M.", "codigo": "R2", "cargo": "medicina"}]}
    hist: list[dict] = []
    for n in range(a.de, a.ate + 1):
        est, dia = estacao(n)
        p = escolher(n, d, hist[:SEM_REPETIR])
        hist.insert(0, p)
        print(f"ep{n:>3} {est['nome']:<9} dia {dia:>2} {temperatura(n, est):>5}°C  {p['rotulo']:<18} {p['titulo']:<34} {p['heroi']['falado']}")
