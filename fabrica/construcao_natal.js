// Operação Marte Zero · ESPECIAL DE NATAL (25/12/2026), vídeo extra fora da história.
// Formato tirado dos virais de Natal do mês ("viram uma luz estranha no céu" + "sem X, improvisaram Y"), roteiro revisado com
// o GPT. Nada da Terra: a árvore fica NA PRAÇA (pedido do dono) e é de sobras de aço das obras, o pisca-pisca é de LED de
// cultivo, os enfeites são bolinhas de hematita e a estrela é vidro de areia marciana. A luz azul é a Terra, que de Marte só aparece perto do sol, logo depois do pôr do sol.
// Arte nova (KIT_NOVO do cenas_novas.js), HUD próprio "lista do Natal", legenda do construcao.js. Nenhuma cena repete outra.
(() => {
  const { A, hashN, rob, el, rt, ar, ln, pol, grad, faixa, luz, roupa, LIA, VEGA, selo, mistCor, ceuMarte, morros, salaNova, particulas, operario,
    soltarTags, equipe, ferramenta, chaoMarte, CHAO, horizonteColonia, poeiraNoAr, estrelas, gente, CENAS } = KIT_NOVO;
  const sv = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const de = (cargo, i = 0) => equipe([cargo], 1, i)[0];
  const palT = (cena, re, f) => { const w = (cena.palavras || []).find((q) => re.test(q.p)); return w ? w.i : lerp(cena.ini, cena.fim, f); };
  const AZ = '#9fd6ff', VERM = '#ff4a5a', AZUL = '#4a8cff', VERDE = '#5fd36a';
  const NOVO = (i) => (OB.convidados || [])[i] || de('engenharia', i);

  // ---------------------------------------------------------------- peças comuns
  /** Céu do fim de tarde marciano: caramelo em cima, halo azulado em volta do sol que se pôs (claro = 0..1). */
  function ceuTarde(hz, sx, claro = 1, poeira = 0) {
    rt(ctx, 0, 0, W, hz, grad(0, hz, mistCor('#120c22', '#2a1c2a', claro), mistCor('#2a1830', '#6a4450', claro), mistCor('#3a2430', '#b07e62', claro)));
    const g = ctx.createRadialGradient(sx, hz, 10, sx, hz, 520);
    g.addColorStop(0, `rgba(170,215,255,${0.75 * claro})`); g.addColorStop(0.35, `rgba(90,140,200,${0.35 * claro})`); g.addColorStop(1, 'rgba(90,140,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
    if (poeira > 0) rt(ctx, 0, 0, W, hz, `rgba(190,120,80,${0.55 * poeira})`);
  }
  /** A luz azul (a Terra vista de Marte): ponto branco-azulado que pulsa de leve; a = 0..1. */
  function terraPonto(x, y, r, t, a = 1) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    luz(x, y, r * 9, 'rgba(140,200,255,1)', 0.55 + Math.sin(t * 2.4) * 0.12); luz(x, y, r * 3, 'rgba(220,240,255,1)', 0.9);
    el(ctx, x, y, r, r, '#eef8ff');
    ln(ctx, x - r * 4, y, x + r * 4, y, 1.6, 'rgba(220,240,255,0.55)'); ln(ctx, x, y - r * 4, x, y + r * 4, 1.6, 'rgba(220,240,255,0.55)');
    ctx.restore();
  }
  /** Estrela de vidro (5 pontas, um pouco torta). quente = 0..1 (laranja derretido → vidro claro). */
  function estrelaVidro(x, y, r, rot, t, quente = 0, brilho = 1) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * (0.42 + (i === 3 ? 0.08 : 0)) : r * (i === 4 ? 0.86 : 1); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    if (brilho > 0) luz(x, y, r * 3.2, quente > 0.3 ? 'rgba(255,150,60,1)' : 'rgba(190,230,255,1)', 0.6 * brilho + Math.sin(t * 3) * 0.1 * brilho);
    pol(ctx, pts, mistCor('#cfeaff', '#ff8a2a', quente)); ctx.strokeStyle = mistCor('#7fb4d8', '#ffd27a', quente); ctx.lineWidth = r * 0.06; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    pol(ctx, [[x - r * 0.1, y - r * 0.7], [x + r * 0.05, y - r * 0.2], [x - r * 0.25, y - r * 0.05]], `rgba(255,255,255,${0.55 - quente * 0.4})`);
    if (quente < 0.2) particulas(4, (i, a, b) => { const q = (t * 0.7 + a) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * brilho; el(ctx, x + (b - 0.5) * r * 2, y + (a - 0.5) * r * 2, 3, 3, '#ffffff'); });
    ctx.globalAlpha = 1;
  }
  /** Bolinha de hematita pendurada por um fio (x, y = ponta do fio em cima): ferro escuro e polido, com brilho de metal. */
  function bolaHematita(x, y, s, bal = 0, t = 0) {
    const fy = y + 20 * s, mx = x + Math.sin(bal) * 3 * s, r = 8 * s;
    ln(ctx, x, y, mx, fy, 1.1 * s, 'rgba(220,220,230,0.75)');
    const g = ctx.createRadialGradient(mx - r * 0.35, fy + r - r * 0.4, r * 0.1, mx, fy + r, r);
    g.addColorStop(0, '#d9dde6'); g.addColorStop(0.35, '#6a6e7a'); g.addColorStop(1, '#22232a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, fy + r, r, 0, 7); ctx.fill();
    el(ctx, mx - r * 0.35, fy + r * 0.6, r * 0.22, r * 0.16, 'rgba(255,255,255,0.85)');
    el(ctx, mx + r * 0.3, fy + r * 1.45, r * 0.3, r * 0.1, 'rgba(160,60,40,0.35)');   // um restinho de poeira vermelha
  }
  /** Viga I de a até b (largura w): alma escura, mesas claras, cor de sobra de obra. */
  function vigaI(x1, y1, x2, y2, w, cor) {
    ln(ctx, x1, y1, x2, y2, w, mistCor(cor, '#1b1530', 0.45)); ln(ctx, x1, y1, x2, y2, w * 0.72, cor);
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * w * 0.22, ny = Math.cos(a) * w * 0.22;
    ln(ctx, x1 + nx, y1 + ny, x2 + nx, y2 + ny, w * 0.12, 'rgba(0,0,0,0.35)'); ln(ctx, x1 - nx, y1 - ny, x2 - nx, y2 - ny, w * 0.1, 'rgba(255,255,255,0.35)');
  }
  /** Uma camada da árvore: chapa de aço recortada em galhos (borda de baixo em dentes), dobrada em cone.
   * Pontas de cima em (x, yT) com meia-largura wT; embaixo meia-largura wB em yB. Devolve as pontas dos dentes. */
  function camada(x, yT, wT, yB, wB, s, tom, t) {
    const n = Math.max(5, Math.round(wB / (18 * s))), dente = 26 * s, pontas = [];
    const borda = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, px = x - wB + 2 * wB * f, cur = Math.sin(f * Math.PI) * 10 * s;   // a borda curva um pouco (é um cone)
      borda.push([px, yB + cur]);
      if (i < n) { const mx = x - wB + 2 * wB * (f + 0.5 / n); borda.push([mx + (f - 0.5) * 6 * s, yB + cur + dente]); pontas.push([mx, yB + cur + dente]); }
    }
    const forma = [[x - wT, yT], [x + wT, yT], ...borda.slice().reverse()];
    // chapa: escovado, claro na esquerda (o sol) e escuro na direita
    const g = ctx.createLinearGradient(x - wB, 0, x + wB, 0);
    g.addColorStop(0, mistCor(tom, '#ffffff', 0.45)); g.addColorStop(0.35, mistCor(tom, '#ffffff', 0.12)); g.addColorStop(0.7, tom); g.addColorStop(1, mistCor(tom, '#0c0a14', 0.55));
    pol(ctx, forma, g);
    ctx.save(); ctx.beginPath(); forma.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
    // dobras: do topo até cada dente, uma linha clara e outra escura (o "galho" recortado e dobrado)
    pontas.forEach(([px, py], i) => {
      const ax = lerp(x - wT, x + wT, i / Math.max(1, pontas.length - 1));
      ln(ctx, ax, yT, px, py, 2.2 * s, 'rgba(255,255,255,0.28)'); ln(ctx, ax + 3 * s, yT, px + 3 * s, py, 2 * s, 'rgba(0,0,0,0.22)');
    });
    for (let k = 1; k <= 3; k++) { const yy = lerp(yT, yB, k / 4), ww = lerp(wT, wB, k / 4); ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.quadraticCurveTo(x, yy + 8 * s, x + ww, yy); ctx.stroke(); }
    const brilho = 0.5 + 0.5 * Math.sin(t * 0.8 + yT * 0.01);   // reflexo que passa devagar
    const gb = ctx.createLinearGradient(x - wB, yT, x + wB, yB); gb.addColorStop(Math.max(0, brilho - 0.08), 'rgba(255,255,255,0)'); gb.addColorStop(brilho, 'rgba(255,255,255,0.22)'); gb.addColorStop(Math.min(1, brilho + 0.08), 'rgba(255,255,255,0)');
    ctx.fillStyle = gb; ctx.fillRect(x - wB, yT, 2 * wB, yB - yT + dente + 20 * s);
    ctx.restore();
    ctx.strokeStyle = mistCor(tom, '#0c0a14', 0.6); ctx.lineWidth = 1.6 * s; ctx.beginPath(); forma.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    // cordão de solda e rebites no topo da camada
    ln(ctx, x - wT, yT + 2 * s, x + wT, yT + 2 * s, 3 * s, 'rgba(255,240,210,0.5)');
    for (let i = 0; i < 4; i++) el(ctx, lerp(x - wT * 0.8, x + wT * 0.8, i / 3), yT + 7 * s, 1.8 * s, 1.8 * s, 'rgba(30,30,40,0.6)');
    return pontas;
  }
  const TONS = ['#6f7c89', '#7b8793', '#6a7784', '#778490', '#6d7a86', '#798692'];   // aço escovado, cada chapa de uma sobra
  /**
   * A árvore de chapas de aço da praça (pés no chão em x, y; escala s): tronco de viga, seis camadas recortadas em galhos,
   * uma em cima da outra, do jeito de um pinheiro de verdade. o.monta 0..1 (camadas de baixo para cima), o.leds 0..1,
   * o.bolas (quantas), o.estrela (null = sem; {rot, brilho}), o.solda (camada sendo soldada, ou -1). Devolve o topo.
   */
  function arvore(x, y, s, t, o = {}) {
    const monta = o.monta ?? 1, nC = 6, alt = 360 * s;
    // pedestal de blocos de regolito e o tronco (viga curta)
    for (let i = 0; i < 3; i++) { ar(ctx, x - 80 * s + i * 54 * s, y - 22 * s, 52 * s, 22 * s, 3 * s, i % 2 ? '#9a5a3c' : '#a8664a'); rt(ctx, x - 80 * s + i * 54 * s, y - 22 * s, 52 * s, 4 * s, 'rgba(255,255,255,0.18)'); }
    vigaI(x, y - 20 * s, x, y - 70 * s, 22 * s, '#6d7587');
    const topo = { x, y: y - alt }, pts = [], linhasLed = [];
    const camadas = [];
    for (let j = 0; j < nC; j++) {   // j = 0 é a de baixo
      const f0 = j / nC, f1 = (j + 1) / nC;
      const yB = y - 60 * s - f0 * (alt - 90 * s), yT = y - 60 * s - f1 * (alt - 90 * s) - 34 * s;
      const wB = (112 - j * 16) * s, wT = j === nC - 1 ? 2 * s : (112 - (j + 1) * 16) * s * 0.42;
      camadas.push({ yB, yT, wB, wT });
    }
    // desenha de baixo para cima: a de cima cobre o topo da de baixo
    camadas.forEach((c, j) => {
      const q = faixa(monta, 0.04 + j * 0.15, 0.17 + j * 0.15); if (q <= 0) return;
      const desce = (1 - sv(q)) * 160 * s;   // a camada desce no lugar (o robô põe)
      ctx.save(); ctx.globalAlpha = Math.min(1, q * 3);
      const p = camada(x, c.yT - desce, c.wT, c.yB - desce, c.wB, s, TONS[j], t);
      ctx.restore();
      if (q >= 1) { pts.push(p); linhasLed.push(c); }
      if (o.solda === j && q >= 1) {
        const sx = x + (Math.sin(t * 1.3) > 0 ? 1 : -1) * c.wT * 0.8, sy = c.yT + 4 * s;
        luz(sx, sy, 70 * s, 'rgba(200,230,255,1)', 0.8 + Math.sin(t * 40) * 0.2); el(ctx, sx, sy, 4 * s, 4 * s, '#ffffff');
        particulas(10, (i, a, b) => { const qq = (t * 2.2 + a) % 1; ctx.globalAlpha = 1 - qq; el(ctx, sx + (b - 0.5) * 60 * s * qq, sy + qq * qq * 90 * s, 2 * s, 2 * s, '#ffd27a'); });
        ctx.globalAlpha = 1;
      }
    });
    // pisca-pisca: um fio em curva caída em cada camada, com os LEDs de cultivo
    const leds = [];
    linhasLed.forEach((c) => {
      const yy = lerp(c.yT, c.yB, 0.62), ww = lerp(c.wT, c.wB, 0.62) * 0.96;
      ctx.strokeStyle = 'rgba(20,20,30,0.7)'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.quadraticCurveTo(x, yy + 34 * s, x + ww, yy); ctx.stroke();
      for (let i = 0; i <= 8; i++) { const f = i / 8, bx = lerp(x - ww, x + ww, f), by = yy + 4 * f * (1 - f) * 17 * s; leds.push([bx, by]); }
    });
    const acesos = Math.floor((o.leds || 0) * leds.length + 0.001);
    leds.forEach(([px, py], i) => {
      if (i < acesos) { const pisca = 0.6 + 0.4 * Math.sin(t * 5 + i * 1.7); luz(px, py, 20 * s, i % 2 ? 'rgba(90,150,255,1)' : 'rgba(255,80,90,1)', 0.5 * pisca); el(ctx, px, py, 3.4 * s, 3.4 * s, mistCor(i % 2 ? AZUL : VERM, '#ffffff', 0.4)); }
      else el(ctx, px, py, 2.4 * s, 2.4 * s, '#2a2d36');
    });
    // bolinhas de hematita penduradas nas pontas dos galhos
    for (let i = 0; i < (o.bolas || 0) && pts.length; i++) {
      const fila = pts[i % pts.length], [px, py] = fila[(Math.floor(i / pts.length) * 3 + 1 + i) % fila.length];
      bolaHematita(px, py - 2 * s, s * 0.85, t * 1.3 + i, t);
    }
    if (o.estrela) estrelaVidro(topo.x + 4 * s, topo.y - 6 * s, 30 * s, o.estrela.rot ?? 0.18, t, 0, o.estrela.brilho ?? 1);
    return topo;
  }
  /**
   * A Praça da Colônia no chão (a mesma do mapa, pracaNova: lajotas cor de areia, dois bancos, postes, canteiros e o
   * mastro com a bandeira azul). hz = horizonte; o.tarde 0..1 (dia → fim de tarde); o.terra = brilho do ponto azul.
   */
  function pracaChao(t, hz, o = {}) {
    const tarde = o.tarde ?? 0;
    if (tarde > 0) ceuTarde(hz, 700, 1 - tarde * 0.55); else ceuMarte(hz, ['#a86048', '#dc9a6c', '#f8d6ae']);
    if (tarde > 0.3) estrelas(Math.round(110 * tarde), hz - 120);
    if (o.terra) terraPonto(o.tx ?? 760, o.ty ?? hz - 330, 8, t, o.terra);
    morros(hz - 10, mistCor('#b06040', '#1e1014', tarde), 50, 3);
    // a colônia em volta: domos das casas e o Módulo de Comando ao fundo
    const cs = mistCor('#9a5438', '#140a0c', tarde);
    for (const [xx, r] of [[90, 70], [250, 52], [830, 80], [1000, 56]]) { ctx.fillStyle = cs; ctx.beginPath(); ctx.ellipse(xx, hz, r, r * 0.8, 0, Math.PI, 0); ctx.fill(); if (tarde > 0.3) el(ctx, xx, hz - r * 0.4, 6, 6, '#ffd98a'); }
    rt(ctx, 430, hz - 90, 220, 90, cs); rt(ctx, 500, hz - 130, 80, 40, cs); if (tarde > 0.3) for (let i = 0; i < 4; i++) rt(ctx, 450 + i * 52, hz - 60, 24, 16, '#ffd98a');
    // piso de lajotas em perspectiva (as três cores do mapa)
    rt(ctx, 0, hz, W, H - hz, mistCor('#c99877', '#3a2420', tarde * 0.8));
    for (let r = 0; r < 14; r++) {
      const ya = hz + (r * r) * 5.5, yb = hz + ((r + 1) * (r + 1)) * 5.5; if (ya > H) break;
      const n = 6 + r;
      for (let c = -n; c <= n; c++) {
        const hh = hashN(c + 50, r + 7), cor = hh < 0.33 ? '#c99877' : hh < 0.66 ? '#d3a382' : '#bf8d6c';
        const xa = W / 2 + (c / n) * (W * 0.55 + r * 70), xb = W / 2 + ((c + 1) / n) * (W * 0.55 + r * 70);
        const xc = W / 2 + ((c + 1) / (n)) * (W * 0.55 + (r + 1) * 70), xd = W / 2 + (c / n) * (W * 0.55 + (r + 1) * 70);
        pol(ctx, [[xa + 1, ya + 1], [xb - 1, ya + 1], [xc - 1, yb - 1], [xd + 1, yb - 1]], mistCor(cor, '#2a1a18', tarde * 0.75));
      }
    }
    // canteiros, bancos, postes e o mastro com a bandeira (como no mapa)
    for (const [xx, yy] of [[130, hz + 80], [950, hz + 80]]) { el(ctx, xx, yy, 70, 22, '#7a5236'); for (let i = 0; i < 5; i++) el(ctx, xx - 44 + i * 22, yy - 10, 14, 10, i % 2 ? '#5fb84a' : '#79c05a'); }
    for (const [xx, yy, sc] of [[150, hz + 360, 1.3], [930, hz + 360, 1.3]]) { ar(ctx, xx - 90 * sc, yy - 30 * sc, 180 * sc, 22 * sc, 6, '#8a6a4e'); rt(ctx, xx - 80 * sc, yy - 8 * sc, 10 * sc, 30 * sc, '#3a3f4b'); rt(ctx, xx + 70 * sc, yy - 8 * sc, 10 * sc, 30 * sc, '#3a3f4b'); }
    for (const xx of [60, 1020]) { ln(ctx, xx, hz + 300, xx, hz - 120, 8, '#5d6575'); el(ctx, xx, hz - 128, 16, 12, '#fff4cf'); luz(xx, hz - 120, 180, 'rgba(255,230,170,1)', 0.25 + tarde * 0.5); }
    if (!o.semMastro) {
      const mx = 820, my = hz + 40;
      ln(ctx, mx, my, mx, my - 340, 6, '#aeb4c0');
      ctx.fillStyle = '#1f4f7a'; ctx.beginPath(); ctx.moveTo(mx, my - 340);
      for (let i = 0; i <= 12; i++) ctx.lineTo(mx + i * 11, my - 340 + Math.sin(t * 4 + i * 0.6) * 6);
      for (let i = 12; i >= 0; i--) ctx.lineTo(mx + i * 11, my - 270 + Math.sin(t * 4 + i * 0.6) * 6);
      ctx.closePath(); ctx.fill(); el(ctx, mx + 60, my - 305 + Math.sin(t * 4 + 3) * 6, 14, 14, '#3fa36b');
    }
  }
  /** Cantina por dentro, à noite: parede clara, janela com o céu de fora, a árvore num canto. */
  function cantina(t, o = {}) {
    salaNova({ parede: '#e9e2d6', parede2: '#b8ad9c', faixa: '#c85a3a', janela: null, piso: '#7a6a5a' });
    const jx = 330, jy = 470, jw = 420, jh = 300;   // janela grande com o céu de fora
    ar(ctx, jx - 16, jy - 16, jw + 32, jh + 32, 40, '#7d8597'); ar(ctx, jx - 8, jy - 8, jw + 16, jh + 16, 34, '#3a3f4b');
    ctx.save(); ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, 28); ctx.clip();
    const sol = o.sol ?? 0.5, hz = jy + jh * 0.72;
    rt(ctx, jx, jy, jw, jh, grad(jy, hz, mistCor('#150e26', '#7a5048', sol), mistCor('#2a1830', '#d8a070', sol)));
    if (sol > 0.05) { luz(jx + jw * 0.62, hz - sol * 90, 160, 'rgba(180,220,255,1)', 0.6 * sol); el(ctx, jx + jw * 0.62, hz - sol * 90, 14, 14, '#f4fbff'); }
    if (o.poeira) { rt(ctx, jx, jy, jw, jh, `rgba(200,130,80,${0.55 * o.poeira})`); }
    if (o.terra) terraPonto(jx + jw * 0.55, hz - 70, 5, t, o.terra);
    morros(hz, '#2a1418', 26, 1.4); rt(ctx, jx, hz, jw, jh, '#1a0e10');
    ctx.restore();
    pol(ctx, [[jx + 40, jy], [jx + 120, jy], [jx + 30, jy + jh], [jx - 50, jy + jh]], 'rgba(255,255,255,0.08)');
  }
  const capaceteDe = (p, extra = {}) => ({ ...roupa(p.seed), capacete: true, ...extra });

  // ================================================================== ABERTURA
  // "No Natal, assim que o sol se pôs, uma luz azul apareceu no céu de Marte": já no 1º quadro, o céu do fim de tarde e
  // três colonos de capacete, de costas, apontando para o ponto azul baixo no horizonte; a colônia em silhueta
  CENAS.ntHook = (t, k) => {
    const tags = [], hz = 1150, a = de('guarda', 0), b = de('ciencia', 1), c = de('cozinha', 2);
    ceuTarde(hz, 620, 1 - k * 0.3); estrelas(36, 600);
    terraPonto(640, 880, 7, t, 1);
    morros(hz, '#2a1418', 60, 2.2); horizonteColonia(hz + 6, t);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#3a1e1a', '#0c0606')); chaoMarte(hz + 10, 5, false);
    operario(tags, a, 230, 1990, 3.7, { dir: 1, mF: { x: 470, y: 1250 } }, t);
    operario(tags, b, 560, 2040, 3.9, { dir: 1 }, t);
    operario(tags, c, 870, 1980, 3.6, { dir: -1, mF: { x: 700, y: 1260 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.25, 0.4)); selo('NATAL EM MARTE', 420, COR.ouro, 44); };
  };
  // "E ninguém sabia o que era": a câmera do capacete dá zoom no ponto; mira do visor e "OBJETO NÃO IDENTIFICADO"
  CENAS.ntHookZoom = (t, k) => {
    const z = 1 + sv(k) * 0.6, cx = 540, cy = 860;
    rt(ctx, 0, 0, W, H, grad(0, H, '#120c22', '#2a1830', '#4a2c36'));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
    estrelas(60, H); terraPonto(cx, cy, 9, t, 1); ctx.restore();
    ctx.strokeStyle = 'rgba(140,255,200,0.8)'; ctx.lineWidth = 4;
    const r = 120 - sv(k) * 30; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(cx + sx * r, cy + sy * (r - 40)); ctx.lineTo(cx + sx * r, cy + sy * r); ctx.lineTo(cx + sx * (r - 40), cy + sy * r); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(200,210,230,0.35)'; ctx.lineWidth = 70; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * 0.62, H * 0.56, 0, 0, 7); ctx.stroke();   // borda do visor
    return () => { if (Math.floor(t * 2.5) % 2) selo('OBJETO NÃO IDENTIFICADO', 420, '#8cffc8', 40); texto('?', cx + 170, cy - 120, 90, '#ffffff'); };
  };

  // ================================================================== O PROBLEMA
  // "Sem pinheiro, sem neve, sem loja": três cartões; cada um ganha um X vermelho carimbado na hora da palavra
  CENAS.ntSemTerra = (t, k, c) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#2a1a3a'));
    const itens = [['PINHEIRO', /^pinheiro/i], ['NEVE', /^neve/i], ['LOJA', /^loja/i]];
    itens.forEach(([nome, re], i) => {
      const y = 560 + i * 250, tX = palT(c, re, 0.4 + i * 0.1), x = sv(clamp((t - tX) / 0.25));
      ar(ctx, 180, y, 720, 190, 26, '#1e1838'); ar(ctx, 180, y, 18, 190, 9, i === 0 ? '#3fa34a' : i === 1 ? '#dff2ff' : COR.ouro);
      // ícones desenhados (sem foto): cone verde, floco, sacola
      const ix = 300, iy = y + 95;
      if (i === 0) { pol(ctx, [[ix, iy - 60], [ix - 45, iy + 40], [ix + 45, iy + 40]], '#3fa34a'); rt(ctx, ix - 8, iy + 40, 16, 22, '#7a4a2a'); }
      if (i === 1) for (let r = 0; r < 3; r++) { const a = r * Math.PI / 3; ln(ctx, ix - Math.cos(a) * 50, iy - Math.sin(a) * 50, ix + Math.cos(a) * 50, iy + Math.sin(a) * 50, 8, '#dff2ff'); }
      if (i === 2) { ar(ctx, ix - 42, iy - 30, 84, 80, 8, COR.ouro); ctx.strokeStyle = COR.ouro; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(ix, iy - 30, 24, Math.PI, 0); ctx.stroke(); }
      texto(nome, 620, y + 98, 64, '#ffffff', { contorno: false });
      if (x > 0) { ctx.save(); ctx.translate(540, y + 95); ctx.scale(1.6 - 0.6 * x, 1.6 - 0.6 * x); ctx.globalAlpha = x; ln(ctx, -330, -70, 330, 70, 22, VERM); ln(ctx, -330, 70, 330, -70, 22, VERM); ctx.restore(); }
    });
    return () => selo('SEM NADA DA TERRA', 420, VERM, 44);
  };
  // "E aqui é verão, igual no Brasil... só que a cinco graus negativos": um colono de bermuda imaginária? Não: o termômetro
  // da porta da colônia marca VERÃO e desce até -5 °C, com a poeira da tempestade batendo no vidro
  CENAS.ntVerao = (t, k, c) => {
    const tN = palT(c, /^s[óo]$/i, 0.6), cai = sv(clamp((t - tN) / 0.9));
    rt(ctx, 0, 0, W, H, grad(0, H, '#c87a4a', '#8a4a2e'));
    particulas(160, (i, a, b, cc) => { const x = ((a * W + t * (260 + cc * 300)) % (W + 60)) - 30, y = b * H; ctx.globalAlpha = 0.25 + cc * 0.35; ln(ctx, x, y, x - 30 - cc * 40, y + 4, 2 + cc * 3, '#f0c090'); });
    ctx.globalAlpha = 1;
    ar(ctx, 330, 470, 420, 980, 60, '#2a3140'); ar(ctx, 350, 490, 380, 940, 50, '#e8ebf1');
    texto('VERÃO', 540, 580, 58, '#e2603b', { contorno: false });
    const temp = Math.round(lerp(31, -5, cai)), nivel = lerp(0.82, 0.38, cai);
    ar(ctx, 505, 660, 70, 600, 35, '#c3c9d4'); el(ctx, 540, 1290, 70, 70, '#e2463b');
    ar(ctx, 520, 680 + 560 * (1 - nivel), 40, 560 * nivel + 40, 20, '#e2463b');
    for (let i = 0; i <= 8; i++) ln(ctx, 590, 700 + i * 65, 620, 700 + i * 65, 4, '#5d6575');
    return () => { texto(`${temp} °C`, 540, 1660, 104, cai > 0.5 ? AZ : COR.ouro); if (cai < 0.4) selo('NO BRASIL', 380, '#ffffff', 40); else selo('EM MARTE', 380, AZ, 40); };
  };

  // ================================================================== 1 · A ÁRVORE (na praça)
  // "A árvore foi montada no meio da praça": o mapa de verdade da colônia, de cima; a câmera desce até a Praça da Colônia
  // e, ao lado do mastro da bandeira, a árvore de aço vai subindo
  CENAS.ntPracaMapa = (t, k) => {
    const p = EP.mundo.praca || { x: 3, y: 1, w: 5, h: 3 }, cx = (p.x + p.w / 2) * CASA, cy = (p.y + p.h / 2) * CASA;
    const z = lerp(2.6, 7.5, sv(faixa(k, 0, 0.8))), tx = Math.round(W / 2 - cx * z), ty = Math.round(H * 0.5 - cy * z);
    rt(ctx, 0, 0, W, H, '#a94f33');
    ctx.setTransform(z, 0, 0, z, tx, ty);
    const view = { x0: Math.floor(-tx / z / CASA), x1: Math.ceil((W - tx) / z / CASA), y0: Math.floor(-ty / z / CASA), y1: Math.ceil((H - ty) / z / CASA) };
    window.desenharMapaEp(t, { x: cx, y: cy, z }, view, true, tx, ty);
    ctx.setTransform(z, 0, 0, z, tx, ty);
    const ax = p.x * CASA + p.w * CASA * 0.3, ay = (p.y + p.h) * CASA - 10;
    arvore(ax, ay, 0.085, t, { monta: sv(faixa(k, 0.15, 0.95)) });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return () => { if (k > 0.5) { const sx = tx + ax * z, sy = ty + (ay - 32) * z; ctx.strokeStyle = COR.ouro; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sx, sy, 150, 0, 7); ctx.stroke(); } selo('PRAÇA DA COLÔNIA', 420, COR.ouro, 40); };
  };
  // "Os robôs da oficina levantam as vigas, e a turma solda uma por uma": no chão da praça, o robô Tatu chega com a viga na
  // caçamba e a ergue; um colono na escadinha segura e o outro, com o maçarico, solda a junta; os andares vão fechando
  CENAS.ntVigas = (t, k) => {
    const tags = [], hz = 1000, a = de('engenharia', 0), b = de('robotica', 1), c = de('energia', 2);
    pracaChao(t, hz, {});
    const ax = 470, ay = 1640, s = 3.3, monta = lerp(0.1, 1, sv(faixa(k, 0, 0.92))), feita = Math.min(5, Math.floor((monta - 0.17) / 0.15));
    const topo = arvore(ax, ay, s, t, { monta, solda: feita });
    // o robô Tatu traz a próxima chapa, já recortada em galhos, erguida no braço
    const rx = lerp(1180, 900, sv(faixa(k, 0, 0.25)));
    rob(rx, 1720, 1.2, -1, { trabalhando: true }, t, 'tatu');
    if (k < 0.85) { const vy = 1330 + Math.sin(t * 2) * 10; ln(ctx, rx - 40, 1600, rx - 120, vy + 40, 8, '#3a3f4b'); ctx.save(); ctx.globalAlpha = 0.95; camada(rx - 150, vy - 40, 20, vy + 40, 110, 1, '#8b97a3', t); ctx.restore(); }
    // quem solda: na escadinha, maçarico na mão, na emenda da camada que acabou de descer
    const c2 = Math.max(0, feita), yS = ay - 60 * s - ((c2 + 1) / 6) * (330 * s - 90 * s) - 30 * s;
    rt(ctx, 700, 1240, 12, 400, '#8e96a6'); rt(ctx, 800, 1240, 12, 400, '#8e96a6'); for (let i = 0; i < 6; i++) rt(ctx, 700, 1280 + i * 64, 112, 10, '#aeb4c0');
    const m = { x: ax + 70, y: Math.max(yS, 1000) };
    operario(tags, a, 755, Math.max(1290, m.y + 260), 3, { dir: -1, mF: { x: m.x, y: m.y }, mT: { x: m.x + 30, y: m.y + 20 } }, t);
    ferramenta('macarico', m, Math.PI + 0.2, 3);
    operario(tags, b, 200, 1700, 3.1, { dir: 1, mF: { x: 300, y: 1540 } }, t);
    ferramenta('controle', { x: 300, y: 1540 }, 0, 3);
    operario(tags, c, 110, 1860, 2.8, { dir: 1, pose: 'agacha', mF: { x: 220, y: 1790 } }, t);
    void topo;
    return () => soltarTags(tags, faixa(k, 0.05, 0.15));
  };

  // ================================================================== 2 · O PISCA-PISCA
  // "LEDs de cultivo, vermelhos e azuis, ligados na bateria da Fazenda Solar": na praça, o cabo sai da caixa da bateria
  // ao pé do poste; o colono encaixa o plugue e os LEDs acendem de baixo para cima, andar por andar
  CENAS.ntLuzes = (t, k, c) => {
    const tags = [], p = de('energia', 0), tB = palT(c, /^bateria/i, 0.65), liga = sv(clamp((t - tB) / 2.2)), hz = 1000;
    pracaChao(t, hz, { tarde: 0.25 });
    arvore(600, 1640, 3.4, t, { monta: 1, leds: liga });
    ar(ctx, 70, 1370, 230, 250, 18, '#2a3140'); ar(ctx, 86, 1386, 198, 70, 10, '#16304a');
    for (let i = 0; i < 5; i++) rt(ctx, 100 + i * 36, 1400, 26, 42, i < 4 ? '#4ed37a' : '#2a5a3a');
    texto('FAZENDA SOLAR', 185, 1490, 20, '#ffd27a', { contorno: false }); el(ctx, 270, 1560, 16, 16, liga > 0 ? '#4ed37a' : '#e04f5f');
    ctx.strokeStyle = '#1b1530'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(600, 1620); ctx.quadraticCurveTo(450, 1700, 300, 1560); ctx.stroke();
    const plug = liga > 0 ? { x: 290, y: 1560 } : { x: lerp(380, 300, sv(faixa(k, 0.1, 0.5))), y: 1520 };
    operario(tags, p, 430, 1700, 3, { dir: -1, pose: 'agacha', tronco: 0.25, mF: { x: plug.x + 10, y: plug.y }, mT: { x: plug.x + 30, y: plug.y + 10 } }, t);
    ar(ctx, plug.x - 6, plug.y - 14, 34, 28, 6, '#e8ebf1');
    if (liga > 0 && liga < 0.15) luz(plug.x, plug.y, 120, 'rgba(255,240,180,1)', 0.8);
    return () => soltarTags(tags, faixa(k, 0.05, 0.15));
  };

  // ================================================================== 3 · OS ENFEITES
  // "bolinhas de hematita, pedrinhas de ferro que a gente cata no chão de Marte": perto, no chão vermelho, as bolinhas
  // escuras e redondas espalhadas; o colono agachado cata uma por uma e põe no pote
  CENAS.ntCata = (t, k) => {
    const tags = [], p = de('geologia', 0), hz = 760;
    ceuMarte(hz, ['#a86048', '#dc9a6c', '#f8d6ae']); morros(hz, '#9a5438', 60, 4);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#c8764a', '#8a3e22')); chaoMarte(hz + 10, 13, false);
    const n = 9, pegas = Math.floor(sv(faixa(k, 0.1, 0.9)) * n);
    for (let i = pegas; i < n; i++) { const x = 160 + (i * 97) % 760, y = 1250 + ((i * 53) % 4) * 110; el(ctx, x + 10, y + 26, 30, 8, 'rgba(0,0,0,0.25)'); const g = ctx.createRadialGradient(x - 8, y - 8, 2, x, y, 26); g.addColorStop(0, '#c8ccd6'); g.addColorStop(0.4, '#5a5e6a'); g.addColorStop(1, '#22232a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); }
    const alvo = { x: 160 + (pegas * 97) % 760, y: 1250 + ((pegas * 53) % 4) * 110 };
    // pote de vidro com as que já foram catadas
    ar(ctx, 790, 1560, 170, 200, 26, 'rgba(220,240,255,0.35)'); rt(ctx, 800, 1545, 150, 22, '#8e96a6');
    for (let i = 0; i < pegas; i++) el(ctx, 830 + (i % 3) * 45, 1730 - Math.floor(i / 3) * 42, 20, 20, '#3a3c44');
    operario(tags, p, Math.min(700, alvo.x + 140), 1780, 3.6, { dir: -1, pose: 'agacha', tronco: 0.4, mF: { x: alvo.x + 10, y: alvo.y - 10 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); selo('HEMATITA: FERRO DE MARTE', 420, '#c8ccd6', 38); };
  };
  // na praça, as bolinhas vão para a árvore: penduradas nas vigas, uma por uma
  CENAS.ntPendura = (t, k) => {
    const tags = [], p = de('cozinha', 0), n = Math.floor(sv(faixa(k, 0.05, 0.9)) * 12), hz = 1000;
    pracaChao(t, hz, { tarde: 0.35 });
    const topo = arvore(600, 1640, 3.4, t, { monta: 1, leds: 1, bolas: n });
    operario(tags, p, 300, 1700, 3.1, { dir: 1, mF: { x: 460, y: topo.y + 400 + (n % 4) * 60 + Math.sin(t * 3) * 8 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); texto(`${n}/12`, 940, 560, 64, '#c8ccd6'); };
  };
  // "Mas o enfeite mais importante ainda não estava pronto": tudo escurece, um foco só no topo vazio da árvore
  CENAS.ntTopoVazio = (t, k) => {
    rt(ctx, 0, 0, W, H, '#07050e');
    const topo = arvore(540, 1860, 4.2, t, { monta: 1, leds: 1, bolas: 12 });
    rt(ctx, 0, 0, W, H, 'rgba(7,5,14,0.6)');
    const g = ctx.createRadialGradient(topo.x, topo.y - 60, 10, topo.x, topo.y - 60, 300); g.addColorStop(0, 'rgba(255,245,210,0.55)'); g.addColorStop(1, 'rgba(255,245,210,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.setLineDash([14, 12]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(topo.x, topo.y - 90, 90 + Math.sin(t * 4) * 6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    return () => texto('?', topo.x, topo.y - 90, 120, '#ffffff');
  };

  // ================================================================== 4 · A ESTRELA
  // "A Doutora Lia derreteu areia de Marte no forno do laboratório": luvas térmicas, viseira, o forno aberto brilhando, o
  // cadinho com a areia vermelha virando líquido laranja
  CENAS.ntForno = (t, k) => {
    const der = sv(faixa(k, 0.15, 0.85));
    salaNova({ parede: '#dfe3ea', parede2: '#aeb6c4', faixa: '#3a7bd5' });
    // forno
    ar(ctx, 520, 560, 460, 700, 30, '#3a3f4b'); ar(ctx, 560, 620, 380, 300, 20, '#16181e');
    const quente = 0.5 + 0.5 * der; luz(750, 770, 320, 'rgba(255,140,50,1)', 0.55 * quente); ar(ctx, 580, 640, 340, 260, 16, mistCor('#5a1a0a', '#ff8a2a', quente));
    for (let i = 0; i < 4; i++) rt(ctx, 600, 660 + i * 60, 300, 8, mistCor('#7a2a10', '#ffd27a', quente));
    texto(`${Math.round(lerp(200, 1250, der))} °C`, 750, 1010, 46, '#ffd27a', { contorno: false });
    // cadinho na pinça
    const cx = 430, cy = 980;
    ar(ctx, cx - 70, cy - 40, 140, 90, 20, '#8e96a6');
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx - 60, cy - 30, 120, 70, 16); ctx.clip();
    rt(ctx, cx - 60, cy - 30, 120, 70, mistCor('#b8582e', '#ffb03a', der));
    if (der < 0.7) particulas(30, (i, a, b) => el(ctx, cx - 55 + a * 110, cy - 25 + b * 60, 4, 3, '#7a3a22')); else luz(cx, cy, 100, 'rgba(255,200,90,1)', 0.7);
    ctx.restore();
    ln(ctx, cx + 70, cy, 560, cy - 60, 10, '#aeb4c0');
    gente(260, CHAO + 6, 5.2, { ...LIA, dir: 1, maoF: { x: (cx - 40 - 260) / 5.2, y: (cy - CHAO - 6) / 5.2 }, maoT: { x: (cx - 80 - 260) / 5.2, y: (cy + 10 - CHAO - 6) / 5.2 }, boca: 'o' });
    ar(ctx, 252, CHAO - 590, 120, 100, 30, 'rgba(120,200,255,0.35)');   // viseira de proteção
    // luvas térmicas grossas por cima das mãos
    for (const [x, y] of [[cx - 50, cy], [cx - 86, cy + 12]]) ar(ctx, x - 26, y - 22, 52, 44, 16, '#e8742a');
    return () => { texto('AREIA DE MARTE', 430, 880, 30, '#ffffff'); };
  };
  // "e areia derretida vira vidro": o líquido laranja cai no molde de estrela e esfria até ficar transparente
  CENAS.ntVidro = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#1a1420', '#0c0a12'));
    rt(ctx, 0, 1200, W, H, '#2a2d36');
    const cai = sv(faixa(k, 0, 0.3)), esfria = sv(faixa(k, 0.35, 0.95));
    ar(ctx, 240, 760, 600, 440, 40, '#5d6575'); ar(ctx, 260, 780, 560, 400, 34, '#3a3f4b');
    if (cai < 1) { ln(ctx, 540, 300, 540, lerp(300, 900, cai), 30, '#ffb03a'); luz(540, 600, 200, 'rgba(255,170,70,1)', 0.6); }
    estrelaVidro(540, 980, 170 * Math.max(0.15, cai), 0.18, t, 1 - esfria, 0.4 + esfria * 0.6);
    if (esfria > 0.1 && esfria < 0.9) particulas(14, (i, a, b) => { const q = (t * 0.8 + a) % 1; ctx.globalAlpha = (1 - q) * 0.6; el(ctx, 380 + b * 320, 900 - q * 300, 18, 18, 'rgba(230,230,240,0.6)'); });
    return () => texto(esfria > 0.6 ? 'VIROU VIDRO' : 'VIDRO DE MARTE', 540, 560, 64, esfria > 0.6 ? AZ : '#ffb03a');
  };
  // "A estrela saiu torta... mas brilha": o Comandante Vega, na escadinha, encaixa a estrela no topo; ela fica de lado,
  // ele tenta endireitar, desiste e sorri; quando solta, ela acende
  CENAS.ntEstrelaTopo = (t, k, c) => {
    const tM = palT(c, /^mas$/i, 0.7), brilha = sv(clamp((t - tM) / 0.6));
    pracaChao(t, 1060, { tarde: 0.5, semMastro: true });
    const topo = arvore(420, 1720, 3.6, t, { monta: 1, leds: 1, bolas: 12 });
    const sobe = sv(faixa(k, 0, 0.35)), sx = lerp(760, topo.x + 14, sobe), sy = lerp(1300, topo.y - 80, sobe), rot = 0.18 + (brilha < 1 ? Math.sin(t * 5) * 0.08 * (1 - brilha) : 0);
    rt(ctx, 720, 1180, 12, 540, '#8e96a6'); rt(ctx, 830, 1180, 12, 540, '#8e96a6'); for (let i = 0; i < 8; i++) rt(ctx, 720, 1220 + i * 64, 122, 10, '#aeb4c0');
    const s = 3.6;
    gente(790, 1230, s, { ...VEGA, dir: -1, maoF: { x: (sx - 790) / s, y: (sy + 40 - 1230) / s }, maoT: brilha > 0.5 ? { x: -20, y: -60 } : { x: (sx - 790) / s + 10, y: (sy + 60 - 1230) / s }, boca: brilha > 0.4 ? 'riso' : 'sorri', olhos: brilha > 0.4 ? 'felizes' : 'abertos' });
    estrelaVidro(sx, sy, 30 * 3.6 / 3.6 * 3.2, rot, t, 0, 0.2 + brilha * 0.9);
    return () => { if (brilha > 0.2) selo('TORTA, MAS BRILHA', 420, AZ, 44); placaNomeSimples('Comandante Vega', 790, 760); };
  };
  function placaNomeSimples(nome, x, y) {
    ctx.font = `26px ${FONTE}`; const w = ctx.measureText(nome).width + 44;
    ar(ctx, x - w / 2, y - 22, w, 44, 12, '#140f26dd'); texto(nome, x, y, 26, '#ffffff', { contorno: false });
  }

  // ================================================================== 5 · A CEIA
  // "sopa de batata da estufa. E três cadeiras vazias esperavam alguém": a mesa comprida com as tigelas fumegando, os
  // colonos sentados sem capacete, e três cadeiras vazias com um foco de luz
  function mesa(t, sentados, vazias, k) {
    const my = 1330;
    rt(ctx, 60, my, W - 120, 30, '#9a6a44'); rt(ctx, 60, my + 30, W - 120, 10, '#6a4428');
    for (const x of [90, W - 110]) rt(ctx, x, my + 40, 20, 200, '#6a4428');
    return { my };
  }
  CENAS.ntCeia = (t, k, c) => {
    const tags = [], tT = palT(c, /^quatro$/i, 0.6), foco = sv(clamp((t - tT) / 0.5));
    cantina(t, { sol: 0.55, poeira: 0.5 });
    const { my } = mesa(t);
    const lugares = [150, 300, 450, 600, 750, 900], vaz = [1, 2, 4, 5];
    lugares.forEach((x, i) => {
      // cadeira
      rt(ctx, x - 40, my - 20, 80, 12, '#5d6575'); rt(ctx, x - 40, my - 150, 12, 140, '#5d6575');
      if (vaz.includes(i)) {
        if (foco > 0) { const g = ctx.createRadialGradient(x, my - 80, 10, x, my - 80, 160); g.addColorStop(0, `rgba(255,240,190,${0.5 * foco})`); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.fillRect(x - 160, my - 240, 320, 320); }
        return;
      }
      const p = de(['ciencia', 'cozinha', 'guarda'][i % 3], i + 3);
      operario(tags, p, x + 10, my + 30, 2.6, { capacete: false, dir: i % 2 ? -1 : 1, pose: 'agacha', mF: { x: x + (i % 2 ? -30 : 30), y: my - 10 } }, t);
    });
    // tigelas com vapor (na frente de todos)
    lugares.forEach((x, i) => {
      ar(ctx, x - 34, my - 22, 68, 26, 12, '#e8ebf1'); el(ctx, x, my - 20, 30, 7, '#e8c06a');
      particulas(3, (j, a) => { const q = (t * 0.6 + a + i * 0.3) % 1; ctx.globalAlpha = (1 - q) * 0.5; el(ctx, x + Math.sin(q * 8 + j) * 12, my - 30 - q * 120, 10 + q * 12, 8 + q * 10, '#ffffff'); });
    });
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); if (foco > 0.3) for (const i of vaz) texto('?', lugares[i], my - 110, 70, COR.ouro); };
  };

  // ================================================================== CONTEXTO
  // "Desde cedo, a colônia estava quieta. Na Terra, cada família estava reunida. Aqui, cada um olhava a foto de casa no
  // tablet": de manhã, no módulo; o calendário da parede marca 25 DEZ; um colono sentado no beliche, de costas para a
  // janela, olha no tablet a foto da família (só silhuetas) com a Terra atrás
  CENAS.ntQuieto = (t, k, c) => {
    const tags = [], p = de('ciencia', 3), tF = palT(c, /^aqui/i, 0.6), foto = sv(clamp((t - tF + 0.4) / 0.8));
    salaNova({ parede: '#dfe3ea', parede2: '#aeb6c4', faixa: '#5d6575', janela: [620, 300, 360, 300] });
    // calendário digital
    ar(ctx, 110, 300, 300, 230, 20, '#16213a'); rt(ctx, 110, 300, 300, 60, '#e2463b'); texto('DEZEMBRO', 260, 332, 26, '#ffffff', { contorno: false });
    texto('25', 260, 450, 110, '#ffffff', { contorno: false });
    // beliche
    ar(ctx, 80, 1080, 560, 60, 10, '#5d6575'); ar(ctx, 90, 1050, 540, 40, 14, '#3a7bd5'); rt(ctx, 80, 1140, 20, 130, '#3a3f4b'); rt(ctx, 620, 1140, 20, 130, '#3a3f4b');
    const tab = { x: 470, y: 920 };
    operario(tags, p, 330, 1090, 3.4, { capacete: false, dir: 1, pose: 'agacha', incl: 0.35, mF: { x: tab.x - 30, y: tab.y + 10 }, mT: { x: tab.x + 30, y: tab.y + 14 }, boca: 'sorri' }, t);
    ferramenta('tablet', tab, -0.1, 4.2, { tela: '#0d1a30' });
    if (foto > 0) {   // a foto grande: céu azul, a família de mãos dadas (silhuetas), a Terra
      ctx.save(); ctx.globalAlpha = foto; const fx = 540, fy = 1500, fw = 760, fh = 430;
      ar(ctx, fx - fw / 2 - 12, fy - fh / 2 - 12, fw + 24, fh + 24, 24, '#22262e');
      ctx.save(); ctx.beginPath(); ctx.roundRect(fx - fw / 2, fy - fh / 2, fw, fh, 16); ctx.clip();
      rt(ctx, fx - fw / 2, fy - fh / 2, fw, fh, grad(fy - fh / 2, fy + fh / 2, '#6fb4f0', '#cfe8ff'));
      rt(ctx, fx - fw / 2, fy + 90, fw, fh, '#5a9a4a');
      [[-170, 1.1], [-60, 1.25], [50, 0.8], [150, 1.15]].forEach(([dx, h]) => { el(ctx, fx + dx, fy - 40 * h, 26, 26, '#2a2d3a'); ar(ctx, fx + dx - 32, fy - 20 * h, 64, 120 * h, 26, '#2a2d3a'); });
      ctx.restore(); texto('CASA · TERRA', fx, fy + fh / 2 + 50, 34, '#ffffff'); ctx.restore();
    }
    return () => soltarTags(tags, faixa(k, 0.05, 0.15));
  };

  // ================================================================== O COMANDANTE VEGA NA PRAÇA
  // "Aí o Comandante Vega chamou todo mundo na praça": o Vega de frente, braço erguido, falando; a turma em volta de
  // capacete, de costas para a câmera; a praça ainda vazia, só o mastro com a bandeira
  CENAS.ntVegaPraca = (t, k, c) => {
    const tags = [], hz = 1000, fala = Math.floor(t * 7) % 3;
    pracaChao(t, hz, {});
    gente(560, 1450, 4.2, { ...VEGA, dir: -1, capacete: true, maoF: { x: -30, y: -120 + Math.sin(t * 3) * 6 }, boca: fala ? 'aberta' : 'sorri' });
    placaNomeSimples('Comandante Vega', 560, 790);
    [[150, 'guarda'], [340, 'cozinha'], [780, 'botanica'], [960, 'engenharia']].forEach(([x, cg], i) => operario(tags, de(cg, i + 4), x, 1880 + (i % 2) * 30, 3.8, { dir: x < 560 ? 1 : -1, incl: -0.1 }, t));
    return () => { soltarTags(tags, 0.9); selo('"VAI SER DO NOSSO JEITO"', 420, COR.ouro, 40); };
  };

  // ================================================================== 5 · A CEIA
  /** Ciscador (fauna de Marte, lib/fauna.json): corpo redondo de escamas cor de ferrugem, duas pernas de três dedos,
   * placa dura na frente da cabeça. bica 0..1 = cabeça abaixada ciscando. */
  function ciscador(x, y, s, d, t, bica = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * d, s);
    el(ctx, 0, 2, 26, 5, 'rgba(0,0,0,0.25)');
    for (const [lx, ph] of [[-6, 0], [6, 1.6]]) {   // pernas
      const passo = Math.sin(t * 6 + ph) * 3;
      ln(ctx, lx, -22, lx + passo, -2, 4.5, '#6a3a24'); for (const dd of [-5, 0, 5]) ln(ctx, lx + passo, -1, lx + passo + dd + 3, 1, 2.4, '#6a3a24');
    }
    const g = ctx.createRadialGradient(-8, -42, 4, 0, -34, 30); g.addColorStop(0, '#e08a5a'); g.addColorStop(1, '#8a3a22');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -34, 24, 19, -0.15, 0, 7); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = -2.6 + i * 0.36, r = 14 + (i % 3) * 3; ctx.strokeStyle = 'rgba(70,25,15,0.45)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.9, -34 + Math.sin(a) * r * 0.7, 4, 0, Math.PI); ctx.stroke(); }   // escamas
    pol(ctx, [[-22, -40], [-34, -50], [-30, -36]], '#8a3a22');   // rabinho
    const hx = 22 + bica * 6, hy = -50 + bica * 30;
    ln(ctx, 14, -42, hx, hy, 9, '#a8502e');
    el(ctx, hx, hy, 10, 9, '#c0643a'); pol(ctx, [[hx + 7, hy - 5], [hx + 20, hy + 1], [hx + 7, hy + 6]], '#d9cfc0');   // placa-bico
    el(ctx, hx + 2, hy - 3, 2.2, 2.2, '#140f12'); el(ctx, hx + 2.6, hy - 3.6, 0.8, 0.8, '#ffffff');
    ctx.restore();
  }
  // "Ciscador assado: um bichinho de Marte que vive ciscando o líquen das dunas": nas dunas, de manhã, um bando
  // pequeno cisca o chão; cada um baixa a cabeça num ritmo diferente
  CENAS.ntCiscador = (t, k) => {
    const hz = 900;
    ceuMarte(hz, ['#b0684a', '#e2a272', '#f8d6ae']); morros(hz, '#c07048', 90, 6); morros(hz + 60, '#b0603c', 60, 8);
    rt(ctx, 0, hz + 60, W, H - hz - 60, grad(hz + 60, H, '#d08a56', '#9a4a2a')); chaoMarte(hz + 70, 17, false);
    particulas(30, (i, a, b) => el(ctx, a * W, hz + 200 + b * 900, 10, 5, 'rgba(30,20,20,0.5)'));   // manchas de líquen preto
    [[220, 1300, 3, 1], [520, 1480, 4, -1], [820, 1340, 3.2, -1], [360, 1720, 4.6, 1], [880, 1700, 4.2, -1]].forEach(([x, y, s, d], i) => {
      const bica = Math.max(0, Math.sin(t * (3 + i * 0.4) + i * 1.3)) ** 3;
      ciscador(x + Math.sin(t * 0.5 + i) * 20, y, s, d, t * (0.3 + i * 0.05), bica);
    });
    return () => selo('CISCADOR · FAUNA DE MARTE', 420, COR.ouro, 38);
  };
  // "O laboratório testou, e a carne é branquinha, igual frango": na cantina, o ciscador assado dourado na travessa,
  // as coxinhas para cima, batatas da estufa em volta, vapor; a turma em volta da mesa sorrindo
  CENAS.ntAssado = (t, k) => {
    const tags = [];
    cantina(t, { sol: 0.6, poeira: 0.4 });
    const my = 1330; mesa(t);
    [[170, 'ciencia', 1], [370, 'guarda', -1], [710, 'cozinha', 1], [910, 'engenharia', -1]].forEach(([x, cg, d], i) => operario(tags, de(cg, i + 3), x, my + 30, 2.7, { capacete: false, dir: x < 540 ? 1 : -1, pose: 'agacha', boca: Math.floor(t * 2 + i) % 3 ? 'riso' : 'sorri', olhos: 'felizes' }, t));
    // travessa e o assado
    const cx = 540, cy = my - 40;
    el(ctx, cx, cy + 30, 210, 46, '#c3c9d4'); el(ctx, cx, cy + 24, 190, 38, '#e8ebf1');
    for (let i = 0; i < 8; i++) el(ctx, cx - 160 + i * 46, cy + 30 - (i % 2) * 8, 22, 16, i % 2 ? '#e0b060' : '#d8a050');   // batatas
    const g = ctx.createRadialGradient(cx - 40, cy - 60, 10, cx, cy - 20, 140); g.addColorStop(0, '#ffd98a'); g.addColorStop(0.5, '#d08a3a'); g.addColorStop(1, '#8a4a1a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy - 20, 130, 80, 0, 0, 7); ctx.fill();
    for (const sg of [-1, 1]) {   // coxinhas para cima
      ctx.fillStyle = '#c07a34'; ctx.beginPath(); ctx.ellipse(cx + sg * 80, cy - 70, 34, 52, sg * 0.6, 0, 7); ctx.fill();
      ln(ctx, cx + sg * 105, cy - 110, cx + sg * 122, cy - 140, 12, '#f4ecd8'); el(ctx, cx + sg * 124, cy - 144, 10, 8, '#f4ecd8');
    }
    el(ctx, cx - 40, cy - 60, 46, 18, 'rgba(255,255,255,0.35)');   // brilho do assado
    particulas(8, (j, a) => { const q = (t * 0.5 + a) % 1; ctx.globalAlpha = (1 - q) * 0.45; el(ctx, cx - 80 + a * 160 + Math.sin(q * 7) * 16, cy - 120 - q * 260, 22 + q * 26, 16 + q * 20, '#ffffff'); });
    ctx.globalAlpha = 1;
    return () => { soltarTags(tags, 0.85); selo('IGUAL FRANGO', 420, COR.ouro, 44); };
  };

  // ================================================================== OS NOVOS
  // "Junin, Pixelzitos e Leonardo, os colonos novos": a porta da câmara de ar abre; entram os três, tiram o capacete e
  // o crachá de cada um aparece na hora do nome
  CENAS.ntChegam = (t, k, c) => {
    const tags = [], abre = sv(faixa(k, 0, 0.2));
    salaNova({ parede: '#e9e2d6', parede2: '#b8ad9c', faixa: '#c85a3a', piso: '#7a6a5a' });
    // porta da eclusa
    const px = 540, pw = 420;
    ar(ctx, px - pw / 2 - 30, 380, pw + 60, CHAO - 380 + 10, 40, '#5d6575');
    ctx.save(); ctx.beginPath(); ctx.roundRect(px - pw / 2, 410, pw, CHAO - 410, 30); ctx.clip();
    rt(ctx, px - pw / 2, 410, pw, CHAO - 410, grad(410, CHAO, '#7a5048', '#d8a070')); morros(CHAO - 60, '#3a1e1a', 30, 2);
    rt(ctx, px - pw / 2 - abre * pw / 2, 410, pw / 2, CHAO - 410, '#aeb4c0'); rt(ctx, px + abre * pw / 2, 410, pw / 2, CHAO - 410, '#aeb4c0');
    ctx.restore();
    listraPorta(px, 400, pw);
    const nomes = [/^junin/i, /^pixelzitos/i, /^leonardo/i, /^lucas/i];
    [0, 1, 2, 3].forEach((i) => {
      const p = NOVO(i), tN = palT(c, nomes[i], 0.2 + i * 0.15), anda = sv(clamp((t - tN + 0.6) / 1.4));
      if (anda <= 0) return;
      const x = lerp(px, 170 + i * 247, anda), y = lerp(CHAO - 20, CHAO + 300 + (i % 2) * 40, anda), s = lerp(1.8, 3.3, anda);
      operario(tags, p, x, y, s, { capacete: anda < 0.7, dir: i >= 2 ? -1 : 1, anda: anda < 1 ? t * 10 : 0, maoF: anda > 0.85 ? { x: 30, y: -96 } : null }, t);
    });
    return () => { soltarTags(tags, 1); if (k > 0.75) selo('BEM-VINDOS À COLÔNIA', 420, COR.ouro, 40); };
  };
  function listraPorta(x, y, w) { ar(ctx, x - w / 2 - 30, y - 30, w + 60, 40, 10, '#f2c230'); for (let i = 0; i < w + 60; i += 40) pol(ctx, [[x - w / 2 - 30 + i, y + 10], [x - w / 2 - 10 + i, y + 10], [x - w / 2 + 10 + i, y - 30], [x - w / 2 - 10 + i, y - 30]], '#1b1530'); }

  // ================================================================== ANOITECER
  // "O sol se pôs, a poeira baixou, e a luz azul apareceu": pela janela da cantina, o sol desce, a poeira assenta e,
  // no céu que escurece, o ponto azul acende; as cabeças viram para a janela
  CENAS.ntJanela = (t, k, c) => {
    const tags = [], tA = palT(c, /^azul/i, 0.55), sol = 1 - sv(faixa(k, 0, 0.45)), po = 1 - sv(faixa(k, 0.2, 0.6)), terra = sv(clamp((t - tA + 0.3) / 0.8));
    cantina(t, { sol: 0.2 + sol * 0.6, poeira: po * 0.7, terra });
    const my = 1330; mesa(t);
    [[200, 'ciencia', 1], [420, 'guarda', 2], [700, 'cozinha', 3], [900, 'engenharia', 4]].forEach(([x, cg, i]) => {
      const p = de(cg, i + 2), vira = terra > 0.2;
      operario(tags, p, x, my + 40, 2.8, { capacete: false, dir: x < 540 ? 1 : -1, incl: vira ? -0.35 : 0, boca: vira ? 'o' : 'sorri', pose: 'agacha' }, t);
    });
    return () => { soltarTags(tags, 0.85); if (terra > 0.5) { ctx.strokeStyle = '#8cffc8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(330 + 420 * 0.55, 470 + 300 * 0.72 - 70, 40, 0, 7); ctx.stroke(); } };
  };
  // "Todo mundo correu para fora": a eclusa abre para o chão de Marte; a turma sai de capacete e para, olhando o céu
  CENAS.ntSaem = (t, k) => {
    const tags = [], hz = 1000;
    pracaChao(t, hz, { tarde: 0.9, terra: 1, tx: 760, ty: 560 });
    arvore(470, 1600, 2.6, t, { monta: 1, leds: 1, bolas: 12, estrela: { rot: 0.18, brilho: 1 } });
    const turma = [[150, 'guarda'], [330, 'ciencia'], [640, 'cozinha'], [800, 'engenharia'], [960, 'botanica']];
    turma.forEach(([x, cg], i) => {
      const p = de(cg, i + 6), chega = sv(faixa(k, i * 0.08, 0.5 + i * 0.08)), y = lerp(2000, 1700 + (i % 2) * 70, chega);
      operario(tags, p, x, y, 3, { dir: x < 640 ? 1 : -1, anda: chega < 1 ? t * 11 + i : 0, incl: chega >= 1 ? -0.3 : 0 }, t);
    });
    return () => soltarTags(tags, faixa(k, 0.5, 0.65));
  };

  // ================================================================== A REVELAÇÃO
  // "O Leonardo, que é astrônomo, apontou o telescópio": tripé, tubo virando devagar até o ponto; crachá do Leonardo
  CENAS.ntTelescopio = (t, k) => {
    const tags = [], hz = 1240, p = NOVO(2), mira = sv(faixa(k, 0.1, 0.8)), ang = lerp(-0.2, -0.62, mira);
    ceuTarde(hz, 820, 0.4); estrelas(90, 1000); terraPonto(820, 620, 8, t, 1);
    morros(hz, '#1e1014', 40, 5); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#2a1612', '#0a0505')); chaoMarte(hz + 10, 9, false);
    const bx = 520, by = 1360;   // cabeça do tripé
    for (const dx of [-90, 0, 90]) ln(ctx, bx, by, bx + dx, 1700, 8, '#5d6575');
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ar(ctx, -90, -32, 300, 64, 18, '#e8ebf1'); ar(ctx, 200, -40, 40, 80, 10, '#3a3f4b'); ar(ctx, -120, -20, 40, 40, 8, '#3a3f4b'); rt(ctx, -60, -32, 30, 64, '#e2603b');
    ctx.restore();
    operario(tags, p, 330, 1700, 3.6, { dir: 1, tronco: 0.18, mF: { x: bx - 40, y: by + 10 }, mT: { x: bx - 100, y: by + 30 } }, t);
    return () => { soltarTags(tags, 1); selo('ASTRÔNOMO DA COLÔNIA', 420, COR.agua, 38); };
  };
  // "Não era nave. Não era sinal.": close no Comandante Vega, de capacete; no visor, o reflexo do ponto azul; o olho arregala
  CENAS.ntVega = (t, k, c) => {
    const tS = palT(c, /^sinal/i, 0.5);
    rt(ctx, 0, 0, W, H, grad(0, H, '#0c0818', '#22142a'));
    estrelas(50, H);
    const s = 11, x = 470, y = 2180;
    gente(x, y, s, { ...VEGA, dir: 1, capacete: true, boca: t > tS ? 'o' : 'sorri' });
    const vx = x + 5 * s, vy = y - 95 * s;   // visor
    luz(vx + 20, vy - 10, 160, 'rgba(140,200,255,1)', 0.35 + Math.sin(t * 2) * 0.05); el(ctx, vx + 30, vy - 30, 9, 9, '#eef8ff'); luz(vx + 30, vy - 30, 50, 'rgba(220,240,255,1)', 0.8);
    return () => { texto(t < tS ? 'NÃO É NAVE' : 'NÃO É SINAL', W / 2, 520, 72, '#ffffff'); };
  };
  // "Era a Terra... com a Lua do lado": a vista do telescópio, um círculo; o ponto vira uma bolinha azul e branca, com a
  // Lua pequena e cinza ao lado. É o que o robô Curiosity fotografou de verdade em 2014
  CENAS.ntVisor = (t, k, c) => {
    const tL = palT(c, /^lua/i, 0.7), foco = sv(faixa(k, 0, 0.45)), lua = sv(clamp((t - tL + 0.3) / 0.6));
    rt(ctx, 0, 0, W, H, '#000000');
    const cx = 540, cy = 860, R = 430;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    rt(ctx, 0, 0, W, H, grad(cy - R, cy + R, '#0a0c1a', '#141028'));
    particulas(40, (i, a, b, cc) => el(ctx, cx - R + a * 2 * R, cy - R + b * 2 * R, 1 + cc * 1.5, 1 + cc * 1.5, '#ffffff'));
    const r = lerp(8, 60, foco), tx = cx - 40, ty = cy;
    luz(tx, ty, r * 4, 'rgba(120,180,255,1)', 0.5);
    el(ctx, tx, ty, r, r, '#2f6fd0');
    if (foco > 0.3) {
      ctx.save(); ctx.beginPath(); ctx.arc(tx, ty, r, 0, 7); ctx.clip();
      el(ctx, tx - r * 0.2, ty - r * 0.1, r * 0.45, r * 0.3, `rgba(90,150,80,${foco})`); el(ctx, tx + r * 0.35, ty + r * 0.3, r * 0.3, r * 0.2, `rgba(110,140,70,${foco})`);
      for (let i = 0; i < 4; i++) el(ctx, tx - r * 0.6 + i * r * 0.4, ty - r * 0.55 + (i % 2) * r * 0.9, r * 0.35, r * 0.1, `rgba(255,255,255,${0.8 * foco})`);
      el(ctx, tx + r * 0.6, ty + r * 0.1, r * 0.75, r * 1.1, 'rgba(0,0,12,0.6)');   // metade no escuro (fase)
      ctx.restore();
    }
    if (lua > 0) { ctx.globalAlpha = lua; el(ctx, tx + 190, ty - 50, r * 0.27, r * 0.27, '#b8b4ae'); el(ctx, tx + 190 + r * 0.08, ty - 50, r * 0.2, r * 0.27, 'rgba(0,0,12,0.5)'); ctx.globalAlpha = 1; }
    ctx.restore();
    ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 40; ctx.beginPath(); ctx.arc(cx, cy, R + 20, 0, 7); ctx.stroke();
    ln(ctx, cx - R, cy, cx - R + 60, cy, 3, 'rgba(140,255,200,0.6)'); ln(ctx, cx + R - 60, cy, cx + R, cy, 3, 'rgba(140,255,200,0.6)');
    return () => {
      if (foco > 0.6) { texto('TERRA', tx, ty + r + 70, 60, AZ); }
      if (lua > 0.5) texto('LUA', tx + 190, ty - 50 - r * 0.27 - 46, 40, '#e8e4de');
    };
  };

  // ================================================================== FINAL
  // "A gente está longe de casa. Mas hoje, dá para ver ela daqui. Feliz Natal, Terra.": plano aberto, a turma de costas no
  // morrinho, a cantina com a árvore acesa na janela atrás, e o ponto azul no céu; "FELIZ NATAL, TERRA" na hora da fala
  CENAS.ntFeliz = (t, k, c) => {
    const tags = [], hz = 980, tF = palT(c, /^feliz/i, 0.7), fz = sv(clamp((t - tF) / 0.6));
    pracaChao(t, hz, { tarde: 1, terra: 1, tx: 780, ty: 640 });
    arvore(300, 1560, 2.4, t, { monta: 1, leds: 1, bolas: 12, estrela: { rot: 0.18, brilho: 1 } });
    const turma = [[520, 'guarda'], [640, 'ciencia'], [760, 'cozinha'], [880, 'engenharia'], [1000, 'botanica']];
    turma.forEach(([x, cg], i) => operario(tags, i === 2 ? NOVO(2) : i === 0 ? NOVO(0) : i === 4 ? NOVO(1) : i === 3 ? NOVO(3) : de(cg, i + 9), x, 1700 + (i % 2) * 50, 2.6, { dir: -1, incl: -0.35, mF: i === 1 ? { x: x - 60, y: 1340 } : null }, t));
    gente(450, 1800, 3.2, { ...VEGA, dir: 1, capacete: true, incl: -0.35 });
    return () => { soltarTags(tags, 0.6 * (1 - fz)); if (fz > 0) { ctx.globalAlpha = fz; texto('FELIZ NATAL,', W / 2, 470, 84, '#ffffff'); texto('TERRA', W / 2, 580, 96, AZ); ctx.globalAlpha = 1; } };
  };
  // ================================================================== CONVITE
  // "Se você pudesse mandar um presente para a colônia, o que seria? Comenta, e diz a sua profissão": a árvore no meio,
  // e embaixo dela um "presente" que é um caixote de carga vazio com a etiqueta "PARA A COLÔNIA" e um ponto de interrogação
  CENAS.ntConvite = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#2a1a3a'));
    arvore(540, 1180, 2.4, t, { monta: 1, leds: 1, bolas: 12, estrela: { rot: 0.18, brilho: 1 } });
    const bob = Math.sin(t * 3) * 6;
    ar(ctx, 380, 1170 + bob, 320, 190, 16, '#aeb4c0'); ar(ctx, 380, 1170 + bob, 320, 34, 12, '#d5dbe4'); listraCaixa(380, 1250 + bob, 320);
    texto('PARA A COLÔNIA', 540, 1320 + bob, 26, '#1b1530', { contorno: false }); texto('?', 540, 1110 + bob, 90, COR.ouro);
    return () => { texto('QUE PRESENTE', W / 2, 500, 70, '#ffffff'); texto('VOCÊ MANDARIA?', W / 2, 590, 66, COR.ouro); selo('COMENTA + SUA PROFISSÃO', 1640, '#ffffff', 36); };
  };
  function listraCaixa(x, y, w) { rt(ctx, x, y, w, 14, '#f2c230'); for (let i = 0; i < w; i += 28) pol(ctx, [[x + i, y + 14], [x + i + 12, y + 14], [x + i + 26, y], [x + i + 14, y]], '#1b1530'); }

  // ================================================================== tomadas, HUD e capa
  const TOMADAS = {
    abertura: [['ntHook'], ['ntHookZoom', /^ningu[ée]m/i, 0.7]],
    contexto: [['ntQuieto']],
    vega: [['ntVegaPraca'], ['ntSemTerra', /^sem$/i, 0.6]],
    arvore: [['ntPracaMapa'], ['ntVigas', /^rob[ôo]s$/i, 0.45]],
    luzes: [['ntLuzes']],
    enfeites: [['ntPendura'], ['ntCata', /^pedrinhas/i, 0.3], ['ntTopoVazio', /^mas$/i, 0.55]],
    estrela: [['ntForno'], ['ntVidro', /^vira$/i, 0.55], ['ntEstrelaTopo', /^estrela$/i, 0.75]],
    ceia: [['ntCiscador'], ['ntAssado', /^laborat/i, 0.6]],
    novos: [['ntCeia'], ['ntChegam', /^junin/i, 0.3]],
    anoitecer: [['ntJanela'], ['ntSaem', /^todo$/i, 0.7]],
    revela: [['ntTelescopio'], ['ntVega', /^n[ãa]o$/i, 0.45], ['ntVisor', /^era$/i, 0.75]],
    final: [['ntFeliz']],
    convite: [['ntConvite']],
  };
  const LISTA_NATAL = ['ÁRVORE', 'PISCA', 'ENFEITES', 'ESTRELA', 'CEIA'];
  function hudNt(t) {
    const { e } = etapaEm(t), entra = clamp((t - e.ini) / 0.5);
    if (e.etapa) {
      ctx.globalAlpha = entra;
      texto(e.titulo, W / 2, 268 + (1 - entra) * 30, 60, '#ffffff', { maxW: W - 100 }); texto(e.sub, W / 2, 338 + (1 - entra) * 30, 26, COR.areia, { maxW: W - 140 });
      ctx.globalAlpha = 1;
      const y = 1690; caixa(60, y, W - 120, 118, 0.88);
      LISTA_NATAL.forEach((n, i) => {
        const x = 150 + i * 195, feito = i + 1 < e.etapa, agora = i + 1 === e.etapa;
        ar(ctx, x - 22, y + 22, 44, 44, 8, agora ? COR.ouro : feito ? '#4ed37a' : '#3a2f63');
        if (feito) { ctx.strokeStyle = '#140f26'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 11, y + 44); ctx.lineTo(x - 2, y + 54); ctx.lineTo(x + 13, y + 33); ctx.stroke(); }
        texto(n, x, y + 92, 20, agora ? COR.ouro : '#ffffff', { contorno: false, maxW: 180 });
      });
    }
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
  function quadroNt(t) {
    if (t > OB.duracao - FIM) t -= OB.duracao - FIM;
    const tm = LISTA.find((q) => t >= q.ini && t < q.fim) || LISTA[LISTA.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; desenharCenaNova(tm, t);
    if (tm.cena.etapa) { const g = ctx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, 'rgba(12,8,24,0.75)'); g.addColorStop(1, 'rgba(12,8,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400); }
    hudNt(t); textoGrande(t);
  }
  window.desenharConstrucao = quadroNt;
  window.quadroConstrucao = (i, q = 0.92) => { quadroNt(i / EP.fps); return cv.toDataURL('image/jpeg', q); };

  // CAPA: o céu do fim de tarde com o ponto azul e os colonos apontando
  const escurece = (y0, h) => { const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(8,5,20,0.85)'); g.addColorStop(1, 'rgba(8,5,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, h); };
  const fundoCapa = () => {
    const hz = 1150; pracaChao(0.5, hz, { tarde: 0.85, terra: 1, tx: 700, ty: 860 });
    arvore(720, 1760, 2.2, 0.5, { monta: 1, leds: 1, bolas: 12, estrela: { rot: 0.18, brilho: 1 } });
    operario([], de('guarda', 0), 280, 1800, 4, { dir: 1, mF: { x: 560, y: 1050 } }, 0);
  };
  window.desenharCapa = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); fundoCapa(); escurece(0, 760);
    texto('UMA LUZ AZUL', W / 2, 220, 92, AZ, { maxW: W - 80 }); texto('NO CÉU DE MARTE?!', W / 2, 330, 76, '#ffffff', { maxW: W - 80 }); selo('ESPECIAL DE NATAL', 450, COR.ouro, 34);
    const y = H - 230; caixa(70, y, W - 140, 130, 0.9, COR.ouro); texto('OPERAÇÃO MARTE ZERO', W / 2, y + 48, 34, COR.ouro, { contorno: false }); texto('CADA SEGUIDOR VIRA COLONO', W / 2, y + 95, 24, '#ffffff', { contorno: false });
  };
  window.desenharThumb = (t, p, l, y0) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); A.modoLonge(99); fundoCapa(); escurece(y0, 260);
    texto('UMA LUZ AZUL NO CÉU DE MARTE?!', W / 2, y0 + 70, 46, AZ, { maxW: W - 60 }); texto('ESPECIAL DE NATAL', W / 2, y0 + 136, 34, '#ffffff');
  };
})();
