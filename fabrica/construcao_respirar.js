// Operação Marte Zero · vídeo extra "Como se vive em Marte? Ar e comida" (aprovado pelo dono em 22/12/2026).
// Não é obra: as máquinas que já existem na colônia aparecem FUNCIONANDO por dentro. Arte nova (KIT_NOVO do cenas_novas.js),
// HUD próprio, legenda do construcao.js. Cada etapa é cortada em tomadas pela palavra falada (TOMADAS, no _2.js).
// Nenhuma cena repete as dos vídeos de construção nem dos episódios.
(() => {
  const { A, hashN, el, rt, ar, ln, pol, grad, faixa, luz, roupa, LIA, VEGA, selo, mistCor, ceuMarte, morros, salaNova, gente, particulas,
    rob, equipe, tagNome, operario, soltarTags, ferramenta, mangueira, sombra, chaoMarte, horizonteColonia, poeiraNoAr, parafuso, listras, equipSala, estrelas, CENAS } = KIT_NOVO;
  const sv = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const de = (cargo, i = 0) => equipe([cargo], 1, i)[0];
  const tagsSo = (tags, k) => () => soltarTags(tags, faixa(k, 0.02, 0.1));
  const curva = (pts, l, cor) => { ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); };
  const palT = (cena, re, f) => { const w = (cena.palavras || []).find((q) => re.test(q.p)); return w ? w.i : lerp(cena.ini, cena.fim, f); };
  const ceuDia = (y = 900) => { ceuMarte(y, ['#a86048', '#dc9a6c', '#f8d6ae']); el(ctx, 860, 520, 42, 42, '#fff6dc'); luz(860, 520, 420, 'rgba(255,225,170,0.8)', 0.8); };
  const chao = (y, c1 = '#c8764a', c2 = '#6a301e') => { rt(ctx, 0, y, W, H - y, grad(y, H, c1, c2)); chaoMarte(y + 10, 3, false); };
  /** O MESMO prédio do mapa (predioNovo), ampliado: cx = meio, base = chão. */
  const predio = (slug, cx, base, z, t, on = true, brilho = 1) => {
    const o = EP.mundo.obras.find((x) => x.slug === slug); if (!o) return;
    ctx.save(); ctx.translate(cx - o.w * 8 * z, base - o.h * 16 * z); ctx.scale(z, z); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (brilho !== 1) ctx.filter = `brightness(${brilho})`;
    A.predioNovo(ctx, { ...o, x: 0, y: 0, status: 'concluida' }, 1, on, 12, t); ctx.restore();
  };
  /** Moléculas de bolinha: C cinza-escuro, O vermelho, H branco. tipo: co2, o2, co, h2o, h2. */
  const ATOMO = { C: '#3a3f4b', O: '#e2463b', H: '#f4f6fa' };
  function molecula(x, y, r, tipo, giro = 0, a = 1) {
    const F = { co2: [['O', -1.55, 0], ['C', 0, 0], ['O', 1.55, 0]], o2: [['O', -0.62, 0], ['O', 0.62, 0]], co: [['C', -0.62, 0], ['O', 0.62, 0]],
      h2o: [['H', -0.95, 0.7], ['H', 0.95, 0.7], ['O', 0, 0]], h2: [['H', -0.5, 0], ['H', 0.5, 0]] }[tipo];
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(giro);
    for (const [at, dx, dy] of F) { const rr = r * (at === 'H' ? 0.62 : at === 'C' ? 0.9 : 1); el(ctx, dx * r, dy * r + rr * 0.12, rr, rr, 'rgba(0,0,0,0.25)'); el(ctx, dx * r, dy * r, rr, rr, ATOMO[at]); el(ctx, dx * r - rr * 0.32, dy * r - rr * 0.34, rr * 0.36, rr * 0.3, 'rgba(255,255,255,0.55)'); }
    ctx.restore();
  }
  /** Cano com o que corre dentro (bolinhas andando de pts[0] para o fim). */
  function cano(pts, larg, t, cor = '#8e96a6', dentro = null, vel = 0.5, n = 10) {
    curva(pts, larg + 8, '#3a3f4b'); curva(pts, larg, cor); curva(pts.map(([x, y]) => [x, y - larg * 0.25]), larg * 0.22, 'rgba(255,255,255,0.45)');
    if (!dentro) return;
    const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    for (let j = 0; j < n; j++) { let d = (((t * vel + j / n) % 1) + 1) % 1 * tot; let i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const f = d / seg[i]; dentro(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), j); }
  }
  /** Tanque de pé com visor do nível; rótulo no meio. */
  function tanque(x, y, w, h, nivel, cor, rot, t = 0) {
    el(ctx, x + w / 2, y + h + 8, w * 0.6, 12, 'rgba(0,0,0,0.3)'); ar(ctx, x, y, w, h, w * 0.4, grad(y, y + h, '#e8ebf1', '#8e96a6'));
    ar(ctx, x + w * 0.36, y + 30, w * 0.28, h - 60, 10, '#22262e');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x + w * 0.36 + 4, y + 34, w * 0.28 - 8, h - 68, 8); ctx.clip(); const yn = y + h - 34 - (h - 68) * nivel; rt(ctx, x, yn, w, h, cor); for (let i = 0; i < 3; i++) el(ctx, x + w / 2 + Math.sin(t * 3 + i * 2) * 6, yn + 20 + ((t * 40 + i * 30) % (h - 70)), 3, 3, 'rgba(255,255,255,0.6)'); ctx.restore();
    pol(ctx, [[x + 10, y + w * 0.3], [x + 26, y + w * 0.2], [x + 26, y + h - w * 0.2], [x + 10, y + h - w * 0.3]], 'rgba(255,255,255,0.45)');
    if (rot) { ar(ctx, x + w / 2 - 54, y + h * 0.42 - 26, 108, 52, 10, '#140f26ee'); texto(rot, x + w / 2, y + h * 0.42, 30, '#ffffff', { contorno: false, maxW: 100 }); }
  }
  /** Mostrador redondo: v de 0 a 1 (meia-volta), com as zonas vermelha e verde. */
  function medidor(x, y, r, v, nome, cor = '#2bb673') {
    el(ctx, x, y + 8, r + 14, r + 14, 'rgba(0,0,0,0.3)'); el(ctx, x, y, r + 12, r + 12, '#3a4050'); el(ctx, x, y, r, r, '#f6f8fb');
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i * 0.1); ln(ctx, x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, 5, i < 3 ? '#e04f5f' : i > 7 ? '#2bb673' : '#3a4050'); }
    const a = Math.PI * (1 + clamp(v)); ln(ctx, x, y, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, 9, cor); el(ctx, x, y, 12, 12, '#3a4050');
    texto(nome, x, y + r * 0.5, Math.max(18, r * 0.24), '#1b2233', { contorno: false });
  }
  /** Painel de vidro com número grande (oxigênio, pressão...). */
  function painelNum(x, y, w, h, rotulo, valor, cor) {
    ar(ctx, x - 8, y - 8, w + 16, h + 16, 18, '#3a3f4b'); ar(ctx, x, y, w, h, 12, '#0c1626');
    texto(rotulo, x + w / 2, y + h * 0.28, Math.min(30, h * 0.2), '#9fb6d4', { contorno: false, maxW: w - 20 });
    texto(valor, x + w / 2, y + h * 0.66, Math.min(70, h * 0.42), cor, { contorno: false, maxW: w - 20 });
  }
  const bolha = (x, y, r, cor = 'rgba(230,248,255,0.85)') => { ctx.strokeStyle = cor; ctx.lineWidth = Math.max(2, r * 0.22); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); el(ctx, x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.2, 'rgba(255,255,255,0.8)'); };
  /** Capacete de perto (a cabeça do colono), com o visor refletindo Marte. Âncora: meio do capacete. */
  function capaceteGrande(x, y, r, p, t, alerta = 0) {
    const pele = roupa(p.seed).pele;
    ar(ctx, x - r * 1.5, y + r * 0.85, r * 3, r * 2.2, r * 0.6, roupa(p.seed).corpo); rt(ctx, x - r * 1.5, y + r * 1.75, r * 3, r * 0.16, '#e8742a');
    ar(ctx, x - r * 0.85, y + r * 0.72, r * 1.7, r * 0.32, r * 0.14, '#8e929b'); ar(ctx, x - r * 0.85, y + r * 0.72, r * 1.7, r * 0.1, r * 0.05, '#c3c9d4');
    el(ctx, x, y, r, r * 1.02, '#dfe3ea'); el(ctx, x - r * 0.18, y - r * 0.2, r * 0.7, r * 0.66, 'rgba(255,255,255,0.5)');
    el(ctx, x + r * 0.1, y + r * 0.06, r * 0.78, r * 0.72, '#22304d');
    ctx.save(); ctx.beginPath(); ctx.ellipse(x + r * 0.1, y + r * 0.06, r * 0.7, r * 0.64, 0, 0, 7); ctx.clip();
    rt(ctx, x - r, y - r, r * 2, r * 2, grad(y - r, y + r, '#1a2a4a', '#3a3050'));
    const pl = mistCor(pele, '#2a3050', 0.18), ca = roupa(p.seed).cabelo; el(ctx, x + r * 0.1, y + r * 0.16, r * 0.44, r * 0.52, pl); ctx.fillStyle = ca; ctx.beginPath(); ctx.ellipse(x + r * 0.1, y - r * 0.18, r * 0.46, r * 0.26, 0, Math.PI, 0); ctx.fill(); for (const ox of [-0.06, 0.26]) { el(ctx, x + r * ox, y + r * 0.1, r * 0.075, r * (alerta ? 0.1 : 0.07), '#ffffff'); el(ctx, x + r * ox, y + r * 0.11, r * 0.045, r * 0.055, '#1b1530'); ln(ctx, x + r * (ox - 0.08), y - r * 0.02, x + r * (ox + 0.08), y - r * (alerta ? 0.06 : 0.02), r * 0.025, mistCor(ca, '#000', 0.2)); } el(ctx, x + r * 0.1, y + r * 0.42, r * 0.06, r * (alerta ? 0.07 : 0.03), '#6a1f24');
    ctx.fillStyle = 'rgba(255,170,120,0.35)'; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.5); ctx.quadraticCurveTo(x, y + r * 0.2, x + r * 0.8, y + r * 0.46); ctx.lineTo(x + r * 0.8, y + r); ctx.lineTo(x - r * 0.6, y + r); ctx.fill();
    pol(ctx, [[x - r * 0.4, y - r * 0.55], [x - r * 0.1, y - r * 0.62], [x - r * 0.52, y + r * 0.3], [x - r * 0.72, y + r * 0.2]], 'rgba(200,230,255,0.28)');
    if (alerta) { ctx.globalAlpha = alerta * (0.5 + 0.5 * Math.sin(t * 9)); texto('O2', x + r * 0.42, y - r * 0.34, r * 0.16, '#ff5a5a', { contorno: false }); ctx.globalAlpha = 1; }
    ctx.restore();
    ar(ctx, x - r * 1.05, y - r * 0.2, r * 0.22, r * 0.5, r * 0.08, '#e8742a'); ar(ctx, x + r * 0.86, y - r * 0.12, r * 0.2, r * 0.36, r * 0.06, '#5d6575');   // trava do visor
  }

  // ================================================================== ABERTURA
  // de perto: o capacete, a mão na trava do visor; o alerta vermelho pisca; o mostrador da pressão lá fora quase zero
  CENAS.vrCapacete = (t, k) => {
    const p = de('engenharia', 3), r = 300 + k * 26, x = 520, y = 820;
    ceuMarte(1300, ['#5a2a2a', '#b8603c', '#f0b07a']); morros(1180, '#9a4a2c', 110, 2); morros(1260, '#7a3420', 80, 6); rt(ctx, 0, 1260, W, H, grad(1260, H, '#6a2e1c', '#2a120c')); poeiraNoAr(t, 50);
    capaceteGrande(x, y, r, p, t, 1);
    const puxa = Math.sin(t * 3.2) * 6, mx = x + r * 1.02, my = y - r * 0.02 + puxa;   // a luva na trava, mexendo devagar
    ln(ctx, mx + 200, my + 420, mx + 40, my + 40, 92, roupa(p.seed).corpo); el(ctx, mx + 10, my + 4, 66, 58, '#dfe3ea'); el(ctx, mx - 30, my - 18, 26, 18, '#c3c9d4'); el(ctx, mx - 30, my + 14, 26, 18, '#c3c9d4');
    const pisc = 0.5 + 0.5 * Math.sin(t * 9); rt(ctx, 0, 0, W, H, `rgba(255,30,30,${0.08 + pisc * 0.1})`);
    return () => {
      ctx.globalAlpha = 0.85 + pisc * 0.15; selo('⚠ AR NÃO RESPIRÁVEL', 1230, '#ff5a5a', 40, '#2a0a0ee6'); ctx.globalAlpha = 1;
      painelNum(60, 140, 330, 150, 'AR LÁ FORA', '0,6%', '#ff5a5a'); texto('da pressão da Terra', 225, 316, 22, '#ffd0c0');
      tagNome(p, x, y - r - 60, faixa(k, 0.05, 0.15));
    };
  };
  // a colônia inteira ao pôr do sol, vista de cima do morro; os domos acesos "respiram" (a luz sobe e desce devagar)
  CENAS.vrColonia = (t, k) => {
    const tags = [];
    ceuMarte(1100, ['#2a1a40', '#a8504a', '#f4b07a']); el(ctx, 300, 900, 50, 50, '#fff0d0'); luz(300, 900, 380, 'rgba(255,200,150,0.9)', 0.7);
    morros(1000, '#8a4a40', 120, 3); morros(1080, '#6a3428', 90, 7); rt(ctx, 0, 1080, W, H, grad(1080, H, '#7a3c2a', '#2a1410'));
    const resp = 0.5 + 0.5 * Math.sin(t * 1.6);
    [['estufa', 230, 1230, 4.4], ['gerador-oxigenio', 590, 1180, 4.2], ['cantina', 900, 1240, 4.0], ['fazenda-solar', 480, 1560, 3.4], ['extrator-gelo', 880, 1570, 3.4]].forEach(([s, x, y, z], i) => { luz(x, y - 40, 220, 'rgba(120,220,255,0.6)', 0.15 + resp * 0.25); predio(s, x, y, z * (1 + k * 0.04), t, true); });
    operario(tags, de('guarda', 0), 120, 1640, 2.6, { dir: 1, maoF: { x: 24, y: -100 }, maoT: { x: 26, y: -96 } }, t);
    poeiraNoAr(t, 30, '#f0c090', 1100); return tagsSo(tags, k);
  };

  // ================================================================== 1 · O AR DE FORA
  // o ar de Marte de perto: só gás carbônico boiando, um oxigênio perdido aqui e ali; o contador de oxigênio quase zero
  CENAS.vrMoleculas = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#c4805a', '#9a5034', '#5a2a1c'));
    particulas(60, (i, a, b, c) => { const x = ((a * W + t * (20 + c * 30)) % (W + 200)) - 100, y = 420 + b * 980 + Math.sin(t + i) * 20; molecula(x, y, 18 + c * 14, i % 23 === 7 ? 'o2' : 'co2', t * (c - 0.5) + i, 0.9); });
    const zoom = sv(faixa(k, 0, 0.5)); luz(W / 2, 900, 300, 'rgba(255,240,200,0.6)', 0.4 * zoom); molecula(W / 2, 900, 40 + 50 * zoom, 'co2', Math.sin(t) * 0.2);
    return () => {
      ctx.globalAlpha = zoom; texto('GÁS CARBÔNICO', W / 2, 1040, 40, '#ffffff'); texto('1 carbono + 2 oxigênios', W / 2, 1090, 26, COR.areia); ctx.globalAlpha = 1;
      painelNum(70, 1500, 440, 120, 'GÁS CARBÔNICO', '95%', '#ffc83d'); painelNum(570, 1500, 440, 120, 'OXIGÊNIO', '0,1%', '#ff5a5a');
    };
  };
  // fino demais: dois potes do mesmo tamanho; na Terra o ar é cheio, em Marte quase vazio
  CENAS.vrFino = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#140f26', '#2a1f48'));
    const pote = (x, nome, n, cor, bola) => {
      ar(ctx, x - 190, 520, 380, 640, 40, 'rgba(200,230,255,0.12)'); ctx.strokeStyle = 'rgba(220,240,255,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - 190, 520, 380, 640, 40); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.roundRect(x - 186, 524, 372, 632, 38); ctx.clip(); particulas(n, (i, a, b, c) => { const px = x - 170 + ((a * 340 + Math.sin(t * 2 + i) * 30) % 340), py = 540 + ((b * 600 + Math.cos(t * 1.7 + i) * 30) % 600); el(ctx, px, py, bola, bola, i % 5 ? cor : '#e2463b'); }); ctx.restore();
      texto(nome, x, 1210, 44, '#ffffff');
    };
    pote(280, 'TERRA', 260, '#7fc4f0', 9); pote(800, 'MARTE', Math.round(lerp(260, 3, sv(faixa(k, 0.05, 0.5)))), '#3a3f4b', 9);
    return () => { if (k > 0.5) selo('100 VEZES MAIS FINO', 1500, COR.ouro, 40); };
  };
  // "tudo que a colônia respira, ela fabrica": o cano entra pela parede do domo, os tanques azuis enfileirados lá dentro
  CENAS.vrFabrica = (t, k) => {
    const tags = []; salaNova({ faixa: '#3fa0d0', parede: '#dfe8f0', parede2: '#a8b8c8' });
    cano([[-20, 420], [300, 420], [300, 640], [W + 20, 640]], 40, t, '#aeb6c4', (x, y) => molecula(x, y, 10, 'o2'), 0.25, 9);
    for (let i = 0; i < 4; i++) { tanque(80 + i * 240, 700, 170, 520, 0.4 + 0.12 * i + Math.sin(t + i) * 0.02, '#4aa8e8', 'O2', t); ln(ctx, 165 + i * 240, 700, 165 + i * 240, 640, 16, '#8e96a6'); }
    const p = de('energia', 0), m = { x: 790, y: 1020 }; operario(tags, p, 900, 1330, 2.7, { dir: -1, mF: m, mT: { x: m.x + 30, y: m.y + 14 } }, t); ferramenta('tablet', m, 0, 2.7, { tela: '#16304a', linhas: true });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('FEITO AQUI DENTRO', 440, COR.agua, 34); };
  };

  // ================================================================== 2 · USINA DE OXIGÊNIO
  // por fora: o Gerador de Oxigênio do mapa, a hélice da entrada girando e puxando o ar vermelho; o filtro segura a poeira
  CENAS.vrPuxa = (t, k) => {
    const tags = []; ceuDia(1100); morros(1000, '#cc8a5e', 110, 4); horizonteColonia(1010, t); chao(1150);
    predio('gerador-oxigenio', 700, 1330, 8.5 + k * 0.4, t, true);
    const cx = 230, cy = 980; ar(ctx, cx - 150, cy - 150, 300, 300, 40, '#5d6575'); el(ctx, cx, cy, 128, 128, '#22262e');
    for (let i = 0; i < 5; i++) { const a = t * 9 + i * 1.2566; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); pol(ctx, [[0, -10], [118, -34], [118, 20], [0, 10]], '#aeb6c4'); ctx.restore(); } el(ctx, cx, cy, 26, 26, '#e8742a');
    ctx.strokeStyle = 'rgba(30,30,40,0.6)'; ctx.lineWidth = 3; for (let i = -120; i <= 120; i += 22) { ctx.beginPath(); ctx.moveTo(cx + i, cy - 124); ctx.lineTo(cx + i, cy + 124); ctx.stroke(); }
    particulas(40, (i, a, b, c) => { const q = (t * 0.7 + a) % 1, x = lerp(W + 40, cx + 40, q), y = lerp(500 + b * 900, cy + (b - 0.5) * 200, q * q); if (i % 3) molecula(x, y, 10 + c * 6, 'co2', t + i, 1 - q * 0.5); else el(ctx, x, y + 30, 6, 5, 'rgba(200,120,80,0.8)'); });
    operario(tags, de('engenharia', 5), 440, 1420, 2.7, { dir: -1, pose: 'agacha', tronco: 0.2, mF: { x: cx + 160, y: cy + 150 }, mT: { x: cx + 170, y: cy + 180 } }, t); ferramenta('chave', { x: cx + 160, y: cy + 150 }, Math.PI + 0.6, 2.4);
    poeiraNoAr(t, 40); return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('ENTRADA DE AR', 440, COR.ouro, 32); };
  };
  // por dentro: a pilha quente (laranja, 800 graus) com a eletricidade passando; cada gás carbônico entra e se parte em dois
  CENAS.vrCalor = (t, k) => {
    const tags = []; rt(ctx, 0, 0, W, H, grad(0, H, '#1b2233', '#2a3346', '#141a26')); equipSala(t, true);
    const x0 = 250, y0 = 640, w = 580, h = 560; ar(ctx, x0 - 20, y0 - 20, w + 40, h + 40, 30, '#5d6575');
    for (let i = 0; i < 9; i++) { const y = y0 + i * (h / 9), q = 0.6 + 0.4 * Math.sin(t * 2 + i); ar(ctx, x0, y + 4, w, h / 9 - 10, 8, mistCor('#b84a1a', '#ffb040', q * 0.8)); rt(ctx, x0, y + h / 9 - 10, w, 4, '#ffe0a0'); }
    luz(x0 + w / 2, y0 + h / 2, 520, 'rgba(255,150,60,1)', 0.35);
    for (const s of [-1, 1]) { const x = s < 0 ? x0 - 60 : x0 + w + 60; ar(ctx, x - 26, y0 + 60, 52, h - 120, 10, s < 0 ? '#e04f5f' : '#3a6ad8'); texto(s < 0 ? '+' : '−', x, y0 + 30, 50, '#ffffff'); }
    particulas(14, (i, a, b) => { const q = (t * 2.4 + a) % 1; const y = y0 + b * h; ln(ctx, x0 - 34 + q * (w + 68) - 40, y, x0 - 34 + q * (w + 68), y + Math.sin(i + t * 20) * 10, 4, 'rgba(160,220,255,0.9)'); });
    // uma molécula entra pela esquerda, para no meio e se parte: o O sobe, o CO desce
    const c = (t * 0.55) % 1, mx = x0 + w / 2, my = y0 + h / 2;
    if (c < 0.4) molecula(lerp(-60, mx, sv(c / 0.4)), my, 34, 'co2', 0);
    else { const q = sv((c - 0.4) / 0.6); molecula(mx + 54, lerp(my, y0 - 140, q), 30, 'o2', q * 2, 1); molecula(mx - 30, lerp(my, y0 + h + 140, q), 30, 'co', -q, 1); if (c < 0.5) luz(mx, my, 160, 'rgba(255,255,220,1)', 1 - (c - 0.4) * 10); }
    return () => { painelNum(70, 380, 300, 130, 'TEMPERATURA', '800 °C', '#ffb040'); soltarTags(tags, 1); };
  };
  // os tanques enchendo de azul; a colona confere o manômetro e gira a válvula
  CENAS.vrTanques = (t, k) => {
    const tags = []; salaNova({ faixa: '#3a6ad8', parede: '#e4e8ef', parede2: '#b0b8c6' });
    const n = 0.2 + sv(k) * 0.65; cano([[-20, 480], [W + 20, 480]], 34, t, '#aeb6c4', (x, y) => molecula(x, y, 10, 'o2'), 0.35, 12);
    for (let i = 0; i < 3; i++) { tanque(120 + i * 300, 620, 220, 640, Math.min(1, n + i * 0.05), '#4aa8e8', 'O2', t); ln(ctx, 230 + i * 300, 620, 230 + i * 300, 480, 18, '#8e96a6'); el(ctx, 230 + i * 300, 560, 24, 24, '#e04f5f'); }
    medidor(930, 1300, 80, n, 'O2', '#2bb673');
    const p = de('energia', 0), m = { x: 790, y: 1100 }; operario(tags, p, 900, 1400, 2.6, { dir: -1, mF: { x: 820 + Math.sin(t * 2) * 10, y: 1060 }, mT: { x: 800, y: 1110 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(`TANQUES: ${Math.round(n * 100)}%`, 440, COR.agua, 34); };
  };
  // o gás venenoso (monóxido de carbono) vai por outro cano, com faixa de perigo, até a caixa que trata e solta lá fora
  CENAS.vrVeneno = (t, k) => {
    const tags = []; rt(ctx, 0, 0, W, H, grad(0, H, '#1b2233', '#2a3346', '#141a26')); equipSala(t, true, [[50, 330]]);
    cano([[-20, 760], [420, 760], [420, 1000], [620, 1000]], 44, t, '#c9a040', (x, y, j) => molecula(x, y, 13, 'co', t + j), 0.3, 8); listras(150, 735, 200, 18);
    ar(ctx, 600, 820, 360, 420, 28, '#4a505e'); ar(ctx, 620, 840, 320, 380, 20, '#2a3140'); listras(620, 840, 320, 30); texto('TRATAMENTO', 780, 930, 32, '#ffffff', { contorno: false });
    for (let i = 0; i < 6; i++) rt(ctx, 650 + i * 46, 980, 26, 200, mistCor('#3a3f4b', '#ff8a3a', 0.4 + 0.3 * Math.sin(t * 3 + i)));
    cano([[780, 820], [780, 560], [W + 20, 560]], 30, t, '#8e96a6', (x, y, j) => molecula(x, y, 10, 'co2', j), 0.3, 6);
    const p = de('ciencia', 2), m = { x: 520, y: 1060 }; operario(tags, p, 380, 1390, 2.7, { dir: 1, mF: m, mT: { x: m.x - 20, y: m.y + 20 } }, t); ferramenta('sensor', m, -0.3, 2.6, { tela: '#5a1a1a', ponta: '#ff5a5a' });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('⚠ MONÓXIDO DE CARBONO', 440, '#ff8a5a', 32); };
  };

  // ================================================================== 3 · GELO VIRA ÁGUA
  // corte do chão: a broca do extrator desce na areia e sobe trazendo blocos de gelo azul
  CENAS.vrGelo = (t, k) => {
    const tags = [], sup = 820; ceuDia(sup); morros(780, '#c4825a', 90, 3);
    rt(ctx, 0, sup, W, 160, grad(sup, sup + 160, '#c98a5e', '#a86a48')); rt(ctx, 0, sup + 160, W, H, grad(sup + 160, H, '#7fa6c4', '#3a5a78', '#1a2a3a'));
    particulas(40, (i, a, b, c) => { const x = a * W, y = sup + 200 + b * 700; pol(ctx, [[x, y - 20 - c * 20], [x + 14, y], [x, y + 20 + c * 10], [x - 14, y]], i % 2 ? 'rgba(220,245,255,0.6)' : 'rgba(160,210,240,0.5)'); });
    const bx = 540, fundo = sup + 160 + 260 + Math.sin(t * 0.8) * 40; ar(ctx, bx - 90, sup - 420, 180, 420, 16, '#e8742a'); ar(ctx, bx - 70, sup - 400, 140, 60, 10, '#ffd080');
    rt(ctx, bx - 26, sup - 340, 52, fundo - sup + 340, '#aeb6c4'); for (let y = sup; y < fundo; y += 40) ln(ctx, bx - 26, y + ((t * 120) % 40), bx + 26, y + 20 + ((t * 120) % 40), 6, '#5d6575');
    pol(ctx, [[bx - 40, fundo], [bx + 40, fundo], [bx, fundo + 70]], '#dfe3ea'); luz(bx, fundo + 30, 160, 'rgba(200,240,255,1)', 0.5);
    particulas(8, (i, a) => { const q = (t * 0.35 + a) % 1, y = lerp(fundo, sup - 330, q); if (y < sup - 20) return; ar(ctx, bx + 34, y - 20, 46, 40, 6, 'rgba(200,240,255,0.9)'); ar(ctx, bx + 40, y - 16, 14, 10, 4, '#ffffff'); });
    cano([[bx + 90, sup - 360], [900, sup - 360], [900, sup - 60]], 30, t, '#8e96a6');
    operario(tags, de('geologia', 0), 210, sup + 8, 2.6, { dir: 1, mF: { x: 300, y: sup - 230 }, mT: { x: 290, y: sup - 210 } }, t); ferramenta('controle', { x: 300, y: sup - 230 }, 0, 2.8);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('GELO A 2 METROS', 1520, '#bfe8ff', 34); };
  };
  // o gelo cai no tanque quente, derrete marrom e atravessa as camadas do filtro até sair transparente no copo
  CENAS.vrDerrete = (t, k) => {
    const tags = []; salaNova({ faixa: '#3fa0d0', parede: '#dfe8f0', parede2: '#a8b8c8' });
    const x0 = 120, y0 = 540, w = 330, h = 440; ar(ctx, x0 - 14, y0 - 14, w + 28, h + 28, 26, '#7d8597'); ar(ctx, x0, y0, w, h, 18, '#2a3140');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 18); ctx.clip(); rt(ctx, x0, y0 + h * 0.45, w, h, '#8a6a4a');
    particulas(6, (i, a, b) => { const q = (t * 0.25 + a) % 1, s = 1 - q; ar(ctx, x0 + 40 + b * 230, y0 + h * 0.45 - 30 + q * 50, 60 * s + 8, 50 * s + 6, 8, 'rgba(210,240,255,0.9)'); }); ctx.restore();
    for (let i = 0; i < 5; i++) ln(ctx, x0 + 30 + i * 66, y0 + h + 6, x0 + 30 + i * 66, y0 + h + 30, 10, mistCor('#ff6a2a', '#ffd080', 0.5 + 0.5 * Math.sin(t * 6 + i)));
    const fx = 620, cam = [['#c9a070', 'AREIA'], ['#3a3f4b', 'CARVÃO'], ['#e8ebf1', 'MEMBRANA']];
    cano([[x0 + w, y0 + h - 60], [fx + 90, y0 + h - 60], [fx + 90, y0 + 20]], 26, t, '#8e96a6', (x, y) => el(ctx, x, y, 7, 7, '#a8805a'), 0.4, 8);
    cam.forEach(([c, nome], i) => { const y = 620 + i * 150; ar(ctx, fx, y, 300, 130, 14, c); texto(nome, fx + 150, y + 65, 28, i === 1 ? '#ffffff' : '#1b2233', { contorno: false }); });
    particulas(12, (i, a) => { const q = (t * 0.6 + a) % 1, y = 560 + q * 520; el(ctx, fx + 40 + (i * 23) % 220, y, 7, 9, mistCor('#a8805a', '#8fd8ff', clamp((y - 600) / 450))); });
    pol(ctx, [[fx + 100, 1100], [fx + 200, 1100], [fx + 190, 1250], [fx + 110, 1250]], 'rgba(220,240,255,0.4)'); rt(ctx, fx + 112, 1250 - sv(k) * 120, 76, sv(k) * 118, '#8fd8ff');
    const p = de('ciencia', 3), m = { x: 560, y: 1130 }; operario(tags, p, 470, 1420, 2.5, { dir: 1, mF: m, mT: { x: m.x - 20, y: m.y + 20 } }, t); ferramenta('tablet', m, 0, 2.5, { tela: '#1f6a4a', linhas: true });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (k > 0.6) selo('ÁGUA LIMPA', 440, COR.agua, 36); };
  };

  // ================================================================== 4 · ÁGUA VIRA AR
  // a cuba da eletrólise: a Dra. Lia liga a chave; num lado sobem bolhas de oxigênio, no outro o DOBRO de bolhas de hidrogênio
  CENAS.vrEletrolise = (t, k, cena) => {
    const liga = palT(cena, /^eletricidade/i, 0.2) + 0.2, on = clamp((t - liga) / 0.4);
    rt(ctx, 0, 0, W, H, grad(0, H, '#1b2a3a', '#24384c', '#101a26'));
    const x0 = 170, y0 = 760, w = 740, h = 560; ar(ctx, x0 - 16, y0 - 16, w + 32, h + 32, 30, '#7d8597');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 22); ctx.clip(); rt(ctx, x0, y0, w, h, 'rgba(120,200,240,0.35)'); rt(ctx, x0, y0 + 90, w, h, grad(y0 + 90, y0 + h, '#5ab4e6', '#2a78b8'));
    for (const [ex, n, tipo] of [[x0 + 200, 7, 'o2'], [x0 + w - 200, 14, 'h2']]) particulas(n, (i, a, b) => { const q = (t * 0.5 + a) % 1; if (on <= 0) return; const y = lerp(y0 + h - 60, y0 + 100, q), x = ex + (b - 0.5) * 90 + Math.sin(t * 4 + i) * 8; bolha(x, y, tipo === 'o2' ? 16 : 11); });
    ctx.restore();
    for (const [ex, cor, rot] of [[x0 + 200, '#e04f5f', '+'], [x0 + w - 200, '#3a6ad8', '−']]) { rt(ctx, ex - 22, y0 - 120, 44, h - 20, '#5d6575'); rt(ctx, ex - 22, y0 - 120, 44, 40, cor); texto(rot, ex, y0 - 160, 50, '#ffffff'); }
    ln(ctx, x0 + 200, y0 - 120, x0 + 200, y0 - 230, 10, '#e04f5f'); ln(ctx, x0 + w - 200, y0 - 120, x0 + w - 200, y0 - 230, 10, '#3a6ad8'); ln(ctx, x0 + 200, y0 - 230, x0 + w - 200, y0 - 230, 10, '#3a3f4b');
    ar(ctx, W / 2 - 70, y0 - 290, 140, 120, 16, '#22262e'); texto(on > 0.5 ? 'ON' : 'OFF', W / 2, y0 - 230, 40, on > 0.5 ? '#4ed37a' : '#ff5a5a', { contorno: false });
    if (on > 0) particulas(10, (i, a) => { const q = (t * 2 + a) % 1; el(ctx, lerp(x0 + 200, x0 + w - 200, q), y0 - 230, 7, 7, '#9fe0ff'); });
    const mao = { x: W / 2 - 40 + (on > 0 ? 0 : 20), y: y0 - 250 }; gente(150, y0 + 40, 3.1, { ...LIA, dir: 1, boca: on > 0.5 ? 'sorri' : 'o', maoF: { x: (mao.x - 150) / 3.1, y: (mao.y - y0 - 40) / 3.1 } });
    return () => {
      tagNome({ nome: 'Dra. Lia' }, 150, y0 + 40 - 128 * 3.1 - 20, faixa(k, 0.02, 0.1));
      if (on > 0.5) { molecula(x0 + 200, y0 + h + 120, 26, 'o2'); texto('OXIGÊNIO', x0 + 200, y0 + h + 180, 30, '#ffffff'); molecula(x0 + w - 200, y0 + h + 120, 30, 'h2'); texto('HIDROGÊNIO', x0 + w - 200, y0 + h + 180, 30, '#ffffff'); }
    };
  };
  // o hidrogênio vai para o tanque do posto; o rover encosta, o colono pluga a mangueira e o painel do tanque sobe
  CENAS.vrCombustivel = (t, k) => {
    const tags = []; ceuDia(1050); morros(980, '#cc8a5e', 100, 5); horizonteColonia(990, t); chao(1180);
    tanque(90, 640, 240, 620, 0.5 + 0.3 * sv(k), '#f2f5fa', 'H2', t); cano([[330, 1100], [520, 1100]], 22, t, '#8e96a6', (x, y) => molecula(x, y, 8, 'h2'), 0.5, 6);
    const rx = 780, ry = 1300; ar(ctx, rx - 240, ry - 210, 480, 150, 40, '#e8ebf1'); ar(ctx, rx - 210, ry - 300, 260, 110, 30, '#dfe3ea'); ar(ctx, rx - 190, ry - 286, 220, 70, 20, '#7fb4d8'); rt(ctx, rx - 240, ry - 120, 480, 14, '#e8742a');
    for (const wx of [rx - 160, rx, rx + 160]) { el(ctx, wx, ry - 40, 54, 54, '#2a2d36'); el(ctx, wx, ry - 40, 22, 22, '#8e96a6'); }
    const m = { x: 520, y: 1100 }; mangueira({ x: 520, y: 1100 }, { x: rx - 240, y: ry - 150 }, '#3a3f4b');
    operario(tags, de('rover', 0), 470, 1360, 2.6, { dir: 1, mF: { x: 540, y: 1110 }, mT: { x: 520, y: 1130 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('COMBUSTÍVEL DO ROVER', 440, COR.ouro, 32); };
  };

  window.VR = { sv, de, tagsSo, curva, palT, ceuDia, chao, predio, molecula, cano, tanque, medidor, painelNum, bolha, capaceteGrande };
})();
