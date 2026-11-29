# Molde de uma Parte da "Expedição Norte"

Baseado só na **arquitetura de retenção** do vídeo de referência (nada do tema, objetos, falas ou números dele).
Duração-alvo: **8 a 13 min**. Uma virada a cada 60–90 s. Narração em 2ª pessoa, frases curtíssimas.

| % | Bloco | Campos para preencher (no nosso universo) |
|---|---|---|
| 0–1% | **Gancho** | `SOL __ · __:__` + o evento já acontecendo (ex.: a voz da base some no meio da palavra). Visual: o detalhe exato (relógio, rádio, painel). |
| 1–4% | **Prazo** | Limite curto e concreto (`__ minutos` até a tempestade, `__ % de oxigênio`). Planta o **elemento que volta no fim** (personagem, código, protocolo do rover). |
| 4–7% | **Ponto sem volta** | Você fecha a barraca / desce / sai do rover. A informação de fora chega **cortada** (loop 1). |
| 7–24% | **Inventário** | Lista com números da bíblia (O₂, água, rações, bateria, alcance do rádio). Ritmo de checklist. Fecha com **UMA anomalia** (loop principal). |
| 24–40% | **Regras do jogo** | 1–2 **fatos reais** de Marte que viram regra prática + frase contraintuitiva ("o perigo não é __, é __"). |
| 40–55% | **Crise 1 (física)** | Algo essencial falha (aquecedor, vedação, roda). Sensação no corpo. Conserto braçal. |
| 55–65% | **Respiro/rotina** | "De novo e de novo": filtro, contagem, a semente do VinnY. Dicas práticas. |
| 65–72% | **Crise 2 (cabeça)** | Silêncio, estática, ouvir vozes no chiado. Reenquadramento: "__ vocês têm. Nunca foi esse o problema." |
| 72–80% | **Crise 3 (mistério)** | Sinal que quebra o padrão (pulsos, marcas, tique). Não dá para ver o que é. |
| 80–88% | **Crise 4 + ameaça interna** | Um erro pequeno e o perigo vem de você mesmo (conta errada, válvula aberta). |
| 88–95% | **Marco final** | O marco do título chega. Informação nova reabre a dúvida. Você **escolhe esperar**. |
| 95–100% | **Payoff + twist + dilema** | O elemento do começo volta do jeito errado. Pergunta de **duas opções**: "Você __ ou __?" |

## Campos da Parte (preencher antes de escrever)
- **Relógio-motivo** (horário/código que volta 2–3 vezes):
- **Elemento plantado no 1–4%** (volta no fim):
- **Anomalia do inventário** (loop principal):
- **Fatos reais** (mín. 2):
- **Loops abertos** (mín. 3, pelo menos 1 fica para a próxima parte):
- **Cruzamento com os Shorts** (se houver):
- **Twist:**
- **Pergunta binária** (igual no fim do vídeo e na descrição):

## Visual (motor/)
Pixel art da série, paleta escura e dessaturada, 16:9. Legenda gigante em CAIXA ALTA, em blocos de 2–4 palavras,
sincronizada com a voz (fala de personagem entre aspas, na cor dele). Relógio fixo no canto e medidores.

**Ritmo de imagem (lição da Parte 1: o público saiu aos 0:38, num painel parado por 18 s):**
- A câmera corta sozinha: cada fala vira **tomadas de 2–4 s** (geral → médio → close), escolhidas pelo que a fala
  diz (palavras-chave dos focos em `motor/longo.js`, `FOCOS`). Para forçar: `"cam": ["muro", "acamp"]` na fala.
- **Nenhum cenário parado mais de ~15 s.** Explicação longa = trocar de cenário no meio (o `--md` avisa).
- **No primeiro minuto, nenhuma fala acima de ~9 s.** Regra nova = mostrar a consequência, não ler o painel.
- Todo cenário tem algo se mexendo (vento, gente trabalhando, texto digitando, ponteiro).
- Fala tensa (`[urgent]`, `[tense]`, `[scared]`…) = câmera na mão e aproximação mais rápida.

**Ritmo de voz e emoção (lição da Parte 2, 1ª versão "rápida demais, sem tensão"):** no roteiro.json, `"ritmo": "tenso"`
e `"estabilidade": 0.0` (v3 Creative). O motor desacelera o narrador (0,92; sussurro 0,89; corrida 1,0), dá pausa por
emoção (corrida 0,45 s; tenso 0,95 s; sussurro 1,15 s; fim de capítulo +1,3 s) e `"revela": true` põe subida + impacto
antes da fala. No texto: `[short pause]`, `[pause]`, `[long pause]`, `[exhales]`, `[gulps]`, `[gasps]`, `[sighs]` e
reticências dentro da frase. A imagem acompanha: cor por clima, vinheta que pulsa com o coração na tensão, poeira no ar,
grão, título de capítulo e legenda menor no sussurro e tremendo na corrida. O 1º minuto continua cortando a cada 2–4 s.

**Som (ambientação):** narração + ambiente estéreo por cenário (vento, tempestade, barraca, capacete, passos) +
trilha por clima (tensão / calma / mistério, escolhida pelas marcas de emoção) + whoosh nas trocas de cenário e
impacto grave em cada capítulo. O som é dito uma vez e age sozinho nas pausas.

## Embalagem
- Título: `[gerúndio] + [tempo/quantidade extrema] + [situação-limite] (Parte N)`.
- Thumb: selo PARTE N, um elemento central, pouco texto.
- Descrição (nesta ordem): 2 linhas de gancho (aparecem na busca, com "Marte" e "sobrevivência") → ▶ O QUE
  ACONTECE (mini-trailer em 2ª pessoa) → ❓ a pergunta binária + "Comenta A ou B" → 🧩 pistas (gera teoria) →
  ⏱ capítulos → 🔬 fatos reais → 🚀 a colônia (Shorts, cruzamento, "link no perfil do canal") → 🎧 fone → hashtags.
  Sem link externo (o canal ainda não libera); nada de "<" ou ">".
- Capítulos com nomes que são mini-ganchos ("Sol 11 · 19:42 — O RÁDIO CAI").

## Checklist de aprovação (rodar em toda parte)
- [ ] Primeira frase: detalhe hiperespecífico + evento já acontecendo?
- [ ] Prazo concreto até 4%?
- [ ] Algo plantado no começo volta no final com virada?
- [ ] ≥ 3 loops abertos, ≥ 1 fica para a próxima parte?
- [ ] ≥ 2 fatos reais e úteis dentro da história?
- [ ] Virada a cada 60–90 s?
- [ ] ≥ 1 respiro/rotina entre as crises?
- [ ] Tudo em 2ª pessoa, sem metalinguagem?
- [ ] Termina em pergunta de DUAS opções, repetida na descrição?
- [ ] Nada do vídeo de referência reaproveitado?
- [ ] Bate com a bíblia (números, linha do tempo, cruzamento com os Shorts)?
