// Operação Marte Zero · vídeo extra "8 coisas de Marte que parecem mentira (mas são reais)" (aprovado pelo dono em 23/12/2026).
// Fatos conferidos na NASA (pôr do sol do Curiosity, sons do Perseverance, Monte Olimpo, Valles Marineris, fim do Opportunity,
// Fobos). Arte nova (KIT_NOVO do cenas_novas.js), HUD próprio "Nº n", legenda do construcao.js. Nenhuma cena repete outra.
(() => {
  const { A, el, rt, ar, ln, pol, grad, faixa, luz, roupa, selo, mistCor, ceuMarte, morros, particulas, operario, soltarTags, equipe,
    chaoMarte, estrelas, CENAS } = KIT_NOVO;
  const sv = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const de = (cargo, i = 0) => equipe([cargo], 1, i)[0];
  const palT = (cena, re, f) => { const w = (cena.palavras || []).find((q) => re.test(q.p)); return w ? w.i : lerp(cena.ini, cena.fim, f); };
  const AZ = '#8fd0ff';

  // ---------------------------------------------------------------- peças comuns
  /** Céu do pôr do sol de Marte: caramelo em cima e, em volta do sol, o halo azul (az = 0..1). */
  function ceuAzul(hz, sx, sy, az = 1) {
    rt(ctx, 0, 0, W, hz, grad(0, hz, '#2a1c2a', '#7a5048', '#c8946a'));
    if (az > 0) {
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 620);
      g.addColorStop(0, `rgba(235,248,255,${az})`); g.addColorStop(0.16, `rgba(150,205,255,${0.95 * az})`);
      g.addColorStop(0.5, `rgba(80,140,210,${0.55 * az})`); g.addColorStop(1, 'rgba(80,140,210,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
    }
    el(ctx, sx, sy, 24, 24, '#f4fbff'); luz(sx, sy, 160, 'rgba(200,235,255,1)', 0.8 * Math.max(0.3, az));
  }
  function chaoNoite(hz, c1 = '#4a2a24', c2 = '#120808') { rt(ctx, 0, hz, W, H - hz, grad(hz, H, c1, c2)); chaoMarte(hz + 10, 3, false); }
  /** Planeta Marte de longe (bola com sombra e calota). */
  function planeta(x, y, r, poeira = 0, t = 0) {
    luz(x, y, r * 1.5, 'rgba(255,150,100,1)', 0.15);
    el(ctx, x, y, r, r, '#c8643c');
    particulas(26, (i, a, b, c) => { const an = a * 7, d = Math.sqrt(b) * r * 0.85; ctx.globalAlpha = 0.5; el(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d, r * (0.05 + c * 0.1), r * (0.03 + c * 0.06), i % 2 ? '#9a4428' : '#e08a5a'); });
    ctx.globalAlpha = 1; el(ctx, x - r * 0.1, y - r * 0.86, r * 0.34, r * 0.1, '#f4eee8');
    if (poeira > 0) { particulas(90, (i, a, b, c) => { const an = a * 7 + t * (0.2 + c * 0.3), d = Math.sqrt(b) * r * 1.02; ctx.globalAlpha = poeira * (0.35 + c * 0.4); el(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d, r * (0.12 + c * 0.2), r * (0.08 + c * 0.14), '#e8a070'); }); ctx.globalAlpha = 1; el(ctx, x, y, r, r, `rgba(230,150,100,${poeira * 0.6})`); }
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r, r, 0, 0, 7); ctx.clip(); el(ctx, x + r * 0.75, y + r * 0.2, r * 1.1, r * 1.2, 'rgba(10,4,14,0.55)'); ctx.restore();
  }
  /** Placa de número/comparação no meio da tela. */
  function placa(x, y, w, h, rot, val, cor = '#ffffff') {
    ar(ctx, x - w / 2 - 6, y - 6, w + 12, h + 12, 20, '#0008'); ar(ctx, x - w / 2, y, w, h, 16, '#140f26ee');
    texto(rot, x, y + h * 0.3, Math.min(28, h * 0.22), '#b9b0d6', { contorno: false, maxW: w - 20 });
    texto(val, x, y + h * 0.68, Math.min(64, h * 0.4), cor, { contorno: false, maxW: w - 20 });
  }
  /** Rover pequeno (lateral), olhando para a direita. */
  function roverPeq(x, y, s, cam = 0, painel = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rt(ctx, -60, -40, 120, 30, '#d8dce4'); rt(ctx, -60, -14, 120, 6, '#8e96a6');
    ar(ctx, -80, -52, 160, 12, 3, mistCor('#1a2a4a', '#4a7ac8', painel));   // painel solar
    for (const wx of [-48, 0, 48]) { el(ctx, wx, 4, 15, 15, '#2a2d36'); el(ctx, wx, 4, 7, 7, '#8e96a6'); }
    rt(ctx, 30, -100, 8, 50, '#aeb4c0'); ar(ctx, 18, -118, 40, 22, 5, '#e8ebf1'); el(ctx, 54, -107, 6, 6, cam ? '#ff4040' : '#3a3f4b');
    ctx.restore();
  }

  // ================================================================== ABERTURA
  // "Em Marte, o pôr do sol é azul, o som quase some e uma lua está caindo": o sol azul enorme já no 1º quadro, um colono
  // de costas olhando; em "som", ondas saem e se apagam; em "lua", Fobos atravessa o céu
  CENAS.cuGancho = (t, k, c) => {
    const tags = [], p = de('ciencia', 0), hz = 1180, tS = palT(c, /^som/i, 0.45);
    ceuAzul(hz, 620, 1010, 1); morros(hz, '#2a1418', 70, 3); chaoNoite(hz, '#3a1e1a', '#0c0606');
    estrelas(40, 420);
    if (t > tS) for (let i = 0; i < 4; i++) { const q = ((t - tS) * 0.8 + i / 4) % 1; ctx.strokeStyle = `rgba(255,255,255,${(1 - q) * 0.6})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(250, 1420, 40 + q * 260, -0.9, 0.9); ctx.stroke(); }
    operario(tags, p, 200, 1640, 3.6, { dir: 1 }, t);
    return () => { soltarTags(tags, faixa(k, 0.1, 0.2)); selo(t < tS ? 'O PÔR DO SOL É AZUL' : 'O SOM QUASE SOME', 420, t < tS ? AZ : '#ffffff', 44); };
  };
  CENAS.cuGanchoLua = (t, k, c) => {
    const hz = 1180, tI = palT(c, /^isso/i, 0.8), ax = lerp(1200, -120, sv(k)), ay = 560 + Math.sin(k * 3) * 30;
    ceuAzul(hz, 620, 1010, 1); morros(hz, '#2a1418', 70, 3); chaoNoite(hz, '#3a1e1a', '#0c0606'); estrelas(40, 420);
    el(ctx, ax, ay, 46, 34, '#9a8a7a'); el(ctx, ax - 10, ay - 8, 12, 9, '#6e6256'); el(ctx, ax + 14, ay + 6, 8, 6, '#6e6256');
    for (let i = 1; i < 6; i++) { ctx.globalAlpha = 0.12 * (6 - i); el(ctx, ax + i * 30, ay - i * 1.5, 40 - i * 4, 30 - i * 3, '#9a8a7a'); } ctx.globalAlpha = 1;
    return () => { if (t < tI) selo('E UMA LUA ESTÁ CAINDO', 420, '#ffd27a', 44); else { texto('8 COISAS DE MARTE', W / 2, 470, 64, '#ffffff'); texto('QUE PARECEM MENTIRA', W / 2, 560, 58, COR.ouro); } };
  };

  // ================================================================== 1 · PÔR DO SOL AZUL
  // o céu caramelo; conforme o sol desce, a mancha azul cresce em volta dele; a poeira fina brilha contra a luz
  CENAS.cuPorSol = (t, k) => {
    const hz = 1150, sy = lerp(820, 1080, sv(k)), az = sv(faixa(k, 0.05, 0.7));
    ceuAzul(hz, 540, sy, az); morros(hz, '#2a1418', 60, 2.4); chaoNoite(hz);
    particulas(120, (i, a, b, c) => { const x = (a * W + t * (8 + c * 20)) % W, y = 420 + b * (hz - 440), d = Math.hypot(x - 540, y - sy); ctx.globalAlpha = Math.max(0.05, 0.6 - d / 900) * c; el(ctx, x, y, 2 + c * 2, 2 + c * 2, '#dff2ff'); });
    ctx.globalAlpha = 1;
    return () => { placa(540, 1500, 600, 150, 'POEIRA FININHA', 'ESPALHA O AZUL', AZ); };
  };
  // "O robô Curiosity fotografou isso": o rover de lado no morro, a câmera vira para o sol e a foto "aparece" num quadro
  CENAS.cuCuriosity = (t, k) => {
    const hz = 1150, flash = faixa(k, 0.35, 0.45);
    ceuAzul(hz, 760, 1050, 1); morros(hz, '#2a1418', 60, 2.4); chaoNoite(hz);
    roverPeq(330, 1210, 2.6, Math.floor(t * 3) % 2);
    if (flash > 0 && flash < 1) { ctx.globalAlpha = 1 - flash; rt(ctx, 0, 0, W, H, '#ffffff'); ctx.globalAlpha = 1; }
    const f = sv(faixa(k, 0.42, 0.7));
    if (f > 0) {   // a foto
      ctx.save(); ctx.translate(lerp(330, 600, f), lerp(1000, 640, f)); ctx.rotate(lerp(0.3, -0.06, f)); ctx.scale(lerp(0.2, 1, f), lerp(0.2, 1, f));
      rt(ctx, -230, -170, 460, 360, '#f4f0e8'); ctx.save(); ctx.beginPath(); ctx.rect(-210, -150, 420, 280); ctx.clip();
      ctx.translate(-210, -150); ctx.scale(420 / W, 280 / 1100); ceuAzul(1100, 600, 900, 1); rt(ctx, 0, 980, W, 200, '#2a1418'); ctx.restore();
      texto('CURIOSITY · 2015', 0, 162, 22, '#3a3f4b', { contorno: false }); ctx.restore();
    }
    return () => selo('FOTO REAL DA NASA', 420, COR.ouro, 40);
  };

  // ================================================================== 2 · O SOM
  // dois colonos com 8 metros de régua entre eles; o "OLÁ!" sai grande e vai encolhendo até sumir antes de chegar
  CENAS.cuSom = (t, k) => {
    const tags = [], a = de('ciencia', 1), b = de('engenharia', 2), hz = 1000;
    ceuMarte(hz, ['#a86048', '#dc9a6c', '#f8d6ae']); morros(hz, '#9a5438', 60, 2); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#c8764a', '#6a301e'));
    operario(tags, a, 160, 1600, 3, { dir: 1, mF: { x: 26, y: -96 } }, t); operario(tags, b, 920, 1600, 3, { dir: -1 }, t);
    // régua de 8 m
    ln(ctx, 220, 1620, 860, 1620, 6, '#ffffff'); for (let i = 0; i <= 8; i++) ln(ctx, 220 + i * 80, 1605, 220 + i * 80, 1635, 4, '#ffffff');
    for (let j = 0; j < 3; j++) {   // três "OLÁ" seguidos, cada um some no caminho
      const q = ((t * 0.5 + j / 3) % 1), x = lerp(300, 880, q), s = (1 - q) * (1 - q);
      if (s > 0.02) texto('OLÁ!', x, 1000 - q * 40, 20 + 80 * s, `rgba(255,255,255,${s})`, { contorno: false });
    }
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); texto('8 METROS', 540, 1560, 40, '#ffffff'); placa(540, 440, 560, 140, 'O AR DE MARTE', 'É FININHO DEMAIS', '#ffd27a'); };
  };
  // "E os sons agudos somem primeiro": duas ondas saindo da esquerda: a grave (larga) chega longe; a aguda (fininha) apaga cedo
  CENAS.cuAgudos = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#2a1a3a'));
    const onda = (y, freq, amp, cor, morre, nome) => {
      ctx.strokeStyle = cor; ctx.lineWidth = 8; ctx.beginPath();
      for (let x = 80; x <= 1000; x += 4) { const q = (x - 80) / 920, at = Math.exp(-q * morre * 4), yy = y + Math.sin(x * freq - t * 8) * amp * at; x === 80 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
      ctx.stroke(); texto(nome, 140, y - amp - 40, 34, cor, { contorno: false });
    };
    onda(640, 0.025, 110, '#7fd8ff', 0.25, 'GRAVE'); onda(1020, 0.12, 110, '#ff8ab0', 1.6 * (0.5 + sv(k)), 'AGUDO');
    return () => { ln(ctx, 540, 520, 540, 1160, 4, 'rgba(255,255,255,0.3)'); texto('8 m', 540, 1190, 30, '#ffffff', { contorno: false }); selo('O AGUDO SOME PRIMEIRO', 420, '#ff8ab0', 42); };
  };

  // ================================================================== 3 · IDADE
  // o calendário corre até 687; depois o bolo: as velas "12" derretem e viram "6"
  CENAS.cuIdade = (t, k, c) => {
    const t6 = palT(c, /^(lá|la)$/i, 0.85), tB = palT(c, /^se$/i, 0.62);
    rt(ctx, 0, 0, W, H, grad(0, H, '#2a1a3a', '#140f26'));
    if (t < tB) {
      const dias = Math.round(lerp(1, 687, sv(faixa(k, 0.1, 0.5))));
      ar(ctx, 240, 520, 600, 640, 30, '#f4f0e8'); rt(ctx, 240, 520, 600, 150, '#e2463b'); for (const x of [340, 740]) ar(ctx, x - 14, 490, 28, 70, 10, '#3a3f4b');
      texto('UM ANO EM MARTE', 540, 600, 40, '#ffffff', { contorno: false });
      texto(String(dias), 540, 880, 200, '#1b2233', { contorno: false }); texto('DIAS', 540, 1060, 54, '#5d6575', { contorno: false });
      return () => placa(540, 1500, 520, 140, 'NA TERRA', '365 DIAS', '#ffffff');
    }
    const vira = t >= t6 ? sv((t - t6) / 0.6) : 0;
    el(ctx, 540, 1180, 340, 50, 'rgba(0,0,0,0.3)'); ar(ctx, 220, 900, 640, 280, 40, '#f2c8d8'); ar(ctx, 220, 900, 640, 70, 30, '#fff6fa');
    for (let i = 0; i < 8; i++) el(ctx, 260 + i * 80, 970, 20, 26, '#fff6fa');
    texto(vira < 0.5 ? '12' : '6', 540, 760, 260 * (vira < 0.5 ? 1 - vira : vira), vira < 0.5 ? '#ffd27a' : '#7fffe0', {});
    for (const x of [470, 610]) { rt(ctx, x - 8, 820, 16, 80, '#7fd8ff'); el(ctx, x, 806 + Math.sin(t * 9 + x) * 3, 9, 16, '#ffb03a'); luz(x, 800, 60, 'rgba(255,190,90,1)', 0.6); }
    return () => { texto(vira < 0.5 ? 'NA TERRA' : 'EM MARTE', 540, 520, 54, vira < 0.5 ? '#ffffff' : '#7fffe0'); };
  };

  // ================================================================== 4 · PULO
  // tela dividida: Terra (azul) e Marte (laranja); os dois colonos pulam com o mesmo impulso; em Marte sobe 2,5x mais
  CENAS.cuPulo = (t, k) => {
    const tags = [], a = de('engenharia', 3), b = de('ciencia', 4), ciclo = (t * 0.55) % 1, pulo = Math.sin(ciclo * Math.PI);
    rt(ctx, 0, 0, W / 2, H, grad(0, H, '#5a9ad8', '#b8dcf4')); rt(ctx, W / 2, 0, W / 2, H, grad(0, H, '#a86048', '#f0c8a0'));
    rt(ctx, 0, 1560, W / 2, H, '#5a8a3a'); rt(ctx, W / 2, 1560, W / 2, H, '#a8562e'); rt(ctx, W / 2 - 3, 0, 6, H, '#ffffff');
    const g = 300, hT = 140 * pulo, hM = 140 * 2.6 * pulo;
    for (const [x, base] of [[200, 1560], [740, 1560]]) for (let i = 0; i <= 6; i++) { ln(ctx, x - 120, base - i * 70, x - 96, base - i * 70, 3, 'rgba(255,255,255,0.7)'); }
    operario(tags, a, 270, 1560 - hT, 3, { dir: 1, mF: { x: 10, y: -150 } }, t); operario(tags, b, 810, 1560 - hM, 3, { dir: 1, mF: { x: 10, y: -150 } }, t);
    return () => { texto('TERRA', 270, 470, 50, '#ffffff'); texto('MARTE', 810, 470, 50, COR.ouro); texto('1x', 270, 560, 64, '#ffffff'); texto('2,5x', 810, 560, 64, COR.ouro); placa(810, 1500, 380, 120, 'GRAVIDADE', '38%', COR.ouro); };
  };

  // ================================================================== 5 · MONTE OLIMPO
  // o Everest de perfil à esquerda; o vulcão cresce ao lado até ficar duas vezes e meia mais alto (a câmera abre)
  CENAS.cuOlimpo = (t, k) => {
    const cresce = sv(faixa(k, 0.1, 0.75)), base = 1220, esc = 30;   // 30 px por km
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#3a2040', '#6a3a3a'));
    rt(ctx, 0, base, W, H - base, '#2a1a1e');
    // Everest: 8,8 km
    const eh = 8.8 * esc; pol(ctx, [[60, base], [180, base - eh], [200, base - eh + 10], [320, base]], '#8e96a6'); pol(ctx, [[160, base - eh + 40], [180, base - eh], [200, base - eh + 10], [216, base - eh + 44]], '#ffffff');
    // Olimpo: 22 km, escudo largo
    const oh = 22 * esc * cresce; ctx.fillStyle = '#b8582e'; ctx.beginPath(); ctx.moveTo(340, base); ctx.quadraticCurveTo(520, base - oh * 1.05, 640, base - oh); ctx.lineTo(760, base - oh); ctx.quadraticCurveTo(880, base - oh * 1.05, 1080, base); ctx.fill();
    if (oh > 40) { el(ctx, 700, base - oh + 4, 60, 10, '#5a2410'); }
    ln(ctx, 1040, base, 1040, base - 22 * esc, 4, 'rgba(255,255,255,0.35)');
    return () => { texto('EVEREST', 190, base + 50, 30, '#ffffff'); texto('8,8 km', 190, base - eh - 40, 34, '#ffffff'); if (cresce > 0.2) { texto('MONTE OLIMPO', 710, base + 50, 34, COR.ouro); texto(`${Math.round(22 * cresce)} km`, 710, base - oh - 50, 56, COR.ouro); } };
  };
  // "e a base é maior que o estado de São Paulo": vista de cima; o quadrado de São Paulo (248 mil km²) cabe dentro da base
  CENAS.cuBaseSP = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#3a1e1a', '#140808'));
    const r = 400, cx = 540, cy = 860, a = sv(faixa(k, 0.15, 0.55));
    el(ctx, cx, cy, r, r, '#a8562e'); el(ctx, cx, cy, r * 0.75, r * 0.75, '#b8622e'); el(ctx, cx, cy, r * 0.45, r * 0.45, '#c86e36'); el(ctx, cx, cy, r * 0.14, r * 0.14, '#5a2410');
    const lado = Math.sqrt(248 / 270 * Math.PI) * r / Math.sqrt(Math.PI) * 0.86;   // áreas na proporção (círculo ~270 mil km²)
    ctx.globalAlpha = a; ar(ctx, cx - lado / 2, cy - lado / 2, lado, lado, 10, 'rgba(90,200,140,0.35)'); ctx.strokeStyle = '#7fffe0'; ctx.lineWidth = 6; ctx.strokeRect(cx - lado / 2, cy - lado / 2, lado, lado); ctx.globalAlpha = 1;
    return () => { if (a > 0.3) texto('ESTADO DE SP', cx, cy, 46, '#7fffe0'); placa(540, 1500, 640, 150, 'BASE DO VULCÃO', '~600 km DE LARGURA', COR.ouro); };
  };

  // ================================================================== 6 · CÂNION
  // "E tem um cânion de quatro mil quilômetros": voo rasante dentro do Valles Marineris, paredes enormes dos lados
  CENAS.cuCanion = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#c8946a', '#a86048'));
    const fy = 700;
    for (let i = 7; i >= 0; i--) {   // camadas de parede, da longe para a perto
      const q = i / 7, wl = lerp(60, 520, q * q), cor = mistCor('#d89a6c', '#5a2418', q);
      pol(ctx, [[0, fy - 80 - (1 - q) * 20], [540 - 40 - wl * 0.1, fy], [0, lerp(fy + 40, H, q)]], cor);
      pol(ctx, [[W, fy - 80 - (1 - q) * 20], [540 + 40 + wl * 0.1, fy], [W, lerp(fy + 40, H, q)]], cor);
    }
    pol(ctx, [[0, H], [480, fy + 20], [600, fy + 20], [W, H]], '#8a4428');
    particulas(40, (i, a, b, c) => { const q = (t * 0.6 + a) % 1; ctx.globalAlpha = q * 0.6; el(ctx, 540 + (b - 0.5) * 1400 * q, fy + 40 + q * 1000, 2 + q * 10, 1 + q * 5, '#e8b090'); });
    ctx.globalAlpha = 1;
    return () => placa(540, 1500, 560, 150, 'VALLES MARINERIS', '4.000 km', COR.ouro);
  };
  // "Ele atravessaria o Brasil quase inteiro": o mapa do Brasil e a linha do cânion correndo de oeste a leste
  const BR = [[-60, 5], [-52, 4], [-50, 2], [-48, -1], [-44, -2.5], [-40, -3], [-35, -5], [-35, -9], [-39, -13], [-39, -18], [-41, -22], [-45, -23.5], [-48.5, -26], [-49, -29], [-53, -33.7], [-57.6, -30.2], [-54, -27], [-54.6, -25.5], [-58, -24], [-58, -20], [-60, -16], [-65, -12], [-70, -11], [-73.5, -9], [-73, -7], [-70, -4], [-70, -2], [-67, 1], [-64, 2], [-62, 4]];
  CENAS.cuBrasil = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#0e2236', '#08121e'));
    const px = (lo) => 540 + (lo + 54) * 22, py = (la) => 820 - (la + 14) * 22;
    pol(ctx, BR.map(([lo, la]) => [px(lo), py(la)]), '#2a8a4a'); ctx.strokeStyle = '#7fe0a0'; ctx.lineWidth = 4; ctx.beginPath(); BR.forEach(([lo, la], i) => (i ? ctx.lineTo(px(lo), py(la)) : ctx.moveTo(px(lo), py(la)))); ctx.closePath(); ctx.stroke();
    // 4.000 km ≈ 36 graus de longitude a 8° S (1 grau ≈ 110 km)
    const x0 = px(-71.5), x1 = px(-71.5 + 36), y = py(-8), an = sv(faixa(k, 0.1, 0.7)), xe = lerp(x0, x1, an);
    ln(ctx, x0, y, xe, y, 22, '#5a2418'); ln(ctx, x0, y - 6, xe, y - 6, 8, '#e0703a');
    if (an > 0) luz(xe, y, 60, 'rgba(255,160,90,1)', 0.7);
    return () => { texto('BRASIL', px(-50), py(-14) + 30, 50, '#ffffff'); if (an > 0.95) texto('4.000 km', (x0 + x1) / 2, y - 60, 48, COR.ouro); };
  };

  // ================================================================== 7 · TEMPESTADE
  // Marte visto do espaço: a poeira cresce até cobrir o planeta inteiro
  CENAS.cuTempestade = (t, k) => {
    rt(ctx, 0, 0, W, H, '#05040c'); estrelas(120);
    planeta(540, 860, 360, sv(faixa(k, 0.05, 0.85)), t);
    return () => placa(540, 1500, 560, 140, 'TEMPESTADE DE POEIRA', 'O PLANETA INTEIRO', '#ffb07a');
  };
  // "Em 2018, uma delas tapou o sol do robô Opportunity, e ele nunca mais acordou": o robô no chão, o céu escurece de poeira,
  // a bateria desce até zero e a luz dele apaga
  CENAS.cuOpportunity = (t, k) => {
    const esc = sv(faixa(k, 0, 0.6)), hz = 1100, bat = Math.max(0, 1 - sv(faixa(k, 0.1, 0.75)));
    ceuMarte(hz, [mistCor('#a86048', '#3a1e14', esc), mistCor('#dc9a6c', '#5a3020', esc), mistCor('#f8d6ae', '#6a4028', esc)]);
    el(ctx, 820, 500, 40, 40, `rgba(255,246,220,${1 - esc * 0.9})`);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, mistCor('#c8764a', '#4a2618', esc), '#2a120a'));
    roverPeq(480, 1190, 3.2, bat > 0 && Math.floor(t * 2) % 2, bat);
    particulas(160, (i, a, b, c) => { const x = (a * W + t * (60 + c * 120)) % W; ctx.globalAlpha = esc * (0.2 + c * 0.4); el(ctx, x, 300 + b * 1100, 4 + c * 10, 2 + c * 4, '#c8885a'); });
    ctx.globalAlpha = 1;
    // a bateria
    ar(ctx, 380, 1470, 320, 110, 16, '#140f26ee'); ar(ctx, 410, 1495, 240, 60, 8, '#2a2d36'); rt(ctx, 650, 1510, 14, 30, '#2a2d36');
    ar(ctx, 416, 1501, 228 * bat, 48, 6, bat > 0.3 ? '#4ed37a' : '#e04f5f');
    return () => { texto('OPPORTUNITY', 480, 860, 40, '#ffffff'); texto(bat > 0 ? `${Math.round(bat * 100)}%` : 'SEM SINAL', 540, 1615, 34, bat > 0 ? '#ffffff' : '#ff6a6a', { contorno: false }); if (k > 0.8) selo('ÚLTIMO SINAL: JUNHO DE 2018', 420, '#ff6a6a', 38); };
  };

  // ================================================================== 8 · FOBOS
  // Marte e Fobos numa órbita que vai fechando; o contador "2 m por século"
  CENAS.cuFobos = (t, k) => {
    rt(ctx, 0, 0, W, H, '#05040c'); estrelas(120);
    const cx = 540, cy = 860, r = 260; planeta(cx, cy, r, 0, t);
    const rr = lerp(460, 330, sv(k)), an = t * 1.4, fx = cx + Math.cos(an) * rr, fy = cy + Math.sin(an) * rr * 0.42;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([10, 12]); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.42, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    const frente = Math.sin(an) > 0;
    if (!frente) { el(ctx, fx, fy, 30, 22, '#8a7a6a'); planeta(cx, cy, r, 0, t); } else el(ctx, fx, fy, 34, 25, '#9a8a7a');
    return () => placa(540, 1500, 560, 140, 'FOBOS CHEGA MAIS PERTO', '2 METROS POR SÉCULO', '#ffd27a');
  };
  // "pode virar um anel em volta de Marte": Fobos se despedaça e os pedaços se espalham num anel
  CENAS.cuAnel = (t, k) => {
    rt(ctx, 0, 0, W, H, '#05040c'); estrelas(120);
    const cx = 540, cy = 860, r = 260, q = sv(faixa(k, 0.15, 0.85));
    const anel = (frente) => particulas(320, (i, a, b, c) => { const an = a * 7 + t * 0.4, spread = q, ang = lerp(0.2, an, spread), rr = 330 + (b - 0.5) * 60 * q, x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * 0.32; if ((Math.sin(ang) > 0) !== frente) return; ctx.globalAlpha = 0.7; el(ctx, x, y, 2 + c * 4, 2 + c * 3, i % 3 ? '#b8a898' : '#8a7a6a'); });
    anel(false); planeta(cx, cy, r, 0, t); anel(true);
    return () => texto('DAQUI A ~50 MILHÕES DE ANOS', 540, 1560, 40, '#ffd27a');
  };

  // ================================================================== FINAL
  // "É nesse planeta que os nossos colonos vivem todo dia": a colônia ao pôr do sol azul, janelinhas acesas
  CENAS.cuColonia = (t, k) => {
    const hz = 1150; ceuAzul(hz, 600, 1000, 1); estrelas(30, 400); morros(hz, '#2a1418', 50, 2);
    for (const [x, r] of [[160, 120], [380, 90], [560, 150], [800, 110], [980, 80]]) { ctx.fillStyle = '#1a0e14'; ctx.beginPath(); ctx.ellipse(x, hz + 10, r, r * 0.75, 0, Math.PI, 0); ctx.fill(); for (let i = 0; i < 3; i++) el(ctx, x - r * 0.4 + i * r * 0.4, hz - r * 0.3, 6, 6, '#ffd98a'); }
    chaoNoite(hz + 10, '#2a1612', '#0a0505');
    return () => selo('OPERAÇÃO MARTE ZERO', 420, COR.ouro, 40);
  };
  // "Qual delas mais te surpreendeu? Comenta o número": os 8 números em grade, um acendendo de cada vez
  const NOMES = ['PÔR DO SOL AZUL', 'O SOM SOME', 'ANIVERSÁRIO', 'PULO GIGANTE', 'MONTE OLIMPO', 'CÂNION', 'TEMPESTADE', 'FOBOS CAINDO'];
  CENAS.cuConvite = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#2a1a3a'));
    const on = Math.floor(t * 2.2) % 8;
    NOMES.forEach((n, i) => { const x = i % 2 ? 790 : 290, y = 470 + Math.floor(i / 2) * 190, l = i === on; ar(ctx, x - 230, y - 70, 460, 150, 22, l ? COR.ouro : '#1e1838'); texto(String(i + 1), x - 165, y + 6, 70, l ? '#140f26' : COR.ouro, { contorno: false }); texto(n, x + 50, y + 6, 26, l ? '#140f26' : '#ffffff', { contorno: false, maxW: 280 }); });
    return () => { texto('COMENTA O NÚMERO!', 540, 1560, 50, '#ffffff'); };
  };

  // ================================================================== tomadas, HUD e capa
  const TOMADAS = {
    abertura: [['cuGancho'], ['cuGanchoLua', /^lua/i, 0.6]],
    porsol: [['cuPorSol'], ['cuCuriosity', /^rob[ôo]/i, 0.72]],
    som: [['cuSom'], ['cuAgudos', /^agudos/i, 0.78]],
    idade: [['cuIdade']],
    pulo: [['cuPulo']],
    olimpo: [['cuOlimpo'], ['cuBaseSP', /^base/i, 0.72]],
    canion: [['cuCanion'], ['cuBrasil', /^atravessaria/i, 0.5]],
    tempestade: [['cuTempestade'], ['cuOpportunity', /^(2018|dois)/i, 0.45]],
    fobos: [['cuFobos'], ['cuAnel', /^daqui/i, 0.55]],
    final: [['cuColonia'], ['cuConvite', /^qual/i, 0.4]],
  };
  function hudCu(t) {
    const { e } = etapaEm(t), entra = clamp((t - e.ini) / 0.5);
    if (e.etapa) {
      ctx.globalAlpha = entra; ctx.font = `24px ${FONTE}`;
      const txt = `Nº ${e.etapa}`, w = ctx.measureText(txt).width + 36, x0 = 56 - (1 - entra) * 200;
      ar(ctx, x0 + 5, 155, w, 50, 0, '#0008'); ar(ctx, x0, 150, w, 50, 0, COR.marte); texto(txt, x0 + w / 2, 177, 24, '#ffffff', { contorno: false });
      texto(e.titulo, W / 2, 268 + (1 - entra) * 30, 56, '#ffffff', { maxW: W - 100 }); texto(e.sub, W / 2, 336 + (1 - entra) * 30, 24, COR.areia, { maxW: W - 140 }); ctx.globalAlpha = 1;
    }
    if (e.id === 'abertura' || e.id === 'final') return;
    const y = 1680; caixa(60, y, W - 120, 110, 0.88);
    for (let i = 1; i <= 8; i++) { const x = 140 + (i - 1) * 114, feito = i < e.etapa, agora = i === e.etapa; el(ctx, x, y + 42, 26, 26, agora ? COR.ouro : feito ? '#4ed37a' : '#3a2f63'); texto(String(i), x, y + 44, 26, agora ? '#140f26' : '#ffffff', { contorno: false }); }
    texto('OPERAÇÃO MARTE ZERO · CURIOSIDADES REAIS', W / 2, y + 90, 18, COR.agua, { contorno: false });
  }
  let LISTA = [];
  const antes = window.carregarConstrucao;
  window.carregarConstrucao = (info) => {
    const fora = /enzogabriel|danielsilva/i; (EP.mundo.andarilhos || []).forEach((a) => { if (fora.test(a.handle || '')) a.ausente = true; });
    const r = antes(info); CAM.zoom = 1; TAGS = [];
    LISTA = OB.etapas.flatMap((e) => { const l = TOMADAS[e.id].map(([tipo, re, f]) => ({ tipo, ini: re ? palT(e, re, f) - 0.12 : e.ini, cena: e })); l.forEach((q, i) => { q.fim = l[i + 1] ? l[i + 1].ini : e.fim; }); return l; });
    return r;
  };
  const FIM = 0.4;   // os últimos quadros repetem o começo: o vídeo recomeça sem emenda
  function quadroCu(t) {
    if (t > OB.duracao - FIM) t -= OB.duracao - FIM;
    const tm = LISTA.find((q) => t >= q.ini && t < q.fim) || LISTA[LISTA.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; desenharCenaNova(tm, t);
    if (tm.cena.etapa) { const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, 'rgba(12,8,24,0.75)'); g.addColorStop(1, 'rgba(12,8,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400); }
    hudCu(t); textoGrande(t);
  }
  window.desenharConstrucao = quadroCu;
  window.quadroConstrucao = (i, q = 0.92) => { quadroCu(i / EP.fps); return cv.toDataURL('image/jpeg', q); };

  // CAPA: o pôr do sol azul e um colono olhando
  const escurece = (y0, h) => { const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(8,5,20,0.85)'); g.addColorStop(1, 'rgba(8,5,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, h); };
  const fundoCapa = () => { const hz = 1250, p = de('ciencia', 0); ceuAzul(hz, 640, 1080, 1); morros(hz, '#2a1418', 70, 3); chaoNoite(hz, '#3a1e1a', '#0c0606'); operario([], p, 300, 1700, 4.2, { dir: 1 }, 0); };
  window.desenharCapa = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); fundoCapa(); escurece(0, 760);
    texto('O PÔR DO SOL', W / 2, 220, 84, '#ffffff', { maxW: W - 80 }); texto('EM MARTE É AZUL?!', W / 2, 330, 80, AZ, { maxW: W - 80 }); selo('8 COISAS QUE PARECEM MENTIRA', 450, COR.ouro, 32);
    const y = H - 230; caixa(70, y, W - 140, 130, 0.9, COR.ouro); texto('OPERAÇÃO MARTE ZERO', W / 2, y + 48, 34, COR.ouro, { contorno: false }); texto('CADA SEGUIDOR VIRA COLONO', W / 2, y + 95, 24, '#ffffff', { contorno: false });
  };
  window.desenharThumb = (t, p, l, y0) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); fundoCapa(); escurece(y0, 260);
    texto('O PÔR DO SOL EM MARTE É AZUL?!', W / 2, y0 + 70, 46, AZ, { maxW: W - 60 }); texto('8 COISAS QUE PARECEM MENTIRA', W / 2, y0 + 136, 32, '#ffffff');
  };
})();
