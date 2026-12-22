// Operação Marte Zero · "Como se vive em Marte?" — parte 2: reciclagem, estufa, plantas no escuro, filtro, cantina,
// final, convite; a montagem (TOMADAS), o HUD próprio e a capa. Ferramentas em window.VR (construcao_respirar.js).
(() => {
  const { A, hashN, el, rt, ar, ln, pol, grad, faixa, luz, roupa, LIA, selo, mistCor, ceuMarte, morros, salaNova, gente, particulas,
    operario, soltarTags, tagNome, ferramenta, mangueira, chaoMarte, horizonteColonia, poeiraNoAr, estrelas, CENAS } = KIT_NOVO;
  const { sv, de, tagsSo, curva, palT, ceuDia, chao, predio, molecula, cano, tanque, medidor, painelNum, bolha, capaceteGrande } = VR;
  const semCapacete = { capacete: false };

  /** Copo de vidro na mão (x, y = fundo do copo), cor da água, inclinação. */
  function copoMao(x, y, s, cor, incl = 0, nivel = 0.75) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(incl); ctx.scale(s, s);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(12, -34); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.closePath(); ctx.clip();
    ctx.rotate(-incl); rt(ctx, -30, -34 * nivel - Math.sin(incl) * 10, 60, 60, cor); ctx.restore();
    ctx.strokeStyle = 'rgba(230,245,255,0.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(12, -34); ctx.stroke();
    ln(ctx, -8, -30, -7, -6, 1.4, 'rgba(255,255,255,0.6)'); ctx.restore();
  }
  /** Gota grande (de cima para baixo), cor e brilho. */
  const gota = (x, y, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x, y - r * 1.7); ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.7); ctx.fill(); el(ctx, x - r * 0.35, y - r * 0.1, r * 0.22, r * 0.34, 'rgba(255,255,255,0.6)'); };
  const sala = (cor) => salaNova({ faixa: cor, parede: '#e6e2da', parede2: '#b8b0a4', piso: '#7a6e64' });
  /** Pé de alface (x, y = base). */
  function alface(x, y, s, t = 0) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42 + Math.sin(t * 2 + i) * 0.03; ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); el(ctx, 0, -26 * s, 15 * s, 28 * s, i % 2 ? '#5cbf4a' : '#7ad45a'); ln(ctx, 0, -4 * s, 0, -46 * s, 2 * s, '#c8f0a0'); ctx.restore(); } el(ctx, x, y - 14 * s, 16 * s, 14 * s, '#9ae070'); }
  function morango(x, y, s) { pol(ctx, [[x - 13 * s, y - 6 * s], [x + 13 * s, y - 6 * s], [x, y + 20 * s]], '#e0303a'); el(ctx, x, y - 4 * s, 13 * s, 9 * s, '#e0303a'); for (let i = 0; i < 6; i++) el(ctx, x - 7 * s + (i % 3) * 7 * s, y + (i < 3 ? 0 : 8) * s, 1.3 * s, 1.6 * s, '#ffe080'); pol(ctx, [[x - 12 * s, y - 10 * s], [x, y - 6 * s], [x + 12 * s, y - 10 * s], [x, y - 16 * s]], '#3a9a3a'); el(ctx, x - 4 * s, y - 4 * s, 3 * s, 2 * s, 'rgba(255,255,255,0.5)'); }
  function batata(x, y, s) { el(ctx, x, y, 22 * s, 16 * s, '#c09050'); el(ctx, x - 5 * s, y - 5 * s, 10 * s, 6 * s, '#d8ac6c'); for (let i = 0; i < 4; i++) el(ctx, x - 12 * s + i * 8 * s, y + ((i % 2) - 0.3) * 6 * s, 1.6 * s, 1.6 * s, '#8a6030'); }
  /** Luz da estufa (barra de LED rosa-roxo) e o chão de canais. */
  const leds = (y, on) => { for (let i = 0; i < 3; i++) { ar(ctx, 80 + i * 330, y, 260, 22, 11, on ? '#ff7ae0' : '#3a3046'); if (on) luz(210 + i * 330, y + 20, 300, 'rgba(220,110,255,0.8)', 0.35 * on); } };

  // ================================================================== 5 · NADA SE PERDE
  // um colono, de perto, sem capacete (dentro da colônia), bebe um copo d'água com gosto
  const bebe = (t, k, cor, susto) => {
    const p = de('medicina', 1), x = 520, y = 1880, s = 10.5; sala('#3fa0d0');
    const gole = susto ? 0 : (t * 0.6) % 1, inc = susto ? 0.1 : 0.15 + Math.sin(gole * Math.PI) * 0.6;
    const mao = susto ? { x: x + 200, y: y - 66 * s } : { x: x + 14 * s, y: y - 74 * s };
    const r = gente(x, y, s, { ...roupa(p.seed), ...semCapacete, dir: 1, incl: susto ? -0.1 : -0.08 - Math.sin(gole * Math.PI) * 0.15, boca: susto ? 'aberta' : 'sorri', olhos: susto ? 'abertos' : 'felizes',
      maoF: { x: (mao.x - x) / s, y: (mao.y - y) / s } });
    copoMao(r.maoF.x + 6, r.maoF.y - 4, 5.2, cor, -inc, susto ? 0.75 : 0.75 - gole * 0.2);
    return p;
  };
  CENAS.vrCopo = (t, k) => { const p = bebe(t, k, 'rgba(140,210,255,0.8)', false); return () => tagNome(p, 520, 520, faixa(k, 0.05, 0.15)); };
  // "ontem, ela era xixi": a imagem congela, a água fica amarela e ele para de beber, de boca aberta
  CENAS.vrXixi = (t, k) => {
    const am = sv(faixa(k, 0.05, 0.3)), p = bebe(t, k, mistCor('#8cd2ff', '#f2d040', am), true);
    ctx.save(); ctx.globalAlpha = 0.18 * am; rt(ctx, 0, 0, W, H, '#ffe060'); ctx.restore();
    return () => { tagNome(p, 520, 520, 1); if (am > 0.5) { selo('ONTEM: XIXI 😳', 440, '#ffe060', 44); texto('?!', 820, 640, 120, '#ffe060'); } };
  };
  // a máquina da reciclagem: a gota amarela entra, ferve, o vapor sobe e passa pelo filtro, e cai a gota limpa no copo
  CENAS.vrRecicla = (t, k, cena) => {
    const tags = []; rt(ctx, 0, 0, W, H, grad(0, H, '#1b2a3a', '#24384c', '#101a26'));
    const q = (t * 0.32) % 1;
    // 1 · entrada
    ar(ctx, 60, 520, 260, 220, 20, '#4a505e'); texto('ENTRA', 190, 560, 28, '#ffffff', { contorno: false }); gota(190, 650 + (q < 0.25 ? q * 120 : 30), 34, '#f2d040');
    // 2 · ferve
    ar(ctx, 380, 560, 320, 360, 26, '#5d6575'); ar(ctx, 400, 700, 280, 200, 16, '#f2d040'); for (let i = 0; i < 8; i++) bolha(430 + (i * 37) % 240, 880 - ((t * 120 + i * 40) % 180), 8 + (i % 3) * 3, 'rgba(255,255,255,0.8)');
    for (let i = 0; i < 6; i++) ln(ctx, 410 + i * 50, 930, 410 + i * 50, 960, 10, mistCor('#ff6a2a', '#ffd080', 0.5 + 0.5 * Math.sin(t * 7 + i))); texto('FERVE', 540, 600, 30, '#ffffff', { contorno: false });
    particulas(14, (i, a, b) => { const u = (t * 0.5 + a) % 1; ctx.globalAlpha = (1 - u) * 0.7; el(ctx, 540 + (b - 0.5) * 120 + Math.sin(t * 3 + i) * 20, 680 - u * 200, 30 + u * 30, 24 + u * 20, '#e8f4ff'); }); ctx.globalAlpha = 1;
    // 3 · filtro (o vapor vira água de novo e atravessa)
    cano([[540, 470], [540, 420], [880, 420], [880, 560]], 34, t, '#8e96a6', (x, y) => el(ctx, x, y, 10, 10, 'rgba(230,245,255,0.9)'), 0.4, 8);
    ar(ctx, 770, 560, 220, 320, 20, '#e8ebf1'); for (let i = 0; i < 6; i++) rt(ctx, 790, 590 + i * 46, 180, 26, i % 2 ? '#c8d0dc' : '#9aa6b8'); texto('FILTRO', 880, 860, 26, '#1b2233', { contorno: false });
    // 4 · sai limpa no copo
    const g = (t * 0.8) % 1; gota(880, lerp(900, 1180, g), 22, '#8cd2ff');
    pol(ctx, [[810, 1180], [950, 1180], [935, 1330], [825, 1330]], 'rgba(220,240,255,0.4)'); rt(ctx, 830, 1330 - 30 - sv(k) * 90, 100, 30 + sv(k) * 88, '#8cd2ff');
    const p = de('engenharia', 6), m = { x: 330, y: 1150 }; operario(tags, p, 220, 1430, 2.6, { dir: 1, mF: m, mT: { x: m.x - 20, y: m.y + 20 } }, t); ferramenta('tablet', m, 0, 2.6, { tela: '#1f6a4a', linhas: true });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); painelNum(560, 1050, 220, 130, 'VOLTA', '98%', '#4ed37a'); };
  };

  // ================================================================== 6 · ESTUFA
  // o canal da hidropônica em corte: a água corre com nutriente, as raízes penduradas dentro, a luz roxa em cima
  CENAS.vrRaizes = (t, k) => {
    const tags = []; rt(ctx, 0, 0, W, H, grad(0, H, '#2a1a3a', '#3a2a4a', '#1a1424')); leds(380, 1);
    const y = 880; ar(ctx, 40, y, W - 80, 240, 30, 'rgba(200,230,255,0.25)'); ctx.save(); ctx.beginPath(); ctx.roundRect(44, y + 4, W - 88, 232, 28); ctx.clip(); rt(ctx, 40, y + 40, W, 200, grad(y + 40, y + 240, '#4aa8e8', '#2a68a8'));
    particulas(40, (i, a, b) => { const x = ((a * W + t * 90) % (W + 40)) - 20; el(ctx, x, y + 60 + b * 160, 5, 5, i % 3 ? 'rgba(255,255,255,0.6)' : '#9ae070'); });
    for (let j = 0; j < 5; j++) { const x = 140 + j * 200; for (let r = 0; r < 7; r++) curva([[x, y], [x + (r - 3) * 12 + Math.sin(t * 1.5 + r + j) * 8, y + 100], [x + (r - 3) * 20 + Math.sin(t * 1.2 + r) * 12, y + 210]], 4, '#f4ecd0'); }
    ctx.restore(); ctx.strokeStyle = 'rgba(230,245,255,0.8)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(40, y, W - 80, 240, 30); ctx.stroke(); rt(ctx, 40, y - 16, W - 80, 30, '#e8ebf1');
    for (let j = 0; j < 5; j++) alface(140 + j * 200, y - 4, 2.2 + k * 0.4, t + j);
    const p = de('botanica', 0), m = { x: 880, y: 1260 }; ar(ctx, 800, 1200, 140, 200, 16, '#5d6575'); texto('NUTRIENTE', 870, 1240, 20, '#ffffff', { contorno: false }); ar(ctx, 830, 1270, 80, 100, 10, '#9ae070');
    mangueira({ x: 870, y: 1200 }, { x: 900, y: y + 230 }, '#3a3f4b');
    operario(tags, p, 690, 1560, 2.6, { dir: 1, ...semCapacete, mF: { x: 806, y: 1300 }, mT: { x: 800, y: 1330 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('SEM TERRA', 1520, '#c8f0a0', 34); };
  };
  // a colheita: cada coisa pula na mão quando o narrador fala o nome; os morangos ganham o selo da votação
  CENAS.vrColheita = (t, k, cena) => {
    const tags = []; rt(ctx, 0, 0, W, H, grad(0, H, '#2a1a3a', '#3a2a4a', '#1a1424')); leds(300, 1);
    const tA = palT(cena, /^alface/i, 0.1), tB = palT(cena, /^batata/i, 0.35), tM = palT(cena, /^morango/i, 0.6), pula = (tp) => (t > tp ? 1 - Math.exp(-(t - tp) * 6) : 0);
    rt(ctx, 0, 1180, W, 40, '#e8ebf1'); rt(ctx, 0, 1220, W, H, grad(1220, H, '#2a2a36', '#14141c'));
    [[180, 'botanica', 1, tA, (x, y, s) => alface(x, y, s * 1.4, t)], [540, 'botanica', 2, tB, (x, y, s) => batata(x, y - 10, s * 1.6)], [900, 'botanica', 3, tM, (x, y, s) => { morango(x - 24, y, s * 1.2); morango(x + 20, y - 8, s * 1.2); }]].forEach(([x, cargo, i, tp, desenha]) => {
      const u = pula(tp), py = lerp(1170, 900, sv(u)), p = de(cargo, i);
      operario(tags, p, x, 1180, 2.5, { dir: x > 540 ? -1 : 1, ...semCapacete, mF: { x: x + (x > 540 ? -50 : 50), y: py + 20 }, mT: { x: x + (x > 540 ? -20 : 20), y: py + 30 } }, t);
      if (u > 0) { luz(x, py - 20, 160, 'rgba(255,240,200,1)', 0.4 * (1 - u)); desenha(x + (x > 540 ? -50 : 50), py, 2); }
    });
    const vm = pula(tM + 0.3);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (vm > 0.3) selo('VOCÊS VOTARAM: SIM! 🍓', 560, '#ff6a7a', 38); };
  };

  // ================================================================== 7 · AS PLANTAS RESPIRAM
  // a folha de perto: com luz, solta oxigênio; a luz apaga e o caminho vira: o oxigênio entra na folha, o gás carbônico sai
  CENAS.vrEscuro = (t, k, cena) => {
    const tOff = palT(cena, /^escuro/i, 0.3), off = clamp((t - tOff) / 0.5), on = 1 - off;
    rt(ctx, 0, 0, W, H, mistCor('#3a2a4a', '#0a0812', off)); leds(320, on);
    const cx = 540, cy = 900; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.3); el(ctx, 0, 0, 340, 170, mistCor('#5cbf4a', '#1f4a1a', off)); ln(ctx, -330, 0, 330, 0, 10, mistCor('#c8f0a0', '#3a6a2a', off)); for (let i = -4; i <= 4; i++) { if (!i) continue; ln(ctx, i * 70, 0, i * 70 + 60, -110 * Math.sign(i) * 0 - 110, 5, mistCor('#a8e080', '#2a5a20', off)); ln(ctx, i * 70, 0, i * 70 + 60, 110, 5, mistCor('#a8e080', '#2a5a20', off)); } ctx.restore();
    ln(ctx, cx - 300, cy + 90, cx - 420, cy + 520, 16, mistCor('#5cbf4a', '#1f4a1a', off));
    particulas(10, (i, a, b) => { const q = (t * 0.45 + a) % 1, ang = b * Math.PI * 2, d = 200 + q * 420; if (on > 0.5) molecula(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.7, 18, 'o2', t + i, 1 - q); else { const d2 = 620 - q * 420; molecula(cx + Math.cos(ang) * d2, cy + Math.sin(ang) * d2 * 0.7, 18, 'o2', t + i, q < 0.9 ? 1 : 0); } });
    if (off > 0.5) particulas(6, (i, a, b) => { const q = (t * 0.4 + a) % 1, ang = b * Math.PI * 2 + 0.5, d = 200 + q * 420; molecula(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.7, 18, 'co2', t + i, 1 - q); });
    return () => { painelNum(620, 1500, 390, 120, 'OXIGÊNIO DA ESTUFA', off > 0.5 ? '▼ CAINDO' : '▲ SUBINDO', off > 0.5 ? '#ff5a5a' : '#4ed37a'); selo(off > 0.5 ? 'NO ESCURO: PUXA OXIGÊNIO' : 'NA LUZ: SOLTA OXIGÊNIO', 440, off > 0.5 ? '#ff8a8a' : '#c8f0a0', 32); };
  };
  // de noite, lá fora: a estufa apagadinha e a usina acesa, bombeando; os pulsos de oxigênio correm pelo cano para os domos
  CENAS.vrUsinaNoite = (t, k) => {
    ceuMarte(1150, ['#0c0a20', '#2a1a40', '#5a2a40']); estrelas(120, 900); morros(1050, '#3a1a28', 110, 2); rt(ctx, 0, 1100, W, H, grad(1100, H, '#3a1a20', '#140808'));
    predio('estufa', 270, 1300, 4.2, t, false, 0.45); const pul = 0.5 + 0.5 * Math.sin(t * 4); luz(780, 1180, 380, 'rgba(110,200,255,1)', 0.35 + pul * 0.3); predio('gerador-oxigenio', 780, 1300, 5, t, true);
    cano([[780, 1330], [780, 1480], [80, 1480]], 22, t, '#5d6575', (x, y) => { luz(x, y, 40, 'rgba(120,210,255,1)', 0.7); el(ctx, x, y, 8, 8, '#bfeaff'); }, 0.45, 6);
    return () => selo('A USINA NUNCA DESLIGA', 440, COR.agua, 36);
  };

  // ================================================================== 8 · FILTRO DE GÁS CARBÔNICO
  // um colono, de perfil e sem capacete, respira fundo e solta o ar; o gás carbônico sai da boca e o sensor na parede sobe
  CENAS.vrSopro = (t, k) => {
    const p = de('comunicacao', 0), x = 360, y = 1900, s = 9.5; sala('#7a6ad8');
    const c = (t * 0.45) % 1, solta = c > 0.5, peito = solta ? 1 - sv((c - 0.5) / 0.5) : sv(c / 0.5);
    const r = gente(x, y, s * (1 + peito * 0.012), { ...roupa(p.seed), ...semCapacete, dir: 1, incl: -0.05 - peito * 0.06, boca: solta ? 'o' : 'sorri', olhos: solta ? 'abertos' : 'fechados', maoF: { x: 6, y: -40 } });
    particulas(9, (i, a, b) => { const q = ((t * 0.45 + a * 0.5) % 1); if (q < 0.5) return; const u = (q - 0.5) / 0.5; molecula(r.boca.x + 40 + u * 420, r.boca.y + (b - 0.5) * 160 * u - u * 60, 18 + u * 6, 'co2', t + i, 1 - u * 0.6); });
    const nivel = 0.35 + 0.35 * sv(k);
    ar(ctx, 800, 460, 210, 260, 20, '#22262e'); ar(ctx, 815, 475, 180, 230, 14, '#0c1626'); texto('CO2', 905, 520, 32, '#9fb6d4', { contorno: false });
    rt(ctx, 845, 560, 120, 120, '#1b2233'); rt(ctx, 845, 680 - nivel * 120, 120, nivel * 120, mistCor('#4ed37a', '#ffb040', nivel));
    return () => tagNome(p, x + 40, 520, faixa(k, 0.05, 0.15));
  };
  // a grade na parede puxa o ar; dentro do cartucho as bolinhas que seguram o gás carbônico vão escurecendo; sai ar limpo
  CENAS.vrFiltro = (t, k) => {
    const tags = []; sala('#7a6ad8');
    const gx = 160, gy = 520, gw = 760, gh = 700; ar(ctx, gx - 20, gy - 20, gw + 40, gh + 40, 30, '#7d8597'); ar(ctx, gx, gy, gw, gh, 20, '#2a3140');
    ctx.save(); ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 20); ctx.clip();
    for (let i = 0; i < 120; i++) { const col = i % 12, lin = Math.floor(i / 12), x = gx + 50 + col * 60 + (lin % 2) * 30, y = gy + 260 + lin * 42, cheio = clamp(k * 1.6 - col / 14); el(ctx, x, y, 22, 18, mistCor('#e8ecf2', '#5a5048', cheio)); }
    particulas(16, (i, a, b) => { const q = (t * 0.5 + a) % 1, col = Math.floor(b * 12), x = gx + 50 + col * 60, y = lerp(gy - 40, gy + 240 + Math.floor(a * 10) * 42, q); molecula(x, y, 14, 'co2', t + i, 1 - Math.max(0, q - 0.8) * 5); });
    ctx.restore(); ctx.strokeStyle = '#aeb6c4'; ctx.lineWidth = 8; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + 40 + i * 30); ctx.lineTo(gx + gw, gy + 40 + i * 30); ctx.stroke(); }
    particulas(8, (i, a, b) => { const q = (t * 0.6 + a) % 1; ctx.globalAlpha = 1 - q; curva([[gx + 80 + b * 600, gy + gh + 20 + q * 140], [gx + 120 + b * 600, gy + gh + 60 + q * 140]], 8, '#bfeaff'); }); ctx.globalAlpha = 1;
    const p = de('engenharia', 7), m = { x: 980, y: 1180 }; operario(tags, p, 990, 1500, 2.4, { dir: -1, ...semCapacete, mF: m, mT: { x: m.x + 20, y: m.y + 20 } }, t); ferramenta('sensor', m, Math.PI + 0.3, 2.4, { tela: '#1f6a4a' });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('AR LIMPO DE VOLTA', 440, COR.ok, 34); };
  };

  // ================================================================== 9 · CANTINA
  // a chef mexe a panela no fogão; do lado, a caixa da estufa (verde) e a caixa da Terra (pacotes e latas)
  CENAS.vrCozinha = (t, k) => {
    const tags = []; sala('#e2a03b');
    ar(ctx, 300, 1030, 480, 280, 20, '#5d6575'); rt(ctx, 300, 1030, 480, 24, '#aeb6c4'); for (const x of [420, 660]) el(ctx, x, 1040, 70, 14, '#2a2d36');
    ar(ctx, 470, 880, 240, 160, 30, '#8e96a6'); el(ctx, 590, 885, 120, 22, '#c9a060'); particulas(12, (i, a, b) => { const q = (t * 0.4 + a) % 1; ctx.globalAlpha = (1 - q) * 0.6; el(ctx, 520 + b * 140 + Math.sin(t * 2 + i) * 20, 860 - q * 300, 30 + q * 30, 24 + q * 20, '#f4f0e8'); }); ctx.globalAlpha = 1;
    const col = { x: 590 + Math.cos(t * 3) * 50, y: 885 + Math.sin(t * 3) * 10 }; ln(ctx, col.x, col.y, col.x - 60, col.y - 200, 10, '#a87a4a');
    ar(ctx, 40, 1180, 220, 150, 12, '#4a8a3a'); texto('ESTUFA', 150, 1215, 24, '#ffffff', { contorno: false }); alface(100, 1190, 1.4, t); batata(190, 1180, 1.3); morango(150, 1170, 1.2);
    ar(ctx, 820, 1180, 220, 150, 12, '#8a6a4a'); texto('DA TERRA', 930, 1215, 24, '#ffffff', { contorno: false }); for (let i = 0; i < 3; i++) { ar(ctx, 850 + i * 60, 1110, 50, 70, 6, ['#e8ebf1', '#c9a040', '#e2603b'][i]); rt(ctx, 850 + i * 60, 1130, 50, 14, '#3a3f4b'); }
    const p = de('cozinha', 0); operario(tags, p, 330, 1300, 2.7, { dir: 1, ...semCapacete, mF: { x: col.x - 60, y: col.y - 200 + 40 }, mT: { x: 450, y: 1000 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('FRESCO + GUARDADO', 440, COR.ouro, 34); };
  };
  // a mesa comprida: todo mundo comendo; um prato só de salada chega, o colono faz cara feia, e a chef troca pelo prato cheio
  CENAS.vrMesa = (t, k) => {
    const tags = []; sala('#e2a03b'); const troca = sv(faixa(k, 0.45, 0.65));
    [[150, 'guarda', 0, 1], [390, 'piloto', 0, 1], [690, 'astronomia', 0, -1], [930, 'ciencia', 4, -1]].forEach(([x, cargo, i, d], j) => {
      const m = j * 0.31, mast = (t * 0.8 + m) % 1, triste = j === 1 && troca < 0.5;
      operario(tags, de(cargo, i), x, 1260, 2.7, { dir: d, ...semCapacete, boca: triste ? 'o' : 'mastiga', mastiga: mast, mF: { x: x + d * 50, y: 1080 - (triste ? 0 : Math.abs(Math.sin(mast * Math.PI)) * 60) } }, t);
    });
    ar(ctx, 60, 1140, 960, 40, 10, '#c9a070'); rt(ctx, 60, 1180, 960, 180, '#8a6a4a'); for (const x of [120, 960]) rt(ctx, x, 1180, 24, 220, '#5a4430');
    const prato = (x, cheio) => { el(ctx, x, 1140, 76, 18, '#f4f6fa'); el(ctx, x, 1136, 60, 12, '#e8ebf1'); alface(x - (cheio ? 26 : 0), 1136, cheio ? 0.7 : 1, t); if (cheio) { batata(x + 18, 1128, 0.9); ar(ctx, x + 30, 1112, 34, 18, 5, '#c9a040'); } };
    for (const x of [230, 760, 1000]) prato(x, true); prato(470, troca > 0.5);
    if (troca > 0 && troca < 1) { luz(470, 1120, 120, 'rgba(255,240,200,1)', 0.6); }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(troca < 0.5 ? 'SÓ SALADA?' : 'BATATA + ESTOQUE', 440, troca < 0.5 ? '#ff8a8a' : COR.ok, 38); };
  };

  // ================================================================== FINAL
  // o sol nasce atrás dos painéis; os pulsos de energia correm pelos cabos até a usina, a estufa e a cantina
  CENAS.vrPaineis = (t, k) => {
    const nasce = sv(faixa(k, 0, 0.6)); ceuMarte(1100, [mistCor('#2a1a40', '#a86048', nasce), mistCor('#5a2a40', '#dc9a6c', nasce), mistCor('#a85a50', '#f8d6ae', nasce)]);
    el(ctx, 540, 1000 - nasce * 300, 60, 60, '#fff6dc'); luz(540, 1000 - nasce * 300, 520, 'rgba(255,225,170,0.9)', 0.4 + nasce * 0.5);
    morros(1000, '#a8603c', 110, 3); rt(ctx, 0, 1060, W, H, grad(1060, H, '#c8764a', '#5a2a1c'));
    predio('fazenda-solar', 540, 1250, 7, t, true);
    [[160, 'gerador-oxigenio'], [540, 'estufa'], [920, 'cantina']].forEach(([x, s]) => { cano([[540, 1260], [540, 1330], [x, 1330], [x, 1400]], 12, t, '#3a3f4b', (px, py) => { luz(px, py, 30, 'rgba(255,220,120,1)', nasce); el(ctx, px, py, 6, 6, '#ffe080'); }, 0.7, 4); predio(s, x, 1590, 2.4, t, nasce > 0.3); });
    return () => {};
  };
  // dentro da câmara de ar: o capacete pendurado; o colono do começo, sem capacete, respira fundo; a câmera chega no capacete
  // e o vídeo volta, sem emenda, para o capacete do começo
  CENAS.vrMissao = (t, k) => {
    const p = de('engenharia', 3), x = 330, y = 1880, s = 9; sala('#e2603b');
    const c = (t * 0.4) % 1, peito = Math.sin(c * Math.PI);
    gente(x, y, s * (1 + peito * 0.012), { ...roupa(p.seed), ...semCapacete, dir: 1, incl: -0.12 - peito * 0.06, olhos: 'fechados', boca: 'sorri', maoF: { x: 6, y: -42 } });
    ar(ctx, 760, 520, 20, 70, 8, '#5d6575'); const r = 150; ctx.save(); ctx.translate(780, 760); ctx.scale(0.8, 0.8); capaceteGrande(0, 0, r, p, t, 0); ctx.restore();
    const vai = sv(faixa(k, 0.7, 1));
    if (vai > 0) { ctx.save(); ctx.globalAlpha = vai; ceuMarte(1300, ['#5a2a2a', '#b8603c', '#f0b07a']); morros(1180, '#9a4a2c', 110, 2); morros(1260, '#7a3420', 80, 6); rt(ctx, 0, 1260, W, H, grad(1260, H, '#6a2e1c', '#2a120c')); capaceteGrande(lerp(780, 520, vai), lerp(760, 820, vai), lerp(r * 0.8, 300, vai), p, t, vai); ctx.restore(); }
    return () => { if (k < 0.7) tagNome(p, x + 40, 520, faixa(k, 0.05, 0.15)); };
  };

  // ================================================================== CONVITE
  CENAS.vrConvite = (t, k, cena) => {
    ceuMarte(1250, ['#150f30', '#4a2a50', '#a85a50']); estrelas(110, 900); morros(1180, '#5a2c3c', 130, 2); rt(ctx, 0, 1240, W, H, grad(1240, H, '#7a3c30', '#2a1418'));
    [[/^beber/i, 'ÁGUA RECICLADA', 0.2, (cx, cy) => { pol(ctx, [[cx - 70, cy - 110], [cx + 70, cy - 110], [cx + 56, cy + 80], [cx - 56, cy + 80]], 'rgba(220,240,255,0.4)'); rt(ctx, cx - 60, cy - 50, 120, 128, '#8cd2ff'); ctx.strokeStyle = '#4ed37a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy + 10, 44, 0.3, 5.4); ctx.stroke(); }],
     [/^comer/i, 'SÓ DA ESTUFA', 0.45, (cx, cy) => { alface(cx - 60, cy + 70, 2.4, t); batata(cx + 50, cy + 60, 2); morango(cx + 10, cy - 30, 2.2); }]].forEach(([re, nome, f, desenha], i) => {
      const tp = palT(cena, re, f), e = saida(clamp((t - cena.ini) / 0.4 - i * 0.2)), b = t > tp ? Math.exp(-((t - tp - 0.25) ** 2) / 0.05) : 0;
      ctx.save(); ctx.translate(285 + i * 510, 800); ctx.scale(e * (1 + b * 0.08), e * (1 + b * 0.08)); ar(ctx, -236, -250, 472, 480, 26, '#140f26ee'); ctx.strokeStyle = t > tp ? COR.ouro : COR.borda; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-236, -250, 472, 480, 26); ctx.stroke();
      desenha(0, -20); texto(nome, 0, 180, 34, '#ffffff', { contorno: false, maxW: 430 }); ctx.restore();
    });
    texto('OU', W / 2, 800, 50, COR.ouro);
    return () => { selo('O QUE SERIA MAIS DIFÍCIL?', 330, COR.ouro, 40); if (t > palT(cena, /^comenta/i, 0.6)) selo('COMENTA AÍ!', 1250, COR.ok, 44); };
  };

  // ================================================================== MONTAGEM: tomadas de cada etapa, cortadas na palavra
  const TOMADAS = {
    abertura: [['vrCapacete'], ['vrColonia', /^ent[aã]o/i, 0.55]],
    arfora: [['vrMoleculas'], ['vrFino', /^fino/i, 0.4], ['vrFabrica', /^tudo/i, 0.6]],
    usina: [['vrPuxa'], ['vrCalor', /^calor/i, 0.3], ['vrTanques', /^oxig/i, 0.6], ['vrVeneno', /^venenoso/i, 0.82]],
    gelo: [['vrGelo'], ['vrDerrete', /^derretido/i, 0.5]],
    eletrolise: [['vrEletrolise'], ['vrCombustivel', /^vira/i, 0.8]],
    reciclagem: [['vrCopo'], ['vrXixi', /^ontem/i, 0.4], ['vrRecicla', /^filtrada/i, 0.6]],
    estufa: [['vrRaizes'], ['vrColheita', /^alface/i, 0.6]],
    plantas: [['vrEscuro'], ['vrUsinaNoite', /^por$/i, 0.7]],
    filtro: [['vrSopro'], ['vrFiltro', /^filtros/i, 0.6]],
    cantina: [['vrCozinha'], ['vrMesa', /^s[oó]$/i, 0.6]],
    final: [['vrPaineis'], ['vrMissao', /^porque/i, 0.5]],
    convite: [['vrConvite']],
  };
  // a barra de baixo: as três coisas de que a colônia precisa acendem conforme o vídeo explica cada uma
  const LIGA = { o2: 'usina', agua: 'gelo', comida: 'estufa' };
  function hudVida(t) {
    const { e } = etapaEm(t), entra = saida(clamp((t - e.ini) / 0.5));
    if (e.etapa) {
      ctx.globalAlpha = entra; ctx.font = `24px ${FONTE}`;
      const txt = `PASSO ${e.etapa}`, w = ctx.measureText(txt).width + 36, x0 = 56 - (1 - entra) * 200;
      ar(ctx, x0 + 5, 155, w, 50, 0, '#0008'); ar(ctx, x0, 150, w, 50, 0, COR.marte); texto(txt, x0 + w / 2, 177, 24, '#ffffff', { contorno: false });
      texto(e.titulo, W / 2, 268 + (1 - entra) * 30, 56, '#ffffff', { maxW: W - 100 }); texto(e.sub, W / 2, 336 + (1 - entra) * 30, 24, COR.areia, { maxW: W - 140 }); ctx.globalAlpha = 1;
    }
    const ab = OB.etapas[0], tit = palT(ab, /^ent[aã]o/i, 0.55) - 0.12;
    if (e.id === 'abertura' && t > tit) { ctx.globalAlpha = clamp((t - tit) / 0.4) * (1 - clamp((t - (e.fim - 0.4)) / 0.4)); texto('COMO SE VIVE', W / 2, 250, 54, '#ffffff'); texto('EM MARTE?', W / 2, 330, 74, COR.ouro); ctx.globalAlpha = 1; }
    if (e.id === 'abertura' || e.id === 'convite') return;
    const y = 1660; caixa(60, y, W - 120, 130, 0.88);
    [['o2', 'O2'], ['agua', 'ÁGUA'], ['comida', 'COMIDA']].forEach(([id, nome], i) => {
      const et = OB.etapas.find((q) => q.id === LIGA[id]), on = clamp((t - et.ini) / 0.4), x = 230 + i * 310;
      el(ctx, x - 70, y + 50, 16, 16, on ? mistCor('#3a2f63', COR.ok, on) : '#3a2f63'); if (on) luz(x - 70, y + 50, 50, 'rgba(78,211,122,1)', on * 0.6);
      texto(nome, x + 10, y + 50, 30, on ? '#ffffff' : '#7a6f9a', { contorno: false });
    });
    texto('OPERAÇÃO MARTE ZERO · COMO SE VIVE EM MARTE', W / 2, y + 102, 18, COR.agua, { contorno: false });
  }
  let LISTA = [];
  const antes = window.carregarConstrucao;
  window.carregarConstrucao = (info) => {
    // quem saiu no resgate (ep. 23) está fora da colônia: não aparece no vídeo
    const fora = /enzogabriel|danielsilva/i; (EP.mundo.andarilhos || []).forEach((a) => { if (fora.test(a.handle || '')) a.ausente = true; });
    const r = antes(info); CAM.zoom = 1; TAGS = [];
    LISTA = OB.etapas.flatMap((e) => { const l = TOMADAS[e.id].map(([tipo, re, f]) => ({ tipo, ini: re ? palT(e, re, f) - 0.12 : e.ini, cena: e })); l.forEach((q, i) => { q.fim = l[i + 1] ? l[i + 1].ini : e.fim; }); return l; });
    return r;
  };
  window.tomadasVida = () => LISTA.map((q) => [q.tipo, +q.ini.toFixed(2), +q.fim.toFixed(2)]);
  const FIM = 0.4;   // os últimos quadros repetem o começo: o vídeo recomeça sem emenda
  function quadroVida(t) {
    if (t > OB.duracao - FIM) t -= OB.duracao - FIM;
    const tm = LISTA.find((q) => t >= q.ini && t < q.fim) || LISTA[LISTA.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; desenharCenaNova(tm, t);
    if (tm.cena.etapa) { const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, 'rgba(12,8,24,0.75)'); g.addColorStop(1, 'rgba(12,8,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400); }
    hudVida(t); textoGrande(t);
  }
  window.desenharConstrucao = quadroVida;
  window.quadroConstrucao = (i, q = 0.92) => { quadroVida(i / EP.fps); return cv.toDataURL('image/jpeg', q); };

  // ================================================================== CAPA: o susto do copo amarelo
  const escurece = (y0, h) => { const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(8,5,20,0.85)'); g.addColorStop(1, 'rgba(8,5,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, h); };
  window.desenharCapa = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); bebe(2, 0.5, mistCor('#8cd2ff', '#f2d040', 1), true); ctx.save(); ctx.globalAlpha = 0.15; rt(ctx, 0, 0, W, H, '#ffe060'); ctx.restore(); escurece(0, 760);
    texto('ELE BEBE O PRÓPRIO', W / 2, 220, 72, '#ffffff', { maxW: W - 80 }); texto('XIXI EM MARTE?!', W / 2, 320, 84, '#ffe060', { maxW: W - 80 }); selo('COMO SE VIVE EM MARTE', 450, COR.ouro, 30);
    const y = H - 230; caixa(70, y, W - 140, 130, 0.9, COR.ouro); texto('OPERAÇÃO MARTE ZERO', W / 2, y + 48, 34, COR.ouro, { contorno: false }); texto('CADA SEGUIDOR VIRA COLONO', W / 2, y + 95, 24, '#ffffff', { contorno: false });
  };
  window.desenharThumb = (t, p, l, y0) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); bebe(2, 0.5, mistCor('#8cd2ff', '#f2d040', 1), true); escurece(y0, 260);
    texto('ELE BEBE O PRÓPRIO XIXI?!', W / 2, y0 + 70, 46, '#ffe060', { maxW: W - 60 }); texto('COMO SE VIVE EM MARTE', W / 2, y0 + 136, 32, '#ffffff');
  };
})();
