# Expedição Norte · Parte 10: A voz que aprendeu seu nome

Você é o **VinnY** (o nome só aparece pelo rádio). Parceiro: **Batata**. Duração real: **8:29**.

Voz: narrador intenso (eleven_v3, emoção entre [colchetes]); a Vega e o Batata pelo rádio. Os sons são ditos uma vez e depois agem sozinhos, nas pausas.

## Campos do molde

- **Relógio-motivo:** Sol 15, de 02:54 a ~03:20. O ar à vista no HUD, embaçado pelas gotas do visor
- **Plantado no início:** A semente no bolso esquerdo do VinnY, comentada pelo intercom na corrida (volta no teste); o rover a 5 km/h (Parte 1)
- **Anomalia:** A caixa de emergência fala com a voz do Batata, que não disse nada
- **Fatos reais:** Balizas de emergência transmitem sozinhas em 406 MHz por pelo menos 48 horas (sistema Cospas-Sarsat); Os astronautas da Apollo andavam aos pulinhos (o 'bunny hop') na gravidade baixa; Marte tem 38% da gravidade da Terra; Navegação estimada: posição calculada só com velocidade x tempo (dead reckoning); No vácuo e no ar fino o som quase não anda, mas passa por sólidos: dois capacetes encostados transmitem a voz pelo vidro
- **Loops abertos:** Como a falsa Vega sabia que eles iam para a caixa; Desde quando ela escuta o intercom; O décimo terceiro monte; Quem escreve com a letra do Batata (continua aberto)
- **Cruzamento com os Shorts:** APROVADO 17/12: a colônia capta a baliza e monta uma equipe de resgate liderada por Enzo Gabriel, com Daniel Silva (@DanielSilva-f4b1x, pediu missão secreta no ep. 21) na equipe,, Piloto de Rover (andarilho @EnzoGabriel-o8j6c, que pediu missão especial). Nos Shorts: o ep. depois da Parte 10 mostra a colônia recebendo a baliza e o Enzo saindo com o rover. Combinar o momento com o dono
- **Twist:** Pelo rádio da colônia, a voz do VinnY diz 'Não mandem ninguém. Eu estou seguro.' O Batata: 'Isso não saiu daqui.' A voz: 'Mas vai sair.' Doze montes chegando, e aparece um décimo terceiro
- **Pergunta final:** Vocês transmitem o aviso para o Enzo e a colônia, sabendo que ela escuta e aprende... ou ficam em silêncio, e o resgate segue a baliza direto até ela?

## Blueprint de tensão

- **Gancho paradoxal:** Rádio desligado. Ninguém falou. E a voz que sai da caixa é a sua
- **Contador de realidade:** As gotas que embaçam o visor por cima dos números do HUD; o VinnY limpa o vidro com a luva para ler o ar → mede O ar que resta (respiração ofegante = mais gotas)
- **Alívio:** A conta do rover: 5 km/h, 15 min não dá. A Vega do 'fica parado' mentiu, e vocês estão indo para o lado certo → **custo:** Pergunta nova: como a falsa sabia para onde vocês iam?
- **Alívio:** A caixa abre por rádio e tem cilindro novo: o ar sobe de minutos para horas → **custo:** Antes de tocar no cilindro, a caixa agradece com a voz do Batata; e ao tirar o cilindro a baliza começa a transmitir sozinha e os doze montes viram juntos
- **Alívio:** Longe da baliza, no silêncio, o VinnY faz o teste e pega a falsa → **custo:** A resposta mostra que ela ouve o intercom: não existe mais conversa segura
- **Regra do mundo:** O VinnY pergunta pelo rádio algo que nunca foi dito no rádio, só no intercom: onde está a semente → Ela responde com a voz do VinnY: 'no bolso esquerdo'. Ela escuta também o intercom de curto alcance (Tudo o que os dois falaram em 9 partes, até entre eles, está com ela, e agora ela fala com a colônia)
- **Dilema:** A) TRANSMITIR o aviso para o Enzo e a colônia, perde Ela escuta e aprende como a colônia fala; o rádio chama os montes para vocês · B) SILÊNCIO TOTAL, risco O Enzo e o resgate seguem a baliza, e a voz falsa do VinnY continua no canal da colônia

## Roteiro


### 0:00 (0%) · EU NÃO FALEI ISSO

- `0:00` [caixaVoz · _nova=True, fase=flash] SOL 15 · 03:03 **(VINNY, rádio)** — [whispers] Batata... [short pause] não abre. 🔊 estatica  
  **BATATA... NÃO ABRE.**
- `0:02` [caixaVoz · _nova=True, fase=olha] SOL 15 · 03:03 **(VINNY, intercom)** — [whispers] Eu não falei isso. 🔊 ronco  
  **EU NÃO FALEI ISSO.**
- `0:05` [acao · _nova=True, a=doisNoEscuro] SOL 15 · 03:03 — [tense] Você é o VinnY, botânico da colônia. Você e o Batata estão perdidos em Marte.  
  **VOCÊ É O VINNY, BOTÂNICO DA COLÔNIA. VOCÊ E O BATATA ESTÃO PERDIDOS EM MARTE.**
- `0:11` [mapa · _nova=True, modo=distancia] SOL 15 · 03:03 — [tense] Quarenta e cinco quilômetros de casa. [short pause] O rover voltou sem vocês.  
  **QUARENTA E CINCO QUILÔMETROS DE CASA. O ROVER VOLTOU SEM VOCÊS.**
- `0:16` [duasVegas · _nova=True, lado=True] SOL 15 · 03:03 — [serious] O ar acaba em dezesseis minutos. [short pause] E tem duas Vegas no rádio.  
  **O AR ACABA EM DEZESSEIS MINUTOS. E TEM DUAS VEGAS NO RÁDIO.**
- `0:20` [duasVegas · _nova=True, interferencia=True] SOL 15 · 03:03 — [whispers] A comandante da colônia. [short pause] Duas vezes. [short pause] Uma delas não é humana.  
  **A COMANDANTE DA COLÔNIA. DUAS VEZES. UMA DELAS NÃO É HUMANA.**
- `0:26` [acao · _nova=True, a=rebobina] SOL 15 · 03:03 — [serious] Nove minutos antes. 🔊 whoosh  
  **NOVE MINUTOS ANTES.**

### 0:28 (6%) · SEISCENTOS METROS

- `0:28` [corrida · _nova=True, modo=pulinhos] SOL 15 · 02:54 — [breathless] Vocês correm para o leste. [short pause] Seiscentos metros no escuro. 🔊 batida  
  **VOCÊS CORREM PARA O LESTE. SEISCENTOS METROS NO ESCURO.**
- `0:32` [fato · fato=bunnyhop, _nova=True] SOL 15 · 02:54 — [tense] Aos pulinhos, como os astronautas na Lua. [short pause] Gasta menos ar.  
  **AOS PULINHOS, COMO OS ASTRONAUTAS NA LUA. GASTA MENOS AR.**
- `0:37` [mapaVermes · _nova_vermes=True, vem=True] SOL 15 · 02:54 — [tense] Mas correr faz o chão tremer. [pause] Fora do pulso de sete segundos. 🔊 pulso  
  **MAS CORRER FAZ O CHÃO TREMER. FORA DO PULSO DE SETE SEGUNDOS.**
- `0:42` [mapaVermes · _nova_vermes=True, doze=True] SOL 15 · 02:54 — [uneasy] E lá atrás, os doze montes de areia viram para vocês. 🔊 ronco  
  **E LÁ ATRÁS, OS DOZE MONTES DE AREIA VIRAM PARA VOCÊS.**
- `0:48` [acao · _nova=True, a=batataAponta] SOL 15 · 02:54 **(BATATA, intercom)** — [breathless] Respira devagar, VinnY. [short pause] Você embaça o visor inteiro.  
  **RESPIRA DEVAGAR, VINNY. VOCÊ EMBAÇA O VISOR INTEIRO.**
- `0:52` [gotas · _nova=True, sobreHud=True, n=3] SOL 15 · 02:54 — [tense] A cada respirada, uma gota no vidro. [short pause] Bem em cima do número do ar. 🔊 gota  
  **A CADA RESPIRADA, UMA GOTA NO VIDRO. BEM EM CIMA DO NÚMERO DO AR.**
- `0:57` [acao · _nova=True, a=batataOlhaBolso] SOL 15 · 02:54 **(BATATA, intercom)** — [breathless] A semente tá contigo? [short pause] Não vai perder aquilo agora.  
  **A SEMENTE TÁ CONTIGO? NÃO VAI PERDER AQUILO AGORA.**
- `1:02` [semente · _nova=True, bolso=True] SOL 15 · 02:54 **(VINNY, intercom)** — [breathless] Bolso esquerdo. [short pause] Do lado do coração. [short pause] Onde mais?  
  **BOLSO ESQUERDO. DO LADO DO CORAÇÃO. ONDE MAIS?**
- `1:07` [acao · _nova=True, a=intercomLuz] SOL 15 · 02:54 — [tense] Pelo intercom. [short pause] O canal curto, de capacete para capacete. [short pause] O que não chama ninguém.  
  **PELO INTERCOM. O CANAL CURTO, DE CAPACETE PARA CAPACETE. O QUE NÃO CHAMA NINGUÉM.**

### 1:13 (15%) · O ROVER IMPOSSÍVEL

- `1:13` [duasVegas · _nova=True, fala=b] SOL 15 · 02:54 **(VEGA, rádio)** — [radio] VinnY, parem! [short pause] O rover chega em quinze minutos. Fiquem onde estão. 🔊 estatica  
  **VINNY, PAREM! O ROVER CHEGA EM QUINZE MINUTOS. FIQUEM ONDE ESTÃO.**
- `1:20` [duasVegas · _nova=True, fala=a] SOL 15 · 02:54 **(VEGA, rádio)** — [radio] Não parem. [short pause] A caixa. [short pause] Seiscentos metros a leste.  
  **NÃO PAREM. A CAIXA. SEISCENTOS METROS A LESTE.**
- `1:26` [duasVegas · _nova=True, lado=True] SOL 15 · 02:54 — [tense] As duas com a mesma voz. [short pause] As duas sabem a senha da estufa.  
  **AS DUAS COM A MESMA VOZ. AS DUAS SABEM A SENHA DA ESTUFA.**
- `1:30` [acao · _nova=True, a=contaDedos] SOL 15 · 02:54 **(VINNY, intercom)** — [breathless] Quinze minutos. [short pause] De onde, Batata? [pause] O rover anda cinco por hora.  
  **QUINZE MINUTOS. DE ONDE, BATATA? O ROVER ANDA CINCO POR HORA.**
- `1:36` [fato · fato=deadreckoning, _nova=True] SOL 15 · 02:54 — [tense] Você faz a conta correndo. [short pause] Cinco quilômetros por hora... em quinze minutos... dá um quilômetro e um quarto.  
  **VOCÊ FAZ A CONTA CORRENDO. CINCO QUILÔMETROS POR HORA... EM QUINZE MINUTOS... DÁ UM QUILÔMETRO E UM QUARTO.**
- `1:43` [mapa · _nova=True, modo=conta] SOL 15 · 02:54 — [serious] E a colônia está a quarenta e cinco.  
  **E A COLÔNIA ESTÁ A QUARENTA E CINCO.**
- `1:46` [acao · _nova=True, a=batataPara] SOL 15 · 02:54 **(BATATA, intercom)** — [breathless] Então a do fica parado... [short pause] mentiu.  
  **ENTÃO A DO FICA PARADO... MENTIU.**
- `1:49` [duasVegas · _nova=True, apagaB=True] SOL 15 · 02:54 — [tense] Uma pergunta fechada. [pause] Mas abre outra.  
  **UMA PERGUNTA FECHADA. MAS ABRE OUTRA.**
- `1:55` [acao · _nova=True, a=olhamAtras] SOL 15 · 02:54 — [whispers] Como ela sabia que vocês iam para a caixa? [short pause] Ninguém disse isso no rádio. 🔊 tic  
  **COMO ELA SABIA QUE VOCÊS IAM PARA A CAIXA? NINGUÉM DISSE ISSO NO RÁDIO.**
- `2:00` [corrida · _nova=True, modo=pulinhos, perto=True] SOL 15 · 02:54 **(BATATA, intercom)** — [breathless] Corre, VinnY. [short pause] Pensa depois.  
  **CORRE, VINNY. PENSA DEPOIS.**

### 2:04 (24%) · A CAIXA RESPONDE

- `2:04` [caixaVoz · _nova=True, fase=chega] SOL 15 · 03:02 — [tense] Uma luz verde no chão. [short pause] A caixa de emergência. [short pause] Laranja, do tamanho de um baú.  
  **UMA LUZ VERDE NO CHÃO. A CAIXA DE EMERGÊNCIA. LARANJA, DO TAMANHO DE UM BAÚ.**
- `2:12` [caixaVoz · _nova=True, fase=tela] SOL 15 · 03:02 — [tense] Trancada. [short pause] Uma tela pequena: código de rádio para abrir.  
  **TRANCADA. UMA TELA PEQUENA: CÓDIGO DE RÁDIO PARA ABRIR.**
- `2:17` [acao · _nova=True, a=batataTela] SOL 15 · 03:02 **(BATATA, intercom)** — [breathless] Código por rádio... [short pause] É chamar todos eles pra cá.  
  **CÓDIGO POR RÁDIO... É CHAMAR TODOS ELES PRA CÁ.**
- `2:21` [gotas · _nova=True, sobreHud=True, n=6] SOL 15 · 03:02 — [tense] Seis minutos de ar. [pause] Não tem outra porta. 🔊 gota, gota  
  **SEIS MINUTOS DE AR. NÃO TEM OUTRA PORTA.**
- `2:26` [gotas · _nova=True, limpa=True, n=6] SOL 15 · 03:02 — [tense] Você encosta a luva no visor. [short pause] Limpa as gotas. [short pause] Cinco minutos e meio.  
  **VOCÊ ENCOSTA A LUVA NO VISOR. LIMPA AS GOTAS. CINCO MINUTOS E MEIO.**
- `2:32` [caixaVoz · _nova=True, fase=flash] SOL 15 · 03:02 **(VINNY, rádio)** — [whispers] Batata... [short pause] não abre. 🔊 estatica  
  **BATATA... NÃO ABRE.**
- `2:36` [caixaVoz · _nova=True, fase=olha] SOL 15 · 03:02 — [tense] A voz sai do alto-falante da caixa. [pause] É a sua voz. 🔊 ronco  
  **A VOZ SAI DO ALTO-FALANTE DA CAIXA. É A SUA VOZ.**
- `2:41` [acao · _nova=True, a=vinnyMaos] SOL 15 · 03:02 **(VINNY, intercom)** — [whispers] Eu não falei isso.  
  **EU NÃO FALEI ISSO.**
- `2:44` [acao · _nova=True, a=batataDigita] SOL 15 · 03:02 **(BATATA, intercom)** — [breathless] Eu sei. [pause] Por isso mesmo eu vou abrir.  
  **EU SEI. POR ISSO MESMO EU VOU ABRIR.**
- `2:47` [caixaVoz · _nova=True, fase=abre] SOL 15 · 03:02 — [tense] O Batata manda o código. [short pause] Três bipes no rádio. [short pause] A trava estala. 🔊 bipe, estalo  
  **O BATATA MANDA O CÓDIGO. TRÊS BIPES NO RÁDIO. A TRAVA ESTALA.**
- `2:53` [caixaVoz · _nova=True, fase=agradece] SOL 15 · 03:02 **(BATATA, rádio)** — [radio] Obrigado por abrir.  
  **OBRIGADO POR ABRIR.**
- `2:55` [acao · _nova=True, a=batataCalado] SOL 15 · 03:02 — [tense] A voz do Batata. [pause] O Batata está do seu lado. [short pause] De boca fechada. 🔊 pulso  
  **A VOZ DO BATATA. O BATATA ESTÁ DO SEU LADO. DE BOCA FECHADA.**

### 3:02 (36%) · A CAIXA É UM FAROL

- `3:02` [item · item=cilindro, n=2, rotulo=2 H DE AR] SOL 15 · 03:02 — [tense] Dentro: dois cilindros cheios. [short pause] Um filtro novo. [short pause] Duas horas de ar.  
  **DENTRO: DOIS CILINDROS CHEIOS. UM FILTRO NOVO. DUAS HORAS DE AR.**
- `3:09` [acao · _nova=True, a=engataCilindro] SOL 15 · 03:02 — [tense] Você engata o primeiro. [short pause] O ar frio entra. [pause] Mas o visor continua embaçado. 🔊 assobio, clique  
  **VOCÊ ENGATA O PRIMEIRO. O AR FRIO ENTRA. MAS O VISOR CONTINUA EMBAÇADO.**
- `3:17` [caixaVoz · _nova=True, fase=baliza] SOL 15 · 03:02 — [tense] No fundo da caixa, uma luz vermelha acende sozinha. 🔊 bipe  
  **NO FUNDO DA CAIXA, UMA LUZ VERMELHA ACENDE SOZINHA.**
- `3:22` [fato · fato=baliza406, _nova=True] SOL 15 · 03:02 — [serious] A baliza de emergência. [short pause] Quando o cilindro sai, ela começa a transmitir.  
  **A BALIZA DE EMERGÊNCIA. QUANDO O CILINDRO SAI, ELA COMEÇA A TRANSMITIR.**
- `3:27` [fato · fato=baliza406, _nova=True, satelite=True] SOL 15 · 03:02 — [serious] Na Terra, balizas assim chamam socorro por satélite por quarenta e oito horas. [short pause] Sem parar.  
  **NA TERRA, BALIZAS ASSIM CHAMAM SOCORRO POR SATÉLITE POR QUARENTA E OITO HORAS. SEM PARAR.**
- `3:33` [mapaVermes · _nova_vermes=True, caixa=True] SOL 15 · 03:02 — [tense] Aqui ela chama outra coisa. 🔊 ronco  
  **AQUI ELA CHAMA OUTRA COISA.**
- `3:36` [acao · _nova=True, a=puxaBaliza] SOL 15 · 03:02 **(VINNY, intercom)** — [breathless] Desliga isso! [short pause] Arranca, quebra, qualquer coisa!  
  **DESLIGA ISSO! ARRANCA, QUEBRA, QUALQUER COISA!**
- `3:41` [acao · _nova=True, a=balizaLacrada] SOL 15 · 03:02 **(BATATA, intercom)** — [breathless] Tá lacrada no casco, VinnY. [short pause] Foi feita pra ninguém desligar.  
  **TÁ LACRADA NO CASCO, VINNY. FOI FEITA PRA NINGUÉM DESLIGAR.**
- `3:46` [mapaVermes · _nova_vermes=True, caixa=True, vem=True] SOL 15 · 03:02 — [tense] Os doze viram ao mesmo tempo. [pause] Para a caixa.  
  **OS DOZE VIRAM AO MESMO TEMPO. PARA A CAIXA.**
- `3:51` [caixaVoz · _nova=True, fase=farol] SOL 15 · 03:02 — [tense] A caixa que salva vocês... [short pause] também diz onde vocês estão.  
  **A CAIXA QUE SALVA VOCÊS... TAMBÉM DIZ ONDE VOCÊS ESTÃO.**
- `3:56` [acao · _nova=True, a=pegaCilindro] SOL 15 · 03:02 **(BATATA, intercom)** — [breathless] Pega o outro cilindro. [short pause] E sai andando. [short pause] No pulso. 🔊 pulso  
  **PEGA O OUTRO CILINDRO. E SAI ANDANDO. NO PULSO.**

### 4:03 (48%) · NO PULSO

- `4:03` [passoPulso · _nova=True] SOL 15 · 03:06 — [whispers] Três passos curtos a cada pulso. [short pause] Como na trilha. [short pause] Sem correr. 🔊 pulso  
  **TRÊS PASSOS CURTOS A CADA PULSO. COMO NA TRILHA. SEM CORRER.**
- `4:09` [acao · _nova=True, a=balizaLonge] SOL 15 · 03:06 — [tense] Atrás de vocês, a luz vermelha pisca na areia.  
  **ATRÁS DE VOCÊS, A LUZ VERMELHA PISCA NA AREIA.**
- `4:13` [verme · _nova=True, fase=estufa, caixa=True] SOL 15 · 03:06 — [tense] E a areia em volta dela começa a subir. 🔊 areiao  
  **E A AREIA EM VOLTA DELA COMEÇA A SUBIR.**
- `4:16` [acao · _nova=True, a=contaPassos] SOL 15 · 03:06 **(BATATA, intercom)** — [whispers] Não olha. [short pause] Conta comigo. [short pause] Um... dois... três.  
  **NÃO OLHA. CONTA COMIGO. UM... DOIS... TRÊS.**
- `4:23` [verme · _nova=True, fase=engoleCaixa] SOL 15 · 03:06 — [tense] O primeiro monte chega na caixa. [pause] E engole a caixa inteira. 🔊 placas, engole, impacto  
  **O PRIMEIRO MONTE CHEGA NA CAIXA. E ENGOLE A CAIXA INTEIRA.**
- `4:28` [acao · _nova=True, a=balizaSoterrada] SOL 15 · 03:06 — [tense] A luz vermelha some. [short pause] Lá embaixo, ela continua transmitindo. 🔊 bipe  
  **A LUZ VERMELHA SOME. LÁ EMBAIXO, ELA CONTINUA TRANSMITINDO.**
- `4:33` [gotas · _nova=True, sobreHud=True, n=4] SOL 15 · 03:06 — [tense] O seu visor embaça de novo. [short pause] Agora não é o ar. [pause] É você respirando rápido.  
  **O SEU VISOR EMBAÇA DE NOVO. AGORA NÃO É O AR. É VOCÊ RESPIRANDO RÁPIDO.**
- `4:39` [gotas · _nova=True, limpa=True, n=4, pulso=130] SOL 15 · 03:06 — [tense] Você limpa com a luva. [short pause] Duas horas no número. [short pause] E o coração a cento e trinta.  
  **VOCÊ LIMPA COM A LUVA. DUAS HORAS NO NÚMERO. E O CORAÇÃO A CENTO E TRINTA.**

### 4:47 (56%) · A PERGUNTA

- `4:47` [acao · _nova=True, a=paramDunas] SOL 15 · 03:10 — [tense] Trezentos metros depois, o chão para de tremer.  
  **TREZENTOS METROS DEPOIS, O CHÃO PARA DE TREMER.**
- `4:51` [duasVegas · _nova=True, fala=a] SOL 15 · 03:10 **(VEGA, rádio)** — [radio] VinnY. Batata. [short pause] Aqui é a Vega. Estão me ouvindo? 🔊 estatica  
  **VINNY. BATATA. AQUI É A VEGA. ESTÃO ME OUVINDO?**
- `4:57` [acao · _nova=True, a=vinnyIdeia] SOL 15 · 03:10 — [tense] Qual delas? [pause] Você tem uma ideia.  
  **QUAL DELAS? VOCÊ TEM UMA IDEIA.**
- `5:00` [acao · _nova=True, a=dedoNoBotao] SOL 15 · 03:10 — [serious] Ela só repete o que ouviu no rádio. [short pause] Então pergunte algo que nunca passou pelo rádio.  
  **ELA SÓ REPETE O QUE OUVIU NO RÁDIO. ENTÃO PERGUNTE ALGO QUE NUNCA PASSOU PELO RÁDIO.**
- `5:07` [radio · _nova=True, mao=True, aperta=True] SOL 15 · 03:10 **(VINNY, rádio)** — [whispers] Vega. [short pause] Onde eu guardo a semente?  
  **VEGA. ONDE EU GUARDO A SEMENTE?**
- `5:11` [semente · _nova=True, bolso=True] SOL 15 · 03:10 — [tense] A semente só foi assunto pelo intercom. [short pause] Nunca no rádio.  
  **A SEMENTE SÓ FOI ASSUNTO PELO INTERCOM. NUNCA NO RÁDIO.**
- `5:15` [estatica · _nova=True] SOL 15 · 03:10 — [tense] Silêncio. [pause] Um pulso. [pause] Dois. 🔊 pulso, tic  
  **SILÊNCIO. UM PULSO. DOIS.**
- `5:20` [acao · _nova=True, a=vozVinnyRadio] SOL 15 · 03:10 **(VINNY, rádio)** — [radio] [whispers] No bolso esquerdo. [short pause] Do lado do coração.  
  **NO BOLSO ESQUERDO. DO LADO DO CORAÇÃO.**
- `5:26` [semente · _nova=True, bolso=True, treme=True] SOL 15 · 03:10 — [tense] Não é a voz da Vega. [pause] É a sua.  
  **NÃO É A VOZ DA VEGA. É A SUA.**
- `5:29` [acao · _nova=True, a=batataRecua] SOL 15 · 03:10 **(BATATA, intercom)** — [whispers] Ela ouviu... [short pause] o intercom.  
  **ELA OUVIU... O INTERCOM.**
- `5:36` [rainha · _nova=True, sobVoces=True, escuta=True] SOL 15 · 03:10 — [serious] O canal curto. [short pause] O que vocês achavam seguro. [pause] Ela escuta também. 🔊 rugido  
  **O CANAL CURTO. O QUE VOCÊS ACHAVAM SEGURO. ELA ESCUTA TAMBÉM.**
- `5:42` [acao · _nova=True, a=ondasSom] SOL 15 · 03:10 — [tense] Nove partes de conversa. [short pause] Cada piada. [short pause] Cada medo dito baixinho.  
  **NOVE PARTES DE CONVERSA. CADA PIADA. CADA MEDO DITO BAIXINHO.**
- `5:50` [rainha · _nova=True, sobVoces=True] SOL 15 · 03:10 — [tense] Tudo guardado lá embaixo.  
  **TUDO GUARDADO LÁ EMBAIXO.**

### 5:54 (69%) · CAPACETE COM CAPACETE

- `5:54` [acao · _nova=True, a=capacetesEncostam] SOL 15 · 03:12 — [tense] O Batata desliga o intercom. [short pause] E encosta o capacete dele no seu. 🔊 toc  
  **O BATATA DESLIGA O INTERCOM. E ENCOSTA O CAPACETE DELE NO SEU.**
- `5:59` [fato · fato=somSolido, _nova=True] SOL 15 · 03:12 — [serious] No ar fino de Marte, a voz quase não anda. [short pause] Mas passa pelo vidro, de um capacete para o outro.  
  **NO AR FINO DE MARTE, A VOZ QUASE NÃO ANDA. MAS PASSA PELO VIDRO, DE UM CAPACETE PARA O OUTRO.**
- `6:06` [acao · _nova=True, a=capacetesClose] SOL 15 · 03:12 **(BATATA)** — [whispers] Vinho. [short pause] Me escuta.  
  **VINHO. ME ESCUTA.**
- `6:09` [acao · _nova=True, a=capacetesClose, foco=vinny] SOL 15 · 03:12 — [tense] Vinho. [short pause] O apelido que ele só fala assim. [short pause] Cara a cara. [short pause] Nunca no rádio.  
  **VINHO. O APELIDO QUE ELE SÓ FALA ASSIM. CARA A CARA. NUNCA NO RÁDIO.**
- `6:17` [acao · _nova=True, a=capacetesClose] SOL 15 · 03:12 **(BATATA)** — [whispers] Se ela fala com a tua voz... [short pause] ela pode falar com a colônia.  
  **SE ELA FALA COM A TUA VOZ... ELA PODE FALAR COM A COLÔNIA.**
- `6:22` [mapa · _nova=True, modo=baliza] SOL 15 · 03:12 **(VINNY)** — [whispers] Com a baliza tocando lá embaixo... [short pause] a colônia já sabe onde a gente tá.  
  **COM A BALIZA TOCANDO LÁ EMBAIXO... A COLÔNIA JÁ SABE ONDE A GENTE TÁ.**

### 6:29 (76%) · O RESGATE DO ENZO

- `6:29` [radio · _nova=True, colonia=True] SOL 15 · 03:14 **(VEGA, rádio)** — [radio] Expedição Norte, aqui é a colônia. [short pause] Recebemos a baliza. 🔊 estatica  
  **EXPEDIÇÃO NORTE, AQUI É A COLÔNIA. RECEBEMOS A BALIZA.**
- `6:36` [resgate · _nova=True, enzo=True] SOL 15 · 03:14 **(VEGA, rádio)** — [radio] Equipe de resgate mobilizada. [short pause] Enzo Gabriel, piloto de rover, sai agora. [short pause] Com ele, o Daniel Silva. 🔊 motor  
  **EQUIPE DE RESGATE MOBILIZADA. ENZO GABRIEL, PILOTO DE ROVER, SAI AGORA. COM ELE, O DANIEL SILVA.**
- `6:44` [resgate · _nova=True, enzo=True, tela=True] SOL 15 · 03:14 **(VEGA, rádio)** — [radio] Confirmem a posição.  
  **CONFIRMEM A POSIÇÃO.**
- `6:46` [mapa · _nova=True, modo=resgate] SOL 15 · 03:14 — [tense] Resgate a caminho. [pause] Pela primeira vez em quatro sóis, alguém vem buscar vocês.  
  **RESGATE A CAMINHO. PELA PRIMEIRA VEZ EM QUATRO SÓIS, ALGUÉM VEM BUSCAR VOCÊS.**
- `6:54` [verme · _nova=True, fase=corteBaliza] SOL 15 · 03:14 — [tense] Mas o rover deles vai seguir a baliza. [short pause] E a baliza está dentro de um verme.  
  **MAS O ROVER DELES VAI SEGUIR A BALIZA. E A BALIZA ESTÁ DENTRO DE UM VERME.**
- `6:59` [radio · _nova=True, mao=True] SOL 15 · 03:14 — [tense] Você leva a mão ao botão do rádio. [pause] Antes de apertar...  
  **VOCÊ LEVA A MÃO AO BOTÃO DO RÁDIO. ANTES DE APERTAR...**
- `7:03` [gotas · _nova=True, sobreHud=True, n=2] SOL 15 · 03:14 — [tense] Uma gota escorre no visor. [short pause] Você nem limpa.  
  **UMA GOTA ESCORRE NO VISOR. VOCÊ NEM LIMPA.**
- `7:08` [acao · _nova=True, a=vozVinnyRadio, colonia=True] SOL 15 · 03:14 **(VINNY, rádio)** — [radio] Colônia, aqui é o VinnY. [short pause] Não mandem ninguém. [short pause] Eu estou seguro.  
  **COLÔNIA, AQUI É O VINNY. NÃO MANDEM NINGUÉM. EU ESTOU SEGURO.**
- `7:14` [radio · _nova=True, mao=True, semApertar=True] SOL 15 · 03:14 — [tense] A sua voz. [pause] O seu dedo nem encostou no botão.  
  **A SUA VOZ. O SEU DEDO NEM ENCOSTOU NO BOTÃO.**
- `7:18` [acao · _nova=True, a=batataIntercomSusto] SOL 15 · 03:14 **(BATATA, intercom)** — [breathless] Isso não saiu daqui!  
  **ISSO NÃO SAIU DAQUI!**
- `7:21` [rainha · _nova=True, sobVoces=True, boca=True] SOL 15 · 03:14 **(VINNY, rádio)** — [radio] [whispers] Mas vai sair. 🔊 rugido  
  **MAS VAI SAIR.**
- `7:24` [acao · _nova=True, a=batataTapaBoca] SOL 15 · 03:14 — [tense] O Batata gritou pelo intercom. [pause] E ela respondeu.  
  **O BATATA GRITOU PELO INTERCOM. E ELA RESPONDEU.**

### 7:31 (89%) · TRANSMITIR OU SILÊNCIO

- `7:31` [mapaVermes · _nova_vermes=True, vem=True] SOL 15 · 03:16 — [tense] No escuro, os doze montes se levantam. [short pause] Em fila, na direção de vocês. 🔊 ronco  
  **NO ESCURO, OS DOZE MONTES SE LEVANTAM. EM FILA, NA DIREÇÃO DE VOCÊS.**
- `7:38` [mapaVermes · _nova_vermes=True, treze=True] SOL 15 · 03:16 — [uneasy] E atrás deles... [pause] um décimo terceiro. 🔊 pulso  
  **E ATRÁS DELES... UM DÉCIMO TERCEIRO.**
- `7:42` [verme · _nova=True, fase=treze] SOL 15 · 03:16 — [tense] Maior que todos. [short pause] Parado. [short pause] Como quem escuta.  
  **MAIOR QUE TODOS. PARADO. COMO QUEM ESCUTA.**
- `7:47` [resgate · _nova=True, enzo=True, estrada=True] SOL 15 · 03:16 — [tense] O rover do Enzo já saiu da colônia. [short pause] Quarenta e cinco quilômetros de rádio aberto. 🔊 motor  
  **O ROVER DO ENZO JÁ SAIU DA COLÔNIA. QUARENTA E CINCO QUILÔMETROS DE RÁDIO ABERTO.**
- `7:52` [acao · _nova=True, a=capacetesClose] SOL 15 · 03:16 **(BATATA)** — [whispers] Se a gente avisa... [short pause] ela escuta, e aprende como a colônia fala.  
  **SE A GENTE AVISA... ELA ESCUTA, E APRENDE COMO A COLÔNIA FALA.**
- `8:00` [acao · _nova=True, a=capacetesClose, foco=vinny] SOL 15 · 03:16 **(VINNY)** — [whispers] Se a gente cala... [short pause] o Enzo dirige direto pra boca dela.  
  **SE A GENTE CALA... O ENZO DIRIGE DIRETO PRA BOCA DELA.**
- `8:05` [gotas · _nova=True, sobreHud=True, n=5] SOL 15 · 03:16 — [tense] O visor embaça com a sua respiração. [short pause] Gota por gota.  
  **O VISOR EMBAÇA COM A SUA RESPIRAÇÃO. GOTA POR GOTA.**
- `8:11` [radio · _nova=True, mao=True] SOL 15 · 03:16 — [tense] Uma transmissão. [pause] Cinco segundos de rádio. [short pause] Ou nenhuma.  
  **UMA TRANSMISSÃO. CINCO SEGUNDOS DE RÁDIO. OU NENHUMA.**
- `8:16` [pergunta · a=TRANSMITIR · AVISAR O ENZO, b=SILÊNCIO · NÃO ENSINAR NADA] SOL 15 · 03:16 — [serious] Você transmite o aviso para o Enzo, sabendo que ela escuta tudo... [pause] ou fica em silêncio, e o resgate segue a baliza até ela?  
  **VOCÊ TRANSMITE O AVISO PARA O ENZO, SABENDO QUE ELA ESCUTA TUDO... OU FICA EM SILÊNCIO, E O RESGATE SEGUE A BALIZA ATÉ ELA?**

## Ritmo (retenção)

Câmera automática: cada fala vira tomadas de 2–4 s; regra: nenhum cenário parado mais de ~15 s, e no primeiro minuto nenhuma fala acima de ~9 s.

- ⚠ `0:05` fala de 6s no primeiro minuto: quebre em frases curtas
- ⚠ `0:20` fala de 6s no primeiro minuto: quebre em frases curtas

## Checklist

