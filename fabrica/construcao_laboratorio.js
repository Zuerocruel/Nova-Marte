// Operação Marte Zero · "Como se constrói um LABORATÓRIO em Marte?" — primeiro da série na ARTE NOVA.
// Usa as ferramentas do cenas_novas.js (KIT_NOVO: colonos, crachás, cenários) e só o HUD e a legenda do construcao.js.
// Cada etapa é dividida em tomadas pela palavra falada (TOMADAS). Nada aqui repete as cenas dos eps. 18 e 19.
(() => {
  const { A, hashN, el, rt, ar, ln, pol, grad, faixa, luz, roupa, LIA, VEGA, selo, mistCor, CHAO, ceuMarte, morros, salaNova, gente, particulas,
    rob, equipe, tagNome, operario, soltarTags, ferramenta, mangueira, sombra, chaoMarte, horizonteColonia, poeiraNoAr, parafuso, listras, equipSala, pedraBrilho, batida, estrelas, CENAS } = KIT_NOVO;
  const sv = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const eng = (i) => equipe(['engenharia'], 1, i)[0], de = (cargo, i = 0) => equipe([cargo], 1, i)[0];
  const tagsSo = (tags, k) => () => soltarTags(tags, faixa(k, 0.02, 0.1));
  const curva = (pts, l, cor) => { ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); };
  const viga2 = (pts, l) => { curva(pts, l + 5, '#3a4050'); curva(pts, l, '#aeb6c4'); curva(pts.map(([x, y]) => [x - l * 0.2, y - l * 0.2]), l * 0.28, '#f2f5fa'); };   // aço com brilho
  const palT = (cena, re, f) => { const w = (cena.palavras || []).find((q) => re.test(q.p)); return w ? w.i : lerp(cena.ini, cena.fim, f); };
  const ceuDia = (y = 900) => { ceuMarte(y, ['#a86048', '#dc9a6c', '#f8d6ae']); el(ctx, 860, 520, 42, 42, '#fff6dc'); luz(860, 520, 420, 'rgba(255,225,170,0.8)', 0.8); };
  const poeira = (x, y, t, n, w, forca = 1) => { particulas(n, (i, a, b, c) => { const q = (t * 0.9 + a) % 1; ctx.globalAlpha = (1 - q) * 0.5 * forca; el(ctx, x + (b - 0.5) * w * (0.4 + q), y - q * (60 + c * 90), 12 + q * 34, 10 + q * 24, i % 2 ? '#d89a6a' : '#b8754c'); }); ctx.globalAlpha = 1; };
  const predio = (cx, base, z, p, t, on = true, escuro = 0) => {   // o MESMO prédio do mapa, ampliado
    const o = EP.mundo.obras.find((x) => x.slug === 'laboratorio');
    ctx.save(); ctx.translate(cx - 32 * z, base - 48 * z); ctx.scale(z, z); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (escuro) ctx.filter = `brightness(${1 - escuro})`;
    A.predioNovo(ctx, { ...o, x: 0, y: 0, status: p >= 1 ? 'concluida' : 'em_obra' }, p, on, 12, t); ctx.restore();
  };

  /** A pedra de perto: a mesma forma da pedraBrilho (três cristais na rocha), com facetas, veios e brilho por dentro. */
  function pedraPerto(x, y, s, p) {
    luz(x, y - s * 0.4, s * 2.6, 'rgba(70,240,210,1)', 0.2 + p * 0.35);
    for (const [dx, dy, h, w] of [[-0.72, 0.22, 0.5, 0.15], [0.76, 0.24, 0.55, 0.15], [-0.45, 0.1, 0.9, 0.26], [0.5, 0.1, 0.95, 0.26], [0.05, -0.1, 1.4, 0.32]]) {
      const bx = x + dx * s, by = y + (dy + 0.12) * s, W2 = w * s, hh = h * s, c = (a, b) => mistCor(a, b, p * 0.75);
      const g = ctx.createLinearGradient(0, by - hh, 0, by); g.addColorStop(0, c('#37cdb0', '#e8fffa')); g.addColorStop(0.6, c('#1c9c86', '#8ff8e2')); g.addColorStop(1, c('#0f5f58', '#4fe0c6'));
      pol(ctx, [[bx - W2, by], [bx - W2 * 0.75, by - hh * 0.68], [bx, by - hh], [bx + W2 * 0.75, by - hh * 0.68], [bx + W2, by]], g);
      pol(ctx, [[bx, by - hh], [bx + W2 * 0.75, by - hh * 0.68], [bx + W2, by], [bx + W2 * 0.2, by]], 'rgba(4,60,66,0.42)');
      pol(ctx, [[bx - W2 * 0.75, by - hh * 0.68], [bx, by - hh], [bx - W2 * 0.12, by - hh * 0.6]], 'rgba(255,255,255,0.35)');
      pol(ctx, [[bx - W2 * 0.12, by - hh * 0.6], [bx + W2 * 0.75, by - hh * 0.68], [bx, by - hh]], 'rgba(255,255,255,0.12)');
      ln(ctx, bx - W2 * 0.12, by - hh * 0.6, bx + W2 * 0.04, by - hh * 0.06, Math.max(2, s * 0.014), `rgba(235,255,250,${0.35 + p * 0.5})`);
      ln(ctx, bx - W2 * 0.62, by - hh * 0.5, bx - W2 * 0.7, by - hh * 0.16, Math.max(2, s * 0.02), 'rgba(255,255,255,0.4)');
    }
    const R = [[-1, 0.5], [-0.94, 0.16], [-0.66, -0.02], [-0.3, 0.12], [0.02, 0.2], [0.34, 0.06], [0.66, 0.0], [0.95, 0.18], [1.02, 0.5], [0.6, 0.58], [-0.55, 0.58]].map(([a, b]) => [x + a * s, y + b * s]);
    pol(ctx, R, '#54353c'); const f = (l, cor) => pol(ctx, l.map(([a, b]) => [x + a * s, y + b * s]), cor);
    f([[-0.94, 0.16], [-0.66, -0.02], [-0.3, 0.12], [-0.5, 0.32]], '#7a5054'); f([[0.02, 0.2], [0.34, 0.06], [0.66, 0.0], [0.4, 0.3]], '#70484e'); f([[-0.5, 0.32], [-0.3, 0.12], [0.02, 0.2], [0.4, 0.3], [0.1, 0.46]], '#62404a'); f([[0.4, 0.3], [0.66, 0.0], [0.95, 0.18], [1.02, 0.5], [0.6, 0.58]], '#422a33'); f([[-1, 0.5], [-0.5, 0.32], [0.1, 0.46], [-0.55, 0.58]], '#3a242c');
    for (const l of [[[-0.5, 0.32], [-0.2, 0.36], [0.1, 0.46]], [[0.4, 0.3], [0.62, 0.36], [0.7, 0.5]]]) curva(l.map(([a, b]) => [x + a * s, y + b * s]), Math.max(2, s * 0.016), mistCor('#1c6a60', '#9dffe9', p));
  }

  // ================================================================== ABERTURA
  // a pedra enorme, no escuro, acendendo no compasso; anéis de luz saem dela a cada batida
  CENAS.lbPedra = (t, k) => {
    const p = batida(t * 0.95), cy = 900;
    rt(ctx, 0, 0, W, H, grad(0, H, '#080d1a', '#0c1c28', '#05070d'));
    for (let i = 0; i < 4; i++) { const q = ((t * 1.09 + i) / 4) % 1; ctx.globalAlpha = (1 - q) * 0.4; ctx.strokeStyle = '#6fffe0'; ctx.lineWidth = 10 * (1 - q) + 2; ctx.beginPath(); ctx.ellipse(W / 2, cy, 180 + q * 560, 180 + q * 560, 0, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; luz(W / 2, cy - 60, 640, 'rgba(60,230,200,1)', 0.25 + p * 0.6);
    el(ctx, W / 2, cy + 190, 400, 60, '#101a26'); ar(ctx, 170, cy + 180, 740, 70, 30, '#1d2a38'); rt(ctx, 200, cy + 186, 680, 5, mistCor('#2a4050', '#9dffe9', p));
    pedraPerto(W / 2, cy + 70, 270 * (1 + p * 0.03) + k * 20, p);
    particulas(46, (i, a, b, c) => { const q = (t * 0.25 + a) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * (0.3 + p * 0.6); el(ctx, 120 + b * 840, 1200 - q * 820, 2 + c * 4, 2 + c * 4, '#9dffe9'); });
  };
  function morroLab(t, noite = 0) {   // o morro alto do Laboratório, com as dunas atrás
    noite = noite > 0.5 ? 1 : 0;
    if (noite) { ceuMarte(1150, ['#150f30', '#4a2a50', '#a85a50']); estrelas(110, 800); } else { ceuDia(1100); }
    morros(930, noite ? '#5a2c3c' : '#cc8258', 130, 2); morros(1030, noite ? '#4a2230' : '#b8693f', 90, 5); horizonteColonia(1010, t);
    ctx.fillStyle = grad(1080, H, noite ? '#7a3c30' : '#c8764a', noite ? '#2a1418' : '#6a301e'); ctx.beginPath(); ctx.moveTo(-20, 1330); ctx.quadraticCurveTo(220, 1130, 420, 1120); ctx.lineTo(760, 1120); ctx.quadraticCurveTo(900, 1140, 1100, 1320); ctx.lineTo(1100, H); ctx.lineTo(-20, H); ctx.fill();
    curva([[60, 1262], [220, 1170], [420, 1124], [760, 1124], [900, 1168], [1060, 1290]], 5, noite ? '#b86a50' : '#eeb07c'); chaoMarte(1260, 4, false);
  }
  // o Laboratório pronto, à noite; a fita volta e ele some de cima para baixo, até sobrar só o morro
  CENAS.lbRebobina = (t, k) => {
    const q = sv(faixa(k, 0.22, 0.88)); morroLab(t, 1 - q);
    if (q < 1) predio(W / 2, 1215, 11, Math.max(0.02, 1 - q), t, q < 0.1); if (q <= 0) luz(W / 2, 1000, 560, 'rgba(120,210,255,0.5)', 0.5);
    return () => { if (q > 0 && q < 1) { ctx.globalAlpha = 0.3; for (let y = 0; y < H; y += 24) rt(ctx, Math.sin(y + t * 60) * 12, y, W, 10, (Math.floor(y / 24 + t * 30) % 3) ? '#ffffff22' : '#00000044'); ctx.globalAlpha = 1; texto('◀◀ VOLTANDO NO TEMPO', W / 2, 560, 34, '#ffffff'); } };
  };

  // ================================================================== 1 · TOPO DO MORRO
  // a Vega marreta a baliza enquanto um colono a segura, agachado; a fita já liga as outras estacas; as dunas ao fundo
  CENAS.lbBaliza = (t, k) => {
    const tags = [], q = (t * 0.85) % 1, bate = q < 0.3 ? 1 - sv(q / 0.3) : sv((q - 0.3) / 0.7), fundo = clamp(k * 1.1) * 46;
    ceuDia(1000); morros(800, '#d49468', 170, 1); morros(900, '#c07a4c', 120, 4); morros(980, '#ad6239', 80, 7);
    for (let i = 0; i < 5; i++) curva([[560 + i * 120, 900 + i * 14], [640 + i * 120, 870 + i * 14], [760 + i * 120, 905 + i * 14]], 4, 'rgba(255,220,170,0.45)');
    ctx.fillStyle = grad(1120, H, '#cf7c4e', '#6a301e'); ctx.beginPath(); ctx.moveTo(-10, 1290); ctx.quadraticCurveTo(540, 1110, 1090, 1270); ctx.lineTo(1090, H); ctx.lineTo(-10, H); ctx.fill(); chaoMarte(1250, 2);
    const est = [[130, 1250], [960, 1245], [610, 1260 + fundo * 0.4]];
    for (const [x, y] of est.slice(0, 2)) { rt(ctx, x - 7, y - 130, 14, 130, '#e8ebf1'); rt(ctx, x - 7, y - 130, 14, 36, '#e2603b'); pol(ctx, [[x + 7, y - 128], [x + 70 + Math.sin(t * 5) * 6, y - 108], [x + 7, y - 88]], '#ffc83d'); }
    const ex = 610, topo = 1060 + fundo; rt(ctx, ex - 9, topo, 18, 1260 - topo, '#e8ebf1'); rt(ctx, ex - 9, topo, 18, 40, '#e2603b'); el(ctx, ex, 1262, 34, 10, '#7a3a22');
    ctx.setLineDash([26, 18]); curva([[130, 1150], [ex, topo + 70], [960, 1145]], 6, '#ffc83d'); ctx.setLineDash([]);
    operario(tags, eng(0), 790, 1290, 3.3, { dir: -1, pose: 'agacha', mF: { x: ex + 12, y: topo + 92 }, mT: { x: ex + 12, y: topo + 120 }, tronco: 0.12 }, t);
    const vx = 380, vy = 1285, s = 3.5, mao = { x: 470 - bate * 60, y: topo + 6 - bate * 190 }; sombra(vx, vy, 90);
    gente(vx, vy, s, { ...VEGA, capacete: true, dir: 1, tronco: 0.16 - bate * 0.2, maoF: { x: (mao.x - vx) / s, y: (mao.y - vy) / s }, maoT: { x: (mao.x - 24 - vx) / s, y: (mao.y + 16 - vy) / s } });
    const a = -bate * 0.9, px = mao.x + Math.cos(a) * 130, py = mao.y + Math.sin(a) * 130; ln(ctx, mao.x - 20 * Math.cos(a), mao.y - 20 * Math.sin(a), px, py, 14, '#8a5a34');
    ctx.save(); ctx.translate(px, py); ctx.rotate(a); ar(ctx, -26, -44, 52, 82, 10, '#5d6575'); rt(ctx, -26, 22, 52, 14, '#aeb4c0'); ctx.restore();
    if (q > 0.28 && q < 0.42) { luz(ex, topo, 130, 'rgba(255,240,190,1)', 0.8); poeira(ex, 1262, t, 8, 160); } poeiraNoAr(t, 40);
    return () => { tagNome({ nome: 'Comandante Vega' }, vx - 60, vy - 128 * s, faixa(k, 0.02, 0.1)); soltarTags(tags, faixa(k, 0.02, 0.1)); };
  };
  /** Trator de lado (novo): esteira com rodas, capô, cabine com o colono dentro e lâmina. Âncora: chão, meio da esteira. */
  function trator(x, y, s, t, dir, p, anda) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); const g = t * 5 * anda;
    el(ctx, 0, 4, 130, 12, 'rgba(40,14,8,0.35)'); ar(ctx, -104, -62, 200, 62, 30, '#22262e'); ar(ctx, -94, -52, 180, 42, 21, '#3a3f4b');
    for (let i = 0; i < 12; i++) { const u = ((i / 12 + g * 0.06) % 1) * 190 - 98; rt(ctx, u, -64, 9, 6, '#5d6575'); rt(ctx, -u - 8, -4, 9, 6, '#5d6575'); }
    for (const rx of [-70, -24, 22, 66]) { el(ctx, rx, -30, 19, 19, '#8e96a6'); el(ctx, rx, -30, 8, 8, '#3a3f4b'); for (let j = 0; j < 3; j++) el(ctx, rx + Math.cos(g + j * 2.1) * 13, -30 + Math.sin(g + j * 2.1) * 13, 2.6, 2.6, '#3a3f4b'); }
    ar(ctx, -90, -110, 180, 54, 12, '#f2b826'); ar(ctx, -90, -110, 180, 14, 8, '#ffd96a'); ar(ctx, 10, -138, 82, 42, 12, '#e5a81c'); ar(ctx, 10, -138, 82, 12, 8, '#ffd96a'); for (let i = 0; i < 5; i++) rt(ctx, 32 + i * 10, -120, 4, 18, '#7a5610');
    rt(ctx, 60, -178, 10, 44, '#4a505e'); ar(ctx, -76, -206, 86, 104, 12, '#f2b826'); ar(ctx, -66, -194, 66, 70, 8, '#8fc4da');
    ctx.save(); ctx.beginPath(); ctx.roundRect(-66, -194, 66, 70, 8); ctx.clip(); gente(-42, -46, 1.05, { ...roupa(p.seed), capacete: true, dir: 1, maoF: { x: 26, y: -66 } }); ctx.restore();
    pol(ctx, [[-56, -194], [-40, -194], [-62, -124], [-66, -124], [-66, -160]], 'rgba(255,255,255,0.4)'); ar(ctx, -82, -216, 98, 14, 6, '#ffd96a'); el(ctx, -34, -222, 8, 7, Math.floor(t * 4) % 2 ? '#ffb040' : '#a85a10');
    ln(ctx, 30, -60, 124, -44, 13, '#5d6575'); ln(ctx, 70, -92, 122, -64, 9, '#c3c9d4'); pol(ctx, [[120, -88], [142, -92], [130, -40], [150, 2], [126, 2], [112, -40]], '#c3c9d4'); pol(ctx, [[142, -92], [148, -90], [137, -40], [156, 2], [150, 2], [130, -40]], '#f6f8fb');
    ctx.restore(); if (anda) particulas(10, (i, a, b) => { const q = (t * 1.2 + a) % 1; ctx.globalAlpha = (1 - q) * 0.35; el(ctx, x + dir * 64 * s - dir * q * 40, y - 180 * s - q * 110, 8 + q * 22, 8 + q * 20, '#5a4a48'); }); ctx.globalAlpha = 1;
  }
  // o morro de lado, com as camadas: a cada passada o trator abre mais um degrau e empurra a terra para a calha
  CENAS.lbDegraus = (t, k) => {
    const tags = [], NIV = [925, 1005, 1085], INI = [-50, 400, 500], FIMX = 900;
    ceuDia(1100); morros(960, '#cc8a5e', 120, 3); morros(1060, '#b06a42', 80, 6);
    const n = 1, f = clamp(k) * 0.75, ida = sv(f / 0.74), volta = 0;   // só o terceiro degrau: uma passada calma
    const x0 = INI[n + 1] + 60, tx = lerp(lerp(x0, FIMX - 190, ida), INI[n + 1] - 20, volta), lam = f < 0.76 ? tx + 150 : FIMX;
    const nat = (x) => 1270 - 420 * Math.exp(-(((x - 560) / 330) ** 2));
    const nivel = (x) => { let y = Math.max(nat(x), x > INI[0] ? NIV[0] : 0); if (n === 1 && x > INI[1]) y = Math.max(y, NIV[1]); if (x > INI[n + 1] && x < lam) y = Math.max(y, NIV[n + 1]); return y; };
    const pts = []; for (let x = -10; x <= W + 10; x += 5) pts.push([x, nivel(x)]);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-10, H); pts.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.lineTo(W + 10, H); ctx.clip(); rt(ctx, 0, 800, W, H, grad(850, 1500, '#cf7c4e', '#a3542f', '#5a2a1c'));
    for (let i = 0; i < 9; i++) { const c = []; for (let x = -10; x <= W + 10; x += 30) c.push([x, 900 + i * 62 + Math.sin(x * 0.008 + i) * 14]); curva(c, 12 + (i % 3) * 9, i % 2 ? 'rgba(90,36,20,0.28)' : 'rgba(240,180,130,0.2)'); } chaoMarte(1290, 3, false); ctx.restore(); curva(pts, 7, '#f0b27e');
    const ty = NIV[n + 1]; if (f < 0.76) { const m = 30 + ida * 46; for (let i = 0; i < 9; i++) el(ctx, lam + 6 + hashN(i, 1) * m, ty - 8 - hashN(i, 2) * m * 0.8, 20 + hashN(i, 3) * 20, 15 + hashN(i, 4) * 14, i % 2 ? '#b8653f' : '#8e4628'); poeira(lam + 20, ty, t, 14, 130); }
    // a calha que espera a terra na borda da direita
    pol(ctx, [[850, 1075], [895, 1062], [1110, 1225], [1110, 1275]], '#8e96a6'); curva([[895, 1062], [1110, 1225]], 8, '#e8ebf1'); particulas(22, (i, a, b) => { const q = (t * 0.8 + a) % 1; el(ctx, 870 + q * 240, 1064 + q * 180 + (b - 0.5) * 20, 9, 7, i % 2 ? '#a85634' : '#cf7c4e'); });
    const px = de('rover', 0); trator(tx, ty, 1.12, t, 1, px, volta > 0 ? -1 : 1);
    operario(tags, eng(1), 180, nivel(180) + 8, 2.5, { dir: 1, maoF: { x: 26, y: -92 + Math.sin(t * 4) * 14 }, maoT: { x: -20, y: -60 } }, t); poeiraNoAr(t, 50);
    return () => { tagNome(px, tx - 30, ty - 300, faixa(k, 0.02, 0.1)); soltarTags(tags, faixa(k, 0.02, 0.1)); selo(`DEGRAU ${n + 2} DE 3`, 440, COR.ouro, 30); };
  };
  // a terra escorrega pela calha e vira rampa; dois colonos socam a rampa com os pés e o soquete
  CENAS.lbCalha = (t, k) => {
    const tags = [], cresce = sv(faixa(k, 0, 0.95));
    ceuDia(1100); morros(1000, '#cc8a5e', 110, 8); horizonteColonia(1010, t);
    pol(ctx, [[-10, 640], [150, 650], [260, 900], [420, 1200], [470, H], [-10, H]], '#a3542f'); pol(ctx, [[-10, 640], [150, 650], [230, 830], [-10, 860]], '#c8764a'); for (let i = 0; i < 6; i++) curva([[-10, 720 + i * 90], [170 + i * 45, 730 + i * 92]], 10, i % 2 ? 'rgba(80,30,18,0.3)' : 'rgba(240,180,130,0.2)');
    rt(ctx, 0, 1230, W, H, grad(1230, H, '#c27045', '#5a2a1c')); chaoMarte(1250, 6, false);
    const yR = (x) => 1245 - clamp((x - 360) / 120) * clamp((1120 - x) / 620) * 190 * (0.35 + 0.65 * cresce);
    const r = []; for (let x = 360; x <= 1100; x += 20) r.push([x, yR(x)]); ctx.fillStyle = grad(1050, 1300, '#d98a5a', '#9a4c2c'); ctx.beginPath(); ctx.moveTo(360, 1246); r.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.lineTo(1100, 1246); ctx.fill(); curva(r, 6, '#f2b888');
    for (const [x, y] of [[230, 745], [430, 905]]) { ln(ctx, x, y, x - 20, 1240, 14, '#5d6575'); ln(ctx, x + 30, y + 10, x + 50, 1240, 14, '#7d8597'); }
    pol(ctx, [[70, 560], [130, 560], [560, 930], [520, 985]], '#8e96a6'); particulas(90, (i, a, b, c) => { const q = (t * 0.55 + a) % 1; el(ctx, 100 + q * 435, 576 + q * 372 + (b - 0.5) * 34, 10 + c * 10, 8 + c * 8, ['#a85634', '#cf7c4e', '#8e4628'][i % 3]); });
    curva([[130, 556], [562, 926]], 10, '#eef1f6'); curva([[70, 566], [520, 988]], 10, '#c3c9d4'); listras(500, 925, 80, 14);
    particulas(30, (i, a, b) => { const q = (t * 1.1 + a) % 1; el(ctx, 540 + q * 34 + (b - 0.5) * 50, 950 + q * q * (yR(580) - 950), 9, 8, i % 2 ? '#a85634' : '#cf7c4e'); }); poeira(580, yR(580), t, 20, 200);
    [[730, 2, 0], [930, 3, 0.5]].forEach(([x, e, f]) => { const q = (t * 1.0 + f) % 1, sobe = q < 0.25 ? 1 - sv(q / 0.25) : sv((q - 0.25) / 0.75), y = yR(x), hx = x - 92, hy = yR(hx) - 176 - sobe * 62;
      ln(ctx, hx, hy - 30, hx, hy + 130, 13, '#8a5a34'); ar(ctx, hx - 36, hy + 126, 72, 46, 6, '#5d6575'); rt(ctx, hx - 36, hy + 162, 72, 10, '#aeb4c0'); if (q > 0.2 && q < 0.4) poeira(hx, yR(hx), t, 8, 110);
      operario(tags, eng(e), x, y + 8, 2.9, { dir: -1, tronco: 0.14, mF: { x: hx + 4, y: hy }, mT: { x: hx + 4, y: hy + 44 } }, t); });
    poeiraNoAr(t, 50); return tagsSo(tags, k);
  };

  // ================================================================== 2 · LAJE SOBRE MOLAS
  // corte do chão: o robô pisa, o colono aperta o geofone; uma varredura desce e desenha a rocha firme, linha por linha
  CENAS.lbEco = (t, k) => {
    const tags = [], sup = 900, v = faixa(k, 0.15, 0.8), yv = lerp(sup, 1420, v), achou = v >= 0.85;
    ceuDia(sup); morros(850, '#c4825a', 90, 3); rt(ctx, 0, sup, W, H, grad(sup, 1500, '#c47248', '#8a4a30', '#4a2a22')); rt(ctx, 0, sup, W, 12, '#eeb07c');
    particulas(80, (i, a, b, c) => el(ctx, a * W, sup + 30 + b * 260, 6 + c * 14, 5 + c * 9, i % 2 ? 'rgba(70,28,16,0.45)' : 'rgba(230,160,120,0.3)'));
    const topoR = (x) => 1190 + Math.sin(x * 0.008) * 40 + Math.sin(x * 0.027) * 14, R = []; for (let x = -10; x <= W + 10; x += 18) R.push([x, topoR(x)]);
    ctx.save(); ctx.beginPath(); ctx.rect(0, sup, W, yv - sup); ctx.clip(); pol(ctx, [...R, [W + 10, H], [-10, H]], '#4d4a58'); for (let i = 0; i < 26; i++) { const x = hashN(i, 3) * W, y = topoR(x) + 30 + hashN(i, 4) * 280; pol(ctx, [[x - 60, y], [x - 10, y - 24], [x + 60, y + 4], [x + 6, y + 26]], i % 2 ? '#5d5a6a' : '#3f3c4a'); } curva(R, 12, achou ? '#4ed37a' : '#ffc83d'); ctx.restore();
    if (v > 0 && v < 1) { luz(W / 2, yv, 620, 'rgba(120,255,220,0.4)', 0.4); ln(ctx, 0, yv, W, yv, 5, '#9dffe9'); }
    const bt = (t * 1.1) % 1; for (let j = 0; j < 3; j++) { const q = (bt + j / 3) % 1; ctx.globalAlpha = (1 - q) * 0.7; ctx.strokeStyle = '#ffe6a0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(540, sup, 40 + q * 460, 20 + q * 330, 0, 0.1, Math.PI - 0.1); ctx.stroke(); } ctx.globalAlpha = 1;
    rob(540, sup + 6 - Math.max(0, Math.sin(bt * Math.PI * 2)) * 10, 1.5, 1, {}, t);
    for (const x of [300, 800]) { pol(ctx, [[x - 10, sup], [x + 10, sup], [x, sup + 56]], '#aeb4c0'); ar(ctx, x - 20, sup - 34, 40, 36, 8, '#e8742a'); el(ctx, x, sup - 40, 6, 6, achou ? '#4ed37a' : '#ffc83d'); mangueira({ x, y: sup - 20 }, { x: 540, y: sup - 30 }, '#22262e'); }
    operario(tags, de('geologia', 0), 190, sup + 12, 2.7, { dir: 1, pose: 'ajoelha', tronco: 0.3, mF: { x: 296, y: sup - 42 }, mT: { x: 286, y: sup - 34 } }, t);
    const m = { x: 880, y: sup - 190 }; operario(tags, de('geologia', 1), 960, sup + 12, 2.7, { dir: -1, mF: { x: m.x - 20, y: m.y + 10 }, mT: { x: m.x + 24, y: m.y + 14 }, incl: 0.2 }, t); ferramenta('tablet', m, 0, 2.7, { tela: achou ? '#1f6a4a' : '#16304a', linhas: true });
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(achou ? 'ROCHA FIRME!' : 'ESCUTANDO O CHÃO...', 440, achou ? COR.ok : COR.ouro, 32); };
  };
  function mola(x, base, h, w) {   // mola helicoidal com as voltas de trás e da frente, sapatas e parafusos
    const n = 5, ph = h - 44; ar(ctx, x - w * 0.72, base - 22, w * 1.44, 22, 5, '#5d6575'); rt(ctx, x - w * 0.72, base - 22, w * 1.44, 5, '#aeb4c0');
    for (const fr of [0, 1]) for (let i = 0; i < n; i++) { const y0 = base - 26 - (i + (fr ? 0 : 0.5)) * ph / n, y1 = y0 - ph / n / 2; ln(ctx, x + (fr ? -w / 2 : w / 2), y0, x + (fr ? w / 2 : -w / 2), y1, w * 0.17 + 5, '#3a2a14'); ln(ctx, x + (fr ? -w / 2 : w / 2), y0, x + (fr ? w / 2 : -w / 2), y1, w * 0.17, fr ? '#f2b826' : '#a8780f'); if (fr) ln(ctx, x - w * 0.4, y0 - w * 0.05, x + w * 0.4, y1 - w * 0.05 + 4, w * 0.045, '#ffe79a'); }
    ar(ctx, x - w * 0.66, base - h, w * 1.32, 20, 5, '#8e96a6'); rt(ctx, x - w * 0.66, base - h, w * 1.32, 5, '#e8ebf1'); for (const s of [-1, 1]) parafuso(x + s * w * 0.62, base - 28, w * 0.07);
  }
  const rochaChao = (y) => { rt(ctx, 0, y, W, H, grad(y, H, '#6a6676', '#3a3642', '#221f28')); rt(ctx, 0, y, W, 8, '#a39fb0'); for (let i = 0; i < 22; i++) { const x = hashN(i, 5) * W, yy = y + 30 + hashN(i, 6) * 560; pol(ctx, [[x - 80, yy], [x - 10, yy - 20], [x + 80, yy + 6], [x, yy + 22]], i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)'); } };
  // de perto: a fila de molas passa devagar; em cada uma, um colono agachado aperta os parafusos na rocha
  CENAS.lbMolas = (t, k) => {
    const tags = [], off = sv(k) * 430, base = 1240; ceuDia(1000); morros(900, '#c4825a', 130, 5); pol(ctx, [[0, 830], [W, 800], [W, 1200], [0, 1200]], '#a3542f'); for (let i = 0; i < 5; i++) curva([[0, 880 + i * 60], [W, 850 + i * 64]], 14, i % 2 ? 'rgba(80,30,18,0.3)' : 'rgba(240,180,130,0.18)'); rochaChao(base - 40);
    for (let i = 0; i < 5; i++) mola(250 + i * 430 - off, base, 330, 170);
    [[0, 0, 4], [1, 0.4, 5], [2, 0.7, 6]].forEach(([i, f, e]) => { const x = 250 + i * 430 - off; if (x < -200 || x > W + 260) return; const m = { x: x + 148, y: base - 84 + Math.sin(t * 38 + f) * 1.6 };
      operario(tags, eng(e), x + 262, base + 42, 3.2, { dir: -1, pose: 'agacha', tronco: 0.2, mF: m, mT: { x: m.x + 18, y: m.y + 18 } }, t); ferramenta('parafusadeira', m, Math.PI - 0.95, 2.6); if ((t * 1.4 + f) % 1 < 0.6) { luz(x + 106, base - 30, 60, 'rgba(255,230,160,1)', 0.7); particulas(6, (j, a, b) => { const q = (t * 3 + a) % 1; ctx.globalAlpha = 1 - q; el(ctx, x + 106 + (b - 0.5) * 90 * q, base - 30 - q * 40 + q * q * 70, 3, 3, '#ffd27a'); }); ctx.globalAlpha = 1; } });
    poeiraNoAr(t, 40); return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(`MOLAS PRESAS: ${8 + Math.floor(clamp(k * 1.05) * 4)} DE 12`, 440, COR.ouro, 30); };
  };
  function lajeP(x, y, w, h = 56) { pol(ctx, [[x + 40, y - 34], [x + w - 40, y - 34], [x + w, y], [x, y]], '#d5dae3'); rt(ctx, x, y, w, h, grad(y, y + h, '#b9bfcc', '#7d8597')); rt(ctx, x, y, w, 5, '#f2f5fa'); for (let i = 1; i < 8; i++) rt(ctx, x + i * w / 8, y + 8, 3, h - 10, 'rgba(50,56,70,0.3)'); rt(ctx, x, y + h - 14, w, 8, '#e8742a'); }
  // a laje desce presa em quatro cabos; nas pontas, dois colonos seguram as cordas-guia; as molas afundam um pouco e param
  CENAS.lbLaje = (t, k) => {
    const tags = [], q = sv(faixa(k, 0, 0.72)), base = 1240, toque = faixa(k, 0.7, 0.8), amort = toque >= 1 ? Math.sin((k - 0.8) * 70) * Math.exp(-(k - 0.8) * 22) * 7 : 0, h = 170 - 22 * sv(toque) + amort;
    ceuDia(1000); morros(940, '#c4825a', 130, 5); horizonteColonia(960, t); pol(ctx, [[0, 1010], [W, 1000], [W, 1250], [0, 1250]], '#a3542f'); rochaChao(base - 30);
    const y = q < 1 ? lerp(640, base - 170 - 56, q) : base - h - 56, x = 170, w = 740; for (const [xx, yy] of [[300, 1195], [460, 1195], [620, 1195], [780, 1195]]) { ctx.save(); ctx.globalAlpha = 0.85; mola(xx, yy, h - 20, 62); ctx.restore(); } for (let i = 0; i < 5; i++) mola(220 + i * 160, base, h, 78);
    for (const xx of [x + 60, x + w - 60]) { ln(ctx, xx, y - 10, W / 2 + (xx - W / 2) * 0.25, 380, 7, '#22262e'); ln(ctx, xx + (xx < 540 ? 70 : -70), y - 32, W / 2 + (xx - W / 2) * 0.25, 380, 5, '#3a3f4b'); parafuso(xx, y + 2, 10); } lajeP(x, y, w);
    if (toque > 0 && toque < 1) poeira(540, base, t, 24, 800);
    const puxa = Math.sin(t * 3) * 8; operario(tags, eng(7), 90, base + 60, 2.7, { dir: 1, tronco: -0.14, mF: { x: 165 + puxa, y: base - 130 }, mT: { x: 145 + puxa, y: base - 112 } }, t); operario(tags, eng(8), 990, base + 60, 2.7, { dir: -1, tronco: -0.14, mF: { x: 915 - puxa, y: base - 130 }, mT: { x: 935 - puxa, y: base - 112 } }, t);
    curva([[165 + puxa, base - 130], [x + 20, y + 30]], 6, '#f2dca8'); curva([[915 - puxa, base - 130], [x + w - 20, y + 30]], 6, '#f2dca8'); poeiraNoAr(t, 40); return tagsSo(tags, k);
  };
  function relogio(x, y, r, v, nome, cor) { el(ctx, x, y + 8, r + 14, r + 14, 'rgba(0,0,0,0.3)'); el(ctx, x, y, r + 12, r + 12, '#3a4050'); el(ctx, x, y, r, r, '#f6f8fb'); for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.15 + i * 0.07); ln(ctx, x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, 5, i < 2 || i > 8 ? '#e04f5f' : '#3a4050'); } const a = Math.PI * 1.5 + v * 0.95; ln(ctx, x, y + r * 0.2, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, 9, cor); el(ctx, x, y + r * 0.2, 13, 13, '#3a4050'); texto(nome, x, y + r * 0.62, 22, '#1b2233', { contorno: false }); }
  // o teste: o peso cai no chão ao lado; o chão treme e a agulha do chão enlouquece; a da laje fica parada
  CENAS.lbPeso = (t, k, cena) => {
    const tags = [], tc = palT(cena, /^cai/i, 0.8) + 0.3, d = t - tc, cai = clamp(1 + d / 0.55), tre = d > 0 ? Math.exp(-d * 1.3) : 0, sh = Math.sin(t * 62) * 14 * tre, base = 1240;
    ceuDia(1000); morros(940, '#c4825a', 130, 9); ctx.save(); ctx.translate(0, sh); pol(ctx, [[-20, 1020], [W + 20, 1010], [W + 20, 1290], [-20, 1290]], '#a3542f'); rochaChao(base - 30);
    ln(ctx, 120, base, 170, 560, 20, '#5d6575'); ln(ctx, 290, base, 200, 560, 20, '#7d8597'); ar(ctx, 130, 540, 120, 34, 8, '#f2b826'); ctx.restore();
    const py = lerp(680, base - 130, cai * cai) + (d > 0 ? sh : 0); if (d < -0.55) ln(ctx, 190, 570, 190, py, 7, '#22262e'); ar(ctx, 120, py, 140, 130, 12, '#4a505e'); ar(ctx, 120, py, 140, 26, 10, '#7d8597'); listras(120, py + 94, 140, 22); texto('1 T', 190, py + 62, 32, '#ffffff', { contorno: false }); if (d > 0 && d < 1.4) poeira(190, base, t, 26, 420, 1 - d / 1.4);
    const yl = base - 148 - 56; for (let i = 0; i < 4; i++) { const x = 480 + i * 160; ctx.save(); ctx.transform(1, 0, -sh / 148 * 0.9, 1, sh / 148 * 0.9 * (base - 148), 0); mola(x, base + sh * 0.5, 148 + sh * 0.5, 78); ctx.restore(); } lajeP(400, yl, 660);
    ar(ctx, 560, yl - 60, 120, 30, 6, '#5d6575'); relogio(620, yl - 160, 104, Math.sin(t * 1.3) * 0.012, 'LAJE', '#2bb673');
    operario(tags, de('ciencia', 1), 880, yl - 4, 2.7, { dir: -1, maoF: d > 0.5 ? { x: -24, y: -104 } : { x: -22, y: -70 }, maoT: d > 0.5 ? { x: 24, y: -104 } : null }, t);
    ctx.save(); ctx.translate(0, sh); relogio(330, base + 10, 84, tre > 0.02 ? Math.sin(t * 47) * Math.min(1, tre * 1.5) : 0, 'CHÃO', '#e04f5f'); ctx.restore();
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (d > 0.5) selo('A LAJE NEM SENTIU', 440, COR.ok, 34); };
  };

  /** Ponto que a mão alcança: limita o alvo ao comprimento do braço. */
  const braco = (x, y, s, d, px, py) => { const ox = x + 2 * s * d, oy = y - 81 * s, q = Math.hypot(px - ox, py - oy), r = Math.min(1, 33 * s / q); return { x: ox + (px - ox) * r, y: oy + (py - oy) * r }; };

  // ================================================================== 3 · ARCOS DE AÇO
  // de perto: a ponta do arco deitado; um colono passa a manilha no olhal, o outro segura o cabo
  CENAS.lbEngata = (t, k) => {
    const tags = [], q = sv(faixa(k, 0.1, 0.62)), gira = faixa(k, 0.62, 0.95), y = 1120; ceuDia(960); morros(880, '#c4825a', 120, 2); horizonteColonia(890, t); rt(ctx, 0, 960, W, H, grad(960, H, '#c9784c', '#8a4426', '#4a2018')); lajeP(-60, 1250, 1200, 90);
    const arco = []; for (let i = 0; i <= 26; i++) arco.push([-60 + i * 26, 1206 - Math.sin(i / 26 * Math.PI * 0.62) * 130]); viga2(arco, 62); for (let i = 3; i < 26; i += 4) parafuso(arco[i][0], arco[i][1], 10); const p = arco[26]; el(ctx, p[0] + 26, p[1], 42, 42, '#5d6575'); el(ctx, p[0] + 26, p[1], 20, 20, '#8a4426');
    const g = { x: lerp(p[0] + 170, p[0] + 44, q), y: lerp(p[1] - 130, p[1], q) }; curva([[1090, 820], [g.x + 120, g.y - 70], [g.x + 24, g.y - 4]], 14, '#22262e'); ctx.strokeStyle = '#f2b826'; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(g.x, g.y, 32, 0.6, Math.PI * 2 - 0.6); ctx.stroke(); ln(ctx, g.x + 26, g.y - 22, g.x + 26, g.y + 22, 13, '#c3c9d4');
    operario(tags, eng(9), 480, 1290, 4.0, { dir: 1, pose: 'ajoelha', tronco: 0.3, mF: { x: gira ? g.x + 20 + Math.cos(t * 6) * 12 : g.x - 22, y: gira ? g.y + Math.sin(t * 6) * 12 : g.y - 10 }, mT: { x: g.x - 30, y: g.y + 26 } }, t); operario(tags, eng(10), 985, 1300, 3.8, { dir: -1, mF: { x: g.x + 130, y: g.y - 70 }, mT: { x: g.x + 180, y: g.y - 96 }, tronco: 0.16 }, t);
    poeiraNoAr(t, 40); return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (gira > 0.6) selo('ENGATADO', 440, COR.ok, 30); };
  };
  // domo em 3D simples: longitude lam, altura phi; a mesma forma nos arcos, no vidro e no telescópio
  const domoP = (cx, base, R, lam, phi) => [cx + R * Math.cos(phi) * Math.cos(lam), base - R * Math.sin(phi) + R * Math.cos(phi) * Math.sin(lam) * 0.3];
  const tambor = (cx, base, R, h = 90) => { el(ctx, cx, base + h + 10, R * 1.12, R * 0.34, 'rgba(0,0,0,0.25)'); ctx.fillStyle = (() => { const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0); g.addColorStop(0, '#d5dae3'); g.addColorStop(0.25, '#ffffff'); g.addColorStop(1, '#8f97a8'); return g; })(); ctx.beginPath(); ctx.ellipse(cx, base + h, R * 1.02, R * 0.31, 0, 0, Math.PI); ctx.lineTo(cx - R * 1.02, base); ctx.lineTo(cx + R * 1.02, base); ctx.fill(); ctx.strokeStyle = '#e8742a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(cx, base + h * 0.62, R * 1.02, R * 0.31, 0, 0, Math.PI); ctx.stroke(); el(ctx, cx, base, R * 1.03, R * 0.31, '#aeb6c4'); el(ctx, cx, base, R * 0.94, R * 0.27, '#4a505e'); };
  // os dois arcos giram nas dobradiças, um de cada lado, puxados no cabo pelas duas equipes, até se cruzarem no alto
  CENAS.lbLevanta = (t, k) => {
    const tags = [], cx = 540, base = 1060, R = 290, ang = lerp(0.14, Math.PI / 2, sv(faixa(k, 0.03, 0.93))); ceuDia(1000); morros(940, '#c4825a', 130, 5); horizonteColonia(950, t); rt(ctx, 0, 1000, W, H, grad(1000, H, '#c9784c', '#8a4426', '#4a2018')); chaoMarte(1040, 5, false); tambor(cx, base, R);
    const arco = (s) => { const pe = [Math.SQRT1_2, s * Math.SQRT1_2], l = s > 0 ? [-Math.SQRT1_2, Math.SQRT1_2] : [Math.SQRT1_2, Math.SQRT1_2]; const out = []; for (let i = 0; i <= 40; i++) { const f = i / 40 * Math.PI, c = Math.cos(f), n = Math.sin(f), X = pe[0] * c + l[0] * n * Math.cos(ang), Y = pe[1] * c + l[1] * n * Math.cos(ang), Z = n * Math.sin(ang); out.push([cx + R * X, base + R * Y * 0.3 - R * Z]); } return out; };
    const a1 = arco(1), a2 = arco(-1), p1 = a1[20], p2 = a2[20], pux = Math.sin(t * 4.2) * 16;
    const E = { x: 262, y: 1130 }, D = { x: 818, y: 1130 }; curva([p1, [D.x - pux, D.y - 20]], 6, '#22262e'); curva([p2, [E.x + pux, E.y - 20]], 6, '#22262e'); viga2(a2, 24); viga2(a1, 24); for (const a of [a1, a2]) for (const i of [0, 40]) el(ctx, a[i][0], a[i][1], 20, 20, '#e8742a');
    [[E, 1, 11, 12], [D, -1, 13, 14]].forEach(([m, d, e1, e2]) => { const mx = m.x + pux * d; operario(tags, eng(e2), m.x - d * 158, 1370, 2.75, { dir: d, tronco: -0.24, mF: { x: mx - d * 72, y: m.y + 26 }, mT: { x: mx - d * 100, y: m.y + 38 } }, t + 1); operario(tags, eng(e1), m.x - d * 60, 1330, 2.75, { dir: d, tronco: -0.24, mF: { x: mx, y: m.y - 18 }, mT: { x: mx - d * 26, y: m.y - 4 } }, t); curva([[mx, m.y - 18], [mx - d * 100, m.y + 38], [m.x - d * 190, 1330]], 6, '#22262e'); });
    poeiraNoAr(t, 40); return tagsSo(tags, k);
  };
  // lá no alto: o nó onde os arcos se cruzam; um segura o pino com a tenaz e a outra bate com a marreta até travar
  CENAS.lbPino = (t, k) => {
    const tags = [], cx = 540, cy = 1010, q = (t * 1.15) % 1, rec = q < 0.22 ? 1 - sv(q / 0.22) : sv((q - 0.22) / 0.78), ent = clamp(Math.floor(k * 5.2) / 4) * 74, fim = k > 0.8;
    ceuDia(1500); morros(1330, '#cc8a5e', 110, 3); morros(1430, '#a3542f', 80, 8); ctx.save(); ctx.globalAlpha = 0.8; horizonteColonia(1310, t); ctx.restore();
    for (const s of [-1, 1]) { viga2([[cx, cy], [cx + s * 190, cy + 34], [cx + s * 420, cy + 170], [cx + s * 600, cy + 420]], 58); } viga2([[cx - 20, cy], [cx - 70, cy + 170], [cx - 90, H]], 46); viga2([[cx + 20, cy], [cx + 80, cy + 170], [cx + 110, H]], 46);
    const py = cy - 150 + ent; rt(ctx, cx - 16, py, 32, 170, '#c3c9d4'); rt(ctx, cx - 16, py, 9, 170, '#ffffff'); ar(ctx, cx - 32, py - 18, 64, 24, 6, '#8e96a6'); el(ctx, cx, cy + 8, 92, 62, '#3a4050'); el(ctx, cx, cy, 88, 56, '#8e96a6'); el(ctx, cx - 10, cy - 8, 66, 36, '#c3c9d4'); el(ctx, cx, cy - 12, 24, 12, '#3a4050'); rt(ctx, cx - 16, Math.min(py, cy - 14), 32, Math.max(0, cy - 12 - py), '#dfe3ea'); for (const s of [-1, 1]) parafuso(cx + s * 62, cy + 4, 11);
    for (const s of [-1, 1]) { const x = cx + s * 310; ar(ctx, x - 190, 1214, 380, 30, 6, '#7d8597'); listras(x - 190, 1230, 380, 16); for (const xx of [-150, 150]) ln(ctx, x + xx, 1244, x + xx, H, 14, '#5d6575'); ln(ctx, x + s * 180, 1214, x + s * 180, 1010, 9, '#f2b826'); }
    const g = braco(310, 1216, 3.5, 1, cx - 80, py + 50); operario(tags, eng(15), 310, 1216, 3.5, { dir: 1, mF: g, mT: { x: g.x - 24, y: g.y + 14 } }, t); ln(ctx, g.x - 30, g.y - 8, cx - 18, py + 56, 10, '#3a3f4b'); ln(ctx, g.x - 30, g.y + 14, cx - 18, py + 34, 10, '#3a3f4b');
    const h = braco(770, 1216, 3.5, -1, 660 + rec * 50, py + 10 - rec * 190), an = Math.PI + (fim ? 0 : rec * 0.9), hx = fim ? 0 : lerp(cx + 4, h.x + Math.cos(an) * 170, Math.min(1, rec * 3)), hy = lerp(py - 34, h.y + Math.sin(an) * 170, Math.min(1, rec * 3)); if (!fim) { ln(ctx, h.x + 20, h.y, hx, hy, 14, '#8a5a34'); ctx.save(); ctx.translate(hx, hy); ctx.rotate(an); ar(ctx, -24, -38, 48, 76, 9, '#4a505e'); ctx.restore(); }
    operario(tags, eng(16), 770, 1216, 3.5, fim ? { dir: -1, maoF: { x: -30, y: -108 + Math.sin(t * 9) * 4 }, maoT: { x: 24, y: -108 } } : { dir: -1, mF: h, mT: { x: h.x + 24, y: h.y + 12 }, tronco: 0.08 }, t);
    if (!fim && q > 0.2 && q < 0.36) { luz(cx, py - 16, 190, 'rgba(255,240,190,1)', 0.9); particulas(16, (i, a, b) => { const u = (q - 0.2) / 0.16, g = a * Math.PI * 2; el(ctx, cx + Math.cos(g) * u * 150, py - 16 + Math.sin(g) * u * 90, 5, 5, '#ffd27a'); }); } poeiraNoAr(t, 40);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); if (fim) selo('TRAVADO!', 440, COR.ok, 38); };
  };

  window.LB = { sv, eng, de, tagsSo, curva, viga2, palT, ceuDia, poeira, predio, morroLab, domoP, tambor, relogio, lajeP, pedraPerto };
})();
