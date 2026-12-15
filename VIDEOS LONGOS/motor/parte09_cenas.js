// Parte 9 ("Duas Vegas no rádio") · cenas novas (a coisa única, as duas Vegas) e variações de cenas antigas.
// Depende de longo.js e parte09.js. As variações só valem quando LT.parte === 9: as partes antigas continuam iguais.
(function () {
  const { VB, VV, VG, VERDE, CH, setC, visor, dunas, anel, noite, mangueira, eu, ele, tubo, luva, aparelho, rosto, boca, monte, medir, costas, AC } = P9;

  // ================================================================ cenas novas
  // o deserto em corte: doze vermes separados, cada um debaixo do seu monte; bem mais fundo, uma coisa maior.
  // O pulso sai dela e chega nos doze no mesmo instante: todos acendem e viram juntos (ninguém copia ninguém).
  CENAS.rainha = function (t, k, p, kf, c) {
    setC(c); const dt = t - c.plano_ini, ciclo = ((dt % 7) + 7) % 7;
    const terra = (chao) => { const gr = g.createLinearGradient(0, 0, 0, chao); gr.addColorStop(0, '#060512'); gr.addColorStop(1, '#2a1830'); g.fillStyle = gr; g.fillRect(0, 0, PW, chao); for (let i = 0; i < 50; i++) R(hash(i, 1401) * PW, hash(i, 1402) * (chao - 20), 1, 1, '#8f8fb0');
      const gs = g.createLinearGradient(0, chao, 0, PH); gs.addColorStop(0, '#5a3424'); gs.addColorStop(0.4, '#2e1a16'); gs.addColorStop(1, '#0a0608'); g.fillStyle = gs; g.fillRect(0, chao - 30, PW, PH);
      const sup = dunas(chao + 4, 12, 170, 40, '#3a2219', '#26140f', chao + 30); for (let j = 0; j < 8; j++) A(0.3, () => { g.strokeStyle = '#150c0c'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= PW; x += 12) g.lineTo(x, chao + 40 + j * 26 + Math.sin(x * 0.02 + j) * 5); g.stroke(); }); return sup; };
    const frente = (y, cor = VERDE) => { if (y < 0 || y > PH) return; A(0.55, () => { g.strokeStyle = cor; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= PW; x += 8) g.lineTo(x, y + Math.sin(x * 0.03 + t * 2) * 3); g.stroke(); }); brilho(240, y, 170, cor, 0.1); };
    if (p.boca) {   // a cabeça dela, de perto, subindo da escuridão: a ponta fechada abre devagar as três placas
      R(0, 0, PW, PH, '#07040a'); for (let j = 0; j < 9; j++) A(0.25, () => { g.strokeStyle = '#1c1014'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= PW; x += 12) g.lineTo(x, 20 + j * 30 + Math.sin(x * 0.02 + j) * 6); g.stroke(); });
      const sobe = suave(clamp(kf * 1.6)), ab = clamp((kf - 0.35) / 0.45) * 0.9, pts = []; for (let i = 0; i < 18; i++) pts.push({ x: 240 + Math.sin(i * 0.35 + t * 0.8) * 6 * i * 0.15 - i * 4, y: lerp(280, 176, sobe) + i * 16 });
      brilho(240, 140, 200, VERDE, 0.1 + 0.4 * onda7(t, c.plano_ini)); verme(pts, 58, t, { t7: c.plano_ini, boca: ab }); frente(PH - ciclo * 50); return;
    }
    if (p.sobVoces) {   // de perto: vocês dois em cima; logo abaixo das botas, a ponta de um deles; a ordem passa por baixo
      const sup = terra(150); const y0 = PH - ciclo * 40, passa = Math.exp(-Math.pow((y0 - 190) / 18, 2));
      colono(210, sup(210) + 1, t, { quem: 'vinny', esc: 3, fase: 1 }); colono(280, sup(280) + 1, t, { quem: 'voce', esc: 3 });
      const pts = []; for (let i = 0; i < 16; i++) pts.push({ x: 246 + Math.sin(i * 0.4 + t) * 4 + i * 5, y: 196 + i * 8 }); verme(pts, 16, t, { t7: c.plano_ini + 1.4 - 7, boca: 0 });
      if (y0 > 166) frente(y0); for (const x of [210, 280]) brilho(x, sup(x) + 4, 40, VERDE, passa); rotulo('DEBAIXO DE VOCÊS', 240, 214, COR.ouro, 28); return;
    }
    if (p.escuta) {   // de perto, embaixo: três deles erguem a ponta para o som do rádio que desce pela areia
      const sup = terra(64); colono(240, sup(240) + 1, t, { quem: 'voce', esc: 1.6 }); aparelho(250, sup(250) - 24, 0.36, true, t, { cor: VB });
      for (let r = 0; r < 5; r++) { const q = ((t * 0.5 + r / 5) % 1); A(0.7 * (1 - q), () => { g.strokeStyle = VG; g.lineWidth = 2; g.beginPath(); g.ellipse(250, sup(250) - 8, 30 + q * 220, 8 + q * 150, 0, 0.05, Math.PI - 0.05); g.stroke(); }); }
      for (const [x, d] of [[110, 1], [240, 0], [370, -1]]) { const pts = [], vira = suave(clamp(kf * 2)); for (let i = 0; i < 14; i++) { const u = i / 13; pts.push({ x: x + d * 30 * (1 - u) * vira + Math.sin(u * 3 + x) * 10 * u, y: 150 - 20 * vira * (1 - u) + i * 11 }); } verme(pts, 19, t, { t7: c.plano_ini, boca: 0.15 * vira }); }
      rotulo('ELA ESCUTA', 240, 248, VG, 34); return;
    }
    // o plano geral: doze vermes separados, e ela bem mais embaixo; a frente do pulso sobe reta e chega nos doze juntos
    const sup = terra(70), Q = { x: 240, y: 212 }, onda = ciclo * 70, yF = Q.y - 30 - onda, chega = Math.exp(-Math.pow((yF - 140) / 16, 2));
    const corpo = []; for (let i = 0; i < 40; i++) { const a = Math.PI * (1.5 - i * 0.05); corpo.push({ x: Q.x + Math.cos(a) * (20 + i * 5.6), y: Q.y + Math.sin(a) * (10 + i * 0.8) + 22 + i * 0.5 }); }
    A(0.9, () => verme(corpo, 30, t, { t7: c.plano_ini, boca: 0.05 })); brilho(Q.x, Q.y - 20, 110 + 40 * Math.exp(-ciclo * 2), VERDE, 0.15 + 0.5 * Math.exp(-ciclo * 1.6)); frente(yF); frente(yF + 22);
    const lado = Math.floor(dt / 7) % 2 ? 1 : -1, w = clamp((ciclo - 1.0) * 3), vira = w * lado - (1 - w) * lado;
    for (let i = 0; i < 12; i++) {
      const x = 24 + i * 39.3, topo = sup(x) + 22 + (i % 3) * 5, pts = [];
      for (let j = 0; j < 11; j++) { const u = j / 10; pts.push({ x: x + vira * 6 * (1 - u) + Math.sin(u * 4 + i) * 7 * u, y: topo + j * 7 }); }
      verme(pts, 7.5, t, { t7: c.plano_ini + 1.0 - 7, boca: 0 }); if (chega > 0.1) brilho(x, topo + 30, 26, VERDE, chega);
      g.fillStyle = '#7a4c34'; g.beginPath(); g.ellipse(x, sup(x) + 2, 13, 6, 0, Math.PI, 0); g.fill();
    }
    A(clamp(dt * 1.2 - 1), () => rotulo('12 VERMES · 1 ORDEM', 240, 40, COR.ouro, 36));
  };
  CENAS.umSo = CENAS.rainha;
  // tela dividida: a mesma voz, o mesmo rosto, ordens contrárias (as duas metades são idênticas de propósito)
  CENAS.duasVegas = function (t, k, p, kf, c) {
    setC(c); R(0, 0, PW, PH, '#07060f');
    for (const [i, x0, d] of [[1, 8, 1], [2, 244, -1]]) {
      const at = p.fala ? p.fala === i && t < c.fim : true; R(x0, 34, 228, 196, at ? '#14283a' : '#0c1420'); for (let y = 36; y < 228; y += 4) A(0.08, () => R(x0, y, 228, 1, VG));
      g.save(); g.beginPath(); g.rect(x0, 34, 228, 196); g.clip();
      (() => rosto(x0 + 114 - d * 14, 124, 2.5, 'vega', d, t, { olho: Math.sin(t * 0.9) > 0.985 ? 0.1 : 0.95, boca: at && p.fala ? 1 : 0, fim: c.fim }))(); if (!at) A(0.62, () => R(x0, 34, 228, 196, '#070b12'));
      for (let j = 0; j < 40; j++) A(0.25, () => R(x0 + hash(j, Math.floor(t * 18) + i) * 228, 34 + hash(j + 50, Math.floor(t * 18) + i) * 196, 14, 1, VG));
      g.restore(); for (let j = 0; j < 30; j++) { const h = at ? 2 + Math.abs(Math.sin(t * 12 + j * 0.9)) * 14 : 1; R(x0 + 24 + j * 6, 216 - h / 2, 3, h, at ? '#5ef2d0' : '#2a3a4a'); }
      rotulo('VEGA', i === 1 ? 196 : 284, 64, at ? '#ffffff' : '#6b7488', 34); if (!p.fala) A(clamp(kf * 4 - 2), () => rotulo(i === 1 ? 'CORRE' : 'FICA', x0 + 114, 190, COR.ouro, 60));
    }
    R(238, 30, 4, 204, '#3a3352');
  };

  // ================================================================ variações, só na Parte 9
  const troca = (nome, f) => { const antiga = CENAS[nome]; CENAS[nome] = function (t, k, p, kf, c) { setC(c); if (LT.parte !== 9 || f(t, k, p, kf, c) === false) return antiga.call(CENAS, t, k, p, kf, c); }; };
  troca('acao', (t, k, p, kf, c) => { if (!AC[p.a]) return false; AC[p.a](t, kf, c, p); if (!['maoPeixe', 'riscaAreia', 'pegadasAtras'].includes(p.a)) vento(t, 18, 0.4, '#6a4a44'); });
  troca('radio', (t, k, p, kf, c) => {
    if (p.liga) {   // o dedo do VinnY aperta o botão e o rádio acende
      noite(t, c, { perto: 0.45 }); const on = kf > 0.62; luva(lerp(90, 182, suave(clamp(kf * 1.7))), 150, 0, 1.2, 1); aparelho(250, 150, 1.9, on, t, { cor: VV }); if (on) anel(270, 48, t, COR.alerta, { r: 300, n: 5 }); return;
    }
    if (!p.auto) return false;   // a chamada automática: liga, chama, desliga
    R(0, 0, PW, PH, '#0b0914'); const q = ((t - c.plano_ini) % 3) / 3, on = q > 0.3 && q < 0.66; aparelho(110, 158, 1.9, on, t, { cor: VV }); if (on) anel(131, 54, t, COR.alerta, { r: 130 });
    ['LIGA', 'CHAMA', 'DESLIGA'].forEach((s, i) => { const at = q >= i / 3 && q < (i + 1) / 3; R(240, 66 + i * 50, 200, 40, at ? '#2a2140' : '#120e1c'); R(240, 66 + i * 50, 5, 40, at ? COR.ouro : '#3a3352'); rotulo(s, 345, 87 + i * 50, at ? COR.ouro : '#6b6f86', 36); });
  });
  // os riscos de cada rodada, contados de um jeito diferente a cada vez (nunca a manga inteira: a fita tem só 4 casas)
  const lapis = (x, y, ang) => { g.save(); g.translate(x, y); g.rotate(ang); R(-4, -50, 8, 44, '#e8c25a'); R(-4, -50, 8, 8, '#e0607a'); g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(-4, -6); g.lineTo(4, -6); g.lineTo(0, 1); g.fill(); g.restore(); };
  const fita = (x, y, w, h, n, novo, cor4) => {   // a fita de 4 casas colada na manga, com n riscos (o último sendo feito: novo de 0 a 1)
    R(x, y, w, h, '#e8dca8'); R(x, y, w, 3, '#f6eec8'); for (let i = 1; i < 4; i++) A(0.35, () => R(x + i * w / 4, y + 4, 1.5, h - 8, '#9a8a5a'));
    for (let i = 0; i < n; i++) { const L = i === n - 1 ? novo : 1; if (L > 0) seg({ x: x + (i + 0.5) * w / 4 - 2, y: y + 8 }, { x: x + (i + 0.5) * w / 4 + 2, y: y + 8 + (h - 16) * L }, 5, i === 3 && cor4 ? cor4 : '#1c1c38'); }
    return (i, L) => ({ x: x + (i + 0.5) * w / 4 + 2, y: y + 8 + (h - 16) * L });
  };
  troca('manga', (t, k, p, kf, c) => {
    if (!p.rodada) return false; const m = p.modo || 'braco', on = onda7(t, c.plano_ini);
    if (m === 'braco') {   // o braço inteiro de lado, do ombro à luva; o lápis faz o primeiro risco na fita
      noite(t, c, { perto: 0.55 }); R(0, 40, 60, 230, '#d8dbe6'); R(0, 120, 60, 10, VB);
      g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(40, 118, 330, 70, 30); g.fill(); R(40, 176, 330, 12, '#b8bccb'); R(210, 116, 10, 74, '#c4c8d6');
      R(352, 112, 22, 82, '#6b6f86'); P9.luva(410, 150, 0, 1.6);
      const L = clamp((kf - 0.45) / 0.3), pt = fita(96, 128, 104, 50, 1, L)(0, L); lapis(pt.x + (L <= 0 ? 60 * (1 - clamp(kf * 2.2)) : 0), pt.y + (L <= 0 ? 80 * (1 - clamp(kf * 2.2)) : 0), 0.5);
      brilho(120, 230, 60, VERDE, 0.4 * on); rotulo('RISCO 1 DE 4', 240, 56, COR.ouro, 40); return;
    }
    if (m === 'monte') {   // o braço erguido; atrás, o monte chegando; o quarto risco sai vermelho, rápido
      noite(t, c, { semColonia: true, perto: 0.2 }); monte(300, 250, 3.4, t, { anda: kf < 0.5, dir: -1, t7: c.plano_ini });
      girado(150, 190, -0.9, () => { g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(60, 160, 260, 60, 26); g.fill(); R(60, 210, 260, 10, '#b8bccb'); R(300, 156, 18, 68, '#6b6f86'); P9.luva(350, 190, 0, 1.4); const pt = fita(110, 166, 120, 44, 4, clamp(kf / 0.35), '#c22f3e')(3, clamp(kf / 0.35)); lapis(pt.x, pt.y, 0.4); });
      if (kf > 0.35) A(0.35 * (1 - clamp((kf - 0.35) * 3)), () => R(0, 0, PW, PH, '#ff3b4a')); rotulo('RISCO 4 · DESLIGA', 240, 52, COR.alerta, 42); return;
    }
    if (m === 'grade') {   // na areia: um monte por coluna, um teste por linha; os riscos caem todos na mesma coluna
      R(0, 0, PW, PH, '#3a2218'); for (let i = 0; i < 170; i++) A(0.5, () => R(hash(i, 1370) * PW, hash(i, 1371) * PH, 4, 1, i % 2 ? '#54342a' : '#20110b'));
      const risco = (p1, q, w) => { seg({ x: p1.x + 2, y: p1.y + 1 }, { x: q.x + 2, y: q.y + 1 }, w + 2, '#8a5a40'); seg(p1, q, w, '#120805'); };
      for (let i = 0; i < 12; i++) { const x = 74 + i * 30; g.fillStyle = '#6a4230'; g.beginPath(); g.ellipse(x, 102, 11, 7, 0, Math.PI, 0); g.fill(); }
      for (let r = 0; r < 3; r++) { rotulo(`TESTE ${r + 1}`, 34, 136 + r * 40, '#c9ced9', 16); for (let i = 0; i < 12; i++) { const u = clamp(kf * 1.25 * 36 - (r * 12 + i)); if (u > 0) risco({ x: 74 + i * 30, y: 124 + r * 40 }, { x: 74 + i * 30, y: 124 + r * 40 + 22 * u }, 3); } }
      const n = Math.min(36, Math.floor(kf * 1.25 * 36)), q = { x: 74 + (n % 12) * 30, y: 150 + Math.floor(Math.min(35, n) / 12) * 40 }; P9.luva(q.x + 30, q.y + 30, -1.1, 1.0, 1);
      if (kf > 0.8) A(clamp((kf - 0.8) * 5), () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.strokeRect(58, 118, 364, 112); });
      rotulo(`${Math.max(1, Math.min(12, n))} MONTES · 0 ATRASO`, 240, 52, COR.ouro, 38); return;
    }
    if (m === 'pulso') {   // o pulso do traje: a tela marca o ar; a fita velha riscada por cima, a nova com o primeiro risco
      noite(t, c, { perto: 0.6 }); g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(-30, 96, 420, 120, 40); g.fill(); R(-30, 200, 420, 16, '#b8bccb'); R(360, 90, 26, 132, '#6b6f86'); P9.luva(430, 156, 0, 1.8);
      R(250, 118, 96, 66, '#1b1728'); R(256, 124, 84, 54, '#07150f'); rotulo('AR', 298, 138, '#5ef2d0', 18); rotulo('16 MIN', 298, 162, Math.floor(t * 2) % 2 ? COR.alerta : '#5ef2d0', 26);
      fita(30, 108, 96, 40, 4, 1, '#c22f3e'); A(clamp(kf * 3), () => seg({ x: 26, y: 130 }, { x: 132, y: 126 }, 3, '#c22f3e'));
      const L = clamp((kf - 0.55) / 0.25), pt = fita(140, 160, 96, 40, 1, L)(0, L); if (kf > 0.4) lapis(pt.x, pt.y, 0.5); rotulo('NOVA RODADA · RISCO 1', 240, 86, COR.ouro, 30); return;
    }
    if (m === 'luva') {   // as costas da luva, com o rádio na mão: dois riscos; o rádio chama de novo
      noite(t, c, { perto: 0.5 }); const chama = kf > 0.45; g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(-20, 168, 200, 70, 28); g.fill(); R(150, 160, 24, 86, '#6b6f86');
      g.fillStyle = '#9aa0b5'; g.beginPath(); g.roundRect(170, 150, 120, 96, 26); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(280, 154 + i * 22, 44, 18, 9); g.fill(); }
      for (let i = 0; i < 2; i++) { const L = i === 1 ? clamp(kf / 0.3) : 1; if (L > 0) seg({ x: 206 + i * 26, y: 170 }, { x: 210 + i * 26, y: 170 + 50 * L }, 5, '#1c1c38'); }
      aparelho(330, 120, 1.7, chama, t, { cor: VB, ang: 0.15 }); if (chama) anel(346, 34, t, COR.alerta, { r: 160 }); rotulo('RISCO 2', 110, 60, COR.ouro, 42); return;
    }
    // 'leds': a frente do rádio, quatro luzes acesas; o polegar aperta e tudo apaga
    noite(t, c, { perto: 0.65 }); const off = kf > 0.5; aparelho(240, 176, 2.5, !off, t, { cor: VB }); R(196, 98, 88, 18, '#1b1728');
    for (let i = 0; i < 4; i++) { const x = 207 + i * 22, aceso = !off && kf * 8 > i; circ(x, 107, 6, aceso ? '#ff3b4a' : '#3a1820'); if (aceso) brilho(x, 107, 18, '#ff3b4a', 0.7); }
    const pol = clamp((kf - 0.3) / 0.2); P9.luva(lerp(400, 300, pol), lerp(240, 176, pol), Math.PI + 0.6, 1.4, 1); if (off) A(clamp((kf - 0.5) * 6), () => rotulo('DESLIGADO', 240, 238, '#9aa0b5', 34));
    rotulo('RISCO 4', 92, 120, COR.alerta, 40);
  });
  troca('sonar', (t, k, p, kf, c) => {
    if (!p.apaga) return false;
    if (p.mapa) {   // o que a torre fazia: chamava os vermes e trazia a voz
      R(0, 0, PW, PH, '#0a0812');
      for (const [x, tit, cor, i] of [[125, 'CHAMAVA OS VERMES', COR.alerta, 0], [355, 'TRAZIA A VOZ', VG, 1]]) {
        R(x - 105, 40, 210, 190, '#151022');
        A(clamp(kf * 3 - i * 1.1), () => {
          seg({ x, y: 200 }, { x, y: 104 }, 5, '#9aa0b5'); for (let j = 0; j < 4; j++) seg({ x: x - 14 + (j % 2) * 28, y: 194 - j * 24 }, { x: x + 14 - (j % 2) * 28, y: 174 - j * 24 }, 2, '#6b6f86'); circ(x, 100, 7, cor); anel(x, 100, t, cor, { r: 84 });
          if (!i) { monte(x - 64, 214, 0.6, t, { anda: true, dir: 1 }); monte(x + 64, 214, 0.6, t, { anda: true, dir: -1 }); } else for (let j = 0; j < 14; j++) { const h = 1 + Math.abs(Math.sin(t * 9 + j)) * 16; R(x - 62 + j * 9, 214 - h / 2, 4, h, VG); }
          rotulo(tit, x, 60, cor, 26);
        });
      }
      return;
    }
    const ap = kf > 0.62; noite(t, c, { semColonia: true });   // a torre de perto, apagando
    for (let i = -4; i <= 4; i++) { g.fillStyle = '#b8bed0'; g.beginPath(); g.ellipse(210 + i * 34, 184, 19, 15, 0, Math.PI, 0); g.fill(); for (let j = -1; j <= 1; j++) R(209 + i * 34 + j * 7, 176, 3, 3, '#ffd98a'); } brilho(210, 176, 130, '#ffb060', 0.2);
    seg({ x: 400, y: 186 }, { x: 400, y: 78 }, 6, '#8a8fa4'); for (let j = 0; j < 5; j++) seg({ x: 390 + (j % 2) * 20, y: 182 - j * 20 }, { x: 410 - (j % 2) * 20, y: 164 - j * 20 }, 2, '#6b6f86'); R(386, 70, 28, 10, '#c9ced9');
    const pis = !ap && Math.floor(t * 2.4) % 2; circ(400, 62, 7, ap ? '#2a1a20' : pis ? '#ff5a5a' : '#8a2a34'); if (!ap) { brilho(400, 62, 60, '#ff3b4a', pis ? 0.9 : 0.25); anel(400, 62, t, VG, { r: 190 }); } else A(clamp((kf - 0.62) * 6) * 0.3, () => R(0, 0, PW, PH, '#03020a'));
  });
  troca('mapaVermes', (t, k, p, kf, c) => {   // a planície de cima, com montes grandes e legíveis
    const dt = t - c.plano_ini, on = onda7(t, c.plano_ini), V = p.isca ? { x: 400, y: 150 } : { x: 240, y: 136 }, I = { x: 160, y: 136 }, alvo = p.isca ? I : V, pulsa = p.pisca || p.juntos, N = p.vem ? 3 : 12;
    R(0, 0, PW, PH, '#24150f');
    for (let i = 0; i < 9; i++) {   // as cristas das dunas vistas de cima: lado de sombra e marcas do vento
      const y0 = -10 + i * 34, cr = (x) => y0 + Math.sin(x * 0.012 + i * 1.9) * 14 + Math.sin(x * 0.031 + i) * 5;
      g.fillStyle = '#1a0f0a'; g.beginPath(); g.moveTo(0, cr(0)); for (let x = 0; x <= PW; x += 6) g.lineTo(x, cr(x)); for (let x = PW; x >= 0; x -= 6) g.lineTo(x, cr(x) + 12 + Math.sin(x * 0.02 + i) * 4); g.fill();
      g.strokeStyle = '#4a2e20'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= PW; x += 6) g.lineTo(x, cr(x)); g.stroke();
      for (let j = 1; j < 4; j++) A(0.35, () => { g.strokeStyle = '#2e1b12'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= PW; x += 6) g.lineTo(x, cr(x) - j * 7 + Math.sin(x * 0.09 + j) * 1.5); g.stroke(); });
    }
    const ciclo = dt % 2.8, ligado = p.soVoces ? true : pulsa ? ciclo < 1.4 : true, prog = p.soVoces ? 0 : pulsa ? (Math.floor(dt / 2.8) * 1.4 + Math.min(ciclo, 1.4)) * 0.045 : saida(kf) * 0.5, vis = p.doze ? (kf < 0.45 ? 3 : kf < 0.72 ? 7 : 12) : N;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 + 0.35, rx = p.isca ? 140 : 200, x0 = alvo.x + Math.cos(a) * rx, y0 = alvo.y + Math.sin(a) * 84, u = clamp(prog, 0, 0.7), x = lerp(x0, alvo.x, u), y = lerp(y0, alvo.y, u), ang = Math.atan2(alvo.y - y0, alvo.x - x0), anda = ligado && !p.soVoces;
      A(i < vis ? 1 : 0.1, () => {
        if (anda) for (let j = 8; j > 0; j--) A(0.5 * (1 - j / 9), () => circ(x - Math.cos(ang) * j * 7, y - Math.sin(ang) * j * 7, 6 - j * 0.4, '#6a4230'));
        circ(x + 1, y + 2, 11, '#140b07'); circ(x, y, 10, '#8a5a3c'); circ(x - 2, y - 2, 6, '#b8805a'); brilho(x, y, 20, VERDE, 0.2 + 0.4 * on);
        if (p.juntos) { g.save(); g.translate(x, y); g.rotate(anda ? ang : ang + Math.PI / 2); g.fillStyle = COR.ouro; g.beginPath(); g.moveTo(21, 0); g.lineTo(12, -6); g.lineTo(12, 6); g.fill(); g.restore(); }
      });
    }
    if (ligado) anel(alvo.x, alvo.y, t, COR.alerta, { r: 170, n: 4, v: 0.7 }); if (p.isca) { g.setLineDash([5, 5]); g.strokeStyle = '#c9ced9'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(I.x + 16, I.y + 4); g.lineTo(V.x - 18, V.y); g.stroke(); g.setLineDash([]); rotulo('60 M', (I.x + V.x) / 2, (I.y + V.y) / 2 + 18, '#c9ced9', 22); aparelho(I.x, I.y, 0.6, ligado, t, { cor: VV }); rotulo(ligado ? 'LIGADO' : 'DESLIGADO', 400, 210, ligado ? COR.alerta : '#9aa0b5', 34); }
    circ(V.x - 7, V.y, 7, '#eef0f8'); circ(V.x - 7, V.y, 4, VB); circ(V.x + 9, V.y + 2, 7, '#eef0f8'); circ(V.x + 9, V.y + 2, 4, VV); rotulo('VOCÊS', V.x, V.y - 20, '#ffffff', 26);
    if (p.doze) rotulo(String(vis), 440, 64, COR.alerta, 90); if (p.soVoces) rotulo('ÚNICO SINAL', V.x, V.y + 28, COR.alerta, 32); if (p.juntos) rotulo('12 DE 12', 400, 66, COR.ouro, 46);
  });
  troca('verme', (t, k, p, kf, c) => {
    if (p.parado) {   // o monte freia a um passo da bota e afunda
      noite(t, c, { semColonia: true, perto: 0.1 }); R(0, 222, PW, 60, '#4a2c1e'); monte(lerp(440, 316, saida(clamp(kf * 2.4))), 224, 3.2 - 0.8 * clamp((kf - 0.6) * 2.5), t, { anda: kf < 0.4, dir: -1, t7: c.plano_ini }); P9.bota(96, 224, VB); if (kf > 0.6) { R(140, 214, 78, 2, COR.ouro); rotulo('1 PASSO', 178, 198, COR.ouro, 30); } return;
    }
    if (!p.salta) return false;   // a boca salta por cima de vocês
    noite(t, c, { semColonia: true }); const pre = clamp(kf / 0.15), u = clamp((kf - 0.15) * 1.25), tr = (hash(Math.floor(t * 24), 3) - 0.5) * 6 * (pre - u * 0.8), pts = []; g.save(); g.translate(tr, tr * 0.5);
    const bocaV = u < 0.22 ? 0 : u < 0.42 ? (u - 0.22) / 0.2 * 0.95 : u < 0.68 ? 0.95 : Math.max(0.08, 0.95 - (u - 0.68) * 3.5);   // sai fechada, abre no alto, fecha antes de mergulhar
    if (u <= 0) { g.fillStyle = '#4a2c1e'; g.beginPath(); g.ellipse(82, 230, 60, 22 * pre, 0, Math.PI, 0); g.fill(); brilho(82, 222, 90, VERDE, 0.6 * pre); for (let i = 0; i < 6; i++) A(pre, () => seg({ x: 52 + i * 12, y: 230 - 18 * pre }, { x: 50 + i * 13 + (hash(i, 7) - 0.5) * 14, y: 232 }, 2, '#1a0c08')); }
    for (let i = 0; i < 34; i++) { const a = Math.PI * (0.97 + u * 0.98) - i * 0.07; pts.push({ x: 250 + Math.cos(a) * 170, y: 250 + Math.sin(a) * 172 }); }
    verme(pts, 30, t, { chao: 230, t7: c.plano_ini, boca: bocaV }); cortinaAreia(pts, 30, t, 230); if (u > 0) jorro(82, 228, 2.4, t, 1, 2); if (u > 0.75) jorro(418, 228, 2, t, 4, 2);
    girado(215, 226, -Math.PI / 2, () => colono(215, 250, t, { quem: 'voce', esc: 2 })); girado(290, 226, -Math.PI / 2, () => colono(290, 250, t, { quem: 'vinny', esc: 2, fase: 1 })); g.restore();
  });
  troca('gotas', (t, k, p, kf, c) => {   // o visor do VinnY visto de fora, por você
    const n = p.n, cort = p.cortina; noite(t, c, { perto: 0.4 }); rosto(206, 142, 4, 'vinny', 1, t, { olho: cort ? 0.2 : n > 4 ? 0.5 : 0.85, boca: c.voz === 'vinny' ? 1 : 0, fim: c.fim, vapor: n > 4 ? 0.95 : 0.15, gotas: cort ? 22 : n });
    rotulo(cort ? 'NÃO DÁ PARA CONTAR' : n === 1 ? '1 GOTA · DE NOVO' : `${n} GOTAS POR PULSO`, 240, 52, n > 4 ? (Math.floor(t * 4) % 2 ? COR.alerta : '#ffffff') : COR.ouro, 38);
  });
  troca('radioFesta', (t, k, p, kf, c) => {
    if (p.vega) {   // dentro da colônia: a festa parou, a Vega com o rádio na mão
      const gl = g.createLinearGradient(0, 0, 0, 200); gl.addColorStop(0, '#3a2a30'); gl.addColorStop(1, '#5a3a34'); g.fillStyle = gl; g.fillRect(0, 0, PW, 200); R(0, 200, PW, 70, '#2a1c1e');
      for (let i = 0; i < 12; i++) { const x = i * 44, y = 48 + Math.sin(i * 0.9) * 8; if (i) seg({ x: x - 44, y: 48 + Math.sin((i - 1) * 0.9) * 8 }, { x, y }, 1, '#1a1214'); circ(x, y + 4, 4, ['#ffc83d', '#ff5a6e', VG, VV][i % 4]); brilho(x, y + 4, 16, '#ffc83d', 0.3); }
      for (let i = 0; i < 6; i++) A(0.8, () => colono(30 + i * 84, 206, t * 0.2, { quem: i % 2 ? 'voce' : 'vinny', esc: 2.1, dir: i < 3 ? 1 : -1, fase: i * 2 }));
      rosto(220, 136, 2.8, 'vega', 1, t, { boca: 1, fim: c.fim, olho: 1.15, sobr: -0.2 }); aparelho(360, 158, 1.5, true, t, { cor: VG, ang: -0.2 }); rotulo('VEGA · COLÔNIA', 240, 60, VG, 30); return;
    }
    if (!p.silencio) return false; const viva = 1 - clamp(kf * 2.2); noite(t, c, { perto: 0.15 }); painel(70, 70, 340, 130, '#07060f');   // a música morre no equalizador
    for (let i = 0; i < 40; i++) { const h = 1.5 + Math.abs(Math.sin(t * (5 + i * 0.4) + i)) * 88 * viva; R(78 + i * 8.2, 134 - h / 2, 5, h, i % 5 ? '#5ef2d0' : COR.ouro); } if (viva < 0.05) A(clamp(kf * 3 - 1.5), () => rotulo('SILÊNCIO', 240, 172, '#c9ced9', 40));
  });
  troca('passoPulso', (t, k, p, kf, c) => {
    if (!p.noite) return false; const aceso = kf < 0.55, x = 130 + Math.min(kf, 0.55) * 170, pose = aceso ? 'anda' : 'parado'; noite(t, c, { semColonia: true }); brilho(x + 40, 236, 170, VERDE, aceso ? 0.5 : 0.05);
    ele(x, t, { esc: 4, pose }); const B = eu(x + 82, t, { esc: 4, pose }); tubo(t, x + 12, x + 68); R(x + 14, CH - 46, 12, 10, '#8a4a2a'); R(x + 19, CH - 56, 2, 10, VV); brilho(x + 20, CH - 54, aceso ? 34 : 6, VERDE, aceso ? 0.9 : 0.2); feixe(B.lamp.x, B.lamp.y, 0.12, 160, 0.12, 0.2); rotulo(aceso ? 'LUZ · 3 PASSOS' : 'ESCURO · PARADOS', 240, 56, aceso ? '#5ef2d0' : '#9aa0b5', 36);
  });
  troca('ligados', (t, k, p, kf, c) => {   // um cilindro só, duas mangueiras
    noite(t, c, { perto: 0.2 }); const nv = 0.5 - kf * 0.06; colono(84, CH, t, { quem: 'voce', esc: 3.9, dir: 1 }); colono(396, CH, t, { quem: 'vinny', esc: 3.9, dir: -1, pose: 'agacha' }); R(206, 108, 68, 116, '#8a8fa4'); R(210, 112, 60, 108, '#e4e6f0'); R(210, 220 - 108 * nv, 60, 108 * nv, COR.ciano); R(228, 94, 24, 16, '#6b6f86');
    mangueira({ x: 236, y: 98 }, { x: 98, y: 170 }, t, { barriga: -60 }); mangueira({ x: 244, y: 98 }, { x: 380, y: 186 }, t, { barriga: -60 }); rotulo(p.alerta, 240, 56, COR.ouro, 38);
  });
  troca('recarga', (t, k, p, kf, c) => {   // o ponteiro caindo: 24, 21, 18
    const v = kf < 0.42 ? 24 : kf < 0.7 ? lerp(24, 21, clamp((kf - 0.42) * 7)) : lerp(21, 18, clamp((kf - 0.7) * 5)); noite(t, c, { perto: 0.6 }); medir(240, 138, 92, v / 45, t); rotulo(`${Math.round(v)} MIN`, 240, 192, '#c22f3e', 46);
    for (let i = 0; i < 18; i++) { const q = (t * 1.2 + i / 18) % 1; A(0.6 * (1 - q), () => circ(370 + q * 80, 90 - q * 40 + Math.sin(i) * 14, 2 + q * 7, '#f2f8ff')); }
  });
  troca('mapa', (t, k, p, kf, c) => {
    if (!p.caixa && !p.rover) return false; R(0, 0, PW, PH, '#0a1420');
    for (let x = 0; x < PW; x += 24) A(0.35, () => R(x, 0, 1, PH, '#1e3a4e')); for (let y = 0; y < PH; y += 24) A(0.35, () => R(0, y, PW, 1, '#1e3a4e')); for (let i = 0; i < 8; i++) A(0.4, () => { g.strokeStyle = '#2a4a5e'; g.lineWidth = 1; g.beginPath(); g.ellipse(hash(i, 1601) * PW, hash(i, 1602) * PH, 60, 24, 0.3, 0, Math.PI * 2); g.stroke(); });
    const V = p.caixa ? { x: 80, y: 140 } : { x: 90, y: 90 }; circ(V.x, V.y, 7, VB); circ(V.x + 14, V.y + 3, 7, VV); rotulo('VOCÊS', V.x + 4, V.y - 22, '#ffffff', 28);
    if (p.caixa) {
      const u = clamp(kf * 2 - 0.5); g.setLineDash([7, 6]); g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.moveTo(V.x + 28, V.y); g.lineTo(lerp(V.x + 28, 350, u), V.y); g.stroke(); g.setLineDash([]);
      A(u, () => { R(356, 116, 56, 44, '#b8913f'); R(356, 116, 56, 6, '#e0b860'); R(378, 126, 12, 26, '#ffffff'); R(371, 133, 26, 12, '#ffffff'); R(380, 128, 8, 22, '#e04f5f'); R(373, 135, 22, 8, '#e04f5f'); brilho(384, 138, 50, COR.ouro, 0.4); rotulo('AR + FILTRO', 384, 184, COR.ouro, 30); rotulo('600 M A LESTE', 226, 116, COR.ouro, 32); }); return;
    }
    const u = clamp(kf * 1.2); g.setLineDash([7, 6]); g.strokeStyle = VG; g.lineWidth = 2; g.beginPath(); g.moveTo(410, 206); g.lineTo(V.x + 26, V.y + 10); g.stroke(); g.setLineDash([]); for (let i = 0; i < 5; i++) circ(404 + i * 13, 214, 6, '#c9ced9'); rotulo('COLÔNIA', 424, 192, '#ffd98a', 24);
    g.save(); g.translate(lerp(370, 300, u), lerp(196, 170, u)); g.scale(1.2, 1.2); rover(0, 0, t, { dir: -1, anda: true }); g.restore(); rotulo('4 KM', 320, 108, VG, 36); rotulo('15 MIN?', 170, 206, VG, 40);
  });
  troca('fato', (t, k, p, kf, c) => {
    if (p.fato === 'purga') {   // o capacete em corte: abre a válvula, o ar usado sai, o cilindro esvazia
      const ab = kf > 0.35, nv = 0.8 - (ab ? (kf - 0.35) * 0.7 : 0); R(0, 0, PW, PH, '#0b1018'); circ(200, 142, 88, '#c9ced9'); circ(200, 142, 80, '#eef0f8'); g.fillStyle = '#16304a'; g.beginPath(); g.ellipse(214, 146, 58, 62, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 34; i++) { const q = (t * 0.5 + hash(i, 1701)) % 1, sai = ab ? q : 0; A(ab ? 1 - kf * 0.5 : 0.8, () => circ(lerp(214 + (hash(i, 1702) - 0.5) * 84, 116, sai), lerp(146 + (hash(i, 1703) - 0.5) * 92, 112, sai), 4, '#b08a8a')); }
      R(98, 98, 26, 26, ab ? '#ff5a3d' : '#6b6f86'); if (ab) for (let i = 0; i < 24; i++) { const q = (t * 1.8 + i / 24) % 1; A(1 - q, () => circ(96 - q * 80, 110 - q * 30 + (hash(i, 1704) - 0.5) * 40 * q, 2 + q * 7, '#d8b8b8')); }
      R(372, 90, 46, 124, '#8a8fa4'); R(376, 94, 38, 116, '#e4e6f0'); R(376, 210 - 116 * nv, 38, 116 * nv, COR.ciano); for (let i = 0; i < 8; i++) { const q = (t * 0.9 + i / 8) % 1; if (ab) R(lerp(370, 290, q), 142 + Math.sin(q * 6) * 4, 5, 5, VG); }
      rotulo('VÁLVULA DE PURGA', 240, 46, COR.ouro, 36); rotulo('CO₂ SAI', 56, 168, '#e0b0b0', 26); rotulo('O₂ ENTRA', 330, 172, VG, 24); return;
    }
    if (p.fato === 'co2') {   // tem oxigênio no cilindro, mas o capacete enche do ar já usado
      noite(t, c, { perto: 0.6 }); const ench = clamp(0.25 + kf * 0.9); const V = rosto(310, 118, 4, 'vinny', -1, t, { olho: 0.6 - kf * 0.35, vapor: 0.5 + kf * 0.5, gotas: 5, sobr: 0.4 });
      g.save(); g.beginPath(); g.ellipse(V.x, V.y, V.rx, V.ry, 0, 0, Math.PI * 2); g.clip(); A(0.3 * ench, () => R(V.x - V.rx, V.y - V.ry, V.rx * 2, V.ry * 2, '#b03a3a')); for (let i = 0; i < 44; i++) if (hash(i, 1721) < ench) { const x = V.x + Math.sin(t * 0.6 + i * 2.1) * V.rx * 0.9 * hash(i, 1722), y = V.y + Math.cos(t * 0.5 + i * 1.3) * V.ry * 0.9 * hash(i, 1723); circ(x, y, 3.2, '#d85a5a'); } g.restore();
      R(62, 92, 52, 124, '#8a8fa4'); R(66, 96, 44, 116, '#e4e6f0'); R(66, 152, 44, 60, COR.ciano); R(78, 80, 20, 14, '#6b6f86'); rotulo('O₂: TEM', 88, 64, VERDE, 38); if (kf > 0.4) rotulo('CO₂: DEMAIS', 372, 62, COR.alerta, 38); return;
    }
    if (p.fato === 'lira') {   // a mata da Austrália de dia; o pássaro-lira imita o que ouviu
      const ceu = g.createLinearGradient(0, 0, 0, PH); ceu.addColorStop(0, '#2c5a4a'); ceu.addColorStop(1, '#16302a'); g.fillStyle = ceu; g.fillRect(0, 0, PW, PH);
      for (let i = 0; i < 9; i++) { const x = 14 + i * 56 + hash(i, 1801) * 20; R(x - 5, 0, 10, PH, '#2a1e16'); A(0.5, () => R(x - 5, 0, 3, PH, '#4a3626')); }
      for (let i = 0; i < 40; i++) A(0.5, () => { g.fillStyle = i % 2 ? '#2e6a40' : '#3e7a4a'; g.beginPath(); g.ellipse(hash(i, 1802) * PW, 240 + hash(i, 1803) * 40, 30, 10, 0, 0, Math.PI * 2); g.fill(); });
      R(0, 236, PW, 40, '#3a2a1c'); const bx = 150, by = 200, canta = Math.abs(Math.sin(t * 9)) * 0.6;
      // a cauda em lira: duas penas largas curvas e as penas finas no meio
      for (const l of [-1, 1]) { g.strokeStyle = '#8a5a34'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx - 10, by + 6); g.bezierCurveTo(bx - 30 + l * 40, by - 60, bx - 10 + l * 70, by - 120, bx - 20 + l * 30, by - 150); g.stroke(); for (let k = 0; k < 7; k++) A(0.8, () => R(bx - 24 + l * (30 + k * 6), by - 30 - k * 16, 5, 3, '#e8d0a8')); }
      for (let k = 0; k < 9; k++) A(0.5, () => { g.strokeStyle = '#d8c8b0'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx - 10, by + 4); g.quadraticCurveTo(bx - 14 + (k - 4) * 6, by - 70, bx - 18 + (k - 4) * 9, by - 130); g.stroke(); });
      g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(bx, by, 26, 18, -0.2, 0, Math.PI * 2); g.fill(); circ(bx + 22, by - 18, 11, '#6a4a30'); circ(bx + 26, by - 21, 2, '#ffffff'); circ(bx + 26, by - 21, 1, '#000');
      g.fillStyle = '#2a1e16'; g.beginPath(); g.moveTo(bx + 31, by - 20); g.lineTo(bx + 46, by - 16 - canta * 6); g.lineTo(bx + 31, by - 14); g.fill(); g.beginPath(); g.moveTo(bx + 31, by - 14); g.lineTo(bx + 44, by - 10 + canta * 6); g.lineTo(bx + 31, by - 12); g.fill();
      seg({ x: bx - 4, y: by + 16 }, { x: bx - 8, y: 236 }, 2, '#2a1e16'); seg({ x: bx + 8, y: by + 16 }, { x: bx + 10, y: 236 }, 2, '#2a1e16');
      for (let r = 0; r < 3; r++) { const q = (t * 1.2 + r / 3) % 1; A(0.7 * (1 - q), () => { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(bx + 46, by - 16, 10 + q * 40, -0.6, 0.6); g.stroke(); }); }
      if (!p.revela) {   // o que ele imita, na ordem em que a fala diz
        const quando = (re) => { const w = c.palavras.find((x) => re.test(x.p)); return w ? clamp((t - w.i) / 0.3) : 0; };
        const caixa = (x, y, a, tit, f) => A(a, () => { painel(x - 70, y - 44, 140, 88, '#0c1a16'); f(x, y - 6); rotulo(tit, x, y + 32, '#ffffff', 18); });
        caixa(380, 62, quando(/motosserra/i), 'MOTOSSERRA', (x, y) => { R(x - 34, y - 10, 40, 20, '#e07a2a'); R(x + 6, y - 5, 34, 10, '#9aa0b5'); for (let i = 0; i < 8; i++) R(x + 8 + i * 4, y - 7 + (Math.floor(t * 20) + i) % 2 * 12, 3, 2, '#ffffff'); });
        caixa(380, 148, quando(/alarme/i), 'ALARME DE CARRO', (x, y) => { R(x - 30, y - 4, 60, 14, '#c22f3e'); R(x - 18, y - 14, 34, 12, '#c22f3e'); circ(x - 18, y + 12, 6, '#1b1728'); circ(x + 18, y + 12, 6, '#1b1728'); if (Math.floor(t * 6) % 2) brilho(x, y - 14, 30, '#ffc83d', 0.9); });
        caixa(380, 234, quando(/c[âa]mera/i), 'CÂMERA', (x, y) => { R(x - 24, y - 12, 48, 30, '#3a3d50'); circ(x, y + 3, 10, '#1b1728'); circ(x, y + 3, 6, '#5a7a9a'); R(x + 10, y - 18, 12, 6, '#3a3d50'); if (Math.floor(t * 3) % 3 === 0) A(0.6, () => R(x - 70, y - 44, 140, 88, '#ffffff')); });
        
      } else {   // o som que entra e o mesmo som que sai, igual
        const onda = (x0, y0, cor) => { g.strokeStyle = cor; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= 150; x += 2) g.lineTo(x0 + x, y0 + Math.sin(x * 0.21) * Math.sin(x * 0.047) * 22 * Math.sin(t * 3 + x * 0.02)); g.stroke(); };
        painel(270, 40, 190, 90, '#0c1a16'); painel(270, 150, 190, 90, '#0c1a16'); onda(290, 90, '#9fc4dc'); onda(290, 200, VERDE);
        rotulo('OUVIU', 365, 56, '#9fc4dc', 20); rotulo('REPETIU', 365, 166, VERDE, 20); if (kf > 0.5) rotulo('IGUAL', 365, 140, COR.ouro, 26);
      }
      return;
    }
    if (p.fato !== 'fungo') return false;   // a floresta: árvores morrendo em pontos separados; embaixo, um organismo só
    const ch = 130, ceuF = g.createLinearGradient(0, 0, 0, ch); ceuF.addColorStop(0, '#24506a'); ceuF.addColorStop(1, '#8ab0a0'); g.fillStyle = ceuF; g.fillRect(0, 0, PW, ch);
    g.fillStyle = '#3a5a58'; g.beginPath(); g.moveTo(0, ch); for (let x = 0; x <= PW; x += 40) g.lineTo(x, 66 + (x / 40 % 2) * 26); g.lineTo(PW, ch); g.fill(); R(0, ch, PW, PH, '#3a2618'); R(0, ch, PW, 6, '#4a6a2e');
    for (let i = 0; i < 12; i++) {
      const x = 18 + i * 40, morta = i % 3 === 1; R(x - 3, 80, 6, ch - 78, morta ? '#8a7a68' : '#4a3220');
      if (morta) { for (let j = 0; j < 4; j++) seg({ x, y: 84 + j * 10 }, { x: x + (j % 2 ? 14 : -14), y: 76 + j * 10 }, 2, '#8a7a68'); for (let j = 0; j < 3; j++) { const mx = x - 12 + j * 11; R(mx - 1, ch - 6, 3, 7, '#f0dcae'); g.fillStyle = '#c98a3a'; g.beginPath(); g.ellipse(mx, ch - 6, 6, 4, 0, Math.PI, 0); g.fill(); } }
      else for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? '#1e4a30' : '#26583a'; g.beginPath(); g.moveTo(x, 48 + j * 13); g.lineTo(x - 11 - j * 3, 72 + j * 13); g.lineTo(x + 11 + j * 3, 72 + j * 13); g.fill(); }
    }
    if (p.revela) {
      const u = saida(clamp(kf * 1.5)); for (let i = 0; i < 46; i++) { const a = hash(i, 1711) * Math.PI * 2, L = (60 + hash(i, 1712) * 220) * u; let pt = { x: 240, y: 180 }; for (let s = 1; s <= 9; s++) { const q = { x: 240 + Math.cos(a) * L * s / 9, y: clamp(180 + (hash(i, 1713) - 0.5) * 100 * s / 9 + Math.sin(s * 1.4 + i) * 6, ch + 8, 264) }; seg(pt, q, 1.8, i % 4 ? '#e8d8b0' : '#ffc83d'); pt = q; } }
      brilho(240, 180, 190, COR.ouro, 0.25 * u); rotulo('UM SÓ · 9,6 KM²', 240, 200, '#ffffff', 44);
    } else for (let i = 0; i < 4; i++) rotulo('?', 58 + i * 120, 170, COR.ouro, 50);
    rotulo('OREGON · EUA', 240, 44, '#ffffff', 32);
  });

  troca('estatica', (t, k, p, kf, c) => {   // a tela cheia de chiado, com a palavra que dá para ler
    const f = Math.floor(t * 24); R(0, 0, PW, PH, '#08080c'); for (let i = 0; i < 1100; i++) R(hash(i, f) * PW, hash(i + 1100, f) * PH, 3, 1, hash(i, f + 1) > 0.5 ? '#4a4a56' : '#24242c'); const voz = c.voz === 'vega';
    for (let i = 0; i < 60; i++) { const h = voz && t < c.fim ? 3 + Math.abs(Math.sin(t * 14 + i * 0.7) * Math.sin(i * 0.31 + t * 2)) * 62 : 2 + hash(i, f) * 4; R(62 + i * 6, 176 - h / 2, 4, h, voz ? VG : '#5a5a68'); }
    if (voz && hash(Math.floor(t * 8), 5) > 0.12) rotulo(p.texto, 240 + (hash(f, 6) - 0.5) * 3, 112, VG, 46); else if (!voz) rotulo('SEM VOZ', 240, 112, '#8a8a9a', 46);
  });
  troca('item', (t, k, p, kf, c) => {   // o cilindro dos dois: quanto ar sobra × quanto falta
    if (p.item !== 'cilindro') return false; const fim = /ROVER/.test(p.rotulo || ''), ar = fim ? 16 : 28, outro = fim ? 15 : 60, nv = ar / 60; noite(t, c, { perto: 0.6 });
    R(74, 96, 62, 124, '#8a8fa4'); R(78, 100, 54, 116, '#e4e6f0'); R(78, 216 - 116 * nv, 54, 116 * nv, COR.ciano); R(94, 82, 22, 16, '#6b6f86'); for (let i = 0; i < 10; i++) { const q = (t * 0.5 + i / 10) % 1; R(82 + hash(i, 4) * 44, 214 - q * 114 * nv, 2, 2, '#e6fffb'); }
    const barra = (y, v, cor, tit, val, u) => { R(176, y, 264, 26, '#1b1728'); R(176, y, 264 * (v / (fim ? 20 : 60)) * u, 26, cor); rotulo(tit, 176, y - 14, '#c9ced9', 28, 'left'); A(u, () => rotulo(val, 250, y + 14, '#ffffff', 38)); };
    barra(104, ar, COR.ciano, 'AR DOS DOIS', `${ar} MIN`, saida(clamp(kf * 4))); barra(172, outro, fim ? COR.ouro : COR.alerta, fim ? 'ROVER CHEGA EM' : 'ATÉ A COLÔNIA', fim ? '15 MIN?' : '1 HORA', saida(clamp(kf * 3 - 1.2)));
  });
  troca('radioFesta', (t, k, p) => {   // a estática da festa saindo do rádio na mão do Batata
    if (!p.longe) return false; const f = Math.floor(t * 18); R(0, 0, PW, PH, '#0b0914'); for (let i = 0; i < 260; i++) A(0.5, () => R(hash(i, f) * PW, hash(i + 300, f) * PH, 3, 1, '#2e2a3c')); luva(118, 226, -1.2, 1.4); aparelho(130, 146, 1.9, true, t, { cor: VV }); anel(151, 42, t, VG, { r: 90 });
    painel(230, 66, 210, 130, '#07060f'); for (let i = 0; i < 25; i++) { const h = 4 + Math.abs(Math.sin(t * (5 + i * 0.5) + i)) * 64; R(236 + i * 8, 186 - h, 5, h, i % 4 ? '#5ef2d0' : COR.ouro); } rotulo('♪ FESTA ♪', 335, 88, COR.ouro, 36);
    for (let i = 0; i < 5; i++) { const q = (t * 0.35 + i / 5) % 1; A(1 - q, () => { const x = 176 + q * 60 + Math.sin(t * 2 + i) * 8, y = 130 - q * 60; circ(x, y, 3, COR.ouro); R(x + 2, y - 12, 1.5, 12, COR.ouro); }); }
  });
  troca('pergunta', (t, k, p, kf, c) => {   // vocês dois no meio do escuro; à esquerda a caixa, à direita o rover que talvez venha
    noite(t, c, { perto: 0.35, semColonia: true }); const fimFala = c.palavras.length ? c.palavras[c.palavras.length - 1].f : c.inicio + 3, ou = c.palavras.find((w) => /^ou$/i.test(w.p.replace(/[^\wà-ú]/gi, ''))), mA = clamp((t - c.inicio - 0.3) / 0.5), mB = ou ? clamp((t - ou.i) / 0.5) : clamp((t - fimFala + 0.3) / 0.6);
    A(mA, () => { R(52, 178, 34, 26, '#b8913f'); R(52, 178, 34, 4, '#e0b860'); R(66, 184, 6, 16, '#e04f5f'); R(61, 189, 16, 6, '#e04f5f'); brilho(69, 190, 40, COR.ouro, 0.4); }); A(mB * 0.9, () => { brilho(398, 188, 60, '#fff4c2', 0.25 + 0.2 * Math.sin(t * 5)); g.save(); g.translate(400, 204); rover(0, 0, t, { dir: -1, anda: true }); g.restore(); });
    costas(222, 224, 2.3, VV, t); costas(262, 224, 2.3, VB, t + 1); brilho(242, 232, 110, VERDE, 0.1 + 0.4 * onda7(t, c.plano_ini));
    POS.push(() => {
      for (const [x, cor, txt, al] of [[W * 0.25, COR.ouro, p.a, mA], [W * 0.75, COR.ciano, p.b, mB]]) { const [g1, g2] = txt.split(' · '); ctx.globalAlpha = al; ctx.fillStyle = '#14101f'; ctx.fillRect(x - 330, 250, 660, 260); ctx.fillStyle = cor; ctx.fillRect(x - 330, 250, 660, 8); ctx.fillRect(x - 330, 502, 660, 8); T(g1, x, 345, 92, cor, { maxW: 600 }); T(g2, x, 445, 40, '#ffffff', { maxW: 600 }); }
      ctx.globalAlpha = mB; T('OU', W / 2, 380, 52, '#ffffff'); ctx.globalAlpha = 1;
    });
  });

  // as cenas desta parte já vêm enquadradas: plano geral (sem o zoom automático em focos das versões antigas)
  const carregarAntes = window.carregar;
  window.carregar = (lt) => {
    if (lt.parte === 9) {
      const geral = { geral: [240, 135, 1] };
      for (const n of Object.keys(FOCOS)) if (/^(manga|recarga|gotas|ligados|passoPulso|sonar|radio|radioFesta|fato|mapa|mapaVermes|verme|item|estatica)(_|$)/.test(n) && n !== 'verme_onda') delete FOCOS[n];
      for (const n of ['rainha', 'umSo', 'duasVegas', 'manga', 'recarga', 'gotas', 'ligados', 'passoPulso', 'sonar', 'radio', 'radioFesta', 'fato', 'mapa', 'mapaVermes', 'verme', 'item', 'estatica', 'pergunta']) FOCOS[n] = geral;
    }
    return carregarAntes(lt);
  };
})();
