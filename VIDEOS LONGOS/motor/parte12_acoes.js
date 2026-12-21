// Parte 12 · as ações (closes e conversas), a pergunta final, a capa e a ligação das cenas. Só age quando LT.parte === 12.
(function () {
  const { rotulo, VB, VV, VE, VERDE, VERM, GIZ, anel, luva, medir, costas, monte, rB, rV, rE, pal, desde, mira, pizza, casco, roverFrente } = P11;
  const { roverTopo, domo, doAlto } = P11C;
  const { vin, bat, des, rr, grad, treme, curva, volante, aro, braco, roverLado, frente, dentro, vidro, pensa, farois2, seta, TELA } = P12;
  const D = window.D12, tx = (t, c, re, ...a) => A(desde(t, pal(c, re)), () => rotulo(...a)), F = { boca: 1 };
  const luzDe = (dir, a, cor = '255,236,170') => luz(() => { const l = dir > 0 ? grad(PW, 0, 0, 0, `rgba(${cor},${a})`, `rgba(${cor},0)`) : grad(0, 0, PW, 0, `rgba(${cor},${a})`, `rgba(${cor},0)`); g.fillStyle = l; g.fillRect(0, 0, PW, PH); });
  const cama = (x, y, w) => { rr(x - w / 2, y, w, 200, 20, '#100e18'); rr(x - w / 2 + 3, y + 3, w - 6, 200, 18, grad(x - w / 2, 0, x + w / 2, 0, '#4d4860', '#2c293a')); };

  // ================================================================ GANCHO E DESERTO
  D['00-02'] = (t, kf, c) => {   // os dois pequenos no meio do nada, cada um com o seu nome
    des(t, c, 0); const z = lerp(1.15, 1, suave(kf)); g.save(); g.translate(240, 226); g.scale(z, z); g.translate(-240, -226); for (let i = 0; i < 18; i++) marcaBota(20 + i * 11, 232 + (i % 2 ? 3 : -3), 0, 0.9, { plano: true }); vin(262, t, { esc: 2.7, y: 230, dir: 1 }); bat(218, t, { esc: 2.7, y: 231, dir: -1 }); g.restore(); tx(t, c, /você/, 'VOCÊ: VINNY', 346, 132, VV, 28); tx(t, c, /batata/, 'BATATA', 160, 132, VB, 28); tx(t, c, /marte/, 'PERDIDOS EM MARTE', 240, 90, '#ffffff', 40);
  };
  D['00-03'] = (t, kf, c) => {   // o cilindro: três fatias de giz, e o número do ar
    casco(t, { x: 176, w: 220 }); pizza(176, 138, 76, 3, {}); const n = desde(t, pal(c, /quarenta/)); rotulo('AR', 384, 84, '#c9ced9', 32); A(0.3 + 0.7 * n, () => rotulo('42', 384, 136, Math.floor(t * 3) % 2 && n ? COR.alerta : '#ffffff', 130)); rotulo('MINUTOS', 384, 182, '#c9ced9', 30);
  };
  D['01-02'] = (t, kf, c) => {   // entre os dois caminhos: à esquerda a letra, à direita a luz; os capacetes encostados
    des(t, c, 0.5); luzDe(1, 0.35 + 0.05 * Math.sin(t * 3)); luzDe(-1, 0.2, '120,130,200'); rB(186, 134, 2.8, 1, t, { olho: 1, pupX: 1 }); rV(290, 132, 2.9, -1, t, { ...F, fim: c.fim, olho: 1.2, sobr: 0.6, pupX: 1 }); vidro(239, 108, t, c); 
  };
  D['01-03'] = (t, kf, c) => {   // o Batata pensa no Enzo dirigindo, sozinho
    des(t, c, 0.45); rB(128, 140, 3.3, 1, t, { ...F, fim: c.fim, olho: 1.05, sobr: 0.5, pupX: 0.8, pupY: -0.4 }); pensa(344, 112, 190, 124, desde(t, pal(c, /enzo/), 0.5), { x: 180, y: 90 }, () => { dentro(t, c, { jx: 262, jy: 54, jw: 90, jh: 60 }); rE(364, 118, 1.9, -1, t, { olho: 1, sobr: -0.2 }); volante(296, 160, 26, Math.sin(t) * 0.2); }); tx(t, c, /longe/, 'LONGE', 344, 190, COR.ouro, 32);
  };
  D['01-04'] = (t, kf, c) => {   // a bússola de pés: os dois viram as costas para a luz e apontam o sul
    des(t, c, 0.1); luzDe(1, 0.16); const u = suave(clamp(kf * 2.4)); bat(180, t, { esc: 4.6, y: 240, dir: 1 }); vin(262, t, { esc: 4.6, y: 240, dir: 1, pose: u > 0.3 ? 'aponta' : 'parado' }); A(u, () => { seta({ x: 352, y: 146 }, { x: 420, y: 146 }, COR.ouro, 6); rotulo('SUL', 386, 118, COR.ouro, 50); });
  };
  D['01-06'] = (t, kf, c) => {   // três passos no pulso; e param
    des(t, c, 0); const p = pal(c, /três/), d = 0.42, n = t < p ? 0 : Math.min(3, Math.floor((t - p) / d) + 1), an = t > p && t < p + d * 3, x = 150 + clamp((t - p) / (d * 3)) * 90, on = onda7(t, p - 0.3); brilho(x, 240, 260, VERDE, 0.6 * on); if (t < p + 1.2) A(clamp(on + 0.1), () => { g.strokeStyle = VERDE; g.lineWidth = 3; g.beginPath(); g.ellipse(x, 236, 90 + 120 * (1 - on), 12 + 14 * (1 - on), 0, 0, 7); g.stroke(); }); for (let i = 0; i < 6; i++) marcaBota(70 + i * 16, 238 + (i % 2 ? 3 : -3), 0, 1.1, { plano: true });
    bat(x, t, { esc: 4, y: 238, pose: an ? 'anda' : 'parado', fase: 0 }); vin(x + 56, t, { esc: 4, y: 238, pose: an ? 'anda' : 'parado' }); if (n) for (let i = 0; i < n; i++) rotulo(String(i + 1), 330 + i * 36, 96, COR.ouro, 54); tx(t, c, /param/, 'PARA', 366, 136, COR.alerta, 48);
  };
  D['01-09'] = (t, kf, c) => {   // o Batata olha por cima do ombro, a luz nas costas
    des(t, c, 0.35); farois2(96, 116, 10, 3.6, t); luzDe(-1, 0.4); costas(388, 280, 5, VV, t); rB(244, 134, 3.5, -1, t, { ...F, fim: c.fim, olho: 1.3, sobr: 1, pupX: -1 });
  };
  // ================================================================ O DEDO
  D['02-01'] = (t, kf, c) => {   // o avô no pasto, de dedão esticado, e o boi lá longe
    des(t, c, 0.5); luzDe(-1, 0.15); rV(356, 142, 3.3, -1, t, { ...F, fim: c.fim, olho: 0.95, sobr: -0.3, pupX: 0.5 }); pensa(154, 116, 232, 134, desde(t, c.inicio + 0.15, 0.4), { x: 300, y: 96 }, () => { pasto(t); boi(206, 142, 0.72, t); avo(84, 172, t); });
  };
  function pasto(t) { g.fillStyle = grad(0, 48, 0, 130, '#8fc7e8', '#e6eec0'); g.fillRect(20, 40, 280, 100); circ(250, 66, 11, '#fff0a8'); g.fillStyle = '#7fae5a'; g.beginPath(); g.ellipse(210, 150, 170, 34, 0, 0, 7); g.fill(); R(20, 140, 280, 60, '#5f9345'); for (let i = 0; i < 50; i++) R(30 + hash(i, 231) * 250, 140 + hash(i, 232) * 42, 1.5, 4, i % 2 ? '#7fb35c' : '#47743a'); for (let i = 0; i < 7; i++) R(40 + i * 40, 128, 3, 18, '#7a5a3c'); R(20, 133, 280, 2, '#7a5a3c'); }
  function boi(x, y, e, t, cor = '#f2ece2') { g.save(); g.translate(x, y); g.scale(e, e); for (const l of [-20, -12, 12, 20]) R(l - 2.5, -14, 5, 15, '#8a7a6a'); rr(-28, -38, 56, 27, 11, cor); circ(-8, -28, 6, '#6a4a34'); circ(12, -22, 5, '#6a4a34'); g.save(); g.translate(-30, -36); g.rotate(Math.sin(t * 1.5) * 0.08); rr(-14, -8, 20, 15, 5, cor); rr(-17, -1, 9, 8, 3, '#d8a494'); R(-6, -4, 2.4, 2.4, '#1b1530'); seg({ x: -4, y: -8 }, { x: -10, y: -14 }, 2.4, '#d8c8a0'); seg({ x: 3, y: -8 }, { x: 8, y: -14 }, 2.4, '#d8c8a0'); g.restore(); seg({ x: 28, y: -34 }, { x: 33 + Math.sin(t * 3) * 2, y: -14 }, 2, cor); g.restore(); }
  function avo(x, y, t) { rr(x - 17, y - 42, 34, 60, 10, '#a84c3c'); for (let i = 0; i < 3; i++) R(x - 17, y - 34 + i * 11, 34, 3, '#7a3028'); circ(x, y - 56, 13, '#c98f68'); R(x - 9, y - 50, 18, 5, '#e8e8ea'); rr(x - 22, y - 70, 44, 5, 2, '#c9a464'); rr(x - 12, y - 81, 24, 13, 5, '#d8b678'); R(x + 4, y - 60, 3, 3, '#1b1530'); R(x - 5, y - 59, 4, 1.4, '#4a2a20'); seg({ x: x + 12, y: y - 32 }, { x: x + 52, y: y - 40 }, 9, '#a84c3c'); circ(x + 56, y - 40, 6, '#c98f68'); rr(x + 53, y - 56, 6, 16, 3, '#c98f68'); }
  D['02-02'] = (t, kf, c) => { des(t, c, 0.55); luzDe(-1, 0.25); farois2(60, 110, 8, 3, t); rV(420, 156, 2.4, -1, t, { olho: 0.9, pupX: 1 }); rB(232, 134, lerp(3.5, 3.8, kf), 1, t, { ...F, fim: c.fim, olho: 0.85, sobr: -0.9, pupX: 1 }); };   // sobrancelha erguida, desconfiado
  D['02-03'] = (t, kf, c) => {   // o avô orgulhoso ao lado de um bezerrinho minúsculo; os dois riem baixinho
    des(t, c, 0.5); const r = Math.max(0, t - c.fim_voz) > 0 ? Math.sin(t * 16) * 1.6 : 0; rV(366, 146 + r, 3.1, -1, t, { ...F, fim: c.fim, olho: 0.6, sobr: -0.7 }); pensa(156, 116, 236, 134, desde(t, c.inicio + 0.1, 0.35), { x: 312, y: 100 }, () => { pasto(t); avo(86, 172, t); const b = desde(t, pal(c, /bezerro/)); A(b, () => boi(196, 170, 0.36, t, '#d8a070')); A(desde(t, pal(c, /vaca/)), () => { g.save(); g.setLineDash([5, 4]); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.roundRect(158, 112, 78, 60, 12); g.stroke(); g.restore(); }); }); tx(t, c, /vaca/, '“VACA”', 196, 92, '#ffffff', 26);
  };
  D['02-07'] = (t, kf, c) => {   // rastros lado a lado na areia: passo, passo, pausa; roda, roda, pausa
    P11.areia(t); for (let k = 0; k < 3; k++) { const x = 60 + k * 74; A(desde(t, c.inicio + k * 0.35, 0.2), () => { for (let i = 0; i < 3; i++) { marcaBota(x + i * 18, 84 + (i % 2 ? 10 : -4), 0, 1.5, { plano: true }); for (const l of [0, 16]) for (let j = 0; j < 4; j++) R(x - 4 + i * 18 + j * 4, 160 + l, 2.4, 8, '#120906'); } }); } R(286, 0, 200, PH, '#0b0914'); g.save(); g.beginPath(); g.rect(290, 0, 190, PH); g.clip(); des(t, c, 0.4); luzDe(1, 0.25); rB(384, 136, 3.1, -1, t, { ...F, fim: c.fim, olho: 1.25, sobr: 0.8, pupY: 0.6, pupX: 1 }); g.restore(); rotulo('VOCÊS', 72, 56, '#ffffff', 24); rotulo('ELE', 64, 204, COR.ouro, 24);
  };
  D['02-09'] = (t, kf, c) => {   // contra a luz, o VinnY dá de ombros
    des(t, c, 0.3); roverFrente(110, 190, 1.7, t, { luz: 1 }); const o = Math.sin(clamp(kf * 1.6) * Math.PI) * 6; rV(322, 138 - o, 3.6, -1, t, { ...F, fim: c.fim, olho: 0.85, sobr: -0.5, pupX: 1 }); luva(212, 216 - o * 2, -0.6, 1.4, 4); seg({ x: 262, y: 262 }, { x: 222, y: 224 - o * 2 }, 22, '#d8dbe6');
  };
  D['02-10'] = (t, kf, c) => {   // o Batata, bem de perto, olho meio fechado, sem graça nenhuma
    des(t, c, 0.6); luzDe(-1, 0.45 + 0.2 * kf); rB(240, 132, lerp(4.4, 4.9, suave(kf)), 1, t, { ...F, fim: c.fim, olho: 0.55, sobr: 0.1, pupX: 0.9 });
  };
  // ================================================================ A CABINE
  D['03-03'] = (t, kf, c) => {   // a mão do Batata segura o braço do VinnY na beira da porta acesa
    des(t, c, 0.4); rr(330, 20, 170, 250, 12, '#7b7690'); rr(346, 34, 160, 236, 8, '#6b5a3c'); brilho(400, 130, 190, '#ffcf7a', 0.6); rV(286, 146, 2.8, 1, t, { olho: 1.05, pupX: -1, sobr: 0.4 }); rB(112, 134, 3.2, 1, t, { ...F, fim: c.fim, olho: 1.2, sobr: 0.9, pupX: 1 }); const u = suave(clamp(kf * 4)); braco({ x: 120, y: 262 }, { x: lerp(170, 236, u), y: 224 }, -0.12, 1.15, VB);
  };
  D['03-04'] = (t, kf, c) => {   // o ponteiro do traje; o dedo bate no vidro do mostrador
    des(t, c, 0.35); luzDe(1, 0.3, '255,207,122'); rV(118, 134, 3.3, 1, t, { ...F, fim: c.fim, olho: 1.2, sobr: 0.8, pupX: 1, pupY: 0.5 }); rr(268, 56, 176, 156, 18, '#8f94a8'); rr(272, 60, 168, 148, 16, '#d8dbe6'); R(272, 184, 168, 10, VV); medir(356, 122, 54, 0.24, t); const b = Math.abs(Math.sin(t * 6)) * 5 * (t > pal(c, /quarenta/) ? 1 : 0); luva(296 - b, 186, -0.75, 1.2, 1); tx(t, c, /quarenta/, '42 MIN', 356, 150, COR.alerta, 40);
  };
  D['03-06'] = (t, kf, c) => {   // clique: a mangueira trava, o ar corre; o cilindro das costas fecha o registro
    const e = pal(c, /encaixa/) + 0.25, q = suave(clamp((t - c.inicio) / Math.max(0.3, e - c.inicio))), on = t > e, gd = pal(c, /guardado/) - 1; dentro(t, c, { jw: 0, lampada: 0.6 }); rr(24, 60, 118, 150, 12, '#15131d'); rr(28, 64, 110, 142, 10, '#565169'); for (let i = 0; i < 5; i++) R(40, 78 + i * 6, 40, 2, '#1b1826'); circ(104, 134, 30, '#15131d'); circ(104, 134, 27, '#8f94a8'); circ(104, 134, 17, on ? '#123a44' : '#0c0a14'); const x = lerp(210, 122, q); P9.mangueira({ x: x + 10, y: 134 }, { x: 318, y: 176 }, t, { barriga: 44 }); rr(x - 14, 118, 30, 32, 5, '#c4c8d6'); R(x - 14, 126, 30, 4, VV); if (!on || t < e + 0.5) luva(x + 34, 146, Math.PI + 0.1, 1.5);
    if (on) { brilho(104, 134, 70, COR.ciano, 0.8); for (let i = 0; i < 9; i++) { const u = (t * 0.7 + i / 9) % 1, px0 = lerp(130, 318, u), py = (1 - u) ** 2 * 134 + 2 * u * (1 - u) * 220 + u * u * 176; circ(px0, py, 3, COR.ciano); } } rV(368, 130, 3, -1, t, { olho: on ? 0.75 : 1.1, sobr: on ? -0.4 : 0.5, pupX: 1 }); A(desde(t, e, 0.15) * (1 - desde(t, e + 1)), () => rotulo('CLIQUE', 104, 84, '#ffffff', 32)); A(desde(t, gd), () => { rr(176, 48, 92, 62, 8, '#0a1420'); rotulo('TRAJE: 42 MIN', 222, 68, COR.ciano, 20); rotulo('GUARDADO', 222, 92, COR.ok, 24); });
  };
  D['03-07'] = (t, kf, c) => {   // o VinnY espalhado no banco, dando dois tapinhas no painel
    dentro(t, c, { jx: 20, jy: 50, jw: 130, jh: 90, v: 0 }); cama(320, 96, 190); rV(318, 134, 3.3, -1, t, { ...F, fim: c.fim, olho: 0.8, sobr: -0.6, pupX: 0.4 }); rr(-10, 196, 260, 90, 10, '#4a465c'); R(-10, 198, 260, 2, '#77728c'); const k = pal(c, /esse/), b = t > k ? Math.abs(Math.sin((t - k) * 7)) * 10 : 6; braco({ x: 262, y: 270 }, { x: 178, y: 190 - b }, Math.PI + 0.1, 1.25); tx(t, c, /casa/, 'POR CONTA DA CASA', 128, 164, COR.ouro, 24);
  };
  D['03-08'] = (t, kf, c) => {   // o Batata não ri: varre a cabine vazia com os olhos
    dentro(t, c, { jw: 0, lampada: 0.25 }); for (const x of [70, 410]) { cama(x, 120, 110); rr(x - 26, 88, 52, 38, 12, '#474259'); } rB(240, 134, 3.7, Math.sin(t * 1.5) > 0 ? 1 : -1, t, { ...F, fim: c.fim, olho: 0.8, sobr: 0.7, pupX: 1 }); A(0.4, () => { g.fillStyle = grad(0, 0, 0, PH, '#000', 'rgba(0,0,0,0)', '#000'); g.fillRect(0, 0, PW, PH); });
  };
  // ================================================================ DESTINO: CASA
  D['04-02'] = (t, kf, c) => {   // o mesmo pedido de socorro chama os dois rovers, um de cada lado
    dentro(t, c, { jw: 0, lampada: 0.4 }); rB(108, 140, 3.1, 1, t, { ...F, fim: c.fim, olho: 1, sobr: 0.5, pupX: 1 }); pensa(328, 118, 226, 136, desde(t, c.inicio + 0.1, 0.4), { x: 158, y: 90 }, () => { doAlto(); const u = suave(desde(t, pal(c, /veio/) - 0.6, 1.6)), v = suave(desde(t, pal(c, /igual/), 1)); for (let i = 0; i < 4; i++) { const q = (t * 0.8 + i / 4) % 1; A(1 - q, () => { g.strokeStyle = VERM; g.lineWidth = 2; g.beginPath(); g.arc(328, 118, q * 110, 0, 7); g.stroke(); }); } circ(328, 118, 6, VERM); roverTopo(lerp(450, 366, u), 104, Math.PI, t, '#8f8aa8'); roverTopo(324, lerp(200, 156, v), -Math.PI / 2, t, '#ffe08a'); });
  };
  D['04-07'] = (t, kf, c) => {   // o VinnY quase pula do banco, de braço erguido, a letra de giz brilhando atrás
    const p = Math.abs(Math.sin(t * 6)) * 5; dentro(t, c, { jx: 300, jy: 48, jw: 160, jh: 100, v: 1.4 }); braco({ x: 86, y: 270 }, { x: 62, y: 104 - p * 2 }, -Math.PI / 2 - 0.1, 1.3); rV(188, 134 - p, 3.5, 1, t, { ...F, fim: c.fim, olho: 1.2, sobr: -0.7, pupX: 0.8 }); rB(396, 164, 2.5, -1, t, { olho: 0.9, sobr: 0.5, pupX: -0.6, pupY: 0.8 }); brilho(190, 130, 180, '#ffcf7a', 0.35);
  };
  D['04-08'] = (t, kf, c) => {   // o cinto puxado de trás do banco: a ponta reta, cortada
    const a = pal(c, /achou/) - 0.3, k = desde(t, pal(c, /cortado/), 0.3); if (t < a) { dentro(t, c, { jx: 280, jy: 50, jw: 170, jh: 100 }); rB(168, 136, 3.4, 1, t, { olho: 0.9, sobr: 0.7, pupY: 1, pupX: 0.6 }); return; }
    const u = suave(desde(t, a, 1.1)); g.fillStyle = grad(0, 0, PW, 0, '#3f3a52', '#262335'); g.fillRect(0, 0, PW, PH); for (let i = 0; i < 6; i++) R(0, 26 + i * 40, PW, 3, '#211e2d'); for (let i = 0; i < 40; i++) A(0.4, () => R(hash(i, 241) * PW, hash(i, 242) * PH, 6, 1, '#a67f5a')); const X = 300, Y = lerp(230, 120, u); g.lineCap = 'butt'; g.strokeStyle = '#14121b'; g.lineWidth = 42; g.beginPath(); g.moveTo(20, -10); g.quadraticCurveTo(120, 210, X, Y); g.stroke(); g.strokeStyle = '#8a3a34'; g.lineWidth = 36; g.beginPath(); g.moveTo(20, -10); g.quadraticCurveTo(120, 210, X, Y); g.stroke(); g.strokeStyle = '#b5564c'; g.lineWidth = 3; for (const d of [-13, 13]) { g.beginPath(); g.moveTo(20 + d, -10); g.quadraticCurveTo(120 + d, 210 + d, X, Y + d); g.stroke(); } g.lineCap = 'round';
    for (let i = 0; i < 9; i++) seg({ x: X, y: Y - 17 + i * 4.2 }, { x: X + 5 + hash(i, 243) * 9, y: Y - 18 + i * 4.4 }, 1.2, '#e0a49a'); braco({ x: 330, y: 300 }, { x: 236, y: lerp(260, 178, u) }, -Math.PI / 2 - 0.4, 1.4, VB); A(k, () => { g.strokeStyle = COR.alerta; g.lineWidth = 4; g.beginPath(); g.arc(X + 6, Y, 34, 0, 7); g.stroke(); rotulo('CORTADO', 398, Y, COR.alerta, 40); });
  };
  // ================================================================ ZIGUE-ZAGUE
  D['05-02'] = (t, kf, c) => {   // impaciente, o VinnY estica as mãos para o volante que balança
    const s = curva(t, c.inicio, 1.4) * 4; g.save(); g.translate(240, 135); g.rotate(s * 0.006); g.scale(1.04, 1.04); g.translate(-240, -135); dentro(t, c, { jx: 28, jy: 46, jw: 170, jh: 110, rumo: s * 20 }); rV(150, 130, 3.3, 1, t, { ...F, fim: c.fim, olho: 0.85, sobr: 0.8, pupX: 1 }); volante(376, 170, 66, s * 0.12, { chato: 0.95 }); const u = suave(desde(t, pal(c, /vou/), 0.8)); braco({ x: 190, y: 290 }, { x: lerp(230, 306, u), y: lerp(238, 176, u) }, -0.35, 1.3); g.restore();
  };
  D['05-03'] = (t, kf, c) => {   // as duas mãos firmes; o rover reto; a barra do pulso enche
    const r = pal(c, /reto/), u = desde(t, r, Math.max(1.4, c.fim - r - 0.1)), X = 240, Y = 196; frente(t, c, { semVolante: true, v: 1.4, fora(h) { for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; A(u * (1 - q) * 0.9, () => { g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.ellipse(240, h + 44, q * 230, q * 34, 0, 0, 7); g.stroke(); }); } } }); const a = lerp(0.35, 0, suave(desde(t, c.inicio, 1))), tr = (hash(Math.floor(t * 24), 9) - 0.5) * 2 * u; volante(X, Y, 60, a, { chato: 0.85 }); const L = aro(X, Y, 60, Math.PI + a, 0.85), Q = aro(X, Y, 60, a, 0.85); braco({ x: 90, y: 310 }, { x: L.x - 6 + tr, y: L.y + 6 }, -0.55, 1.2); braco({ x: 390, y: 310 }, { x: Q.x + 6 + tr, y: Q.y + 6 }, Math.PI + 0.55, 1.2); if (u > 0) { rr(150, 66, 180, 14, 5, '#0b0a12'); rr(153, 69, 174 * u, 8, 3, u > 0.8 ? COR.alerta : VERDE); rotulo('RETO', 240, 54, u > 0.8 ? COR.alerta : VERDE, 30); }
  };
  D['05-05'] = (t, kf, c) => treme(t, 8, () => { dentro(t, c, { jx: 300, jy: 40, jw: 180, jh: 140, fora(h) { jorro(390, h + 40, 2.4, t, 2, 3); for (let i = 0; i < 30; i++) R(300 + hash(i, Math.floor(t * 12)) * 180, 40 + hash(i + 9, Math.floor(t * 12)) * 140, 5, 4, '#8a5a3a'); } }); luzDe(1, 0.15, '56,224,189'); rB(170, 130, 4.4, 1, t, { ...F, fim: c.fim, olho: 1.35, sobr: 1.1, pupX: 1 }); braco({ x: 330, y: 290 }, { x: 330, y: 196 }, -Math.PI / 2 + 0.25, 1.4, VB); });   // o grito, de mão espalmada
  D['05-06'] = (t, kf, c) => treme(t, 5, () => {   // as duas mãos para cima, longe do volante que gira sozinho
    dentro(t, c, { jx: 150, jy: 40, jw: 180, jh: 80, rumo: t * 160 }); rV(240, 122, 3.3, 1, t, { ...F, fim: c.fim, olho: 1.35, sobr: 1, pupY: 1 }); braco({ x: 104, y: 290 }, { x: 88, y: 108 }, -Math.PI / 2 - 0.12, 1.3); braco({ x: 376, y: 290 }, { x: 392, y: 108 }, -Math.PI / 2 + 0.12, 1.3); volante(240, 232, 54, t * 5, { chato: 0.7 });
  });
  D['05-08'] = (t, kf, c) => {   // ofegante, vapor no visor; pela janela a areia ainda cai
    const r = Math.sin(t * 7) * 2.4; dentro(t, c, { jx: 270, jy: 46, jw: 190, jh: 130, v: 0.8, fora(h) { for (let i = 0; i < 40; i++) { const q = (t * 0.7 + hash(i, 251)) % 1; A(0.8, () => R(270 + hash(i, 252) * 190, 46 + q * 130, 2, 5, '#a0714c')); } } }); rB(170, 134 + r, 3.6, 1, t, { ...F, fim: c.fim, olho: 1.25, sobr: 0.9, pupX: 1, vapor: 0.3 + 0.2 * Math.sin(t * 7) });
  };
  D['05-11'] = (t, kf, c) => {   // o VinnY solta o ar e olha o volante fazer a curva sozinho; dessa vez, deixa
    dentro(t, c, { jx: 40, jy: 48, jw: 150, jh: 100, rumo: curva(t, c.inicio, 1.8) * 60 }); rV(318, 134, 3.4, -1, t, { ...F, fim: c.fim, olho: 0.8, sobr: -0.2, pupX: 0.9, pupY: 0.8 }); volante(118, 216, 54, curva(t, c.inicio, 1.8) * 0.9, { chato: 0.8 });
  };
  D['05-12'] = (t, kf, c) => {   // o para-brisa por trás do Batata: a estrela presa no meio, balançando com as curvas
    const s = pal(c, /estrela/), b = curva(t, c.inicio, 2.2) * 34 * (1 - 0.6 * desde(t, s)); frente(t, c, { semVolante: true, rumo: -b, atras() { const x = 240 + b, y = 72; brilho(x, y, 34, '#cfe0ff', 1); circ(x, y, 3, '#ffffff'); R(x - 11, y - 0.5, 22, 1, '#cfe0ff'); R(x - 0.5, y - 11, 1, 22, '#cfe0ff'); } }); costas(132, 316, 5.4, VB, t); A(desde(t, s), () => mira({ x: 240 + b, y: 72 }, 18, COR.ouro, 1, 2.5));
  };
  D['05-13'] = (t, kf, c) => {   // o Batata entende o que fez; no visor dele, a estrela e um rover em linha reta
    dentro(t, c, { jw: 0, lampada: 0.15 }); rB(154, 132, lerp(3.9, 4.3, suave(kf)), 1, t, { ...F, fim: c.fim, olho: 1.4, sobr: 1.2, pupX: 0.4 }); const u = desde(t, pal(c, /mandei/), 0.5); pensa(364, 118, 150, 136, u, { x: 226, y: 92 }, () => { doAlto(); R(362, 40, 3, 160, '#120805'); const y = 170 - ((t - c.inicio) * 14) % 60; roverTopo(364, y, -Math.PI / 2, t, '#ffe08a'); for (let i = 0; i < 3; i++) domo(364 + (i - 1) * 34, 78 + (i % 2) * 14, 11, t, onda7(t, c.inicio), 0, false); }); tx(t, c, /reto/, 'RETO', 364, 200, COR.alerta, 38);
  };
  // ================================================================ A SEMENTE
  D['06-01'] = (t, kf, c) => {   // na palma da luva, a semente que pisca
    dentro(t, c, { jx: 20, jy: 48, jw: 140, jh: 90, v: 0.8 }); rV(346, 124, 3, -1, t, { ...F, fim: c.fim, olho: 0.85, sobr: -0.4, pupX: 0.8, pupY: 0.9 }); braco({ x: 270, y: 290 }, { x: 156, y: 206 }, Math.PI + 0.05, 1.6); const on = onda7(t, c.inicio); brilho(146, 180, 70, VERDE, 0.4 + 0.6 * on); g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(146, 182, 13, 9, -0.3, 0, 7); g.fill(); g.fillStyle = '#a4764a'; g.beginPath(); g.ellipse(143, 180, 9, 5, -0.3, 0, 7); g.fill(); seg({ x: 138, y: 186 }, { x: 154, y: 178 }, 1.6, on > 0.3 ? VERDE : '#2a7a5e');
  };
  D['06-02'] = (t, kf, c) => {   // a casa do Batata, a porta e um pé de batata na frente
    dentro(t, c, { jw: 0, lampada: 0.5 }); rB(122, 140, 3.2, 1, t, { ...F, fim: c.fim, olho: 0.9, sobr: -0.7, pupX: 0.9 }); pensa(344, 116, 200, 136, desde(t, c.inicio + 0.1, 0.4), { x: 174, y: 92 }, () => { g.fillStyle = grad(0, 48, 0, 184, '#c98a5a', '#e8b888'); g.fillRect(240, 40, 210, 150); g.fillStyle = '#b8bccb'; g.beginPath(); g.ellipse(330, 164, 66, 82, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e4e6f0'; g.beginPath(); g.ellipse(326, 164, 58, 74, 0, Math.PI, 0); g.fill(); R(268, 146, 118, 6, VB); rr(312, 116, 30, 50, 6, '#3a3752'); rr(316, 122, 22, 14, 3, '#ffd98a'); R(240, 164, 210, 40, '#9a5a3a'); const h = suave(desde(t, pal(c, /batata/), 1)); for (const [a, l] of [[-0.6, 20], [0, 28], [0.6, 20], [-0.25, 25], [0.3, 25]]) { const X = 404 + Math.sin(a + Math.sin(t * 1.5) * 0.06) * l * h, Y = 168 - Math.cos(a) * l * h; seg({ x: 404, y: 170 }, { x: X, y: Y }, 2.5, '#3f8a4a'); circ(X, Y, 6 * h, '#57b862'); } for (const [x, y] of [[394, 176], [406, 180], [416, 175]]) { g.fillStyle = '#d8b070'; g.beginPath(); g.ellipse(x, y, 7, 5, 0.3, 0, 7); g.fill(); } });
  };
  D['06-03'] = (t, kf, c) => {   // o Batata de regador diante da planta com capacete: o parente
    const rir = t > c.fim_voz ? Math.sin(t * 15) * 2 : 0; dentro(t, c, { jx: 36, jy: 48, jw: 110, jh: 80 }); rV(372, 140 + rir, 3, -1, t, { ...F, fim: c.fim, olho: 0.5, sobr: -0.8 }); pensa(168, 116, 230, 136, desde(t, c.inicio + 0.05, 0.3), { x: 318, y: 96 }, () => { g.fillStyle = grad(0, 48, 0, 184, '#c98a5a', '#e8b888'); g.fillRect(50, 40, 240, 150); R(50, 162, 240, 40, '#9a5a3a'); bat(116, t, { esc: 2.5, y: 168, dir: 1, pose: 'estende', mao: { x: 150, y: 116 } }); rr(146, 108, 26, 20, 4, '#7aa6c4'); seg({ x: 170, y: 120 }, { x: 186, y: 110 }, 4, '#7aa6c4'); for (let i = 0; i < 10; i++) { const q = (t * 1.4 + i / 10) % 1; R(188 + q * 14 + (i % 3) * 3, 112 + q * q * 46, 1.6, 4, '#bfe6ff'); } g.fillStyle = '#d8b070'; g.beginPath(); g.ellipse(224, 146, 19, 23, 0, 0, 7); g.fill(); for (const [x, y] of [[214, 154], [232, 160], [226, 134]]) circ(x, y, 1.6, '#a07a44'); R(216, 141, 3, 4, '#1b1530'); R(229, 141, 3, 4, '#1b1530'); g.strokeStyle = '#6a3a22'; g.lineWidth = 2; g.beginPath(); g.arc(224, 149, 6, 0.3, 2.8); g.stroke(); for (const a of [-0.5, 0, 0.5]) seg({ x: 224, y: 124 }, { x: 224 + Math.sin(a) * 16, y: 124 - Math.cos(a) * 14 }, 3, '#57b862'); R(206, 162, 36, 3, VB); });
  };
  D['06-09'] = (t, kf, c) => {   // o VinnY agarra o Batata pelos ombros, os dois sorrindo, a luz piscando neles
    const p = Math.abs(Math.sin(t * 7)) * 5; dentro(t, c, { jx: 166, jy: 44, jw: 140, jh: 80, atras(h) { farois2(236, h - 10, 4, 2, t, Math.floor(t * 3) % 2 ? 1 : 0.3); } }); luzDe(1, 0.12 + 0.12 * (Math.floor(t * 3) % 2)); rB(338, 146 - p * 0.6, 3.1, -1, t, { olho: 1.1, sobr: -0.6, pupX: 0.8 }); rV(156, 138 - p, 3.4, 1, t, { ...F, fim: c.fim, olho: 1.25, sobr: -0.9, pupX: 1 }); braco({ x: 170, y: 280 }, { x: 292, y: 220 - p }, -0.15, 1.2);
  };
  // ================================================================ A CASA DELE
  D['07-03'] = (t, kf, c) => treme(t, 5, () => {   // de lado: o corpo inteiro para trás, puxando
    dentro(t, c, { jx: 290, jy: 40, jw: 180, jh: 100, rumo: (t - c.inicio) * 170, atras(h) { const x = 440 - (t - c.inicio) * 60; farois2(x, h - 6, 5, 2.4, t); } }); const p = Math.sin(t * 4) * 6; girado(170, 230, -0.14, () => rV(150 - p, 132, 3.7, 1, t, { ...F, fim: c.fim, olho: 1.2, sobr: 1.2, pupX: 1 })); volante(372, 200, 62, (t - c.inicio) * 1.8, { chato: 0.95 }); braco({ x: 170, y: 290 }, { x: 306 - p * 0.4, y: 196 }, -0.2, 1.35);
  });
  D['07-06'] = (t, kf, c) => {   // o rosto do Batata iluminado pela tela que pisca 4-1-7
    dentro(t, c, { jw: 0, lampada: 0.05 }); const s = (t * 5) % 20, on = [0, 1, 2, 3, 6, 9, 10, 11, 12, 13, 14, 15].includes(Math.floor(s)) && s % 1 < 0.6; rB(214, 132, 4, 1, t, { ...F, fim: c.fim, olho: 1.15, sobr: 0.7, pupX: 1, pupY: 0.3 }); A(0.35, () => R(0, 0, PW, PH, '#04060a')); luzDe(1, on ? 0.6 : 0.15, '94,242,208'); rr(430, 90, 60, 110, 8, '#0d0b14'); rr(436, 96, 60, 98, 5, on ? TELA : '#0c3a2e');
  };
  D['07-08'] = (t, kf, c) => {   // o sorriso some; no visor, o reflexo da seta
    dentro(t, c, { jw: 0, lampada: 0.12 }); const V = rV(240, 130, lerp(4.5, 5, suave(kf)), -1, t, { ...F, fim: c.fim, olho: 1.2, sobr: 0.9 * clamp(kf * 2), pupX: 0.3 }); luzDe(-1, 0.3, '94,242,208'); A(0.3, () => { g.save(); g.beginPath(); g.ellipse(V.x, V.y, V.rx, V.ry, 0, 0, 7); g.clip(); seta({ x: V.x - 44, y: V.y - 6 }, { x: V.x - 44, y: V.y - 38 }, TELA, 5); g.restore(); });
  };
  D['08-02'] = (t, kf, c) => {   // o mostrador com a fatia de quatro minutos, sendo comida
    const m = pal(c, /cada/), u = desde(t, m, Math.max(1.2, c.fim_voz - m)); dentro(t, c, { jx: 24, jy: 48, jw: 120, jh: 80, v: -1.2 }); rV(122, 150, 3, 1, t, { ...F, fim: c.fim, olho: 1.05, sobr: 0.8, pupX: 1 }); const X = 342, Y = 134, r = 68; circ(X, Y, r + 8, '#15131d'); circ(X, Y, r + 5, '#8f94a8'); circ(X, Y, r, '#0a1420'); const f = (a, b, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r - 5, -Math.PI / 2 + a * Math.PI * 2, -Math.PI / 2 + b * Math.PI * 2); g.fill(); }; f(0, 38 / 42, '#8a6f1e'); f(38 / 42, lerp(1, 38.6 / 42, u), COR.ok); circ(X, Y, 32, '#0a1420'); rotulo('+' + (4 - Math.floor(u * 2.99)), X, Y, u > 0.6 ? COR.alerta : COR.ok, 80); rotulo('DE FOLGA', X, Y + 90, '#ffffff', 26);
  };
  D['08-04'] = (t, kf, c) => {   // uma mão em cada escolha
    const b = suave(desde(t, pal(c, /outra/), 0.8)), a = suave(desde(t, c.inicio, 0.8)), o = Math.sin(t * 1.6); dentro(t, c, { jw: 0, lampada: 0.35 }); circ(66, 136, 32, '#15131d'); circ(66, 136, 28, '#8f94a8'); circ(66, 136, 16, '#123a44'); brilho(66, 136, 60, COR.ciano, 0.6); P9.mangueira({ x: 80, y: 136 }, { x: 190, y: 220 }, t, { barriga: 30 }); rr(368, 60, 120, 160, 10, '#15131d'); rr(372, 64, 120, 152, 8, '#6b667f'); rr(396, 96, 22, 84, 8, '#1b1826'); rr(400, 122 + 2 * o, 40, 16, 6, VERM); brilho(414, 130, 50, VERM, 0.5 * b);
    rV(240, 122, 3.2, o > 0 ? 1 : -1, t, { olho: 1.25, sobr: 1, pupX: 1 }); braco({ x: 170, y: 300 }, { x: lerp(170, 112, a), y: lerp(240, 158, a) }, Math.PI + 0.5, 1.3); braco({ x: 320, y: 300 }, { x: lerp(330, 392, b), y: lerp(260, 152, b) }, -0.5, 1.3); A(a, () => rotulo('AR', 66, 88, COR.ciano, 32)); A(b, () => rotulo('PORTA', 414, 82, COR.alerta, 28));
  };

  // ================================================================ a pergunta: FICAR (norte) ou PULAR (Enzo)
  D['08-05'] = (t, kf, c, p) => {
    const ou = (c.palavras || []).find((w) => /^ou$/i.test(w.p.replace(/[^\wà-ú]/gi, ''))), mA = clamp((t - c.inicio - 0.3) / 0.5), mB = ou ? clamp((t - ou.i) / 0.5) : clamp((t - c.fim_voz + 0.3) / 0.6);
    des(t, c, 0.1); farois2(436, 158, 5, 2.4, t, 0.3 + 0.7 * mB); for (let i = 0; i < 2; i++) monte(352 + i * 34, 190, 0.5 * mB + 0.01, t, { anda: true, dir: -1 }); roverLado(206, 236, 1.6, t, { d: -1, anda: 1, porta: mB, ang: t }); for (const [x, cor] of [[178, VV], [162, VB]]) { circ(x, 144, 6, '#eef0f8'); R(x - 4, 148, 8, 2, cor); }
    POS.push(() => {
      for (const [x, cor, txt, al] of [[W * 0.25, COR.ciano, p.a, mA], [W * 0.75, COR.ouro, p.b, mB]]) { const [g1, g2] = txt.split(' · '); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(20,16,31,0.94)'; ctx.fillRect(x - 330, 210, 660, 250); ctx.fillStyle = cor; ctx.fillRect(x - 330, 210, 660, 8); ctx.fillRect(x - 330, 452, 660, 8); T(g1, x, 305, 92, cor, { maxW: 600 }); T(g2, x, 402, 34, '#ffffff', { maxW: 600 }); }
      ctx.globalAlpha = mB; T('OU', W / 2, 335, 52, '#ffffff'); ctx.globalAlpha = 1;
    });
  };

  // ---------------------------------------------------------------- liga: na Parte 12 toda cena vem da tabela D12
  for (const nome of ['acao', 'cabineVazia', 'cenario', 'farois', 'recado', 'mapaVermes', 'mapa', 'dedo', 'painel', 'zigue', 'lanterna', 'pergunta']) {
    const antiga = CENAS[nome];
    CENAS[nome] = function (t, k, p, kf, c) { if (LT.parte !== 12) return antiga ? antiga.call(CENAS, t, k, p, kf, c) : undefined; P11.setC(c); const f = D[c.id]; if (!f) throw new Error('Parte 12: falta a cena ' + c.id); g.save(); f(t, kf, c, p); g.restore(); };
  }

  // capa: a cabine acesa, o banco vazio, o volante girando, e os dois do lado de fora
  THUMBS[12] = function (frase) {
    POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; P11.setC({}); CAM = { vx: 0, vy: 0, vw: PW, vh: PH };
    const c = { plano_ini: 0, inicio: 0, fim: 1, fim_voz: 1, id: '' }; dentro(0.4, c, { jw: 0, lampada: 0.9 }); rr(20, 18, 250, 176, 22, '#100e18'); g.save(); g.beginPath(); g.roundRect(26, 24, 238, 164, 18); g.clip(); des(0.4, c, 0.5); brilho(150, 100, 150, '#ffcf7a', 0.45); rV(196, 112, 3.1, 1, 0.4, { olho: 1.4, sobr: 1.1, pupX: 1 }); rB(84, 118, 2.9, 1, 0.4, { olho: 1.4, sobr: 1, pupX: 1 }); g.restore();
    rr(368, 70, 104, 220, 22, '#100e18'); rr(372, 74, 96, 220, 20, grad(372, 0, 468, 0, '#6b6582', '#37334a')); rr(390, 32, 60, 48, 14, '#100e18'); rr(393, 35, 54, 44, 12, '#625d78'); volante(314, 128, 58, 0.7, { chato: 0.96 }); g.strokeStyle = VERM; g.lineWidth = 6; g.beginPath(); g.arc(314, 128, 76, -2.5, -0.7); g.stroke(); seta({ x: 366, y: 72 }, { x: 376, y: 84 }, VERM, 6);
    POS = []; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(px, 0, 0, PW, PH, 0, 0, W, H); const gr = ctx.createLinearGradient(0, H - 380, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.92)'); ctx.fillStyle = gr; ctx.fillRect(0, H - 380, W, 380);
    ctx.strokeStyle = VERM; ctx.lineWidth = 12; ctx.setLineDash([34, 20]); ctx.beginPath(); ctx.ellipse(1680, 560, 230, 330, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); T('VAZIO', 1680, 640, 84, VERM); T((frase || 'CADÊ O MOTORISTA?').replace('|', ' '), W / 2, H - 125, 170, COR.ouro, { maxW: W * 0.92 }); ctx.fillStyle = COR.ouro; ctx.fillRect(1480, 40, 400, 104); ctx.fillStyle = '#05040a'; ctx.fillRect(1490, 50, 380, 84); T('PARTE 12', 1680, 94, 40, COR.ouro, { borda: false });
    return tela.toDataURL('image/png');
  };

  // as cenas já vêm enquadradas: plano geral, sem o zoom automático em focos das versões antigas
  const carregarAntes = window.carregar;
  window.carregar = (lt) => {
    if (lt.parte === 12) { const nomes = new Set(lt.cenas.map((c) => c.cena)); for (const n of Object.keys(FOCOS)) if (nomes.has(n.split('_')[0])) delete FOCOS[n]; for (const n of nomes) FOCOS[n] = { geral: [240, 135, 1] }; const falta = lt.cenas.filter((c) => !D[c.id]).map((c) => c.id); if (falta.length) throw new Error('Parte 12: faltam cenas ' + falta); }
    return carregarAntes(lt);
  };
})();
