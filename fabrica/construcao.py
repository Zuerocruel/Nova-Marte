"""Vídeo extra "Como se constrói ... em Marte?" em 2,5D (construcao.js): a obra inteira, etapa por etapa.

    python construcao.py --obra antena                  # vídeo completo (narração ElevenLabs + música)
    python construcao.py --obra antena --sem-voz        # só música, tempos estimados (não gasta crédito)
    python construcao.py --obra antena --previa 3 12 40 # só imagens de teste (segundos)
    python construcao.py --obra comando --voz gemini    # narração com a voz reserva do Gemini

Saída em saida/construcao/<obra>/: construcao_<obra>.mp4 (1080x1920) e construcao_<obra>.txt (legenda do post).
Os operários são colonos de verdade (do episódio mais recente) e aparecem com o nome em cima da cabeça.
"""
from __future__ import annotations

import argparse
import asyncio
import shutil
import time
from pathlib import Path

from playwright.async_api import async_playwright

import config
import voz as elevenlabs
from audio import ffmpeg, gerar_musica, gerar_narracao, mixar
from navegador import _gravar, abrir_navegador, montar_ep, nova_aba, servidor

# Cada etapa: id (o construcao.js sabe desenhar), número da etapa e sol (dia marciano) no topo, título,
# subtítulo e a narração. "min" = duração mínima da etapa (s), para a animação ter tempo de acontecer.
ROTEIROS = {
    "antena": {
        "nome": "Antena de Comunicação",
        "etapas": [
            {"id": "abertura", "min": 5.5,
             "fala": "Como se constrói uma antena em Marte, do zero? Volta comigo para o primeiro dia."},
            {"id": "terraplanagem", "etapa": 1, "sol": 1, "titulo": "TERRAPLANAGEM", "sub": "O trator nivela o topo da colina", "min": 7.5,
             "fala": "Etapa um: terraplanagem. O trator raspa o topo da colina mais alta perto da colônia, onde o sinal pega melhor."},
            {"id": "fundacao", "etapa": 2, "sol": 3, "titulo": "FUNDAÇÃO", "sub": "8 blocos de regolito prensado", "min": 9,
             "fala": "Etapa dois: a fundação. Primeiro a grade de ferro, depois oito blocos de regolito prensado, encaixados um a um. A base aguenta ventos de cem quilômetros por hora."},
            {"id": "torre", "etapa": 3, "sol": 6, "titulo": "TORRE DE TRELIÇA", "sub": "6 módulos içados pelo guindaste", "min": 12,
             "fala": "Etapa três: a torre. O guindaste ergue seis módulos de treliça, um em cima do outro. Lá no alto, cada encaixe é soldado na hora."},
            {"id": "prato", "etapa": 4, "sol": 10, "titulo": "PRATO PARABÓLICO", "sub": "12 pétalas de alumínio", "min": 9,
             "fala": "Etapa quatro: o prato parabólico. Doze pétalas de alumínio se juntam no topo e formam um espelho de quatro metros."},
            {"id": "energia", "etapa": 5, "sol": 12, "titulo": "ENERGIA", "sub": "Cabo enterrado até a Fazenda Solar", "min": 8,
             "fala": "Etapa cinco: energia. A casa de equipamentos fica pronta, e um cabo enterrado traz a força da Fazenda Solar."},
            {"id": "alinhamento", "etapa": 6, "sol": 14, "titulo": "ALINHAMENTO", "sub": "O prato procura a Terra no céu", "min": 8.5,
             "fala": "Etapa seis: o alinhamento. A noite cai, e o prato varre o céu atrás de um pontinho azul. A Terra."},
            {"id": "sinal", "sol": 15, "min": 7,
             "fala": "Sinal enviado! Minutos depois, a resposta chega da Terra. A colônia não está mais sozinha."},
            {"id": "voo", "sol": 15, "min": 8,
             "fala": "Antena de Comunicação: pronta em quinze sóis, com a mão de cada colono."},
            {"id": "convite", "min": 6,
             "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
        ],
        "legenda": ("Como se constrói uma ANTENA em Marte? 📡🚀 Do terreno vazio ao primeiro sinal para a Terra, "
                    "etapa por etapa, com os colonos de verdade trabalhando na obra.\n\n"
                    "Qual construção você quer ver na próxima? Comenta! 👇\n"
                    "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                    "#operacaomartezero #marte #pixelart #comoefeito #colonizarmarte"),
    },
    "estufa": {
        "nome": "Estufa Hidropônica",
        "planoR": 3.7,   # a base da estufa é maior que a da antena: a terraplanagem deixa mais chão plano
        "etapas": [
            {"id": "abertura", "min": 6,
             "fala": "Como se constrói uma estufa hidropônica em Marte, do zero? Volta comigo para o primeiro dia."},
            {"id": "terraplanagem", "etapa": 1, "sol": 1, "titulo": "TERRAPLANAGEM", "sub": "Terreno plano ao lado da Fazenda Solar", "min": 7.5,
             "fala": "Etapa um: terraplanagem. O trator nivela o terreno ao lado da Fazenda Solar, pertinho da energia da colônia."},
            {"id": "fundacao", "etapa": 2, "sol": 3, "titulo": "FUNDAÇÃO", "sub": "Escavação, manta isolante e malha de aço", "min": 19,
             "fala": "Etapa dois: a fundação. A escavadeira abre a vala, e os colonos montam as fôrmas de madeira. No fundo vai uma manta isolante, porque o chão de Marte chega a sessenta graus negativos. Depois, o guindaste traz o aço, e a turma amarra a malha, ponto por ponto."},
            {"id": "concretagem", "etapa": 3, "sol": 5, "titulo": "CONCRETAGEM", "sub": "Betoneira, bica e caçamba no guindaste", "min": 16,
             "fala": "Etapa três: a concretagem. A betoneira chega girando, com concreto feito de regolito. Uma parte desce pela bica, e o guindaste leva a caçamba até a outra ponta. Os colonos espalham e alisam. Laje pronta."},
            {"id": "estrutura", "etapa": 4, "sol": 8, "titulo": "ESTRUTURA EM ARCO", "sub": "9 arcos de aço içados pelo guindaste", "min": 12,
             "fala": "Etapa quatro: a estrutura. O guindaste ergue nove arcos de aço, um atrás do outro. O formato de túnel aguenta a pressão do ar lá dentro."},
            {"id": "cobertura", "etapa": 5, "sol": 11, "titulo": "COBERTURA E PRESSÃO", "sub": "Painéis duplos que barram a radiação", "min": 13,
             "fala": "Etapa cinco: a cobertura. Painéis duplos deixam a luz entrar e barram a radiação. A eclusa fecha, e o ar é bombeado. Pressão estável, nenhum vazamento."},
            {"id": "hidroponia", "etapa": 6, "sol": 13, "titulo": "HIDROPONIA", "sub": "Calhas, tanque e água com nutrientes", "min": 12,
             "fala": "Etapa seis: a hidroponia. Aqui não tem terra. As raízes ficam em calhas por onde corre água com nutrientes, vinda do gelo marciano. E a mesma água circula de novo e de novo."},
            {"id": "luzes", "etapa": 7, "sol": 15, "titulo": "LUZ DE CULTIVO", "sub": "LEDs vermelhos e azuis", "min": 11,
             "fala": "Etapa sete: a luz. Em Marte, o sol é menos da metade do da Terra. Então o cabo traz a energia, e acendem os LEDs vermelhos e azuis, as cores que as plantas mais usam."},
            {"id": "plantio", "etapa": 8, "sol": 16, "titulo": "PLANTIO", "sub": "Legumes e verduras", "min": 10,
             "fala": "Etapa oito: o plantio. Cada muda vai num furinho da calha. Tomate, pimentão, pepino, morango, alface e rúcula."},
            {"id": "colheita", "etapa": 9, "sol": 46, "titulo": "COLHEITA", "sub": "30 sóis depois", "min": 12,
             "fala": "Trinta sóis depois, a primeira colheita! Tomate vermelhinho, pimentão, pepino e salada fresca, tudo plantado em Marte."},
            {"id": "voo", "sol": 46, "min": 8,
             "fala": "Estufa Hidropônica: do terreno vazio aos legumes no prato, com a mão de cada colono."},
            {"id": "convite", "min": 6,
             "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
        ],
        # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título
        "capa": {"t": 139.0, "plano": {"tx": 0.0, "ty": 0.0, "tz": 0.7, "zoom": 44, "pitch": 0.42},
                 "linhas": [["COMO SE CONSTRÓI", 50, "#ffffff"], ["UMA ESTUFA", 84, "#ffd04a"],
                            ["HIDROPÔNICA", 70, "#7be08f"], ["EM MARTE?", 84, "#ffd04a"]],
                 "thumb": {"y0": 560, "plano": {"tx": 0.0, "ty": 0.0, "tz": 0.2, "zoom": 33, "pitch": 0.4},
                           "linhas": [["ESTUFA HIDROPÔNICA", 60, "#7be08f"], ["EM MARTE", 72, "#ffd04a"]]}},
        "legenda": ("Como se constrói uma ESTUFA HIDROPÔNICA em Marte? 🌱🚀 Da escavação e do concreto até a primeira colheita de legumes, "
                    "etapa por etapa, com os colonos de verdade trabalhando na obra.\n\n"
                    "Qual construção você quer ver na próxima? Comenta! 👇\n"
                    "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                    "#operacaomartezero #marte #pixelart #hidroponia #colonizarmarte"),
    },
}
ROTEIROS["solar"] = {
    "nome": "Fazenda Solar",
    "planoR": 4.6,   # campo grande: a terraplanagem deixa plano um terreno maior
    "etapas": [
        {"id": "abertura", "min": 6,
         "fala": "Como se constrói uma fazenda solar em Marte, do zero? Volta comigo para o primeiro dia."},
        {"id": "terraplanagem", "etapa": 1, "sol": 1, "titulo": "TERRAPLANAGEM", "sub": "Terreno aberto, sem sombra de colina", "min": 7.5,
         "fala": "Etapa um: terraplanagem. O trator nivela um terreno grande e aberto, bem onde o sol bate o dia inteiro, sem nenhuma colina fazendo sombra."},
        {"id": "estacas", "etapa": 2, "sol": 2, "titulo": "ESTACAS", "sub": "24 pilares de aço cravados no chão", "min": 19,
         "fala": "Etapa dois: as estacas. O bate-estaca crava vinte e quatro pilares de aço no chão congelado. Eles seguram os painéis mesmo com ventos de cem quilômetros por hora."},
        {"id": "estrutura", "etapa": 3, "sol": 4, "titulo": "ESTRUTURA", "sub": "Suportes inclinados para o sol", "min": 12,
         "fala": "Etapa três: a estrutura. Em cada par de estacas, os colonos soldam um suporte inclinado, apontado para o sol de Marte."},
        {"id": "paineis", "etapa": 4, "sol": 6, "titulo": "PAINÉIS SOLARES", "sub": "12 painéis trazidos pelo rover", "min": 16,
         "fala": "Etapa quatro: os painéis. O rover traz os painéis do módulo de pouso, e a turma encaixa um por um. Em Marte, o sol tem menos da metade da força da Terra, então a fazenda precisa ser grande."},
        {"id": "baterias", "etapa": 5, "sol": 8, "titulo": "BANCO DE BATERIAS", "sub": "Energia guardada para a noite", "min": 12,
         "fala": "Etapa cinco: as baterias. A noite em Marte dura doze horas. Então a energia do dia fica guardada num banco de baterias, coberto de regolito para aguentar o frio."},
        {"id": "energia", "etapa": 6, "sol": 9, "titulo": "LIGAR TUDO", "sub": "Cabo até a colônia", "min": 12,
         "fala": "Etapa seis: ligar tudo. O cabo leva a energia das baterias até a colônia. Chave virada… e quando anoitece, as luzes acendem!"},
        {"id": "poeira", "etapa": 7, "sol": 30, "titulo": "TEMPESTADE DE POEIRA", "sub": "Limpeza dos painéis", "min": 14,
         "fala": "Mas Marte tem tempestades de poeira. A poeira cobre os painéis, e a energia despenca. Então os colonos limpam painel por painel com escovas eletrostáticas. Energia de volta!"},
        {"id": "voo", "sol": 30, "min": 8,
         "fala": "Fazenda Solar: do chão vazio à energia da colônia inteira, com a mão de cada colono."},
        {"id": "convite", "min": 6,
         "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título (ajustado com --previa)
    "capa": {"t": 101.5, "plano": {"tx": 0.0, "ty": 0.0, "tz": 0.5, "zoom": 30, "pitch": 0.42},
             "linhas": [["COMO SE CONSTRÓI", 50, "#ffffff"], ["UMA FAZENDA", 76, "#ffd04a"],
                        ["SOLAR", 96, "#8fe6ff"], ["EM MARTE?", 84, "#ffd04a"]],
             "thumb": {"y0": 560, "plano": {"tx": 0.0, "ty": 0.0, "tz": 0.3, "zoom": 24, "pitch": 0.4},
                       "linhas": [["FAZENDA SOLAR", 64, "#8fe6ff"], ["EM MARTE", 72, "#ffd04a"]]}},
    "legenda": ("Como se constrói uma FAZENDA SOLAR em Marte? ☀️🚀 Das estacas cravadas no chão congelado até a tempestade de "
                "poeira, etapa por etapa, com os colonos de verdade trabalhando na obra.\n\n"
                "Qual construção você quer ver na próxima? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #pixelart #energiasolar #colonizarmarte"),
}
ROTEIROS["gelo"] = {
    "nome": "Extrator de Gelo",
    # cena toda exclusiva (construcao_gelo.js): aplaina e faz fundação como a série, mas com máquinas próprias
    # (motoniveladora + laser, pórtico de micro-ondas); sem trator, guindaste ou concreto das outras obras
    "etapas": [
        {"id": "abertura", "min": 6,
         "fala": "Como se tira água de Marte, do zero? Volta comigo para o primeiro dia do Extrator de Gelo."},
        {"id": "radar", "etapa": 1, "sol": 1, "titulo": "RADAR DE SOLO", "sub": "Procurando água embaixo da poeira", "min": 13,
         "fala": "Etapa um: o radar. Os colonos empurram um radar de solo pelo terreno, e as ondas descem pela terra. "
                 "A dois metros de profundidade, elas voltam batendo em algo duro e brilhante. Gelo!"},
        {"id": "aplainar", "etapa": 2, "sol": 2, "titulo": "TERRAPLANAGEM", "sub": "Lâmina guiada por laser", "min": 14,
         "fala": "Etapa dois: aplainar o terreno. Um nível a laser gira no tripé e marca a altura certa. "
                 "A motoniveladora passa faixa por faixa, e a lâmina corta só o que passa da linha do laser."},
        {"id": "fundacao", "etapa": 3, "sol": 3, "titulo": "FUNDAÇÃO", "sub": "Laje de poeira derretida", "min": 16,
         "fala": "Etapa três: a fundação, sem concreto. Um pórtico de micro-ondas corre nos trilhos e derrete a própria "
                 "poeira de Marte a mais de mil graus. Ela esfria e vira uma laje dura como vidro. Depois, seis chumbadores."},
        {"id": "base", "etapa": 4, "sol": 5, "titulo": "PISO DE AÇO", "sub": "6 colunas nos chumbadores", "min": 13,
         "fala": "Etapa quatro: o piso de aço. Seis colunas são parafusadas nos chumbadores, as vigas fecham o quadro "
                 "e as chapas descem uma por uma."},
        {"id": "mastro", "etapa": 5, "sol": 6, "titulo": "MASTRO DA BROCA", "sub": "Montado deitado, erguido pelo guincho", "min": 18,
         "fala": "Etapa cinco: o mastro. Os módulos são parafusados com o mastro deitado, porque lá em cima ninguém alcança. "
                 "Depois o guincho puxa o cabo, e o mastro inteiro se levanta, girando na dobradiça. Travado!"},
        {"id": "perfuracao", "etapa": 6, "sol": 8, "titulo": "PERFURAÇÃO", "sub": "Broca descendo até o gelo", "min": 15,
         "fala": "Etapa seis: a perfuração. A broca gira devagar e desce pela poeira, depois pela rocha. "
                 "Um metro, um metro e meio, dois metros. Chegou no gelo!"},
        {"id": "aquecimento", "etapa": 7, "sol": 10, "titulo": "ÁGUA QUENTE", "sub": "Derretendo o gelo lá embaixo", "min": 15,
         "fala": "Etapa sete: derreter o gelo. A caldeira manda água quente pelo cano, e o gelo derrete lá no fundo, "
                 "formando um bolsão de água. Uma bomba puxa essa água de volta para cima."},
        {"id": "filtragem", "etapa": 8, "sol": 11, "titulo": "FILTRAGEM", "sub": "Tirando a poeira e os sais", "min": 14,
         "fala": "Etapa oito: a filtragem. A água de Marte vem com poeira e com percloratos, uns sais perigosos. "
                 "Ela passa por três filtros, e a amostra passa no teste: água limpa, sem sal tóxico."},
        {"id": "tanque", "etapa": 9, "sol": 12, "titulo": "TANQUE", "sub": "5 mil litros guardados", "min": 13,
         "fala": "Etapa nove: o tanque. A água limpa enche o tanque pela primeira vez, e o cano leva tudo até a colônia. "
                 "Água para beber, para a estufa e, um dia, para virar oxigênio."},
        {"id": "voo", "sol": 12, "min": 8,
         "fala": "Extrator de Gelo: do chão torto à água de Marte, com a mão de cada colono."},
        {"id": "convite", "min": 6,
         "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título (ajustar com --previa)
    "capa": {"t": 140.0, "plano": {"tx": 0.9, "ty": 0.0, "tz": 2.85, "zoom": 19, "pitch": 0.36},
             "linhas": [["COMO SE TIRA ÁGUA", 46, "#ffffff"], ["DO GELO", 96, "#8fe6ff"],
                        ["DE MARTE?", 84, "#ffd04a"]],
             "thumb": {"y0": 560, "plano": {"tx": 0.0, "ty": 0.0, "tz": 1.45, "zoom": 17, "pitch": 0.36},
                       "linhas": [["EXTRATOR DE GELO", 60, "#8fe6ff"], ["EM MARTE", 72, "#ffd04a"]]}},
    "legenda": ("Como se tira ÁGUA do gelo de Marte? 🧊💧🚀 Do radar achando o gelo a 2 metros até o tanque cheio, "
                "etapa por etapa: terreno aplainado a laser, fundação de poeira derretida, mastro erguido no guincho, broca, água quente e filtros. "
                "Com os colonos de verdade trabalhando na obra.\n\n"
                "Qual construção você quer ver na próxima? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #pixelart #aguaemmarte #colonizarmarte"),
}
ROTEIROS["oxigenio"] = {
    "nome": "Gerador de Oxigênio",
    # cena toda exclusiva (construcao_oxigenio.js), seguindo a obra contada nos eps. 10 e 11 (colonia.json):
    # rolo vibratório, base impressa de enxofre, tanques erguidos por bolsas de ar, cerâmica na tenda limpa,
    # cobre com teste da espuma, hélice com filtro e a primeira válvula
    "etapas": [
        {"id": "abertura", "min": 6,
         "fala": "Como se fabrica ar para respirar em Marte, do zero? Volta comigo para o primeiro dia do Gerador de Oxigênio."},
        {"id": "rolo", "etapa": 1, "sol": 1, "titulo": "COMPACTAR O CHÃO", "sub": "Rolo vibratório, passada por passada", "min": 13,
         "fala": "Etapa um: aplainar. O chão de Marte é fofo demais para aguentar uma máquina pesada. "
                 "Então um rolo vibratório passa e repassa, e cada passada deixa o terreno mais liso e mais firme."},
        {"id": "impressora", "etapa": 2, "sol": 3, "titulo": "FUNDAÇÃO IMPRESSA", "sub": "Enxofre derretido com areia de Marte", "min": 18,
         "fala": "Etapa dois: a fundação, impressa em 3D. Um pórtico gigante corre nos trilhos e derrete enxofre com areia marciana. "
                 "O bico desenha a base camada por camada, e ela esfria dura como pedra."},
        {"id": "cilindros", "etapa": 3, "sol": 5, "titulo": "TANQUES DE PÉ", "sub": "Bolsas de ar no lugar do guindaste", "min": 16,
         "fala": "Etapa três: os tanques. Eles chegam deitados, rolando pela rampa. Aí bolsas de ar enchem embaixo de cada um, "
                 "e o tanque vai ficando de pé, devagarinho, sem nenhum guindaste."},
        {"id": "ceramica", "etapa": 4, "sol": 7, "titulo": "CÉLULAS DE CERÂMICA", "sub": "Montadas numa tenda sem poeira", "min": 18,
         "fala": "Etapa quatro: o coração do gerador. Numa tenda limpa, sem um grão de poeira, um braço robótico empilha placas finas de cerâmica. "
                 "Bem quentes, elas arrancam o oxigênio do gás carbônico, molécula por molécula."},
        {"id": "tubos", "etapa": 5, "sol": 9, "titulo": "TUBOS DE COBRE", "sub": "E o teste da espuma", "min": 15,
         "fala": "Etapa cinco: os tubos de cobre. Cada junta ganha uma espuma: se borbulhar, está vazando. "
                 "Essa aqui borbulhou! Mais um aperto na chave… e agora, nenhuma bolha."},
        {"id": "filtro", "etapa": 6, "sol": 10, "titulo": "ENTRADA DE AR", "sub": "Hélice e filtro de poeira", "min": 13,
         "fala": "Etapa seis: o nariz do gerador. Uma hélice puxa o ar de Marte para dentro, "
                 "e um filtro segura a poeira fina antes que ela chegue na cerâmica."},
        {"id": "ligar", "etapa": 7, "sol": 12, "titulo": "LIGAR", "sub": "800 graus e a primeira válvula", "min": 17,
         "fala": "Etapa sete: ligar. O cabo traz a força da Fazenda Solar, e a cerâmica esquenta até oitocentos graus. "
                 "A válvula abre… e o medidor sobe. Oxigênio puro, feito com o ar de Marte!"},
        {"id": "voo", "sol": 12, "min": 8,
         "fala": "Gerador de Oxigênio: do ar venenoso de Marte ao ar que a colônia respira, com a mão de cada colono."},
        {"id": "convite", "min": 6,
         "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título (ajustar com --previa)
    "capa": {"t": 120.0, "plano": {"tx": 0.1, "ty": 0.3, "tz": 0.75, "zoom": 50, "pitch": 0.4},
             "linhas": [["COMO SE FABRICA", 50, "#ffffff"], ["", 22, "#ffffff"], ["OXIGÊNIO", 96, "#8fe6ff"],
                        ["EM MARTE?", 84, "#ffd04a"]],
             "thumb": {"y0": 560, "plano": {"tx": -0.2, "ty": 0.3, "tz": 0.7, "zoom": 26, "pitch": 0.4},
                       "linhas": [["GERADOR DE OXIGÊNIO", 54, "#8fe6ff"], ["EM MARTE", 72, "#ffd04a"]]}},
    "legenda": ("Como se fabrica OXIGÊNIO em Marte? 🫁🚀 Do chão fofo até a primeira válvula aberta, etapa por etapa: "
                "rolo vibratório, base impressa com enxofre, tanques erguidos por bolsas de ar, placas de cerâmica a 800 °C "
                "que tiram o oxigênio do gás carbônico, tubos de cobre com o teste da espuma e o filtro de poeira. "
                "Com os colonos de verdade trabalhando na obra.\n\n"
                "Qual construção você quer ver na próxima? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #pixelart #oxigenio #colonizarmarte"),
}
ROTEIROS["comando"] = {
    "nome": "Módulo de Comando",
    "planoR": 3.3,
    # cena toda própria (construcao_comando.js), seguindo a obra contada nos eps. 8 a 10 (colonia.json → modulo-comando)
    "etapas": [
        {"id": "abertura", "min": 6,
         "fala": "Como se constrói a sala de controle de uma colônia em Marte? Volta comigo para o primeiro dia do Módulo de Comando."},
        {"id": "escavar", "etapa": 1, "sol": 1, "titulo": "TERRAPLANAGEM", "sub": "Roda de caçambas, faixa por faixa", "min": 15,
         "fala": "Etapa um: aplainar. Uma escavadeira com uma roda de caçambas gira e come o topo do terreno, faixa por faixa. "
                 "A terra que sai voa pela esteira e vira um muro contra o vento."},
        {"id": "estacas", "etapa": 2, "sol": 3, "titulo": "FUNDAÇÃO", "sub": "Estacas de rosca e anel de aço", "min": 29,
         "fala": "Etapa dois: a fundação, sem concreto. Um robô enrosca seis estacas no chão, como parafusos gigantes, "
                 "até cada uma travar na rocha. Por cima, um anel de vigas de aço e o piso."},
        {"id": "arcos", "etapa": 3, "sol": 5, "titulo": "ESTRUTURA", "sub": "Aranha de carga com 6 patas", "min": 21,
         "fala": "Etapa três: a estrutura. Uma aranha de carga, de seis patas, passa por cima da obra e baixa os arcos de aço, "
                 "um por um. Lá embaixo, cada pé de arco é parafusado no anel."},
        {"id": "casco", "etapa": 4, "sol": 7, "titulo": "CASCO BLINDADO", "sub": "18 placas e gel nas emendas", "min": 22,
         "fala": "Etapa quatro: o casco blindado. Placa por placa, a plataforma sobe e encaixa a blindagem, "
                 "e um gel azul sela cada emenda. No fim, as duas paredes das pontas."},
        {"id": "janelas", "etapa": 5, "sol": 8, "titulo": "JANELAS", "sub": "Vidro triplo, virado para a colônia", "min": 13,
         "fala": "Etapa cinco: as janelas. Vidro triplo, com vácuo entre as camadas, porque lá fora faz sessenta graus negativos. "
                 "Todas viradas para a colônia."},
        {"id": "painel", "etapa": 6, "sol": 10, "titulo": "SALA DE CONTROLE", "sub": "Cabo da Fazenda Solar e as telas", "min": 16,
         "fala": "Etapa seis: a sala de controle. O cabo chega da Fazenda Solar, a mesa liga, "
                 "e as telas acendem uma por uma. Daqui se vigia a colônia inteira."},
        {"id": "telescopio", "etapa": 7, "sol": 11, "titulo": "TELESCÓPIO", "sub": "A cúpula no teto", "min": 15,
         "fala": "Etapa sete: o telescópio. A doutora Lia fecha a cúpula no teto, a fresta abre, e o tubo aponta para o céu."},
        {"id": "terra", "sol": 11, "min": 13,
         "fala": "À noite, tem fila na porta. Um olho na ocular, um ajuste no foco… e lá está ela. A Terra, um pontinho azul."},
        {"id": "voo", "sol": 11, "min": 8,
         "fala": "Módulo de Comando: do chão torto à janela para a Terra, com a mão de cada colono."},
        {"id": "convite", "min": 6,
         "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título (ajustar com --previa)
    "capa": {"t": 140.0, "plano": {"tx": 0.3, "ty": 0.0, "tz": 1.3, "zoom": 44, "pitch": 0.34},
             "linhas": [["COMO SE CONSTRÓI", 50, "#ffffff"], ["O MÓDULO", 84, "#ffd04a"],
                        ["DE COMANDO", 76, "#8fe6ff"], ["EM MARTE?", 84, "#ffd04a"]],
             "thumb": {"y0": 560, "plano": {"tx": 0.0, "ty": 0.0, "tz": 1.2, "zoom": 40, "pitch": 0.34},
                       "linhas": [["MÓDULO DE COMANDO", 60, "#8fe6ff"], ["EM MARTE", 72, "#ffd04a"]]}},
    "legenda": ("Como se constrói o MÓDULO DE COMANDO em Marte? 🛰️🚀 Da roda de caçambas aplainando o chão até a primeira "
                "olhada na Terra pelo telescópio, etapa por etapa: estacas de rosca, aranha de carga de seis patas, casco "
                "blindado, janelas de vidro triplo, a sala de controle e a cúpula no teto. "
                "Com os colonos de verdade trabalhando na obra.\n\n"
                "Qual construção você quer ver na próxima? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #pixelart #comoefeito #colonizarmarte"),
}
ROTEIROS["abrigo"] = {
    "nome": "Abrigo Antirradiação",
    # cena toda própria (construcao_abrigo.js), seguindo a obra contada nos eps. 16 e 17 (colonia.json → abrigo)
    "etapas": [
        {"id": "abertura", "min": 6,
         "fala": "Como se constrói um abrigo contra a radiação em Marte, do zero? Volta comigo para o primeiro dia do Abrigo Antirradiação."},
        {"id": "raspar", "etapa": 1, "sol": 1, "titulo": "ATÉ A ROCHA", "sub": "Demarcar e raspar em espiral", "min": 20,
         "fala": "Etapa um: aplainar. A Comandante Vega demarca o abrigo atrás da colina, longe do vento. "
                 "Aí um robô raspador anda em espiral e arranca a poeira fofa… até aparecer a rocha firme."},
        {"id": "favo", "etapa": 2, "sol": 3, "titulo": "LAJE EM FAVO DE MEL", "sub": "Três robôs-aranha impressores", "min": 18,
         "fala": "Etapa dois: a fundação. Três robozinhos imprimem a laje em favo de mel, hexágono por hexágono, igual às abelhas. "
                 "Fica leve e muito forte. Depois, cada buraquinho é enchido com regolito."},
        {"id": "sacos", "etapa": 3, "sol": 5, "titulo": "PAREDES DE SACOS", "sub": "Um metro de regolito", "min": 24,
         "fala": "Etapa três: as paredes. Uma lança giratória enche um saco com regolito, a areia de Marte, e solta no lugar. "
                 "A cada volta, a parede sobe mais uma fiada. Os colonos socam cada saco, e um arame farpado prende uma fiada na outra. "
                 "Um metro de espessura!"},
        {"id": "cupula", "etapa": 4, "sol": 8, "titulo": "A CÚPULA", "sub": "Um balão vira a fôrma do teto", "min": 24,
         "fala": "Etapa quatro: o teto. Um balão gigante enche em cima das paredes e vira a fôrma. "
                 "A esteira joga regolito por cima, faixa por faixa. Quando a casca endurece, o balão murcha… e a cúpula fica de pé sozinha."},
        {"id": "zigue", "etapa": 5, "sol": 10, "titulo": "ENTRADA EM ZIGUE-ZAGUE", "sub": "A radiação só anda reto", "min": 21,
         "fala": "Etapa cinco: a entrada. Os sacos passam de mão em mão, e a entrada sai em zigue-zague. "
                 "A radiação só anda em linha reta: bate na parede e para. Quem entra faz a curva. A radiação, não."},
        {"id": "dosimetro", "etapa": 6, "sol": 11, "titulo": "O TESTE", "sub": "Dosímetro na mão da Dra. Lia", "min": 17,
         "fala": "Etapa seis: o teste. A doutora Lia liga o dosímetro. Lá fora, ele apita sem parar. "
                 "Ela entra, faz as curvas… e lá dentro, silêncio."},
        {"id": "simulado", "sol": 12, "titulo": "SIMULADO", "sub": "Alerta de tempestade solar", "min": 17,
         "fala": "Hora do simulado! A sirene toca, como se uma tempestade solar estivesse chegando. "
                 "Todo mundo larga o que está fazendo e corre para o abrigo. Menos de um minuto, e ninguém ficou para fora."},
        {"id": "voo", "sol": 12, "min": 8,
         "fala": "Abrigo Antirradiação: da poeira fofa a um escudo de regolito, com a mão de cada colono."},
        {"id": "convite", "min": 6,
         "fala": "Qual construção você quer ver sendo feita na próxima? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    # capa: instante da cena (s, na linha do tempo sem voz), enquadramento e título (ajustar com --previa)
    "capa": {"t": 100.0, "plano": {"tx": 0.0, "ty": 0.0, "tz": 2.0, "zoom": 34, "pitch": 0.36},
             "linhas": [["COMO SE CONSTRÓI", 50, "#ffffff"], ["UM ABRIGO", 84, "#ffd04a"],
                        ["ANTIRRADIAÇÃO", 66, "#ff8ae0"], ["EM MARTE?", 84, "#ffd04a"]],
             "thumb": {"y0": 560, "plano": {"tx": 0.0, "ty": 0.0, "tz": 1.9, "zoom": 30, "pitch": 0.36},
                       "linhas": [["ABRIGO ANTIRRADIAÇÃO", 54, "#ff8ae0"], ["EM MARTE", 72, "#ffd04a"]]}},
    "legenda": ("Como se constrói um ABRIGO CONTRA A RADIAÇÃO em Marte? ☢️🚀 Da poeira fofa até o simulado de tempestade solar, "
                "etapa por etapa: robô raspador em espiral até a rocha, laje em favo de mel impressa por robôs-aranha, "
                "paredes de sacos de regolito com 1 metro de espessura, cúpula feita em cima de um balão e a entrada em zigue-zague "
                "(a radiação só anda reto!). Com os colonos de verdade trabalhando na obra.\n\n"
                "Qual construção você quer ver na próxima? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #pixelart #radiacao #colonizarmarte"),
}
ROTEIROS["laboratorio"] = {
    "nome": "Laboratório de Pesquisa",
    # primeiro da série na ARTE NOVA: cenas próprias em construcao_laboratorio.js (obra dos eps. 18 e 19); aprovado em 18/12
    "etapas": [
        {"id": "abertura", "min": 7, "fala_em": 0.05,
         "fala": "Essa pedra pisca como um coração. Para estudar ela, só com um laboratório. Mas como se constrói um em Marte, do zero?"},
        {"id": "topo", "etapa": 1, "sol": 1, "titulo": "TOPO DO MORRO", "sub": "Cortado em degraus", "min": 17,
         "fala": "Etapa um: aplainar. A Comandante Vega escolhe um morro alto, de frente para as dunas. "
                 "O trator corta o topo em degraus, e a terra desce por uma calha até virar a rampa de acesso."},
        {"id": "molas", "etapa": 2, "sol": 3, "titulo": "LAJE SOBRE MOLAS", "sub": "Doze molas na rocha firme", "min": 19,
         "fala": "Etapa dois: a fundação. Um robô escuta o eco do chão e acha a rocha firme. Em cima dela vão doze molas gigantes, "
                 "e a laje desce por cima. Para testar, um peso cai do lado… e o ponteiro nem mexe!"},
        {"id": "arcos", "etapa": 3, "sol": 5, "titulo": "ARCOS DE AÇO", "sub": "Levantados no cabo", "min": 16,
         "fala": "Etapa três: a estrutura. Os arcos chegam deitados no chão. Os colonos puxam os cabos, e eles levantam, "
                 "um de cada lado, até se cruzarem lá no alto. Um pino trava tudo."},
        {"id": "vidro", "etapa": 4, "sol": 7, "titulo": "VIDRO ESCURO", "sub": "Filtra a radiação", "min": 18,
         "fala": "Etapa quatro: o vidro. Ele é escuro, para filtrar a radiação. Cada painel sobe na ventosa, e um colono guia até o encaixe. "
                 "Depois, a sala enche de ar, e um sensor passa em cada junta. Nenhum vazamento!"},
        {"id": "dentro", "etapa": 5, "sol": 9, "titulo": "BANCADAS", "sub": "Basalto polido e caixa de luvas", "min": 17,
         "fala": "Etapa cinco: por dentro. O basalto, rocha de vulcão, é polido até brilhar e vira bancada. "
                 "Do lado, a caixa de luvas: a amostra entra por uma portinha, e ninguém encosta nela."},
        {"id": "telescopio", "etapa": 6, "sol": 10, "titulo": "TELESCÓPIO", "sub": "De olho nas dunas", "min": 13,
         "fala": "Etapa seis: o telescópio. A cúpula abre uma fresta, e ele não aponta para o céu: aponta para as dunas, "
                 "de olho nos bichos de Marte."},
        {"id": "sopro", "etapa": 7, "sol": 11, "titulo": "SOPRO DE AR", "sub": "A poeira fica na porta", "min": 12,
         "fala": "Etapa sete: a entrada. A poeira de Marte estraga qualquer aparelho. Então a porta fecha, o ar sopra forte, "
                 "e o traje sai limpinho."},
        {"id": "pedra", "sol": 12, "min": 14,
         "fala": "Laboratório ligado! A doutora Lia põe a pedra no microscópio. Uma piscada… outra… no mesmo ritmo, "
                 "igual a um coração. Será que ela está viva?"},
        {"id": "voo", "sol": 12, "min": 7,
         "fala": "Laboratório de Pesquisa: de um morro vazio ao maior mistério de Marte, com a mão de cada colono."},
        {"id": "convite", "min": 8,
         "fala": "Qual a próxima: Oficina, Cantina, Enfermaria ou Gerador a Gelo? Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    "capa": {"t": 0, "plano": {}, "linhas": [], "thumb": {"y0": 560, "plano": {}, "linhas": []}},   # desenhadas pela própria obra
    "legenda": ("Como se constrói um LABORATÓRIO em Marte? 🔬🚀 De um morro vazio até a pedra que pisca como um coração, etapa por etapa: "
                "o topo cortado em degraus, a laje em cima de doze molas gigantes, os arcos de aço levantados no cabo, o vidro escuro que "
                "filtra a radiação, a caixa de luvas, o telescópio virado para as dunas e o sopro que limpa o traje. "
                "Com os colonos de verdade trabalhando na obra.\n\n"
                "Qual a próxima? Oficina, Cantina, Enfermaria ou Gerador a Gelo? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #laboratorio #comoefeito #colonizarmarte"),
}
ROTEIROS["respirar"] = {
    "nome": "Como se vive em Marte",
    # extra fora da série de obras: como a colônia respira e come (roteiro com apoio do GPT, aprovado pelo dono em 22/12)
    # cenas próprias em construcao_respirar.js e _2.js: as máquinas funcionando por dentro, nada repete as obras
    "etapas": [
        {"id": "abertura", "min": 7, "fala_em": 0.05,
         "fala": "Se ele abrir esse capacete, desmaia em segundos. Então, como uma colônia inteira respira e come em Marte?"},
        {"id": "arfora", "etapa": 1, "titulo": "O AR DE FORA", "sub": "Quase todo gás carbônico", "min": 12,
         "fala": "O ar de Marte é quase todo gás carbônico, e fino demais para respirar. Tudo que a colônia respira, ela fabrica."},
        {"id": "usina", "etapa": 2, "titulo": "USINA DE OXIGÊNIO", "sub": "Quebra o gás carbônico", "min": 16,
         "fala": "A usina puxa o ar de fora e, com calor e eletricidade, quebra o gás carbônico. "
                 "O oxigênio vai para os tanques, e o gás venenoso que sobra é tratado."},
        {"id": "gelo", "etapa": 3, "titulo": "GELO VIRA ÁGUA", "sub": "Do chão para o copo", "min": 10,
         "fala": "O extrator tira gelo do chão. Ele é derretido e filtrado até virar água limpa."},
        {"id": "eletrolise", "etapa": 4, "titulo": "ÁGUA VIRA AR", "sub": "Eletricidade divide a água", "min": 11,
         "fala": "Com eletricidade, a água se divide em duas: oxigênio para respirar e hidrogênio, que vira combustível."},
        {"id": "reciclagem", "etapa": 5, "titulo": "NADA SE PERDE", "sub": "A água volta quase toda", "min": 13,
         "fala": "E sabe a água que o colono está bebendo agora? Ontem, ela era xixi. Filtrada, fervida e limpa, volta quase toda."},
        {"id": "estufa", "etapa": 6, "titulo": "ESTUFA", "sub": "Sem terra: água e luz", "min": 12,
         "fala": "Na estufa, as plantas crescem sem terra, com água e luz controlada. Alface, batata… e os morangos que vocês votaram."},
        {"id": "plantas", "etapa": 7, "titulo": "AS PLANTAS RESPIRAM", "sub": "No escuro, elas puxam oxigênio", "min": 11,
         "fala": "Mas tem uma surpresa: no escuro, as plantas também respiram oxigênio. Por isso a estufa nunca substitui a usina."},
        {"id": "filtro", "etapa": 8, "titulo": "FILTRO DE GÁS CARBÔNICO", "sub": "Limpa o ar de dentro", "min": 10,
         "fala": "E o ar de dentro? Cada colono solta gás carbônico. Filtros puxam esse gás do ar o tempo todo."},
        {"id": "cantina", "etapa": 9, "titulo": "CANTINA", "sub": "Fresco + guardado", "min": 10,
         "fala": "Na cantina, a colheita fresca se junta à comida guardada. Só salada não sustenta ninguém em Marte."},
        {"id": "final", "min": 9,
         "fala": "E tudo isso só funciona com o sol nos painéis. Porque aqui, até respirar é uma missão."},
        {"id": "convite", "min": 9,
         "fala": "O que seria mais difícil para você: beber água reciclada ou comer só o que cresce na estufa? "
                 "Comenta aí. E cada seguidor vira colono em Marte."},
    ],
    "capa": {"t": 0, "plano": {}, "linhas": [], "thumb": {"y0": 560, "plano": {}, "linhas": []}},   # desenhadas pelo próprio vídeo
    "legenda": ("Como se RESPIRA e se COME em Marte? 🫁🥔🚀 O ar lá fora é quase todo gás carbônico, então a colônia fabrica tudo: "
                "a usina quebra o gás carbônico e separa o oxigênio, o extrator tira gelo do chão, a eletricidade divide a água em "
                "oxigênio e hidrogênio, o xixi de ontem volta como água limpa, a estufa cresce sem terra e a cantina junta a colheita "
                "com a comida guardada. Ciência de verdade, com os colonos trabalhando.\n\n"
                "O que seria mais difícil para você: beber água reciclada ou comer só o que cresce na estufa? Comenta! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #astronauta #ciencia #colonizarmarte"),
}
ROTEIROS["curiosidades"] = {
    "nome": "8 coisas de Marte que parecem mentira",
    # extra fora da história: curiosidades REAIS de Marte (roteiro com apoio do GPT e fatos conferidos na NASA, aprovado em 23/12)
    # cenas próprias em construcao_curiosidades.js; nenhuma repete as dos episódios ou dos outros extras
    "etapas": [
        {"id": "abertura", "min": 6, "fala_em": 0.05,
         "fala": "Em Marte, o pôr do sol é azul, o som quase some e uma lua está caindo. E isso é só o começo."},
        {"id": "porsol", "etapa": 1, "titulo": "PÔR DO SOL AZUL", "sub": "Foto do robô Curiosity", "min": 9,
         "fala": "Primeiro: o pôr do sol é azul. A poeira de lá é tão fina que espalha a luz azul em volta do sol. O robô Curiosity fotografou isso."},
        {"id": "som", "etapa": 2, "titulo": "O SOM QUASE SOME", "sub": "Microfones do Perseverance", "min": 9,
         "fala": "Segundo: o som. O ar é tão fininho que, a oito metros, você quase não ouve uma pessoa. E os sons agudos somem primeiro."},
        {"id": "idade", "etapa": 3, "titulo": "SEU ANIVERSÁRIO MUDA", "sub": "Um ano = 687 dias", "min": 9,
         "fala": "E tem coisa mais estranha: até o seu aniversário muda. Um ano em Marte dura 687 dias. Se você tem 12 anos aqui, lá teria uns 6."},
        {"id": "pulo", "etapa": 4, "titulo": "PULO GIGANTE", "sub": "Gravidade: 38% da Terra", "min": 8,
         "fala": "A gravidade é só 38% da Terra. Com o mesmo impulso, você pularia duas vezes e meia mais alto."},
        {"id": "olimpo", "etapa": 5, "titulo": "MONTE OLIMPO", "sub": "O maior vulcão do Sistema Solar", "min": 10,
         "fala": "Agora uma coisa gigante. O Monte Olimpo é o maior vulcão do Sistema Solar: duas vezes e meia o Everest, e a base é maior que o estado de São Paulo."},
        {"id": "canion", "etapa": 6, "titulo": "O CÂNION GIGANTE", "sub": "Valles Marineris: 4 mil km", "min": 7,
         "fala": "E tem um cânion de quatro mil quilômetros. Ele atravessaria o Brasil quase inteiro."},
        {"id": "tempestade", "etapa": 7, "titulo": "TEMPESTADE GLOBAL", "sub": "O fim do robô Opportunity", "min": 9,
         "fala": "Às vezes uma tempestade de poeira cobre o planeta inteiro. Em 2018, uma delas tapou o sol do robô Opportunity, e ele nunca mais acordou."},
        {"id": "fobos", "etapa": 8, "titulo": "A LUA QUE CAI", "sub": "Fobos: 2 metros por século", "min": 10,
         "fala": "E a mais assustadora: a lua Fobos está caindo, uns dois metros a cada século. Daqui a uns 50 milhões de anos, ela pode virar um anel em volta de Marte."},
        {"id": "final", "min": 10,
         "fala": "É nesse planeta que os nossos colonos vivem todo dia. Qual delas mais te surpreendeu? Comenta o número. E quem comenta vira colono em Marte."},
    ],
    "capa": {"t": 0, "plano": {}, "linhas": [], "thumb": {"y0": 560, "plano": {}, "linhas": []}},   # desenhadas pelo próprio vídeo
    "legenda": ("8 coisas de MARTE que parecem mentira (mas são reais) 🔴🚀 O pôr do sol é azul, o som quase some, "
                "seu aniversário muda, você pularia muito mais alto, o maior vulcão do Sistema Solar, um cânion do tamanho do Brasil, "
                "a tempestade que apagou o Opportunity e a lua que está caindo. Fatos conferidos com a NASA.\n\n"
                "Qual delas mais te surpreendeu? Comenta o número! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #curiosidades #ciencia #espaco"),
}
ROTEIROS["natal"] = {
    "nome": "Natal em Marte",
    "musica": "natal",   # trilha própria (musica_natal.py): Jingle Bells e, da etapa "musica_troca" em diante, Noite Feliz
    "musica_troca": "anoitecer",
    # os 4 colonos novos da ceia (cadastros aprovados em 25/12; Leonardo entrou depois do ep. 25)
    "convidados": [
        {"codigo": "NM000050", "nome": "Junin", "cargo": "robotica", "seed": 577897422, "rede": "instagram"},
        {"codigo": "NM000051", "nome": "Pixelzitos", "cargo": "engenharia", "seed": 181233533, "rede": "youtube"},
        {"codigo": "NM000052", "nome": "Leonardo", "cargo": "astronomia", "seed": 1778697382, "rede": "instagram"},
        {"codigo": "NM000049", "nome": "Lucas", "cargo": "rover", "seed": 2022215753, "rede": "instagram"},
    ],
    # especial de Natal (25/12/2026), fora da história: formato dos virais do mês ("viram algo estranho no céu no Natal" +
    # "sem X, improvisaram Y"), com ajustes do GPT. Nada da Terra. 25/12 (dono): a árvore fica NA PRAÇA e não é de alface nem
    # de morango: é de sobras de aço das obras, com enfeites de hematita, LEDs de cultivo e estrela de vidro marciano.
    # A Terra, vista de Marte, só aparece perto do sol: estrela da tarde logo depois do pôr do sol (nunca à meia-noite).
    # Cenas próprias em construcao_natal.js; nenhuma repete as dos episódios ou dos outros extras.
    "etapas": [
        {"id": "abertura", "min": 5.5, "fala_em": 0.05,
         "fala": "No primeiro Natal da colônia, assim que o sol se pôs, uma luz azul apareceu no céu de Marte. E ninguém sabia o que era."},
        {"id": "contexto", "min": 7,
         "fala": "Desde cedo, a colônia estava quieta. Na Terra, cada família estava reunida. Aqui, cada um olhava a foto de casa no tablet."},
        {"id": "vega", "min": 9,
         "fala": "Aí o Comandante Vega chamou todo mundo na praça: se a gente vai passar o Natal longe de casa, vai ser do nosso jeito. Sem pinheiro, sem neve, sem loja. Só com o que Marte tem."},
        {"id": "arvore", "etapa": 1, "titulo": "A ÁRVORE", "sub": "Chapas de aço que sobraram das obras", "min": 9,
         "fala": "A árvore saiu das chapas de aço que sobraram das obras. Os robôs da oficina cortam cada camada em forma de galho, e a turma solda uma em cima da outra."},
        {"id": "luzes", "etapa": 2, "titulo": "O PISCA-PISCA", "sub": "LEDs de cultivo na bateria solar", "min": 8,
         "fala": "O pisca-pisca? Os LEDs de cultivo que sobraram, vermelhos e azuis, ligados na bateria da Fazenda Solar."},
        {"id": "enfeites", "etapa": 3, "titulo": "OS ENFEITES", "sub": "Bolinhas de ferro do chão de Marte", "min": 8,
         "fala": "Os enfeites são bolinhas de hematita, pedrinhas de ferro que a gente cata no chão de Marte. Mas o enfeite mais importante ainda não estava pronto."},
        {"id": "estrela", "etapa": 4, "titulo": "A ESTRELA", "sub": "Areia de Marte que virou vidro", "min": 10,
         "fala": "A Doutora Lia derreteu areia de Marte no forno do laboratório, e areia derretida vira vidro. A estrela saiu torta... mas brilha."},
        {"id": "ceia", "etapa": 5, "titulo": "A CEIA", "sub": "Ciscador assado", "min": 9,
         "fala": "E a ceia? Ciscador assado: um bichinho de Marte que vive ciscando o líquen das dunas. O laboratório testou, e a carne é branquinha, igual frango."},
        {"id": "novos", "min": 8,
         "fala": "Na mesa, quatro cadeiras vazias esperavam alguém: Junin, Pixelzitos, Leonardo e Lucas, os colonos novos, que chegaram bem na hora do pôr do sol."},
        {"id": "anoitecer", "min": 8,
         "fala": "O sol se pôs, a poeira baixou, e a luz azul apareceu. Todo mundo correu para a praça."},
        {"id": "revela", "min": 10,
         "fala": "O Leonardo, que é astrônomo, apontou o telescópio. Não era nave. Não era sinal. Era a Terra... com a Lua do lado."},
        {"id": "final", "min": 7,
         "fala": "A gente está longe de casa. Mas hoje, dá para ver ela daqui. Feliz Natal, Terra."},
        {"id": "convite", "min": 7,
         "fala": "Se você pudesse mandar um presente para a colônia, o que seria? Comenta, e diz a sua profissão: quem comenta entra na colônia!"},
    ],
    "capa": {"t": 0, "plano": {}, "linhas": [], "thumb": {"y0": 560, "plano": {}, "linhas": []}},   # desenhadas pelo próprio vídeo
    "legenda": ("Uma LUZ AZUL apareceu no céu de Marte no Natal 🎄🔵🚀 Sem pinheiro, sem neve e sem loja, a colônia montou a árvore "
                "no meio da praça só com o que tem em Marte: chapas de aço que sobraram das obras, pisca-pisca de LED de cultivo, enfeites de "
                "hematita (as pedrinhas de ferro do chão marciano) e uma estrela de vidro feita de areia de Marte. Na ceia, ciscador assado, um bichinho de Marte que lembra frango. E a luz azul? Fica até o fim.\n\n"
                "Que presente você mandaria para a colônia? Comenta e diz a sua profissão! 👇\n"
                "Cada seguidor vira colono na Operação Marte Zero. Link na bio 👆\n\n"
                "#operacaomartezero #marte #natal #feliznatal #espaco"),
}
INICIO_FALA = 0.45     # respiro entre o começo da etapa e a narração
SOBRA = 0.9            # respiro depois da fala


def colonos_recentes(n: int = 5) -> list[dict]:
    """Os colonos (com nome) do episódio mais recente, os mais novos primeiro."""
    pastas = sorted(p for p in config.SAIDA.glob("ep[0-9][0-9][0-9]") if (p / "dados.json").exists())
    if not pastas:
        return [{"nome": "Vega"}, {"nome": "Lia"}]
    mundo = config.ler_json(pastas[-1] / "dados.json").get("mundo", [])
    return [{"nome": c["nome"], "codigo": c["codigo"]} for c in mundo[::-1][:n]] or [{"nome": "Vega"}, {"nome": "Lia"}]


def linha_do_tempo(obra: str, sem_voz: bool, motor: str | None = None) -> tuple[dict, dict]:
    rot = ROTEIROS[obra]
    falas = elevenlabs.gerar_falas({"cenas": [{"id": e["id"], "fala": e["fala"]} for e in rot["etapas"]]}, sem_voz, motor)
    t, etapas = 0.0, []
    for e in rot["etapas"]:
        f = falas[e["id"]]
        ini, fala_ini = t, t + e.get("fala_em", INICIO_FALA)
        fim = max(fala_ini + f["duracao"] + SOBRA, ini + e["min"])
        etapas.append({k: e.get(k) for k in ("id", "etapa", "sol", "titulo", "sub")}
                      | {"ini": round(ini, 3), "fim": round(fim, 3), "fala_ini": round(fala_ini, 3),
                         "palavras": [{"p": w["p"], "i": round(fala_ini + w["i"], 3), "f": round(fala_ini + w["f"], 3)}
                                      for w in f.get("palavras", [])]})
        t = fim
    info = {"obra": obra, "nome": rot["nome"], "planoR": rot.get("planoR"), "etapas": etapas, "duracao": round(t + 0.3, 3),
            "colonos": colonos_recentes()}
    if rot.get("convidados"):   # gente que ainda não está no mundo do último episódio (ex.: cadastrou depois dele)
        info["convidados"] = rot["convidados"]
    return info, falas


async def _gerar(obra: str, previa: list[float] | None, sem_voz: bool, abas: int = 3, capa: bool = False, motor: str | None = None):
    destino = config.SAIDA / "construcao" / obra
    destino.mkdir(parents=True, exist_ok=True)
    info, falas = linha_do_tempo(obra, sem_voz or bool(previa) or capa, motor)
    pastas = sorted(p for p in config.SAIDA.glob("ep[0-9][0-9][0-9]") if (p / "linha_do_tempo.json").exists())
    ep = montar_ep(pastas[-1])   # só para carregar o diretor.js (fonte, cores, texto); a cena é toda da obra
    srv, url = servidor()
    quadros = destino / "quadros"
    try:
        async with async_playwright() as pw:
            browser, _ = await abrir_navegador(pw)

            async def aba():
                pagina, _ = await nova_aba(browser, url, ep)
                await pagina.add_script_tag(url="construcao.js")
                if (config.FABRICA / f"construcao_{obra}.js").exists():   # cena própria da obra (a antena mora no construcao.js)
                    await pagina.add_script_tag(url=f"construcao_{obra}.js")
                if (config.FABRICA / f"construcao_{obra}_2.js").exists():   # obra grande, dividida em dois arquivos
                    await pagina.add_script_tag(url=f"construcao_{obra}_2.js")
                await pagina.wait_for_function("typeof window.carregarConstrucao === 'function'")
                return pagina, await pagina.evaluate("i => carregarConstrucao(i)", info)

            if capa:   # capa vertical (IG/TikTok) + thumb do YouTube
                pagina, _ = await aba()
                c = ROTEIROS[obra]["capa"]
                u = await pagina.evaluate("([t, p, l]) => (desenharCapa(t, p, l), document.getElementById('tela').toDataURL('image/png'))",
                                          [c["t"], c["plano"], c["linhas"]])
                arq = destino / "capa_vertical.png"
                _gravar(arq, u)
                th = c["thumb"]
                u = await pagina.evaluate("([t, p, l, y]) => (desenharThumb(t, p, l, y), document.getElementById('tela').toDataURL('image/png'))",
                                          [c["t"], th["plano"], th["linhas"], th["y0"]])
                bruto = destino / "_thumb_bruto.png"
                _gravar(bruto, u)
                await browser.close()
                thumb = destino / "thumb_youtube.png"   # 1280x720: a faixa 16:9 do quadro
                ffmpeg("-y", "-i", bruto.name, "-vf", f"crop=1080:608:0:{th['y0']},scale=1280:720:flags=neighbor",
                       "-frames:v", "1", thumb.name, cwd=destino)
                bruto.unlink(missing_ok=True)
                return [arq, thumb]

            if previa:
                pagina, _ = await aba()
                saidas = []
                for t in previa:
                    u = await pagina.evaluate("t => (desenharConstrucao(t), document.getElementById('tela').toDataURL('image/png'))", t)
                    arq = destino / f"previa_{t:05.1f}s.png"
                    _gravar(arq, u)
                    saidas.append(arq)
                await browser.close()
                return saidas

            shutil.rmtree(quadros, ignore_errors=True)
            quadros.mkdir()
            paginas = [await aba() for _ in range(abas)]
            total = paginas[0][1]["quadros"]
            print(f"  {info['nome']}: {info['duracao']:.1f}s · {total} quadros · {abas} abas")
            faixa, inicio = -(-total // abas), time.time()

            async def trabalhar(pagina, de, ate):
                for i in range(de, ate, 6):
                    urls = await pagina.evaluate(
                        "([a, b]) => { const r = []; for (let i = a; i < b; i++) r.push(quadroConstrucao(i)); return r; }",
                        [i, min(i + 6, ate)])
                    for k, u in enumerate(urls):
                        _gravar(quadros / f"{i + k:05d}.jpg", u)

            await asyncio.gather(*(trabalhar(p, j * faixa, min(total, (j + 1) * faixa)) for j, (p, _) in enumerate(paginas)))
            await browser.close()
            print(f"  filmado em {time.time() - inicio:.0f}s")
    finally:
        srv.shutdown()

    musica = destino / "musica.wav"
    if ROTEIROS[obra].get("musica") == "natal":   # especial de Natal: trilha própria com melodias de domínio público
        import musica_natal
        troca = next((e["ini"] for e in info["etapas"] if e["id"] == ROTEIROS[obra].get("musica_troca")), info["duracao"] * 0.7)
        musica_natal.gerar(musica, info["duracao"], troca)
    else:
        gerar_musica(musica, info["duracao"], estilo=getattr(config, "MUSICA_ESTILO_EXTRAS", None))   # extras: trilha com pulso
    som = musica
    trilha = [{"audio": falas[e["id"]]["audio"], "fala_inicio": e["fala_ini"]} for e in info["etapas"] if falas[e["id"]].get("audio")]
    if trilha:
        narracao, som = destino / "narracao.wav", destino / "mix.wav"
        gerar_narracao(narracao, {"cenas": trilha, "duracao": info["duracao"]})
        mixar(musica, narracao, som, True)
        narracao.unlink(missing_ok=True)
    final = destino / f"construcao_{obra}.mp4"
    ffmpeg("-framerate", config.FPS, "-i", f"{quadros.name}/%05d.jpg", "-i", som.name,
           "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", config.FPS,
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final.name, cwd=destino)
    shutil.rmtree(quadros, ignore_errors=True)
    musica.unlink(missing_ok=True)
    if som != musica:
        som.unlink(missing_ok=True)
    (destino / f"construcao_{obra}.txt").write_text(ROTEIROS[obra]["legenda"], encoding="utf-8")
    return final


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--obra", choices=sorted(ROTEIROS), default="antena")
    ap.add_argument("--previa", type=float, nargs="+", metavar="SEGUNDOS")
    ap.add_argument("--sem-voz", action="store_true")
    ap.add_argument("--abas", type=int, default=3)
    ap.add_argument("--capa", action="store_true", help="só a capa vertical e a thumb do YouTube")
    ap.add_argument("--voz", choices=["elevenlabs", "gemini"], help="motor da narração (padrão: VOZ_MOTOR do .env)")
    a = ap.parse_args()
    r = asyncio.run(_gerar(a.obra, a.previa, a.sem_voz, a.abas, a.capa, a.voz))
    for p in (r if isinstance(r, list) else [r]):
        print(p)
