// Parte 10 ("A voz que aprendeu seu nome") · cenas novas, ações e variações. Só age quando LT.parte === 10.
// Depende de longo.js e parte09.js (usa as peças do P9: noite, rosto, luva, aparelho, monte, anel…).
// Em parte par, 'voce' no colono() = VinnY (verde) e 'vinny' = Batata (laranja): por isso aqui eu/ele são escritos
// direto com a cor certa. VinnY = você (verde), Batata = parceiro (laranja).
(function () {
  const { VB, VV, VG, VERDE, LUVA, CH, setC, noite, anel, falou, rosto, luva, aparelho, monte, mangueira, boca, medir, bota, costas } = P9;
  const VIN = (x, t, o = {}) => colono(x, o.y || CH, t, { quem: 'voce', esc: 3.6, ...o });                // você = VinnY
  const BAT = (x, t, o = {}) => colono(x, o.y || CH, t, { quem: 'vinny', esc: 3.6, fase: 1.4, ...o });    // Batata
  // nos closes o rosto() decide a cor pela chave: 'vinny' = verde, 'voce' = laranja (Batata)
  const rV = (x, y, e, d, t, o) => rosto(x, y, e, 'vinny', d, t, o), rB = (x, y, e, d, t, o) => rosto(x, y, e, 'voce', d, t, o);
  const LARANJA = '#e8742a', VERM = '#ff3b4a';

  // ---------------------------------------------------------------- peças
  // a caixa de emergência laranja, em pé na areia: tampa, tela, alto-falante, baliza vermelha no fundo
  function caixa(x, y, e, t, o = {}) {
    const s = (v) => v * e, ab = o.aberta || 0;
    g.fillStyle = '#140b07'; g.beginPath(); g.ellipse(x, y + s(2), s(46), s(7), 0, 0, Math.PI * 2); g.fill();
    R(x - s(40), y - s(34), s(80), s(34), '#b8561e'); R(x - s(40), y - s(34), s(80), s(4), '#f09048'); R(x - s(40), y - s(6), s(80), s(6), '#7a3410');
    for (const l of [-1, 1]) R(x + l * s(36) - s(3), y - s(34), s(6), s(34), '#8a4016');
    for (let i = 0; i < 6; i++) A(0.8, () => R(x - s(30) + i * s(10), y - s(14), s(6), s(4), i % 2 ? '#f2c230' : '#1b1530'));   // faixa de perigo
    R(x - s(26), y - s(30), s(14), s(10), '#07060f'); A(0.9, () => R(x - s(25), y - s(29), s(12), s(8), o.tela || '#0c3a2a'));      // a tela do código
    if (o.texto) rotulo(o.texto, x - s(19), y - s(25), '#5ef2d0', Math.max(10, s(3.2)));
    for (let i = 0; i < 4; i++) R(x + s(14), y - s(30) + i * s(2.6), s(16), s(1.2), '#3a1808');                                      // alto-falante
    if (o.fala) anel(x + s(22), y - s(26), t, VG, { r: s(28), n: 3, v: 1.6, w: 2 });
    // tampa: gira para trás a partir da dobradiça
    g.save(); g.translate(x - s(40), y - s(34)); g.rotate(-ab * 1.9);
    R(0, -s(8), s(80), s(8), '#d8661e'); R(0, -s(8), s(80), s(2), '#ffb070'); R(s(36), -s(6), s(8), s(4), '#5d6575'); g.restore();
    if (ab > 0.3) {   // dentro: dois cilindros e a baliza
      A(clamp((ab - 0.3) * 2), () => {
        R(x - s(36), y - s(36), s(72), s(4), '#2a1408');
        for (let i = 0; i < (o.cilindros ?? 2); i++) { R(x - s(30) + i * s(16), y - s(48), s(12), s(16), '#e4e6f0'); R(x - s(30) + i * s(16), y - s(40), s(12), s(3), COR.ciano); R(x - s(27) + i * s(16), y - s(52), s(6), s(5), '#6b6f86'); }
        const pisca = o.baliza && Math.floor(t * 2.4) % 2 === 0; R(x + s(18), y - s(46), s(12), s(12), '#3a1818'); circ(x + s(24), y - s(40), s(4), pisca ? VERM : '#5a1a20');
        if (pisca) { brilho(x + s(24), y - s(40), s(40), VERM, 0.8); anel(x + s(24), y - s(40), t, VERM, { r: s(90), n: 3, v: 0.9 }); }
      });
    }
  }
  // uma onda de som saindo de um ponto (o intercom é curto: anéis verdes pequenos)
  const ondaCurta = (x, y, t) => anel(x, y, t, VV, { r: 26, n: 3, v: 1.5, w: 1.5 });
  // o HUD de dentro do capacete visto pelos olhos do VinnY: borda do visor, número do ar e as gotas por cima
  function visorDentro(t, c, ar, gotas, o = {}) {
    noite(t, c, { perto: 0.1 });
    g.save(); g.fillStyle = '#05060c'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 232, 150, 0, 0, Math.PI * 2, true); g.fill('evenodd'); g.restore();
    painel(150, 70, 180, 96, '#07150f'); rotulo('AR', 240, 92, '#5ef2d0', 22); rotulo(ar, 240, 130, o.alerta ? (Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff') : '#5ef2d0', 44);
    if (o.pulso) { painel(330, 190, 120, 50, '#150707'); rotulo('♥ ' + o.pulso, 390, 216, COR.alerta, 28); }
    const limpa = o.limpa || 0;
    for (let i = 0; i < gotas; i++) {   // gotas grandes, embaçando bem em cima do número
      const gx = 160 + hash(i, 2101) * 160, gy = 80 + hash(i, 2102) * 76 + ((t * 6 * hash(i, 2103)) % 16), r = 7 + hash(i, 2104) * 9;
      if (gx < 100 + limpa * 420) continue;
      A(0.55, () => circ(gx, gy, r, '#cfe6f6')); A(0.8, () => circ(gx - r * 0.3, gy - r * 0.3, r * 0.3, '#ffffff'));
    }
    A((0.1 + gotas * 0.03) * (1 - limpa), () => { g.fillStyle = '#dfe8f0'; g.beginPath(); g.ellipse(240, 118, 120, 64, 0, 0, Math.PI * 2); g.fill(); });
    if (limpa > 0 && limpa < 1) luva(lerp(60, 480, limpa), 118, 0.2, 1.5);
  }
  const ceuPreto = () => { R(0, 0, PW, PH, '#07060f'); for (let i = 0; i < 90; i++) R(hash(i, 2201) * PW, hash(i, 2202) * PH, 1, 1, '#4a4a66'); };

  // ================================================================ cena nova: A CAIXA QUE FALA (a promessa da capa)
  CENAS.caixaVoz = function (t, k, p, kf, c) {
    setC(c); const f = p.fase || 'flash';
    noite(t, c, { semColonia: true, perto: f === 'flash' || f === 'olha' ? 0.2 : 0 });
    const doze = f === 'flash' || f === 'olha' || f === 'farol' || f === 'baliza';
    if (doze) for (let i = 0; i < 6; i++) monte(30 + i * 84, 176 + (i % 2) * 4, 0.4, t, { anda: true, dir: i < 3 ? 1 : -1 });
    if (f === 'flash' || f === 'olha') {
      caixa(250, 236, 2.6, t, { fala: c.voz === 'vinny' && t < c.fim, texto: '417' });
      VIN(140, t, { esc: 4.4, pose: 'agacha', dir: 1, y: 240 });
      BAT(400, t, { esc: 4, dir: -1, y: 236 });
      if (f === 'olha') { A(0.5, () => R(0, 0, PW, PH, '#000')); rV(170, 120, 3.2, 1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9, pupX: 1 }); rotulo('RÁDIO DESLIGADO', 360, 60, '#9aa0b5', 26); }
      else rotulo('“NÃO ABRE.”', 250, 70, VG, 44);
      return;
    }
    if (f === 'chega') {   // a luz verde da caixa aparece no escuro; vocês chegando aos pulinhos
      const u = suave(clamp(kf * 1.3)); caixa(360, 230, lerp(1.1, 2.3, u), t, {}); brilho(360, 200, 120, '#5ef2d0', 0.5);
      VIN(lerp(40, 210, u), t, { esc: 3.4, pose: 'anda', y: 232 - Math.abs(Math.sin(t * 6)) * 8 }); BAT(lerp(0, 160, u), t, { esc: 3.4, pose: 'anda', y: 230 - Math.abs(Math.sin(t * 6 + 1)) * 8 });
      return;
    }
    if (f === 'tela') {   // de perto: a tela pede o código por rádio
      R(0, 0, PW, PH, '#2a1408'); R(0, 0, PW, 30, '#b8561e'); for (let i = 0; i < 14; i++) R(i * 36, 236, 20, 14, i % 2 ? '#f2c230' : '#1b1530');
      painel(110, 56, 260, 150, '#07150f'); rotulo('CAIXA DE EMERGÊNCIA', 240, 82, '#5ef2d0', 20); rotulo('ABRIR: CÓDIGO', 240, 122, '#ffffff', 30); rotulo('POR RÁDIO', 240, 156, Math.floor(t * 2) % 2 ? COR.alerta : '#ffffff', 34);
      anel(240, 186, t, COR.alerta, { r: 90, n: 3, v: 0.8 }); return;
    }
    if (f === 'abre') {   // o Batata com o rádio; três bipes, a trava estala, a tampa sobe
      const ab = suave(clamp((kf - 0.55) * 2.2)); caixa(250, 236, 2.4, t, { aberta: ab });
      BAT(110, t, { esc: 4.2, dir: 1, pose: 'estende', mao: { x: 150, y: CH - 96 } }); aparelho(160, 118, 0.9, kf < 0.6, t, { cor: VB });
      if (kf < 0.6) anel(166, 70, t, COR.alerta, { r: 280, n: 5, v: 0.9 }); VIN(400, t, { esc: 4, dir: -1 });
      for (let i = 0; i < 3; i++) A(clamp(kf * 6 - i * 1.2) * (kf < 0.6 ? 1 : 0), () => rotulo('BIP', 170 + i * 50, 40, COR.alerta, 30));
      if (kf > 0.55 && kf < 0.7) A(0.5, () => R(0, 0, PW, PH, '#ffffff')); return;
    }
    if (f === 'agradece') {   // a caixa aberta fala com a voz do Batata; o Batata de boca fechada, olhando
      caixa(250, 236, 2.4, t, { aberta: 1, fala: t < c.fim, baliza: false });
      rB(390, 110, 2.7, -1, t, { olho: 1.3, sobr: 0.9, boca: 0, pupX: -1 }); rotulo('“OBRIGADO POR ABRIR.”', 200, 60, VG, 36); rotulo('BOCA FECHADA', 390, 220, COR.ouro, 24); return;
    }
    if (f === 'baliza' || f === 'farol') {   // a luz vermelha acende no fundo e o sinal varre o deserto
      caixa(240, 236, 2.4, t, { aberta: 1, cilindros: 1, baliza: true }); VIN(110, t, { esc: 4, dir: 1, pose: 'agacha' }); BAT(380, t, { esc: 4, dir: -1 });
      rotulo(f === 'farol' ? 'A CAIXA É UM FAROL' : 'BALIZA LIGADA', 240, 50, f === 'farol' ? COR.alerta : COR.ouro, 40); return;
    }
  };

  // ================================================================ cena nova: O RESGATE DO ENZO (cruzamento com os Shorts)
  CENAS.resgate = function (t, k, p, kf, c) {
    setC(c);
    if (p.estrada) {   // o rover do resgate de noite, faróis acesos, rádio aberto, rumo ao norte
      noite(t, c, { semColonia: true }); const x = lerp(60, 330, kf);
      for (let i = 0; i < 40; i++) A(0.4, () => R(hash(i, 2301) * PW, 222 + hash(i, 2302) * 40, 10, 1, '#4a2e20'));
      feixe(x + 50, 214, 0.05, 220, 0.18, 0.45); g.save(); g.translate(x, 222); g.scale(1.8, 1.8); rover(0, 0, t, { dir: 1, anda: true }); g.restore();
      anel(x + 10, 170, t, COR.alerta, { r: 160, n: 4, v: 0.8 }); rotulo('RÁDIO ABERTO · 45 KM', 240, 50, COR.alerta, 32); return;
    }
    // a garagem da colônia: o Enzo (piloto de rover) e o Daniel sobem no rover; luzes de alerta girando
    const gl = g.createLinearGradient(0, 0, 0, 200); gl.addColorStop(0, '#2a2a3a'); gl.addColorStop(1, '#3a3440'); g.fillStyle = gl; g.fillRect(0, 0, PW, 210); R(0, 210, PW, 60, '#1e1a24');
    for (let i = 0; i < 8; i++) A(0.5, () => R(20 + i * 60, 20, 40, 150, '#24242f')); R(0, 196, PW, 4, '#f2c230');
    const gira = t * 3; for (const lx of [60, 420]) { circ(lx, 30, 8, '#c22f3e'); A(0.5 + 0.5 * Math.sin(gira + lx), () => brilho(lx, 30, 60, '#ff3b4a', 0.7)); }
    const u = suave(clamp(kf * 1.6));
    g.save(); g.translate(300, 212); g.scale(2.4, 2.4); rover(0, 0, t, { dir: 1, anda: kf > 0.7 }); g.restore();
    colono(lerp(120, 250, u), 214, t, { quem: 'voce', esc: 3.2, pose: u < 1 ? 'anda' : 'parado', dir: 1, fase: 3 });
    colono(lerp(0, 96, u), 214, t, { quem: 'vinny', esc: 3.2, pose: u < 1 ? 'anda' : 'parado', dir: 1, fase: 5 });
    POS.push(() => {
      const ex = lerp(120, 250, u) * W / PW, dx = lerp(0, 96, u) * W / PW;
      ctx.globalAlpha = clamp(kf * 4); T('ENZO GABRIEL', ex, 310, 34, '#ffffff'); T('PILOTO DE ROVER', ex, 350, 24, COR.ouro); T('DANIEL SILVA', dx, 330, 30, '#c9ced9'); ctx.globalAlpha = 1;
    });
    if (p.tela) { painel(300, 40, 160, 60, '#07150f'); rotulo('CONFIRMEM POSIÇÃO', 380, 70, Math.floor(t * 2) % 2 ? '#5ef2d0' : '#ffffff', 18); }
    rotulo('RESGATE MOBILIZADO', 180, 60, COR.ouro, 36);
  };

  // ================================================================ ações (uma por fala)
  const AC = {
    doisNoEscuro(t, kf, c) {   // os dois pequenos no meio do deserto, a lanterna e o céu inteiro
      noite(t, c, { semColonia: true }); VIN(220, t, { esc: 2.4, y: 200 }); BAT(260, t, { esc: 2.4, y: 200, dir: -1 }); rotulo('MARTE', 240, 60, '#ffffff', 50);
    },
    rebobina(t, kf, c) {   // o tempo volta: chiado e o relógio rodando para trás
      const f = Math.floor(t * 24); R(0, 0, PW, PH, '#07060f'); for (let i = 0; i < 500; i++) A(0.5, () => R(hash(i, f) * PW, hash(i + 500, f) * PH, 4, 1, '#3a3a4a'));
      const m = Math.round(lerp(3, 54, clamp(kf * 1.3))); rotulo(m < 10 ? `03:0${m}` : `02:${m}`, 240, 120, '#ffffff', 64); rotulo('◀◀ 9 MINUTOS ANTES', 240, 186, COR.ouro, 30);
    },
    batataAponta(t, kf, c) {   // o Batata correndo do lado, aponta para o seu visor
      noite(t, c, { perto: 0.2 }); rB(300, 128, 3.2, -1, t, { boca: 1, fim: c.fim, olho: 1, gotas: 2 }); luva(150, 150, -0.3, 1.3); ondaCurta(300, 70, t);
    },
    batataOlhaBolso(t, kf, c) {   // ele olha para o seu bolso esquerdo
      noite(t, c, { perto: 0.3 }); rB(150, 120, 3, 1, t, { boca: 1, fim: c.fim, olho: 1, pupY: 1.2, pupX: 0.8 }); g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(300, 140, 160, 150, 20); g.fill(); R(330, 190, 50, 40, '#c4c8d6'); R(330, 190, 50, 6, VV); ondaCurta(150, 60, t);
    },
    intercomLuz(t, kf, c) {   // o intercom do capacete: luzinha verde, anel curto que morre em um metro
      noite(t, c); VIN(200, t, { esc: 4 }); BAT(290, t, { esc: 4, dir: -1 }); anel(245, 120, t, VV, { r: 46, n: 4, v: 1.2 }); A(0.5, () => { g.setLineDash([4, 4]); g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(245, 120, 60, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); });
      rotulo('INTERCOM · 1 METRO', 240, 50, VV, 34);
    },
    contaDedos(t, kf, c) {   // você conta nos dedos: cinco, quinze
      noite(t, c, { perto: 0.3 }); rV(140, 126, 3, 1, t, { boca: 1, fim: c.fim, olho: 1.1, sobr: 0.5 }); const n = Math.min(5, 1 + Math.floor(kf * 6)), x = 340, y = 166;
      R(x - 22, y + 14, 44, 100, '#d8dbe6'); g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - 27, y - 28, 54, 44, 12); g.fill();
      for (let i = 0; i < 5; i++) { const h = i < n ? (i === 4 ? 30 : 46) : 8; g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - 30 + i * 12.5, y - 24 - h, 10.5, h + 10, 5); g.fill(); }
      rotulo('5 KM/H', 340, 60, COR.ouro, 40);
    },
    batataPara(t, kf, c) {   // o Batata freia no meio da corrida e olha para trás
      noite(t, c); const u = suave(clamp(kf * 2)); BAT(lerp(180, 240, u), t, { esc: 4.2, pose: u < 1 ? 'anda' : 'parado', dir: 1 }); VIN(lerp(120, 170, u), t, { esc: 4.2, pose: 'anda' }); rotulo('MENTIU', 360, 70, COR.alerta, 44);
    },
    olhamAtras(t, kf, c) {   // de costas, os dois olham para o deserto atrás; os montes ao longe
      noite(t, c, { semColonia: true }); for (let i = 0; i < 4; i++) monte(70 + i * 110, 172, 0.5, t, { anda: true, dir: i % 2 ? 1 : -1 });
      costas(210, 250, 2.6, VV, t); costas(280, 250, 2.6, VB, t + 1); rotulo('?', 245, 90, COR.ouro, 70);
    },
    batataTela(t, kf, c) {   // o Batata lê a tela da caixa, a luz verde no visor
      noite(t, c, { perto: 0.4 }); rB(170, 124, 3.2, 1, t, { boca: 1, fim: c.fim, olho: 0.9, sobr: -0.6 }); brilho(170, 124, 80, '#5ef2d0', 0.3); painel(320, 90, 130, 90, '#07150f'); rotulo('CÓDIGO', 385, 120, '#5ef2d0', 22); rotulo('POR RÁDIO', 385, 150, COR.alerta, 22);
    },
    vinnyMaos(t, kf, c) {   // você levanta as duas mãos, vazias: não fui eu
      noite(t, c, { perto: 0.35 }); rV(240, 126, 3.2, 1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9 }); luva(90, 140 - Math.sin(t * 3) * 4, -1.4, 1.4); luva(390, 140 + Math.sin(t * 3) * 4, Math.PI + 1.4, 1.4);
    },
    batataDigita(t, kf, c) {   // o Batata decide: tira o rádio do cinto
      noite(t, c, { perto: 0.3 }); rB(160, 126, 3.1, 1, t, { boca: 1, fim: c.fim, olho: 0.8, sobr: -0.9 }); const u = suave(clamp(kf * 1.5)); luva(lerp(400, 340, u), lerp(240, 170, u), Math.PI + 0.4, 1.3); aparelho(lerp(380, 330, u), lerp(230, 140, u), 1.4, false, t, { cor: VB });
    },
    batataCalado(t, kf, c) {   // o rosto do Batata, a boca fechada, a voz dele ainda saindo da caixa
      noite(t, c, { perto: 0.5 }); rB(240, 130, 3.8, 1, t, { boca: 0, olho: 1.25, sobr: 1, pupX: 1.2 }); anel(440, 200, t, VG, { r: 70, n: 3 }); rotulo('NÃO FOI ELE', 240, 40, COR.alerta, 34);
    },
    engataCilindro(t, kf, c) {   // a mangueira encaixa no cilindro novo; o ponteiro sobe
      noite(t, c, { perto: 0.55 }); R(90, 80, 60, 150, '#8a8fa4'); R(94, 84, 52, 142, '#e4e6f0'); R(94, 84 + 142 * (1 - 0.95), 52, 142 * 0.95, COR.ciano);
      const u = suave(clamp(kf * 2)); mangueira({ x: lerp(300, 122, u), y: lerp(160, 78, u) }, { x: 400, y: 200 }, t, { barriga: 30 }); luva(lerp(330, 150, u), lerp(170, 76, u), Math.PI, 1.2);
      medir(340, 110, 50, clamp(0.1 + kf), t); rotulo('2 H', 340, 180, COR.ciano, 40);
    },
    puxaBaliza(t, kf, c) {   // você puxa a baliza com as duas mãos; ela não sai
      noite(t, c, { perto: 0.5 }); R(160, 120, 160, 120, '#b8561e'); R(220, 130, 40, 40, '#3a1818'); const pisca = Math.floor(t * 2.4) % 2 === 0; circ(240, 150, 12, pisca ? VERM : '#5a1a20'); if (pisca) brilho(240, 150, 60, VERM, 0.8);
      const tr = Math.sin(t * 30) * 3; luva(170 + tr, 150, 0, 1.3); luva(310 - tr, 150, Math.PI, 1.3); rotulo('NÃO SAI', 240, 60, COR.alerta, 40);
    },
    balizaLacrada(t, kf, c) {   // de perto: parafusos lacrados no casco, a etiqueta 406 MHz
      R(0, 0, PW, PH, '#2a1408'); R(100, 50, 280, 180, '#b8561e'); for (const [x, y] of [[120, 70], [360, 70], [120, 210], [360, 210]]) { circ(x, y, 9, '#5d6575'); seg({ x: x - 5, y: y - 5 }, { x: x + 5, y: y + 5 }, 2, '#1b1530'); A(0.6, () => R(x - 12, y - 2, 24, 4, '#c22f3e')); }
      R(180, 90, 120, 100, '#3a1818'); const pisca = Math.floor(t * 2.4) % 2 === 0; circ(240, 140, 22, pisca ? VERM : '#5a1a20'); if (pisca) brilho(240, 140, 90, VERM, 0.8); rotulo('406 MHZ · LACRADA', 240, 216, '#ffffff', 20);
    },
    pegaCilindro(t, kf, c) {   // o Batata tira o segundo cilindro e prende nas costas
      noite(t, c); caixa(330, 236, 1.8, t, { aberta: 1, cilindros: kf > 0.4 ? 0 : 1, baliza: true }); const u = suave(clamp(kf * 1.8));
      BAT(220, t, { esc: 4.2, dir: 1, pose: 'estende', mao: { x: lerp(300, 250, u), y: lerp(170, 150, u) } }); R(lerp(296, 246, u), lerp(150, 130, u), 14, 30, '#e4e6f0'); VIN(110, t, { esc: 4, dir: 1 });
    },
    balizaLonge(t, kf, c) {   // a luz vermelha pequena lá atrás, piscando na areia
      noite(t, c, { semColonia: true }); const pisca = Math.floor(t * 2.4) % 2 === 0; circ(120, 196, 4, pisca ? VERM : '#5a1a20'); if (pisca) { brilho(120, 196, 50, VERM, 0.8); anel(120, 196, t, VERM, { r: 120, n: 3, v: 0.7 }); }
      costas(330, 250, 2.4, VV, t); costas(390, 250, 2.4, VB, t + 1);
    },
    contaPassos(t, kf, c) {   // os pés no compasso: um, dois, três, e para
      R(0, 0, PW, PH, '#2a1912'); for (let i = 0; i < 120; i++) A(0.5, () => R(hash(i, 2401) * PW, hash(i, 2402) * PH, 4, 1, i % 2 ? '#3e261b' : '#180d08'));
      const n = Math.floor((t - c.plano_ini) * 1.4) % 4; for (let i = 0; i < 3; i++) { const on = i < n; A(on ? 1 : 0.3, () => { bota(110 + i * 130, 220 - (on ? 0 : 10), i % 2 ? VB : VV); }); rotulo(String(i + 1), 110 + i * 130, 60, on ? COR.ouro : '#5a5a6a', 50); }
      brilho(240, 260, 200, VERDE, 0.4 * onda7(t, c.plano_ini));
    },
    balizaSoterrada(t, kf, c) {   // em corte: a caixa dentro do verme, a luz vermelha ainda piscando lá embaixo
      R(0, 0, PW, 80, '#07060f'); const gs = g.createLinearGradient(0, 80, 0, PH); gs.addColorStop(0, '#5a3424'); gs.addColorStop(1, '#0a0608'); g.fillStyle = gs; g.fillRect(0, 80, PW, PH);
      const pts = []; for (let i = 0; i < 26; i++) pts.push({ x: 60 + i * 14, y: 170 + Math.sin(i * 0.4 + t) * 10 }); verme(pts, 28, t, { t7: c.plano_ini, boca: 0 });
      const pisca = Math.floor(t * 2.4) % 2 === 0; circ(240, 170, 6, pisca ? VERM : '#5a1a20'); if (pisca) { brilho(240, 170, 60, VERM, 0.9); anel(240, 170, t, VERM, { r: 200, n: 3, v: 0.6 }); }
      rotulo('AINDA TRANSMITINDO', 240, 50, COR.alerta, 32);
    },
    paramDunas(t, kf, c) {   // os dois param numa crista; a areia lisa, nenhum monte
      noite(t, c, { semColonia: true }); VIN(200, t, { esc: 4, y: 230 }); BAT(270, t, { esc: 4, dir: -1, y: 230 }); rotulo('300 M', 240, 60, '#c9ced9', 40);
    },
    vinnyIdeia(t, kf, c) {   // você para, o olho brilha: uma ideia
      noite(t, c, { perto: 0.4 }); rV(240, 130, 3.6, 1, t, { olho: 1.2, sobr: -0.4, pupX: Math.sin(t * 1.2) }); const q = clamp(kf * 2); A(q, () => { circ(380, 60, 18, COR.ouro); brilho(380, 60, 50, COR.ouro, 0.7); R(375, 78, 10, 10, '#9aa0b5'); });
    },
    dedoNoBotao(t, kf, c) {   // o dedo para em cima do botão vermelho
      noite(t, c, { perto: 0.55 }); aparelho(240, 160, 2.4, false, t, { cor: VV }); luva(lerp(400, 300, suave(clamp(kf * 2))), 160, Math.PI, 1.3, 1); rotulo('PERGUNTA NOVA', 240, 46, COR.ouro, 34);
    },
    vozVinnyRadio(t, kf, c, p) {   // o rádio fala com a SUA voz; o seu rosto parado, de boca fechada
      noite(t, c, { perto: 0.45 }); rV(130, 128, 3.2, 1, t, { boca: 0, olho: 1.3, sobr: 1, pupX: 1.2 }); aparelho(340, 150, 2, true, t, { cor: VV }); anel(352, 50, t, VG, { r: 110, n: 4 });
      if (p.colonia) rotulo('PARA A COLÔNIA', 340, 64, COR.alerta, 30);
    },
    batataRecua(t, kf, c) {   // o Batata dá um passo para trás, a mão no próprio capacete
      noite(t, c); const u = suave(clamp(kf * 2)); BAT(lerp(260, 320, u), t, { esc: 4.4, dir: -1, pose: 'estende', mao: { x: lerp(250, 310, u), y: CH - 132 } }); VIN(170, t, { esc: 4.4, dir: 1 }); anel(lerp(260, 320, u), 90, t, VV, { r: 24, n: 2 });
    },
    ondasSom(t, kf, c) {   // as falas das partes antigas descendo pela areia, como ondas
      R(0, 0, PW, 70, '#07060f'); const gs = g.createLinearGradient(0, 70, 0, PH); gs.addColorStop(0, '#5a3424'); gs.addColorStop(1, '#0a0608'); g.fillStyle = gs; g.fillRect(0, 70, PW, PH);
      const frases = ['“4·1·7”', '“ABRE?”', '“A SEMENTE”', '“BATATA NÃO É FRUTA”', '“SOBE NO PULSO”', '“TÁ COM MEDO?”'];
      frases.forEach((s, i) => { const q = ((t * 0.25 + i / frases.length) % 1); A(1 - q, () => rotulo(s, 90 + (i % 3) * 150, 90 + q * 150, i % 2 ? VG : COR.ouro, 26)); });
      brilho(240, 260, 200, VERDE, 0.3 + 0.3 * onda7(t, c.plano_ini)); rotulo('9 PARTES', 240, 40, '#ffffff', 34);
    },
    capacetesEncostam(t, kf, c) {   // os dois capacetes se aproximam e encostam: toc
      noite(t, c, { perto: 0.4 }); const u = suave(clamp(kf * 1.6)); rV(lerp(110, 193, u), 132, 2.6, 1, t, { olho: 1 }); rB(lerp(370, 287, u), 132, 2.6, -1, t, { olho: 1 });
      if (u > 0.95) { A(1 - clamp((kf - 0.62) * 4), () => rotulo('TOC', 240, 60, '#ffffff', 40)); } rotulo('INTERCOM: OFF', 240, 236, '#9aa0b5', 24);
    },
    capacetesClose(t, kf, c, p) {   // vidro com vidro; a vibração da voz passa de um capacete para o outro
      noite(t, c, { perto: 0.55 }); const fala = c.voz === 'batata' ? 'B' : c.voz === 'vinny' ? 'V' : p.foco === 'vinny' ? 'V' : 'B';
      rV(193, 132, 2.6, 1, t, { boca: fala === 'V' && c.voz ? 1 : 0, fim: c.fim, olho: 1 }); rB(287, 132, 2.6, -1, t, { boca: fala === 'B' && c.voz ? 1 : 0, fim: c.fim, olho: 1 });
      if (c.voz && t < c.fim) for (let i = 0; i < 4; i++) { const q = ((t * 1.6 + i / 4) % 1); A(1 - q, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.arc(240, 108, 6 + q * 18, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(240, 108, 6 + q * 18, Math.PI - 0.8, Math.PI + 0.8); g.stroke(); }); }
      if (/vinho/i.test(c.texto || '')) rotulo('“VINHO”', 240, 50, COR.ouro, 40);
    },
    batataIntercomSusto(t, kf, c) {   // o Batata grita, e a luz do intercom dele está acesa
      noite(t, c, { perto: 0.4 }); const s = Math.sin(t * 25) * 2; rB(220 + s, 126, 3.6, 1, t, { boca: 1, fim: c.fim, olho: 1.35, sobr: 1 }); ondaCurta(220, 50, t); circ(160, 60, 6, VV); brilho(160, 60, 30, VV, 0.8); rotulo('INTERCOM: ON', 360, 60, VV, 26);
    },
    batataTapaBoca(t, kf, c) {   // tarde demais: a luva no visor, na altura da boca
      noite(t, c, { perto: 0.45 }); rB(240, 126, 3.6, 1, t, { boca: 0, olho: 1.25, sobr: 1 }); luva(lerp(420, 300, suave(clamp(kf * 3))), 170, Math.PI + 0.2, 1.4); anel(240, 30, t, VG, { r: 60, n: 2 }); rotulo('ELA OUVIU', 240, 236, COR.alerta, 34);
    },
  };

  // ================================================================ variações, só na Parte 10
  const troca = (nome, f) => { const antiga = CENAS[nome]; CENAS[nome] = function (t, k, p, kf, c) { if (LT.parte !== 10 || f(t, k, p, kf, c) === false) return antiga.call(CENAS, t, k, p, kf, c); setC(c); }; };
  troca('acao', (t, k, p, kf, c) => { setC(c); if (!AC[p.a]) return false; AC[p.a](t, kf, c, p); vento(t, 14, 0.35, '#6a4a44'); });
  troca('corrida', (t, k, p, kf, c) => {   // aos pulinhos, de lado: os dois saltam baixo, a poeira fica no ar
    setC(c); noite(t, c, { semColonia: true }); const x0 = (t * 40) % 60, h = (f) => Math.abs(Math.sin(t * 5 + f)) * 14;
    for (let i = 0; i < 18; i++) A(0.5, () => R(((i * 60 - x0 * 4) % (PW + 60) + PW + 60) % (PW + 60) - 30, 236 + (i % 3) * 8, 14, 2, '#4a2e20'));
    VIN(p.perto ? 230 : 200, t * 1.6, { esc: p.perto ? 5 : 4, pose: 'anda', y: CH - h(0) }); BAT(p.perto ? 120 : 280, t * 1.6, { esc: p.perto ? 4.6 : 4, pose: 'anda', y: CH - h(1.6), dir: 1 });
    for (let i = 0; i < 10; i++) { const q = (t * 1.4 + i / 10) % 1; A(0.5 * (1 - q), () => circ(160 - q * 120, 236 - q * 10, 3 + q * 6, '#b07a54')); }
    if (!p.perto) for (let i = 0; i < 3; i++) monte(40 + i * 40, 180, 0.3, t, { anda: true, dir: 1 });
  });
  troca('mapa', (t, k, p, kf, c) => {   // o mapa da expedição, com a régua e as contas
    setC(c); R(0, 0, PW, PH, '#0a1420'); for (let x = 0; x < PW; x += 24) A(0.35, () => R(x, 0, 1, PH, '#1e3a4e')); for (let y = 0; y < PH; y += 24) A(0.35, () => R(0, y, PW, 1, '#1e3a4e'));
    const V = { x: 90, y: 130 }, C = { x: 410, y: 200 }; circ(V.x, V.y, 7, VV); circ(V.x + 14, V.y + 3, 7, VB); rotulo('VOCÊS', V.x + 6, V.y - 22, '#ffffff', 24); for (let i = 0; i < 5; i++) circ(C.x - 10 + i * 10, C.y, 5, '#c9ced9'); rotulo('COLÔNIA', C.x + 10, C.y + 22, '#ffd98a', 22);
    const u = clamp(kf * 1.5); g.setLineDash([7, 6]); g.strokeStyle = VG; g.lineWidth = 2; g.beginPath(); g.moveTo(C.x - 14, C.y); g.lineTo(lerp(C.x - 14, V.x + 24, u), lerp(C.y, V.y + 4, u)); g.stroke(); g.setLineDash([]);
    if (p.modo === 'distancia') rotulo('45 KM', 250, 150, VG, 44);
    if (p.modo === 'conta') { const r = lerp(C.x - 14, V.x + 24, 1.25 / 45); circ(r, lerp(C.y, V.y + 4, 1.25 / 45), 6, COR.ouro); rotulo('15 MIN = 1,25 KM', 300, 236, COR.ouro, 26); rotulo('45 KM', 250, 130, VG, 36); }
    if (p.modo === 'baliza' || p.modo === 'resgate') { const pisca = Math.floor(t * 2.4) % 2 === 0; circ(140, 150, 5, pisca ? VERM : '#5a1a20'); if (pisca) anel(140, 150, t, VERM, { r: 380, n: 4, v: 0.5 }); rotulo('BALIZA', 140, 176, VERM, 22); }
    if (p.modo === 'resgate') { const rx = lerp(C.x - 30, 220, clamp(kf * 1.2)); g.save(); g.translate(rx, lerp(C.y, 170, clamp(kf * 1.2))); g.scale(1.1, 1.1); rover(0, 0, t, { dir: -1, anda: true }); g.restore(); rotulo('ENZO A CAMINHO', 300, 60, COR.ouro, 32); }
  });
  troca('duasVegas', (t, k, p, kf, c) => {   // as duas metades; na apagaB a do "fica" se desfaz em chiado
    const fala = p.fala === 'a' ? 1 : p.fala === 'b' ? 2 : p.fala; if (!p.interferencia && !p.apagaB && fala === p.fala) return false;
    const antes = LT.parte; LT.parte = 9; CENAS.duasVegas(t, k, { ...p, fala, interferencia: 0, apagaB: 0 }, kf, c); LT.parte = antes;
    if (p.interferencia) for (let i = 0; i < 26; i++) A(0.6, () => R(244 + hash(i, Math.floor(t * 20)) * 228, 34 + hash(i + 40, Math.floor(t * 20)) * 196, 30, 2, VERM));
    if (p.apagaB) { const u = clamp(kf * 1.6), f = Math.floor(t * 16); A(0.85 * u, () => R(244, 34, 228, 196, '#08080c')); for (let i = 0; i < 700 * u; i++) R(244 + hash(i, f) * 222, 34 + hash(i + 900, f) * 194, 6, 2, hash(i, f + 1) > 0.5 ? '#4a4a56' : '#24242c'); A(u, () => rotulo('MENTIU', 358, 132, COR.alerta, 50)); }
  });
  troca('fato', (t, k, p, kf, c) => {
    setC(c);
    if (p.fato === 'bunnyhop') {   // a Lua de 1972 em cinza, o astronauta saltitando; ao lado, Marte com 38%
      R(0, 0, PW, PH, '#05050a'); R(0, 0, 238, PH, '#101018'); R(0, 200, 238, 70, '#7a7a80'); const h = Math.abs(Math.sin(t * 4)) * 26;
      colono(120, 200 - h, t * 2, { quem: 'voce', esc: 2.8, pose: 'anda' }); rotulo('LUA · 16%', 120, 72, '#c9ced9', 28);
      R(242, 200, 238, 70, '#8a4a2c'); R(242, 0, 238, 200, '#2a1824'); colono(360, 200 - h * 0.7, t * 2, { quem: 'voce', esc: 2.8, pose: 'anda' }); rotulo('MARTE · 38%', 360, 72, COR.ouro, 28); R(238, 0, 4, PH, '#3a3352');
      return;
    }
    if (p.fato === 'deadreckoning') {   // a conta escrita na areia: velocidade vezes tempo
      R(0, 0, PW, PH, '#3a2218'); for (let i = 0; i < 160; i++) A(0.5, () => R(hash(i, 2501) * PW, hash(i, 2502) * PH, 4, 1, i % 2 ? '#54342a' : '#20110b'));
      const lin = ['5 KM/H', '× 15 MIN', '= 1,25 KM'], n = Math.min(3, 1 + Math.floor(kf * 3.4)); lin.slice(0, n).forEach((s, i) => rotulo(s, 240, 80 + i * 56, i === 2 ? COR.ouro : '#e8d8c0', 44)); rotulo('NAVEGAÇÃO ESTIMADA', 240, 240, '#c9ced9', 22); return;
    }
    if (p.fato === 'baliza406') {   // uma baliza de emergência de verdade e o satélite que escuta
      R(0, 0, PW, PH, '#06121e'); for (let i = 0; i < 60; i++) R(hash(i, 2601) * PW, hash(i, 2602) * 120, 1, 1, '#6a7a9a');
      if (p.satelite) { R(330, 40, 40, 20, '#c9ced9'); R(290, 44, 36, 12, '#2a4a8a'); R(374, 44, 36, 12, '#2a4a8a'); anel(350, 60, t, VG, { r: 160, n: 4, v: 0.6 }); rotulo('48 H SEM PARAR', 240, 236, COR.ouro, 30); }
      R(110, 130, 60, 110, '#f2a030'); R(110, 130, 60, 10, '#ffd070'); seg({ x: 140, y: 130 }, { x: 140, y: 80 }, 3, '#c9ced9'); const pisca = Math.floor(t * 2) % 2 === 0; circ(140, 78, 6, pisca ? VERM : '#5a1a20'); if (pisca) brilho(140, 78, 40, VERM, 0.8);
      anel(140, 78, t, VERM, { r: 200, n: 3, v: 0.7 }); rotulo('406 MHZ', 140, 260, '#ffffff', 24); return;
    }
    if (p.fato === 'somSolido') {   // em corte: no ar fino a onda morre; pelo vidro dos capacetes ela passa inteira
      R(0, 0, PW, PH, '#0b0914'); circ(160, 140, 70, '#c9ced9'); circ(160, 140, 64, '#1e2440'); circ(320, 140, 70, '#c9ced9'); circ(320, 140, 64, '#1e2440');
      for (let i = 0; i < 4; i++) { const q = ((t * 1.2 + i / 4) % 1); A(1 - q, () => { g.strokeStyle = COR.ouro; g.lineWidth = 3; g.beginPath(); g.arc(160 + q * 160, 140, 20, -0.9, 0.9); g.stroke(); }); }
      for (let i = 0; i < 3; i++) { const q = ((t * 1.2 + i / 3) % 1); A(0.6 * (1 - q) * (1 - q), () => { g.strokeStyle = '#9aa0b5'; g.lineWidth = 2; g.beginPath(); g.arc(160, 60, 10 + q * 40, 0, Math.PI * 2); g.stroke(); }); }
      rotulo('AR FINO: QUASE NADA', 140, 40, '#9aa0b5', 22); rotulo('VIDRO COM VIDRO: PASSA', 320, 236, COR.ouro, 24); return;
    }
    return false;
  });
  troca('gotas', (t, k, p, kf, c) => {   // de dentro do capacete: as gotas cobrem o número do ar
    setC(c); const o2 = (c.hud && c.hud.o2) || '0 H 14', ar = /^0 H/.test(o2) ? o2.slice(4) + ' MIN' : o2.replace(' H ', 'H');
    visorDentro(t, c, ar, p.limpa ? Math.round(p.n * (1 - clamp(kf * 1.4))) + 1 : p.n * 2, { limpa: p.limpa ? clamp(kf * 1.4) : 0, pulso: p.pulso, alerta: p.n >= 5 });
  });
  troca('semente', (t, k, p, kf, c) => {   // o bolso esquerdo, a semente lacrada dentro
    setC(c); noite(t, c, { perto: 0.6 }); g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(80, 40, 320, 230, 30); g.fill(); R(80, 130, 320, 8, VV);
    const tr = p.treme ? Math.sin(t * 30) * 2 : 0; R(150 + tr, 150, 120, 90, '#c4c8d6'); R(150 + tr, 150, 120, 10, '#9aa0b5');
    A(0.9, () => { R(180 + tr, 170, 50, 56, '#8a4a2a'); R(200 + tr, 150, 4, 24, VV); g.fillStyle = VV; g.beginPath(); g.ellipse(196 + tr, 152, 8, 4, -0.5, 0, Math.PI * 2); g.fill(); });
    for (let i = 0; i < 3; i++) { const q = (t * 1.2 + i / 3) % 1; A(1 - q, () => R(310, 150 - q * 30, 6, 6, COR.alerta)); }
    rotulo(p.treme ? 'ELA SABIA' : 'BOLSO ESQUERDO', 240, 30, p.treme ? COR.alerta : COR.ouro, 32);
  });
  troca('radio', (t, k, p, kf, c) => {
    setC(c); if (!p.mao && !p.colonia) return false;
    if (p.colonia) {   // a Vega de verdade, na sala de rádio da colônia
      const gl = g.createLinearGradient(0, 0, 0, PH); gl.addColorStop(0, '#2a2a3a'); gl.addColorStop(1, '#1a1a24'); g.fillStyle = gl; g.fillRect(0, 0, PW, PH);
      for (let i = 0; i < 6; i++) A(0.8, () => painel(20 + i * 76, 20, 64, 46, '#07150f')); rosto(200, 150, 3, 'vega', 1, t, { boca: 1, fim: c.fim, olho: 1 }); aparelho(360, 170, 1.6, true, t, { cor: VG }); rotulo('COLÔNIA', 240, 250, VG, 28); return;
    }
    noite(t, c, { perto: 0.55 }); const ap = p.aperta ? kf > 0.2 : false; aparelho(240, 160, 2.3, ap || (p.semApertar && c.inicio < t), t, { cor: VV });
    luva(p.aperta ? lerp(400, 290, suave(clamp(kf * 3))) : 400, 160, Math.PI, 1.3, 1);
    if (p.semApertar) rotulo('NEM ENCOSTOU', 240, 40, COR.alerta, 34); else if (ap) anel(250, 64, t, COR.alerta, { r: 200, n: 4 });
  });
  troca('verme', (t, k, p, kf, c) => {
    setC(c); if (!['estufa', 'engoleCaixa', 'corteBaliza', 'treze'].includes(p.fase)) return false;
    if (p.fase === 'estufa' || p.fase === 'engoleCaixa') {   // a areia em volta da caixa estufa, racha, e a cabeça sai fechada e engole
      noite(t, c, { semColonia: true }); const u = p.fase === 'estufa' ? clamp(kf) * 0.5 : 0.5 + clamp(kf) * 0.5, sobe = clamp((u - 0.45) * 3), cai = clamp((u - 0.8) * 5);
      g.fillStyle = '#4a2c1e'; g.beginPath(); g.ellipse(240, 230, 110, 34 * clamp(u * 2), 0, Math.PI, 0); g.fill(); brilho(240, 222, 140, VERDE, 0.6 * clamp(u * 2));
      if (cai < 1) caixa(240, 230 - sobe * 40, 1.4, t, { aberta: 1, cilindros: 0, baliza: true });
      for (let i = 0; i < 7; i++) A(clamp(u * 2), () => seg({ x: 170 + i * 22, y: 230 - 20 * clamp(u * 2) }, { x: 166 + i * 24 + (hash(i, 7) - 0.5) * 14, y: 236 }, 2, '#1a0c08'));
      if (sobe > 0) { const pts = []; for (let i = 0; i < 20; i++) pts.push({ x: 240 + Math.sin(i * 0.3) * 8, y: 300 - sobe * 150 * (1 - cai * 0.9) + i * 12 }); verme(pts, 44, t, { t7: c.plano_ini, boca: sobe < 1 ? sobe * 0.9 : Math.max(0.05, 0.9 - cai * 2) }); cortinaAreia(pts, 44, t, 232); jorro(240, 228, 2.4, t, 2, 2); }
      rotulo(p.fase === 'estufa' ? 'A AREIA SOBE' : 'ENGOLIU A CAIXA', 240, 46, COR.alerta, 36); return;
    }
    if (p.fase === 'corteBaliza') {   // em corte: a baliza dentro do verme, e a linha pontilhada que o rover vai seguir
      R(0, 0, PW, 90, '#07060f'); const gs = g.createLinearGradient(0, 90, 0, PH); gs.addColorStop(0, '#5a3424'); gs.addColorStop(1, '#0a0608'); g.fillStyle = gs; g.fillRect(0, 90, PW, PH);
      const pts = []; for (let i = 0; i < 24; i++) pts.push({ x: 120 + i * 12, y: 190 + Math.sin(i * 0.4 + t) * 8 }); verme(pts, 26, t, { t7: c.plano_ini, boca: 0 });
      const pisca = Math.floor(t * 2.4) % 2 === 0; circ(260, 190, 6, pisca ? VERM : '#5a1a20'); if (pisca) brilho(260, 190, 50, VERM, 0.9);
      g.save(); g.translate(lerp(480, 420, kf), 84); g.scale(1.2, 1.2); rover(0, 0, t, { dir: -1, anda: true }); g.restore(); g.setLineDash([6, 6]); g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.moveTo(410, 90); g.lineTo(265, 184); g.stroke(); g.setLineDash([]);
      rotulo('O ROVER SEGUE A BALIZA', 200, 50, COR.ouro, 28); return;
    }
    // treze: atrás dos doze, uma cabeça maior que todas, parada, inclinada como quem escuta
    noite(t, c, { semColonia: true, perto: 0.1 }); for (let i = 0; i < 6; i++) monte(40 + i * 80, 200, 0.6, t, { anda: true, dir: -1 });
    const pts = []; for (let i = 0; i < 22; i++) pts.push({ x: 380 + Math.sin(i * 0.2) * 10 - i * 2, y: 70 + i * 10 }); verme(pts, 54, t, { t7: c.plano_ini, boca: 0.02, chao: 190 }); brilho(380, 80, 160, VERDE, 0.2 + 0.4 * onda7(t, c.plano_ini));
    rotulo('13', 120, 70, COR.alerta, 80);
  });
  troca('mapaVermes', (t, k, p, kf, c) => {   // o deserto de cima: a caixa, vocês, e os montes chegando; no fim, o 13º
    setC(c); if (!p.doze && !p.vem && !p.caixa && !p.treze) return false;
    R(0, 0, PW, PH, '#24150f'); for (let i = 0; i < 9; i++) { const y0 = -10 + i * 34; g.strokeStyle = '#4a2e20'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= PW; x += 6) g.lineTo(x, y0 + Math.sin(x * 0.012 + i * 1.9) * 14); g.stroke(); }
    const Vo = p.caixa ? { x: 320, y: 140 } : { x: 240, y: 140 }, Cx = { x: 320, y: 140 }, on = onda7(t, c.plano_ini);
    if (p.caixa || p.treze === undefined) { R(Cx.x - 10, Cx.y - 7, 20, 14, '#b8561e'); if (p.caixa && Math.floor(t * 2.4) % 2 === 0) anel(Cx.x, Cx.y, t, VERM, { r: 300, n: 4, v: 0.6 }); }
    const alvo = p.caixa ? Cx : Vo, vis = p.doze ? (kf < 0.4 ? 3 : kf < 0.7 ? 8 : 12) : 12, u = clamp(kf * 0.7);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.3, x = lerp(alvo.x + Math.cos(a) * 210, alvo.x, u * (p.vem || p.caixa ? 1 : 0.2)), y = lerp(alvo.y + Math.sin(a) * 100, alvo.y, u * (p.vem || p.caixa ? 1 : 0.2));
      A(i < vis ? 1 : 0.1, () => { circ(x + 1, y + 2, 11, '#140b07'); circ(x, y, 10, '#8a5a3c'); circ(x - 2, y - 2, 6, '#b8805a'); brilho(x, y, 20, VERDE, 0.2 + 0.4 * on); }); }
    if (p.treze) { const q = clamp((kf - 0.3) * 2); A(q, () => { circ(70, 70, 34, '#3a2218'); circ(70, 70, 29, '#6a4230'); brilho(70, 70, 80, VERDE, 0.5 * on + 0.3); rotulo('13', 70, 124, COR.alerta, 48); }); }
    const V = p.caixa ? { x: 180, y: 160 } : Vo; circ(V.x - 7, V.y, 6, '#eef0f8'); circ(V.x - 7, V.y, 3.5, VV); circ(V.x + 8, V.y + 2, 6, '#eef0f8'); circ(V.x + 8, V.y + 2, 3.5, VB); rotulo('VOCÊS', V.x, V.y - 18, '#ffffff', 22);
    if (p.doze) rotulo(String(vis), 440, 60, COR.alerta, 80); if (p.caixa) rotulo('PARA A CAIXA', 320, 240, COR.alerta, 30);
  });
  troca('passoPulso', (t, k, p, kf, c) => {   // três passos na luz do pulso; atrás, a baliza vermelha no horizonte
    setC(c); noite(t, c, { semColonia: true }); const ciclo = ((t - c.plano_ini) % 7 + 7) % 7, aceso = ciclo < 2.4, x = 140 + Math.min(kf, 1) * 160;
    brilho(x + 40, 236, 170, VERDE, aceso ? 0.5 : 0.05); VIN(x, t, { esc: 4, pose: aceso ? 'anda' : 'parado' }); BAT(x + 80, t, { esc: 4, pose: aceso ? 'anda' : 'parado' });
    const pisca = Math.floor(t * 2.4) % 2 === 0; circ(40, 192, 3, pisca ? VERM : '#5a1a20'); if (pisca) brilho(40, 192, 30, VERM, 0.8);
  });
  troca('estatica', (t, k, p, kf, c) => {   // silêncio no rádio: só os pulsos contando na tela
    setC(c); R(0, 0, PW, PH, '#08080c'); const n = Math.min(2, Math.floor((t - c.inicio) / 1.6)); for (let i = 0; i < 2; i++) { const on = i < n; circ(180 + i * 120, 130, 30, on ? '#1e6a54' : '#1b1b24'); if (on) brilho(180 + i * 120, 130, 70, VERDE, 0.6); rotulo(String(i + 1), 180 + i * 120, 134, on ? '#ffffff' : '#4a4a5a', 40); }
    for (let i = 0; i < 60; i++) R(62 + i * 6, 214, 4, 2, '#3a3a4a'); rotulo('SILÊNCIO', 240, 50, '#9aa0b5', 34);
  });
  troca('rainha', (t, k, p, kf, c) => {   // a coisa lá embaixo; na Parte 10 as ondas do INTERCOM (verdes, curtas) também descem até ela
    const antes = LT.parte; LT.parte = 9; CENAS.rainha(t, k, { ...p, escuta: false }, kf, c); LT.parte = antes;
    if (p.escuta || p.sobVoces) for (let r = 0; r < 4; r++) { const q = ((t * 0.6 + r / 4) % 1); A(0.8 * (1 - q), () => { g.strokeStyle = VV; g.lineWidth = 2; g.beginPath(); g.ellipse(245, 150, 20 + q * 60, 6 + q * 90, 0, 0.1, Math.PI - 0.1); g.stroke(); }); }
    if (p.escuta) rotulo('ATÉ O INTERCOM', 240, 250, VV, 30);
  });
  troca('item', (t, k, p, kf, c) => {   // dentro da caixa: dois cilindros cheios e o filtro novo
    setC(c); if (p.item !== 'cilindro') return false; noite(t, c, { perto: 0.5 }); R(60, 60, 360, 190, '#7a3410'); R(66, 66, 348, 178, '#2a1408');
    for (let i = 0; i < 2; i++) { R(110 + i * 90, 90, 60, 140, '#8a8fa4'); R(114 + i * 90, 94, 52, 132, '#e4e6f0'); R(114 + i * 90, 100, 52, 126, COR.ciano); R(128 + i * 90, 76, 24, 16, '#6b6f86'); }
    R(300, 130, 80, 60, '#4a4e64'); for (let i = 0; i < 6; i++) R(306 + i * 12, 136, 6, 48, '#9aa0b5'); rotulo('FILTRO', 340, 210, '#ffffff', 20);
  });
  troca('pergunta', (t, k, p, kf, c) => {   // vocês dois com o rádio na mão; à esquerda o rover do Enzo, à direita os montes e o 13º
    setC(c); noite(t, c, { perto: 0.35, semColonia: true }); const fimFala = c.palavras.length ? c.palavras[c.palavras.length - 1].f : c.inicio + 3, ou = c.palavras.find((w) => /^ou$/i.test(w.p.replace(/[^\wà-ú]/gi, ''))), mA = clamp((t - c.inicio - 0.3) / 0.5), mB = ou ? clamp((t - ou.i) / 0.5) : clamp((t - fimFala + 0.3) / 0.6);
    A(mA, () => { feixe(80, 196, 0.05, 120, 0.15, 0.4); g.save(); g.translate(70, 204); rover(0, 0, t, { dir: 1, anda: true }); g.restore(); });
    A(mB, () => { for (let i = 0; i < 4; i++) monte(330 + i * 40, 196, 0.35, t, { anda: true, dir: -1 }); circ(440, 150, 16, '#6a4230'); brilho(440, 150, 40, VERDE, 0.4); });
    costas(222, 224, 2.3, VV, t); costas(262, 224, 2.3, VB, t + 1); aparelho(240, 150, 0.6, Math.floor(t * 2) % 2 === 0, t, { cor: VV });
    POS.push(() => {
      for (const [x, cor, txt, al] of [[W * 0.25, COR.alerta, p.a, mA], [W * 0.75, COR.ciano, p.b, mB]]) { const [g1, g2] = txt.split(' · '); ctx.globalAlpha = al; ctx.fillStyle = '#14101f'; ctx.fillRect(x - 330, 250, 660, 260); ctx.fillStyle = cor; ctx.fillRect(x - 330, 250, 660, 8); ctx.fillRect(x - 330, 502, 660, 8); T(g1, x, 345, 84, cor, { maxW: 600 }); T(g2, x, 445, 36, '#ffffff', { maxW: 600 }); }
      ctx.globalAlpha = mB; T('OU', W / 2, 380, 52, '#ffffff'); ctx.globalAlpha = 1;
    });
  });

  // capa da Parte 10: você (VinnY) de boca fechada, olhos arregalados; ao lado, a caixa falando com a sua voz
  THUMBS[10] = function (frase) {
    POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; setC({});
    noite(0.5, { plano_ini: 0 }, { semColonia: true, perto: 0.15 });
    caixa(352, 262, 2.6, 0.4, { fala: true, texto: '417' });
    for (let r = 0; r < 4; r++) A(0.8 - r * 0.15, () => { g.strokeStyle = VG; g.lineWidth = 4; g.beginPath(); g.arc(410, 192, 30 + r * 26, -1.1, 0.4); g.stroke(); });
    rV(120, 150, 5.2, 1, 0.5, { boca: 0, olho: 1.4, sobr: 1, pupX: 1.3, gotas: 4 });
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(px, 0, 0, PW, PH, 0, 0, W, H);
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.55, H * 0.3, W / 2, H / 2, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    const ax = 1635, ay = 775;   // círculo vermelho no alto-falante da caixa
    ctx.save(); ctx.strokeStyle = '#ff2b3a'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.ellipse(ax, ay, 130, 105, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const [l1, l2] = (frase || 'EU NÃO|FALEI ISSO').split('|');
    T(l1, 1340, 190, 150, '#ffffff', { maxW: 1000 }); if (l2) T(l2, 1340, 360, 150, COR.ouro, { maxW: 1000 });
    ctx.fillStyle = COR.ouro; ctx.fillRect(60, 60, 470, 130); ctx.fillStyle = '#05040a'; ctx.fillRect(72, 72, 446, 106);
    T('PARTE 10', 295, 128, 48, COR.ouro, { borda: false });
    return tela.toDataURL('image/png');
  };

  // plano geral nas cenas desta parte (sem o zoom automático em focos das versões antigas)
  const carregarAntes = window.carregar;
  window.carregar = (lt) => {
    if (lt.parte === 10) {
      const geral = { geral: [240, 135, 1] };
      for (const n of Object.keys(FOCOS)) if (/^(corrida|gotas|passoPulso|radio|fato|mapa|mapaVermes|verme|item|estatica|semente|caixaVoz|resgate|acao|rainha|duasVegas|pergunta)(_|$)/.test(n)) delete FOCOS[n];
      for (const n of ['caixaVoz', 'resgate', 'rainha', 'duasVegas', 'corrida', 'gotas', 'passoPulso', 'radio', 'fato', 'mapa', 'mapaVermes', 'verme', 'item', 'estatica', 'semente', 'pergunta', 'acao']) FOCOS[n] = geral;
    }
    return carregarAntes(lt);
  };
})();
