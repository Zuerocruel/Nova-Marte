// Operação Marte Zero · LABORATÓRIO, segunda parte: vidro, interior, telescópio, sopro, a pedra, voo, convite, capa e a
// montagem das tomadas. Carregado pelo construcao.py logo depois do construcao_laboratorio.js (que deixa as peças em LB).
(() => {
  const { A, hashN, el, rt, ar, ln, pol, grad, faixa, luz, roupa, LIA, selo, mistCor, CHAO, ceuMarte, morros, gente, particulas,
    tagNome, operario, soltarTags, ferramenta, chaoMarte, horizonteColonia, poeiraNoAr, parafuso, listras, equipSala, pedraBrilho, batida, estrelas, CENAS } = KIT_NOVO;
  const { sv, eng, de, tagsSo, curva, viga2, palT, poeira, predio, morroLab, domoP, tambor, relogio, pedraPerto } = LB;
  const caminho = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };
  /** Alvo que a mão alcança de verdade: limita o ponto ao comprimento do braço (pés em x, y; escala s). */
  const alcanca = (x, y, s, d, px, py) => { const ox = x + 2 * s * d, oy = y - 81 * s, q = Math.hypot(px - ox, py - oy), r = Math.min(1, 33 * s / q); return { x: ox + (px - ox) * r, y: oy + (py - oy) * r }; };

  // painel de vidro escuro com moldura e o reflexo do pôr do sol correndo (br = posição do reflexo, 0..1)
  function vidro(pts, br, a = 0.86) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0;
    ctx.save(); ctx.globalAlpha = a; caminho(pts);
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#31476a'); g.addColorStop(0.5, '#182640'); g.addColorStop(1, '#0e172a'); ctx.fillStyle = g; ctx.fill();
    ctx.globalAlpha = 1; caminho(pts); ctx.clip();
    const bx = lerp(x0 - w, x1 + w * 0.4, br);
    pol(ctx, [[bx, y0], [bx + w * 0.4, y0], [bx + w * 0.15, y1], [bx - w * 0.25, y1]], 'rgba(255,190,120,0.5)');
    pol(ctx, [[bx + w * 0.5, y0], [bx + w * 0.6, y0], [bx + w * 0.35, y1], [bx + w * 0.25, y1]], 'rgba(255,230,200,0.35)');
    ctx.restore(); curva([...pts, pts[0]], 5, '#8e96a6');
  }

  // ================================================================== 4 · VIDRO ESCURO
  // o teste do vidro: do lado do sol a luz queima; depois do painel ela passa fraquinha e azul, em cima do colono
  CENAS.lbFiltro = (t, k) => {
    const tags = [];
    ceuMarte(1100, ['#b8542c', '#f09a58', '#ffd9a0']); el(ctx, 130, 560, 88, 88, '#fffbe8'); luz(130, 560, 760, 'rgba(255,210,130,1)', 0.95);
    morros(1010, '#b86438', 110, 4); rt(ctx, 0, 1090, W, H, grad(1090, H, '#c9784c', '#4a2018')); chaoMarte(1110, 7, false);
    ctx.save(); ctx.globalAlpha = 0.5; pol(ctx, [[640, 600], [W, 700], [W, 1420], [640, 1230]], '#1c2c4c'); ctx.restore();
    for (let i = 0; i < 7; i++) {
      const y0 = 530 + i * 26, y1 = 640 + i * 88;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 6 + i); ln(ctx, 210, y0, 540, y1, 15, '#ffd27a');
      for (let j = 0; j < 3; j++) { const q = (t * 0.9 + j / 3 + i * 0.13) % 1; el(ctx, lerp(210, 540, q), lerp(y0, y1, q), 13, 10, '#ffffff'); }
      ctx.globalAlpha = 0.28; ln(ctx, 630, y1 + 16, 1000, y1 + 64, 5, '#8fd0ff');
    }
    ctx.globalAlpha = 1;
    vidro([[500, 540], [640, 600], [640, 1200], [500, 1270]], (t * 0.28) % 1, 0.92); rt(ctx, 480, 1262, 190, 26, '#5d6575'); rt(ctx, 480, 1262, 190, 6, '#aeb4c0');
    const m = { x: 775, y: 960 };
    operario(tags, de('energia', 0), 870, 1340, 4.2, { dir: -1, mF: m, mT: { x: 800, y: 1020 } }, t); ferramenta('sensor', m, Math.PI + 0.1, 2.4, { tela: '#1f6a4a' }); poeiraNoAr(t, 40);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); texto('SOL FORTE', 230, 440, 28, '#ffe2a0'); texto('LUZ SEGURA', 840, 440, 28, '#9fd8ff'); };
  };
  // o painel desce na ventosa; em cima da plataforma, o colono guia com as duas mãos até o encaixe
  const COLS = 6, FIL = 4;
  const celula = (cx, base, R, c, f, e = 0.03) => { const l0 = Math.PI * (c / COLS) + e, l1 = Math.PI * ((c + 1) / COLS) - e, p0 = f / FIL * 1.46 + e, p1 = (f + 1) / FIL * 1.46 - e; return [domoP(cx, base, R, l0, p0), domoP(cx, base, R, l1, p0), domoP(cx, base, R, l1, p1), domoP(cx, base, R, l0, p1)]; };
  function ossos(cx, base, R) {
    for (let f = 1; f < FIL; f++) { const p = []; for (let i = 0; i <= 24; i++) p.push(domoP(cx, base, R, Math.PI * i / 24, f / FIL * 1.46)); viga2(p, 7); }
    for (let c = 0; c <= COLS; c++) { const p = []; for (let i = 0; i <= 18; i++) p.push(domoP(cx, base, R, Math.PI * c / COLS, i / 18 * Math.PI / 2)); viga2(p, c % 3 ? 9 : 15); }
  }
  const ORDEM_V = [];
  for (let f = 0; f < FIL; f++) for (let c = 0; c < COLS; c++) if (!(c === 1 && f === 1) && !(c === 0 && f === 1)) ORDEM_V.push([c, f]);
  ORDEM_V.push([0, 1], [1, 1]);   // os dois últimos ficam do lado da plataforma, à altura das mãos
  CENAS.lbVentosa = (t, k) => {
    const tags = [], cx = 440, base = 1130, R = 365;
    ceuMarte(1000, ['#5a3050', '#c8685a', '#ffc080']); el(ctx, 120, 880, 64, 64, '#ffe9b8'); luz(120, 880, 560, 'rgba(255,190,120,1)', 0.7);
    morros(950, '#8a4638', 120, 5); rt(ctx, 0, 1010, W, H, grad(1010, H, '#b8653f', '#3a1a18')); chaoMarte(1040, 8, false); tambor(cx, base, R);
    ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#141c2e'; ctx.beginPath(); ctx.ellipse(cx, base, R * 0.97, R, 0, Math.PI, 0); ctx.fill(); ctx.restore();
    const v = clamp(k * 1.02) * 2, n = Math.min(1, Math.floor(v)), f = v - n, q = sv(f / 0.82);
    ORDEM_V.slice(0, 22 + n).forEach(([c, l]) => vidro(celula(cx, base, R, c, l), (k * 1.3 + c * 0.07 + l * 0.05) % 1, 0.95)); ossos(cx, base, R);
    const al = celula(cx, base, R, ...ORDEM_V[22 + n]), dx = (1 - q) * 60, dy = -(1 - q) * 300, pn = al.map(([x, y]) => [x + dx, y + dy]), m = [(pn[0][0] + pn[2][0]) / 2, (pn[0][1] + pn[2][1]) / 2];
    vidro(pn, f, 0.97); if (f > 0.82) luz(m[0], m[1], 210, 'rgba(255,220,170,1)', (1 - (f - 0.82) / 0.18) * 0.8);
    ln(ctx, m[0], m[1] - 24, m[0] + 20, 380, 7, '#22262e'); el(ctx, m[0], m[1], 36, 30, '#2b2f3a'); el(ctx, m[0], m[1] - 4, 24, 18, '#e8742a'); el(ctx, m[0] - 6, m[1] - 9, 8, 5, '#ffc89a');
    const px = 890, py = 1100;   // plataforma tesoura
    for (let i = 0; i < 2; i++) { const y0 = 1350 - i * 110; ln(ctx, px - 90, y0, px + 90, y0 - 110, 12, '#f2b826'); ln(ctx, px + 90, y0, px - 90, y0 - 110, 12, '#c99418'); el(ctx, px, y0 - 55, 9, 9, '#3a3f4b'); }
    ar(ctx, px - 130, 1350, 260, 44, 10, '#3a3f4b'); el(ctx, px - 80, 1394, 26, 26, '#22262e'); el(ctx, px + 80, 1394, 26, 26, '#22262e'); ar(ctx, px - 140, py + 30, 280, 26, 6, '#8e96a6'); listras(px - 140, py + 42, 280, 14);
    const s = 3, bx = Math.max(...pn.map((p) => p[0])), gu = (dy2) => alcanca(px, py + 30, s, -1, bx - 6, m[1] + dy2);
    operario(tags, eng(17), px, py + 30, s, { dir: -1, mF: gu(-20), mT: gu(36), tronco: 0.2 * q }, t);
    ln(ctx, px - 136, py + 30, px - 136, py - 60, 7, '#f2b826'); ln(ctx, px + 136, py + 30, px + 136, py - 90, 7, '#f2b826'); ln(ctx, px - 136, py - 60, px + 136, py - 60, 6, '#f2b826'); poeiraNoAr(t, 36);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(`PAINEL ${22 + n + (f > 0.82 ? 1 : 0)} DE 24`, 440, COR.ouro, 30); };
  };
  function domoDentro(t, noite = 0) {   // por dentro do domo: vidro escuro, costelas, o morro lá fora e o piso claro
    ceuMarte(1150, noite ? ['#0a0c1c', '#1c1a38', '#38283e'] : ['#4c4456', '#8a5e5a', '#b88a6a']);
    if (noite) estrelas(90, 900); else el(ctx, 240, 640, 40, 40, 'rgba(255,240,210,0.8)');
    morros(1010, noite ? '#2a1c2c' : '#7a4a44', 110, 3); morros(1090, noite ? '#221624' : '#66382f', 70, 7); rt(ctx, 0, 0, W, 1150, noite ? 'rgba(10,18,40,0.45)' : 'rgba(22,34,62,0.35)');
    for (const [y, c] of [[560, 90], [840, 70]]) { const p = []; for (let x = -20; x <= W + 20; x += 40) p.push([x, y + ((x - 540) / 540) ** 2 * c]); viga2(p, 13); }
    for (const x of [-420, -60, 300, 780, 1140, 1500]) viga2([[540, 250], [lerp(540, x, 0.5), 480], [lerp(540, x, 0.85), 820], [x, 1160]], 22);
    el(ctx, 540, 250, 66, 30, '#5d6575');
    rt(ctx, 0, 1130, W, 140, grad(1130, 1270, noite ? '#3a4258' : '#dfe3ea', noite ? '#262c3e' : '#9aa2b2')); rt(ctx, 0, 1196, W, 16, '#e8742a');
    rt(ctx, 0, CHAO, W, H, grad(CHAO, H, noite ? '#2e3548' : '#8a93a4', '#22262e')); for (let i = -8; i <= 8; i++) ln(ctx, W / 2 + i * 130, CHAO, W / 2 + i * 420, H, 3, 'rgba(0,0,0,0.18)');
  }
  // a sala enche de ar: o colono abre o registro, o ar corre, as fitas balançam e o ponteiro sobe até o verde
  CENAS.lbAr = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.1, 0.9)), c = [740, 1095], a = t * 1.9; domoDentro(t);
    ar(ctx, 620, 760, 400, 440, 24, '#7d8597'); ar(ctx, 634, 774, 372, 412, 18, '#c3c9d4'); for (const [x, y] of [[652, 792], [988, 792], [652, 1168], [988, 1168]]) parafuso(x, y, 8);
    relogio(820, 900, 108, lerp(-1.15, 0.5, q) + Math.sin(t * 24) * 0.02 * (1 - q), 'AR', '#e04f5f'); ctx.save(); ctx.globalAlpha = q > 0.9 ? 1 : 0.25; el(ctx, 940, 1090, 22, 22, '#2bb673'); ctx.restore(); if (q > 0.9) luz(940, 1090, 90, 'rgba(90,255,150,1)', 0.7);
    ln(ctx, 800, 1186, 800, CHAO, 34, '#5b8fd6'); ln(ctx, 792, 1186, 792, CHAO, 7, '#a8c8f2');
    ctx.strokeStyle = '#e04f5f'; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(c[0], c[1], 60, 0, 7); ctx.stroke(); for (let i = 0; i < 3; i++) ln(ctx, c[0], c[1], c[0] + Math.cos(a + i * 2.094) * 58, c[1] + Math.sin(a + i * 2.094) * 58, 10, '#b83a48'); el(ctx, c[0], c[1], 16, 16, '#3a3f4b');
    const vai = Math.sin(t * 1.9) * 0.7;   // as mãos vão e voltam na borda do volante
    operario(tags, eng(18), 610, 1340, 3.9, { dir: 1, mF: { x: c[0] + Math.cos(-2 + vai) * 60, y: c[1] + Math.sin(-2 + vai) * 60 }, mT: { x: c[0] + Math.cos(2.6 + vai) * 60, y: c[1] + Math.sin(2.6 + vai) * 60 }, tronco: 0.1 }, t);
    for (let j = 0; j < 4; j++) { const x = 60 + j * 90, p = []; ar(ctx, x - 24, 690, 48, 26, 8, '#3a3f4b'); for (let i = 0; i <= 8; i++) p.push([x + Math.sin(t * 8 - i * 0.7 + j) * i * 5, 716 + i * 22]); curva(p, 9, ['#e8742a', '#ffc83d'][j % 2]); }
    particulas(50, (i, a1, b, d) => { const u = (t * (0.6 + d * 0.4) + a1) % 1, x = 60 + (i % 4) * 90 + (b - 0.5) * 260 * u, y = 730 + u * 480; ctx.globalAlpha = (1 - u) * 0.5; ln(ctx, x, y, x + (b - 0.5) * 30, y + 34, 5, '#ffffff'); }); ctx.globalAlpha = 1;
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(q > 0.9 ? 'SALA CHEIA DE AR' : 'ENCHENDO...', 440, q > 0.9 ? COR.ok : COR.agua, 32); };
  };
  // o sensor corre encostado na junta entre os painéis; atrás dele as luzes ficam verdes; no fim, sem capacete
  CENAS.lbJunta = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.02, 0.68)), ok = k > 0.7, J = (u) => [lerp(640, 760, u), lerp(1330, 480, u)], a = J(-0.6), b = J(1.6);
    ceuMarte(H, ['#4c4456', '#8a5e5a', '#5a3434']); morros(1250, '#6a3a34', 140, 3);
    vidro([[-80, 100], [b[0] - 18, b[1]], [a[0] - 18, a[1]], [-80, H]], (t * 0.16) % 1, 0.8); vidro([[b[0] + 18, b[1]], [1180, 100], [1180, H], [a[0] + 18, a[1]]], (t * 0.16 + 0.3) % 1, 0.8);
    viga2([[-60, 600], J(0.75)], 30); viga2([J(0.65), [1140, 700]], 30); viga2([a, b], 54);
    for (let i = 0; i <= 12; i++) { const p = J(i / 12), v = q * 1.02 >= i / 12; el(ctx, p[0], p[1], 13, 13, '#22262e'); el(ctx, p[0], p[1], 9, 9, v ? '#4ed37a' : '#7a5a2a'); if (v) luz(p[0], p[1], 46, 'rgba(90,255,150,1)', 0.5); }
    const s = 5.4, x = 360, y = 1640, p = J(lerp(0.15, 0.85, q)), m = alcanca(x, y, s, 1, p[0] - 120, p[1] + 10);
    operario(tags, de('robotica', 0), x, y, s, ok ? { dir: 1, capacete: false, boca: 'riso', olhos: 'felizes', maoF: { x: 28, y: -104 + Math.sin(t * 8) * 3 }, maoT: { x: -22, y: -60 } } : { dir: 1, mF: m, maoT: { x: 14, y: -52 } }, t);
    if (!ok) ferramenta('sensor', m, Math.atan2(p[1] - m.y, p[0] - m.x), Math.max(1.8, Math.hypot(p[0] - m.x, p[1] - m.y) / 54), { tela: '#1f6a4a' });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (ok) selo('NENHUM VAZAMENTO!', 440, COR.ok, 38); };
  };

  // ================================================================== 5 · POR DENTRO
  // o basalto vira espelho: a politriz anda em círculos e, onde já passou, aparece o reflexo do próprio colono
  CENAS.lbPolir = (t, k) => {
    const tags = [], y = 1030, s = 4.6, q = sv(faixa(k, 0, 0.95)), quem = de('robotica', 1), ox = lerp(330, 760, q), pe = 1370, d = 1;
    const dx = ox + 90 + Math.cos(t * 4.4) * 40, dy = y + 90 + Math.sin(t * 4.4) * 26, m = alcanca(ox, pe, s, d, dx, dy - 40), o = { dir: d, capacete: false, tronco: 0.2, boca: 'sorri' };
    domoDentro(t); operario(tags, quem, ox, pe, s, { ...o, mF: m, mT: { x: m.x - 34, y: m.y - 14 } }, t);
    const tampo = [[70, y], [1010, y], [1110, y + 260], [-30, y + 260]], feito = dx + 40; pol(ctx, tampo, '#4a4652'); ctx.save(); caminho(tampo); ctx.clip();
    particulas(320, (i, a, b, c) => el(ctx, a * W, y + b * 260, 3 + c * 9, 2 + c * 5, i % 3 ? '#635e6c' : '#302c36'));
    ctx.beginPath(); ctx.rect(-40, y, feito + 40, 300); ctx.clip(); rt(ctx, -40, y, W + 80, 300, grad(y, y + 260, '#3c3a4c', '#15141c'));
    ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(0, 2 * y); ctx.scale(1, -1); gente(ox, pe, s, { ...roupa(quem.seed), ...o, maoF: { x: (m.x - ox) / s, y: (m.y - pe) / s } }); ctx.restore();
    for (let i = 0; i < 3; i++) pol(ctx, [[120 + i * 330, y], [200 + i * 330, y], [130 + i * 340, y + 260], [40 + i * 340, y + 260]], 'rgba(255,255,255,0.13)'); ctx.restore();
    pol(ctx, [[-30, y + 260], [1110, y + 260], [1110, y + 370], [-30, y + 370]], '#1c1a22'); rt(ctx, -30, y + 300, 1140, 5, '#3a3744'); ln(ctx, 70, y, 1010, y, 5, '#8a8798');
    el(ctx, dx, dy + 8, 78, 34, 'rgba(0,0,0,0.5)'); el(ctx, dx, dy, 74, 32, '#d5d9e1'); el(ctx, dx, dy - 12, 60, 25, '#f2b826'); ar(ctx, dx - 26, dy - 62, 52, 50, 12, '#e5a81c'); ln(ctx, dx, dy - 50, m.x, m.y, 18, '#2b2f3a'); el(ctx, m.x, m.y, 20, 18, '#dfe3ea'); el(ctx, m.x - 34, m.y - 14, 19, 17, '#c9ced8');
    particulas(14, (i, a) => { const u = (t * 2 + a) % 1; ctx.globalAlpha = (1 - u) * 0.7; el(ctx, dx + Math.cos(i * 2.4 + t * 9) * (70 + u * 70), dy + Math.sin(i * 2.4 + t * 9) * (28 + u * 30), 4, 4, '#b8b4c8'); }); ctx.globalAlpha = 1;
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(q > 0.85 ? 'VIROU ESPELHO' : 'ROCHA DE VULCÃO', 440, COR.ouro, 32); };
  };
  // dois colonos baixam o tampo brilhando em cima dos pés de aço, e um reflexo corre por ele
  CENAS.lbBancada = (t, k) => {
    const tags = [], q = sv(faixa(k, 0, 0.55)), y = lerp(930, 1020, q) + (q < 1 ? Math.sin(t * 7) * 3 : 0); domoDentro(t);
    for (const x of [320, 760]) { ar(ctx, x - 16, 1070, 32, 220, 6, '#8e96a6'); rt(ctx, x - 16, 1070, 9, 220, '#e8ebf1'); ar(ctx, x - 60, 1282, 120, 18, 6, '#5d6575'); }
    pol(ctx, [[260, y], [820, y], [860, y + 46], [220, y + 46]], '#2c2a38'); pol(ctx, [[260, y], [820, y], [828, y + 10], [252, y + 10]], '#8a88a0'); rt(ctx, 220, y + 46, 640, 26, '#16151d');
    const bx = lerp(150, 950, faixa(k, 0.5, 0.9)); ctx.save(); ctx.beginPath(); ctx.rect(225, y, 630, 46); ctx.clip(); pol(ctx, [[bx, y], [bx + 80, y], [bx + 50, y + 46], [bx - 30, y + 46]], 'rgba(255,255,255,0.65)'); ctx.restore();
    operario(tags, de('robotica', 2), 150, 1330, 3.6, { dir: 1, capacete: false, tronco: 0.12 + q * 0.14, mF: { x: 232, y: y + 62 }, mT: { x: 226, y: y + 40 }, boca: 'sorri' }, t);
    operario(tags, de('ciencia', 0), 930, 1330, 3.6, { dir: -1, capacete: false, tronco: 0.12 + q * 0.14, mF: { x: 848, y: y + 62 }, mT: { x: 854, y: y + 40 }, boca: 'sorri' }, t); return tagsSo(tags, k);
  };
  // pelos olhos de quem trabalha: a portinha sobe, a amostra entra, e as luvas presas na caixa pegam a pedra
  CENAS.lbLuvas = (t, k) => {
    const ab = sv(faixa(k, 0.04, 0.2)) * (1 - sv(faixa(k, 0.42, 0.54))), en = sv(faixa(k, 0.16, 0.42)), pega = sv(faixa(k, 0.44, 0.62)), ergue = sv(faixa(k, 0.64, 0.86));
    rt(ctx, 0, 0, W, H, grad(0, H, '#39435a', '#1c2232')); ar(ctx, 30, 400, 1020, 980, 46, '#7d8597'); ar(ctx, 50, 420, 980, 940, 36, '#c3c9d4'); ar(ctx, 90, 460, 900, 700, 24, grad(460, 1160, '#eaf6fb', '#a9c4d2')); rt(ctx, 90, 1000, 900, 160, grad(1000, 1160, '#dfe6ee', '#95a2b4'));
    for (const [x, y] of [[66, 438], [1014, 438], [66, 1340], [1014, 1340]]) parafuso(x, y, 10); for (const x of [220, 520]) { ar(ctx, x, 480, 200, 20, 10, '#ffffff'); luz(x + 100, 500, 260, 'rgba(255,255,240,1)', 0.4); }
    ar(ctx, 800, 660, 190, 350, 12, '#5d6575'); ar(ctx, 816, 676, 174, 320, 8, '#1b2233');
    const px = lerp(1000, 520, en), py = lerp(960, 770, ergue) + Math.sin(t * 1.6) * 5 * ergue;
    if (en > 0.01) {
      ctx.save(); ctx.beginPath(); ctx.rect(90, 460, 900, 700); ctx.clip(); ar(ctx, px - 92, 1010, 184, 18, 8, '#8e96a6'); ln(ctx, px + 90, 1020, 1000, 1020, 10, '#8e96a6');
      ctx.translate(px, py); ctx.rotate(Math.sin(t * 0.8) * 0.35 * ergue); pol(ctx, [[-74, 42], [-84, -10], [-40, -58], [26, -64], [78, -20], [70, 40], [10, 56]], '#9c4628'); pol(ctx, [[-84, -10], [-40, -58], [26, -64], [6, -18], [-50, 4]], '#d67a4c'); pol(ctx, [[6, -18], [26, -64], [78, -20], [40, 6]], '#b85a34'); for (let i = 0; i < 6; i++) el(ctx, -40 + i * 18, 6 + (i % 3) * 13, 5, 4, '#5a2416'); ctx.restore();
    }
    ar(ctx, 812, 672 - ab * 290, 182, 330, 8, '#aeb4c0'); rt(ctx, 812, 960 - ab * 290, 182, 30, '#f2c230'); el(ctx, 903, 830 - ab * 290, 26, 26, '#3a3f4b'); ar(ctx, 796, 440, 204, 226, 14, '#9aa2b2'); ar(ctx, 796, 440, 204, 30, 14, '#dfe3ea');
    pol(ctx, [[110, 460], [260, 460], [150, 1160], [90, 1160], [90, 700]], 'rgba(255,255,255,0.28)'); rt(ctx, 50, 1160, 980, 170, '#c3c9d4'); rt(ctx, 50, 1160, 980, 8, '#f6f8fb');
    for (const d of [-1, 1]) {
      const bx = 520 + d * 250, by = 1250, mx = lerp(520 + d * 250, px + d * 92, pega), my = lerp(1090, py + 24, pega); el(ctx, bx, by, 104, 88, '#3a3f4b'); el(ctx, bx, by, 84, 68, '#12151c');
      const p = [[bx, by + 20], [lerp(bx, mx, 0.45) + d * 30, lerp(by, my, 0.5)], [mx + d * 34, my + 30]]; curva(p, 92, '#171a22'); curva(p, 76, '#343a48'); curva(p.map(([x, y]) => [x - 16, y - 8]), 12, '#5c6478');
      el(ctx, mx + d * 26, my + 10, 50, 46, '#171a22'); el(ctx, mx + d * 26, my + 8, 46, 42, '#343a48');
      for (let i = 0; i < 4; i++) { const yy = my - 22 + i * 20; ln(ctx, mx + d * 16, yy, mx - d * (26 + pega * 10), yy - 6 + i * 3, 23, '#171a22'); ln(ctx, mx + d * 16, yy, mx - d * (26 + pega * 10), yy - 6 + i * 3, 18, '#454d60'); }
      ln(ctx, mx + d * 14, my - 26, mx - d * 6, my - 66, 20, '#454d60'); ctx.strokeStyle = '#e8742a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(bx, by, 98, 82, 0, 0, 7); ctx.stroke();
    }
    return () => { tagNome(de('ciencia', 3), 520, 1205, faixa(k, 0.02, 0.1)); selo(ergue > 0.4 ? 'SEM ENCOSTAR' : 'A AMOSTRA ENTRA', 420, ergue > 0.4 ? COR.ok : COR.ouro, 32); };
  };

  // ================================================================== 6 · TELESCÓPIO
  /** Cúpula do Laboratório de perto, a mesma do mapa: casca branca, fenda escura, faixa laranja. ab = abertura (1 = só o vidro). */
  function cupula(cx, base, R, ab) {
    tambor(cx, base, R, 130); ctx.save(); ctx.beginPath(); ctx.ellipse(cx, base, R, R * 1.06, 0, Math.PI, Math.PI * 2); ctx.ellipse(cx, base, R, R * 0.3, 0, 0, Math.PI); ctx.clip(); rt(ctx, cx - R, base - R * 1.1, R * 2, R * 1.5, '#1a2740');
    for (let c = 0; c < COLS; c++) for (let f = 0; f < FIL; f++) vidro(celula(cx, base, R, c, f, 0.01), 0.3 + c * 0.06, 0.9); ctx.restore();
    const fx = cx + R * 0.2, meia = lerp(R * 0.17, R * 1.25, ab);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.beginPath(); if (s < 0) ctx.rect(cx - R * 1.2, base - R * 1.2, Math.max(0, fx - meia - cx + R * 1.2), R * 1.7); else ctx.rect(fx + meia, base - R * 1.2, R * 1.4, R * 1.7); ctx.clip();
      const g = ctx.createRadialGradient(cx - R * 0.42, base - R * 0.7, R * 0.1, cx, base, R * 1.25); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#dfe3ea'); g.addColorStop(1, '#8f97a8');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, base, R * 1.03, R * 1.1, 0, Math.PI, Math.PI * 2); ctx.ellipse(cx, base, R * 1.03, R * 0.31, 0, 0, Math.PI); ctx.fill();
      for (const l of [0.2, 0.36, 0.5, 0.64, 0.8]) { const p = []; for (let i = 0; i <= 16; i++) p.push(domoP(cx, base, R * 1.04, Math.PI * l, i / 16 * Math.PI / 2)); curva(p, 3, 'rgba(70,78,96,0.35)'); } ctx.restore();
      const bx = fx + s * meia, u = (bx - cx) / (R * 1.03); if (Math.abs(u) < 1) { const c = Math.sqrt(1 - u * u); ln(ctx, bx, base - R * 1.1 * c, bx, base + R * 0.31 * c, 12, '#5d6575'); ln(ctx, bx - 3, base - R * 1.1 * c, bx - 3, base + R * 0.31 * c, 4, '#c3c9d4'); }
    }
  }
  const dunasTele = () => { ceuMarte(1120, ['#7a4a58', '#d88a68', '#ffd4a0']); el(ctx, 900, 800, 46, 46, '#fff3d0'); luz(900, 800, 380, 'rgba(255,220,160,1)', 0.6); morros(960, '#c47c58', 150, 1); morros(1050, '#a85e40', 110, 4); rt(ctx, 0, 1140, W, H, grad(1140, H, '#b8653f', '#3a1a18')); chaoMarte(1180, 9, false); };
  // as duas persianas brancas fecham por cima do vidro e param, deixando uma fresta; quem move é o colono na manivela
  CENAS.lbFresta = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.04, 0.9)), a = q < 1 ? -t * 3.4 : 0, m0 = { x: 760, y: 1200 }, m = { x: m0.x + Math.cos(a) * 46, y: m0.y + Math.sin(a) * 40 };
    dunasTele(); cupula(480, 1060, 350, 1 - q); ar(ctx, m0.x - 50, m0.y - 50, 74, 150, 12, '#5d6575'); el(ctx, m0.x, m0.y, 30, 30, '#8e96a6'); ln(ctx, m0.x, m0.y, m.x, m.y, 14, '#e8742a'); ln(ctx, m.x, m.y, m.x + 34, m.y, 14, '#3a3f4b');
    operario(tags, de('astronomia', 0), 910, 1395, 3.1, { dir: -1, mF: { x: m.x + 30, y: m.y }, mT: { x: m.x + 42, y: m.y + 6 }, tronco: 0.2 }, t); poeiraNoAr(t, 30); return tagsSo(tags, k);
  };
  // o tubo sai pela fresta apontado para cima, para, e desce até mirar as dunas
  CENAS.lbMira = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.34, 0.82)), cx = 330, base = 1060, R = 330, sai = sv(faixa(k, 0, 0.2)), L = 120 + sai * 330, pv = [cx + R * 0.2, base - R * 0.5]; dunasTele(); cupula(cx, base, R, 0);
    ctx.save(); ctx.translate(...pv); ctx.rotate(lerp(-1.2, -0.14, q)); ar(ctx, 0, -46, L, 92, 14, '#5d6575'); ar(ctx, 0, -46, L, 30, 14, '#c3c9d4'); rt(ctx, L * 0.35, -50, 24, 100, '#e8742a'); ar(ctx, L - 30, -60, 70, 120, 14, '#3a4050'); ar(ctx, L - 30, -60, 70, 30, 12, '#8e96a6'); el(ctx, L + 40, 0, 16, 52, '#14203a'); el(ctx, L + 42, -14, 7, 18, '#8fe6ff'); ctx.restore(); el(ctx, pv[0], pv[1], 62, 62, '#4a505e'); el(ctx, pv[0], pv[1], 34, 34, '#8e96a6');
    if (q > 0.95) { ctx.save(); ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 5); pol(ctx, [[886, 790], [886, 880], [1100, 960], [1100, 740]], '#bfe9ff'); ctx.restore(); }
    const m = { x: 820, y: 1185 }; operario(tags, de('astronomia', 1), 910, 1395, 3.0, { dir: -1, mF: { x: m.x - 20, y: m.y }, mT: { x: m.x + 30, y: m.y + 6 }, incl: q < 0.5 ? -0.2 : 0.05 }, t); ferramenta('tablet', m, -0.06, 3, { linhas: true }); poeiraNoAr(t, 30);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(q < 0.5 ? 'PARA O CÉU?' : 'PARA AS DUNAS!', 440, q < 0.5 ? COR.agua : COR.ouro, 34); };
  };
  // pela lente: o foco acerta, um Escavador sai da areia, olha em volta, cava e some
  CENAS.lbLente = (t, k) => {
    const cy = 860, R = 440, foco = 1 - sv(faixa(k, 0, 0.16)), sobe = sv(faixa(k, 0.12, 0.32)), some = sv(faixa(k, 0.74, 0.96)), x = lerp(430, 620, sv(faixa(k, 0.32, 0.7))), ys = 1040;
    rt(ctx, 0, 0, W, H, '#05060c'); ctx.save(); ctx.beginPath(); ctx.arc(540, cy, R, 0, 7); ctx.clip(); if (foco > 0.02) ctx.filter = `blur(${foco * 18}px)`;
    rt(ctx, 0, 400, W, 560, grad(420, 960, '#d98a5c', '#ffd9a8')); morros(800, '#d0865a', 90, 2); morros(880, '#b8693f', 70, 6); rt(ctx, 0, 930, W, 400, grad(930, 1300, '#cf7c4e', '#8a4428')); for (let i = 0; i < 6; i++) curva([[60, 990 + i * 50], [330, 972 + i * 52], [640, 996 + i * 50], [1020, 974 + i * 52]], 5, 'rgba(255,210,160,0.35)');
    ctx.save(); ctx.beginPath(); ctx.rect(0, 300, W, ys - 292); ctx.clip(); FAUNA.desenharEscavador(ctx, x, ys + (1 - sobe + some) * 280, 1450, 1, t, { anda: k > 0.32 && k < 0.7 ? 0.5 : 0, cava: k < 0.32 || k > 0.72 ? 1 : 0, fareja: 1 }); ctx.restore();
    el(ctx, x, ys + 14, 330, 34, '#a3542f'); for (let i = 0; i < 13; i++) el(ctx, x - 260 + i * 42, ys + 8 - hashN(i, 2) * 14, 28, 18, i % 2 ? '#c8764a' : '#a85a36'); if (k < 0.34 || k > 0.72) poeira(x, ys, t, 26, 560); ctx.filter = 'none'; ctx.restore();
    const c = 'rgba(160,230,255,0.55)'; ln(ctx, 540, cy - R, 540, cy - 260, 3, c); ln(ctx, 540, cy + 260, 540, cy + R, 3, c); ln(ctx, 540 - R, cy, 270, cy, 3, c); ln(ctx, 810, cy, 540 + R, cy, 3, c);
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r = i % 5 ? R - 16 : R - 32; ln(ctx, 540 + Math.cos(a) * r, cy + Math.sin(a) * r, 540 + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4), 3, c); }
    for (const [r, l, q] of [[R + 20, 44, '#2b2f3a'], [R + 2, 5, '#8e96a6']]) { ctx.strokeStyle = q; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(540, cy, r, 0, 7); ctx.stroke(); }
    return () => { if (sobe > 0.6) selo(some > 0.6 ? 'SUMIU NA AREIA' : 'UM ESCAVADOR!', 1290, COR.ouro, 36); };
  };

  // ================================================================== 7 · SOPRO DE AR
  function engr(x, y, r, n, a, cor) {
    const p = []; for (let i = 0; i < n * 4; i++) { const g = a + i / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.84; p.push([x + Math.cos(g) * q, y + Math.sin(g) * q]); }
    pol(ctx, p.map(([u, v]) => [u + 8, v + 12]), 'rgba(0,0,0,0.35)'); pol(ctx, p, cor); el(ctx, x, y, r * 0.66, r * 0.66, mistCor(cor, '#ffffff', 0.25)); el(ctx, x, y, r * 0.56, r * 0.56, cor);
    for (let i = 0; i < 5; i++) el(ctx, x + Math.cos(a + i * 1.257) * r * 0.36, y + Math.sin(a + i * 1.257) * r * 0.36, r * 0.1, r * 0.1, '#1b2233'); el(ctx, x, y, r * 0.16, r * 0.16, '#3a4050');
  }
  // por que precisa: a poeira cai nas engrenagens de um aparelho, elas engasgam, param, e a luz fica vermelha
  CENAS.lbPoeira = (t, k) => {
    const para = k > 0.72, g = k < 0.45 ? k * 12 : 5.4 + Math.floor((Math.min(k, 0.72) - 0.45) * 36) * 0.07 + (para ? 0 : Math.sin(t * 50) * 0.02);
    rt(ctx, 0, 0, W, H, grad(0, H, '#323c52', '#161b28')); ar(ctx, 60, 400, 960, 960, 40, '#5d6575'); ar(ctx, 84, 424, 912, 912, 30, '#232a3a'); for (const [x, y] of [[104, 444], [976, 444], [104, 1316], [976, 1316]]) parafuso(x, y, 12);
    engr(400, 880, 240, 16, g, '#c9973a'); engr(752, 700, 152, 10, -g * 1.6 + 0.16, '#aeb6c4'); engr(722, 1080, 130, 9, -g * 1.78 + 0.5, '#c27a4a');
    el(ctx, 900, 1250, 30, 30, para ? '#ff4d4d' : '#4ed37a'); luz(900, 1250, para ? 260 : 120, para ? 'rgba(255,70,70,1)' : 'rgba(90,255,150,1)', para ? 0.5 + 0.4 * Math.sin(t * 12) : 0.5);
    particulas(Math.floor(clamp(k * 1.6) * 190), (i, a, b, c) => { const q = clamp((k - i / 304) / 0.12); el(ctx, 180 + a * 720 + Math.sin(i + t * 2) * 8 * (1 - q), lerp(330, 560 + b * 700, q * q), 7 + c * 11, 5 + c * 8, ['#b8603c', '#d28a5c', '#8e4628'][i % 3]); });
    if (k > 0.45 && !para) particulas(16, (i, a, b) => { const u = (t * 3 + a) % 1; ctx.globalAlpha = 1 - u; el(ctx, 620 + (b - 0.5) * 220 * u, 780 + u * u * 160 - u * 70, 5, 5, '#ffd27a'); }); ctx.globalAlpha = 1;
    return () => { if (para) selo('TRAVOU!', 480, COR.alerta, 44); };
  };
  // a antessala de lado: a porta fecha atrás, o ar roda em redemoinho, a poeira desce pelo ralo e a porta de dentro abre
  CENAS.lbVento = (t, k) => {
    const tags = [], fecha = sv(faixa(k, 0.1, 0.22)), sopro = faixa(k, 0.24, 0.3) * (1 - faixa(k, 0.7, 0.78)), limpo = faixa(k, 0.3, 0.7), abre = sv(faixa(k, 0.78, 0.9)), quem = de('cozinha', 0);
    rt(ctx, 0, 0, W, H, grad(0, H, '#7f93a8', '#4a586c')); ar(ctx, 130, 440, 820, 850, 60, '#e6eef4'); ar(ctx, 150, 460, 780, 810, 46, grad(460, 1270, '#f6fcff', '#b9d0dd')); for (let i = 0; i < 4; i++) rt(ctx, 330 + i * 130, 470, 5, 780, 'rgba(90,110,135,0.25)');
    ctx.save(); ctx.beginPath(); ctx.rect(0, 600, 160, 690); ctx.clip(); ceuMarte(1150, ['#a86048', '#dc9a6c', '#f8d6ae']); rt(ctx, 0, 1150, 200, 200, '#b8653f'); ctx.restore(); rt(ctx, 920, 600, 160, 690, '#fff2d0'); luz(1000, 900, 300, 'rgba(255,240,190,1)', 0.5 * abre);
    const porta = (x, q) => { const y = lerp(-80, 600, q); ctx.save(); ctx.beginPath(); ctx.rect(x - 30, 600, 130, 690); ctx.clip(); ar(ctx, x, y, 66, 690, 10, '#8e96a6'); ar(ctx, x, y, 24, 690, 10, '#c3c9d4'); listras(x, y + 650, 66, 30); el(ctx, x + 33, y + 300, 17, 17, '#3a3f4b'); ctx.restore(); ar(ctx, x - 14, 570, 94, 44, 8, '#5d6575'); };
    porta(120, fecha); porta(894, 1 - abre); rt(ctx, 0, 1286, W, H, grad(1286, H, '#5d6575', '#22262e')); rt(ctx, 390, 1280, 300, 22, '#1b2233'); for (let i = 0; i < 10; i++) rt(ctx, 396 + i * 30, 1280, 14, 22, '#8e96a6'); for (let i = 0; i < 3; i++) { ar(ctx, 350 + i * 150, 456, 80, 46, 10, '#3a4050'); el(ctx, 390 + i * 150, 502, 30, 12, '#e8742a'); }
    const rp = roupa(quem.seed), suja = (c) => mistCor(mistCor(c, '#b8603c', 0.8), c, limpo), x = k < 0.16 ? lerp(120, 540, sv(k / 0.16)) : abre >= 1 ? lerp(540, 700, sv(faixa(k, 0.9, 1))) : 540, gira = sopro > 0.4;
    const vento = (fr) => {
      if (sopro <= 0) return;
      for (let i = 0; i < 26; i++) { const h = ((i / 26) + t * 0.22) % 1, a = h * 22 - t * 9 + i, r = 130 + h * 120, y = 1270 - h * 720; if ((Math.sin(a) > 0) !== fr) continue; ctx.globalAlpha = sopro * 0.75; curva([-0.5, -0.25, 0, 0.25, 0.5].map((d) => [540 + Math.cos(a + d) * r, y + Math.sin(a + d) * 34]), 9, '#ffffff'); if (limpo < 1) for (let j = 0; j < 3; j++) el(ctx, 540 + Math.cos(a + j * 0.4) * r * 0.9, lerp(y, 1275, limpo * 0.6) + Math.sin(a + j) * 30, 9, 8, j % 2 ? '#b8603c' : '#d28a5c'); } ctx.globalAlpha = 1;
    };
    vento(false); operario(tags, quem, x, 1286, 4.7, { corpo: suja(rp.corpo), calca: suja(rp.calca), dir: gira && Math.floor(t * 2) % 2 ? -1 : 1, anda: k < 0.16 || abre >= 1 ? t * 9 : 0, maoF: gira ? { x: 30, y: -100 + Math.sin(t * 13) * 2 } : null, maoT: gira ? { x: -32, y: -98 } : null }, t); vento(true);
    if (limpo < 1 && limpo > 0) particulas(34, (i, a, b) => { const u = (t * 1.6 + a) % 1; el(ctx, lerp(390 + b * 300, 540, u * 0.6), 1180 + u * 110, 7, 6, i % 2 ? '#b8603c' : '#d28a5c'); });
    return () => { soltarTags(tags, faixa(k, 0.14, 0.2)); selo(limpo >= 1 ? 'TRAJE LIMPINHO' : fecha >= 1 ? 'PORTA FECHADA' : 'CHEIO DE POEIRA', 410, limpo >= 1 ? COR.ok : COR.ouro, 32); };
  };

  // ================================================================== A PEDRA
  // "Laboratório ligado!": as luzes acendem uma a uma, a bancada, a caixa de luvas e as telas ganham vida
  CENAS.lbLiga = (t, k) => {
    const tags = [], q = faixa(k, 0.05, 0.5); domoDentro(t, 1); ar(ctx, 350, 1020, 400, 26, 8, '#8a88a0'); rt(ctx, 350, 1040, 400, 14, '#16151d'); for (const x of [390, 700]) rt(ctx, x, 1054, 22, 216, '#8e96a6');
    ar(ctx, 600, 890, 130, 130, 14, '#c3c9d4'); ar(ctx, 612, 902, 106, 84, 8, '#bfe4ee'); for (const x of [642, 690]) el(ctx, x, 1002, 13, 11, '#1b2233'); ar(ctx, 420, 1002, 110, 18, 6, '#e8ebf1'); ctx.strokeStyle = '#c3c9d4'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(462, 940, 56, -1.1, 1.25); ctx.stroke(); ctx.save(); ctx.translate(458, 900); ctx.rotate(0.2); ar(ctx, -15, -56, 30, 94, 7, '#e8ebf1'); rt(ctx, -15, -12, 30, 7, '#e8742a'); ctx.restore();
    for (let i = 0; i < 4; i++) { const x = 130 + i * 273, on = q * 4 > i + 0.4; ln(ctx, x, 380, x, 470, 5, '#3a4050'); pol(ctx, [[x - 60, 510], [x + 60, 510], [x + 32, 468], [x - 32, 468]], '#5d6575'); el(ctx, x, 512, 56, 12, on ? '#fffbe0' : '#2a3040'); if (on) { luz(x, 600, 480, 'rgba(255,240,200,1)', 0.3); ctx.save(); ctx.globalAlpha = 0.08; pol(ctx, [[x - 56, 512], [x + 56, 512], [x + 210, 1270], [x - 210, 1270]], '#fff3c8'); ctx.restore(); } }
    [[190, de('ciencia', 4), 1], [890, de('ciencia', 5), -1]].forEach(([x, p, d], i) => operario(tags, p, x, 1330, 3.5, { dir: d, capacete: false, boca: q > 0.6 ? 'riso' : 'sorri', olhos: q > 0.6 ? 'felizes' : 'abertos', maoF: q > 0.6 ? { x: d * 28, y: -104 + Math.sin(t * 10 + i) * 4 } : null, maoT: q > 0.6 ? { x: -d * 24, y: -106 } : null }, t)); return tagsSo(tags, k);
  };
  // bem de perto: a pinça da Lia baixa a pedra até a mesinha do microscópio e solta
  CENAS.lbPinca = (t, k) => {
    const q = sv(faixa(k, 0.02, 0.6)), solta = sv(faixa(k, 0.66, 0.82)), p = batida(t) * 0.6, x = 520, y = lerp(760, 1050, q); rt(ctx, 0, 0, W, H, grad(0, H, '#2c3650', '#11151f')); for (let i = 0; i < 7; i++) el(ctx, hashN(i, 1) * W, 420 + hashN(i, 2) * 500, 60 + hashN(i, 3) * 60, 60 + hashN(i, 3) * 60, 'rgba(120,180,220,0.07)');
    rt(ctx, 760, 380, 130, 290, '#c3c9d4'); rt(ctx, 760, 380, 36, 290, '#ffffff'); ar(ctx, 740, 600, 170, 90, 14, '#3a4050'); pol(ctx, [[764, 690], [886, 690], [856, 780], [794, 780]], '#8e96a6'); rt(ctx, 760, 520, 130, 24, '#e8742a'); el(ctx, 825, 782, 30, 9, '#8fe6ff');
    ar(ctx, 150, 1130, 830, 70, 14, '#4a5268'); ar(ctx, 150, 1130, 830, 18, 9, '#8e96a6'); ar(ctx, 330, 1112, 440, 22, 8, 'rgba(190,235,250,0.75)'); rt(ctx, 460, 1200, 220, 220, '#39415a'); for (const u of [240, 850]) { ln(ctx, u, 1118, u + (u < 500 ? 120 : -110), 1104, 13, '#c3c9d4'); parafuso(u, 1122, 12); }
    luz(x, y, 520, 'rgba(60,230,200,1)', 0.35 + p * 0.4); pedraPerto(x, y + 6, 104, p); const ab = 84 + solta * 40, hy = y - 250 - solta * 150, hx = x - 90 - solta * 50;
    for (const s of [-1, 1]) curva([[hx - 40, hy - 40], [lerp(hx, x, 0.5) + s * ab * 0.6, hy + 110], [x + s * ab - solta * 50, y - 46 - solta * 150]], 15, s < 0 ? '#8e96a6' : '#dfe3ea');
    curva([[-40, hy - 170], [hx - 130, hy - 80]], 130, '#aeb6c4'); curva([[-40, hy - 176], [hx - 130, hy - 86]], 112, '#e8ebf1'); ln(ctx, hx - 168, hy - 160, hx - 206, hy - 50, 24, '#00b8a9'); el(ctx, hx - 70, hy - 50, 74, 60, '#c9ced8'); el(ctx, hx - 74, hy - 56, 68, 54, '#eef1f6'); for (let i = 0; i < 3; i++) { ln(ctx, hx - 60, hy - 70 + i * 28, hx + 4, hy - 42 + i * 20, 34, '#aeb6c4'); ln(ctx, hx - 60, hy - 72 + i * 28, hx + 4, hy - 44 + i * 20, 28, '#eef1f6'); }
    return () => tagNome({ nome: 'Doutora Lia' }, 230, 1290, faixa(k, 0.02, 0.1));
  };
  // no escuro, só a pedra ilumina o rosto da Lia: cada "piscada" falada é uma batida de luz
  const pisca = (t, cena) => { const t1 = palT(cena, /^piscada/i, 0.45), t2 = palT(cena, /^outra/i, 0.52), t3 = palT(cena, /^mesmo/i, 0.6), bat = (d) => (d < 0 ? 0 : Math.exp(-((d - 0.1) ** 2) / 0.008) + Math.exp(-((d - 0.36) ** 2) / 0.02) * 0.8); return t >= t3 ? batida((t - t3) * 0.95 + 0.02) : clamp(bat(t - t1) + bat(t - t2)); };
  CENAS.lbRosto = (t, k, cena) => {
    const p = pisca(t, cena); rt(ctx, 0, 0, W, H, grad(0, H, '#0a1020', '#05070d')); for (let i = 0; i < 12; i++) el(ctx, hashN(i, 4) * W, 380 + hashN(i, 5) * 500, 4, 4, ['rgba(78,211,122,0.5)', 'rgba(255,200,61,0.4)'][i % 2]);
    ctx.save(); ctx.filter = `brightness(${0.42 + p * 0.65})`; gente(400, 1960, 10.5, { ...LIA, dir: 1, incl: 0.16 + k * 0.05, boca: p > 0.3 || k > 0.55 ? 'o' : 'sorri', maoF: { x: 8, y: -50 }, maoT: { x: 2, y: -50 } }); ctx.restore();
    rt(ctx, 0, 1290, W, H, '#0a0f1a'); rt(ctx, 0, 1290, W, 7, mistCor('#1a2a38', '#7fffe0', p)); luz(830, 1180, 720, 'rgba(60,230,200,1)', 0.12 + p * 0.7); pedraPerto(830, 1230, 125, p);
    particulas(26, (i, a, b, c) => { const q = (t * 0.2 + a) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * (0.15 + p * 0.7); el(ctx, 560 + b * 480, 1250 - q * 700, 2 + c * 3, 2 + c * 3, '#9dffe9'); }); ctx.globalAlpha = 1;
  };
  // "Será que ela está viva?": a equipe em volta, só silhueta com a borda acesa, e a câmera chegando na pedra
  CENAS.lbViva = (t, k, cena) => {
    const p = pisca(t, cena), z = 1 + sv(k) * 0.28; rt(ctx, 0, 0, W, H, grad(0, H, '#060b16', '#0a1a22', '#04060c')); ctx.save(); ctx.translate(540, 1080); ctx.scale(z, z); ctx.translate(-540, -1080); luz(540, 1000, 720, 'rgba(50,220,190,1)', 0.2 + p * 0.6);
    [[150, 1], [350, 1], [740, -1], [940, -1]].forEach(([x, d], i) => { const c = ['#1a454c', '#153a44'][i % 2]; ctx.save(); ctx.filter = `brightness(${0.6 + p * 0.9}) saturate(0.6)`; gente(x, 1330, 4.1 + (i % 2) * 0.3, { corpo: c, calca: c, pele: mistCor('#1f484c', '#8ff5e0', p * 0.5), cabelo: '#081418', cabeloLongo: i === 1, dir: d, incl: 0.14, boca: 'o', maoF: { x: d * 16, y: -58 } }); ctx.restore(); });
    pol(ctx, [[250, 1150], [830, 1150], [900, 1230], [180, 1230]], '#0f1c26'); rt(ctx, 180, 1230, 720, 300, '#080d14'); ln(ctx, 250, 1150, 830, 1150, 5, mistCor('#1a3a44', '#9dffe9', p)); pedraPerto(540, 1140, 180 * (1 + p * 0.04), p); ctx.restore();
    return () => { if (k > 0.4) selo('ESTÁ VIVA?', 440, '#7fffe0', 52); };
  };

  // ================================================================== VOO E CONVITE
  // a obra inteira em segundos: os dias passam, o prédio sobe no morro com os colonos em volta e acende ao anoitecer
  CENAS.lbVoo = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.04, 0.62)), noite = k > 0.7; morroLab(t, noite ? 1 : 0); predio(540, 1215, 11.5 + k * 0.8, noite ? 1 : Math.max(0.02, q * 0.98), t, noite);
    if (!noite) { const d = (k / 0.7 * 3) % 1; ctx.save(); ctx.globalAlpha = 0.5 * (0.5 - 0.5 * Math.cos(d * Math.PI * 2)); rt(ctx, 0, 0, W, H, '#1a1440'); ctx.restore(); } else luz(540, 1000, 640, 'rgba(120,210,255,0.6)', 0.6 * faixa(k, 0.7, 0.8));
    [[130, eng(0), 1], [330, eng(2), 1], [760, eng(5), -1], [950, eng(9), -1]].forEach(([x, p, d], i) => {
      const s = 2.5, y = 1360 + (i % 2) * 20, m = { x: x + d * 60, y: y - (i % 2 ? 110 : 190) + Math.sin(t * 5 + i) * 16 };
      if (noite) operario(tags, p, x, y, s, { dir: d, maoF: { x: d * 28, y: -102 + Math.sin(t * 9 + i) * 5 }, maoT: { x: -d * 22, y: -106 } }, t);
      else { operario(tags, p, x, y, s, { dir: d, ...(i % 2 ? { pose: 'agacha', tronco: 0.2 } : {}), mF: m }, t); ferramenta(i % 2 ? 'parafusadeira' : 'chave', m, d > 0 ? 0.4 : Math.PI - 0.4, 2); }
    });
    poeiraNoAr(t, 30); return () => { soltarTags(tags, 1); if (noite) selo('LABORATÓRIO PRONTO!', 440, COR.ok, 38); };
  };
  // as quatro opções, com o desenho real de cada prédio; cada cartão pula quando o nome é falado
  CENAS.lbConvite = (t, k, cena) => {
    ceuMarte(1250, ['#150f30', '#4a2a50', '#a85a50']); estrelas(110, 900); morros(1180, '#5a2c3c', 130, 2); rt(ctx, 0, 1240, W, H, grad(1240, H, '#7a3c30', '#2a1418'));
    [['oficina', 'OFICINA', /^oficina/i], ['cantina', 'CANTINA', /^cantina/i], ['enfermaria', 'ENFERMARIA', /^enferm/i], ['gerador-gelo', 'GERADOR A GELO', /^gerador/i]].forEach(([slug, nome, re], i) => {
      const tp = palT(cena, re, 0.1 + i * 0.08), e = saida(clamp((t - cena.ini) / 0.4 - i * 0.2)), b = t > tp ? Math.exp(-((t - tp - 0.25) ** 2) / 0.05) : 0, o = EP.mundo.obras.find((q) => q.slug === slug), w = o.w * 16, h = o.h * 16, z = Math.min(390 / w, 215 / h);
      ctx.save(); ctx.translate(285 + (i % 2) * 510, 600 + Math.floor(i / 2) * 420); ctx.scale(e * (1 + b * 0.07), e * (1 + b * 0.07)); ar(ctx, -236, -190, 472, 390, 26, '#140f26ee'); ctx.strokeStyle = t > tp ? COR.ouro : COR.borda; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-236, -190, 472, 390, 26); ctx.stroke(); ar(ctx, -216, -170, 432, 288, 16, '#b8653f');
      ctx.save(); ctx.beginPath(); ctx.roundRect(-216, -170, 432, 288, 16); ctx.clip(); ctx.translate(-w / 2 * z, 104 - h * z); ctx.scale(z, z); A.predioNovo(ctx, { ...o, x: 0, y: 0, status: 'concluida' }, 1, true, 12, t); ctx.restore(); texto(nome, 0, 160, 26, '#ffffff', { contorno: false, maxW: 430 }); ctx.restore();
    });
    return () => { selo('QUAL A PRÓXIMA?', 290, COR.ouro, 48); if (t > palT(cena, /^comenta/i, 0.5)) selo('COMENTA AÍ!', 1290, COR.ok, 44); };
  };

  // ================================================================== MONTAGEM: tomadas de cada etapa, cortadas na palavra
  const TOMADAS = {
    abertura: [['lbPedra'], ['lbRebobina', /^mas/i, 0.6]],
    topo: [['lbBaliza'], ['lbDegraus', /^trator/i, 0.4], ['lbCalha', /^calha/i, 0.72]],
    molas: [['lbEco'], ['lbMolas', /^cima/i, 0.36], ['lbLaje', /^laje/i, 0.58], ['lbPeso', /^peso/i, 0.75]],
    arcos: [['lbEngata'], ['lbLevanta', /^colonos/i, 0.4], ['lbPino', /^pino/i, 0.78]],
    vidro: [['lbFiltro'], ['lbVentosa', /^cada/i, 0.3], ['lbAr', /^depois/i, 0.6], ['lbJunta', /^sensor/i, 0.75]],
    dentro: [['lbPolir'], ['lbBancada', /^vira/i, 0.42], ['lbLuvas', /^caixa/i, 0.55]],
    telescopio: [['lbFresta'], ['lbMira', /^ele/i, 0.45], ['lbLente', /^olho/i, 0.74]],
    sopro: [['lbPoeira'], ['lbVento', /^ent[aã]o/i, 0.5]],
    pedra: [['lbLiga'], ['lbPinca', /^doutora/i, 0.16], ['lbRosto', /^uma/i, 0.42], ['lbViva', /^ser[aá]/i, 0.76]],
    voo: [['lbVoo']], convite: [['lbConvite']],
  };
  const PESO = 0.14286;
  OBRAS.laboratorio = { pesos: { topo: PESO, molas: PESO, arcos: PESO, vidro: PESO, dentro: PESO, telescopio: PESO, sopro: PESO }, abertura: [['UM LABORATÓRIO', 66], ['EM MARTE?', 74]], conviteProprio: true, closes: {} };
  let LISTA = [];
  const antes = window.carregarConstrucao;
  window.carregarConstrucao = (info) => {
    const r = antes(info); CAM.zoom = 1; TAGS = [];
    LISTA = OB.etapas.flatMap((e) => { const l = TOMADAS[e.id].map(([tipo, re, f]) => ({ tipo, ini: re ? palT(e, re, f) - 0.12 : e.ini, cena: e })); l.forEach((q, i) => { q.fim = l[i + 1] ? l[i + 1].ini : e.fim; }); return l; });
    return r;
  };
  window.tomadasLab = () => LISTA.map((q) => [q.tipo, +q.ini.toFixed(2), +q.fim.toFixed(2)]);
  const FIM = 0.4;   // os últimos quadros repetem o começo: o vídeo recomeça sem emenda
  function quadroLab(t) {
    if (t > OB.duracao - FIM) t -= OB.duracao - FIM;
    const tm = LISTA.find((q) => t >= q.ini && t < q.fim) || LISTA[LISTA.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; desenharCenaNova(tm, t);
    if (tm.cena.etapa) { const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, 'rgba(12,8,24,0.75)'); g.addColorStop(1, 'rgba(12,8,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400); }
    hud(t, t); textoGrande(t);
  }
  window.desenharConstrucao = quadroLab;
  window.quadroConstrucao = (i, q = 0.92) => { quadroLab(i / EP.fps); return cv.toDataURL('image/jpeg', q); };

  // ================================================================== CAPA: o prédio à noite e a pedra acesa na frente
  const escurece = (y0, h) => { const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(8,5,20,0.85)'); g.addColorStop(1, 'rgba(8,5,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, h); };
  window.desenharCapa = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); morroLab(2, 1); predio(540, 1180, 13, 1, 2.1, true); luz(540, 980, 620, 'rgba(120,210,255,0.6)', 0.5); luz(540, 1500, 620, 'rgba(60,230,200,1)', 0.45); pedraPerto(540, 1550, 215, 0.7); escurece(0, 760);
    texto('A PEDRA TEM', W / 2, 250, 78, '#ffffff', { maxW: W - 80 }); texto('BATIMENTO?!', W / 2, 360, 84, '#7fffe0', { maxW: W - 80 }); selo('COMO SE CONSTRÓI UM LABORATÓRIO', 490, COR.ouro, 28); texto('OPERAÇÃO MARTE ZERO', W / 2, 1790, 32, COR.ouro);
  };
  window.desenharThumb = (t, p, l, y0) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); morroLab(2, 1); predio(690, y0 + 560, 9, 1, 2.1, true); luz(230, y0 + 440, 420, 'rgba(60,230,200,1)', 0.4); pedraPerto(215, y0 + 490, 150, 0.7); escurece(y0, 260);
    texto('A PEDRA TEM BATIMENTO?!', W / 2, y0 + 70, 44, '#7fffe0', { maxW: W - 60 }); texto('LABORATÓRIO EM MARTE', W / 2, y0 + 136, 32, '#ffd04a');
  };
})();
