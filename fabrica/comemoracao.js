// Vídeo extra "Obrigado, colonos!" (comemoracao.py): começa no visual ANTIGO (o mapa dos episódios, diretor.js),
// agradece aos colonos e, como resposta, o visual NOVO aparece (arte_nova.js, o mesmo desenho do Mundo ao vivo do
// site). Depois: tour da reforma, primeira colheita de morangos (votação SIM do ep. 7), festa na cantina e os créditos
// com o nome de cada colono. Tudo dentro de um bloco para não colidir com os nomes do diretor.js.
(() => {
  const A = ARTE;
  let CM = null;            // info do Python: etapas (com tempos e palavras), duracao, mundo (dados do último episódio)
  let CAPA = false;

  // ------------------------------------------------------------------ utilidades
  const suave = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const hashN = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const el = (c, x, y, rx, ry, cor) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); c.fill(); };
  const rt = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
  const ar = (c, x, y, w, h, r, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
  const ln = (c, x1, y1, x2, y2, l, cor) => { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  function etapaEm(t) {
    const es = CM.etapas;
    let e = es[es.length - 1];
    for (const x of es) if (t >= x.ini && t < x.fim) { e = x; break; }
    return { e, k: clamp((t - e.ini) / (e.fim - e.ini)), dt: t - e.ini };
  }
  const etapa = (id) => CM.etapas.find((e) => e.id === id);
  // cores do boneco (as do cadastro): roupa = tronco, calça = pernas; pele e cabelo para quem tira o capacete
  function coresDe(seed) {
    const g = gerarSprite(seed);
    return { acento: g[7][4] || '#3f8efc', acento2: g[9][4] || '#3f8efc', cabeca: { pele: g[8][2] || '#e0ac7e', cabelo: g[1][4] || '#2b1b10' } };
  }

  // ------------------------------------------------------------------ mapa NOVO (arte_nova.js)
  const CENTRO_T = { x: 5, y: -8 }, R0_T = 14, PASSO_T = 5, AVY = 2, BLOCO_T = 32, CS = 16;
  let ANEL = 0, CASAS = new Set(), RESERV = [];
  const dist = (x, y) => Math.max(Math.abs(x - CENTRO_T.x), Math.abs(y - CENTRO_T.y));
  function ruaNova(x, y) {
    const dx = x - CENTRO_T.x, dy = y - CENTRO_T.y, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (d > R0_T + PASSO_T * ANEL || (dx >= 25 && dx < 43 && dy >= -9 && dy < 23)) return null;
    if (d >= R0_T && (d - R0_T) % PASSO_T === 0) return 'anel';
    if (!((dx === 0 && (dy <= -3 || dy >= AVY)) || dy === AVY)) return null;
    const m = CM.mundo;
    return [m.base, m.praca, ...m.obras].filter(Boolean).some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) ? null : 'avenida';
  }
  const livreNovo = (x, y) => !RESERV.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1)
    && !(dist(x, y) >= R0_T - 3 && dist(x, y) <= R0_T + PASSO_T * ANEL + 3);
  const blocos = new Map();
  function blocoNovo(bx, by, res) {
    const k = `${bx},${by},${res}`;
    let c = blocos.get(k);
    if (!c) {
      if (blocos.size > 24) blocos.clear();
      c = A.blocoTerrenoNovo(bx, by, BLOCO_T, CS, res, livreNovo, (x, y) => CASAS.has(`${x},${y}`), ruaNova);
      blocos.set(k, c);
    }
    return c;
  }
  // colonos andando: perto de casa (do lado de fora do muro), indo e voltando pela rua do anel
  function colonoNovo(c, i) {
    const p = CM.mundo.colonos[i];
    const dx = p.x - CENTRO_T.x, dy = p.y - CENTRO_T.y, hor = Math.abs(dy) >= Math.abs(dx);
    const fase = hashN(i, 3) * 10, vel = 0.12 + hashN(i, 4) * 0.08, q = ((T_ATUAL * vel + fase) % 2), ida = q < 1;
    const s = ida ? q : 2 - q, amp = 30 + hashN(i, 5) * 30;
    const parado = Math.abs(Math.sin(T_ATUAL * 0.3 + i)) > 0.93;
    const off = (s - 0.5) * amp;
    const bx = p.x * CS + 8 + (hor ? off : 0), by = p.y * CS + 22 + (hor ? 0 : off);
    const d4 = hor ? (ida ? 'l' : 'o') : (ida ? 's' : 'n');
    A.astronautaNovo(c, bx, by, parado ? 's' : d4, parado ? 'parado' : 'anda', T_ATUAL * 7 + i, coresDe(p.seed), true, T_ATUAL);
  }
  let T_ATUAL = 0;
  /** Desenha o mapa novo com a câmera (cx, cy em px do mundo; z = px da tela por px do mundo). */
  function mapaNovo(cx, cy, z, t, o = {}) {
    T_ATUAL = t;
    const tx = W / 2 - cx * z, ty = H / 2 - cy * z;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#b8603c'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(z, 0, 0, z, tx, ty);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const vx0 = -tx / z, vy0 = -ty / z, vx1 = (W - tx) / z, vy1 = (H - ty) / z;
    const TB = BLOCO_T * CS, res = z >= 5 ? 4 : z >= 2.5 ? 2 : 1;
    for (let by = Math.floor(vy0 / TB); by <= Math.floor(vy1 / TB); by++)
      for (let bx = Math.floor(vx0 / TB); bx <= Math.floor(vx1 / TB); bx++) {
        const b = blocoNovo(bx, by, res);
        ctx.drawImage(b, 0, 0, b.width, b.height, bx * TB, by * TB, TB, TB);
      }
    const m = CM.mundo, esc = Math.min(6, Math.ceil(z * 1.5));
    if (m.praca) A.pracaNova(ctx, m.praca, t);
    const mx0 = (CENTRO_T.x - 12) * CS, mx1 = (CENTRO_T.x + 13) * CS, my0 = (CENTRO_T.y - 12) * CS, my1 = (CENTRO_T.y + 13) * CS;
    const portao = (lado, p) => (lado === 'n' || lado === 's') ? Math.floor(p / CS) === CENTRO_T.x : Math.floor(p / CS) === CENTRO_T.y + AVY;
    A.muroNovo(ctx, mx0, my0, mx1, my1, portao, t, { x0: vx0, y0: vy0, x1: vx1, y1: vy1 }, o.aceso || null);
    const atores = [];
    const energia = true;
    for (const ob of m.obras) {
      if (ob.status === 'planejada' && !ob.p) continue;
      const p = ob.p ?? (ob.status === 'concluida' ? 1 : (ob.progresso || 0) / 100);
      atores.push({ y: (ob.y + ob.h) * CS, d: () => A.predioNovo(ctx, ob, p, energia, esc, t) });
    }
    const b = m.base;
    atores.push({ y: (b.y + b.h) * CS - 4, d: () => A.moduloPousoNovo(ctx, b, energia, true, esc, t) });
    for (const [i, p] of m.colonos.entries()) {
      const hx = p.x * CS, hy = p.y * CS;
      if (hx < vx0 - 40 || hx > vx1 + 40 || hy < vy0 - 40 || hy > vy1 + 40) continue;
      const luz = o.luzCasa ? o.luzCasa(i, p) : hashN(i, 9) > 0.45;
      atores.push({ y: hy + 14, d: () => A.habitacaoNova(ctx, hx, hy, coresDe(p.seed).acento, luz, esc, t) });
      if (!o.semGente) atores.push({ y: hy + 22 + 0.1, d: () => colonoNovo(ctx, i) });
    }
    // Vega e Lia na praça, conversando com quem passa
    if (!o.semGente && m.praca) {
      const px = (m.praca.x + m.praca.w / 2) * CS, py = (m.praca.y + 1.2) * CS;
      atores.push({ y: py, d: () => A.astronautaNovo(ctx, px - 10, py, 'l', 'conversa', t * 7, { traje: '#e2603b', acento: '#ffc83d', acento2: '#ffc83d' }, true, t) });
      atores.push({ y: py, d: () => A.astronautaNovo(ctx, px + 10, py, 'o', 'parado', t * 7 + 1, { traje: '#e8ebf1', acento: '#00b8a9', acento2: '#00b8a9' }, true, t) });
    }
    if (o.extra) o.extra(atores, t);
    atores.sort((a, b2) => a.y - b2.y);
    for (const a of atores) a.d();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // luz quente do modelo do dono + vinheta (igual ao Mundo ao vivo)
    const q = ctx.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, 'rgba(255,190,110,0.10)'); q.addColorStop(1, 'rgba(120,40,10,0.06)');
    ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
    const vin = ctx.createRadialGradient(W / 2, H / 2, W * 0.45, W / 2, H / 2, H * 0.7);
    vin.addColorStop(0, 'rgba(30,8,2,0)'); vin.addColorStop(1, 'rgba(30,8,2,0.4)');
    ctx.fillStyle = vin; ctx.fillRect(0, 0, W, H);
    if (o.noite) { ctx.fillStyle = `rgba(8,6,34,${0.68 * o.noite})`; ctx.fillRect(0, 0, W, H); }
    return { tx, ty };
  }

  // ------------------------------------------------------------------ mapa ANTIGO (o desenho dos episódios, diretor.js)
  function mapaAntigo(cx, cy, z, t) {
    const T = Math.max(0, EP.duracao - 30) + t;   // fim do episódio (a colônia como ficou), com a vida andando
    solDoVideo(T);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#a94f33'; ctx.fillRect(0, 0, W, H);
    const tx = Math.round(W / 2 - cx * z), ty = Math.round(H / 2 - cy * z);
    ctx.setTransform(z, 0, 0, z, tx, ty);
    ctx.drawImage(terreno, TER.x0 * CASA, TER.y0 * CASA);
    const view = { x0: Math.floor(-tx / z / CASA), x1: Math.ceil((W - tx) / z / CASA), y0: Math.floor(-ty / z / CASA), y1: Math.ceil((H - ty) / z / CASA) };
    desenharObras(T);
    desenharCasas(view, T, true);
    desenharColonos(view, T);
    desenharBase(T, true);
    desenharFundadores(T);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(vinheta, 0, 0);
  }

  // ------------------------------------------------------------------ cenas próprias: morangueiro, colheita e festa
  /** Morangueiro: folhas trifoliadas, flores e os morangos que amadurecem (mad 0 = verde, 1 = vermelho). Pé em (x, y). */
  function morangueiro(c, x, y, mad, s, colhidos = 0) {
    c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55, l = 5 + hashN(s, i) * 2;
      ln(c, x, y, x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l * 0.7, 0.35, '#3f7a2f');
      for (let f = -1; f <= 1; f++) { const b = a + f * 0.5; el(c, x + Math.cos(a) * l * 0.8 + Math.cos(b) * 1.4, y + Math.sin(a) * l * 0.7 + Math.sin(b) * 1.2, 1.5, 1.1, f ? '#4e9a3a' : '#5fb84a'); }
      el(c, x + Math.cos(a) * l * 0.8 - 0.4, y + Math.sin(a) * l * 0.7 - 0.5, 0.7, 0.4, 'rgba(200,255,170,0.35)');
    }
    if (mad < 0.2) for (let i = 0; i < 2; i++) { const fx = x - 2 + i * 4, fy = y - 5; for (let p = 0; p < 5; p++) el(c, fx + Math.cos(p * 1.256) * 0.7, fy + Math.sin(p * 1.256) * 0.7, 0.5, 0.5, '#ffffff'); el(c, fx, fy, 0.4, 0.4, '#ffd34d'); }
    const n = 4;
    for (let i = colhidos; i < n; i++) {
      const bx = x - 3.6 + i * 2.4, by = y - 1.2 + (i % 2) * 1.2;
      ln(c, x, y - 2, bx, by - 1.2, 0.2, '#3f7a2f');
      morango(c, bx, by, Math.min(1, mad * (1.1 - i * 0.08)));
    }
    c.restore();
  }
  function morango(c, x, y, mad, esc = 1) {
    const g = mad < 0.5 ? mistCor('#8fd16a', '#f4f0e0', mad * 2) : mistCor('#f4f0e0', '#e0213a', (mad - 0.5) * 2);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 1.1 * esc, y - 0.6 * esc); c.quadraticCurveTo(x - 1.2 * esc, y + 0.9 * esc, x, y + 1.6 * esc); c.quadraticCurveTo(x + 1.2 * esc, y + 0.9 * esc, x + 1.1 * esc, y - 0.6 * esc); c.closePath(); c.fill();
    el(c, x - 0.4 * esc, y - 0.1 * esc, 0.35 * esc, 0.5 * esc, 'rgba(255,255,255,0.35)');
    for (let i = 0; i < 5; i++) el(c, x + (hashN(i, 1) - 0.5) * 1.4 * esc, y + (hashN(i, 2) - 0.2) * 1.2 * esc, 0.09 * esc, 0.09 * esc, mad > 0.6 ? '#ffd34d' : '#d8e8b0');
    for (let i = -1; i <= 1; i++) el(c, x + i * 0.5 * esc, y - 0.7 * esc, 0.55 * esc, 0.22 * esc, '#3f8a2f');
  }
  function mistCor(a, b, k) {
    const h = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const p = h(a), q = h(b), m = p.map((v, i) => Math.round(v + (q[i] - v) * clamp(k)));
    return `rgb(${m[0]},${m[1]},${m[2]})`;
  }
  /** Interior da estufa (close): chão de placas, calhas de cultivo com os morangueiros, luz roxa de cultivo e o vidro. */
  function fundoEstufa(c, t) {
    const g = c.createLinearGradient(0, -40, 0, 60); g.addColorStop(0, '#2b3b3a'); g.addColorStop(1, '#3d4d48');
    rt(c, -80, -140, 160, 280, g);
    for (let i = -8; i <= 8; i++) ln(c, i * 10, -36, i * 10, 140, 0.15, 'rgba(255,255,255,0.08)');
    // vidro e nervuras ao fundo
    const v = c.createLinearGradient(0, -140, 0, -30); v.addColorStop(0, '#9fd6e8'); v.addColorStop(1, '#5f8f96');
    rt(c, -80, -140, 160, 104, v);
    for (let i = -8; i <= 8; i++) ln(c, i * 10, -140, i * 10, -36, 0.6, '#e8f0f6');
    for (let j = 0; j < 6; j++) ln(c, -80, -140 + j * 17, 80, -140 + j * 17, 0.5, '#e8f0f6');
    ln(c, -80, -53, 80, -53, 0.5, '#e8f0f6'); rt(c, -80, -37, 160, 2, '#7d8597');
    el(c, -40, -64, 30, 4, 'rgba(255,255,255,0.25)');
    el(c, 52, -60, 6, 6, '#f2d7b0'); el(c, 52, -60, 9, 9, 'rgba(255,230,190,0.25)');   // o Sol de Marte lá fora
    for (let i = 0; i < 3; i++) rt(c, -70, -30 + i * 0.1, 140, 0.8, 'rgba(255,150,255,0.6)');   // barra de LED de cultivo
    c.fillStyle = 'rgba(220,120,255,0.08)'; c.fillRect(-80, -36, 160, 180);
  }
  function calha(c, y, n, mad, colhidos = [], s = 0) {
    ar(c, -62, y - 1, 124, 4, 1, '#c3c9d4'); ar(c, -62, y - 1, 124, 1.4, 1, '#e8ebf1'); rt(c, -61, y + 0.6, 122, 1.4, '#5a3d2a');
    ln(c, -62, y - 3, 62, y - 3, 0.35, '#5b8fd6');   // irrigação
    for (let i = 0; i < n; i++) morangueiro(c, -54 + i * (108 / (n - 1)), y + 0.6, mad, s * 10 + i, colhidos[i] || 0);
    ar(c, -62, y + 3, 124, 2.2, 1, '#9aa2b2');
  }

  // ================================================================== CLOSES: gente grande, morangueiros grandes, festa
  const PELE_LIA = { pele: '#f2c9a0', cabelo: '#5a3825' };
  /** Dois ossos (ombro→cotovelo→mão): devolve o cotovelo. curva = +1/-1 lado da dobra. */
  function ik(sx, sy, tx, ty, l1, l2, curva) {
    const dx = tx - sx, dy = ty - sy, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), a = Math.atan2(dy, dx);
    const off = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return { x: sx + Math.cos(a + curva * off) * l1, y: sy + Math.sin(a + curva * off) * l1, mx: sx + Math.cos(a) * d, my: sy + Math.sin(a) * d };
  }
  function membro(c, ax, ay, bx, by, cx, cy, larg, cor, corS) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = corS; c.lineWidth = larg + 2.2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx, cy); c.stroke();
    c.strokeStyle = cor; c.lineWidth = larg; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx, cy); c.stroke();
  }
  /**
   * Personagem grande de perfil 3/4 (sem capacete, lugar pressurizado). Pés em (0,0), altura ~100 unidades.
   * o: { dir 1|-1, corpo, calca, pele, cabelo, pose 'pe'|'ajoelha', maoF {x,y} (mão da frente, relativa aos pés),
   *      maoT {x,y}, boca 'sorri'|'aberta'|'mastiga'|'o'|'riso', olhos 'abertos'|'felizes'|'fechados', pulo, incl (cabeça), mastiga 0..1, bochecha }
   */
  function pessoaGrande(c, x, y, s, o) {
    const d = o.dir || 1, cor = o.corpo, corS = mistCor(cor, '#1b1530', 0.35), cal = o.calca || cor, calS = mistCor(cal, '#1b1530', 0.35);
    const pele = o.pele || '#e0ac7e', peleS = mistCor(pele, '#5a2a18', 0.22), cab = o.cabelo || '#2b1b10';
    c.save(); c.translate(x, y - (o.pulo || 0) * s); c.scale(s * d, s);
    const aj = o.pose === 'ajoelha';
    const quad = aj ? { x: 0, y: -30 } : { x: 0, y: -50 };
    const omb = { x: 2, y: quad.y - 31 }, ombT = { x: -3, y: quad.y - 32 };
    // sombra
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, (o.pulo || 0) / 1, 22, 4, 0, 0, Math.PI * 2); c.fill();
    const mloc = (p) => p ? { x: p.x * d, y: p.y } : null;   // alvos vêm no espaço da tela (já espelhados aqui)
    // braço de trás
    const mT = mloc(o.maoT) || { x: ombT.x - 4, y: ombT.y + 30 };
    const cT = ik(ombT.x, ombT.y, mT.x, mT.y, 17, 17, 1);
    membro(c, ombT.x, ombT.y, cT.x, cT.y, cT.mx, cT.my, 7.5, corS, mistCor(corS, '#000', 0.3));
    el(c, cT.mx, cT.my, 4.2, 4.2, '#c9ced8');
    // pernas
    const perna = (qx, qy, jx, jy, px, py, frente) => {
      membro(c, qx, qy, jx, jy, px, py, 10, frente ? cal : calS, mistCor(frente ? calS : calS, '#000', 0.35));
      ar(c, px - 5, py - 5, 15, 6, 2.5, '#454b5a'); rt(c, px - 5, py - 0.8, 15, 1.6, '#2b2f3a');
    };
    if (aj) { perna(quad.x - 2, quad.y, -14, -3, -26, -1, false); perna(quad.x + 2, quad.y, 16, -22, 15, 0, true); }
    else {
      const b = o.anda ? Math.sin(o.anda) * 7 : 0;
      perna(quad.x - 2, quad.y, -2 - b * 0.4, -25, -4 - b, 0, false); perna(quad.x + 2, quad.y, 2 + b * 0.4, -25, 4 + b, 0, true);
    }
    // mochila (o capacete fica preso nela)
    ar(c, -19, quad.y - 34, 10, 26, 3, '#aeb4c0'); ar(c, -19, quad.y - 34, 10, 4, 2, '#d5d9e1'); el(c, -14, quad.y - 39, 6.5, 6, '#dfe3ea'); el(c, -12, quad.y - 40.5, 4, 3, '#16213a'); el(c, -11, quad.y - 41.5, 1.4, 0.9, 'rgba(255,255,255,0.6)');
    // tronco
    c.fillStyle = cor; c.beginPath(); c.moveTo(-11, quad.y + 2); c.lineTo(-12, quad.y - 26); c.quadraticCurveTo(-11, quad.y - 34, -2, quad.y - 34); c.lineTo(6, quad.y - 34); c.quadraticCurveTo(13, quad.y - 32, 12, quad.y - 22); c.lineTo(11, quad.y + 2); c.closePath(); c.fill();
    c.strokeStyle = mistCor(corS, '#000', 0.3); c.lineWidth = 1.2; c.stroke();
    rt(c, -11, quad.y - 4, 22, 5, '#3a3d45'); rt(c, 2, quad.y - 3.6, 4, 4, '#ffc83d');   // cinto
    ar(c, 0, quad.y - 26, 10, 12, 2, '#e8ebf1'); rt(c, 2, quad.y - 23, 2, 2, '#2bb673'); rt(c, 5.5, quad.y - 23, 2, 2, '#e04f5f'); rt(c, 2, quad.y - 19, 6, 1, '#9aa2b2');
    rt(c, -12, quad.y - 13, 24, 3, '#e8742a');   // faixa laranja
    // gola (anel do capacete)
    ar(c, -9, quad.y - 37, 19, 5, 2, '#8e929b'); ar(c, -9, quad.y - 37, 19, 1.6, 1, '#c3c9d4');
    // cabeça
    c.save(); c.translate(1, quad.y - 47); c.rotate((o.incl || 0));
    el(c, -1, 2, 11, 12.5, pele); el(c, 4, 6, 6.5, 6, peleS); el(c, 2, 4, 8, 9, pele);
    el(c, -4, 2, 2.6, 3.4, peleS);   // orelha
    // cabelo
    c.fillStyle = cab; c.beginPath(); c.moveTo(-12, 4); c.quadraticCurveTo(-14, -12, 0, -12.5); c.quadraticCurveTo(11, -12, 10.5, -3); c.quadraticCurveTo(4, -7, -2, -4); c.quadraticCurveTo(-6, -2, -6, 4); c.closePath(); c.fill();
    if (o.cabeloLongo) { c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-15, 10, -11, 15); c.lineTo(-6, 10); c.closePath(); c.fill(); }
    // olho
    const ex = 6, ey = 1;
    if (o.olhos === 'felizes') { c.strokeStyle = '#1b1530'; c.lineWidth = 1.2; c.beginPath(); c.arc(ex, ey + 1, 1.8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (o.olhos === 'fechados') { ln(c, ex - 1.8, ey + 0.5, ex + 1.8, ey + 0.5, 1.1, '#1b1530'); }
    else { el(c, ex, ey, 1.5, 1.9, '#1b1530'); el(c, ex + 0.5, ey - 0.6, 0.5, 0.5, '#ffffff'); }
    ln(c, ex - 2.2, ey - 3.6 - (o.olhos === 'felizes' ? 0.6 : 0), ex + 2.2, ey - 3.9, 0.9, mistCor(cab, '#000', 0.2));   // sobrancelha
    // nariz
    c.fillStyle = peleS; c.beginPath(); c.moveTo(10, 2); c.lineTo(12.2, 5.2); c.lineTo(10, 5.6); c.closePath(); c.fill();
    // bochecha
    if (o.bochecha) el(c, 5, 6.2, 2.4, 1.5, 'rgba(255,110,120,0.45)');
    // boca
    const bx = 8.4, by = 8.6, mq = o.mastiga || 0;
    if (o.boca === 'aberta' || o.boca === 'riso') { c.fillStyle = '#6a1f24'; c.beginPath(); c.ellipse(bx, by + 0.3, 2.1, o.boca === 'riso' ? 1.9 : 1.6, 0, 0, Math.PI * 2); c.fill(); if (o.boca === 'riso') rt(c, bx - 1.8, by - 1.3, 3.6, 0.8, '#ffffff'); }
    else if (o.boca === 'mastiga') { el(c, bx, by, 1.8, 0.5 + Math.abs(Math.sin(mq * Math.PI * 6)) * 0.9, '#7a3a2a'); el(c, 4.5, 6.5, 3 + Math.abs(Math.sin(mq * Math.PI * 6)) * 0.7, 2.3, pele); }
    else if (o.boca === 'o') el(c, bx, by, 1, 1.2, '#6a1f24');
    else { c.strokeStyle = '#7a3a2a'; c.lineWidth = 0.9; c.beginPath(); c.arc(bx - 0.6, by - 1.4, 2.4, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }
    c.restore();
    // braço da frente
    const mF = mloc(o.maoF) || { x: omb.x + 3, y: omb.y + 31 };
    const cF = ik(omb.x, omb.y, mF.x, mF.y, 17, 17, 1);
    membro(c, omb.x, omb.y, cF.x, cF.y, cF.mx, cF.my, 8, cor, mistCor(corS, '#000', 0.25));
    el(c, cF.mx, cF.my, 4.4, 4.4, '#dfe3ea'); el(c, cF.mx + 1, cF.my - 1, 1.6, 1.2, 'rgba(255,255,255,0.7)');
    c.restore();
    // ponto da mão da frente no espaço do chamador (para desenhar o que ela segura)
    return { maoF: { x: x + cF.mx * s * d, y: y - (o.pulo || 0) * s + cF.my * s }, boca: { x: x + 9.4 * s * d, y: y - (o.pulo || 0) * s + (quad.y - 47 + 8.6) * s } };
  }
  /** Morangueiro grande (close): folhas trifoliadas serrilhadas, flores e frutos pendurados. frutos: [{dx, dy, f (0 = colhido), mexe}] */
  function morangueiroGrande(c, x, y, u, mad, seed, frutos, tt) {
    c.save(); c.translate(x, y); c.scale(u, u);
    const folha = (fx, fy, a, l) => {
      c.save(); c.translate(fx, fy); c.rotate(a);
      for (const [r, k] of [[-0.55, 0.8], [0, 1], [0.55, 0.8]]) {
        c.save(); c.rotate(r); const L = l * k;
        c.fillStyle = '#3f8a2f'; c.beginPath(); c.moveTo(0, 0);
        for (let i = 0; i <= 8; i++) { const q = i / 8, w = Math.sin(q * Math.PI) * L * 0.36 * (i % 2 ? 1.08 : 1); c.lineTo(w, -q * L); }
        for (let i = 8; i >= 0; i--) { const q = i / 8, w = Math.sin(q * Math.PI) * L * 0.36 * (i % 2 ? 1.08 : 1); c.lineTo(-w, -q * L); }
        c.closePath(); c.fill();
        c.fillStyle = '#5fb84a'; c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 8; i++) { const q = i / 8; c.lineTo(Math.sin(q * Math.PI) * L * 0.3, -q * L); } c.closePath(); c.fill();
        ln(c, 0, 0, 0, -L * 0.95, 0.5, '#2f6a22');
        c.restore();
      }
      c.restore();
    };
    for (let i = 0; i < 7; i++) {
      const a = -1.25 + i * 0.42 + Math.sin(tt * 1.3 + i + seed) * 0.03, l = 22 + hashN(seed, i) * 8;
      const fx = Math.sin(a) * l * 0.9, fy = -Math.cos(a) * l * 0.8;
      c.strokeStyle = '#3f7a2f'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(fx * 0.3, fy * 0.6, fx, fy); c.stroke();
      folha(fx, fy, a, 9 + hashN(seed, i + 9) * 3);
    }
    if (mad < 0.22) for (let i = 0; i < 3; i++) {
      const fx = -12 + i * 12, fy = -14 - (i % 2) * 6, ab = clamp((0.22 - mad) / 0.1);
      ln(c, 0, -4, fx, fy, 0.8, '#3f7a2f');
      for (let p = 0; p < 5; p++) el(c, fx + Math.cos(p * 1.256) * 2.6 * ab, fy + Math.sin(p * 1.256) * 2.6 * ab, 2.2 * ab, 2.2 * ab, '#ffffff');
      el(c, fx, fy, 1.6, 1.6, '#ffd34d');
    }
    else for (const f of frutos) {
      if (!f.f) continue;
      const mx = f.mexe ? Math.sin(tt * 40) * f.mexe * 1.5 : 0;
      c.strokeStyle = '#3f7a2f'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(f.dx * 0.5, -14, f.dx + mx, f.dy - 4); c.stroke();
      morango(c, f.dx + mx, f.dy, mad * (f.tom || 1), 3.4);
    }
    c.restore();
  }
  function frutosDe(seed) {
    return Array.from({ length: 4 }, (_, i) => ({ dx: -15 + i * 10 + (hashN(seed, i) - 0.5) * 3, dy: 4 + (i % 2) * 5 + hashN(seed, i + 3) * 2, f: 1, tom: 0.9 + hashN(seed, i + 7) * 0.12 }));
  }
  /** Confete caindo (tela cheia). */
  function confete(t, ini, n = 90, forca = 1) {
    const dt = t - ini; if (dt < 0) return;
    const cores = ['#ffc83d', '#ff5a6e', '#3f8efc', '#2bb673', '#ffffff', '#e8742a', '#ec407a'];
    for (let i = 0; i < n; i++) {
      const vx = (hashN(i, 1) - 0.5) * 900 * forca, vy = -(500 + hashN(i, 2) * 700) * forca;
      const x = W / 2 + (hashN(i, 3) - 0.5) * 300 + vx * Math.min(dt, 1.2) * 0.8 + Math.sin(dt * 3 + i) * 30;
      const y = H * 0.55 + vy * Math.min(dt, 0.9) + 900 * Math.max(0, dt - 0.4) ** 1.3 * 0.55 + dt * 120;
      if (y > H + 40) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(dt * (4 + hashN(i, 4) * 6) + i);
      ctx.fillStyle = cores[i % cores.length]; ctx.fillRect(-9, -4 * Math.abs(Math.cos(dt * 5 + i)) - 1, 18, 8 * Math.abs(Math.cos(dt * 5 + i)) + 2);
      ctx.restore();
    }
  }
  /** Fogos de artifício (céu): explosões em ciclo. */
  function fogos(t, n = 4, yMax = 700) {
    ctx.globalCompositeOperation = 'lighter';
    const cores = ['#ffc83d', '#ff5a6e', '#3fd0c9', '#9b59b6', '#ffffff', '#2bb673'];
    for (let j = 0; j < n; j++) {
      const per = 1.7, k = (t + j * per / n) / per, ciclo = Math.floor(k), q = k - ciclo;
      const cx = 140 + hashN(ciclo, j) * (W - 280), cy = 180 + hashN(ciclo, j + 9) * (yMax - 180), cor = cores[(ciclo + j) % cores.length];
      if (q < 0.25) { const yy = lerp(H * 0.8, cy, q / 0.25); ctx.fillStyle = '#fff2c0'; ctx.fillRect(cx - 3, yy, 6, 26); continue; }
      const e = (q - 0.25) / 0.75, r = saida(e) * 220, a = 1 - e;
      for (let i = 0; i < 30; i++) {
        const an = i / 30 * Math.PI * 2, px = cx + Math.cos(an) * r, py = cy + Math.sin(an) * r + e * e * 90;
        ctx.globalAlpha = a; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(px, py, 6 * (1 - e * 0.6), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.4; ctx.fillRect(px - 2, py - 18 * a, 4, 18 * a);
      }
      ctx.globalAlpha = a * 0.25; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function cestaGrande(c, x, y, s, n) {   // cesta de vime com n morangos
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = '#7a5634'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -14, 16, 15, 0, Math.PI, Math.PI * 2); c.stroke();
    for (let i = 0; i < Math.min(n, 18); i++) morango(c, -11 + (i % 6) * 4.4, -15 - Math.floor(i / 6) * 2.8 + (i % 2) * 0.8, 1, 2.4);
    ar(c, -17, -15, 34, 15, 4, '#b8865a'); for (let i = 0; i < 4; i++) ln(c, -16, -12 + i * 3.4, 16, -12 + i * 3.4, 0.8, '#8a5a34');
    for (let i = 0; i < 7; i++) ln(c, -14 + i * 4.7, -15, -14 + i * 4.7, -1, 0.6, '#9a6a40');
    ar(c, -18, -16, 36, 3, 1.5, '#9a6a40');
    c.restore();
  }

  // ------------------------------------------------------------------ estufa em close (lado): amadurece e a Lia colhe
  const PLANTAS_X = [420, 750, 1080, 1410], TOPO_CALHA = 1010, CHAO = 1420, U = 4.6, SL = 5.0;
  const LIA = { corpo: '#e8ebf1', calca: '#00b8a9', pele: '#f2c9a0', cabelo: '#5a3825', cabeloLongo: true };
  const POR_PE = 4, CICLO = 1.45;
  function fundoEstufaGrande(t) {
    const g = ctx.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, '#e9b48a'); g.addColorStop(1, '#c8714a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 760);
    el(ctx, 820, 250, 70, 70, 'rgba(255,240,210,0.35)'); el(ctx, 820, 250, 42, 42, '#fff1d6');
    for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#b8603c', '#a9542f', '#9c4a2a', '#8e4226'][i]; ctx.beginPath(); ctx.moveTo(0, 520 + i * 60); for (let x = 0; x <= W; x += 60) ctx.lineTo(x, 520 + i * 60 - Math.abs(Math.sin(x * 0.006 + i * 1.7)) * (90 - i * 15)); ctx.lineTo(W, 760); ctx.lineTo(0, 760); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(160,220,240,0.16)'; ctx.fillRect(0, 0, W, 760);
    for (let x = 0; x <= W; x += 135) { rt(ctx, x - 5, 0, 10, 760, '#e8ebf1'); rt(ctx, x - 5, 0, 3, 760, '#ffffff'); }
    for (let y = 0; y <= 760; y += 190) rt(ctx, 0, y - 4, W, 8, '#e8ebf1');
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(80, 0); ctx.lineTo(220, 0); ctx.lineTo(40, 760); ctx.lineTo(-100, 760); ctx.closePath(); ctx.fill();
    rt(ctx, 0, 760, W, 30, '#7d8597'); rt(ctx, 0, 760, W, 6, '#aeb4c0');
    const p = ctx.createLinearGradient(0, 790, 0, H); p.addColorStop(0, '#4a5560'); p.addColorStop(1, '#2f3740');
    ctx.fillStyle = p; ctx.fillRect(0, 790, W, H - 790);
    for (let y = 900; y < H; y += 110) rt(ctx, 0, y, W, 3, 'rgba(0,0,0,0.25)');
    for (let x = -60; x < W; x += 180) rt(ctx, x + ((Math.floor((x + 60) / 180)) % 2) * 90, 790, 3, H, 'rgba(0,0,0,0.18)');
    // luz de cultivo
    rt(ctx, 60, 820, W - 120, 18, '#3a3f4b'); ctx.fillStyle = 'rgba(255,120,255,0.95)'; ctx.fillRect(70, 834, W - 140, 6);
    const l = ctx.createLinearGradient(0, 840, 0, 1100); l.addColorStop(0, 'rgba(230,120,255,0.25)'); l.addColorStop(1, 'rgba(230,120,255,0)');
    ctx.fillStyle = l; ctx.fillRect(0, 840, W, 260);
  }
  function calhaGrande() {
    const x0 = 120, x1 = 1760;
    ar(ctx, x0, TOPO_CALHA - 8, x1 - x0, 46, 10, '#c3c9d4'); ar(ctx, x0, TOPO_CALHA - 8, x1 - x0, 14, 8, '#e8ebf1');
    rt(ctx, x0 + 14, TOPO_CALHA - 2, x1 - x0 - 28, 8, '#5a3d2a');
    ln(ctx, x0, TOPO_CALHA - 22, x1 + 40, TOPO_CALHA - 22, 4, '#5b8fd6');
    for (const x of [x0 + 50, 760, 1360, x1 - 60]) { rt(ctx, x, TOPO_CALHA + 38, 14, CHAO - TOPO_CALHA - 38, '#8e929b'); rt(ctx, x, TOPO_CALHA + 38, 4, CHAO - TOPO_CALHA - 38, '#c3c9d4'); }
    for (let x = 200; x < 1700; x += 160) rt(ctx, x, TOPO_CALHA + 14, 40, 8, '#00b8a9');
  }
  function cenaEstufa(t, id, dt, e) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    fundoEstufaGrande(t);
    const mad = id === 'morangos' ? suave(clamp((dt - 1.2) / 5)) : 1;
    // quem já foi colhido
    const fr = PLANTAS_X.map((_, j) => frutosDe(j + 4));
    let lia = null;
    if (id === 'colheita') {
      const tc = Math.max(0, dt - 0.6), total = 8;
      const n = Math.min(total, Math.floor(tc / CICLO)), q = (tc % CICLO) / CICLO;
      const fim = tc >= total * CICLO;
      for (let i = 0; i < Math.min(n + (fim ? 0 : (q > 0.45 ? 1 : 0)), total); i++) fr[Math.floor(i / POR_PE)][i % POR_PE].f = 0;
      const atual = Math.min(n, total - 1), pj = Math.floor(atual / POR_PE), alvo = fr[pj][atual % POR_PE];
      const bx = PLANTAS_X[pj] + alvo.dx * U, by = TOPO_CALHA + alvo.dy * U;
      if (!fim && q > 0.28 && q < 0.45) alvo.mexe = 1;
      // a Lia anda ajoelhada de um pé para o outro
      const lxDe = (j) => PLANTAS_X[j] - 140;
      const trocando = !fim && atual % POR_PE === 0 && atual > 0 && q < 0.25;
      const lx = trocando ? lerp(lxDe(pj - 1), lxDe(pj), suave(q / 0.25)) : lxDe(pj);
      lia = { lx, n, q: trocando ? 0 : q, fim, bx, by, tc, total, alvo, anda: trocando ? q / 0.25 * Math.PI * 4 : 0 };
    }
    // câmera: na colheita segue a Lia (ela fica no terço da esquerda); antes, os três primeiros pés no meio
    // na colheita a câmera chega mais perto (1,4x) para ver a mão pegando cada morango
    const Z = lia ? 1.3 : 1, off = lia ? 250 - lia.lx * Z : W / 2 - (PLANTAS_X[0] + PLANTAS_X[2]) / 2;
    ctx.setTransform(Z, 0, 0, Z, off, lia ? 1060 - 1150 * Z : 0);
    calhaGrande();
    PLANTAS_X.forEach((x, j) => morangueiroGrande(ctx, x, TOPO_CALHA + 2, U, mad, j + 4, fr[j], t));
    if (lia) desenharLiaColhendo(t, lia);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (lia && !CAPA) {
      selo(`🍓 ${lia.colhidos} NA CESTA`, 240, '#ff8fa0');
      if (lia.festa) { selo('PRIMEIRA COLHEITA!', 330, COR.ouro, '#140f26e6', 36); confete(t, lia.festa, 70); }
    }
    if (CAPA) return;
    if (id === 'morangos') {
      const sol = Math.round(lerp(1, 38, clamp((dt - 1.2) / 5)));
      selo(`SOL ${sol} DA ESTUFA`, 240, '#ffffff');
      if (mad > 0.98) { selo('MORANGOS DE MARTE!', 330, '#ff8fa0', '#140f26e6', 34); brilhos(t, 18); }
    }
  }
  function brilhos(t, n) {
    for (let i = 0; i < n; i++) { const q = (t * 0.8 + hashN(i, 2)) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); texto('✦', 160 + hashN(i, 3) * (W - 320), 980 + hashN(i, 4) * 180, 22 + 20 * Math.sin(q * Math.PI), '#fff4c0', { contorno: false }); }
    ctx.globalAlpha = 1;
  }
  function desenharLiaColhendo(t, L) {
    const { lx, q, fim, bx, by, tc, total } = L;
    const ombX = lx + 2 * SL, ombY = CHAO - 61 * SL;
    const cesta = { x: lx - 92, y: CHAO - 150 };   // cesta em cima do caixote, atrás dela
    rt(ctx, cesta.x - 70, CHAO - 150, 140, 150, '#8a6a4e'); rt(ctx, cesta.x - 70, CHAO - 150, 140, 12, '#b08a64'); ln(ctx, cesta.x - 70, CHAO - 75, cesta.x + 70, CHAO - 75, 3, '#6a4e36');
    const rel = (x, y) => ({ x: (x - lx) / SL, y: (y - CHAO) / SL });
    const descanso = { x: lx + 12 * SL, y: CHAO - 52 * SL };
    let mao = descanso, boca = 'sorri', olhos = 'abertos', incl = 0.1, leva = false, pulo = 0, pose = 'pe', maoT = rel(lx - 2 * SL, CHAO - 52 * SL), anda = L.anda || 0;
    const topoCesta = { x: cesta.x, y: cesta.y - 70 };
    let colhidos = Math.min(total, Math.floor(tc / CICLO) + (!fim && q > 0.9 ? 1 : 0));
    if (!fim && tc > 0) {
      if (q < 0.28) mao = lerpP(descanso, { x: bx, y: by }, suave(q / 0.28));
      else if (q < 0.45) { mao = { x: bx + Math.sin(t * 40) * 4, y: by + 4 }; boca = 'o'; }
      else if (q < 0.85) { mao = lerpP({ x: bx, y: by }, topoCesta, suave((q - 0.45) / 0.4)); mao.y -= Math.sin((q - 0.45) / 0.4 * Math.PI) * 60; leva = true; incl = -0.25; }
      else { mao = lerpP(topoCesta, descanso, suave((q - 0.85) / 0.15)); olhos = 'felizes'; incl = -0.15; }
      if (q < 0.45) incl = 0.25;
    } else if (fim) {   // o último: cheira, sorri e levanta o morango
      const f = tc - total * CICLO;
      if (f < 1.4) { mao = lerpP(descanso, { x: lx + 14 * SL, y: CHAO - 86 * SL }, suave(f / 0.5)); olhos = f > 0.5 ? 'fechados' : 'abertos'; boca = f > 0.5 ? 'sorri' : 'o'; leva = true; incl = 0.1; }
      else { const g = clamp((f - 1.4) / 0.5); mao = { x: lx + 10 * SL, y: CHAO - lerp(86, 128, saida(g)) * SL }; pulo = g >= 1 ? Math.abs(Math.sin((f - 1.9) * 7)) * 8 : 0; olhos = 'felizes'; boca = 'riso'; leva = true; maoT = rel(lx - 4 * SL, CHAO - 118 * SL - pulo * SL); }
      if (f > 0.5 && f < 1.4) for (let i = 0; i < 3; i++) { const yy = (f * 60 + i * 30) % 90; ctx.globalAlpha = 1 - yy / 90; texto('~', lx + (22 + i * 6) * SL, CHAO - 100 * SL - yy, 34, '#ff8fa0', { contorno: false }); ctx.globalAlpha = 1; }
    }
    cestaGrande(ctx, cesta.x, cesta.y, 3.2, colhidos);
    const r = pessoaGrande(ctx, lx, CHAO, SL, { ...LIA, dir: 1, pose, anda, maoF: rel(mao.x, mao.y), maoT, boca, olhos, incl, pulo, bochecha: olhos !== 'abertos' });
    if (leva) morango(ctx, r.maoF.x + 6, r.maoF.y + 8, 1, fim ? 5.2 : 3.4 * U / 4.6 * 1.1);
    if (!fim && q > 0.85 && q < 0.97) { const k2 = (q - 0.85) / 0.12; morango(ctx, topoCesta.x, topoCesta.y + k2 * 40, 1, 3.6); }
    L.colhidos = colhidos;
    L.festa = fim && tc - total * CICLO > 1.4 ? etapaEm(t).e.ini + 0.6 + total * CICLO + 1.5 : 0;
  }
  const lerpP = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });

  // ------------------------------------------------------------------ festa na cantina (close): cada um prova o seu
  const MESA_Y = 1330, CHAO_F = 1560, SF = 4.1;
  function fundoCantina(t, balanco) {
    const g = ctx.createLinearGradient(0, 0, 0, CHAO_F); g.addColorStop(0, '#efe7da'); g.addColorStop(1, '#d6c9b6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // janelões com Marte
    for (const x of [70, 410, 750]) {
      ar(ctx, x, 330, 260, 300, 26, '#3a3f4b');
      const c = ctx.createLinearGradient(0, 340, 0, 620); c.addColorStop(0, '#f0b98c'); c.addColorStop(1, '#c4673f');
      ctx.save(); ar(ctx, x + 12, 342, 236, 276, 18, c); ctx.restore();
      ctx.fillStyle = '#9c4a2a'; ctx.beginPath(); ctx.moveTo(x + 12, 560); for (let i = 0; i <= 8; i++) ctx.lineTo(x + 12 + i * 29.5, 540 - Math.abs(Math.sin(i * 1.3 + x)) * 50); ctx.lineTo(x + 248, 618); ctx.lineTo(x + 12, 618); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 30, 350, 40, 260);
    }
    el(ctx, 500, 410, 26, 26, '#fff1d6');
    // bandeirolas e luzinhas balançando
    for (let fila = 0; fila < 2; fila++) {
      const y0 = 130 + fila * 120;
      for (let i = 0; i < 12; i++) {
        const x = 20 + i * 92, y = y0 + Math.sin(i / 11 * Math.PI) * 50 + Math.sin(t * 2 + i) * 3 * balanco;
        ctx.fillStyle = ['#e8742a', '#ffffff', '#3f8efc', '#ffc83d', '#2bb673', '#ec407a'][(i + fila) % 6];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y + 4); ctx.lineTo(x + 35, y + 60); ctx.closePath(); ctx.fill();
      }
      ln(ctx, 0, y0, W, y0, 3, '#7d8597');
    }
    for (let i = 0; i < 16; i++) { const x = 40 + i * 66, y = 300 + Math.sin(i * 0.4) * 10, a = 0.6 + 0.4 * Math.sin(t * 5 + i * 1.7); el(ctx, x, y, 16, 16, `rgba(255,220,140,${0.25 * a})`); el(ctx, x, y, 6, 6, '#fff3c4'); }
    // balões
    for (let i = 0; i < 5; i++) { const x = 60 + i * 240 + Math.sin(t + i) * 8, y = 700 + Math.sin(t * 1.5 + i * 2) * 14; ln(ctx, x, y + 50, x + Math.sin(t + i) * 10, y + 200, 2, '#7d8597'); el(ctx, x, y, 40, 50, ['#ff5a6e', '#ffc83d', '#3f8efc', '#2bb673', '#ec407a'][i]); el(ctx, x - 12, y - 18, 9, 14, 'rgba(255,255,255,0.45)'); }
    rt(ctx, 0, CHAO_F, W, H - CHAO_F, '#b8aa98');
    for (let x = 0; x < W; x += 120) for (let y = CHAO_F; y < H; y += 60) if (((x / 120) + (y - CHAO_F) / 60) % 2 === 0) rt(ctx, x, y, 120, 60, 'rgba(255,255,255,0.12)');
  }
  function mesa(fatias) {
    ar(ctx, 150, MESA_Y, W - 300, 28, 8, '#b08a64'); ar(ctx, 150, MESA_Y, W - 300, 9, 6, '#caa47c');
    rt(ctx, 170, MESA_Y + 28, W - 340, 140, '#8a6a4e'); rt(ctx, 170, MESA_Y + 28, W - 340, 10, '#5a3d2a');
    ar(ctx, 160, MESA_Y + 2, W - 320, 70, 6, '#f4f6fa'); for (let x = 170; x < W - 170; x += 50) rt(ctx, x, MESA_Y + 2, 25, 70, '#e04f5f');   // toalha xadrez
    for (let x = 170; x < W - 170; x += 50) rt(ctx, x, MESA_Y + 36, 50, 18, 'rgba(255,255,255,0.35)');
    // tigela grande
    el(ctx, W / 2, MESA_Y - 6, 120, 26, '#c3c9d4'); 
    for (let i = 0; i < fatias; i++) morango(ctx, W / 2 - 90 + (i % 9) * 22, MESA_Y - 18 - Math.floor(i / 9) * 14 + (i % 2) * 4, 1, 5.4);
    ctx.fillStyle = '#e8ebf1'; ctx.beginPath(); ctx.ellipse(W / 2, MESA_Y - 6, 120, 26, 0, 0, Math.PI); ctx.lineTo(W / 2 - 90, MESA_Y + 30); ctx.lineTo(W / 2 + 90, MESA_Y + 30); ctx.closePath(); ctx.fill();
    rt(ctx, W / 2 - 100, MESA_Y + 2, 200, 5, '#ff8fa0');
  }
  function convivas() {
    const m = CM.mundo.colonos, gente = m.slice(-4);
    const xs = [175, 375, 705, 905], dirs = [1, 1, -1, -1];
    return gente.map((p, i) => ({ p, x: xs[i], dir: dirs[i], cor: coresDe(p.seed), ini: 0.7 + [0, 2.1, 1.0, 3.1][i] }));
  }
  /** Um colono comendo: pega da tigela, morde, mastiga feliz, morde de novo. Devolve o que desenhar na mão. */
  function comer(f) {
    // f = segundos desde o começo da vez dele
    const st = { maoF: null, boca: 'sorri', olhos: 'abertos', mastiga: 0, bochecha: false, pulo: 0, fruta: null, coracao: -1 };
    if (f < 0) return st;
    const prato = { x: 30, y: -50 }, perto = { x: 20, y: -86 }, boca = { x: 14, y: -86 }, baixo = { x: 20, y: -64 };
    if (f < 0.5) { st.maoF = lerpP({ x: 8, y: -52 }, prato, suave(f / 0.5)); st.boca = 'o'; }
    else if (f < 1.0) { st.maoF = lerpP(prato, perto, suave((f - 0.5) / 0.5)); st.fruta = 1; }
    else if (f < 1.25) { st.maoF = lerpP(perto, boca, (f - 1) / 0.25); st.boca = 'aberta'; st.fruta = 1; }
    else if (f < 2.4) { st.maoF = lerpP(boca, baixo, clamp((f - 1.25) / 0.3)); st.boca = 'mastiga'; st.mastiga = f; st.olhos = 'fechados'; st.bochecha = true; st.fruta = 0.55; if (f > 1.9) st.coracao = (f - 1.9) / 1.2; }
    else if (f < 2.7) { st.maoF = lerpP(baixo, boca, (f - 2.4) / 0.3); st.boca = 'aberta'; st.fruta = 0.55; st.olhos = 'felizes'; }
    else if (f < 3.6) { st.maoF = { x: 12, y: -56 }; st.boca = 'mastiga'; st.mastiga = f; st.olhos = 'felizes'; st.bochecha = true; st.pulo = Math.abs(Math.sin((f - 2.7) * 7)) * 5; if (f < 3.1) st.coracao = 0.95; }
    else { st.boca = 'riso'; st.olhos = 'felizes'; st.bochecha = true; st.maoF = { x: 14 + Math.sin(f * 4) * 2, y: -60 }; }
    return st;
  }
  function cenaFesta(t, id, dt, k, e) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const festa = etapa('festa'), tf = t - festa.ini;
    const brinde = etapa('brinde'), tb = t - brinde.ini, emBrinde = t >= brinde.ini;
    const ZF = id === 'festa' || id === 'brinde' ? 1.28 : 1.0;
    ctx.setTransform(ZF, 0, 0, ZF, W / 2 - W / 2 * ZF, 1250 - 1350 * ZF);
    fundoCantina(t, emBrinde ? 1 : 0.4);
    const cs = convivas(), comidos = cs.filter((c) => tf - c.ini > 0.5).length;
    const desenha = [];
    // Vega no meio, atrás da mesa
    const vegaEst = emBrinde ? { maoF: { x: 6, y: -130 + Math.sin(tb * 6) * 4 }, boca: tb < 3 ? 'aberta' : 'riso', olhos: 'felizes', pulo: Math.abs(Math.sin(tb * 6)) * 5 }
      : { maoF: { x: 16, y: -58 }, boca: 'sorri', olhos: 'abertos' };
    if (emBrinde && tb < 3) vegaEst.boca = Math.sin(tb * 18) > 0 ? 'aberta' : 'o';
    desenha.push(() => {
      const r = pessoaGrande(ctx, W / 2 + 10, MESA_Y + 40, SF * 0.95, { dir: 1, corpo: '#e2603b', calca: '#ffc83d', pele: '#e0ac7e', cabelo: '#2b1b10', maoT: emBrinde ? { x: -10, y: -125 + Math.sin(tb * 6 + 1) * 4 } : null, ...vegaEst });
      if (emBrinde) morango(ctx, r.maoF.x + 2, r.maoF.y - 14, 1, 6.5);
      tag('Comandante Vega', W / 2 + 10, MESA_Y + 40 - 128 * SF * 0.95, '#e2603b');
    });
    for (const c of cs) {
      const st = emBrinde ? { maoF: { x: 10, y: -132 + Math.sin(tb * 6 + c.x) * 5 }, boca: 'riso', olhos: 'felizes', bochecha: true, pulo: Math.abs(Math.sin(tb * 6 + c.x * 0.01)) * 9, fruta: 1 } : comer(tf - c.ini);
      desenha.push(() => {
        const r = pessoaGrande(ctx, c.x, CHAO_F, SF, { dir: c.dir, corpo: c.cor.acento, calca: c.cor.acento2, pele: c.cor.cabeca.pele, cabelo: c.cor.cabeca.cabelo, ...st, maoT: emBrinde ? { x: -2, y: -128 + Math.sin(tb * 6 + c.x + 1) * 5 } : null });
        if (st.fruta) {
          const s = 5.6;
          morango(ctx, r.maoF.x + c.dir * 4, r.maoF.y - 10, 1, s * (st.fruta < 1 ? 0.8 : 1));
          if (st.fruta < 1) el(ctx, r.maoF.x + c.dir * 4, r.maoF.y - 18, 5, 4, '#f7d6dc');   // a mordida
        }
        if (st.coracao >= 0 && st.coracao < 1) { ctx.globalAlpha = 1 - st.coracao; texto('♥', r.boca.x + c.dir * 40, r.boca.y - 60 - st.coracao * 120, 54 + st.coracao * 20, '#ff5a6e', { contorno: false }); ctx.globalAlpha = 1; }
        if (!emBrinde && tf - c.ini > 1.4 && tf - c.ini < 2.4) balao(c.dir > 0 ? 'HMMM!' : 'QUE DELÍCIA!', r.boca.x + c.dir * 60, r.boca.y - 330);
        tag(c.p.nome, c.x, CHAO_F - 128 * SF - st.pulo * SF, c.cor.acento);
      });
    }
    desenha[0]();
    mesa(Math.max(0, 22 - comidos * 3));
    for (let i = 1; i < desenha.length; i++) desenha[i]();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (CAPA) return;
    if (id === 'festa') selo('FESTA NA CANTINA 🍓', 240, '#ff8fa0');
    if (emBrinde) { confete(t, brinde.ini + 0.3, 120); confete(t, brinde.ini + 2.6, 90, 0.8); }
    if (id === 'brinde') selo('UM BRINDE AOS COLONOS!', 240, COR.ouro, '#140f26e6', 34);
    if (id === 'creditos' || id === 'convite') creditosFesta(t, id, k);
  }
  function tag(nome, x, y, cor) {
    ctx.font = `22px ${FONTE}`; const w = ctx.measureText(nome).width + 24;
    rt(ctx, x - w / 2, y - 20, w, 38, '#140f26dd'); rt(ctx, x - w / 2, y + 14, w, 5, cor);
    texto(nome, x, y, 22, '#ffffff', { contorno: false });
  }
  function balao(txt, x, y) {
    ctx.font = `26px ${FONTE}`; const w = ctx.measureText(txt).width + 40;
    x = clamp(x, w / 2 + 10, W - w / 2 - 10);
    ar(ctx, x - w / 2, y - 32, w, 64, 20, '#ffffff'); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 14, y + 30); ctx.lineTo(x, y + 52); ctx.lineTo(x + 10, y + 30); ctx.fill();
    texto(txt, x, y + 2, 26, '#e0213a', { contorno: false });
  }
  function creditosFesta(t, id, k) {
    const cr = etapa('creditos'), tc = t - cr.ini;
    ctx.fillStyle = 'rgba(20,10,40,0.55)'; ctx.fillRect(0, 0, W, H);
    fogos(t, 4, 620);
    confete(t, cr.ini + Math.floor(tc / 2.5) * 2.5, 60, 0.7);
    if (id === 'creditos') {
      const pop = saida(clamp(tc / 0.4));
      ctx.save(); ctx.translate(W / 2, 250); ctx.scale(pop, pop); texto('VALEU,', 0, -40, 60, '#ffffff'); texto('COLONOS!', 0, 45, 72, COR.ouro); ctx.restore();
      const nomes = CM.nomes, col = 3, lh = 58, porTela = 15, dur = Math.max(1, cr.fim - cr.ini - 1.2);
      const paginas = Math.ceil(nomes.length / porTela), pg = Math.min(paginas - 1, Math.floor(tc / (dur / paginas))), tp = tc - pg * (dur / paginas);
      nomes.slice(pg * porTela, pg * porTela + porTela).forEach((n, i) => {
        const a = saida(clamp((tp - i * 0.06) / 0.3)), x = W / 2 + ((i % col) - 1) * 340, y = 470 + Math.floor(i / col) * lh * 1.7;
        ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
        ctx.font = `24px ${FONTE}`; const w = Math.min(320, ctx.measureText(n).width + 30);
        rt(ctx, -w / 2, -26, w, 52, ['#e8742a', '#3f8efc', '#2bb673', '#ec407a', '#9b59b6'][(i + pg) % 5]);
        texto(n, 0, 0, n.length > 14 ? 17 : 24, '#ffffff', { maxW: 300 });
        ctx.restore();
      });
      texto(`${CM.populacao} COLONOS EM MARTE`, W / 2, 1290, 30, COR.ouro);
    } else {
      ctx.globalAlpha = saida(k * 3);
      caixa(70, 420, W - 140, 360, 0.94, COR.ouro);
      texto('QUER ENTRAR', W / 2, 500, 46, '#ffffff');
      texto('NA PRÓXIMA FESTA?', W / 2, 570, 42, '#ffffff');
      texto('COMENTA AÍ 👇', W / 2, 680, 50, COR.ouro);
      ctx.globalAlpha = 1;
    }
  }

  // ------------------------------------------------------------------ câmeras de cada cena
  const casaFoco = () => {
    const cs = CM.mundo.colonos.filter((p) => p.y > CENTRO_T.y + 4 && Math.abs(p.x - CENTRO_T.x) < 12);
    const p = cs[0] || CM.mundo.colonos[0];
    return { x: p.x * CS + 8, y: p.y * CS + 10 };
  };

  // ------------------------------------------------------------------ texto grande da narração (blocos de até 3 palavras)
  let BLOCOS = [];
  function prepararTextos() {
    BLOCOS = [];
    for (const e of CM.etapas) {
      let atual = [], tam = 0;
      const fecha = () => { if (atual.length) BLOCOS.push(atual); atual = []; tam = 0; };
      for (const w of e.palavras || []) {
        if (atual.length && (tam + w.p.length + 1 > 22 || atual.length >= 3)) fecha();
        atual.push(w); tam += w.p.length + 1;
        if (/[.!?:,]$/.test(w.p) && tam >= 6) fecha();
      }
      fecha();
    }
    BLOCOS = BLOCOS.map((b, j, todos) => ({ b, ini: b[0].i, fim: Math.min(todos[j + 1] ? todos[j + 1][0].i : b[b.length - 1].f + 0.5, b[b.length - 1].f + 0.9) }));
  }
  function textoGrande(t, y0base = 1430) {
    const x = BLOCOS.find((q) => t >= q.ini && t < q.fim);
    if (!x) return;
    const pulo = 1 + 0.22 * (1 - saida(clamp((t - x.ini) / 0.13)));
    const fala = x.b.filter((w) => t >= w.i).pop();
    const pal = x.b.map((w) => w.p.toUpperCase());
    ctx.font = `64px ${FONTE}`;
    const esp = ctx.measureText(' ').width;
    const larg = (ws) => ws.reduce((a, p) => a + ctx.measureText(p).width, 0) + esp * (ws.length - 1);
    let linhas = [x.b.map((_, i) => i)];
    if (larg(pal) > W - 120 && pal.length > 1) linhas = [[0], x.b.slice(1).map((_, i) => i + 1)];
    if (pal.length === 3 && larg(pal) > W - 120) linhas = [[0, 1], [2]];
    const y0 = y0base - (linhas.length - 1) * 42;
    ctx.save(); ctx.translate(W / 2, y0); ctx.scale(pulo, pulo); ctx.translate(-W / 2, -y0);
    linhas.forEach((li, n) => {
      const ws = li.map((i) => pal[i]);
      let s = 64; ctx.font = `${s}px ${FONTE}`;
      while (larg(ws) > W - 100 && s > 30) { s -= 2; ctx.font = `${s}px ${FONTE}`; }
      let xx = W / 2 - larg(ws) / 2;
      const y = y0 + n * 84;
      li.forEach((i) => {
        ctx.font = `${s}px ${FONTE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0009'; ctx.fillText(pal[i], xx + 6, y + 7);
        texto(pal[i], xx, y, s, x.b[i] === fala ? COR.ouro : '#ffffff', { alinhar: 'left', maxW: 9999 });
        xx += ctx.measureText(pal[i]).width + esp;
      });
    });
    ctx.restore();
  }
  function selo(txt, y, cor = COR.ouro, fundo = '#140f26e6', tam = 30) {
    ctx.font = `${tam}px ${FONTE}`;
    const w = ctx.measureText(txt).width + 48;
    rt(ctx, W / 2 - w / 2 + 6, y + 6, w, tam + 34, '#0008'); rt(ctx, W / 2 - w / 2, y, w, tam + 34, fundo);
    rt(ctx, W / 2 - w / 2, y, w, 5, cor);
    texto(txt, W / 2, y + (tam + 34) / 2 + 2, tam, cor, { contorno: false });
  }
  function coracoes(t, n, x0, y0, larg) {   // corações subindo
    for (let i = 0; i < n; i++) {
      const q = (t * 0.45 + hashN(i, 7)) % 1, x = x0 + hashN(i, 8) * larg + Math.sin(t * 2 + i) * 20, y = y0 - q * 520;
      ctx.globalAlpha = Math.sin(q * Math.PI) * 0.9;
      texto('♥', x, y, 34 + hashN(i, 9) * 30, ['#ff5a6e', '#ff8fa0', COR.ouro][i % 3], { contorno: false });
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ quadro
  function desenharComemoracao(t) {
    const { e, k, dt } = etapaEm(t);
    const m = CM.mundo, base = m.base, cBase = { x: (base.x + base.w / 2) * CS, y: (base.y + base.h / 2) * CS };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const id = e.id;
    if (id === 'antigo' || id === 'obrigado') {
      // visual ANTIGO: voo lento por cima da colônia, depois desce até as casas
      const ini = etapa('antigo').ini, tt = t - ini, kk = clamp(tt / (etapa('obrigado').fim - ini));
      const z = lerp(2.2, 3.4, suave(kk)), cx = lerp(cBase.x - 40, cBase.x + 30, kk), cy = lerp(cBase.y - 40, cBase.y + 120, suave(kk));
      mapaAntigo(cx, cy, z, tt);
      if (!CAPA && id === 'antigo') { const p = saida(clamp((dt - 0.6) / 0.4)); ctx.save(); ctx.translate(W / 2, 330); ctx.scale(p, p); texto(`${CM.populacao} COLONOS!`, 0, 0, 80, COR.ouro); ctx.restore(); if (dt > 0.9) confete(t, etapa('antigo').ini + 0.9, 80); }
      if (!CAPA && id === 'obrigado') { coracoes(t, 18, 60, 1250, W - 120); if (dt > 0.5) selo('VALEU, COLONOS!', 240, COR.ouro, '#140f26e6', 40); }
    } else if (id === 'presente') {
      // o presente: um clarão dourado varre a tela e, onde passa, o visual novo aparece no lugar do antigo
      const cx = cBase.x + 30, cy = cBase.y + 120, z = 3.4;
      const vira = suave(clamp((k - 0.45) / 0.5));
      mapaNovo(cx, cy, z, t);
      const sx = lerp(-120, W + 120, vira);
      if (vira < 1) {
        ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W - sx + 10, H); ctx.clip();
        mapaAntigo(cx, cy, z, t - etapa('antigo').ini);
        ctx.restore();
      }
      if (vira > 0 && vira < 1) {   // a faixa de luz com faíscas
        const g = ctx.createLinearGradient(sx - 90, 0, sx + 30, 0);
        g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(0.75, 'rgba(255,236,180,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0.95)');
        ctx.fillStyle = g; ctx.fillRect(sx - 90, 0, 120, H);
        for (let i = 0; i < 26; i++) { const yy = hashN(i, Math.floor(t * 12)) * H; texto('✦', sx + (hashN(i, 3) - 0.5) * 60, yy, 18 + hashN(i, 4) * 26, '#fff6c8', { contorno: false }); }
      }
      if (!CAPA && k < 0.45) selo('E TEM PRESENTE...', 240, '#ffffff');
      if (!CAPA && vira >= 1) selo('COLÔNIA REFORMADA!', 240, COR.ouro, '#140f26e6', 40);
    } else if (id === 'nova') {
      // tour aéreo: sobe e mostra a colônia inteira
      const z = lerp(3.4, 1.55, suave(k)), cx = lerp(cBase.x + 30, cBase.x, suave(k)), cy = lerp(cBase.y + 120, cBase.y + 20, suave(k));
      mapaNovo(cx, cy, z, t);
    } else if (id === 'casas') {
      // close nas casas: as janelas acendem uma a uma
      const f = casaFoco(), z = lerp(6.5, 5.5, k), cx = f.x + lerp(-60, 60, k), cy = f.y;
      const ordem = m.colonos.map((p, i) => ({ i, d: Math.hypot(p.x * CS - cx, p.y * CS - cy) })).sort((a, b) => a.d - b.d).map((o, n) => [o.i, n]);
      const rank = new Map(ordem);
      mapaNovo(cx, cy, z, t, { luzCasa: (i) => dt > 1.2 + (rank.get(i) || 0) * 0.45 });
    } else if (id === 'postes') {
      // anoitece e os postes do muro acendem um por um, do portão para os lados
      const z = 4.6, gx = CENTRO_T.x * CS + 8, gy = (CENTRO_T.y + 13) * CS, cx = gx + lerp(-40, 40, k), cy = gy - 30;
      const aceso = (x) => clamp((dt - 1.4 - Math.abs(x - gx) / 16 * 0.12) / 0.3), noite = suave(clamp(dt / 1.5));
      const { tx, ty } = mapaNovo(cx, cy, z, t, { noite, aceso, luzCasa: () => dt > 1.2 });
      const mx0 = (CENTRO_T.x - 12) * CS, mx1 = (CENTRO_T.x + 13) * CS, my1 = (CENTRO_T.y + 13) * CS;
      ctx.globalCompositeOperation = 'lighter';
      for (let x = mx0; x < mx1; x += 32) {
        const a = aceso(x) * noite; if (a <= 0) continue;
        const sx = tx + x * z, sy = ty + (my1 - 11) * z;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22 * z);
        g.addColorStop(0, `rgba(255,214,140,${0.55 * a})`); g.addColorStop(0.25, `rgba(255,170,90,${0.22 * a})`); g.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = g; ctx.fillRect(sx - 22 * z, sy - 22 * z, 44 * z, 44 * z);
        const g2 = ctx.createRadialGradient(sx, sy + 8 * z, 0, sx, sy + 8 * z, 12 * z);
        g2.addColorStop(0, `rgba(255,220,150,${0.3 * a})`); g2.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = g2; ctx.fillRect(sx - 12 * z, sy - 4 * z, 24 * z, 24 * z);
      }
      ctx.globalCompositeOperation = 'source-over';
    } else if (id === 'robos') {
      // os quatro robôs passam em fila pela avenida, com as peças novas
      const ay = (CENTRO_T.y + AVY) * CS + 12, cx = lerp(-10, 60, k) * 1 + (CENTRO_T.x - 9) * CS, z = 8;
      mapaNovo(cx, ay - 14, z, t, { semGente: true, extra: (atores, tt) => {
        const fns = [A.tatuNovo, A.formigaNova, A.espanadorNovo, A.rodinhaNovo];
        fns.forEach((fn, i) => { const rx = cx - 70 + dt * 22 - i * 26; atores.push({ y: ay, d: () => fn(ctx, rx, ay, 1, tt, { anda: true, carregado: i === 0, turbo: i === 2 }) }); });
      } });
    } else if (id === 'morangos' || id === 'colheita') {
      cenaEstufa(t, id, dt, e);
    } else if (id === 'festa' || id === 'brinde' || id === 'creditos' || id === 'convite') {
      cenaFesta(t, id, dt, k, e);
    }
    if (CAPA) return;
    // topo: marca da série
    if (!['creditos', 'convite', 'festa', 'brinde', 'morangos', 'colheita'].includes(id)) {
      ctx.font = `22px ${FONTE}`;
      const txt = id === 'antigo' || id === 'obrigado' ? 'OPERAÇÃO MARTE ZERO' : 'OPERAÇÃO MARTE ZERO · REFORMA';
      const w = ctx.measureText(txt).width + 36;
      rt(ctx, W / 2 - w / 2, 120, w, 50, '#140f26dd'); rt(ctx, W / 2 - w / 2, 120, w, 4, COR.marte);
      texto(txt, W / 2, 147, 22, '#ffffff', { contorno: false });
    }
    textoGrande(t);
    const flash = id === 'presente' ? clamp(1 - Math.abs(k - 0.95) / 0.06) * 0.6 : 0;
    if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = '#fff6d0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    const preto = Math.max(1 - clamp(t / 0.5), clamp((t - (CM.duracao - 0.8)) / 0.8));
    if (preto > 0) { ctx.globalAlpha = preto; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  window.carregarComemoracao = function (info) {
    CM = info;
    ANEL = 0;
    for (const p of CM.mundo.colonos) ANEL = Math.max(ANEL, Math.floor((dist(p.x, p.y) - R0_T + 1) / PASSO_T));
    CASAS = new Set(CM.mundo.colonos.map((p) => `${p.x},${p.y}`));
    RESERV = [CM.mundo.base, CM.mundo.praca, ...CM.mundo.obras].filter(Boolean).map((o) => ({ x0: o.x - 1, y0: o.y - 1, x1: o.x + o.w + 1, y1: o.y + o.h + 1 }));
    prepararTextos();
    return { quadros: Math.ceil(CM.duracao * EP.fps), duracao: CM.duracao };
  };
  window.quadroComemoracao = function (i, qualidade = 0.9) { desenharComemoracao(i / EP.fps); return cv.toDataURL('image/jpeg', qualidade); };
  window.desenharComemoracao = desenharComemoracao;
  /** Capa vertical (IG/TikTok): metade antiga, metade nova, com o título. */
  window.desenharCapaComemoracao = function (t, linhas) {
    CAPA = true;
    try { desenharComemoracao(t); } finally { CAPA = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, 'rgba(8,5,20,0.85)'); g.addColorStop(1, 'rgba(8,5,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 760);
    let y = 190;
    linhas.forEach(([txt, tam, cor], n) => { if (n) y += (linhas[n - 1][1] + tam) * 0.62; texto(txt, W / 2, y, tam, cor || '#ffffff', { maxW: W - 70 }); });
  };
})();
