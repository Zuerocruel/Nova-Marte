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

## Motor de tensão (estudo "Arquitetura de Retenção e Tensão", 09/12/2026)
Do PDF em `Prints de roteiros/` só entrou a **mecânica**: nada do tema, das cenas ou dos números do episódio que ele
analisa. Os 12 blocos acima continuam valendo. Os 5 movimentos abaixo são a camada de cima, e cada um cobre alguns blocos:

| Movimento | Blocos do molde | % | O que não pode faltar |
|---|---|---|---|
| **1. Gancho paradoxal** | Gancho + Prazo | 0–7% | Uma **conta que não fecha** no segundo zero ("dois trajes, três sombras"), com o perigo já em andamento. Sem resumo da parte anterior: quem chegou agora entende pelo HUD e pelo rádio |
| **2. Cerco e contador** | Ponto sem volta + Inventário + Regras | 7–35% | "Você" cria um **contador de realidade** com o que tem na mão: riscos de giz na luva, gotas no visor, nós no cabo, passos entre dois pulsos de 7 s. Ele volta no meio e no fim, e quem assiste aprende a ler junto |
| **3. Alívio tático e virada** | Crise 1 + Respiro + Crise 2 | 35–65% | Toda vitória vem com **um custo novo no mesmo bloco**: o remendo segura, mas gastou a fita; o aquecedor volta, mas come o ar. O risco nunca volta a zero |
| **4. Regra do mundo** | Crise 3 + Crise 4 | 65–88% | Um **teste prático** (bater, apagar a lanterna, jogar uma pedra, contar o pulso) revela **como a ameaça funciona**, sem narrador explicando. Exemplo que já temos: o verme sente o chão tremer. A regra deixa a ameaça **maior** (um verme → a planície inteira é dele) |
| **5. Dilema assimétrico** | Marco + Payoff + Pergunta | 88–100% | As duas opções custam caro e de jeitos diferentes: **A = segura, mas perde algo** (tempo, ar, uma pista); **B = arriscada, com exposição** (o verme, a escuridão). Corte seco no instante da escolha |

**Regras novas (valem da Parte 7 em diante):**
1. **Segundo zero:** a primeira fala traz número, hora ou contagem e o problema já acontecendo. Nada de clima
   genérico, saudação ou "na parte anterior".
2. **Contador de realidade:** pelo menos um por parte, físico e improvisado. O HUD mostra o número, mas quem mede é
   "você", com as mãos. Batata conta e anota (caderno, riscos); VinnY mede pelo corpo e pela semente (gotas, folhas).
3. **Conservação da tensão:** nenhum alívio zera o risco. Se a fala diz "funcionou", a fala seguinte já cobra o preço.
4. **Mostrar com o corpo, não dizer o sentimento:** nada de "você sente medo". Em vez disso: a mão que não para no
   zíper, o O₂ caindo mais rápido porque você respira rápido, o contador que erra.
5. **Causalidade:** ligar as cenas com "mas / só que / por isso" e não com "e depois / então". Se uma cena só vem
   *depois* da outra, sem *por causa* dela, ela sobra.

**Fluxo de trabalho (2 etapas):**
1. **Blueprint:** antes das falas, preencher `campos.tensao` no roteiro.json, a partir do modelo em
   `formato/blueprint.json`. É isso que se mostra ao dono para aprovar a ideia da parte.
2. **Roteiro e auditoria:** escrever as falas e rodar `python motor/auditar.py --parte N`. O motor roda a auditoria
   sozinho antes de gerar a voz e, da Parte 7 em diante, trava se algo for reprovado. Os testes são:
   - segundo zero;
   - blueprint preenchido;
   - contador nos 3 terços da parte;
   - mudança mensurável (HUD, relógio, revelação ou bloco novo) a cada ≤ 90 s;
   - sentimento dito em vez de mostrado;
   - mas/portanto × e depois/então;
   - alívio sem custo;
   - fim na pergunta de duas opções, sem alívio nos últimos 20 s.

   "Atenção" não trava: é para ler e decidir.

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
- [ ] Primeira fala com uma conta que não fecha (gancho paradoxal)?
- [ ] Contador de realidade feito à mão, que volta no início, no meio e no fim?
- [ ] Cada alívio abre um custo novo no mesmo bloco?
- [ ] A regra da ameaça é descoberta por um teste e deixa a ameaça maior?
- [ ] As duas opções finais são assimétricas (A segura com perda, B arriscada com exposição)?
- [ ] `python motor/auditar.py --parte N` sem nenhum ❌?
- [ ] Nada do vídeo de referência reaproveitado?
- [ ] Bate com a bíblia (números, linha do tempo, cruzamento com os Shorts)?
