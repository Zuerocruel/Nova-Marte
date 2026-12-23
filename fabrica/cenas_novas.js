// Episódios na ARTE NOVA (do ep. 19 em diante): o mapa do vídeo passa a ser o mesmo do Mundo ao vivo (arte_nova.js) e
// as cenas próprias são desenhadas em resolução cheia, sem pixels grandes. O diretor.js chama desenharMapaEp e o
// tomadas.js procura aqui (CENAS_NOVAS[tipo]) antes das tomadas antigas. Bonecos de perto: pessoaGrande (a mesma do
// vídeo "Obrigado, colonos").
window.ARTE_NOVA_DESDE = 19;
(() => {
  const A = ARTE;
  const hashN = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const el = (c, x, y, rx, ry, cor) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); c.fill(); };
  const rt = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
  const ar = (c, x, y, w, h, r, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); c.fill(); };
  const ln = (c, x1, y1, x2, y2, l, cor) => { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const pol = (c, pts, cor) => { c.fillStyle = cor; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
  const grad = (y0, y1, ...cs) => { const g = ctx.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
  const lerpP = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
  const faixa = (k, a, b) => clamp((k - a) / (b - a));
  function luz(x, y, r, cor, a = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function coresDe(seed) {
    const g = gerarSprite(seed);
    return { acento: g[7][4] || '#3f8efc', acento2: g[9][4] || '#3f8efc', cabeca: { pele: g[8][2] || '#e0ac7e', cabelo: g[1][4] || '#2b1b10' } };
  }
  const roupa = (seed) => { const c = coresDe(seed); return { corpo: c.acento, calca: c.acento2, pele: c.cabeca.pele, cabelo: c.cabeca.cabelo }; };
  const LIA = { corpo: '#e8ebf1', calca: '#00b8a9', pele: '#f2c9a0', cabelo: '#5a3825', cabeloLongo: true };
  const VEGA = { corpo: '#e2603b', calca: '#ffc83d', pele: '#e0ac7e', cabelo: '#2b1b10' };
  function selo(txt, y, cor = '#ffffff', tam = 34, fundo = '#140f26e6') {
    ctx.font = `${tam}px ${FONTE}`;
    const w = Math.min(W - 80, ctx.measureText(txt).width + 60), h = tam * 2.1;
    ar(ctx, W / 2 - w / 2, y - h / 2, w, h, 14, fundo); rt(ctx, W / 2 - w / 2 + 14, y + h / 2 - 6, w - 28, 6, cor);
    texto(txt, W / 2, y, tam, cor, { contorno: false, maxW: w - 40 });
  }
  function placaNome(nome, x, y, cor, sub = '', a = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.font = `30px ${FONTE}`;
    const w = Math.min(W - 120, Math.max(ctx.measureText(nome).width, sub ? sub.length * 18 : 0) + 50), h = sub ? 96 : 62;
    ar(ctx, -w / 2, -h / 2, w, h, 14, '#140f26ee'); rt(ctx, -w / 2 + 14, h / 2 - 7, w - 28, 7, cor);
    texto(nome, 0, sub ? -16 : -2, 30, '#ffffff', { contorno: false, maxW: w - 40 });
    if (sub) texto(sub, 0, 24, 18, COR.agua, { contorno: false, maxW: w - 30 });
    ctx.restore();
  }

  function mistCor(a, b, k) {
    const h = (s) => s[0] !== '#' ? s.match(/\d+/g).slice(0, 3).map(Number) : s.length < 7 ? [1, 2, 3].map((i) => parseInt(s[i] + s[i], 16)) : [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const p = h(a), q = h(b), m = p.map((v, i) => Math.round(v + (q[i] - v) * clamp(k)));
    return `rgb(${m[0]},${m[1]},${m[2]})`;
  }
  const mistHex = mistCor;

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
    const aj = o.pose === 'ajoelha', ag = o.pose === 'agacha';   // agacha: os dois joelhos dobrados, quadril baixo (ep. 20)
    const quad = aj ? { x: 0, y: -30 } : ag ? { x: -4, y: -32 } : { x: 0, y: -50 };
    // tronco inclinado (ep. 20: empurrar, soldar, debruçar): gira o corpo de cima em volta do quadril; os alvos das mãos
    // continuam no espaço da tela (girados de volta aqui)
    const tr = o.tronco || 0, cs = Math.cos(tr), sn = Math.sin(tr);
    const gira = (p, sg = 1) => { const dx = p.x - quad.x, dy = p.y - quad.y; return { x: quad.x + dx * cs - dy * sn * sg, y: quad.y + dx * sn * sg + dy * cs }; };
    const giraT = (c2) => { if (tr) { c2.translate(quad.x, quad.y); c2.rotate(tr); c2.translate(-quad.x, -quad.y); } };
    const omb = { x: 2, y: quad.y - 31 }, ombT = { x: -3, y: quad.y - 32 };
    // sombra
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, (o.pulo || 0) / 1, 22, 4, 0, 0, Math.PI * 2); c.fill();
    const mloc = (p) => p ? gira({ x: p.x * d, y: p.y }, -1) : null;   // alvos vêm no espaço da tela (já espelhados aqui)
    // braço de trás
    const mT = mloc(o.maoT) || { x: ombT.x - 4, y: ombT.y + 30 };
    const cT = ik(ombT.x, ombT.y, mT.x, mT.y, 17, 17, 1);
    c.save(); giraT(c);
    membro(c, ombT.x, ombT.y, cT.x, cT.y, cT.mx, cT.my, 7.5, corS, mistCor(corS, '#000', 0.3));
    el(c, cT.mx, cT.my, 4.2, 4.2, '#c9ced8');
    c.restore();
    // pernas
    const perna = (qx, qy, jx, jy, px, py, frente) => {
      membro(c, qx, qy, jx, jy, px, py, 10, frente ? cal : calS, mistCor(frente ? calS : calS, '#000', 0.35));
      ar(c, px - 5, py - 5, 15, 6, 2.5, '#454b5a'); rt(c, px - 5, py - 0.8, 15, 1.6, '#2b2f3a');
    };
    if (aj) { perna(quad.x - 2, quad.y, -14, -3, -26, -1, false); perna(quad.x + 2, quad.y, 16, -22, 15, 0, true); }
    else if (ag) { perna(quad.x - 2, quad.y, 12, -19, -3, 0, false); perna(quad.x + 2, quad.y, 17, -23, 7, 0, true); }
    else {
      const b = o.anda ? Math.sin(o.anda) * 7 : 0;
      perna(quad.x - 2, quad.y, -2 - b * 0.4, -25, -4 - b, 0, false); perna(quad.x + 2, quad.y, 2 + b * 0.4, -25, 4 + b, 0, true);
    }
    giraT(c);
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
    if (o.capacete) {   // lugar sem ar: casco e visor
      el(c, 0, 1, 17, 17.5, '#dfe3ea'); el(c, -3, -3, 12, 12, 'rgba(255,255,255,0.55)'); el(c, 4, 2, 12.5, 12, '#22304d'); el(c, 4, 2, 11, 10.5, '#16213a');
      el(c, 8, -3, 4, 2.6, 'rgba(160,215,255,0.75)'); ar(c, -15, -2, 5, 9, 2, '#e8742a');
    }
    c.restore();
    // braço da frente
    const mF = mloc(o.maoF) || { x: omb.x + 3, y: omb.y + 31 };
    const cF = ik(omb.x, omb.y, mF.x, mF.y, 17, 17, 1);
    membro(c, omb.x, omb.y, cF.x, cF.y, cF.mx, cF.my, 8, cor, mistCor(corS, '#000', 0.25));
    el(c, cF.mx, cF.my, 4.4, 4.4, '#dfe3ea'); el(c, cF.mx + 1, cF.my - 1, 1.6, 1.2, 'rgba(255,255,255,0.7)');
    c.restore();
    // ponto da mão da frente no espaço do chamador (para desenhar o que ela segura)
    const pF = gira({ x: cF.mx, y: cF.my }), pT = gira({ x: cT.mx, y: cT.my }), pB = gira({ x: 9.4, y: quad.y - 47 + 8.6 });
    return { maoF: { x: x + pF.x * s * d, y: y - (o.pulo || 0) * s + pF.y * s }, maoT: { x: x + pT.x * s * d, y: y - (o.pulo || 0) * s + pT.y * s },
      boca: { x: x + pB.x * s * d, y: y - (o.pulo || 0) * s + pB.y * s } };
  }

  // ================================================================== MAPA
  const CT = { x: 5, y: -8 }, BLOCO_T = 32;
  let RES = null;
  function preparar() {
    const m = EP.mundo;
    const rs = [m.base, m.praca, ...m.obras].filter(Boolean).map((o) => ({ x0: o.x - 1, y0: o.y - 1, x1: o.x + o.w + 1, y1: o.y + o.h + 1 }));
    for (const c of m.crateras || []) { const r = c.r / CASA + 1; rs.push({ x0: c.x - r, y0: c.y - r, x1: c.x + r, y1: c.y + r }); }
    const casas = new Set(m.colonos.filter((c) => !c.vila).map((c) => `${c.x},${c.y}`));
    RES = { livre: (x, y) => livreBase(x, y) && !rs.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1), casa: (x, y) => casas.has(`${x},${y}`), blocos: new Map(), bytes: 0 };
  }
  const livreBase = (x, y) => { const d = Math.max(Math.abs(x - CT.x), Math.abs(y - CT.y)); return d < 11 || d > 14 + 5 * ((EP.lotes || {}).anel || 0) + 3; };
  function bloco(bx, by, res) {
    const k = `${bx},${by},${res}`;
    let c = RES.blocos.get(k);
    if (c) RES.blocos.delete(k);   // volta para o fim da fila: o mais usado sai por último
    else {
      c = A.blocoTerrenoNovo(bx, by, BLOCO_T, CASA, res, RES.livre, RES.casa, ruaEm);
      RES.bytes += c.width * c.height * 4;
      for (const [k0, v] of RES.blocos) {   // até 130 MB de chão guardado (o navegador sem tela estoura a memória)
        if (RES.bytes < 130e6) break;
        RES.bytes -= v.width * v.height * 4; v.width = v.height = 0; RES.blocos.delete(k0);
      }
    }
    RES.blocos.set(k, c);
    return c;
  }
  const d4De = (p) => (p.andando || p.trabalhando ? (p.dir < 0 ? 'o' : 'l') : 's');
  function desenharMapaEp(t, cam, view, energia, tx, ty) {
    if (!RES) preparar();
    const m = EP.mundo, z = cam.z, esc = A.faixaDoZoom(z);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    A.modoLonge(99);
    const vx0 = -tx / z, vy0 = -ty / z, vx1 = (W - tx) / z, vy1 = (H - ty) / z, TB = BLOCO_T * CASA, res = z >= 4.6 ? 4 : z >= 2 ? 2 : 1;
    const fora = (x, y, g = 60) => x < vx0 - g || x > vx1 + g || y < vy0 - g || y > vy1 + g;
    for (let by = Math.floor(vy0 / TB); by <= Math.floor(vy1 / TB); by++) for (let bx = Math.floor(vx0 / TB); bx <= Math.floor(vx1 / TB); bx++) {
      const b = bloco(bx, by, res);
      ctx.drawImage(b, 0, 0, b.width, b.height, bx * TB, by * TB, TB + 0.3, TB + 0.3);
    }
    for (const c of m.crateras || []) if (!fora(c.x * CASA, c.y * CASA, c.r * 2)) A.crateraBatizadaNova(ctx, c.x * CASA + 8, c.y * CASA + 8, c.r, c.id);
    const b = m.base, bxm = (b.x + b.w / 2) * CASA;
    A.trilhaNova(ctx, [{ x: bxm, y: (b.y + b.h) * CASA }, { x: bxm, y: (m.praca ? m.praca.y : CT.y + 6) * CASA }], 10, 0.9);
    if (m.praca) A.pracaNova(ctx, m.praca, t);
    const portao = (lado, p) => (lado === 'n' || lado === 's') ? Math.floor(p / CASA) === CT.x : Math.floor(p / CASA) === CT.y + 2;
    A.muroNovo(ctx, (CT.x - 12) * CASA, (CT.y - 12) * CASA, (CT.x + 13) * CASA, (CT.y + 13) * CASA, portao, t, { x0: vx0, y0: vy0, x1: vx1, y1: vy1 }, null);
    const at = [], poe = (y, d) => at.push({ y, d });
    for (const o of m.obras) {
      if (o.status === 'planejada' && o.slug !== EP.missao_obra) continue;
      const st = progressoObra(o, t);
      if (st.dem) poe((o.y + o.h) * CASA - 3, () => A.predioNovo(ctx, o, st.p, st.p >= 1 && energia, esc, t));
    }
    const tv = PREDIOS.TORRE_VIGIA;
    poe(tv.y * CASA + 14, () => A.torreVigiaNova(ctx, tv, esc, t));
    poe((b.y + b.h) * CASA - 4, () => A.moduloPousoNovo(ctx, b, energia, moduloAzul(t), esc, t));
    const acao = (p) => (p.andando ? 'anda' : p.trabalhando ? 'conserta' : 'parado');
    for (const c of m.colonos) {
      const cor = coresDe(c.seed), acesa = energia && hashN(c.seed % 997, 9) > 0.3;
      if (c.vila) { if (!fora(c.vila.x * CASA, c.vila.y * CASA)) poe(c.vila.y * CASA + 28, () => A.capsulaNova(ctx, c.vila.x * CASA, c.vila.y * CASA, c.capsula, cor.acento, acesa, esc, t)); }
      else if (!fora(c.x * CASA, c.y * CASA)) poe(c.y * CASA + 14, () => A.habitacaoNova(ctx, c.x * CASA, c.y * CASA, cor.acento, acesa, esc, t));
      if (c.pet) {
        const s = parseInt(String(c.codigo).replace(/\D/g, ''), 10) || 1, r = PetArte.rotinaVideo(c.x, c.y, t, s);
        if (!fora(r.x, r.y)) poe(r.y, () => {
          if (r.bola) A.bolaNova(ctx, r.bola.x, r.bola.y, r.bola.alt);
          A.petNovo(ctx, r.x, r.y, { pose: r.pose, dir: r.dir, t, seed: s, pulo: r.pulo, especie: typeof c.pet === 'string' ? c.pet : 'cachorro' });
        });
      }
      const p = posColono(c, t);
      if (!p.visivel || fora(p.x, p.y)) continue;
      const ch = chamadoEm(c, t), pulo = ch >= 0 ? Math.abs(Math.sin(ch * 7)) * 4 : 0;
      poe(p.y, () => A.astronautaNovo(ctx, p.x, p.y - pulo, d4De(p), acao(p), t * 7 + c.x, { ...cor, especial: (EP.trajes_pagos || {})[c.traje_pago] }, true, t));
    }
    for (const a of ANDARILHOS) {
      const p = posAndarilho(a, t);
      if (!p.visivel || fora(p.x, p.y)) continue;
      const ch = chamadoAndarilho(a, t), pulo = ch >= 0 ? Math.abs(Math.sin(ch * 7)) * 4 : 0;
      poe(p.y, () => A.astronautaNovo(ctx, p.x, p.y - pulo, d4De(p), acao(p), t * 7 + a.i, coresDe(a.seed), true, t));
    }
    for (const f of m.fundadores) {
      const p = posFundador(f, t);
      if (!p.visivel || fora(p.x, p.y)) continue;
      poe(p.y, () => A.astronautaNovo(ctx, p.x, p.y, d4De(p), p.andando ? 'anda' : 'conversa', t * 7, f.id === 'lia' ? { traje: '#e8ebf1', acento: '#00b8a9', acento2: '#00b8a9' } : { traje: '#e2603b', acento: '#ffc83d', acento2: '#ffc83d' }, true, t));
    }
    const ob = obraDaMissao();   // robôs levando material até a obra
    if (ob && !fora(ob.x * CASA, ob.y * CASA, 120)) for (let i = 0; i < 2; i++) {
      const q = Math.sin(t * 0.5 + i * 2.6), x = (ob.x + ob.w / 2) * CASA + q * 44, y = (ob.y + ob.h) * CASA + 12 + i * 9, dir = Math.cos(t * 0.5 + i * 2.6) >= 0 ? 1 : -1;
      poe(y, () => (i ? A.formigaNova : A.tatuNovo)(ctx, x, y, dir, t, { anda: true, carregado: dir > 0, trabalhando: false, vis: 1 }));
    }
    at.sort((p, q) => p.y - q.y);
    for (const a of at) a.d();
    // luz quente do fim de tarde (igual ao Mundo ao vivo)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const q = ctx.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, 'rgba(255,190,110,0.12)'); q.addColorStop(1, 'rgba(120,40,10,0.08)');
    ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(z, 0, 0, z, tx, ty);
  }

  // ================================================================== CENÁRIOS
  const CHAO = 1270;
  function ceuMarte(y1, cores = ['#8a4a3a', '#d98a5c', '#f6c795']) { rt(ctx, 0, 0, W, y1, grad(0, y1, ...cores)); }
  function morros(y, cor, alt, s, passo = 20) {
    ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + passo; x += passo) ctx.lineTo(x, y - (Math.sin(x * 0.005 + s) * 0.5 + 0.5) * alt - Math.sin(x * 0.017 + s * 3) * alt * 0.12);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  /** Sala interna: painéis arredondados, faixa de cor, luminárias e piso. o.janela = [x, y, w, h] com Marte lá fora. */
  function salaNova(o = {}) {
    const t1 = o.parede || '#dfe3ea', t2 = o.parede2 || '#aeb6c4', chao = CHAO, fx = o.faixa || '#e2603b';
    rt(ctx, 0, 0, W, chao, grad(0, chao, t1, t2));
    const off = (((o.off || 0) % 270) + 270) % 270;
    for (let x = off - 270; x < W + 270; x += 270) {
      ar(ctx, x + 8, 120, 254, chao - 250, 26, 'rgba(255,255,255,0.22)'); ar(ctx, x + 8, 120, 254, 18, 9, 'rgba(255,255,255,0.4)');
      for (const yy of [160, chao - 170]) for (const xx of [30, 240]) el(ctx, x + xx, yy, 5, 5, 'rgba(60,70,90,0.35)');
    }
    rt(ctx, 0, chao - 110, W, 110, grad(chao - 110, chao, fx, mistCor(fx, '#1b1530', 0.35))); rt(ctx, 0, chao - 118, W, 8, 'rgba(255,255,255,0.6)');
    for (const x of [270, 810]) { ar(ctx, x - 130, 60, 260, 26, 13, '#fffbe8'); luz(x, 80, 420, 'rgba(255,240,200,0.35)'); }
    if (o.janela) janelaMarte(...o.janela);
    rt(ctx, 0, chao, W, H - chao, grad(chao, H, o.piso || '#6d7687', '#2b303d'));
    for (let i = -8; i <= 8; i++) ln(ctx, W / 2 + i * 130, chao, W / 2 + i * 420, H, 3, 'rgba(0,0,0,0.18)');
    for (let j = 0; j < 5; j++) rt(ctx, 0, chao + 20 + j * j * 34, W, 3, 'rgba(0,0,0,0.16)');
    rt(ctx, 0, chao, W, 8, 'rgba(255,255,255,0.35)');
  }
  function janelaMarte(x, y, w, h) {
    ar(ctx, x - 16, y - 16, w + 32, h + 32, 46, '#7d8597'); ar(ctx, x - 8, y - 8, w + 16, h + 16, 40, '#3a3f4b');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 34); ctx.clip();
    rt(ctx, x, y, w, h, grad(y, y + h, '#c9825c', '#f3c394')); el(ctx, x + w * 0.72, y + h * 0.3, 26, 26, '#fff3d6');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#c07048', '#a9542f', '#8e4226'][i]; ctx.beginPath(); ctx.moveTo(x, y + h);
      for (let q = 0; q <= w + 20; q += 20) ctx.lineTo(x + q, y + h * (0.62 + i * 0.12) - Math.sin(q * 0.012 + i * 2) * 26);
      ctx.lineTo(x + w + 20, y + h); ctx.fill();
    }
    pol(ctx, [[x + 30, y], [x + 110, y], [x + 20, y + h], [x - 60, y + h]], 'rgba(255,255,255,0.14)');
    ctx.restore();
  }
  function gente(x, y, s, o) { return pessoaGrande(ctx, x, y, s, { boca: 'sorri', olhos: 'abertos', ...o }); }
  function particulas(n, f) { for (let i = 0; i < n; i++) f(i, hashN(i, 1), hashN(i, 2), hashN(i, 3)); ctx.globalAlpha = 1; }

  const CENAS = {};
  // ------------------------------------------------------------------ ep. 19 · ÁGUA CONTAMINADA
  function copo(x, y, s, nivel, cor = '#6fc6f2', sujo = 0, t = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    pol(ctx, [[-11, -30], [11, -30], [9, 0], [-9, 0]], 'rgba(220,240,255,0.35)');
    if (nivel > 0) {
      const h = 27 * nivel;
      pol(ctx, [[-8.6 - h * 0.06, -1 - h], [8.6 + h * 0.06, -1 - h], [8.6, -1], [-8.6, -1]], cor); rt(ctx, -8.6 - h * 0.06, -1 - h, 17.2 + h * 0.12, 1.4, 'rgba(255,255,255,0.6)');
    }
    for (let i = 0; i < 14 * sujo; i++) el(ctx, (hashN(i, 1) - 0.5) * 14, -3 - hashN(i, 2) * 22 * nivel + Math.sin(t * 2 + i) * 1.2, 1, 1, i % 2 ? '#ffffff' : '#ffd0e0');
    ln(ctx, -7.5, -27, -6, -5, 1.6, 'rgba(255,255,255,0.75)');
    ctx.restore();
  }
  // "Tem veneno na água!": a fila do bebedouro; o primeiro quase bebe, o sensor do tanque fica vermelho e a mão trava
  CENAS.aguaSensor = (t, k) => {
    const al = k > 0.34, pis = al && Math.floor(t * 5) % 2;
    salaNova({ parede: al ? '#e9cfcf' : '#dbe8f0', parede2: al ? '#b58f95' : '#9fb3c4', faixa: '#2f8fd0' });
    ar(ctx, 600, 330, 400, 780, 60, '#7d8597'); ar(ctx, 620, 350, 360, 740, 50, '#cfe9f7'); ar(ctx, 570, 1100, 460, 172, 20, '#5d6575');   // tanque de vidro
    const cor = al ? mistCor('#4fb6e8', '#c06aa0', faixa(k, 0.34, 0.8)) : '#4fb6e8';
    ctx.save(); ctx.beginPath(); ctx.roundRect(620, 350, 360, 740, 50); ctx.clip(); rt(ctx, 620, 460, 360, 640, cor);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(620, 466);
    for (let x = 0; x <= 360; x += 12) ctx.lineTo(620 + x, 456 + Math.sin(x * 0.04 + t * 3) * 6);
    ctx.lineTo(980, 474); ctx.lineTo(620, 474); ctx.fill();
    particulas(34, (i, a, b) => { const q = (t * 0.16 + b) % 1; el(ctx, 640 + a * 320, 1080 - q * 600, 4 + a * 6, 4 + a * 6, 'rgba(255,255,255,0.35)'); });
    if (al) particulas(Math.floor(60 * faixa(k, 0.34, 0.8)), (i, a, b) => { ctx.save(); ctx.translate(640 + a * 320, 490 + ((b * 580 + t * 30) % 580)); ctx.rotate(t + i); rt(ctx, -7, -7, 14, 14, i % 2 ? '#ffffff' : '#ffc4dc'); ctx.restore(); });
    rt(ctx, 650, 350, 36, 740, 'rgba(255,255,255,0.3)'); ctx.restore();
    ar(ctx, 690, 560, 220, 170, 18, '#1b2233'); ar(ctx, 702, 572, 196, 146, 12, al ? (pis ? '#ff4d4d' : '#7a1f2b') : '#12402f');   // sensor
    texto(al ? '!' : 'OK', 800, 648, al ? 96 : 60, al ? '#ffffff' : COR.ok, { contorno: false });
    ar(ctx, 560, 900, 70, 26, 10, '#5d6575'); rt(ctx, 560, 900, 18, 60, '#5d6575');   // torneira
    if (pis) { ctx.fillStyle = 'rgba(255,40,40,0.18)'; ctx.fillRect(0, 0, W, H); }
    const boca = k < 0.34 ? faixa(k, 0.05, 0.3) : 1 - saida(faixa(k, 0.34, 0.48));
    const gs = EP.mundo.colonos.slice(3, 5), mao = lerpP({ x: 30, y: -62 }, { x: 17, y: -80 }, suave(boca));
    gente(120, CHAO, 5.4, { ...roupa(gs[1].seed), dir: 1, boca: al ? 'o' : 'sorri', pulo: al ? Math.max(0, Math.sin(faixa(k, 0.36, 0.46) * Math.PI)) * 6 : 0 });
    const r = gente(390, CHAO, 5.9, { ...roupa(gs[0].seed), dir: 1, maoF: mao, boca: al ? 'o' : (boca > 0.8 ? 'aberta' : 'sorri'), incl: boca * -0.12, pulo: al ? Math.max(0, Math.sin(faixa(k, 0.34, 0.44) * Math.PI)) * 8 : 0 });
    copo(r.maoF.x + 14, r.maoF.y + 40, 3.6, 0.8, cor, al ? 0.8 : 0, t);
    if (al) texto('!', 420, 560 - 20 * Math.abs(Math.sin(t * 8)), 110, COR.alerta);
    return () => { if (al) selo('ÁGUA CONTAMINADA!', 250, COR.alerta, 44); else selo('HORA DE BEBER ÁGUA', 250, '#8fdcff', 34); };
  };
  // "um sal tóxico... ninguém bebe nada": mergulho no copo até ver os cristais; a placa de interdição cai e bate
  CENAS.aguaSal = (t, k) => {
    const lac = faixa(k, 0.62, 0.72);
    rt(ctx, 0, 0, W, H, grad(0, H, '#b9e7fb', '#2a6fa8', '#12355c'));
    for (let i = 0; i < 7; i++) { const x = i * 190 - 80 + Math.sin(t * 0.6 + i) * 40; pol(ctx, [[x, 0], [x + 90, 0], [x + 330, H], [x + 120, H]], 'rgba(255,255,255,0.07)'); }
    const z = 0.55 + suave(faixa(k, 0, 0.6)) * 1.1;
    particulas(26, (i, a, b, c) => {
      const x = W / 2 + (a - 0.5) * 1500 * z, y = 820 + (b - 0.5) * 1700 * z + Math.sin(t + i) * 18, s = (26 + c * 58) * z, g = t * (0.3 + a * 0.5) + i;
      ctx.save(); ctx.translate(x, y); ctx.rotate(g);
      pol(ctx, [[0, -s], [s * 0.62, -s * 0.3], [s * 0.62, s * 0.45], [0, s], [-s * 0.62, s * 0.45], [-s * 0.62, -s * 0.3]], 'rgba(255,214,232,0.9)');
      pol(ctx, [[0, -s], [s * 0.62, -s * 0.3], [0, 0], [-s * 0.62, -s * 0.3]], '#ffffff'); pol(ctx, [[0, 0], [s * 0.62, -s * 0.3], [s * 0.62, s * 0.45], [0, s]], 'rgba(226,120,168,0.75)');
      ctx.restore();
    });
    particulas(30, (i, a, b) => { const q = (b + t * 0.12) % 1; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(a * W, H - q * H, 8 + a * 22, 0, Math.PI * 2); ctx.stroke(); });
    if (lac > 0) {
      const y = lerp(-420, 760, lac * lac) - (lac >= 1 ? Math.abs(Math.sin(faixa(k, 0.72, 0.82) * Math.PI)) * 40 : 0);
      ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-0.06 * (1 - faixa(k, 0.72, 0.88)));
      ar(ctx, -380, -210, 760, 420, 40, '#1b1530'); ar(ctx, -364, -194, 728, 388, 30, '#ffc83d');
      ctx.save(); ctx.beginPath(); ctx.rect(-364, 110, 728, 56); ctx.clip();
      for (let i = -5; i < 6; i++) pol(ctx, [[i * 90, 166], [i * 90 + 45, 166], [i * 90 + 95, 110], [i * 90 + 50, 110]], '#1b1530');
      ctx.restore();
      texto('NINGUÉM', 0, -100, 72, '#1b1530', { contorno: false }); texto('BEBE!', 0, 15, 100, '#c41f2f', { contorno: false });
      ctx.restore();
    }
    return () => { if (lac <= 0.2) selo('PERCLORATO: SAL TÓXICO', 250, '#ffc4dc', 36); };
  };
  // "monta um filtro de carvão e resina": coluna transparente; o carvão cai, depois a resina, a tampa rosqueia
  const CX = 740;
  function coluna(carvao, resina, tampa) {
    ar(ctx, CX - 130, 520, 260, 640, 40, 'rgba(200,235,250,0.45)');
    ctx.save(); ctx.beginPath(); ctx.roundRect(CX - 118, 532, 236, 616, 32); ctx.clip();
    const hc = 250 * carvao, hr = 250 * resina;
    rt(ctx, CX - 118, 1098, 236, 50, '#c9ced9'); rt(ctx, CX - 118, 1098 - hc, 236, hc, '#23262e');
    particulas(Math.floor(110 * carvao), (i, a, b) => el(ctx, CX - 112 + a * 224, 1098 - b * hc, 7, 6, i % 3 ? '#3c414d' : '#12141a'));
    rt(ctx, CX - 118, 1098 - hc - hr, 236, hr, '#c98a24');
    particulas(Math.floor(130 * resina), (i, a, b) => { const y = 1098 - hc - b * hr; el(ctx, CX - 112 + a * 224, y, 9, 9, i % 2 ? '#ffc04a' : '#f2a32c'); el(ctx, CX - 115 + a * 224, y - 3, 3, 3, '#fff0c0'); });
    ctx.restore(); rt(ctx, CX - 100, 540, 22, 590, 'rgba(255,255,255,0.4)');
    ar(ctx, CX - 150, 1140, 300, 50, 16, '#5d6575');
    if (tampa > 0) {
      const ty = lerp(220, 470, suave(tampa));
      ar(ctx, CX - 150, ty, 300, 62, 18, '#e2603b');
      for (let i = 0; i < 7; i++) rt(ctx, CX - 134 + ((i * 40 + tampa * 260) % 264), ty + 10, 8, 42, '#a83d22');
      ar(ctx, CX - 26, ty - 50, 52, 56, 10, '#9aa3b2');
    }
  }
  function heroiRoupa() { const c = colonoPorCodigo.get((EP.problema || {}).heroi_codigo); return c ? roupa(c.seed) : LIA; }
  CENAS.filtroMonta = (t, k) => {
    salaNova({ parede: '#d5e6dc', parede2: '#93ab9f', faixa: '#2bb673', janela: [70, 270, 320, 260] });
    ar(ctx, 440, 1190, 620, 34, 10, '#caa47c'); rt(ctx, 470, 1224, 24, 60, '#8a6a4e'); rt(ctx, 1006, 1224, 24, 60, '#8a6a4e');
    const c = faixa(k, 0.08, 0.42), r = faixa(k, 0.48, 0.8), tp = faixa(k, 0.83, 0.97), carv = k < 0.45, cor = carv ? '#2b2f39' : '#ffb63a';
    coluna(c, r, tp);
    const despeja = (c > 0 && c < 1) || (r > 0 && r < 1);
    const p = gente(330, CHAO + 4, 6.4, { ...heroiRoupa(), dir: 1, maoF: tp > 0 ? { x: 34, y: lerp(-104, -96, tp) } : { x: 31, y: -108 + (despeja ? Math.sin(t * 14) * 1.2 : 6) }, maoT: { x: 22, y: -96 }, boca: tp >= 1 ? 'riso' : 'sorri', olhos: tp >= 1 ? 'felizes' : 'abertos' });
    if (tp <= 0) {
      ctx.save(); ctx.translate(p.maoF.x + 34, p.maoF.y - 34); ctx.rotate(despeja ? 1.0 : 0.1);
      pol(ctx, [[-52, -70], [52, -70], [40, 40], [-40, 40]], '#9aa3b2'); el(ctx, 0, -70, 52, 14, cor); rt(ctx, -46, -30, 92, 22, carv ? '#e8ebf1' : '#e8742a');
      ctx.restore();
    }
    if (despeja) particulas(46, (i, a, b) => {
      const f = (t * 1.6 + b) % 1, x0 = p.maoF.x + 110, y0 = p.maoF.y - 40, fim = 1090 - (carv ? 250 * c : 250 + 250 * r);
      el(ctx, lerp(x0, CX - 60 + a * 120, saida(f)), lerp(y0, fim, f * f), 8, 8, i % 3 ? cor : mistCor(cor, '#ffffff', 0.3));
    });
    return () => selo(carv ? 'CARVÃO: SEGURA A SUJEIRA' : tp > 0 ? 'FILTRO MONTADO' : 'RESINA: PRENDE O SAL', 200, carv ? '#ffffff' : COR.ouro, 32);
  };
  // "o sal fica preso, e a água sai limpa": corte do filtro; os cristais grudam na resina e o copo enche embaixo
  CENAS.filtroLimpa = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#16344a', '#0f2233'));
    for (let i = 0; i < 9; i++) ar(ctx, i * 130 - 20, 0, 90, H, 20, 'rgba(255,255,255,0.025)');
    const x0 = 240, w = 600;
    ar(ctx, x0 - 30, 160, w + 60, 830, 50, '#7d8597');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, 190, w, 770, 34); ctx.clip();
    rt(ctx, x0, 190, w, 220, grad(190, 410, '#d48fb6', '#a9689a')); rt(ctx, x0, 410, w, 270, '#7d5412'); rt(ctx, x0, 680, w, 160, '#1b1e26'); rt(ctx, x0, 840, w, 120, grad(840, 960, '#8fe3ff', '#3fb0ea'));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { const bx = x0 + 26 + i * 50 + (j % 2) * 24, by = 438 + j * 54; el(ctx, bx, by, 25, 25, '#e59a25'); el(ctx, bx - 7, by - 8, 9, 8, '#ffe0a0'); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) el(ctx, x0 + 18 + i * 38 + (j % 2) * 18, 700 + j * 38, 17, 14, i % 2 ? '#343946' : '#272b35');
    particulas(50, (i, a, b) => { const q = (t * 0.7 + b) % 1; ctx.globalAlpha = 0.6; el(ctx, x0 + 20 + a * (w - 40), 190 + q * 770, 5, 11, q > 0.62 ? '#bff0ff' : '#f0c4dc'); });
    particulas(40, (i, a, b) => {
      const f = clamp(k * 1.6 + 0.35 - b * 0.9), px = x0 + 30 + a * (w - 60), y = lerp(150, 425 + hashN(i, 7) * 210, saida(f));
      ctx.save(); ctx.translate(px + (f < 1 ? Math.sin(t * 2 + i) * 8 : 0), y); ctx.rotate(f < 1 ? t * 2 + i : i);
      pol(ctx, [[0, -19], [15, 0], [0, 19], [-15, 0]], '#ffffff'); pol(ctx, [[0, -19], [15, 0], [0, 0]], '#ff9cc4');
      ctx.restore();
    });
    ctx.restore();
    ar(ctx, W / 2 - 40, 985, 80, 60, 12, '#9aa3b2');
    const n = faixa(k, 0.12, 0.85);
    rt(ctx, 0, 1305, W, H, '#0d1c2a'); ar(ctx, 180, 1275, 720, 34, 12, '#caa47c');
    if (n > 0 && n < 1) rt(ctx, W / 2 - 13, 1045, 26, 225, '#8fe3ff');
    copo(W / 2, 1275, 7, n * 0.92, '#7fdcff');
    if (n >= 0.6) luz(W / 2, 1180, 260, 'rgba(120,220,255,0.6)', faixa(n, 0.6, 1));
    return () => { texto('SAL PRESO', 540, 545, 44, '#ffffff'); if (n > 0.75) selo('ÁGUA LIMPA!', 100, COR.ok, 46); };
  };
  // ------------------------------------------------------------------ ep. 19 · NOITE SEM OBRA (votação do turno da madrugada: NÃO)
  CENAS.noiteDuasLuas = (t, k) => {
    const e = suave(faixa(k, 0, 0.32)), c3 = (a, b) => mistCor(a, b, e);
    rt(ctx, 0, 0, W, 1100, grad(0, 1000, c3('#8a4a3a', '#0a0a26'), c3('#d98a5c', '#1d1a48'), c3('#f6c795', '#4a2f5a')));
    particulas(130, (i, a, b, c) => { ctx.globalAlpha = e * (0.4 + 0.6 * Math.abs(Math.sin(t * (0.6 + c) + i))); el(ctx, a * W, b * 850, 1.5 + c * 3, 1.5 + c * 3, '#ffffff'); });
    el(ctx, 820, lerp(620, 1180, e), 60, 60, '#fff3d6');
    const q = faixa(k, 0.2, 1), fx = lerp(-100, 700, q), fy = 420 - Math.sin(q * Math.PI * 0.7) * 160;
    luz(fx, fy, 260, 'rgba(230,220,255,0.35)', e);
    ctx.globalAlpha = e;
    el(ctx, fx, fy, 58, 50, '#d8cfc4'); el(ctx, fx - 16, fy - 10, 15, 12, '#a99d92'); el(ctx, fx + 20, fy + 14, 9, 7, '#b5aa9f');   // Fobos
    el(ctx, 250, 600 - k * 60, 24, 22, '#efe6da'); el(ctx, 244, 596 - k * 60, 7, 6, '#c9beb2');                                        // Deimos
    ctx.globalAlpha = 1;
    morros(1010, c3('#b8603c', '#2a1f44'), 170, 1); morros(1110, c3('#9c4a2a', '#1f1838'), 90, 4);
    // guindaste: balança, para e a lança descansa
    const par = suave(faixa(k, 0.05, 0.3)), ang = (1 - par) * Math.sin(t * 1.4) * 0.1 - par * 0.08, gx = 800, gy = 700, aco = c3('#ffc83d', '#4f4474'), aco2 = c3('#c99a1f', '#3f3560');
    for (let y = gy; y < 1200; y += 50) { ln(ctx, gx - 22, y, gx + 22, y + 50, 5, aco2); ln(ctx, gx + 22, y, gx - 22, y + 50, 5, aco2); }
    for (const s of [-22, 22]) ln(ctx, gx + s, gy, gx + s, 1200, 8, aco);
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(ang);
    rt(ctx, -470, -16, 620, 24, aco); ar(ctx, 70, -26, 90, 64, 8, c3('#9aa3b2', '#3a3358')); ln(ctx, -380, 8, -380, 190, 4, '#20182f'); ar(ctx, -398, 186, 36, 26, 6, c3('#9aa3b2', '#3a3358'));
    ctx.restore();
    if (Math.floor(t * 1.2) % 2) { el(ctx, gx, gy - 24, 8, 8, '#ff5a4f'); luz(gx, gy - 24, 90, 'rgba(255,80,70,0.7)'); }
    rt(ctx, 0, 1190, W, H - 1190, grad(1190, H, c3('#a9542f', '#241a3c'), c3('#7e3a24', '#120d24')));
    EP.mundo.colonos.slice(0, 5).forEach((c, i) => {   // as janelas se apagam uma a uma
      const x = 110 + i * 215, y = 1230 + (i % 2) * 60, s = 1 + (i % 2) * 0.2, on = k < 0.36 + i * 0.085;
      el(ctx, x, y + 6, 110 * s, 20, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = c3('#e8ebf1', '#57527c'); ctx.beginPath(); ctx.ellipse(x, y, 96 * s, 110 * s, 0, Math.PI, 0); ctx.fill();
      rt(ctx, x - 92 * s, y - 34, 184 * s, 18, c3(coresDe(c.seed).acento, '#4a3f78')); ar(ctx, x - 24, y - 62 * s, 48, 62 * s, 12, '#2b2740');
      for (const d of [-54, 54]) { el(ctx, x + d * s, y - 56 * s, 17, 17, on ? '#ffe08a' : '#2b2740'); if (on) luz(x + d * s, y - 56 * s, 110, 'rgba(255,200,110,0.55)', e); }
      if (!on) for (let j = 0; j < 2; j++) { const f = (t * 0.45 + j * 0.5 + i * 0.2) % 1; ctx.globalAlpha = Math.sin(f * Math.PI); texto('Z', x + 30 + f * 50, y - 130 - f * 150, 26 + f * 26, '#cfc6ff', { contorno: false }); ctx.globalAlpha = 1; }
    });
    return () => { if (k > 0.55) selo('BOA NOITE, COLÔNIA', 200, '#cfc6ff', 38); };
  };
  // ------------------------------------------------------------------ ep. 19 · CHEGADAS
  // cadastrados: a porta redonda rola para o lado como um cofre, eles entram e mostram a chave da casa
  CENAS.portaCofre = (t, k, cena) => {
    salaNova({ parede: '#e6e0f2', parede2: '#a89fc4', faixa: '#7c5cd6' });
    const abre = suave(faixa(k, 0.02, 0.2)), px = 730, py = 860, r = 256;
    el(ctx, px, py, 300, 300, '#5d6575'); el(ctx, px, py, 268, 268, '#2b2f3a');
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.clip();
    rt(ctx, px - 260, py - 260, 520, 520, grad(py - 260, py + 260, '#f3c394', '#b8603c')); el(ctx, px + 90, py - 110, 34, 34, '#fff3d6');
    ctx.translate(px + abre * 520, py); ctx.rotate(abre * 4);
    el(ctx, 0, 0, r, r, '#9aa3b2'); el(ctx, 0, 0, r - 26, r - 26, '#c3c9d4');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ln(ctx, 0, 0, Math.cos(a) * (r - 40), Math.sin(a) * (r - 40), 16, '#7d8597'); }
    el(ctx, 0, 0, 60, 60, '#ffc83d'); ctx.restore();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; el(ctx, px + Math.cos(a) * 284, py + Math.sin(a) * 284, 10, 10, '#e8ebf1'); }
    particulas(24, (i, a, b) => { const q = (t * 0.6 + b) % 1; ctx.globalAlpha = (1 - q) * 0.45 * (1 - faixa(k, 0.25, 0.5)); el(ctx, px + (a - 0.5) * 500, 1200 - q * 200, 40 + q * 70, 24 + q * 40, '#ffffff'); });
    ar(ctx, px - 300, 1120, 600, 150, 10, '#7d8597'); rt(ctx, px - 300, 1120, 600, 12, '#c3c9d4');
    const ps = (cena.colonos || []).map((c) => colonoPorCodigo.get(c)).filter(Boolean), out = [];
    ps.forEach((p, i) => {
      const f = (cena.focos || []).find((x) => x.alvo === `colono:${p.codigo}`), t0 = (f ? f.t : cena.inicio + 1) - 0.7, q = clamp((t - t0) / 1.1), x = lerp(px, 640 - i * 260 + (i ? 520 : 0) - (i ? 0 : 160), suave(q));
      if (q <= 0) return;
      const ok = q >= 1;
      const m = gente(x, lerp(1120, CHAO + 6, q), 5.2 + q * 0.5, { ...roupa(p.seed), dir: -1, anda: ok ? 0 : t * 11, boca: ok ? 'riso' : 'sorri', olhos: ok ? 'felizes' : 'abertos', maoF: ok ? { x: -31, y: -92 + Math.sin(t * 8 + i) * 3 } : null, pulo: ok ? Math.abs(Math.sin(t * 6 + i)) * 4 : 0 });
      if (ok) {   // a chave da casa
        ctx.save(); ctx.translate(m.maoF.x, m.maoF.y - 34); ctx.rotate(Math.sin(t * 8) * 0.2);
        ctx.strokeStyle = '#ffc83d'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, -22, 20, 0, Math.PI * 2); ctx.stroke(); rt(ctx, -6, 0, 12, 54, '#ffc83d'); rt(ctx, 4, 32, 20, 10, '#ffc83d'); rt(ctx, 4, 46, 14, 8, '#ffc83d');
        ctx.restore();
      }
      out.push([p, i, clamp((t - t0 - 0.5) / 0.25)]);
    });
    gente(130, CHAO + 6, 5.6, { ...VEGA, dir: 1, maoF: { x: 31, y: -92 + Math.sin(t * 9) * 5 }, boca: 'aberta', olhos: 'felizes' });
    return () => {
      selo('CASA NOVA NA COLÔNIA', 200, COR.ouro, 36);
      for (const [p, i, a] of out) if (a > 0) placaNome(p.nome, W / 2, 330 + i * 125, coresDe(p.seed).acento, (p.cargo_nome || '').toUpperCase(), saida(a));
    };
  };
  // pelos comentários: fila de gente de mochila num corredor envidraçado; a câmera anda e para em quem é chamado
  CENAS.filaComentarios = (t, k, cena) => {
    const fs = cena.focos || [], PASSO_F = 430, n = fs.length;
    let cx = -260, atual = -1;
    for (let i = 0; i < n; i++) { const q = suave(clamp((t - fs[i].t + 0.45) / 0.45)); if (q <= 0) break; cx = lerp(cx, i * PASSO_F, q); atual = i; }
    const sai = suave(clamp((t - ((fs[n - 1] || { t: cena.inicio }).t + 1.4)) / 0.9)), z = lerp(1, 0.44, sai), meio = (n - 1) * PASSO_F / 2, col = Math.ceil(n / 2);
    cx = lerp(cx, meio, sai);   // no fim a turma se junta em duas fileiras, para caber todo mundo na foto
    salaNova({ parede: '#f3e4cf', parede2: '#c79f7c', faixa: '#e8742a', off: -cx * z });
    ctx.save(); ctx.translate(W / 2 - cx * z, (CHAO + 8) * (1 - z) - sai * 30); ctx.scale(z, z);
    for (let i = -2; i < n / 2 + 2; i++) janelaMarte(i * 900 - 330, 500, 560, 330);
    for (let j = 0; j < n; j++) {
      const i = (j + col) % n, tras = i >= col;   // a fileira de trás é desenhada primeiro
      const a = ANDARILHOS.find((x) => `andarilho:${x.handle}` === fs[i].alvo);
      if (!a) continue;
      const dt = t - fs[i].t, festa = (dt > -0.15 && dt < 1.4) || sai > 0.4, x = lerp(i * PASSO_F, meio + ((i % col) - (col - 1) / 2 + (tras ? 0.25 : -0.25)) * 360, sai), py = tras ? -290 * sai : 0, d = i % 2 ? -1 : 1, gesto = i % 4;
      const o = { ...roupa(a.seed), dir: d, boca: festa ? 'riso' : 'sorri', olhos: festa ? 'felizes' : 'abertos', pulo: festa ? Math.abs(Math.sin(t * 7 + i)) * 7 : 0 };
      if (festa) o.maoF = gesto === 0 ? { x: d * 31, y: -93 + Math.sin(t * 12) * 5 } : gesto === 1 ? { x: d * 29, y: -98 } : gesto === 2 ? { x: d * 20, y: -92 } : { x: d * 30, y: -98 + Math.sin(t * 10) * 7 };
      if (festa && gesto < 2) o.maoT = { x: -d * 20, y: -110 + Math.sin(t * 11 + i) * 4 };
      ar(ctx, x - d * 112 - 55, CHAO + py - 440 - o.pulo * 6, 110, 210, 34, '#8a5a34'); ar(ctx, x - d * 112 - 50, CHAO + py - 490 - o.pulo * 6, 100, 56, 28, '#5f8f5a');   // mochilão com saco de dormir
      if (COR_ORIGEM[a.rede]) ar(ctx, x - d * 112 - 18, CHAO + py - 380 - o.pulo * 6, 36, 36, 8, COR_ORIGEM[a.rede]);
      gente(x, CHAO + py + 8, 6.2, o);
    }
    ctx.restore();
    return () => {
      selo(sai > 0.4 ? `${n} NOVOS NA COLÔNIA!` : 'CHEGARAM PELOS COMENTÁRIOS', 200, COR.ouro, sai > 0.4 ? 42 : 32);
      if (atual >= 0 && sai < 0.3 && t >= fs[atual].t - 0.2) {
        const a = ANDARILHOS.find((x) => `andarilho:${x.handle}` === fs[atual].alvo);
        if (a) placaNome(a.nome || a.handle, W / 2, 400, coresDe(a.seed).acento, (a.cargo_nome || '').toUpperCase(), saida(clamp((t - fs[atual].t + 0.2) / 0.2)) * (1 - sai) * 1.2);
      }
      if (sai > 0.5) {
        const y = 620, a = saida(faixa(sai, 0.5, 1));
        ctx.globalAlpha = a; ar(ctx, 70, y - 130, W - 140, 260, 30, '#140f26ee');
        ctx.setTransform(5.6, 0, 0, 5.6, 110, y - 95); ctx.imageSmoothingEnabled = true; A.capsulaNova(ctx, 0, 0, 'classica', '#e8742a', true, 6, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
        texto('CADASTRO NO SITE', 660, y - 36, 34, '#ffffff', { contorno: false, maxW: 600 }); texto('= CÁPSULA GRÁTIS', 660, y + 34, 34, COR.ouro, { contorno: false, maxW: 600 });
        ctx.globalAlpha = 1;
      }
    };
  };
  // ------------------------------------------------------------------ ep. 19 · LABORATÓRIO PRONTO
  // "um sopro forte tira a poeira do traje": entra laranja de poeira, os bicos sopram e sai com a cor do traje
  CENAS.labSopro = (t, k) => {
    const sopro = faixa(k, 0.28, 0.34) * (1 - faixa(k, 0.74, 0.8)), limpo = faixa(k, 0.3, 0.72);
    salaNova({ parede: '#cfe3ea', parede2: '#8fa9b8', faixa: '#3fa7c9', piso: '#8794a6' });
    ar(ctx, 170, 300, 740, 970, 70, '#7d8597'); ar(ctx, 200, 330, 680, 940, 56, '#f2fbff'); ar(ctx, 200, 330, 680, 940, 56, grad(400, 1270, '#f2fbff', '#b5d3df'));
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const x = W / 2 + s * 320, y = 480 + j * 150;
      ar(ctx, x - 28, y - 26, 56, 52, 14, '#5d6575'); el(ctx, x - s * 26, y, 12, 18, '#e8742a');
      if (sopro > 0) for (let i = 0; i < 9; i++) { const q = (t * 3 + i / 9 + j * 0.13) % 1; ctx.globalAlpha = sopro * (1 - q) * 0.8; ln(ctx, x - s * (40 + q * 210), y + (hashN(i, j) - 0.5) * 60 * q, x - s * (80 + q * 230), y + (hashN(i, j) - 0.5) * 70 * q, 5, '#ffffff'); }
      ctx.globalAlpha = 1;
    }
    const x = lerp(-140, W / 2, suave(faixa(k, 0, 0.24))), c = EP.mundo.colonos.find((q) => q.codigo !== (EP.problema || {}).heroi_codigo && q.cargo === 'ciencia') || EP.mundo.colonos[6], rp = roupa(c.seed);
    const suja = (cor) => mistCor(mistHex(cor, '#b8603c', 0.78), cor, limpo), ab = sopro > 0.3, fim = k > 0.82;
    gente(x, CHAO + 6, 6.6, { ...rp, corpo: suja(rp.corpo), calca: suja(rp.calca), capacete: true, dir: ab && Math.floor(t * 2.2) % 2 ? -1 : 1, anda: k < 0.24 ? t * 10 : 0,
      maoF: ab ? { x: 32, y: -92 + Math.sin(t * 20) * 2 } : fim ? { x: 30, y: -97 } : null, maoT: ab ? { x: -32, y: -90 } : fim ? { x: -22, y: -108 } : null, pulo: fim ? Math.abs(Math.sin(t * 7)) * 5 : 0 });
    if (limpo > 0 && limpo < 1) particulas(80, (i, a, b) => { const q = (t * 0.9 + b) % 1, g = a * Math.PI * 2; ctx.globalAlpha = (1 - q) * 0.9; el(ctx, W / 2 + Math.cos(g) * (90 + q * 260), 850 + Math.sin(g) * (200 + q * 120) + q * q * 280, 7 + a * 9, 6 + a * 7, i % 2 ? '#c46c44' : '#e0a074'); });
    for (let i = 0; i < 14; i++) rt(ctx, 240 + i * 44, 1254, 26, 10, '#5d6575');   // grelha que puxa a poeira
    pol(ctx, [[260, 340], [380, 340], [250, 1250], [210, 1250], [210, 600]], 'rgba(255,255,255,0.22)');
    ar(ctx, 420, 250, 240, 64, 18, '#1b2233'); texto(limpo >= 1 ? 'LIMPO' : `${Math.round(limpo * 100)}%`, 540, 283, 32, limpo >= 1 ? COR.ok : '#ffb63a', { contorno: false });
    return () => selo('LIMPEZA DO TRAJE', 160, '#ffffff', 32);
  };
  // "põe a pedra brilhante no microscópio": a Lia pousa a pedra na base e se inclina para olhar
  function pedraBrilho(x, y, s, p) {
    luz(x, y, s * (3.4 + p * 1.6), 'rgba(90,255,220,0.9)', 0.35 + p * 0.5);
    for (const [dx, dy, h, w] of [[-0.45, 0.1, 0.9, 0.26], [0.05, -0.1, 1.4, 0.32], [0.5, 0.1, 0.95, 0.26]]) {
      const bx = x + dx * s, by = y + dy * s;
      pol(ctx, [[bx - w * s, by], [bx - w * 0.6 * s, by - h * s * 0.7], [bx, by - h * s], [bx + w * 0.6 * s, by - h * s * 0.7], [bx + w * s, by]], mistCor('#22b59a', '#c8fff0', p));
      pol(ctx, [[bx, by - h * s], [bx + w * 0.6 * s, by - h * s * 0.7], [bx + w * s, by], [bx, by]], 'rgba(10,90,90,0.4)');
    }
    pol(ctx, [[x - s, y + s * 0.5], [x - s * 0.8, y - s * 0.05], [x - s * 0.2, y + s * 0.1], [x + s * 0.4, y - s * 0.05], [x + s * 0.9, y + s * 0.05], [x + s, y + s * 0.5]], '#4a3038');
  }
  const batida = (t) => { const q = ((t * 1.15) % 1 + 1) % 1; return Math.min(1, Math.exp(-((q - 0.12) ** 2) / 0.004) + 0.75 * Math.exp(-((q - 0.34) ** 2) / 0.005)); };
  CENAS.labPedra = (t, k) => {
    salaNova({ parede: '#4a5878', parede2: '#283150', faixa: '#22b59a', piso: '#39435a', janela: [60, 290, 300, 300] });
    ar(ctx, 420, 1000, 640, 36, 12, '#6b7590'); rt(ctx, 450, 1036, 580, 240, '#2b3142');
    for (let i = 0; i < 3; i++) { ar(ctx, 470 + i * 184, 1060, 168, 180, 12, '#3a4258'); ar(ctx, 520 + i * 184, 1080, 68, 12, 6, '#8e96a6'); }
    const mx = 830;   // microscópio
    ar(ctx, mx - 150, 960, 300, 42, 14, '#e8ebf1');
    ctx.strokeStyle = '#c3c9d4'; ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(mx - 10, 800, 150, -1.1, 1.25); ctx.stroke();
    ar(ctx, mx - 160, 892, 230, 22, 8, '#5d6575');
    ctx.save(); ctx.translate(mx - 20, 690); ctx.rotate(0.2); ar(ctx, -40, -150, 80, 250, 18, '#e8ebf1'); ar(ctx, -24, 92, 48, 46, 8, '#5d6575'); ar(ctx, -30, -205, 60, 64, 10, '#2b2f3a'); rt(ctx, -40, -30, 80, 16, '#e8742a'); ctx.restore();
    const poe = suave(faixa(k, 0.08, 0.5)), olha = suave(faixa(k, 0.6, 0.85)), alvo = { x: mx - 70, y: 876 };
    const lx = 470 + olha * 70, S = 6, mao = lerpP({ x: 610, y: 900 }, alvo, poe), solta = k > 0.54, vis = batida(t) * (solta ? 1 : 0.5);
    mao.y -= Math.sin(poe * Math.PI) * 60;
    gente(lx, CHAO + 6, S, { ...LIA, dir: 1, maoF: solta ? { x: 34, y: -62 } : { x: (mao.x - 30 - lx) / S, y: (mao.y + 10 - CHAO - 6) / S }, maoT: { x: 26, y: -56 }, incl: olha * 0.22, boca: olha > 0.9 ? 'o' : 'sorri' });
    if (solta) pedraBrilho(alvo.x, alvo.y, 38, vis); else pedraBrilho(mao.x, mao.y, 38, vis);
    luz(alvo.x, alvo.y, 520, 'rgba(60,220,190,0.35)', 0.4 + vis * 0.4);
    return () => selo('A PEDRA BRILHANTE', 200, '#7fffe0', 38);
  };
  // "os cristais piscam em ritmo, como um coração": pela lente, a malha de cristais pulsa e o traçado bate junto
  CENAS.labCoracao = (t, k) => {
    const p = batida(t), cy = 700, R = 470;
    rt(ctx, 0, 0, W, H, '#05060f');
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, cy, R, 0, Math.PI * 2); ctx.clip();
    const g = ctx.createRadialGradient(W / 2, cy, 30, W / 2, cy, R); g.addColorStop(0, mistCor('#0e6a60', '#9dffe9', p * 0.8)); g.addColorStop(1, '#04161c'); rt(ctx, 0, 200, W, 1100, g);
    const pos = (i) => { const a = i * 2.399 + 0.3, d = (34 + Math.sqrt(i) * 70) * (1 + p * 0.05); return [W / 2 + Math.cos(a) * d, cy + Math.sin(a) * d, d, a]; };
    for (let i = 3; i < 46; i++) { const [x, y, d] = pos(i), [x2, y2] = pos(i - 3), o = batida(t - d / 1500); ln(ctx, x, y, x2, y2, 3 + o * 6, `rgba(150,255,230,${0.2 + o * 0.7})`); }
    for (let i = 0; i < 46; i++) {
      const [x, y, d, a] = pos(i), s = (46 - i * 0.45) * (1 + p * 0.12), o = batida(t - d / 1500);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      pol(ctx, [0, 1, 2, 3, 4, 5].map((j) => [Math.cos(j * Math.PI / 3) * s, Math.sin(j * Math.PI / 3) * s]), mistCor('#127a6c', '#d8fff5', o));
      pol(ctx, [[0, 0], [s, 0], [s / 2, s * 0.866], [-s / 2, s * 0.866]], 'rgba(0,50,60,0.35)');
      ctx.restore();
    }
    luz(W / 2, cy, 430, 'rgba(120,255,225,0.9)', p * 0.6); ctx.restore();
    ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 46; ctx.beginPath(); ctx.arc(W / 2, cy, R + 20, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8e96a6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, cy, R + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath();   // traçado do batimento
    for (let x = 0; x <= W; x += 5) {
      const q = (((t - (W - x) / 420) * 1.15) % 1 + 1) % 1, v = Math.exp(-((q - 0.12) ** 2) / 0.0006) * 120 - Math.exp(-((q - 0.17) ** 2) / 0.0006) * 55 + Math.exp(-((q - 0.34) ** 2) / 0.002) * 36;
      if (x) ctx.lineTo(x, 1570 - v); else ctx.moveTo(x, 1570 - v);
    }
    ctx.stroke(); el(ctx, W - 6, 1570, 14, 14, '#ffffff');
    return () => { texto('♥', 190, 1700, 70 + p * 26, '#ff5a6e', { contorno: false }); texto('69 POR MINUTO', 570, 1700, 34, '#ffffff', { contorno: false }); if (k > 0.66) selo('ESTÁ VIVA?', 130, '#7fffe0', 50); };
  };
  // "Laboratório ligado!": de fora, ao entardecer, o mesmo prédio do mapa acende e a equipe comemora na frente
  CENAS.labLigado = (t, k) => {
    const on = k > 0.16, o = EP.mundo.obras.find((x) => x.slug === 'laboratorio'), e = saida(faixa(k, 0.16, 0.45));
    ceuMarte(1200, ['#2a1c44', '#8a4560', '#f0a070']);
    particulas(60, (i, a, b, c) => { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + i)); el(ctx, a * W, b * 500, 2 + c * 2, 2 + c * 2, '#ffffff'); });
    el(ctx, 190, 900, 70, 70, '#ffe2b0'); luz(190, 900, 420, 'rgba(255,190,120,0.6)'); morros(960, '#7a3a44', 200, 2); morros(1060, '#8e4226', 120, 5);
    rt(ctx, 0, 1060, W, H, grad(1060, H, '#b8603c', '#6a2f1e'));
    if (on) {
      ctx.save(); ctx.globalAlpha = 0.28 * e; ctx.translate(W / 2 + 130, 640); ctx.rotate(-0.5 + Math.sin(t * 0.8) * 0.35); pol(ctx, [[-14, 0], [14, 0], [130, -900], [-130, -900]], '#bfe9ff'); ctx.restore();
    }
    const z = lerp(12, 13.4, k);
    ctx.save(); ctx.translate(W / 2 - 32 * z, 1110 - 48 * z); ctx.scale(z, z); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (!on) ctx.filter = 'brightness(0.55)';
    A.predioNovo(ctx, { ...o, x: 0, y: 0, status: 'concluida' }, 1, on, 12, t);
    ctx.restore();
    if (on) luz(W / 2, 900, 700, 'rgba(120,210,255,0.4)', e * 0.7);
    const cs = [LIA, VEGA, ...EP.mundo.colonos.slice(8, 11).map((c) => roupa(c.seed))], P = [[410, 1300, 3], [670, 1300, 3], [150, 1340, 3.4], [930, 1340, 3.4], [540, 1360, 3.4]];
    cs.forEach((r, i) => {
      const d = i % 2 ? -1 : 1;
      gente(P[i][0], P[i][1], P[i][2], { ...r, capacete: true, dir: d, maoF: on ? { x: d * 30, y: -97 + Math.sin(t * 9 + i) * 4 } : null, maoT: on ? { x: -d * 22, y: -108 } : null, pulo: on ? Math.abs(Math.sin(t * 6.5 + i)) * 10 : 0 });
    });
    if (on) particulas(70, (i, a, b, c) => {
      const d = (t * (260 + c * 260) + b * 1500) % 1500;
      ctx.globalAlpha = e; ctx.save(); ctx.translate(a * W + Math.sin(t * 2 + i) * 30, d - 60); ctx.rotate(t * 4 + i); rt(ctx, -10, -5, 20, 10, ['#ffc83d', '#ff5a6e', '#3f8efc', '#2bb673', '#ffffff'][i % 5]); ctx.restore();
    });
    const f = on ? clamp(1 - (k - 0.16) / 0.08) : 0;
    if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f * 0.7})`; ctx.fillRect(0, 0, W, H); }
    return () => { if (on) selo('LABORATÓRIO PRONTO!', 200, COR.ok, 44); };
  };
  // ------------------------------------------------------------------ ep. 19 · VOTAÇÃO DO GERADOR DE OXIGÊNIO A GELO
  // corte do chão: a broca alcança o gelo, os blocos sobem, derretem no tanque, a corrente separa a água e o ar vai para a casa
  CENAS.votaGelo = (t, k, cena) => {
    const s0 = 900, em = (re, f) => { const q = palavraEm(cena, re); return q == null ? cena.inicio + (cena.fim - cena.inicio) * f : q; };
    const tG = em(/^gerador/i, 0.22), tD = em(/^derrete/i, 0.3), tO = em(/^oxig/i, 0.45), tC = em(/^comenta/i, 0.55);
    const desce = suave(clamp((t - cena.inicio - 0.3) / (tG - cena.inicio))), der = clamp((t - tD + 0.2) / 1.4), ar2 = clamp((t - tO + 0.5) / 1.2);
    ceuMarte(s0, ['#c9825c', '#eeb488', '#f8d6ae']); morros(840, '#c07048', 90, 6); rt(ctx, 0, s0, W, H - s0, grad(s0, H, '#a9542f', '#5a2a1c', '#2c130c')); rt(ctx, 0, s0, W, 14, '#d98a5c');
    particulas(46, (i, a, b, c) => el(ctx, a * W, s0 + 50 + b * 950, 10 + c * 22, 8 + c * 14, i % 2 ? 'rgba(70,28,16,0.5)' : 'rgba(210,130,90,0.25)'));
    // veio de gelo
    ctx.fillStyle = grad(1060, 1260, '#e4f8ff', '#7cc4ea'); ctx.beginPath(); ctx.moveTo(0, 1110);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 1090 + Math.sin(x * 0.011) * 22 + Math.sin(x * 0.05) * 6);
    for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, 1240 + Math.sin(x * 0.013 + 2) * 20);
    ctx.fill(); particulas(26, (i, a, b) => { const x = a * W, y = 1115 + b * 100; pol(ctx, [[x, y], [x + 34, y - 12], [x + 20, y + 18]], i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(60,140,200,0.25)'); });
    // torre da broca
    const bx = 170, py = lerp(s0 - 60, 1150, desce);
    for (const s of [-1, 1]) ln(ctx, bx + s * 80, s0, bx + s * 22, 560, 12, '#e8a92c');
    for (let j = 0; j < 4; j++) { const y = 620 + j * 75, m = 22 + (y - 560) * 0.17; ln(ctx, bx - m, y, bx + m, y, 7, '#c98a1c'); }
    ar(ctx, bx - 42, 530, 84, 46, 10, '#5d6575'); rt(ctx, bx - 26, s0, 52, Math.max(0, py - s0), '#2c130c'); rt(ctx, bx - 12, 570, 24, py - 570, '#9aa3b2');
    for (let y = 590 + ((t * 120) % 36); y < py - 10; y += 36) pol(ctx, [[bx - 12, y], [bx + 12, y - 12], [bx + 12, y - 4], [bx - 12, y + 8]], '#5d6575');
    pol(ctx, [[bx - 34, py - 24], [bx + 34, py - 24], [bx, py + 34]], '#dfe3ea'); if (desce < 1 || der > 0) particulas(14, (i, a, b) => { const q = (t * 1.5 + b) % 1; ctx.globalAlpha = 1 - q; el(ctx, bx + (a - 0.5) * 200 * q, py + 10 - q * 70, 8, 7, desce > 0.75 ? '#e4f8ff' : '#c46c44'); });
    // esteira que leva os blocos de gelo até o tanque
    ln(ctx, bx + 50, s0 - 20, 372, 520, 40, '#3a3f4b'); ln(ctx, bx + 50, s0 - 20, 372, 520, 28, '#6d7687');
    if (desce >= 1) for (let j = 0; j < 5; j++) { const q = (t * 0.42 + j / 5) % 1, x = lerp(bx + 50, 372, q), y = lerp(s0 - 20, 520, q) - 30; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.95); ar(ctx, -24, -24, 48, 48, 8, '#bfeaff'); ar(ctx, -18, -18, 20, 14, 4, '#ffffff'); ctx.restore(); }
    // tanque que derrete (resistência acesa embaixo)
    const tanque = (x, w, cor, n) => { ar(ctx, x - 14, 500, w + 28, 400, 34, '#7d8597'); ar(ctx, x, 516, w, 350, 24, '#dff3fa'); ctx.save(); ctx.beginPath(); ctx.roundRect(x, 516, w, 350, 24); ctx.clip(); const y = 866 - 290 * n; rt(ctx, x, y, w, 300, cor); ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y + Math.sin(i * 0.06 + t * 4) * 5, 8, 6); };
    tanque(370, 190, '#5fc1ee', 0.15 + der * 0.75);
    for (let i = 0; i < 4; i++) { const s = 58 * (1 - der * (0.5 + 0.3 * Math.sin(t + i))); ctx.save(); ctx.translate(410 + (i % 2) * 100, 866 - 290 * (0.15 + der * 0.75) - 6 - (i > 1 ? 52 * (1 - der) : 0) + Math.sin(t * 2 + i) * 5); ctx.rotate(0.2 * Math.sin(t + i * 2)); ar(ctx, -s / 2, -s / 2, s, s, 9, '#d3f1ff'); ar(ctx, -s * 0.36, -s * 0.36, s * 0.4, s * 0.25, 4, '#ffffff'); ctx.restore(); }
    ctx.restore(); for (let i = 0; i < 5; i++) ar(ctx, 384 + i * 35, 872, 24, 14, 6, der > 0 ? '#ff7a35' : '#5d6575'); if (der > 0) luz(465, 880, 190, 'rgba(255,130,60,0.7)', 0.5 + 0.15 * Math.sin(t * 9));
    // separador: a corrente elétrica tira o oxigênio da água
    ar(ctx, 560, 800, 80, 34, 10, '#7d8597'); tanque(640, 190, '#4fb0e6', 0.2 + der * 0.6);
    for (const [x, c] of [[685, '#ff6b5a'], [785, '#4fd58a']]) ar(ctx, x - 10, 560, 20, 280, 8, c);
    if (ar2 > 0) particulas(Math.floor(60 * ar2), (i, a, b, c) => { const q = (t * (0.5 + c * 0.4) + b) % 1, lado = i % 3 ? 785 : 685; el(ctx, lado + (a - 0.5) * 66 + Math.sin(t * 5 + i) * 4, 850 - q * 320, 5 + c * 8, 5 + c * 8, 'rgba(255,255,255,0.85)'); });
    ctx.restore(); ar(ctx, 668, 462, 134, 46, 12, '#5d6575');
    if (ar2 > 0) { ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const x = 694 + i * 14, y = 485 + (hashN(i, Math.floor(t * 14)) - 0.5) * 34; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); luz(735, 485, 130, 'rgba(255,240,150,0.7)', 0.6); }
    // casa que recebe o ar
    ln(ctx, 840, 560, 950, 560, 34, '#7d8597'); ln(ctx, 950, 560, 950, 780, 34, '#7d8597');
    if (ar2 > 0) for (let j = 0; j < 7; j++) { const d = ((t * 0.5 + j / 7) % 1) * 330; el(ctx, d < 110 ? 840 + d : 950, d < 110 ? 560 : 560 + d - 110, 9, 9, '#dffcff'); }
    ctx.fillStyle = '#e8ebf1'; ctx.beginPath(); ctx.ellipse(950, s0, 118, 130, 0, Math.PI, 0); ctx.fill(); rt(ctx, 836, s0 - 40, 228, 20, '#e8742a'); ar(ctx, 924, s0 - 76, 52, 76, 12, '#3a3f4b');
    for (const x of [884, 1016]) { el(ctx, x, s0 - 70, 18, 18, ar2 > 0.5 ? '#ffe08a' : '#4a4f5c'); if (ar2 > 0.5) luz(x, s0 - 70, 90, 'rgba(255,210,110,0.6)'); }
    return () => {
      texto('VOTAÇÃO DA COLÔNIA', W / 2, 170, 34, COR.ouro); texto(((cena || {}).votacao || {}).tela || '', W / 2, 240, 34, '#ffffff', { maxW: W - 100 });
      const et = (s, x, y, cor, a) => { if (a > 0) { ctx.globalAlpha = a; ctx.font = `22px ${FONTE}`; const w = ctx.measureText(s).width + 34; ar(ctx, x - w / 2, y - 24, w, 48, 10, '#140f26e6'); texto(s, x, y, 22, cor, { contorno: false }); ctx.globalAlpha = 1; } };
      et('GELO', 560, 1160, '#bfeaff', clamp(desce * 3 - 2)); et('ÁGUA', 465, 700, '#8fdcff', der); et('OXIGÊNIO', 735, 700, '#ffffff', ar2);
      const a = saida(clamp((t - tC + 0.2) / 0.35));
      if (a > 0) [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([r, c, l], i) => {
        const liga = Math.floor(t * 2) % 2 === i, s = a * (liga ? 1.08 : 1);
        ctx.save(); ctx.translate(W / 2 + l * 215, 370); ctx.scale(s, s); ar(ctx, -170, -55, 340, 110, 28, liga ? c : '#140f26'); texto(r, 0, 4, 54, liga ? '#140f26' : c, { contorno: false }); ctx.restore();
      });
      if (t > tC + 2.4) selo('COMENTE + SUA PROFISSÃO', 1640, COR.agua, 34);
    };
  };

  // ================================================================== ep. 20
  const rob = (x, y, z, dir, o = {}, t = 0, tipo = 'formiga') => {
    ctx.save(); ctx.translate(x, y); ctx.scale(z * 11, z * 11); ctx.imageSmoothingEnabled = true;
    (tipo === 'tatu' ? A.tatuNovo : A.formigaNova)(ctx, 0, 0, dir, t, { vis: 1, ...o }); ctx.restore();
  };
  const heroiEp = () => EP.mundo.colonos.find((c) => c.codigo === (EP.problema || {}).heroi_codigo) || EP.mundo.colonos[3];
  function estrelas(n = 120, ymax = H) { particulas(n, (i, a, b, c) => { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7)); el(ctx, a * W, b * ymax, 1.5 + c * 2.2, 1.5 + c * 2.2, i % 9 ? '#ffffff' : '#9fd8ff'); }); }
  function solGrande(x, y, r, t, raiva = 0) {
    luz(x, y, r * 3.2, 'rgba(255,170,60,0.9)', 0.55 + raiva * 0.3);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffb43a'); g.addColorStop(1, '#e8561e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    particulas(26, (i, a, b) => { const ang = a * Math.PI * 2, d = r * (0.2 + b * 0.7); ctx.globalAlpha = 0.25; el(ctx, x + Math.cos(ang) * d, y + Math.sin(ang) * d, 10 + b * 16, 8 + a * 12, '#ffe08a'); });
  }
  // "O Sol cuspiu uma tempestade de radiação": a mancha estoura num laço de fogo e a nuvem de partículas sai na direção de Marte
  CENAS.solCospe = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#05030c', '#120a24', '#05030c')); estrelas(140);
    const sx = 260, sy = 620, R = 300, ex = faixa(k, 0.18, 0.4), nuvem = suave(faixa(k, 0.3, 1));
    solGrande(sx, sy, R, t, ex);
    // o laço de plasma que se rompe
    ctx.save(); ctx.strokeStyle = '#ffdf7a'; ctx.lineCap = 'round';
    for (let j = 0; j < 4; j++) { const h = (120 + j * 40) * (0.4 + ex * 0.9); ctx.globalAlpha = 0.9 - j * 0.18; ctx.lineWidth = 16 - j * 3; ctx.beginPath(); ctx.moveTo(sx + 200, sy - 170); ctx.bezierCurveTo(sx + 300 + h, sy - 300 - h, sx + 420 + h, sy - 60, sx + 280, sy + 40); ctx.stroke(); }
    ctx.restore();
    if (ex > 0.6) luz(sx + 330, sy - 140, 380, 'rgba(255,255,220,1)', (1 - faixa(k, 0.38, 0.5)) * 0.9);
    // a nuvem (ejeção de massa) avançando em leque
    const fx = lerp(sx + 300, W + 120, nuvem);
    particulas(320, (i, a, b, c) => {
      const q = clamp(nuvem * 1.15 - a * 0.25), ang = (b - 0.5) * 0.9 + 0.35, d = q * 1150;
      if (q <= 0) return; ctx.globalAlpha = (1 - q * 0.6) * 0.8;
      el(ctx, sx + 280 + Math.cos(ang) * d + Math.sin(t * 3 + i) * 6, sy - 80 + Math.sin(ang) * d, 3 + c * 5, 3 + c * 5, i % 3 ? '#ffcf6a' : '#ff7a3a');
    });
    // Marte lá longe, embaixo à direita
    const mx = 860, my = 1330; el(ctx, mx, my, 92, 92, '#c1592f'); el(ctx, mx - 26, my - 30, 60, 52, 'rgba(255,190,140,0.35)'); el(ctx, mx + 22, my + 18, 30, 16, 'rgba(90,30,20,0.4)');
    if (nuvem > 0.75) luz(mx, my, 260, 'rgba(255,120,60,0.8)', (nuvem - 0.75) * 2.4);
    return () => { selo('TEMPESTADE SOLAR', 180, '#ffcf6a', 40); if (nuvem > 0.55) texto('A CAMINHO DE MARTE', mx - 120, 1490, 30, '#ffffff', { maxW: 600 }); void fx; };
  };
  // "Marte não tem campo magnético para nos proteger": em cima a Terra com as linhas do escudo desviando as partículas;
  // embaixo Marte, sem escudo: as mesmas partículas chegam direto na colônia
  CENAS.solSemEscudo = (t, k) => {
    rt(ctx, 0, 0, W, H, '#06040e'); estrelas(110);
    const fluxo = (y0, y1, bate) => particulas(150, (i, a, b, c) => {
      const x = ((t * (380 + c * 260) + a * 1400) % 1400) - 200, y = y0 + b * (y1 - y0);
      const r = bate(x, y); if (!r) return; ctx.globalAlpha = 0.85; ln(ctx, r.x - 26, r.y, r.x, r.y, 4, i % 3 ? '#ffcf6a' : '#ff7a3a');
    });
    // TERRA (metade de cima)
    const tx0 = 700, ty0 = 520;
    ctx.save(); ctx.strokeStyle = 'rgba(110,200,255,0.55)'; ctx.lineWidth = 5;
    for (let j = 1; j <= 4; j++) { ctx.beginPath(); ctx.ellipse(tx0 + 40 * j, ty0, 130 + j * 70, 70 + j * 46, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.ellipse(tx0 - 20 * j, ty0, 110 + j * 40, 70 + j * 46, 0, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke(); }
    ctx.restore();
    fluxo(240, 800, (x, y) => { const d = Math.hypot(x - tx0, (y - ty0) * 1.5); if (d < 470) return null; const vy = x > tx0 - 560 ? (y < ty0 ? -1 : 1) * Math.max(0, x - (tx0 - 560)) * 0.35 : 0; return { x, y: y + vy }; });
    el(ctx, tx0, ty0, 120, 120, '#2f7fe0'); el(ctx, tx0 - 30, ty0 - 30, 50, 40, '#4fbf62'); el(ctx, tx0 + 40, ty0 + 30, 40, 50, '#4fbf62'); el(ctx, tx0 - 40, ty0 - 40, 80, 60, 'rgba(255,255,255,0.18)');
    // MARTE (metade de baixo)
    const mx0 = 700, my0 = 1250, a2 = faixa(k, 0.25, 0.5);
    ln(ctx, 0, 940, W, 940, 4, 'rgba(255,255,255,0.15)');
    fluxo(1000, 1500, (x, y) => { if (Math.hypot(x - mx0, y - my0) < 118) return null; return { x, y }; });
    el(ctx, mx0, my0, 120, 120, '#c1592f'); el(ctx, mx0 - 34, my0 - 34, 70, 60, 'rgba(255,190,140,0.35)');
    ctx.save(); ctx.translate(mx0 - 118, my0 - 6); ctx.fillStyle = '#e8ebf1'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 22, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.restore();   // a colônia, do lado do Sol
    if (a2 > 0) particulas(18, (i, a, b) => { const q = (t * 2 + a) % 1; ctx.globalAlpha = (1 - q) * a2; el(ctx, mx0 - 125 - q * 30, my0 - 20 + b * 40, 6 + q * 14, 6 + q * 14, '#ff9a5a'); });
    return () => {
      ar(ctx, 60, 220, 420, 70, 16, '#140f26e6'); texto('TERRA: TEM ESCUDO', 270, 256, 28, '#8fdcff', { contorno: false, maxW: 380 });
      ar(ctx, 60, 1010, 470, 70, 16, '#140f26e6'); texto('MARTE: SEM ESCUDO', 295, 1046, 28, a2 > 0 ? '#ff7a5a' : '#ffffff', { contorno: false, maxW: 430 });
    };
  };
  // "conta todo mundo dentro do abrigo e fecha a porta": a fila entra correndo, o contador do tablet sobe e a porta redonda gira e fecha
  CENAS.abrigoConta = (t, k) => {
    const tot = (EP.populacao || 70), entra = suave(faixa(k, 0.05, 0.72)), fecha = suave(faixa(k, 0.72, 0.92));
    ceuMarte(1080, ['#3a1a2e', '#a04a3a', '#f08a4a']); luz(W * 0.85, 300, 520, 'rgba(255,200,120,0.7)', 0.7);
    particulas(40, (i, a, b) => { const q = (t * 0.7 + a) % 1; ctx.globalAlpha = 0.5; ln(ctx, W * (1 - q), b * 900, W * (1 - q) - 40, b * 900 + 10, 3, '#ffd27a'); });
    morros(1000, '#7a3a2c', 120, 3); rt(ctx, 0, 1080, W, H, grad(1080, H, '#a9542f', '#4a2216'));
    // o abrigo: monte de sacos de regolito com a porta redonda blindada
    ctx.fillStyle = '#8a4a30'; ctx.beginPath(); ctx.ellipse(W / 2, 1180, 520, 470, 0, Math.PI, 0); ctx.fill();
    for (let j = 0; j < 9; j++) for (let i = -8; i <= 8; i++) { const y = 1150 - j * 48, x = W / 2 + i * 70 + (j % 2) * 35, dx = (x - W / 2) / 520, dy = (1180 - y) / 470; if (dx * dx + dy * dy < 0.9) ar(ctx, x - 32, y - 20, 64, 40, 16, j % 2 ? '#b0623e' : '#a3583a'); }
    const pcx = W / 2, pcy = 1060;
    el(ctx, pcx, pcy, 170, 170, '#3a3f4b'); el(ctx, pcx, pcy, 150, 150, '#1a1622'); luz(pcx, pcy, 200, 'rgba(255,220,150,0.5)', 0.6 * (1 - fecha));
    // gente correndo para dentro (silhuetas de traje com a cor de cada um), o tablet do herói conta
    const n = Math.floor(entra * tot);
    for (let i = 0; i < 7; i++) {
      const q = (entra * 7 + i / 7) % 1, lado = i % 2 ? 1 : -1, c = EP.mundo.colonos[(i * 5 + Math.floor(entra * 9)) % EP.mundo.colonos.length];
      if (entra >= 1 || fecha > 0) break;
      const x = pcx + lado * lerp(520, 40, q), y = CHAO + 40 - q * 90, s = lerp(3.6, 1.8, q);
      gente(x, y, s, { ...roupa(c.seed), capacete: true, dir: -lado, anda: t * 14 + i });
    }
    // porta girando e fechando
    if (fecha > 0) {
      ctx.save(); ctx.translate(lerp(pcx + 330, pcx, fecha), pcy); ctx.rotate(-fecha * 3);
      el(ctx, 0, 0, 150, 150, '#9aa2b2'); el(ctx, 0, 0, 120, 120, '#c3c9d4'); for (let a = 0; a < 6; a++) { ctx.save(); ctx.rotate(a * Math.PI / 3); ar(ctx, -10, -140, 20, 40, 6, '#5d6575'); ctx.restore(); }
      el(ctx, 0, 0, 40, 40, '#5d6575'); ln(ctx, -60, 0, 60, 0, 12, '#3a3f4b'); ctx.restore();
    } else { ctx.save(); ctx.translate(pcx + 330, pcy); el(ctx, 0, 0, 150, 150, '#9aa2b2'); el(ctx, 0, 0, 120, 120, '#c3c9d4'); el(ctx, 0, 0, 40, 40, '#5d6575'); ctx.restore(); }
    // o herói com o tablet, na frente
    const h = heroiEp(), hx = 230;
    const m = gente(hx, CHAO + 330, 6.2, { ...roupa(h.seed), capacete: true, dir: 1, maoF: { x: 30, y: -78 }, maoT: { x: 22, y: -70 } });
    ctx.save(); ctx.translate(m.maoF.x + 10, m.maoF.y - 40); ctx.rotate(-0.15); ar(ctx, -70, -50, 140, 100, 12, '#22262e'); ar(ctx, -60, -40, 120, 80, 8, fecha > 0.9 ? '#1f7a4a' : '#16304a');
    texto(`${Math.min(tot, n)}/${tot}`, 0, 2, 30, '#ffffff', { contorno: false, maxW: 110 }); ctx.restore();
    return () => { placaNome(h.nome || 'luz', hx + 20, 860, COR.ouro, 'ASTRONOMIA'); selo(fecha > 0.9 ? 'TODOS DENTRO!' : 'PARA O ABRIGO!', 180, fecha > 0.9 ? COR.ok : '#ffcf6a', 40); };
  };
  // "A radiação passa, e a colônia está inteira": corte da parede do abrigo; a chuva de partículas para na camada de
  // regolito, o medidor de dentro fica verde; no fim a tempestade some e todo mundo levanta o polegar
  CENAS.abrigoPassa = (t, k) => {
    const fim = suave(faixa(k, 0.62, 0.8)), chuva = 1 - fim;
    rt(ctx, 0, 0, W, H, grad(0, H, '#1a0e20', '#3a1626'));
    // parede em corte (diagonal, da esquerda): sacos de regolito
    const wx = 330;
    pol(ctx, [[0, 0], [wx, 0], [wx + 60, H], [0, H]], '#6a3420');
    for (let j = 0; j < 22; j++) for (let i = 0; i < 4; i++) ar(ctx, 20 + i * 80 + (j % 2) * 40 + j * 2.6, 20 + j * 88, 72, 74, 22, (i + j) % 2 ? '#9a5232' : '#8a4a2c');
    rt(ctx, wx + 20, 0, 50, H, grad(0, H, '#4a5568', '#2a3140'));   // chapa interna
    // partículas batendo e morrendo na camada de fora
    if (chuva > 0) particulas(90, (i, a, b, c) => {
      const q = (t * (1.2 + c) + a) % 1, y = b * H, x = -60 + q * (60 + 140 + a * 120);
      ctx.globalAlpha = chuva * 0.9; ln(ctx, x - 40, y - 6, x, y, 4, i % 3 ? '#ffcf6a' : '#ff7a3a');
      if (q > 0.92) { ctx.globalAlpha = chuva; el(ctx, x, y, 10, 10, 'rgba(255,230,160,0.9)'); }
    });
    // dentro: a sala cheia, luz amarela, o medidor
    rt(ctx, wx + 70, 0, W - wx - 70, H, grad(0, H, '#3a3348', '#241d30')); luz(W * 0.68, 400, 600, 'rgba(255,220,150,0.4)', 0.7);
    for (let i = 0; i < 6; i++) {
      const c = EP.mundo.colonos[(i * 7 + 2) % EP.mundo.colonos.length], x = 500 + (i % 3) * 190, y = 1650 + Math.floor(i / 3) * 170;
      gente(x, y, 2.1, { ...roupa(c.seed), dir: i % 2 ? -1 : 1, pose: fim > 0.5 ? 'pe' : 'ajoelha', maoF: fim > 0.5 ? { x: 24, y: -104 + Math.sin(t * 8 + i) * 4 } : null, olhos: fim > 0.5 ? 'felizes' : 'abertos', boca: fim > 0.5 ? 'riso' : 'sorri', pulo: fim > 0.5 ? Math.abs(Math.sin(t * 6 + i)) * 6 : 0 });
    }
    const gx = 760, gy = 420; ar(ctx, gx - 190, gy - 120, 380, 240, 24, '#1b2233');
    ctx.strokeStyle = '#3a4258'; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(gx, gy + 60, 130, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    const ang = Math.PI * (1.15 + 0.08 + Math.sin(t * 7) * 0.02);
    ctx.strokeStyle = COR.ok; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(gx, gy + 60, 130, Math.PI * 1.1, Math.PI * 1.3); ctx.stroke();
    ln(ctx, gx, gy + 60, gx + Math.cos(ang) * 120, gy + 60 + Math.sin(ang) * 120, 8, '#ffffff'); el(ctx, gx, gy + 60, 14, 14, '#ffffff');
    return () => {
      ar(ctx, 30, 1460, 280, 70, 14, '#140f26e6'); texto(chuva > 0.1 ? 'LÁ FORA: PERIGO' : 'LÁ FORA: PASSOU', 170, 1495, 22, chuva > 0.1 ? '#ff7a5a' : COR.ok, { contorno: false, maxW: 250 });
      texto('AQUI DENTRO: SEGURO', gx, gy + 92, 24, COR.ok, { contorno: false, maxW: 340 });
      if (fim > 0.5) selo(`COLÔNIA INTEIRA: ${EP.populacao || 70}`, 180, COR.ok, 38);
    };
  };
  // ------------------------------------------------------------------ ep. 20 · GERADOR A GELO (fundação, etapas)
  // 15/12 (dono): "tudo se constrói sozinho, cadê os colonos, os nomes aparecendo" e "a construção tá muito rápida";
  // depois: "falta refino, segurar as ferramentas, agachar, parece que você tá fazendo às pressas". Então: cada peça
  // só anda pela mão de um colono (com o nome em cima), com a ferramenta NA MÃO (maçarico com mangueira, controle,
  // tablet), agachando e inclinando o corpo quando o trabalho pede, e com respiração (ninguém congela)
  function equipe(cargos, n, off = 0) {   // andarilhos novos primeiro (acabaram de chegar e já pegam no pesado), depois os colonos
    const and = (EP.mundo.andarilhos || []).map((a) => ({ ...a, nome: a.nome || a.handle }));
    const todos = [...and.filter((a) => a.novo), ...EP.mundo.colonos, ...and.filter((a) => !a.novo)].filter((p) => !p.ausente);   // quem está na expedição não aparece
    let l = todos.filter((p) => cargos.includes(p.cargo));
    if (l.length < n) l = l.concat(todos.filter((p) => !cargos.includes(p.cargo)));
    return Array.from({ length: n }, (_, i) => l[(off + i) % l.length]);
  }
  const comprou = (p) => (EP.mundo.compras || []).some((k) => k.codigo && k.codigo === p.codigo);
  function tagNome(p, x, y, a = 1) {   // crachá discreto; dourado só para quem comprou (memória: destaque de nomes)
    if (a <= 0 || !p || x < -40 || x > W + 40) return;   // quem ainda está entrando na tela fica sem crachá
    const ouro = comprou(p), nome = String(p.nome || p.handle || '').slice(0, 22);
    ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = `24px ${FONTE}`;
    const w = ctx.measureText(nome).width + 48, h = 44, cx = clamp(x, w / 2 + 12, W - w / 2 - 12);
    ar(ctx, cx - w / 2, y - h / 2, w, h, 12, ouro ? '#3a2a08ee' : '#140f26dd');
    if (ouro) { ctx.strokeStyle = COR.ouro; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(cx - w / 2, y - h / 2, w, h, 12); ctx.stroke(); }
    el(ctx, cx - w / 2 + 18, y, 7, 7, (typeof COR_ORIGEM !== 'undefined' && COR_ORIGEM[p.rede]) || '#9aa2b2');
    texto(nome, cx + 8, y, 24, ouro ? COR.ouro : '#ffffff', { contorno: false, maxW: w - 34 });
    ln(ctx, x, y + h / 2, x, y + h / 2 + 14, 3, ouro ? COR.ouro : 'rgba(20,15,38,0.85)');
    ctx.restore();
  }
  /** Alvo de mão no espaço do boneco (pés em x, y; escala s; virado para d) a partir de um ponto da tela. */
  const alvo = (x, y, s, d, X, Y) => ({ x: (X - x) / s, y: (Y - y) / s });   // maoF já é no espaço da tela (pessoaGrande espelha)
  /** Um colono trabalhando: mãos em pontos da TELA (mF, mT), respiração leve, crachá guardado para a camada de cima. */
  function operario(tags, p, x, y, s, o = {}, t = 0) {
    const d = o.dir || 1, resp = Math.sin(t * 2.1 + (p.seed % 7)) * 1.4;
    const oo = { ...roupa(p.seed), capacete: true, ...o };
    if (o.mF) oo.maoF = alvo(x, y, s, d, o.mF.x, o.mF.y + resp * s * 0.3);
    if (o.mT) oo.maoT = alvo(x, y, s, d, o.mT.x, o.mT.y + resp * s * 0.3);
    if (!o.mF && !o.maoF) oo.maoF = { x: 6, y: -50 + resp };
    if (typeof sombra === 'function') sombra(x, y + 2, (o.pose === 'ajoelha' ? 30 : 24) * s, 0.25);
    const m = gente(x, y, s, oo);
    const alt = o.pose === 'agacha' ? 92 : o.pose === 'ajoelha' ? 104 : 128;
    tags.push([p, x, y - alt * s - (o.pulo || 0) * s]);
    return m;
  }
  const soltarTags = (tags, a = 1) => {   // crachás que se encostariam sobem em escada
    const ok = [];
    for (const [p, x, y0] of tags.slice().sort((u, v) => v[2] - u[2])) {
      let y = y0; while (ok.some(([ox, oy]) => Math.abs(ox - x) < 300 && Math.abs(oy - y) < 50)) y -= 52;
      ok.push([x, y]); tagNome(p, x, y, a);
    }
  };
  const tocha = (x, y, t) => {   // ponta do maçarico de solda acesa
    luz(x, y, 90, 'rgba(255,240,190,1)', 0.8 + Math.sin(t * 40) * 0.2); el(ctx, x, y, 9, 9, '#ffffff');
    particulas(10, (i, a, b) => { const q = (t * 2.2 + a) % 1; ctx.globalAlpha = 1 - q; el(ctx, x + (b - 0.5) * 120 * q, y + q * q * 160, 3.5, 3.5, '#ffd27a'); });
  };
  /** Ferramenta na mão (m = ponto da mão na tela, ang = para onde aponta). Devolve a ponta, para a chama/feixe. */
  function ferramenta(tipo, m, ang, s, o = {}) {
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(ang); ctx.scale(s, s);
    let ponta = 0;
    if (tipo === 'macarico') { ar(ctx, -6, -3.4, 16, 6.8, 2, '#2b2f3a'); rt(ctx, 10, -2.6, 12, 5.2, '#d9a441'); rt(ctx, 22, -1.2, 12, 2.4, '#aeb4c0'); ponta = 35; }
    else if (tipo === 'controle') { ar(ctx, -7, -12, 14, 22, 3, '#2a3140'); el(ctx, 0, -5, 2.4, 2.4, '#e04f5f'); el(ctx, 0, 2, 2, 2, '#2bb673'); ln(ctx, 4, -12, 6, -22, 1.2, '#5d6575'); }
    else if (tipo === 'tablet') { ar(ctx, -14, -10, 28, 20, 2.4, '#22262e'); ar(ctx, -12, -8, 24, 16, 1.6, o.tela || '#16304a'); if (o.linhas) for (let i = 0; i < 3; i++) rt(ctx, -9, -5 + i * 4.4, 8 + ((i * 7) % 10), 1.6, '#7fdcff'); }
    else if (tipo === 'chave') { ar(ctx, -4, -3, 40, 6, 3, '#aeb4c0'); ctx.strokeStyle = '#aeb4c0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(42, 0, 7, -2.2, 2.2); ctx.stroke(); ponta = 44; }
    else if (tipo === 'parafusadeira') { ar(ctx, -8, -2, 14, 22, 4, '#2b2f3a'); ar(ctx, -10, -12, 34, 14, 5, '#f2c230'); rt(ctx, 24, -7, 12, 4, '#aeb4c0'); ponta = 36; }
    else if (tipo === 'sensor') { ar(ctx, -6, -14, 26, 30, 5, '#2a3140'); ar(ctx, -2, -10, 18, 12, 2, o.tela || '#1f6a4a'); rt(ctx, 20, -2, 30, 4, '#aeb4c0'); el(ctx, 52, 0, 5, 5, o.ponta || '#7fffb0'); ponta = 52; }
    else if (tipo === 'lanterna') { ar(ctx, -3, -2.6, 16, 5.2, 2, '#3a3f4b'); el(ctx, 14, 0, 2.2, 3.4, '#fff6c8'); ponta = 15; }
    ctx.restore();
    return { x: m.x + Math.cos(ang) * ponta * s, y: m.y + Math.sin(ang) * ponta * s };
  }
  const mangueira = (de, ate, cor = '#3a3f4b') => { ctx.strokeStyle = cor; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(de.x, de.y); ctx.quadraticCurveTo((de.x + ate.x) / 2, Math.max(de.y, ate.y) + 60, ate.x, ate.y); ctx.stroke(); };
  const mochila = (x, y, s, d, pose) => ({ x: x - d * 14 * s, y: y - ((pose === 'agacha' ? 64 : 84) * s) });
  function cortaChao(topo, cong = '#7fa6c4') {   // areia em cima, chão congelado embaixo, com os cristais de gelo
    rt(ctx, 0, topo, W, 90, grad(topo, topo + 90, '#c98a5e', '#a86a48'));
    rt(ctx, 0, topo + 90, W, H - topo - 90, grad(topo + 90, H, cong, '#3a4f66'));
    particulas(70, (i, a, b, c) => { const x = a * W, y = topo + 110 + b * (H - topo - 140); pol(ctx, [[x, y - 10 - c * 8], [x + 7, y], [x, y + 10 + c * 8], [x - 7, y]], i % 3 ? 'rgba(230,248,255,0.55)' : 'rgba(255,255,255,0.8)'); });
    particulas(40, (i, a, b) => el(ctx, a * W, topo + 100 + b * (H - topo - 120), 14, 9, 'rgba(70,40,30,0.35)'));
  }
  // "o chão é congelado e duro como pedra. Um robô fura e mede o frio": quem pilota segura o tablet com as duas mãos e
  // olha para a tela; o outro, agachado e debruçado, empurra a vareta do termômetro para dentro do buraco, devagar
  CENAS.geloSonda = (t, k) => {
    const topo = 900, desce = faixa(k, 0.12, 0.92), fundo = topo + 90 + desce * 560, tags = [];
    const [a, b] = equipe(['ciencia'], 2, 0);
    ceuMarte(topo, ['#c9825c', '#eeb488', '#f8d6ae']); morros(topo - 40, '#c07048', 70, 4);
    cortaChao(topo);
    const rx = 640, bx = rx - 150;
    rob(rx, topo, 1, -1, { trabalhando: desce > 0 && desce < 1 }, t);
    rt(ctx, bx - 7, topo - 10, 14, fundo - topo + 10, '#c3c9d4'); for (let y = topo + ((t * 90) % 40); y < fundo; y += 40) ln(ctx, bx - 7, y, bx + 7, y - 14, 3, '#7d8597');
    pol(ctx, [[bx - 11, fundo], [bx + 11, fundo], [bx, fundo + 26]], '#e8ebf1');
    if (desce > 0 && desce < 1) particulas(12, (i, x, y) => { const q = (t * 1.6 + y) % 1; ctx.globalAlpha = 1 - q; el(ctx, bx + (x - 0.5) * 90 * q, topo - q * 40, 6, 5, fundo > topo + 100 ? '#e4f8ff' : '#c46c44'); });
    // quem pilota: tablet nas duas mãos, cabeça baixa olhando a tela, o polegar tocando de vez em quando
    const gx = 900, toque = Math.max(0, Math.sin(t * 3)) * 4;
    const tab = { x: gx - 50, y: topo - 205 };
    const m = operario(tags, a, gx, topo, 3, { dir: -1, mF: { x: tab.x - 22, y: tab.y + 4 - toque }, mT: { x: tab.x + 20, y: tab.y + 8 }, incl: 0.32 }, t);
    ferramenta('tablet', tab, -0.15, 3, { tela: '#123a5a', linhas: true });
    // quem mede: agachado, debruçado sobre o buraco, as duas mãos no cabo da vareta
    const vx = 300, cabo = topo - 70 + desce * 150, sx = vx - 92, s2 = 3;
    rt(ctx, vx - 5, cabo, 10, topo + 40 + desce * 210 - cabo, '#c3c9d4'); ar(ctx, vx - 22, cabo - 14, 44, 18, 6, '#e8742a');
    operario(tags, b, sx, topo, s2, { dir: 1, pose: 'agacha', tronco: 0.42, mF: { x: vx - 4, y: cabo - 8 }, mT: { x: vx - 16, y: cabo - 2 }, incl: 0.35 }, t);
    const temp = Math.round(lerp(-20, -63, desce)), ty = 230;
    ar(ctx, 740, ty, 260, 310, 30, '#140f26e6'); rt(ctx, 855, ty + 90, 30, 160, '#2a3140'); el(ctx, 870, ty + 260, 34, 34, '#3fa7e6');
    rt(ctx, 855, ty + 90 + 160 * (0.3 + desce * 0.6), 30, 160 * (0.7 - desce * 0.6) + 10, '#3fa7e6');
    texto(`${temp} °C`, 870, ty + 50, 40, '#bfeaff', { contorno: false });
    void m;
    return () => { soltarTags(tags, faixa(k, 0.02, 0.12)); selo(desce > 0.4 ? 'CHÃO CONGELADO' : 'FURANDO A AREIA', 160, desce > 0.4 ? '#bfeaff' : COR.ouro, 38); };
  };
  // "As sapatas levam uma manta grossa: o calor da máquina não derrete o chão embaixo": um empurra o rolo inclinado,
  // as duas mãos no rolo; o outro vem atrás de joelhos alisando a manta. Depois cada sapata desce do guincho e um
  // colono segura pelas bordas, acompanhando até o chão (agacha no fim)
  CENAS.geloSapatas = (t, k) => {
    const topo = 1000, manta = faixa(k, 0.04, 0.42), sap = faixa(k, 0.42, 0.86), calor = faixa(k, 0.84, 0.95), tags = [];
    const [a, b, c] = equipe(['engenharia'], 3, 0);
    ceuMarte(topo, ['#c9825c', '#eeb488', '#f8d6ae']); morros(topo - 40, '#c07048', 60, 2);
    cortaChao(topo);
    rt(ctx, 0, topo - 6, W, 100, '#8a5a40');   // vala aberta
    const x0 = 90, mw = 900 * suave(manta), s = 2.8;
    ar(ctx, x0, topo + 40, Math.max(1, mw), 50, 12, '#f2c230'); for (let x = x0 + 20; x < x0 + mw - 20; x += 38) ln(ctx, x, topo + 44, x, topo + 86, 3, '#c9971a');
    if (manta < 1) {
      const rX = x0 + mw, rY = topo + 30, giro = mw / 52;
      el(ctx, rX, rY, 52, 52, '#f2c230'); ctx.save(); ctx.translate(rX, rY); ctx.rotate(giro); ln(ctx, -40, 0, 40, 0, 4, '#c9971a'); ctx.restore(); el(ctx, rX, rY, 20, 20, '#c9971a');
      const px = rX - 120;   // empurrando: corpo inclinado para a frente, braços esticados no rolo
      operario(tags, a, px, topo + 20, s, { dir: 1, anda: t * 5, tronco: 0.45, mF: { x: rX - 46, y: rY - 22 }, mT: { x: rX - 50, y: rY - 6 }, incl: 0.1 }, t);
      const ax = Math.max(x0 + 40, rX - 330), al = Math.sin(t * 3) * 26;   // de joelhos, alisando a manta com as duas mãos
      operario(tags, b, ax, topo + 40, s, { dir: 1, pose: 'ajoelha', tronco: 0.5, mF: { x: ax + 90 + al, y: topo + 38 }, mT: { x: ax + 60 + al, y: topo + 40 }, incl: 0.4 }, t);
    }
    const n = 4, xs = [190, 410, 630, 850];
    for (let i = 0; i < n; i++) {   // as sapatas: cada uma desce no seu quarto do tempo e fica
      const q = suave(clamp(sap * n - i)); if (q <= 0) continue;
      const y = lerp(topo - 520, topo + 36, q), x = xs[i];
      if (q < 1) ln(ctx, x, 0, x, y - 180, 5, '#3a3f4b');
      ar(ctx, x - 80, y - 40, 160, 50, 8, '#b9bfcc'); rt(ctx, x - 30, y - 140, 60, 100, '#9aa2b2'); for (let j = 0; j < 3; j++) rt(ctx, x - 22 + j * 20, y - 180, 6, 40, '#5d6575');
      if (q < 1 && manta >= 1) {   // quem guia: mãos nas bordas da sapata; quando ela chega perto do chão, agacha junto
        const d = x > 800 ? 1 : -1, gx = x + (d > 0 ? -150 : 150), baixo = y > topo - 160;
        operario(tags, c, gx, topo + 20, s, { dir: d, pose: baixo ? 'agacha' : undefined, tronco: baixo ? 0.3 : 0.05,
          mF: { x: x - d * 80, y: y - 22 }, mT: { x: x - d * 86, y: y - 4 }, incl: baixo ? 0.3 : -0.2 }, t);
      }
    }
    if (sap >= 1) operario(tags, c, 990, topo + 20, s, { dir: -1, maoF: { x: -24, y: -104 } }, t);   // joinha no fim
    if (calor > 0) for (let i = 0; i < 6; i++) {   // calor vindo de cima, parando na manta
      const x = 150 + i * 160, q = (t * 0.7 + i * 0.17) % 1, y = lerp(topo - 420, topo + 30, q);
      ctx.globalAlpha = calor * (1 - q * 0.3); ctx.strokeStyle = '#ff6a3a'; ctx.lineWidth = 10; ctx.beginPath();
      for (let j = 0; j < 6; j++) ctx.lineTo(x + Math.sin(j * 1.4 + t * 6) * 16, y - 120 + j * 22); ctx.stroke(); ctx.globalAlpha = 1;
    }
    return () => {
      soltarTags(tags);
      selo(calor > 0 ? 'O CALOR PARA NA MANTA' : sap > 0 ? 'SAPATAS LARGAS' : 'MANTA ISOLANTE', 160, calor > 0 ? COR.ok : COR.ouro, 38);
      if (calor > 0.3) texto('GELO EMBAIXO: INTACTO', W / 2, 1660, 32, '#bfeaff', { maxW: W - 120 });
    };
  };
  // "O tanque de derreter sobe com parede dupla": o guindaste desce cada anel devagar; embaixo, um colono puxa a corda
  // de guia, uma mão depois da outra, corpo para trás; nos andaimes, dois soldadores debruçados, maçarico na mão (com a
  // mangueira até a mochila), correm a chama pela costura enquanto a outra mão apoia no anel
  CENAS.geloTanque = (t, k) => {
    ceuMarte(1150, ['#d08a5e', '#f0b98a', '#f9dcb4']); morros(1100, '#c07048', 80, 1); rt(ctx, 0, 1150, W, H, grad(1150, H, '#b8603c', '#6a2f1e'));
    const tags = [], [s1, s2, g] = equipe(['engenharia'], 3, 3);
    const cx = W / 2, base = 1300, Rr = 240, aneis = 4, prog = faixa(k, 0.04, 0.96) * aneis, esp = faixa(k, 0.55, 0.95);
    ar(ctx, cx - Rr - 60, base - 10, (Rr + 60) * 2, 40, 10, '#8e96a6');   // laje
    const feitos = Math.floor(prog), fase = prog - feitos;   // em cada anel: 0–0.55 descendo, 0.55–1 soldando
    let anelY = null;
    for (let i = 0; i <= Math.min(feitos, aneis - 1); i++) {
      const desc = i < feitos ? 1 : suave(clamp(fase / 0.55)), y = base - (i + 1) * 110 - (1 - desc) * 420;
      ar(ctx, cx - Rr, y, Rr * 2, 104, 10, i % 2 ? '#dfe3ea' : '#e8ebf1'); rt(ctx, cx - Rr, y + 100, Rr * 2, 6, i < feitos || fase > 0.55 ? '#7d8597' : '#c9ced8');
      if (desc < 1) { ln(ctx, cx, 0, cx, y, 6, '#3a3f4b'); anelY = y; }
    }
    const nivel = Math.min(feitos + (fase > 0.55 ? 1 : 0), aneis), top = base - nivel * 110;
    if (nivel >= 1 && esp > 0) {   // corte: as duas chapas e a espuma amarela entre elas
      ctx.save(); ctx.beginPath(); ctx.rect(cx + Rr * 0.3, top, Rr * 0.7, base - top); ctx.clip();
      rt(ctx, cx + Rr * 0.3, top, Rr, base - top, '#2a3140'); rt(ctx, cx + Rr - 90, top, 24, base - top, '#c3c9d4'); rt(ctx, cx + Rr - 24, top, 24, base - top, '#c3c9d4');
      rt(ctx, cx + Rr - 66, top + (base - top) * (1 - esp), 42, (base - top) * esp, '#f2c230');
      ctx.restore();
    }
    // andaimes e soldadores na altura da costura de agora
    const costura = base - Math.max(1, Math.min(aneis, feitos + 1)) * 110 + 104, soldando = fase > 0.55 && k < 0.96, s = 2.3;
    for (const [lado, p] of [[-1, s1], [1, s2]]) {
      const ax = cx + lado * (Rr + 86), pe = costura + 60, d = -lado;
      rt(ctx, ax - 74, pe, 148, 12, '#e8a92c'); ln(ctx, ax - 64, pe + 12, ax - 64, base + 20, 6, '#c98a1c'); ln(ctx, ax + 64, pe + 12, ax + 64, base + 20, 6, '#c98a1c');
      const corre = soldando ? Math.sin(t * 1.3 + lado) * 14 : 0;   // a chama anda devagar pela costura
      const ponto = { x: cx + lado * (Rr + 4), y: costura - 2 + corre };
      const mao = { x: ponto.x - lado * 46, y: ponto.y + 10 };
      operario(tags, p, ax, pe, s, { dir: d, tronco: 0.28, mF: mao, mT: { x: cx + lado * (Rr + 2), y: costura - 46 }, incl: 0.15 }, t);
      const tip = ferramenta('macarico', mao, lado > 0 ? Math.PI + 0.15 : -0.15, 2.3);
      mangueira(mao, mochila(ax, pe, s, d));
      if (soldando) tocha(tip.x, tip.y, t + lado);
    }
    // quem guia o anel pela corda, no chão: puxa uma mão depois da outra, corpo para trás
    const gx = cx - Rr - 190, gy = base + 300, puxa = anelY !== null, ph = t * 2.6;
    const m1 = { x: gx + 70, y: gy - 230 + (puxa ? Math.sin(ph) * 16 : 0) }, m2 = { x: gx + 56, y: gy - 205 - (puxa ? Math.sin(ph) * 16 : 0) };
    const mg = operario(tags, g, gx, gy, 2.6, { dir: 1, tronco: puxa ? -0.18 : 0, mF: m1, mT: m2, incl: -0.35 }, t);
    if (puxa) ln(ctx, mg.maoF.x, mg.maoF.y, cx - Rr + 20, anelY + 100, 3, '#e8742a');
    return () => { soltarTags(tags); selo(esp > 0.15 ? 'PAREDE DUPLA + ESPUMA' : 'ANEL POR ANEL', 160, COR.ouro, 38); };
  };
  // "Dentro, uma serpentina de cobre esquenta tudo": o tanque em corte; na escada, um colono debruçado vai dando o tubo
  // de cobre com as duas mãos, volta por volta; no painel, outro pega a alavanca com a mão e puxa: o cobre acende e as
  // pedras de gelo encolhem até virar água
  CENAS.geloSerpentina = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#2a2030', '#1a1424'));
    const tags = [], [a, b] = equipe(['engenharia', 'energia'], 2, 12);
    const cx = 430, top = 560, fundo = 1520, Rr = 290, voltas = 7, coloca = faixa(k, 0.04, 0.55), liga = suave(faixa(k, 0.5, 0.62)), der = faixa(k, 0.6, 1);
    rt(ctx, cx - Rr - 34, top, Rr * 2 + 68, fundo - top + 30, '#9aa2b2'); rt(ctx, cx - Rr - 20, top, Rr * 2 + 40, fundo - top + 16, '#f2c230'); rt(ctx, cx - Rr, top, Rr * 2, fundo - top, '#2a3140');
    const agua = top + 140 + (1 - der) * 380;
    rt(ctx, cx - Rr, agua, Rr * 2, fundo - agua, mistCor('#5a7a96', '#3f9fd8', der));
    for (let i = 0; i < 8; i++) {   // pedras de gelo encolhendo
      const sz = 110 * (1 - der * 0.85) * (0.7 + (i % 3) * 0.2); if (sz < 10) continue;
      const x = cx - Rr + 70 + (i % 4) * 140 + Math.sin(t + i) * 6, y = top + 180 + Math.floor(i / 4) * 160 + der * 300;
      ar(ctx, x - sz / 2, y - sz / 2, sz, sz, sz * 0.18, 'rgba(225,246,255,0.95)'); ar(ctx, x - sz * 0.36, y - sz * 0.36, sz * 0.4, sz * 0.22, 5, '#ffffff');
    }
    const nv = coloca * voltas, cobre = mistCor('#b8733a', '#ffb060', liga);
    for (let i = 0; i < voltas; i++) {   // as voltas aparecem de baixo para cima conforme o tubo desce
      const q = clamp(nv - i); if (q <= 0) break;
      const y = fundo - 70 - i * 120; ctx.strokeStyle = cobre; ctx.lineWidth = 22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(cx, y, Rr - 50, 34, 0, Math.PI * (1 - q), Math.PI); ctx.stroke();
      if (q >= 1) { ctx.beginPath(); ctx.ellipse(cx, y, Rr - 50, 34, 0, 0, Math.PI); ctx.stroke(); }
      if (liga > 0) luz(cx, y, 300, 'rgba(255,140,60,0.6)', liga * 0.35);
    }
    if (der > 0.15) particulas(30, (i, x, y) => { const q = (t * 0.4 + y) % 1; ctx.globalAlpha = (1 - q) * 0.35 * der; el(ctx, cx - Rr + x * Rr * 2, agua - q * 200, 26 + q * 40, 26 + q * 40, '#ffffff'); });
    // escada na borda; o colono num degrau alto, debruçado para dentro, dando o tubo mão sobre mão
    const ex = cx + Rr + 40, s = 2.4;
    ln(ctx, ex, top - 300, ex, fundo, 7, '#e8a92c'); ln(ctx, ex + 70, top - 300, ex + 70, fundo, 7, '#e8a92c');
    for (let y = top - 280; y < fundo; y += 50) ln(ctx, ex, y, ex + 70, y, 6, '#c98a1c');
    el(ctx, ex + 150, top - 330, 70, 70, '#b8733a'); el(ctx, ex + 150, top - 330, 40, 40, '#2a2030');   // rolo de tubo
    const pe = top + 20, dar = coloca < 1 ? Math.sin(t * 2.4) * 12 : 0;
    const mF = { x: ex - 30, y: top - 40 + dar }, mT = { x: ex - 10, y: top - 80 - dar };
    operario(tags, a, ex + 35, pe, s, { dir: -1, tronco: coloca < 1 ? 0.4 : 0.1, mF, mT, incl: 0.45 }, t);
    if (coloca < 1) {
      ctx.strokeStyle = '#b8733a'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex + 110, top - 330);
      ctx.quadraticCurveTo(ex + 40, top - 160, mT.x, mT.y); ctx.lineTo(mF.x, mF.y); ctx.lineTo(cx + Rr - 50, fundo - 70 - Math.min(voltas - 1, Math.floor(nv)) * 120); ctx.stroke();
    }
    // painel: a mão segura a alavanca de verdade e puxa
    const px = 900, py = 1180; ar(ctx, px - 90, py - 150, 180, 220, 16, '#3a3f4b'); ar(ctx, px - 70, py - 130, 140, 70, 8, liga > 0.5 ? '#1f7a4a' : '#2a3140');
    texto(liga > 0.5 ? 'ON' : 'OFF', px, py - 95, 30, liga > 0.5 ? '#bfffd0' : '#9aa2b2', { contorno: false });
    const ang = lerp(-0.6, 0.9, liga) - Math.PI / 2, cabo = { x: px + Math.cos(ang) * 80, y: py + Math.sin(ang) * 80 };
    ln(ctx, px, py, cabo.x, cabo.y, 12, '#5d6575'); el(ctx, cabo.x, cabo.y, 14, 14, '#c0392b');
    const quer = k > 0.38;   // chega a mão no cabo antes de puxar
    operario(tags, b, px - 150, 1560, 2.6, { dir: 1, tronco: quer ? 0.12 : 0, mF: quer ? cabo : { x: px - 120, y: 1390 }, mT: { x: px - 110, y: py + 40 }, incl: -0.1 }, t);
    const temp = Math.round(lerp(-60, 4, der));
    return () => {
      soltarTags(tags); selo(liga > 0.5 ? 'SERPENTINA LIGADA' : 'SERPENTINA DE COBRE', 160, liga > 0.5 ? '#ffb060' : COR.ouro, 38);
      ar(ctx, cx - 120, 300, 240, 80, 18, '#140f26e6'); texto(`${temp > 0 ? '+' : ''}${temp} °C`, cx, 340, 40, temp > 0 ? '#8fdcff' : '#bfeaff', { contorno: false });
    };
  };
  // "Depois, as pilhas de placas": o plano dura ~2 s, então a pilha já vem quase pronta e a dupla traz UMA placa com
  // calma: as duas mãos por baixo das pontas, passo curto, e AGACHA para assentar; depois a membrana é esticada
  CENAS.geloPlacas = (t, k) => {
    salaNova({ parede: '#d9dee8', parede2: '#9aa3b4', faixa: '#3f8efc', piso: '#7d8597' });
    const tags = [], [a, b, c] = equipe(['engenharia', 'energia'], 3, 9);
    const x0 = 290, base = CHAO - 40, pre = 3, ciclos = 4, pe = CHAO + 30, s = 2.5;
    const f = faixa(k, 0.03, 0.97);
    ar(ctx, x0 - 40, base, 520, 40, 10, '#3a3f4b'); rt(ctx, x0 - 30, base - 420, 24, 420, '#5d6575'); rt(ctx, x0 + 446, base - 420, 24, 420, '#5d6575'); ar(ctx, x0 - 40, base - 440, 520, 30, 10, '#3a3f4b');
    for (let i = 0; i < pre * 2; i++) { const pl = i % 2 === 0, y = base - 20 - i * 24; ar(ctx, x0, y, 430, pl ? 18 : 8, 4, pl ? '#c9d3e0' : '#3f8efc'); if (pl) rt(ctx, x0, y, 430, 3, '#eef4fb'); }
    const yTopo = base - 20 - pre * 2 * 24 - 4;
    const anda = suave(clamp(f / 0.45)), desce = suave(clamp((f - 0.42) / 0.2)), mb = suave(clamp((f - 0.66) / 0.3));
    const px = lerp(x0 + 215 + 330, x0 + 215, anda), py = lerp(yTopo - 70, yTopo, desce);
    ar(ctx, px - 215, py, 430, 18, 4, '#c9d3e0'); rt(ctx, px - 215, py, 430, 3, '#eef4fb');
    const baixo = desce > 0.5;
    if (f < 0.66) {
      for (const [p, lado] of [[a, -1], [b, 1]]) {
        const ex = px + lado * 215, gx = ex + lado * 70, d = -lado;
        operario(tags, p, gx, pe, s, { dir: d, anda: anda < 1 ? t * 5 + (lado > 0 ? 2 : 0) : 0, pose: baixo ? 'agacha' : undefined, tronco: baixo ? 0.25 : -0.08,
          mF: { x: ex + lado * 6, y: py + 20 }, mT: { x: ex + lado * 22, y: py + 22 }, incl: 0.2 }, t);
      }
    } else {
      ar(ctx, x0, yTopo - 10, Math.max(1, 430 * mb), 8, 4, '#3f8efc');
      const mx = x0 + 430 * mb;
      operario(tags, c, mx + 70, pe, s, { dir: -1, anda: mb < 1 ? t * 4 : 0, tronco: 0.15, mF: { x: mx + 4, y: yTopo - 8 }, mT: { x: mx + 14, y: yTopo - 4 }, incl: 0.25 }, t);
      operario(tags, a, 120, pe, s, { dir: 1, mF: { x: 150, y: pe - 150 } }, t); operario(tags, b, 990, pe, s, { dir: -1, mF: { x: 960, y: pe - 150 } }, t);
    }
    const n = pre + (desce >= 1 ? 1 : 0);
    return () => { soltarTags(tags); selo('PLACA, MEMBRANA, PLACA...', 160, COR.ouro, 36); ar(ctx, 700, 1760, 300, 80, 18, '#140f26e6'); texto(`${n * 2} / ${ciclos * 2}`, 850, 1800, 40, '#ffffff', { contorno: false }); };
  };
  // "é nelas que a corrente elétrica vai partir a água em dois gases": o colono da energia vem com o plugue vermelho nas
  // duas mãos, debruça e encaixa na pilha (clique, luz); depois, de perto, entre duas placas, a água se parte devagar
  CENAS.geloCorrente = (t, k) => {
    const tags = [], [p] = equipe(['energia', 'engenharia'], 1, 3), perto = faixa(k, 0.32, 0.4);
    if (perto < 1) {
      salaNova({ parede: '#d9dee8', parede2: '#9aa3b4', faixa: '#3f8efc', piso: '#7d8597' });
      const x0 = 380, base = CHAO - 40, s = 2.8;
      ar(ctx, x0 - 40, base, 520, 40, 10, '#3a3f4b'); for (let i = 0; i < 10; i++) ar(ctx, x0, base - 20 - i * 24, 430, i % 2 ? 8 : 18, 4, i % 2 ? '#3f8efc' : '#c9d3e0');
      ar(ctx, x0 - 24, base - 156, 24, 32, 4, '#5d6575');   // tomada da pilha
      const enc = suave(faixa(k, 0.02, 0.26)), pe = CHAO + 40, gx = x0 - 180;
      const plug = { x: lerp(x0 - 120, x0 - 30, enc), y: lerp(base - 110, base - 140, enc) };
      operario(tags, p, gx, pe, s, { dir: 1, tronco: 0.12 + enc * 0.18, mF: { x: plug.x - 20, y: plug.y + 2 }, mT: { x: plug.x - 34, y: plug.y + 8 }, incl: 0.2 }, t);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, H - 300); ctx.quadraticCurveTo(gx, H - 200, plug.x - 30, plug.y + 4); ctx.stroke();
      ar(ctx, plug.x - 30, plug.y - 12, 30, 24, 5, '#c0392b');
      ln(ctx, x0 + 440, base - 140, W, H - 200, 12, '#22262e');
      if (enc >= 1) luz(x0 - 15, base - 140, 300, 'rgba(255,250,170,1)', 0.6 * (1 - perto));
      if (perto > 0) { ctx.globalAlpha = perto; rt(ctx, 0, 0, W, H, '#08131f'); ctx.globalAlpha = 1; }
      return () => { soltarTags(tags, 1 - perto); selo(enc >= 1 ? 'LIGADO!' : 'CABO + E CABO −', 160, enc >= 1 ? COR.ok : COR.ouro, 38); };
    }
    const kk = faixa(k, 0.4, 1);
    rt(ctx, 0, 0, W, H, grad(0, H, '#0e2236', '#08131f'));
    rt(ctx, 60, 300, 120, 1200, '#c0392b'); rt(ctx, W - 180, 300, 120, 1200, '#2a2f3a'); rt(ctx, 180, 300, W - 360, 1200, 'rgba(80,170,230,0.35)');
    texto('+', 120, 260, 70, '#ff6b5a'); texto('−', W - 120, 260, 70, '#cfd6e0');
    ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 6; for (let r = 0; r < 3; r++) { ctx.globalAlpha = 0.3 + 0.5 * hashN(r, Math.floor(t * 8)); ctx.beginPath(); for (let i = 0; i <= 8; i++) { const x = 180 + i * (W - 360) / 8, y = 420 + r * 500 + (hashN(i + r * 9, Math.floor(t * 8)) - 0.5) * 50; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); } ctx.globalAlpha = 1;
    for (let i = 0; i < 10; i++) {
      const bx = 300 + (i % 3) * 240 + (Math.floor(i / 3) % 2) * 120, by = 420 + Math.floor(i / 3) * 280, fase = clamp((kk - i * 0.05) / 0.5);
      if (fase <= 0) { el(ctx, bx, by, 26, 26, '#ff5a5a'); for (const sg of [-1, 1]) el(ctx, bx + sg * 26, by + 18, 15, 15, '#ffffff'); continue; }
      const qo = suave(fase);
      el(ctx, lerp(bx, 220, qo), by - qo * 40, 26, 26, '#ff5a5a');
      for (const sg of [-1, 1]) el(ctx, lerp(bx + sg * 26, W - 220, qo), by + 18 + sg * 20 * qo, 15, 15, '#ffffff');
    }
    if (kk > 0.45) {
      particulas(18, (i, a, b, c) => { const q = (t * (0.3 + c * 0.2) + b) % 1; el(ctx, 205 + a * 30, 1500 - q * 1200, 12 + c * 8, 12 + c * 8, 'rgba(255,190,190,0.9)'); });
      particulas(36, (i, a, b, c) => { const q = (t * (0.35 + c * 0.2) + b) % 1; el(ctx, W - 230 + a * 30, 1500 - q * 1200, 9 + c * 6, 9 + c * 6, 'rgba(230,240,255,0.9)'); });
    }
    return () => {
      if (kk > 0.45) { ar(ctx, 40, 1540, 300, 80, 16, '#140f26e6'); texto('OXIGÊNIO', 190, 1580, 30, '#ff9a8a', { contorno: false }); ar(ctx, W - 340, 1540, 300, 80, 16, '#140f26e6'); texto('HIDROGÊNIO', W - 190, 1580, 28, '#dfe8ff', { contorno: false, maxW: 270 }); }
      selo('A CORRENTE PARTE A ÁGUA', 160, '#fff3a0', 36);
    };
  };
  // "dois cilindros para guardar o oxigênio, e um cano até o Módulo de Pouso": o operador segura o controle do guindaste
  // com as duas mãos olhando para cima; o guia põe as duas mãos no cilindro e agacha junto até ele assentar no berço;
  // depois um colono agachado solda o cano trecho por trecho (maçarico na mão, a outra mão segurando o cano)
  CENAS.geloCilindros = (t, k) => {
    const c1 = suave(faixa(k, 0.03, 0.3)), c2 = suave(faixa(k, 0.3, 0.56)), cano = faixa(k, 0.56, 0.9), flui = faixa(k, 0.88, 0.96);
    const tags = [], [op, gu, en] = equipe(['engenharia'], 3, 6), s = 2.5;
    ceuMarte(1000, ['#3a2a4a', '#b0604a', '#f0a070']); el(ctx, 880, 460, 60, 60, '#ffe2b0'); luz(880, 460, 380, 'rgba(255,190,120,0.6)');
    morros(960, '#8e4a36', 120, 3); rt(ctx, 0, 1000, W, H, grad(1000, H, '#b8603c', '#5a2a1c'));
    ctx.fillStyle = '#e8ebf1'; ctx.beginPath(); ctx.ellipse(930, 1060, 120, 110, 0, Math.PI, 0); ctx.fill(); rt(ctx, 810, 1040, 240, 20, '#e8742a'); ar(ctx, 905, 990, 50, 70, 10, '#3a3f4b');
    const cil = (y, q, x0 = 90) => {
      const yy = lerp(260, y, q); ln(ctx, 420, 220, 420, yy - 50, 5, '#3a3f4b');
      const g = ctx.createLinearGradient(0, yy - 60, 0, yy + 60); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dfe4ec'); g.addColorStop(1, '#8e96a6');
      ar(ctx, x0, yy - 60, 660, 120, 60, g); rt(ctx, x0 + 140, yy - 60, 30, 120, '#3f8efc'); rt(ctx, x0 + 490, yy - 60, 30, 120, '#3f8efc'); texto('O₂', x0 + 330, yy, 50, '#2b3140', { contorno: false });
      return yy;
    };
    for (const y of [1130, 1290]) for (const x of [210, 610]) pol(ctx, [[x - 70, y + 70], [x + 70, y + 70], [x + 40, y + 40], [x - 40, y + 40]], '#5d6575');
    rt(ctx, 30, 200, 26, 1100, '#e8a92c'); rt(ctx, 30, 200, 470, 24, '#e8a92c'); for (let x = 56; x < 500; x += 40) ln(ctx, x, 224, x + 20, 200, 4, '#c98a1c');
    let yc = null, movendo = false;
    if (c1 > 0) { yc = cil(1110, c1); movendo = c1 < 1; }
    if (c2 > 0) { yc = cil(1270, c2, 90); movendo = c2 < 1; }
    if (cano <= 0) {
      const ox = 160, oy = 1780, ctl = { x: ox + 40, y: oy - 190 };   // controle nas duas mãos, cabeça para cima
      operario(tags, op, ox, oy, s, { dir: 1, mF: { x: ctl.x - 4, y: ctl.y + 6 }, mT: { x: ctl.x - 14, y: ctl.y + 12 }, incl: -0.4 }, t);
      ferramenta('controle', ctl, 0.2, 2.5);
      const gx = 880;
      if (movendo && yc) {   // as duas mãos na barriga do cilindro; agacha quando ele chega perto do berço
        const baixo = yc > 1000, gy = baixo ? yc + 190 : 1600;
        operario(tags, gu, gx, gy, s, { dir: -1, pose: baixo ? 'agacha' : undefined, tronco: baixo ? 0.25 : 0, mF: { x: 760, y: yc + 30 }, mT: { x: 772, y: yc + 50 }, incl: baixo ? 0.2 : -0.3 }, t);
      } else operario(tags, gu, gx, 1600, s, { dir: -1, maoF: { x: -24, y: -104 } }, t);
    }
    const pts = [[760, 1270], [800, 1270], [800, 1120], [880, 1120], [880, 1060]];
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const ponta = (d) => { for (let i = 1; i < pts.length; i++) { if (d <= seg[i - 1]) { const f = d / seg[i - 1]; return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; } d -= seg[i - 1]; } return pts[pts.length - 1]; };
    if (cano > 0) {
      let falta = L * cano; ctx.strokeStyle = '#9fd4ff'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...pts[0]);
      for (let i = 1; i < pts.length && falta > 0; i++) { const f = Math.min(1, falta / seg[i - 1]); ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); falta -= seg[i - 1]; }
      ctx.stroke();
      const [px, py] = ponta(L * cano);
      if (cano < 1) {
        const gx = px - 120, gy = py + 150, mao = { x: px - 40, y: py + 18 };
        operario(tags, en, gx, gy, s, { dir: 1, pose: 'agacha', tronco: 0.3, mF: mao, mT: { x: px - 14, y: py - 6 }, incl: 0.25 }, t);
        const tip = ferramenta('macarico', mao, -0.5, 2.5); mangueira(mao, mochila(gx, gy, s, 1, 'agacha')); tocha(tip.x, tip.y, t);
      } else operario(tags, en, 700, 1600, s, { dir: 1, maoF: { x: 24, y: -104 } }, t);
      if (flui > 0) for (let j = 0; j < 8; j++) { const [x, y] = ponta(((t * 0.35 + j / 8) % 1) * L); el(ctx, x, y, 10, 10, '#ffffff'); }
    }
    return () => { soltarTags(tags); selo(cano > 0 ? 'CANO ATÉ O MÓDULO' : 'DOIS CILINDROS DE O₂', 140, cano > 0 ? '#9fd4ff' : COR.ouro, 38); if (flui > 0) texto('AR CHEGANDO', 930, 920, 30, '#ffffff', { maxW: 300 }); };
  };
  // ------------------------------------------------------------------ ep. 20 · VOTAÇÃO: LUZ NO FUNDO DA CRATERA
  // 15/12 (dono): os colonos olham PARA BAIXO, e a luz vem do fundo do buraco (não do céu). Visto de cima da borda:
  // a cratera ocupa a tela, as paredes escurecem até o fundo, e lá embaixo uma luz pisca e sobe pelas paredes
  CENAS.crateraLuz = (t, k, cena) => {
    const tC = palavraEm(cena, /^comenta/i) ?? cena.inicio + (cena.fim - cena.inicio) * 0.55;
    rt(ctx, 0, 0, W, H, grad(0, H, '#2a1418', '#4a2418'));
    rt(ctx, 0, 0, W, 300, grad(0, 300, '#05040e', '#1a1230')); particulas(40, (i, a, b) => { ctx.globalAlpha = 0.7; el(ctx, a * W, b * 280, 2, 2, '#ffffff'); });
    // a cratera vista de cima da borda: anéis cada vez mais fundos e escuros
    const cx = W / 2, cy = 960;
    const aneis = [[640, 470, '#6a3424'], [560, 400, '#4e2418'], [470, 330, '#3a1a14'], [370, 255, '#28110e'], [260, 175, '#1a0a0a'], [150, 100, '#0c0506']];
    for (const [rx, ry, c] of aneis) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy + (640 - rx) * 0.18, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
    // a luz no fundo: pisca, e o brilho sobe pelas paredes do buraco
    const fy = cy + 90, pisca = Math.max(0, Math.sin(t * 2.2)) ** 4;
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy + 50, 470, 330, 0, 0, Math.PI * 2); ctx.clip();
    luz(cx, fy, 420, 'rgba(90,240,220,1)', 0.25 + pisca * 0.65);
    ctx.globalAlpha = 0.12 + pisca * 0.3; pol(ctx, [[cx - 40, fy], [cx + 40, fy], [cx + 260, cy - 260], [cx - 260, cy - 260]], '#7ff6e6'); ctx.globalAlpha = 1;
    ctx.restore();
    el(ctx, cx, fy, 12 + pisca * 10, 8 + pisca * 6, mistCor('#2a6a66', '#e8ffff', pisca));
    // a borda de perto (embaixo da tela) e os colonos de lanterna apontada para o fundo, cabeça baixa
    ctx.fillStyle = '#7a3a26'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 1560); ctx.quadraticCurveTo(W / 2, 1450, W, 1560); ctx.lineTo(W, H); ctx.fill();
    rt(ctx, 0, 1640, W, H - 1640, grad(1640, H, '#6a3020', '#3a1a10'));
    const quem = [[230, 1, EP.mundo.colonos[4]], [850, -1, EP.mundo.colonos[9]]];
    for (const [x, d, c] of quem) {
      const m = gente(x, 1700, 2.6, { ...roupa(c.seed), capacete: true, dir: d, incl: 0.55, maoF: { x: 40, y: -66 }, maoT: { x: 30, y: -60 } });
      ctx.save(); ctx.globalAlpha = 0.16 + pisca * 0.06; pol(ctx, [[m.maoF.x, m.maoF.y - 6], [m.maoF.x, m.maoF.y + 6], [cx + d * 120, fy + 60], [cx - d * 30, fy - 60]], '#fff6c8'); ctx.restore();
      ar(ctx, m.maoF.x - 12, m.maoF.y - 8, 24, 16, 4, '#3a3f4b'); el(ctx, m.maoF.x + d * 12, m.maoF.y, 5, 6, '#fff6c8');
    }
    return () => {
      texto('VOTAÇÃO DA COLÔNIA', W / 2, 170, 34, COR.ouro); texto(((cena || {}).votacao || {}).tela || '', W / 2, 240, 34, '#ffffff', { maxW: W - 100 });
      const a = saida(clamp((t - tC + 0.2) / 0.35));
      if (a > 0) [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([r, c, l], i) => {
        const liga = Math.floor(t * 2) % 2 === i, s = a * (liga ? 1.08 : 1);
        ctx.save(); ctx.translate(W / 2 + l * 215, 370); ctx.scale(s, s); ar(ctx, -170, -55, 340, 110, 28, liga ? c : '#140f26'); texto(r, 0, 4, 54, liga ? '#140f26' : c, { contorno: false }); ctx.restore();
      });
      if (t > tC + 2.4) selo('COMENTE + SUA PROFISSÃO', 1820, COR.agua, 34);
    };
  };

  // ------------------------------------------------------------------ ep. 21 · DECISÃO: O ROBÔ DESCE NA CRATERA
  // votação empatou 2×2 e o desempate foi a ideia do Dg: "em vez de mandar gente, manda um robozinho". Então quem
  // desce é o robô; a equipe fica na borda pilotando (controle e tablet), e o farol do robô é a única luz lá embaixo
  const noiteCratera = () => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#05040e', '#140c22', '#1e0e10')); estrelas(110, 700);
    el(ctx, 860, 170, 34, 34, '#d8d2c8'); el(ctx, 872, 162, 30, 30, '#05040e');   // Fobos fininha
  };
  const metalPlaca = (x, y, s, enterrado, t, pisca) => {   // a placa antiga: chapa torta, rebites, riscos em fila
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(s, s);
    pol(ctx, [[-120, -46], [104, -58], [128, 30], [-112, 52]], '#5a6170');
    pol(ctx, [[-120, -46], [104, -58], [110, -40], [-114, -30]], '#8a93a3');
    for (const [rx, ry] of [[-100, -30], [92, -40], [108, 18], [-96, 36]]) el(ctx, rx, ry, 5, 5, '#3a3f4b');
    ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {   // riscos: traços curtos e ângulos, que não são letra nenhuma
      const bx = -84 + i * 20, by = -6 + (i % 2) * 6; ctx.beginPath();
      ctx.moveTo(bx, by - 14); ctx.lineTo(bx + (hashN(i, 7) - 0.5) * 14, by + 4);
      if (hashN(i, 8) > 0.4) ctx.lineTo(bx + 10, by + 14 * (hashN(i, 9) > 0.5 ? 1 : -0.3));
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(-60, 26, 12, 0.3, Math.PI * 1.6); ctx.stroke(); ln(ctx, 30, 22, 80, 28, 3.4, '#2a2e38');
    el(ctx, 70, -18, 7, 7, mistCor('#1a4a48', '#b8fff6', pisca)); luz(70, -18, 60, 'rgba(90,240,220,1)', pisca * 0.8);
    ctx.restore();
    if (enterrado > 0) {   // monte de areia por cima, baixando conforme o robô sopra (no começo cobre a chapa inteira)
      const ry = (30 + 115 * enterrado) * s;
      ctx.fillStyle = '#6a3424'; ctx.beginPath(); ctx.ellipse(x, y + 80 * s, 175 * s, ry, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#7e4030'; ctx.beginPath(); ctx.ellipse(x - 20 * s, y + 80 * s - ry * 0.55, 110 * s, ry * 0.35, 0, Math.PI, 0); ctx.fill();
    }
  };
  // "o robozinho desceu a parede da cratera, com a equipe pilotando lá da borda": corte da cratera de lado; na borda
  // (esquerda, no alto) um colono agachado no controle e outro de pé apontando a lanterna; o cabo de segurança vai da
  // estaca até o robô, que desce a parede inclinada com o farol aceso
  CENAS.crateraBorda = (t, k) => {
    const tags = [], [a, b] = equipe(['robotica', 'engenharia'], 2, 0), desce = suave(faixa(k, 0.1, 0.95));
    noiteCratera();
    const borda = { x: 470, y: 1120 }, fundo = { x: 960, y: 1800 };
    // o chão: borda à esquerda, parede descendo, fundo escuro à direita
    pol(ctx, [[0, borda.y], [borda.x, borda.y], [fundo.x - 40, fundo.y], [W, fundo.y], [W, H], [0, H]], '#4a2418');
    pol(ctx, [[0, borda.y], [borda.x, borda.y], [borda.x + 40, borda.y + 60], [0, borda.y + 60]], '#7a3a26');
    for (let i = 0; i < 7; i++) { const q = i / 7; ln(ctx, lerp(borda.x, fundo.x, q) + 20, lerp(borda.y, fundo.y, q) + 30, lerp(borda.x, fundo.x, q) - 60, lerp(borda.y, fundo.y, q) + 90, 4, '#3a1a14'); }
    rt(ctx, 0, fundo.y, W, H - fundo.y, grad(fundo.y, H, '#2a120e', '#120606'));
    const pisca = Math.max(0, Math.sin(t * 2.2)) ** 4;   // a luz que piscava continua lá embaixo
    luz(fundo.x + 60, fundo.y + 30, 160, 'rgba(90,240,220,1)', 0.15 + pisca * 0.5);
    // o robô na parede: rotacionado na inclinação, farol apontando para baixo
    const ang = Math.atan2(fundo.y - borda.y, fundo.x - borda.x), q = lerp(0.08, 0.86, desce);
    const rx = lerp(borda.x, fundo.x, q), ry = lerp(borda.y, fundo.y, q);
    const estaca = { x: borda.x - 70, y: borda.y - 30 };
    rt(ctx, estaca.x - 6, estaca.y, 12, 40, '#c3c9d4'); ln(ctx, estaca.x, estaca.y + 6, rx - 20, ry - 30, 3, '#e8c34a');
    ctx.save(); ctx.globalAlpha = 0.22; pol(ctx, [[rx + 30, ry - 20], [rx + 46, ry], [rx + 340 * Math.cos(ang - 0.25), ry + 340 * Math.sin(ang - 0.25)], [rx + 340 * Math.cos(ang + 0.25), ry + 340 * Math.sin(ang + 0.25)]], '#fff6c8'); ctx.restore();
    ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang); rob(0, 0, 0.9, 1, { trabalhando: desce < 1 }, t); ctx.restore();
    if (desce < 1) particulas(10, (i, x, y) => { const u = (t * 1.3 + y) % 1; ctx.globalAlpha = (1 - u) * 0.8; el(ctx, rx + (x - 0.5) * 40, ry + u * 90, 4, 4, '#8a4a34'); });
    // a equipe na borda: um agachado com o controle nas duas mãos, olhando para baixo; outro de pé com a lanterna
    const s = 3.1, gx = 290, ctl = { x: gx + 90, y: borda.y - 150 }, mexe = Math.sin(t * 4) * 3;
    operario(tags, a, gx, borda.y, s, { dir: 1, pose: 'agacha', tronco: 0.35, mF: { x: ctl.x + 10, y: ctl.y + mexe }, mT: { x: ctl.x - 10, y: ctl.y + 4 }, incl: 0.4 }, t);
    ferramenta('controle', ctl, 0.2, 3.2);
    const lx = 110, lm = { x: lx + 84, y: borda.y - 300 };
    operario(tags, b, lx, borda.y, s, { dir: 1, mF: lm, incl: 0.3 }, t);
    const lp = ferramenta('lanterna', lm, ang * 0.8, 3.2);
    ctx.save(); ctx.globalAlpha = 0.14; pol(ctx, [[lp.x, lp.y - 6], [lp.x, lp.y + 6], [rx + 60, ry + 80], [rx - 40, ry - 60]], '#fff6c8'); ctx.restore();
    return () => { soltarTags(tags, faixa(k, 0.02, 0.12)); selo('O ROBÔ DESCE PRIMEIRO', 160, COR.agua, 38); texto(`${Math.round(lerp(0, 38, desce))} m`, rx + 120, ry - 80, 34, '#ffffff', { maxW: 200 }); };
  };
  // "No fundo, debaixo da areia, apareceu um pedaço de metal antigo": de perto, no fundo; o robô parado sopra a areia
  // com o jato, a areia baixa e a chapa aparece; a luzinha dela é a que piscava lá de cima
  CENAS.crateraFundo = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#0a0508', '#2a120e', '#1a0a08'));
    const chao = 1560; rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#5a2c1e', '#2a120e'));
    pol(ctx, [[0, 0], [260, 0], [140, chao], [0, chao]], '#1e0c0a'); pol(ctx, [[W, 0], [W - 220, 0], [W - 120, chao], [W, chao]], '#1e0c0a');
    const sopra = faixa(k, 0.15, 0.85), pisca = Math.max(0, Math.sin(t * 2.2)) ** 4;
    const px = 640, py = chao + 120;
    // o farol do robô ilumina a areia
    ctx.save(); ctx.globalAlpha = 0.25; pol(ctx, [[330, chao + 20], [330, chao + 60], [px + 300, py + 160], [px - 160, py + 200]], '#fff6c8'); ctx.restore();
    metalPlaca(px, py, 1.9, 1 - suave(sopra), t, pisca * (0.3 + 0.7 * sopra));
    rob(230, chao + 150, 1.3, 1, { trabalhando: sopra > 0 && sopra < 1 }, t);
    if (sopra > 0 && sopra < 1) particulas(60, (i, a, b, c) => {   // a areia voando para longe do jato
      const u = (t * 1.1 + a) % 1; ctx.globalAlpha = (1 - u) * 0.9;
      el(ctx, px - 160 + u * 520 + (b - 0.5) * 120, py - 20 - u * (220 + c * 260) + u * u * 260, 5 + c * 6, 4 + c * 5, i % 3 ? '#9a5a3a' : '#c47a50');
    });
    return () => { selo(sopra > 0.6 ? 'METAL ANTIGO' : 'DEBAIXO DA AREIA', 160, sopra > 0.6 ? '#c8d2e0' : COR.ouro, 38); if (sopra > 0.8) texto('NÃO É DA COLÔNIA', W / 2, 250, 32, '#ffffff', { maxW: W - 120 }); };
  };
  // "cheio de riscos que ninguém entende": de volta na borda, a equipe olha o tablet (as duas mãos nele) e a imagem da
  // câmera do robô abre grande: a chapa de perto, os riscos sendo apontados um por um, com pontos de interrogação
  CENAS.crateraMetal = (t, k) => {
    const tags = [], [a, b, c] = equipe(['ciencia', 'robotica'], 3, 0);
    noiteCratera();
    const chao = 1880; rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#7a3a26', '#3a1a10'));
    // a tela da câmera do robô
    const abre = saida(faixa(k, 0.05, 0.25)), pisca = Math.max(0, Math.sin(t * 2.2)) ** 4;
    ctx.save(); ctx.globalAlpha = abre;
    ar(ctx, 90, 330, 900, 640, 24, '#0e1420'); ar(ctx, 110, 350, 860, 600, 16, '#1a1410');
    ctx.save(); ctx.beginPath(); ctx.roundRect(110, 350, 860, 600, 16); ctx.clip();
    metalPlaca(540, 660, 3.2, 0, t, pisca);
    for (let y = 350; y < 950; y += 6) { ctx.globalAlpha = abre * 0.08; rt(ctx, 110, y, 860, 2, '#9fd8ff'); }
    ctx.globalAlpha = abre;
    const n = Math.floor(faixa(k, 0.3, 0.9) * 4);   // os riscos apontados, um por um
    for (let i = 0; i < n; i++) { const x = 300 + i * 120, y = 600 + (i % 2) * 40; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.stroke(); texto('?', x + 34, y - 44, 34, '#ffd27a', { contorno: false }); }
    ctx.restore();
    rt(ctx, 130, 370, 16, 16, Math.floor(t * 2) % 2 ? '#e04f5f' : '#5a1a20'); texto('FOTO DA PLACA', 290, 378, 24, '#9fd8ff', { contorno: false });
    ctx.restore();
    // a equipe na borda olhando o tablet, debruçada sobre ele
    const s = 2.7, tab = { x: 545, y: chao - 230 };
    operario(tags, a, 440, chao, s, { dir: 1, mF: { x: tab.x - 30, y: tab.y + 6 }, mT: { x: tab.x - 46, y: tab.y + 12 }, incl: 0.4 }, t);
    ferramenta('tablet', tab, 0, 4.2, { tela: '#4a5466', linhas: true });
    operario(tags, b, 690, chao, s, { dir: -1, incl: 0.45, maoF: { x: 26, y: -78 } }, t);
    operario(tags, c, 220, chao, s, { dir: 1, incl: 0.2, maoF: { x: 10, y: -116 } }, t);   // coçando o capacete
    return () => { soltarTags(tags, faixa(k, 0.02, 0.12)); selo('RISCOS QUE NINGUÉM ENTENDE', 160, '#ffd27a', 36); };
  };

  // ------------------------------------------------------------------ ep. 21 · GERADOR A GELO: TESTE E INAUGURAÇÃO
  // fachada do gerador (mesmas cores do tanque e dos cilindros do ep. 20): tanque branco com faixa azul, canos, painel
  const fachadaGerador = (cx, base, s = 1) => {
    ar(ctx, cx - 300 * s, base - 30 * s, 600 * s, 40 * s, 10, '#8e96a6');
    ar(ctx, cx - 230 * s, base - 470 * s, 460 * s, 440 * s, 24 * s, '#e8ebf1'); rt(ctx, cx - 230 * s, base - 300 * s, 460 * s, 34 * s, '#3f8efc');
    for (let i = 1; i < 4; i++) rt(ctx, cx - 230 * s, base - 470 * s + i * 110 * s, 460 * s, 5 * s, '#c9ced8');
  };
  // "Falta só o teste de vazamento: espuma de sabão em cada junta": um colono ajoelhado passa o pincel de espuma na
  // junta baixa, o outro na escadinha borrifa a junta de cima; a espuma fica parada (sem bolha crescendo) e cada junta
  // ganha um visto verde. Uma junta solta uma bolhinha: ele aperta a porca com a chave e a bolha some
  CENAS.geloSabao = (t, k) => {
    const tags = [], [a, b] = equipe(['engenharia', 'energia'], 2, 5), s = 2.7;
    salaNova({ parede: '#d9dee8', parede2: '#9aa3b4', faixa: '#3f8efc', piso: '#7d8597' });
    const base = CHAO - 20, cano = 760;   // cano horizontal com 4 juntas (flanges)
    rt(ctx, 60, cano - 26, W - 120, 52, '#c3c9d4'); rt(ctx, 60, cano - 26, W - 120, 10, '#e8ebf1');
    rt(ctx, 900, cano, 52, base - cano, '#c3c9d4');   // desce até o chão
    const juntas = [[240, cano], [470, cano], [700, cano], [926, base - 260]];
    const vez = faixa(k, 0.05, 0.92) * juntas.length, atual = Math.min(juntas.length - 1, Math.floor(vez));
    juntas.forEach(([x, y], i) => {
      const vert = i === 3; ar(ctx, vert ? x - 46 : x - 16, vert ? y - 16 : y - 46, vert ? 92 : 32, vert ? 32 : 92, 6, '#8e96a6');
      for (const d of [-1, 1]) el(ctx, vert ? x + d * 34 : x, vert ? y : y + d * 34, 6, 6, '#5d6575');
      const q = clamp(vez - i);   // espuma: aparece e fica
      if (q > 0) particulas(16, (j, u, v, w) => { ctx.globalAlpha = 0.9 * Math.min(1, q * 3); el(ctx, x + (u - 0.5) * 70, y + (v - 0.5) * 70, 7 + w * 9, 7 + w * 9, j % 4 ? '#f4f8ff' : '#cfe6ff'); });
      ctx.globalAlpha = 1;
      if (i === 1 && q > 0.2 && q < 0.75) {   // a bolha do vazamento cresce... até apertarem a porca
        const r = 12 + (q - 0.2) * 90; ctx.strokeStyle = 'rgba(200,235,255,0.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 20, y - 40 - r, r, 0, Math.PI * 2); ctx.stroke();
      }
      if (q >= 1 || (i === atual && q > 0.85)) { el(ctx, x, (vert ? y : y - 90), 22, 22, COR.ok); ln(ctx, x - 10, (vert ? y : y - 90), x - 2, (vert ? y : y - 90) + 8, 5, '#ffffff'); ln(ctx, x - 2, (vert ? y : y - 90) + 8, x + 12, (vert ? y : y - 90) - 8, 5, '#ffffff'); }
    });
    // quem trabalha vai de junta em junta: juntas de cima (no cano) = na escadinha com o borrifador; a de baixo = ajoelhado
    const [jx, jy] = juntas[atual], aperta = atual === 1 && clamp(vez - 1) > 0.5 && clamp(vez - 1) < 0.8;
    if (atual < 3) {
      const ex = jx - 160, pe = base - 170;
      pol(ctx, [[ex - 50, base], [ex - 20, pe], [ex + 50, pe], [ex + 70, base]], '#e8a92c'); rt(ctx, ex - 30, pe, 90, 12, '#c98a1c');
      const m = { x: jx - 52, y: jy + 26 };
      operario(tags, a, ex, pe, s, { dir: 1, tronco: 0.12, mF: m, mT: aperta ? { x: jx - 20, y: jy + 6 } : { x: jx - 70, y: jy + 50 }, incl: 0.1 }, t);
      if (aperta) { ctx.save(); ctx.translate(jx - 20, jy + 6); ctx.rotate(Math.sin(t * 8) * 0.4); ar(ctx, -6, -4, 60, 10, 4, '#aeb4c0'); ctx.restore(); }
      else { ar(ctx, m.x - 16, m.y - 30, 30, 44, 8, '#3fa7e6'); ar(ctx, m.x - 6, m.y - 44, 12, 16, 3, '#ffffff'); if (Math.floor(t * 3) % 2) particulas(8, (j, u, v) => { ctx.globalAlpha = 0.7; el(ctx, m.x + 20 + u * 50, m.y - 40 + (v - 0.5) * 40, 5, 5, '#f4f8ff'); }); }
      ctx.globalAlpha = 1;
      operario(tags, b, 760, base, s, { dir: -1, maoF: { x: 30, y: -70 } }, t);   // o outro segura o balde de espuma
      ar(ctx, 690, base - 190, 70, 70, 10, '#e8742a'); el(ctx, 725, base - 190, 35, 10, '#f4f8ff');
    } else {
      const ax = jx - 150, m = { x: jx - 46, y: jy + 10 };   // ajoelhado na junta de baixo, pincel na mão
      operario(tags, b, ax, base, s, { dir: 1, pose: 'ajoelha', tronco: 0.35, mF: m, mT: { x: jx - 60, y: jy + 40 }, incl: 0.3 }, t);
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(-0.4 + Math.sin(t * 6) * 0.3); ar(ctx, -4, -4, 50, 8, 3, '#8a5a30'); ar(ctx, 44, -10, 22, 20, 4, '#f4f8ff'); ctx.restore();
      operario(tags, a, 330, base, s, { dir: 1, maoF: { x: 24, y: -104 } }, t);   // joinha
    }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(vez >= juntas.length - 0.1 ? 'SEM VAZAMENTO' : 'ESPUMA EM CADA JUNTA', 160, vez >= juntas.length - 0.1 ? COR.ok : COR.ouro, 38); texto(`${Math.min(juntas.length, Math.floor(vez + 0.15))} / ${juntas.length} JUNTAS`, W / 2, 1740, 34, '#ffffff', { maxW: W - 120 }); };
  };
  // "Doutora Lia liga a corrente. Na água, sobem bolhas dos dois lados: de um, oxigênio; do outro, hidrogênio!": a Lia
  // puxa a chave grande com as duas mãos (corpo para trás); no tubo em U de vidro, as bolhas sobem nos dois braços e o
  // gás vai empurrando a água para baixo; o lado do hidrogênio enche o dobro do lado do oxigênio
  CENAS.geloBolhas = (t, k) => {
    const tags = [], s = 3.2, lia = { nome: 'Doutora Lia', seed: 7 };
    rt(ctx, 0, 0, W, H, grad(0, H, '#1c2232', '#12161f'));
    for (let x = 0; x < W; x += 270) { ar(ctx, x + 10, 90, 250, 1700, 22, 'rgba(255,255,255,0.03)'); parafuso(x + 30, 110, 4); parafuso(x + 240, 110, 4); }
    equipSala(t, true, [[50, 330]]);
    rt(ctx, 0, 1860, W, H - 1860, grad(1860, H, '#3a4254', '#1a1e28')); rt(ctx, 0, 1860, W, 6, 'rgba(255,255,255,0.25)');
    const liga = suave(faixa(k, 0.08, 0.2)), gas = faixa(k, 0.22, 0.95);
    // a chave na parede, à esquerda; a Lia puxa a alavanca de cima para baixo
    const cx = 190, cy = 1500; ar(ctx, cx - 70, cy - 150, 140, 220, 14, '#3a3f4b'); listras(cx - 70, cy + 70, 140, 14); ar(ctx, cx - 54, cy + 100, 108, 46, 6, '#0e1420'); texto(liga > 0.5 ? '12 V' : '0 V', cx, cy + 123, 22, liga > 0.5 ? '#4ed37a' : '#5d6575', { contorno: false }); rt(ctx, cx - 50, cy - 130, 100, 30, liga > 0.5 ? COR.ok : '#e04f5f');
    const angA = lerp(-1.1, 1.0, liga), ponta = { x: cx + Math.cos(angA) * 120, y: cy + Math.sin(angA) * 120 };
    ln(ctx, cx, cy, ponta.x, ponta.y, 14, '#c3c9d4'); el(ctx, ponta.x, ponta.y, 22, 22, '#e04f5f'); el(ctx, cx, cy, 16, 16, '#5d6575');
    operario(tags, lia, 420, 1860, s, { ...LIA, capacete: false, dir: -1, tronco: liga < 1 ? -0.15 : 0, mF: { x: ponta.x + 10, y: ponta.y - 6 }, mT: { x: ponta.x + 22, y: ponta.y + 8 }, incl: -0.1 }, t);
    // o tubo em U: dois braços de vidro, eletrodos embaixo, fio vindo da chave
    const bx1 = 620, bx2 = 900, topo = 440, fundo = 1500, lw = 110;
    ctx.strokeStyle = liga > 0.5 ? '#ffd27a' : '#5d6575'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx + 70, cy - 100); ctx.lineTo(cx + 70, 1560); ctx.lineTo(bx2, 1560); ctx.lineTo(bx2, 1500); ctx.stroke();
    luz(760, 960, 520, 'rgba(90,160,255,1)', 0.18 + liga * 0.2);
    ar(ctx, 500, fundo + 10, 520, 40, 10, '#3a3f4b'); rt(ctx, 500, fundo + 10, 520, 8, '#5d6575'); ln(ctx, 1010, fundo + 10, 1010, topo + 80, 12, '#7d8597');   // suporte
    for (const [xx, yy] of [[620, 700], [900, 700], [620, 1180], [900, 1180]]) { rt(ctx, xx - 70, yy - 10, 60, 20, '#9aa2b2'); ln(ctx, 1010, yy, xx + 60, yy, 6, '#7d8597'); parafuso(xx - 60, yy, 5); }
    const nivel1 = topo + 60 + gas * 360, nivel2 = topo + 60 + gas * 720;   // gás de cima para baixo: H₂ = o dobro
    for (const [x, nv, rot, cor] of [[bx1, nivel1, 'O₂', '#7fdcff'], [bx2, nivel2, 'H₂', '#ffd27a']]) {
      ar(ctx, x - lw / 2, topo, lw, fundo - topo, 40, 'rgba(200,230,255,0.18)');
      rt(ctx, x - lw / 2 + 8, nv, lw - 16, fundo - nv - 20, '#3f8fd8');
      rt(ctx, x - lw / 2 + 8, topo + 30, lw - 16, nv - topo - 30, mistCor('#1c2232', cor, 0.25));
      rt(ctx, x - 10, fundo - 150, 20, 130, '#5d6575');   // eletrodo
      if (liga > 0.5) particulas(18, (i, u, v, w) => { const q = (t * (0.5 + w * 0.6) + u) % 1, y = lerp(fundo - 150, nv, q); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + (v - 0.5) * 60 + Math.sin(t * 5 + i) * 5, y, 5 + w * 7, 0, Math.PI * 2); ctx.stroke(); });
      ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x - lw / 2, topo, lw, fundo - topo, 40); ctx.stroke();
      for (let y = topo + 80; y < fundo - 60; y += 60) ln(ctx, x + lw / 2 - 22, y, x + lw / 2 - 6, y, 3, 'rgba(255,255,255,0.5)');
      ln(ctx, x - lw / 2 + 10, nv, x + lw / 2 - 10, nv, 4, 'rgba(220,240,255,0.9)');
      rt(ctx, x - lw / 2 + 14, topo + 30, 10, fundo - topo - 80, 'rgba(255,255,255,0.18)');
      ln(ctx, x, fundo - 20, x, fundo + 60, 5, x === bx1 ? '#e04f5f' : '#2b2f3a');
      if (gas > 0.15) texto(rot, x, topo - 50, 54, cor);
    }
    rt(ctx, bx1 - lw / 2 + 8, fundo - 40, bx2 - bx1 + lw - 16, 40, '#3f8fd8');
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(liga > 0.5 ? 'CORRENTE LIGADA' : 'A CHAVE GERAL', 160, liga > 0.5 ? COR.ok : COR.ouro, 38); if (gas > 0.5) texto('HIDROGÊNIO: O DOBRO', 760, 280, 30, '#ffd27a', { maxW: 560 }); };
  };
  // "Gerador ligado! Cada pedra de gelo agora vira ar para a colônia.": de fora, ao entardecer; um colono agachado põe
  // a pedra de gelo (as duas mãos) na boca do funil; o tanque acende, o ar corre pelo cano até o módulo, e a equipe
  // em volta comemora (braço para cima), cada um com o seu crachá
  CENAS.geloLigado = (t, k) => {
    const tags = [], eq = equipe(['engenharia', 'energia'], 4, 9), s = 2.5;
    ceuMarte(1100, ['#3a2a4a', '#c0684a', '#f4b07a']); el(ctx, 880, 820, 54, 54, '#ffe2b0'); luz(880, 820, 380, 'rgba(255,190,120,0.6)'); morros(1040, '#a8583e', 70, 6); horizonteColonia(1080, t); morros(1090, '#8e4a36', 30, 2); rt(ctx, 0, 1100, W, H, grad(1100, H, '#b8603c', '#5a2a1c'));
    chaoMarte(1100, 7);
    const cx = 560, base = 1300, poe = faixa(k, 0.05, 0.35), liga = suave(faixa(k, 0.35, 0.45)), festa = faixa(k, 0.5, 1);
    sombra(cx + 40, base + 4, 330, 0.35);
    fachadaGerador(cx, base, 1);
    for (const yy of [base - 440, base - 60]) for (let xx = cx - 210; xx <= cx + 210; xx += 60) parafuso(xx, yy, 5);
    ctx.fillStyle = '#dfe3ea'; ctx.beginPath(); ctx.ellipse(cx, base - 470, 230, 40, 0, Math.PI, 0); ctx.fill();
    ar(ctx, cx + 60, base - 230, 140, 90, 8, '#2a3140'); for (let i = 0; i < 4; i++) el(ctx, cx + 85 + i * 30, base - 200, 7, 7, liga > 0 && (Math.floor(t * 3) + i) % 4 ? '#4ed37a' : '#1b3a2a'); ar(ctx, cx + 76, base - 178, 108, 26, 4, '#0f2b44');
    ln(ctx, cx + 150, base - 470, cx + 150, base - 600, 22, '#9aa2b2');   // a chaminé do hidrogênio (H₂ vai embora pelo alto)
    if (liga > 0) particulas(16, (i, a2, b2, c2) => { const u = (t * 0.5 + a2) % 1; ctx.globalAlpha = (1 - u) * 0.45 * liga; el(ctx, cx + 150 + Math.sin(t + i) * 20 + u * 60, base - 610 - u * 260, 20 + u * 40, 16 + u * 30, '#f4f6fa'); });
    ctx.globalAlpha = 1;
    // o funil de gelo do lado esquerdo do tanque
    pol(ctx, [[cx - 330, base - 420], [cx - 210, base - 420], [cx - 240, base - 300], [cx - 300, base - 300]], '#9aa2b2');
    if (liga > 0) { luz(cx, base - 250, 420, 'rgba(120,220,255,1)', liga * (0.5 + Math.sin(t * 3) * 0.1)); rt(ctx, cx - 230, base - 300, 460, 34, mistCor('#3f8efc', '#bff4ff', liga)); }
    // o cano até o módulo, à direita, com o ar correndo
    ln(ctx, cx + 230, base - 120, 1080, base - 120, 22, '#9fd4ff');
    if (liga > 0) for (let j = 0; j < 6; j++) el(ctx, cx + 240 + (((t * 0.4 + j / 6) % 1) * (1080 - cx - 240)), base - 120, 9, 9, '#ffffff');
    // a pedra de gelo: nas mãos de quem põe, depois cai no funil
    const [p0, ...resto] = eq;
    const gx = cx - 420, gy = base - 150;   // em pé no caixote, colado no funil
    ar(ctx, gx - 80, gy, 160, 150, 8, '#8a5a30'); ln(ctx, gx - 80, gy + 75, gx + 80, gy + 75, 4, '#6a4020');
    const sobeP = suave(poe), pedraX = lerp(gx + 40, cx - 270, sobeP), pedraY = lerp(gy - 150, base - 450, sobeP) - Math.sin(sobeP * Math.PI) * 40;
    if (poe < 1) {
      operario(tags, p0, gx, gy, s, { dir: 1, tronco: 0.1, mF: { x: pedraX - 34, y: pedraY + 10 }, mT: { x: pedraX - 40, y: pedraY + 30 }, incl: -0.3 }, t);
      ar(ctx, pedraX - 40, pedraY - 40, 80, 80, 16, 'rgba(225,246,255,0.95)'); ar(ctx, pedraX - 28, pedraY - 30, 30, 16, 5, '#ffffff');
    } else operario(tags, p0, gx, gy, s, { dir: 1, maoF: { x: 0, y: -122 - Math.abs(Math.sin(t * 6)) * 8 }, boca: 'riso' }, t);
    resto.forEach((p, i) => {   // a equipe em volta: olhando o tanque, depois comemorando
      const x = 330 + i * 260, y = 1880 - (i % 2) * 30, sobe = festa > 0.05 + i * 0.1;
      operario(tags, p, x, y, s, { dir: x < cx ? 1 : -1, maoF: sobe ? { x: 0, y: -122 - Math.abs(Math.sin(t * 7 + i)) * 10 } : { x: 6, y: -50 }, boca: sobe ? 'riso' : 'sorri', incl: sobe ? 0 : -0.2 }, t);
    });
    poeiraNoAr(t, 30, '#ffd8a8');
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(liga > 0.5 ? 'GERADOR LIGADO!' : 'A PRIMEIRA PEDRA', 160, liga > 0.5 ? COR.ok : COR.ouro, 40); if (liga > 0.5) texto('GELO → AR', cx, base - 560, 44, '#bff4ff'); };
  };

  // ------------------------------------------------------------------ ep. 21 · ACABAMENTO (dono: "quero mais refino, mais detalhes")
  // sombra no chão, pedras com luz e sombra, pegadas, poeira no ar, a colônia no horizonte, parafusos com brilho,
  // faixa de atenção, telas e canos nas salas: o que faz a cena parecer um lugar e não um fundo liso
  const sombra = (x, y, w, a = 0.28) => { ctx.save(); ctx.globalAlpha = a; el(ctx, x, y, w, w * 0.16, '#000'); ctx.restore(); };
  function chaoMarte(y0, sd = 1, pegadas = true) {
    for (let i = 0; i < 9; i++) rt(ctx, 0, y0 + 24 + i * i * 14, W, 3, 'rgba(0,0,0,0.07)');
    particulas(150, (i, a, b, c) => { const y = y0 + 8 + b * b * (H - y0), r = (1.4 + c * 3) * (0.5 + b); ctx.globalAlpha = 0.45; el(ctx, (a * W + sd * 137) % W, y, r * 1.4, r, i % 3 ? '#7a3a22' : '#e0a272'); });
    ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const x = hashN(i, sd) * W, f = hashN(i, sd + 1), y = y0 + 50 + f * (H - y0 - 70), r = (12 + hashN(i, sd + 2) * 30) * (0.5 + f);
      el(ctx, x + r * 0.35, y + r * 0.42, r * 1.15, r * 0.28, 'rgba(0,0,0,0.25)');
      pol(ctx, [[x - r, y + r * 0.4], [x - r * 0.6, y - r * 0.3], [x + r * 0.2, y - r * 0.5], [x + r, y], [x + r * 0.7, y + r * 0.45]], '#8a4a30');
      pol(ctx, [[x - r * 0.6, y - r * 0.3], [x + r * 0.2, y - r * 0.5], [x + r * 0.1, y - r * 0.05], [x - r * 0.5, y]], '#b8703f');
    }
    if (pegadas) for (let i = 0; i < 9; i++) { const y = y0 + 120 + i * 46, x = W * 0.12 + i * 64 + (i % 2) * 26; ar(ctx, x - 11, y - 6, 22, 12, 6, 'rgba(60,25,15,0.28)'); for (let j = 0; j < 3; j++) rt(ctx, x - 7 + j * 6, y - 3, 2, 6, 'rgba(40,15,10,0.25)'); }
  }
  function horizonteColonia(y, t) {
    const c = 'rgba(110,55,42,0.55)'; ctx.fillStyle = c;
    for (const [x, r] of [[140, 58], [250, 38], [830, 66], [950, 42]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); ctx.fill(); }
    rt(ctx, 520, y - 56, 110, 56, c); rt(ctx, 640, y - 30, 60, 30, c); ln(ctx, 730, y, 730, y - 150, 4, c); ln(ctx, 712, y - 120, 748, y - 120, 3, c);
    el(ctx, 730, y - 156, 6, 6, Math.floor(t * 1.4) % 2 ? '#ff5a4a' : '#5a2a20');
    for (const [x, yy] of [[130, 20], [840, 24], [560, 30], [600, 30]]) el(ctx, x, y - yy, 3, 3, '#ffe6a0');
  }
  function poeiraNoAr(t, n = 40, cor = '#f0c090', ymax = H) { particulas(n, (i, a, b, c) => { const x = ((a * W + t * (18 + c * 40)) % (W + 40)) - 20; ctx.globalAlpha = 0.1 + c * 0.2; el(ctx, x, b * ymax + Math.sin(t + i) * 10, 1.5 + c * 2.5, 1.5 + c * 2.5, cor); }); ctx.globalAlpha = 1; }
  const parafuso = (x, y, r = 6) => { el(ctx, x, y, r, r, '#5d6575'); el(ctx, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.4, 'rgba(255,255,255,0.7)'); };
  function listras(x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); rt(ctx, x, y, w, h, '#f2c230'); for (let i = -h; i < w; i += 28) pol(ctx, [[x + i, y + h], [x + i + 14, y + h], [x + i + 14 + h, y], [x + i + h, y]], '#1b1530'); ctx.restore(); }
  function equipSala(t, escuro = false, telas = [[50, 330], [860, 360]]) {   // canos no alto, telas com dados, extintor, tomadas: a sala técnica do gerador
    const a = escuro ? 0.55 : 1;
    ctx.save(); ctx.globalAlpha = a;
    ln(ctx, 0, 230, W, 230, 18, '#b9bfcc'); ln(ctx, 0, 230, W, 230, 4, 'rgba(255,255,255,0.6)'); ln(ctx, 0, 262, W, 262, 10, '#8e96a6');
    for (let x = 90; x < W; x += 240) { rt(ctx, x, 214, 22, 60, '#7d8597'); parafuso(x + 11, 232, 4); }
    for (const [x, y] of telas) {
      ar(ctx, x, y, 170, 120, 12, '#2a3140'); ar(ctx, x + 10, y + 10, 150, 78, 6, '#0f2b44');
      ctx.strokeStyle = '#7fdcff'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 30; i++) ctx.lineTo(x + 16 + i * 4.6, y + 60 - Math.abs(Math.sin(i * 0.7 + t * 2 + x)) * 30); ctx.stroke();
      for (let i = 0; i < 3; i++) el(ctx, x + 26 + i * 22, y + 104, 5, 5, ['#4ed37a', '#ffc83d', '#4ed37a'][i]);
    }
    ctx.restore();
  }
  // ------------------------------------------------------------------ ep. 21 · GERADOR A GELO: ESTEIRA E CASCA (85→95%)
  // "Falta a esteira que traz o gelo do Extrator até o funil: rolo por rolo, aparafusado no chão": a armação já está
  // no chão; um colono traz cada rolo nas duas mãos e agacha para encaixar; o outro, de joelhos, aperta o pé da
  // armação com a chave. No fim a lona corre por cima e a primeira fila de gelo passa
  CENAS.geloEsteira = (t, k) => {
    const tags = [], [a, b] = equipe(['engenharia', 'robotica'], 2, 14), s = 2.7;
    ceuMarte(760, ['#c9825c', '#eeb488', '#f8d6ae']); el(ctx, 820, 300, 40, 40, '#fff1d6'); luz(820, 300, 300, 'rgba(255,220,170,0.6)'); morros(700, '#d08a62', 50, 3); horizonteColonia(722, t); morros(735, '#c07048', 40, 8); rt(ctx, 0, 760, W, H, grad(760, H, '#b8603c', '#6a2f1e'));
    chaoMarte(760, 3);
    // o Extrator à esquerda (torre) e o funil do gerador à direita, os dois ao longe
    rt(ctx, 40, 420, 90, 380, '#c3c9d4'); rt(ctx, 40, 420, 18, 380, '#e8ebf1'); rt(ctx, 112, 420, 18, 380, '#9aa2b2'); pol(ctx, [[20, 420], [150, 420], [85, 340]], '#e8742a');
    for (let y = 440; y < 790; y += 30) ln(ctx, 136, y, 156, y, 3, '#7d8597'); ln(ctx, 136, 430, 136, 800, 3, '#7d8597'); ln(ctx, 156, 430, 156, 800, 3, '#7d8597');
    el(ctx, 85, 330, 8, 8, Math.floor(t * 2) % 2 ? '#ff5a4a' : '#5a2a20'); listras(40, 760, 90, 24); sombra(100, 802, 90);
    pol(ctx, [[900, 600], [1040, 600], [1010, 720], [930, 720]], '#9aa2b2'); pol(ctx, [[900, 600], [930, 600], [945, 720], [930, 720]], '#c3c9d4'); listras(904, 596, 132, 16);
    ar(ctx, 920, 720, 140, 80, 10, '#e8ebf1'); rt(ctx, 920, 750, 140, 14, '#3f8efc'); sombra(990, 802, 100);
    const y0 = 880, x0 = 150, x1 = 960, n = 9, passo = (x1 - x0) / (n - 1);
    rt(ctx, x0 - 20, y0 + 118, x1 - x0 + 60, 16, 'rgba(0,0,0,0.18)');
    ln(ctx, x0, y0 - 20, x1, y0 - 20, 10, '#8e96a6'); ln(ctx, x0, y0 + 20, x1, y0 + 20, 10, '#8e96a6'); ln(ctx, x0, y0 + 16, x1, y0 + 16, 3, 'rgba(255,255,255,0.5)');
    for (let i = 0; i < n; i++) { const x = x0 + i * passo; ln(ctx, x, y0 + 20, x - 10, y0 + 120, 8, '#8e96a6'); if (i < n - 1) ln(ctx, x - 4, y0 + 60, x + passo - 8, y0 + 110, 3, '#7d8597'); ar(ctx, x - 28, y0 + 116, 36, 12, 4, '#5d6575'); parafuso(x - 18, y0 + 122, 3); parafuso(x, y0 + 122, 3); }
    ar(ctx, 30, 1320, 110, 60, 8, '#e04f5f'); rt(ctx, 30, 1338, 110, 6, '#a8323e'); ln(ctx, 60, 1320, 70, 1300, 5, '#3a3f4b'); ln(ctx, 70, 1300, 100, 1300, 5, '#3a3f4b'); ln(ctx, 100, 1300, 110, 1320, 5, '#3a3f4b'); sombra(85, 1382, 70);
    el(ctx, 980, 1280, 46, 46, '#2b2f3a'); el(ctx, 980, 1280, 30, 30, '#3a3f4b'); el(ctx, 980, 1280, 8, 8, '#8e96a6'); sombra(980, 1328, 60);   // rolo da lona esperando
    const rolos = faixa(k, 0.05, 0.8) * n, lona = faixa(k, 0.8, 0.9), gelo = faixa(k, 0.88, 1);
    for (let i = 0; i < Math.floor(rolos); i++) { const x = x0 + i * passo, g = gelo > 0 ? t * 6 : 0; el(ctx, x, y0, 22, 22, '#8e96a6'); el(ctx, x - 2, y0 - 2, 18, 18, '#dfe4ec'); ln(ctx, x, y0, x + Math.cos(g) * 16, y0 + Math.sin(g) * 16, 3, '#9aa2b2'); el(ctx, x, y0, 6, 6, '#5d6575'); }
    if (lona > 0) { const lw = (x1 - x0 + 44) * lona; ar(ctx, x0 - 22, y0 - 24, lw, 14, 7, '#2b2f3a'); for (let x = x0 - 10 + ((gelo > 0 ? t * 60 : 0) % 26); x < x0 - 22 + lw - 8; x += 26) rt(ctx, x, y0 - 22, 3, 10, '#4a505e'); }
    if (gelo > 0) for (let j = 0; j < 5; j++) { const x = x0 + (((t * 0.25 + j / 5) % 1) * (x1 - x0)); ar(ctx, x - 26, y0 - 76, 52, 52, 10, 'rgba(225,246,255,0.95)'); }
    if (rolos < n) {
      const i = Math.floor(rolos), f = rolos - i, x = x0 + i * passo;
      // quem traz o rolo: anda da pilha (esquerda, embaixo) até o lugar e agacha para encaixar
      const pilha = { x: 120, y: 1180 }, vem = suave(clamp(f / 0.6)), encaixa = f > 0.6;
      const rx = lerp(pilha.x + 120, x, vem), ry = lerp(pilha.y - 160, y0, vem);
      for (let j = 0; j < 4; j++) el(ctx, pilha.x + j * 18, pilha.y - j * 4, 22, 22, '#c3c9d4');
      operario(tags, a, rx - 120, y0 + 200, s, { dir: 1, pose: encaixa ? 'agacha' : undefined, anda: encaixa ? 0 : t * 6, tronco: encaixa ? 0.3 : 0.1, mF: { x: rx - 18, y: ry + 6 }, mT: { x: rx - 30, y: ry + 14 }, incl: 0.2 }, t);
      el(ctx, rx, ry, 22, 22, '#e8ebf1'); el(ctx, rx, ry, 8, 8, '#5d6575');
      // quem aperta: de joelhos no pé anterior, chave girando
      const px = x0 + Math.max(0, i - 1) * passo - 10, py = y0 + 110, m = { x: px - 40, y: py - 10 };
      operario(tags, b, Math.max(110, px - 190), y0 + 260, s, { dir: 1, pose: 'ajoelha', tronco: 0.4, mF: m, mT: { x: px - 70, y: py + 10 }, incl: 0.35 }, t);
      ferramenta('chave', m, 0.3 + Math.sin(t * 5) * 0.5, 2.4);
    } else {
      operario(tags, a, 300, 1200, s, { dir: 1, maoF: { x: 24, y: -104 } }, t);
      operario(tags, b, 700, 1200, s, { dir: -1, maoF: { x: 30, y: -66 } }, t);
    }
    poeiraNoAr(t, 36);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(gelo > 0 ? 'O GELO JÁ CORRE' : 'ESTEIRA DO GELO', 160, gelo > 0 ? '#bfeaff' : COR.ouro, 38); texto(`ROLOS ${Math.min(n, Math.floor(rolos))} / ${n}`, W / 2, 1640, 34, '#ffffff', { maxW: W - 120 }); };
  };
  // "Depois, a casca: placas brancas presas uma a uma, para o frio de fora não congelar a água de dentro": o tanque
  // cinza (só a espuma amarela por fora); um colono encosta cada placa com as duas mãos e segura; o outro, na
  // escadinha, crava os quatro parafusos com a parafusadeira (faísca curta em cada um)
  CENAS.geloCasca = (t, k) => {
    const tags = [], [a, b] = equipe(['engenharia', 'energia'], 2, 17), s = 2.7;
    ceuMarte(1150, ['#d08a5e', '#f0b98a', '#f9dcb4']); el(ctx, 180, 380, 38, 38, '#fff1d6'); luz(180, 380, 280, 'rgba(255,220,170,0.6)'); morros(1080, '#d08a62', 50, 2); horizonteColonia(1110, t); morros(1120, '#c07048', 40, 9); rt(ctx, 0, 1150, W, H, grad(1150, H, '#b8603c', '#6a2f1e'));
    chaoMarte(1150, 5, false);
    const cx = 600, base = 1180, L = 440, A = 560;   // parede do tanque, de frente
    sombra(cx + 30, base + 6, L * 0.65, 0.35);
    ctx.fillStyle = '#dfe3ea'; ctx.beginPath(); ctx.ellipse(cx, base - A, L / 2, 46, 0, Math.PI, 0); ctx.fill(); el(ctx, cx, base - A - 40, 30, 14, '#9aa2b2'); ln(ctx, cx, base - A - 54, cx, base - A - 110, 8, '#9aa2b2'); el(ctx, cx, base - A - 114, 10, 10, Math.floor(t * 1.5) % 2 ? '#4ed37a' : '#1b5a3a');
    ln(ctx, cx + L / 2, base - 120, W, base - 120, 20, '#9fd4ff'); ln(ctx, cx + L / 2, base - 126, W, base - 126, 4, 'rgba(255,255,255,0.6)'); ar(ctx, cx + L / 2 - 6, base - 146, 30, 52, 6, '#8e96a6');
    ar(ctx, cx - L / 2, base - A, L, A, 16, '#e0b232');   // espuma amarela por baixo
    for (let i = 0; i < 14; i++) el(ctx, cx - L / 2 + 30 + (i * 67) % (L - 40), base - A + 40 + ((i * 131) % (A - 60)), 18, 12, '#c9971a');
    const cols = 2, lins = 3, total = cols * lins, vez = faixa(k, 0.05, 0.92) * total, pw = L / cols, ph = A / lins;
    for (let i = 0; i < Math.min(total, Math.ceil(vez)); i++) {
      const c = i % cols, l = lins - 1 - Math.floor(i / cols), q = clamp(vez - i);
      const x = cx - L / 2 + c * pw, y = base - A + l * ph, chega = suave(clamp(q / 0.35));
      const px0 = x + 4 + (1 - chega) * 80, pg = ctx.createLinearGradient(px0, 0, px0 + pw, 0); pg.addColorStop(0, '#f6f8fb'); pg.addColorStop(1, '#d6dbe3');
      ar(ctx, px0, y + 4, pw - 8, ph - 8, 10, pg); rt(ctx, px0, y + 4, pw - 8, 6, 'rgba(255,255,255,0.9)'); rt(ctx, px0, y + ph - 18, pw - 8, 8, '#c9ced8');
      if (l === 1) { rt(ctx, px0, y + ph / 2 - 16, pw - 8, 32, '#3f8efc'); if (c === 0) texto('O₂', px0 + pw / 2, y + ph / 2, 26, '#ffffff', { contorno: false }); }
      if (l === lins - 1 && c === 1) { ar(ctx, px0 + 40, y + 40, 120, 60, 6, '#2a3140'); texto('-63°C', px0 + 100, y + 70, 22, '#7fdcff', { contorno: false }); }
      const parafusos = Math.floor(clamp((q - 0.35) / 0.6) * 4);
      [[18, 18], [pw - 18, 18], [18, ph - 18], [pw - 18, ph - 18]].slice(0, parafusos).forEach(([dx, dy]) => parafuso(x + dx, y + dy, 7));
      if (i === Math.floor(vez) && q < 1) {
        const segura = { x: x + pw / 2 + (1 - chega) * 80, y: y + ph / 2 };
        const baixo = l === lins - 1, alto = l === 0;
        // quem segura: as duas mãos espalmadas na placa; na de baixo, agachado
        operario(tags, a, segura.x - 190, base + (alto ? 0 : 0), s, { dir: 1, pose: baixo ? 'agacha' : undefined, tronco: baixo ? 0.25 : 0.05, mF: { x: segura.x - 40, y: segura.y - 10 }, mT: { x: segura.x - 50, y: segura.y + 20 }, incl: alto ? -0.4 : 0 }, t);
        // quem parafusa: na escadinha do lado direito, a parafusadeira no parafuso da vez
        const alvoP = [[18, 18], [pw - 18, 18], [18, ph - 18], [pw - 18, ph - 18]][Math.min(3, parafusos)];
        const px = x + alvoP[0], py = y + alvoP[1], ex = cx + L / 2 + 150, pe = Math.min(base, py + 300);
        pol(ctx, [[ex - 40, base], [ex - 10, pe], [ex + 50, pe], [ex + 70, base]], '#e8a92c');
        const m = { x: px + 50, y: py + 8 };
        operario(tags, b, ex, pe, s, { dir: -1, tronco: 0.15, mF: m, mT: { x: px + 80, y: py + 30 }, incl: 0.1 }, t);
        const tip = ferramenta('parafusadeira', m, Math.PI, 2.4);
        if (q > 0.35 && Math.floor(t * 6) % 2) particulas(6, (j, u, v) => { ctx.globalAlpha = 0.9; el(ctx, tip.x + (u - 0.5) * 30, tip.y + (v - 0.5) * 30, 3, 3, '#ffd27a'); });
        ctx.globalAlpha = 1;
      }
    }
    poeiraNoAr(t, 30);
    if (vez >= total) { operario(tags, a, 200, 1880, s, { dir: 1, maoF: { x: 24, y: -104 } }, t); operario(tags, b, 900, 1880, s, { dir: -1, maoF: { x: 30, y: -66 } }, t); }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('CASCA CONTRA O FRIO', 160, COR.ouro, 38); texto(`PLACAS ${Math.min(total, Math.floor(vez))} / ${total}`, W / 2, 1760, 34, '#ffffff', { maxW: W - 120 }); };
  };
  // ------------------------------------------------------------------ ep. 21 · VOTAÇÃO: A PEDRA QUE PISCA
  // resultado dos estudos: desde que o robô achou a placa na cratera, a pedra do Laboratório pisca NO MESMO RITMO da
  // luzinha da placa. Tela dividida: em cima a pedra no microscópio, embaixo a placa no fundo da cratera; no meio, os dois
  // traçados se encaixando até ficarem iguais. Depois os botões SIM/NÃO, como nas outras votações
  CENAS.pedraVota = (t, k, cena) => {
    const tC = palavraEm(cena, /^comenta/i) ?? cena.inicio + (cena.fim - cena.inicio) * 0.6;
    const p = batida(t), junta = suave(faixa(k, 0.15, 0.5));
    // em cima: o laboratório
    rt(ctx, 0, 0, W, 900, grad(0, 900, '#283150', '#4a5878')); ar(ctx, 160, 780, 760, 36, 10, '#6b7590');
    pedraBrilho(540, 770, 130, p);
    texto('LABORATÓRIO', 190, 520, 26, '#9fd8ff', { contorno: false });
    // embaixo: a placa no fundo da cratera
    rt(ctx, 0, 1020, W, H - 1020, grad(1020, H, '#2a120e', '#120606'));
    metalPlaca(540, 1660, 2.9, 0, t, batida(t + (1 - junta) * 0.37));
    texto('CRATERA', 160, 1460, 26, '#9fd8ff', { contorno: false });
    // no meio: os dois traçados
    ar(ctx, 40, 900, W - 80, 120, 16, '#0e1420');
    for (const [cor, atraso, dy] of [['#7fffe0', 0, -14], ['#ffd27a', (1 - junta) * 0.37, 14]]) {
      ctx.strokeStyle = cor; ctx.lineWidth = 5; ctx.beginPath();
      for (let x = 60; x < W - 60; x += 6) { const v = batida(t - (W - 60 - x) / 500 + atraso); ctx.lineTo(x, 960 + dy * (1 - junta) - v * 34); }
      ctx.stroke();
    }
    return () => {
      selo(junta > 0.9 ? 'O MESMO RITMO' : 'A PEDRA E A PLACA', 160, junta > 0.9 ? '#7fffe0' : COR.ouro, 38);
      const a = saida(clamp((t - tC + 0.2) / 0.35));
      if (a > 0) {
        texto(((cena || {}).votacao || {}).tela || '', W / 2, 260, 34, '#ffffff', { maxW: W - 100 });
        [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([r, c, l], i) => {
          const liga = Math.floor(t * 2) % 2 === i, s2 = a * (liga ? 1.08 : 1);
          ctx.save(); ctx.translate(W / 2 + l * 215, 400); ctx.scale(s2, s2); ar(ctx, -170, -55, 340, 110, 28, liga ? c : '#140f26'); texto(r, 0, 4, 54, liga ? '#140f26' : c, { contorno: false }); ctx.restore();
        });
      }
      if (t > tC + 2.4) selo('COMENTE + SUA PROFISSÃO', 1880, COR.agua, 34);
    };
  };

  // "A garra do robô pegou a placa e trouxe até a borda, nas mãos da equipe": 1) no fundo, o braço do robô abre a garra,
  // desce e fecha na chapa, que sai da areia; 2) de lado, o robô sobe a parede com a placa pendurada na garra; 3) na
  // borda, um colono ajoelhado recebe a placa com as duas mãos e a levanta; o outro ilumina com a lanterna
  CENAS.crateraPega = (t, k) => {
    const tags = [], [a, b] = equipe(['robotica', 'engenharia'], 2, 0), pisca = Math.max(0, Math.sin(t * 2.2)) ** 4;
    const f1 = faixa(k, 0, 0.36), f2 = faixa(k, 0.36, 0.68), f3 = faixa(k, 0.68, 1);
    const garra = (x, y, abre) => { ln(ctx, x, y, x - 18 - abre * 18, y + 34, 7, '#aeb4c0'); ln(ctx, x, y, x + 18 + abre * 18, y + 34, 7, '#aeb4c0'); el(ctx, x, y, 10, 10, '#5d6575'); };
    if (k < 0.36) {
      rt(ctx, 0, 0, W, H, grad(0, H, '#0a0508', '#2a120e', '#1a0a08'));
      const chao = 1560; rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#5a2c1e', '#2a120e'));
      ctx.save(); ctx.globalAlpha = 0.25; pol(ctx, [[330, chao + 20], [330, chao + 60], [900, 1760], [440, 1800]], '#fff6c8'); ctx.restore();
      const desce = suave(faixa(f1, 0, 0.45)), fecha = faixa(f1, 0.45, 0.6), sobe = suave(faixa(f1, 0.6, 1));
      const px = 640, py = chao + 120 - sobe * 260;
      metalPlaca(px, py, 1.9, 0, t, pisca);
      rob(230, chao + 150, 1.3, 1, { trabalhando: true }, t);
      const ombro = { x: 330, y: chao - 10 }, gx = px - 20, gy = lerp(chao - 260, py - 150, desce) - sobe * 0;
      const gyF = fecha > 0 ? py - 150 : gy;
      ln(ctx, ombro.x, ombro.y, (ombro.x + gx) / 2, Math.min(ombro.y, gyF) - 120, 14, '#e8742a'); ln(ctx, (ombro.x + gx) / 2, Math.min(ombro.y, gyF) - 120, gx, gyF, 12, '#e8742a');
      garra(gx, gyF, 1 - fecha);
      if (sobe < 0.3) particulas(30, (i, u, v) => { ctx.globalAlpha = (1 - sobe * 3) * 0.8; el(ctx, px + (u - 0.5) * 380, py + 60 + v * 60, 5, 4, '#9a5a3a'); });
      ctx.globalAlpha = 1;
    } else if (k < 0.68) {
      noiteCratera();
      const borda = { x: 470, y: 1120 }, fundo = { x: 960, y: 1800 };
      pol(ctx, [[0, borda.y], [borda.x, borda.y], [fundo.x - 40, fundo.y], [W, fundo.y], [W, H], [0, H]], '#4a2418');
      pol(ctx, [[0, borda.y], [borda.x, borda.y], [borda.x + 40, borda.y + 60], [0, borda.y + 60]], '#7a3a26');
      const ang = Math.atan2(fundo.y - borda.y, fundo.x - borda.x), q = lerp(0.86, 0.12, suave(f2));
      const rx = lerp(borda.x, fundo.x, q), ry = lerp(borda.y, fundo.y, q);
      ln(ctx, borda.x - 70, borda.y - 24, rx - 20, ry - 30, 3, '#e8c34a');
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang); rob(0, 0, 0.9, -1, { trabalhando: true }, t); ctx.restore();
      metalPlaca(rx + 40, ry + 70, 0.6, 0, t, pisca); garra(rx + 40, ry + 40, 0);
      texto(`${Math.round(lerp(38, 0, suave(f2)))} m`, rx + 140, ry - 70, 34, '#ffffff', { maxW: 200 });
    } else {
      noiteCratera();
      const chao = 1200; rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#7a3a26', '#3a1a10'));
      pol(ctx, [[640, chao], [W, chao], [W, H], [820, H]], '#2a120e');   // a beira do buraco à direita
      const entrega = suave(faixa(f3, 0, 0.5)), ergue = suave(faixa(f3, 0.55, 1)), s = 3.1;
      rob(780, chao + 10, 1.1, -1, { trabalhando: false }, t);
      const placa = { x: lerp(690, 450, entrega), y: lerp(chao - 120, chao - 170, entrega) - ergue * 190 };
      if (entrega < 1) { ln(ctx, 740, chao - 40, placa.x + 40, placa.y - 30, 12, '#e8742a'); garra(placa.x + 40, placa.y - 30, entrega > 0.85 ? 1 : 0); }
      const gx = 330;   // ajoelhado, as duas mãos nas bordas da placa; depois fica de pé e ergue
      operario(tags, a, gx, chao, s, { dir: 1, pose: ergue < 0.4 ? 'ajoelha' : undefined, tronco: ergue < 0.4 ? 0.25 : 0, mF: { x: placa.x - 20, y: placa.y + 30 }, mT: { x: placa.x - 70, y: placa.y + 40 }, incl: ergue > 0.4 ? -0.35 : 0.2, boca: ergue > 0.5 ? 'o' : 'sorri' }, t);
      metalPlaca(placa.x, placa.y, 0.75, 0, t, pisca);
      const lm = { x: 170, y: chao - 280 };
      operario(tags, b, 90, chao, s, { dir: 1, mF: lm, incl: 0.1 }, t);
      const lp = ferramenta('lanterna', lm, 0.35, 3.2);
      ctx.save(); ctx.globalAlpha = 0.18; pol(ctx, [[lp.x, lp.y - 6], [lp.x, lp.y + 6], [placa.x + 90, placa.y + 80], [placa.x - 60, placa.y - 80]], '#fff6c8'); ctx.restore();
    }
    return () => { if (k >= 0.68) soltarTags(tags); selo(k < 0.36 ? 'A GARRA PEGA A PLACA' : k < 0.68 ? 'SUBINDO COM A PLACA' : 'NAS MÃOS DA EQUIPE', 160, COR.ouro, 38); };
  };

  // "Por fim, o teste de pressão: o tanque enche de ar e o ponteiro tem que ficar parado. Um sensor passa em cada junta."
  // (dono, ep. 21: espuma de sabão em Marte não faz sentido). Um colono, agachado na bomba, gira a válvula; o manômetro
  // grande na parede sobe até a faixa verde e PARA (sem vazamento). O outro passa o sensor de vazamento, a ponta perto de
  // cada junta: a telinha fica verde e a junta ganha o visto
  CENAS.geloPressao = (t, k) => {
    const tags = [], [a, b] = equipe(['engenharia', 'energia'], 2, 5), s = 2.7;
    salaNova({ parede: '#d9dee8', parede2: '#9aa3b4', faixa: '#3f8efc', piso: '#7d8597' });
    equipSala(t, false, [[50, 330], [60, 560]]);
    const base = CHAO - 20, cano = 900, enche = suave(faixa(k, 0.05, 0.35)), varre = faixa(k, 0.35, 0.95);
    rt(ctx, 60, cano - 26, W - 120, 52, '#c3c9d4'); rt(ctx, 60, cano - 26, W - 120, 10, '#e8ebf1');
    const juntas = [200, 430, 660, 890];
    rt(ctx, 60, cano + 22, W - 120, 6, 'rgba(0,0,0,0.15)');
    juntas.forEach((x, i) => { ar(ctx, x - 16, cano - 46, 32, 92, 6, '#8e96a6'); rt(ctx, x - 16, cano - 46, 8, 92, '#b9bfcc'); parafuso(x, cano - 34, 6); parafuso(x, cano + 34, 6); parafuso(x, cano, 5); });
    ln(ctx, 60, cano - 80, 60, CHAO, 12, '#9aa2b2'); ar(ctx, 40, cano - 40, 40, 80, 6, '#7d8597');
    // o manômetro grande na parede
    const mx = 760, my = 470, R = 150, ang = lerp(Math.PI * 0.8, Math.PI * 1.95, enche) + (enche >= 1 ? Math.sin(t * 9) * 0.003 : Math.sin(t * 20) * 0.02);
    el(ctx, mx, my, R + 16, R + 16, '#3a3f4b'); el(ctx, mx, my, R, R, '#f4f6fa');
    ctx.lineWidth = 22; ctx.strokeStyle = '#e04f5f'; ctx.beginPath(); ctx.arc(mx, my, R - 24, Math.PI * 0.8, Math.PI * 1.45); ctx.stroke();
    ctx.strokeStyle = COR.ok; ctx.beginPath(); ctx.arc(mx, my, R - 24, Math.PI * 1.8, Math.PI * 2.1); ctx.stroke();
    for (let i = 0; i <= 10; i++) { const a2 = lerp(Math.PI * 0.8, Math.PI * 2.2, i / 10); ln(ctx, mx + Math.cos(a2) * (R - 6), my + Math.sin(a2) * (R - 6), mx + Math.cos(a2) * (R - (i % 5 ? 16 : 26)), my + Math.sin(a2) * (R - (i % 5 ? 16 : 26)), i % 5 ? 2 : 4, '#3a3f4b'); if (i % 5 === 0) texto(String(i * 30), mx + Math.cos(a2) * (R - 50), my + Math.sin(a2) * (R - 50), 18, '#3a3f4b', { contorno: false }); }
    texto('kPa', mx, my + 60, 20, '#5d6575', { contorno: false });
    ln(ctx, mx, my, mx + Math.cos(ang) * (R - 20), my + Math.sin(ang) * (R - 20), 8, '#1b1530'); ln(ctx, mx, my, mx - Math.cos(ang) * 24, my - Math.sin(ang) * 24, 8, '#1b1530'); el(ctx, mx, my, 14, 14, '#e04f5f');
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(mx, my, R - 10, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ln(ctx, mx, my + R + 16, mx, cano - 26, 10, '#8e96a6');
    // a bomba no chão e quem gira a válvula, agachado, as duas mãos no volante
    const bx = 220, by = base - 80; sombra(bx, base + 4, 90, 0.3); ar(ctx, bx - 70, by - 60, 140, 140, 14, '#e8742a'); rt(ctx, bx - 70, by - 60, 140, 12, '#f59a52');
    for (let i = 0; i < 5; i++) rt(ctx, bx - 50, by + 10 + i * 12, 70, 5, '#a8521a'); listras(bx - 70, by + 70, 140, 10);
    ar(ctx, bx - 56, by - 40, 76, 34, 5, '#1b1530'); texto(String(Math.round(enche * 270)), bx - 18, by - 23, 22, enche >= 1 ? '#4ed37a' : '#ffd27a', { contorno: false });
    ctx.strokeStyle = '#3a3f4b'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(bx, by - 60); ctx.bezierCurveTo(bx, by - 200, bx + 60, cano + 120, bx + 40, cano + 26); ctx.stroke();
    const gira = enche < 1 ? t * 3 : 0, vx = bx + 90, vy = by - 20;
    ctx.save(); ctx.translate(vx, vy); ctx.rotate(gira); ctx.strokeStyle = '#c3c9d4'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke(); ln(ctx, -34, 0, 34, 0, 6, '#c3c9d4'); ctx.restore();
    // quem passa o sensor: anda de junta em junta, a ponta perto do flange
    const pos = varre * juntas.length, atual = Math.min(juntas.length - 1, Math.floor(pos)), q = pos - atual;
    juntas.forEach((x, i) => { if (i < atual || (i === atual && q > 0.7 && varre > 0)) { el(ctx, x, cano - 90, 22, 22, COR.ok); ln(ctx, x - 10, cano - 90, x - 2, cano - 82, 5, '#ffffff'); ln(ctx, x - 2, cano - 82, x + 12, cano - 98, 5, '#ffffff'); } });
    if (varre > 0 && varre < 1) {
      const jx = juntas[atual], sxp = jx - 150 + Math.sin(q * Math.PI) * 10, m = { x: jx - 60, y: cano + 40 };
      operario(tags, b, sxp, base, s, { dir: 1, tronco: 0.12, mF: m, mT: { x: m.x - 10, y: m.y + 20 }, incl: 0.25 }, t);
      const ok = q > 0.6;
      const tip = ferramenta('sensor', m, -0.5, 2.4, { tela: ok ? '#1f8a4a' : '#2a3a5a', ponta: ok ? '#7fffb0' : '#ffd27a' });
      for (let j = 0; j < 3; j++) { const u = (t * 1.6 + j / 3) % 1; ctx.globalAlpha = (1 - u) * 0.6; ctx.strokeStyle = ok ? '#7fffb0' : '#ffd27a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tip.x, tip.y, 10 + u * 50, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else if (varre >= 1) operario(tags, b, 640, base, s, { dir: -1, maoF: { x: 24, y: -104 } }, t);
    else operario(tags, b, 620, base, s, { dir: -1, maoF: { x: 30, y: -66 } }, t);
    operario(tags, a, bx + 10, base, s, { dir: 1, pose: 'agacha', tronco: 0.3, mF: { x: vx - 30, y: vy - 6 }, mT: { x: vx - 20, y: vy + 22 }, incl: enche < 1 ? 0.3 : -0.3 }, t);
    return () => {
      soltarTags(tags, faixa(k, 0.02, 0.1));
      selo(varre >= 0.98 ? 'SEM VAZAMENTO' : enche < 1 ? 'TESTE DE PRESSÃO' : 'O PONTEIRO NÃO CAI', 160, varre >= 0.98 ? COR.ok : COR.ouro, 38);
      if (varre > 0) texto(`${Math.min(juntas.length, atual + (q > 0.7 ? 1 : 0))} / ${juntas.length} JUNTAS`, W / 2, 1740, 34, '#ffffff', { maxW: W - 120 });
    };
  };

  // ------------------------------------------------------------------ ep. 21 · PROBLEMA: O EXTRATOR DE GELO TRAVOU
  // corte do chão embaixo do Extrator: areia, terra congelada com cristais, uma rocha escura a 2 m e o gelo mais
  // embaixo. A broca é a mesma nas 4 tomadas: desce, bate, (troca a ponta), atravessa
  const corteExtrator = (t, sup = 640) => {
    ceuMarte(sup, ['#c9825c', '#eeb488', '#f8d6ae']); el(ctx, 860, 200, 34, 34, '#fff1d6'); luz(860, 200, 260, 'rgba(255,220,170,0.6)');
    morros(sup - 30, '#d08a62', 40, 3); horizonteColonia(sup - 8, t);
    rt(ctx, 0, sup, W, 160, grad(sup, sup + 160, '#c98a5e', '#a86a48'));
    rt(ctx, 0, sup + 160, W, H - sup - 160, grad(sup + 160, H, '#7fa6c4', '#3a4f66'));
    particulas(80, (i, a, b, c) => { const x = a * W, y = sup + 190 + b * (H - sup - 220); pol(ctx, [[x, y - 9 - c * 8], [x + 6, y], [x, y + 9 + c * 8], [x - 6, y]], i % 3 ? 'rgba(230,248,255,0.5)' : 'rgba(255,255,255,0.8)'); });
    particulas(50, (i, a, b) => el(ctx, a * W, sup + 10 + b * 140, 6 + b * 6, 4 + b * 4, 'rgba(90,45,25,0.35)'));
    // a régua de profundidade na lateral
    rt(ctx, 40, sup, 8, 1100, 'rgba(255,255,255,0.5)');
    for (let m = 0; m <= 5; m++) { const y = sup + m * 200; ln(ctx, 40, y, 80, y, 4, '#ffffff'); texto(`${m} m`, 120, y, 24, '#ffffff', { contorno: false }); }
  };
  const ROCHA_Y = (sup) => sup + 2 * 200;
  function rochaGrande(sup, quebra = 0) {   // a rocha de basalto no caminho; quebra = 0..1 (aberta pela broca de diamante)
    const y = ROCHA_Y(sup), cx = 560;
    el(ctx, cx + 20, y + 30, 330, 120, 'rgba(0,0,0,0.25)');
    pol(ctx, [[cx - 300, y + 20], [cx - 220, y - 90], [cx - 40, y - 120], [cx + 180, y - 96], [cx + 310, y - 10], [cx + 240, y + 100], [cx - 60, y + 120], [cx - 260, y + 90]], '#3a3440');
    pol(ctx, [[cx - 220, y - 90], [cx - 40, y - 120], [cx + 180, y - 96], [cx + 60, y - 40], [cx - 160, y - 30]], '#5a5262');
    for (let i = 0; i < 6; i++) ln(ctx, cx - 200 + i * 80, y - 60 + (i % 2) * 40, cx - 160 + i * 80, y + 10 + (i % 3) * 20, 3, '#2a2430');
    if (quebra > 0) { ctx.save(); ctx.globalAlpha = 1; pol(ctx, [[cx - 24, y - 120], [cx + 24, y - 120], [cx + 24, y - 120 + 240 * quebra], [cx - 24, y - 120 + 240 * quebra]], '#7fa6c4'); ctx.restore(); }
  }
  function broca(x, ponta, sup, gira, tipo = 'velha') {   // haste do alto da torre até a ponta; a ponta velha é cinza e gasta, a nova brilha
    rt(ctx, x - 12, sup - 260, 24, ponta - sup + 260 - 40, '#c3c9d4'); rt(ctx, x - 12, sup - 260, 7, ponta - sup + 220, '#e8ebf1');
    for (let y = sup - 240 + ((gira * 40) % 40); y < ponta - 50; y += 40) ln(ctx, x - 12, y, x + 12, y - 14, 3, '#7d8597');
    if (tipo === 'diamante') {
      pol(ctx, [[x - 26, ponta - 44], [x + 26, ponta - 44], [x, ponta + 10]], '#bfeaff');
      pol(ctx, [[x - 26, ponta - 44], [x, ponta - 44], [x, ponta + 10]], '#e9fbff');
      for (let i = 0; i < 3; i++) { const q = (gira * 0.9 + i / 3) % 1; el(ctx, x - 16 + q * 32, ponta - 30 + q * 20, 4, 4, '#ffffff'); }
      luz(x, ponta - 10, 70, 'rgba(190,240,255,1)', 0.5);
    } else pol(ctx, [[x - 24, ponta - 44], [x + 24, ponta - 44], [x + 10, ponta - 6], [x - 6, ponta + 2], [x - 16, ponta - 14]], '#7d8597');
  }
  function torreExtrator(x, sup, t, alarme) {
    sombra(x, sup + 4, 120, 0.3);
    rt(ctx, x - 70, sup - 300, 30, 300, '#c3c9d4'); rt(ctx, x + 40, sup - 300, 30, 300, '#9aa2b2');
    for (let y = sup - 290; y < sup; y += 50) { ln(ctx, x - 40, y, x + 40, y + 40, 4, '#8e96a6'); ln(ctx, x + 40, y, x - 40, y + 40, 4, '#8e96a6'); }
    ar(ctx, x - 90, sup - 340, 180, 50, 8, '#e8742a'); listras(x - 90, sup - 296, 180, 12); ar(ctx, x - 40, sup - 330, 80, 30, 5, '#1b1530');
    el(ctx, x + 70, sup - 360, 14, 14, alarme ? (Math.floor(t * 4) % 2 ? '#ff3a3a' : '#5a1a1a') : '#4ed37a');
    if (alarme && Math.floor(t * 4) % 2) luz(x + 70, sup - 360, 160, 'rgba(255,60,60,1)', 0.5);
  }
  // "O extrator de gelo parou a dois metros de profundidade": a broca desce girando, bate na rocha, faísca e PARA
  CENAS.extTrava = (t, k) => {
    const sup = 520, x = 560; corteExtrator(t, sup);
    const desce = suave(faixa(k, 0, 0.45)), bate = k > 0.45, para = k > 0.7;
    const ponta = lerp(sup + 120, ROCHA_Y(sup) - 120, desce) + (bate && !para ? Math.sin(t * 60) * 4 : 0);
    rochaGrande(sup);
    torreExtrator(x, sup, t, para);
    broca(x, ponta, sup, para ? 0 : t * 6);
    if (!bate) particulas(14, (i, a, b) => { const u = (t * 1.5 + a) % 1; ctx.globalAlpha = 1 - u; el(ctx, x + (b - 0.5) * 60 * u, ponta - u * 80, 5, 4, ponta > sup + 160 ? '#e4f8ff' : '#c46c44'); });
    if (bate && !para) particulas(24, (i, a, b) => { const u = (t * 3 + a) % 1; ctx.globalAlpha = 1 - u; el(ctx, x + (b - 0.5) * 220 * u, ponta - u * 120 + u * u * 140, 4, 4, '#ffd27a'); });
    ctx.globalAlpha = 1;
    poeiraNoAr(t, 20, '#f0c090', sup);
    return () => {
      selo(para ? 'TRAVOU!' : bate ? 'BATEU NA ROCHA' : 'FURANDO', 160, para ? COR.alerta : COR.ouro, 40);
      ar(ctx, 700, 260, 300, 120, 18, '#140f26e6'); texto(`${(desce * 2).toFixed(1).replace('.', ',')} m`, 850, 300, 40, '#ffffff', { contorno: false });
      texto(para ? 'PARADO' : 'GIRANDO', 850, 350, 24, para ? COR.alerta : COR.ok, { contorno: false });
    };
  };
  // "A reserva de água começa a baixar": o tanque de reserva por dentro, o nível descendo devagar, a última torneira
  // pingando; um colono olha o tablet com a mão no capacete
  CENAS.extReserva = (t, k) => {
    const tags = [], [p] = equipe(['engenharia', 'geologia'], 1, 20), s = 2.8;
    salaNova({ parede: '#d9dee8', parede2: '#9aa3b4', faixa: '#3f8efc', piso: '#7d8597' }); equipSala(t, false, [[50, 330]]);
    const cx = 640, topo = 380, base = 1180, L = 420, nivel = lerp(0.62, 0.46, suave(k));
    sombra(cx, base + 6, L * 0.6, 0.3);
    ar(ctx, cx - L / 2 - 16, topo - 16, L + 32, base - topo + 32, 30, '#8e96a6'); ar(ctx, cx - L / 2, topo, L, base - topo, 22, 'rgba(200,230,255,0.25)');
    const ny = base - (base - topo) * nivel;
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx - L / 2, topo, L, base - topo, 22); ctx.clip();
    rt(ctx, cx - L / 2, ny + Math.sin(t * 2) * 3, L, base - ny, grad(ny, base, '#4aa8e8', '#1f5f9a'));
    ln(ctx, cx - L / 2, ny + Math.sin(t * 2) * 3, cx + L / 2, ny + Math.sin(t * 2 + 1) * 3, 4, 'rgba(230,248,255,0.9)');
    particulas(10, (i, a, b) => { const u = (t * 0.4 + a) % 1; ctx.globalAlpha = 0.6; el(ctx, cx - L / 2 + 30 + b * (L - 60), base - u * (base - ny), 4, 4, '#cfeaff'); });
    ctx.restore(); ctx.globalAlpha = 1;
    for (let i = 1; i < 10; i++) { const y = base - (base - topo) * i / 10; ln(ctx, cx + L / 2 - 30, y, cx + L / 2 - 6, y, 3, '#ffffff'); }
    rt(ctx, cx - L / 2 + 14, topo + 20, 12, base - topo - 60, 'rgba(255,255,255,0.2)');
    ln(ctx, cx - L / 2, base - 60, cx - L / 2 - 80, base - 60, 16, '#9aa2b2'); ar(ctx, cx - L / 2 - 100, base - 80, 30, 50, 5, '#e04f5f');
    { const u = (t * 1.2) % 1; el(ctx, cx - L / 2 - 86, base - 20 + u * 60, 6, 8, '#6fc6f2'); }   // a gota pingando
    const tab = { x: 300, y: CHAO - 210 };
    operario(tags, p, 200, CHAO - 20, s, { dir: 1, mF: { x: tab.x - 14, y: tab.y + 6 }, maoT: { x: 4, y: -112 }, incl: 0.3, boca: 'o' }, t);
    ferramenta('tablet', tab, -0.1, 3.2, { tela: '#3a1a20', linhas: true });
    return () => {
      soltarTags(tags, faixa(k, 0.02, 0.1)); selo('RESERVA DE ÁGUA', 160, '#9fd4ff', 38);
      ar(ctx, cx - 140, topo - 130, 280, 90, 16, '#140f26e6'); texto(`${Math.round(nivel * 100)}%`, cx, topo - 85, 48, nivel < 0.5 ? COR.alerta : '#ffffff', { contorno: false });
    };
  };
  // "{heroi} troca a ponta da broca por uma de diamante": a haste suspensa, de perto; o herói ajoelhado desenrosca a
  // ponta gasta com a chave e põe no chão; tira a de diamante do estojo com as duas mãos e enrosca, com a chave
  CENAS.brocaTroca = (t, k) => {
    const tags = [], h = heroiEp(), s = 3.6;
    ceuMarte(900, ['#c9825c', '#eeb488', '#f8d6ae']); horizonteColonia(880, t); rt(ctx, 0, 900, W, H, grad(900, H, '#b8603c', '#6a2f1e')); chaoMarte(900, 11, false);
    const x = 700, pontaY = 800, solta = faixa(k, 0.08, 0.38), pega = faixa(k, 0.4, 0.62), enrosca = faixa(k, 0.64, 0.95);
    // a haste suspensa e o pé da torre atrás
    rt(ctx, x - 130, 0, 30, 920, '#9aa2b2'); rt(ctx, x + 100, 0, 30, 920, '#9aa2b2'); listras(x - 140, 880, 280, 22); for (let y = 40; y < 880; y += 90) ln(ctx, x - 100, y, x + 100, y + 80, 5, '#8e96a6');
    rt(ctx, x - 20, 0, 40, pontaY - 60, '#c3c9d4'); rt(ctx, x - 20, 0, 12, pontaY - 60, '#e8ebf1');
    ar(ctx, x - 30, pontaY - 80, 60, 30, 6, '#7d8597');
    // a ponta velha: ainda presa, girando para soltar, depois no chão
    if (solta < 1) { ctx.save(); ctx.translate(x, pontaY - 50 + solta * 30); ctx.rotate(Math.sin(solta * 20) * 0.08); ctx.scale(1.9, 1.9); pol(ctx, [[-36, 0], [36, 0], [16, 60], [-8, 70], [-24, 44]], '#7d8597'); for (let i = 0; i < 3; i++) ln(ctx, -20 + i * 18, 10, -14 + i * 18, 44, 3, '#5d6575'); ctx.restore(); }
    else { ctx.save(); ctx.translate(250, 1130); ctx.rotate(1.3); ctx.scale(1.9, 1.9); pol(ctx, [[-36, 0], [36, 0], [16, 60], [-8, 70], [-24, 44]], '#7d8597'); ctx.restore(); texto('GASTA', 250, 1060, 24, '#ffd27a', { contorno: false }); }
    // o estojo aberto no chão com a ponta de diamante (até ser pega)
    sombra(935, 1182, 100); ar(ctx, 850, 1110, 170, 70, 10, '#2b2f3a'); ar(ctx, 860, 1060, 150, 56, 8, '#3a3f4b'); ar(ctx, 860, 1118, 150, 54, 8, '#5a2030');
    const dia = pega < 0.5 ? { x: 935, y: 1140 } : lerpP({ x: 935, y: 1140 }, { x, y: pontaY - 20 }, suave(clamp((pega - 0.5) * 2)));
    const prendeu = enrosca > 0;
    const dp = prendeu ? { x, y: pontaY - 20 } : dia;
    if (solta >= 1) {
      ctx.save(); ctx.translate(dp.x, dp.y); ctx.rotate(prendeu ? Math.sin(enrosca * 30) * 0.06 : 0); ctx.scale(1.9, 1.9);
      pol(ctx, [[-36, -30], [36, -30], [0, 50]], '#bfeaff'); pol(ctx, [[-36, -30], [0, -30], [0, 50]], '#e9fbff');
      for (let i = 0; i < 5; i++) { const q = (t * 0.8 + i / 5) % 1; el(ctx, -26 + q * 52, -20 + q * 40, 3, 3, '#ffffff'); }
      ctx.restore(); luz(dp.x, dp.y, 110, 'rgba(190,240,255,1)', 0.45);
    }
    // o herói: ajoelhado; fase 1 chave na ponta velha; fase 2 mãos no estojo / levando a ponta; fase 3 chave na nova
    const gx = 540, gy = 1180;
    if (solta < 1) {
      const m = { x: x - 60, y: pontaY - 30 };
      operario(tags, h, gx, gy, s, { dir: 1, pose: 'ajoelha', tronco: 0.2, mF: m, mT: { x: x - 46, y: pontaY + 10 }, incl: -0.2 }, t);
      ferramenta('chave', m, Math.sin(t * 5) * 0.5, 2.8);
    } else if (!prendeu) {
      operario(tags, h, pega < 0.5 ? 760 : gx, gy, s, { dir: 1, pose: pega < 0.5 ? 'agacha' : 'ajoelha', tronco: 0.3, mF: { x: dia.x - 30, y: dia.y }, mT: { x: dia.x + 10, y: dia.y + 20 }, incl: 0.1 }, t);
    } else {
      const m = { x: x - 60, y: pontaY - 20 };
      operario(tags, h, gx, gy, s, { dir: 1, pose: 'ajoelha', tronco: 0.2, mF: m, mT: { x: x - 40, y: pontaY + 20 }, incl: -0.2 }, t);
      ferramenta('chave', m, Math.sin(t * 5) * 0.5, 2.8);
    }
    poeiraNoAr(t, 24);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(prendeu ? 'PONTA DE DIAMANTE' : solta < 1 ? 'TIRANDO A PONTA GASTA' : 'A PONTA NOVA', 160, prendeu ? '#bfeaff' : COR.ouro, 38); };
  };
  // "Rocha marciana nenhuma segura agora": de volta ao corte do chão, a ponta de diamante gira, abre a rocha soltando
  // lascas, passa, e os blocos de gelo sobem pelo tubo até a torre (luz volta a verde)
  CENAS.brocaFura = (t, k) => {
    const sup = 520, x = 560; corteExtrator(t, sup);
    const corta = faixa(k, 0.05, 0.6), passa = faixa(k, 0.6, 0.85), gelo = faixa(k, 0.8, 1);
    rochaGrande(sup, corta);
    torreExtrator(x, sup, t, false);
    const ponta = ROCHA_Y(sup) - 120 + corta * 240 + passa * 200;
    broca(x, ponta, sup, t * 9, 'diamante');
    if (corta > 0 && corta < 1) particulas(30, (i, a, b, c) => { const u = (t * 2.4 + a) % 1; ctx.globalAlpha = 1 - u; const lado = b < 0.5 ? -1 : 1;
      pol(ctx, [[x + lado * (30 + u * 200), ponta - 20 - u * 140 + u * u * 200], [x + lado * (40 + u * 200), ponta - 26 - u * 140 + u * u * 200], [x + lado * (36 + u * 200), ponta - 12 - u * 140 + u * u * 200]], i % 2 ? '#5a5262' : '#ffd27a'); });
    ctx.globalAlpha = 1;
    if (gelo > 0) for (let j = 0; j < 5; j++) { const u = (t * 0.5 + j / 5) % 1, y = lerp(ponta, sup - 280, u); ar(ctx, x + 18, y - 14, 28, 28, 6, 'rgba(225,246,255,0.95)'); }
    poeiraNoAr(t, 20, '#f0c090', sup);
    return () => {
      selo(gelo > 0 ? 'O GELO VOLTA A SUBIR' : 'ROCHA NENHUMA SEGURA', 160, gelo > 0 ? '#bfeaff' : COR.ok, 38);
      ar(ctx, 700, 260, 300, 120, 18, '#140f26e6'); texto(`${(2 + corta * 0.5 + passa * 0.5).toFixed(1).replace('.', ',')} m`, 850, 300, 40, '#ffffff', { contorno: false });
      texto('GIRANDO', 850, 350, 24, COR.ok, { contorno: false });
    };
  };

  // ------------------------------------------------------------------ ep. 21 · PEDIDO: A MISSÃO SECRETA DO NOAH
  // "noah quer uma missão secreta em Marte! Ele imagina sair de fininho da colônia, de capacete e lanterna, pra descobrir
  // o que ninguém viu. A Vega jura que não conta pra ninguém.": noite, fundo da colônia; ele sai agachado, pé ante pé,
  // olha para trás uma vez, passa pelo portão e acende a lanterna lá fora. Numa janela acesa, a Vega vê e faz "psiu"
  CENAS.pedidoNoah = (t, k) => {
    const tags = [], s = 3.8;
    const and = (EP.mundo.andarilhos || []).find((a) => /danielsilva/i.test(a.handle || '')) || EP.mundo.colonos[2];
    const noah = { ...and, nome: 'noah' };
    rt(ctx, 0, 0, W, H, grad(0, 1300, '#05040e', '#1a1230', '#3a1e22')); estrelas(140, 900);
    el(ctx, 820, 220, 30, 30, '#d8d2c8'); el(ctx, 300, 300, 14, 14, '#c8c0b4');   // as duas luas
    const chao = 1100;
    // a colônia atrás, à esquerda: módulos com janelas quentes; uma janela é a da Vega
    for (const [x, w, h] of [[0, 300, 340], [320, 260, 260]]) { ar(ctx, x, chao - h, w, h, 34, '#3a3448'); rt(ctx, x, chao - h + 20, w, 8, 'rgba(255,255,255,0.08)'); for (let i = 0; i < 3; i++) ar(ctx, x + 34 + i * 84, chao - h + 60, 54, 48, 8, i === 1 && x === 0 ? '#ffd58a' : '#6a5a3a'); }
    luz(145, chao - 256, 180, 'rgba(255,210,140,1)', 0.5);
    // o muro e o portão, à direita
    rt(ctx, 640, chao - 150, W - 640, 150, '#5a4a52'); for (let x = 650; x < W; x += 60) rt(ctx, x, chao - 150, 4, 150, '#4a3a42');
    const abre = faixa(k, 0.45, 0.6); rt(ctx, 760, chao - 170, 160, 170, '#2a2030'); rt(ctx, 760 + abre * 140, chao - 170, 160 - abre * 140, 170, '#7d8597');
    el(ctx, 940, chao - 190, 8, 8, Math.floor(t * 2) % 2 ? '#ff5a4a' : '#5a2a20');
    rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#4a2418', '#1a0a08')); chaoMarte(chao, 13, false);
    // pegadas atrás dele
    const anda = faixa(k, 0.05, 0.9), x = lerp(360, 1000, anda), olha = k > 0.28 && k < 0.4;
    for (let px = 360; px < x - 40; px += 52) ar(ctx, px, chao + 30 + ((px / 46) % 2) * 14, 22, 10, 5, 'rgba(20,8,6,0.45)');
    const lm = { x: x + 70, y: chao - 150 };
    operario(tags, noah, x, chao + 20, s, { dir: olha ? -1 : 1, anda: olha ? 0 : t * 4, tronco: 0.35, mF: lm, maoT: { x: 4, y: -60 }, incl: 0.25, boca: 'sorri' }, t);
    const lp = ferramenta('lanterna', lm, 0.25, 2.6);
    if (k > 0.6) { ctx.save(); ctx.globalAlpha = 0.25; pol(ctx, [[lp.x, lp.y - 6], [lp.x, lp.y + 6], [lp.x + 420, lp.y + 260], [lp.x + 420, lp.y - 60]], '#fff6c8'); ctx.restore(); }
    // a Vega na janela: aparece no fim e põe o dedo na frente do capacete ("psiu")
    const vg = faixa(k, 0.62, 0.75);
    if (vg > 0) { ctx.save(); ctx.globalAlpha = vg; ctx.beginPath(); ctx.rect(118, chao - 280, 54, 48); ctx.clip(); gente(145, chao - 186, 1.1, { ...VEGA, dir: 1, maoF: { x: 6, y: -98 } }); ctx.restore(); }
    return () => {
      soltarTags(tags, faixa(k, 0.02, 0.1)); selo('MISSÃO SECRETA', 160, COR.ouro, 40);
      if (vg > 0.5) { ctx.save(); ctx.globalAlpha = vg; ar(ctx, 40, chao - 500, 270, 90, 20, '#140f26e6'); texto('PSIU!', 175, chao - 455, 40, '#ffffff', { contorno: false }); ln(ctx, 145, chao - 410, 145, chao - 285, 3, '#140f26e6'); ctx.restore(); }
    };
  };

  // ------------------------------------------------------------------ ep. 22 · PROBLEMA: O RASTEJANTE RUBRO (fauna de Marte)
  // o desenho vem de lib/fauna.ts (FAUNA.desenharRastejante), o mesmo do catálogo do site; s = pixels por metro
  function rastejante(x, y, s, dir, t, o = {}) { FAUNA.desenharRastejante(ctx, x, y, s, dir, t, o); }
  function casaDomo(x, y, r, t, porta = true) {
    sombra(x, y + 4, r * 1.1, 0.3);
    ctx.fillStyle = '#d9dde6'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.86, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#aeb6c4'; ctx.beginPath(); ctx.ellipse(x + r * 0.25, y, r * 0.75, r * 0.86, 0, Math.PI, 0); ctx.fill();
    for (let i = 1; i < 4; i++) { ctx.strokeStyle = 'rgba(90,100,120,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * i / 4, r * 0.86, 0, Math.PI, 0); ctx.stroke(); }
    ar(ctx, x - r * 0.62, y - r * 0.5, r * 0.3, r * 0.22, 6, '#ffd58a'); luz(x - r * 0.47, y - r * 0.39, r * 0.9, 'rgba(255,200,120,1)', 0.35);
    if (porta) { ar(ctx, x + r * 0.15, y - r * 0.5, r * 0.36, r * 0.5, 10, '#5d6575'); ar(ctx, x + r * 0.2, y - r * 0.44, r * 0.26, r * 0.12, 4, '#ffd58a'); }
  }
  // "Um Rastejante Rubro, caçador de seis patas dos cânions, está rondando a colônia": entardecer, as casas atrás; ele
  // vem baixo, farejando o ar, as fossetas da cabeça acesas; do 1º quadro em diante (é o gancho do vídeo)
  CENAS.rubRonda = (t, k) => {
    const hz = 860;
    ceuMarte(hz, ['#4a2a3a', '#b0603e', '#f0a46a']); el(ctx, 820, 300, 40, 40, '#ffe0b0'); luz(820, 300, 320, 'rgba(255,190,130,0.8)');
    morros(hz - 20, '#9a5238', 60, 7); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#a65a38', '#4a2418')); chaoMarte(hz, 21, false);
    casaDomo(170, hz + 40, 150, t); casaDomo(520, hz + 10, 110, t); casaDomo(930, hz + 60, 190, t);
    const x = lerp(640, 540, suave(faixa(k, 0, 0.7)));
    // pegadas de seis patas atrás dele, em três fileiras
    for (let i = 0; i < 7; i++) for (const dy of [-16, 4, 24]) ar(ctx, x + 470 + i * 80 + (dy > 0 ? 30 : 0), 1270 + dy, 40, 14, 6, 'rgba(40,15,10,0.32)');
    rastejante(x, 1260, 150, -1, t, { anda: 0.6, fareja: true, calor: 0.9, ameaca: k > 0.35 });
    poeiraNoAr(t, 30);
    return () => { selo('TEM ALGO LÁ FORA!', 160, COR.alerta, 40); ar(ctx, 640, 260, 380, 110, 18, '#140f26e6'); texto('6 METROS', 830, 300, 40, '#ffffff', { contorno: false }); texto('1,8 TONELADA', 830, 345, 18, COR.ouro, { contorno: false }); };
  };
  // "atraído pelo calor das casas": câmera térmica; as casas brilham em amarelo e vermelho, o chão frio em azul; o corpo
  // dele é frio (azul), só as duas fossetas da cabeça brilham; seta até a porta mais quente
  CENAS.rubCalor = (t, k) => {
    const hz = 860, cor = (v) => mistCor(mistCor('#14062a', '#3a2ad0', clamp(v * 2)), mistCor('#ff3a1a', '#fff27a', clamp(v * 2 - 1)), clamp(v * 1.6 - 0.6));
    rt(ctx, 0, 0, W, H, grad(0, H, '#0a0420', '#1c0c4a'));
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#22107a', '#0a0430'));
    for (const [x, y, r, v] of [[170, hz + 40, 150, 0.9], [520, hz + 10, 110, 0.75], [930, hz + 60, 190, 1]]) {
      luz(x, y - r * 0.4, r * 2.2, 'rgba(255,120,40,1)', 0.45 + Math.sin(t * 3 + x) * 0.05);
      ctx.fillStyle = cor(v * 0.85); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.86, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = cor(v); ctx.beginPath(); ctx.ellipse(x, y - r * 0.25, r * 0.55, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    const x = lerp(600, 520, suave(k)), s = 140;
    ctx.save(); ctx.filter = 'grayscale(1) sepia(1) hue-rotate(190deg) saturate(2) brightness(0.55)'; rastejante(x, 1200, s, -1, t, { anda: 0.5, fareja: true, calor: 0 }); ctx.restore(); ctx.filter = 'none';
    // as fossetas: dois pontos quentes na ponta da cabeça
    const hx = x - (6 * s) * 0.48, hy = 1200 - 1.6 * s * 0.74;
    for (const [dx, dy] of [[0, 0], [10, 22]]) { luz(hx - dx, hy + dy, 70, 'rgba(255,200,80,1)', 0.8); el(ctx, hx - dx, hy + dy, 8, 6, '#fff27a'); }
    ctx.setLineDash([18, 14]); ln(ctx, hx - 20, hy - 10, 1010 - 180, 880, 5, 'rgba(255,255,255,0.7)'); ctx.setLineDash([]);
    for (let i = 0; i < 20; i++) rt(ctx, 990, 1500 - i * 30, 40, 30, cor(i / 19));
    texto('+20°', 1010, 880, 20, '#ffffff', { contorno: false }); texto('-60°', 1010, 1530, 20, '#ffffff', { contorno: false });
    ln(ctx, 60, 60, 160, 60, 5, '#ffffff'); ln(ctx, 60, 60, 60, 160, 5, '#ffffff'); ln(ctx, W - 60, H - 60, W - 160, H - 60, 5, '#ffffff'); ln(ctx, W - 60, H - 60, W - 60, H - 160, 5, '#ffffff');
    if (Math.floor(t * 2) % 2) el(ctx, 90, 220, 10, 10, '#ff3a3a');
    texto('REC', 150, 220, 22, '#ffffff', { contorno: false });
    return () => selo('ELE ENXERGA O CALOR', 160, '#ffb070', 36);
  };
  // "{heroi} comanda o contra-ataque: holofotes piscando em volta da colônia": o herói (guarda) abre a caixa de força e
  // puxa a alavanca; os postes piscam branco; o bicho para de avançar e encolhe a cabeça (olho em fenda fechando)
  CENAS.rubLuzes = (t, k) => {
    const tags = [], h = heroiEp(), hz = 860, liga = k > 0.35, flash = liga && Math.floor(t * 9) % 2 === 0;
    ceuMarte(hz, ['#2a1a3a', '#7a3e3e', '#c0724a']); morros(hz - 20, '#7a3e2e', 60, 7);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#7a3e28', '#2a120c')); chaoMarte(hz, 23, false);
    casaDomo(930, hz + 60, 190, t);
    for (const px of [120, 470, 760]) { rt(ctx, px - 8, hz - 260, 16, 300, '#5d6575'); ar(ctx, px - 30, hz - 290, 60, 40, 8, '#2a3140'); el(ctx, px, hz - 270, 18, 14, flash ? '#ffffff' : '#6a7080'); if (flash) luz(px, hz - 270, 700, 'rgba(255,255,255,1)', 0.75); }
    if (flash) { ctx.save(); ctx.globalAlpha = 0.18; rt(ctx, 0, 0, W, H, '#ffffff'); ctx.restore(); }
    const rc = liga ? Math.min(1, (k - 0.35) * 3) : 0;
    rastejante(lerp(960, 900, faixa(k, 0, 0.35)), 1230, 140, -1, t, { anda: liga ? 0 : 0.4, recua: rc, calor: 1 - rc, ameaca: !liga });
    const cx = 160, cy = 1040, puxa = suave(faixa(k, 0.2, 0.35));
    ar(ctx, cx - 70, cy - 90, 140, 180, 12, '#3a4258'); listras(cx - 70, cy + 70, 140, 20); ar(ctx, cx - 58, cy - 78, 116, 60, 6, liga ? '#1f6a4a' : '#5a1a20');
    texto(liga ? 'LIGADO' : 'DESL.', cx, cy - 48, 18, '#ffffff', { contorno: false });
    const al = { x: cx + 20, y: cy + lerp(-10, 50, puxa) }; ln(ctx, cx, cy + 10, al.x, al.y, 10, '#c3c9d4'); el(ctx, al.x, al.y, 14, 14, '#e04f5f');
    operario(tags, h, 300, 1300, 3.2, { dir: -1, mF: al, mT: { x: al.x + 20, y: al.y + 30 }, incl: -0.1, boca: liga ? 'aberta' : 'o' }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(liga ? 'HOLOFOTES PISCANDO!' : 'CONTRA-ATAQUE!', 160, liga ? '#ffffff' : COR.alerta, 40); };
  };
  // "e o rover avançando de faróis acesos": o rover entra pela esquerda com os faróis em feixe; o Rastejante ameaça com
  // as mandíbulas, mas a luz bate nos olhos e ele levanta a frente, recuando
  CENAS.rubRover = (t, k) => {
    const hz = 820, q = suave(faixa(k, 0, 0.75));
    ceuMarte(hz, ['#1e1430', '#5a2e3a', '#a0583e']); morros(hz - 10, '#6a3428', 70, 9);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#6a3424', '#22100a')); chaoMarte(hz, 27, false);
    const rx = lerp(-200, 250, q), ry = 1290, E = 15;
    // feixes dos faróis (por baixo do rover e do bicho)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const dy of [-40, 0]) { const g = ctx.createLinearGradient(rx + 13 * E, 0, W, 0); g.addColorStop(0, 'rgba(255,250,220,0.55)'); g.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(rx + 13 * E, ry - 6 * E + dy); ctx.lineTo(W + 40, ry - 330 + dy); ctx.lineTo(W + 40, ry + 140 + dy); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const rc = clamp((k - 0.4) * 2.2);
    rastejante(lerp(880, 960, rc), 1250, 125, -1, t, { recua: rc, ameaca: rc < 0.6, calor: 0.3, anda: rc > 0.2 ? 0.6 : 0 });
    ctx.save(); ctx.translate(rx, ry); ctx.scale(E, E); ARTE.roverNovo(ctx, 0, 0, 1, t, q < 1, true); ctx.restore();
    for (const dy of [-40, 0]) { luz(rx + 13.4 * E, ry - 6 * E + dy, 90, 'rgba(255,250,220,1)', 0.9); el(ctx, rx + 13.4 * E, ry - 6 * E + dy, 12, 10, '#ffffff'); }
    poeiraNoAr(t, 20);
    return () => selo(rc > 0.5 ? 'CEGO DE TANTA LUZ!' : 'FARÓIS NA CARA DELE!', 160, '#fff2b0', 38);
  };
  // "Cego de tanta luz, o bicho recua para o cânion": ele dá meia-volta e corre para a fenda do cânion no horizonte,
  // encolhendo até sumir lá dentro; colonos saem das casas aliviados
  CENAS.rubFoge = (t, k) => {
    const tags = [], hz = 820, q = suave(faixa(k, 0, 0.75));
    ceuMarte(hz, ['#3a2440', '#a0583e', '#e89a62']); el(ctx, 300, 260, 34, 34, '#ffe0b0');
    morros(hz - 10, '#a85c3c', 80, 9);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#b0603c', '#4a2418')); chaoMarte(hz, 25, false);
    // a fenda do cânion: um corte escuro no chão, com a parede iluminada de um lado
    pol(ctx, [[560, hz + 6], [1080, hz - 4], [1080, hz + 120], [820, hz + 70], [640, hz + 40]], '#2a120c');
    pol(ctx, [[560, hz + 6], [1080, hz - 4], [1080, hz + 22], [620, hz + 18]], '#d08050');
    pol(ctx, [[640, hz + 40], [820, hz + 70], [1080, hz + 120], [1080, hz + 136], [800, hz + 86]], '#8a4428');
    const lx = lerp(460, 860, q), ly = lerp(1200, hz + 60, q), ls = lerp(110, 7, q);
    particulas(26, (i, a, b) => { const u = (t * 1.2 + a) % 1; ctx.globalAlpha = (1 - u) * 0.5 * (1 - q * 0.6); el(ctx, lx - 1.2 * ls + (b - 0.5) * 2 * u * ls, ly - u * 60, 0.3 * ls + u * 40, 0.2 * ls + u * 26, '#d89a6a'); });
    ctx.globalAlpha = 1;
    ctx.save(); ctx.globalAlpha = 1 - faixa(k, 0.9, 1); rastejante(lx, ly, ls, 1, t, { corre: 1, calor: 0 }); ctx.restore();
    casaDomo(150, 1180, 170, t); casaDomo(1000, 1230, 200, t);
    // os colonos só saem das casas quando o bicho já está longe
    const [a, b] = equipe(['guarda', 'engenharia', 'botanica'], 2, 2), sai = faixa(k, 0.55, 0.9);
    ctx.save(); ctx.globalAlpha = faixa(k, 0.5, 0.6);
    operario(tags, a, 200 + sai * 100, 1300, 2.6, { dir: 1, maoF: { x: 30, y: -96 }, boca: 'sorri' }, t);
    operario(tags, b, 960 - sai * 110, 1330, 2.6, { dir: -1, maoF: { x: 26, y: -60 + Math.sin(t * 6) * 20 }, boca: 'riso' }, t);
    ctx.restore();
    poeiraNoAr(t, 24);
    return () => { soltarTags(tags, faixa(k, 0.6, 0.7)); selo(q > 0.8 ? 'NINGUÉM SE MACHUCOU' : 'DE VOLTA PRO CÂNION', 160, COR.ok, 38); };
  };

  // ------------------------------------------------------------------ ep. 22 · ESTUDO: A PEDRA E A PLACA FRENTE A FRENTE
  // a sala escura do Laboratório (a mesma cor da cena da pedra do ep. 19), mesa de testes com tampo claro
  function salaLab(t) {
    salaNova({ parede: '#4a5878', parede2: '#283150', faixa: '#22b59a', piso: '#39435a' });
    equipSala(t, true, [[50, 330], [860, 330]]);
  }
  function mesaTeste(x, y, w) {
    sombra(x, y + 270, w * 0.55, 0.3);
    ar(ctx, x - w / 2, y, w, 34, 10, '#c3c9d4'); rt(ctx, x - w / 2, y + 6, w, 6, 'rgba(255,255,255,0.5)');
    rt(ctx, x - w / 2 + 30, y + 34, 24, 230, '#5d6575'); rt(ctx, x + w / 2 - 54, y + 34, 24, 230, '#5d6575'); rt(ctx, x - w / 2 + 30, y + 170, w - 60, 14, '#4a5262');
  }
  /** A placa da cratera com os riscos acendendo: acende 0..1 (risco por risco), linhas 0..1 (atravessam o metal). */
  function placaAcesa(x, y, s, t, acende, linhas, pisca) {
    metalPlaca(x, y, s, 0, t, pisca);
    if (acende <= 0 && linhas <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(s, s);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-120, -46); ctx.lineTo(104, -58); ctx.lineTo(128, 30); ctx.lineTo(-112, 52); ctx.closePath(); ctx.clip();
    const cor = 'rgba(120,255,230,1)', vivo = 0.75 + 0.25 * batida(t);
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = clamp(acende * 9 - i); if (a <= 0) break;
      const bx = -84 + i * 20, by = -6 + (i % 2) * 6;
      for (const [lw, al] of [[9, 0.25], [3.6, 1]]) { ctx.strokeStyle = cor; ctx.globalAlpha = a * al * vivo; ctx.lineWidth = lw; ctx.beginPath();
        ctx.moveTo(bx, by - 14); ctx.lineTo(bx + (hashN(i, 7) - 0.5) * 14, by + 4); if (hashN(i, 8) > 0.4) ctx.lineTo(bx + 10, by + 14 * (hashN(i, 9) > 0.5 ? 1 : -0.3)); ctx.stroke(); }
    }
    // linhas: saem dos riscos e correm até as bordas da chapa, em ângulos retos (parece circuito, ou parece mapa)
    const rotas = [[[-84, -20], [-84, -44]], [[-44, 8], [-44, 30], [-10, 30], [-10, 48]], [[-4, -20], [-4, -36], [40, -36], [40, -56]],
      [[16, 8], [60, 8], [60, 26], [126, 26]], [[-64, 8], [-100, 8], [-100, -10], [-122, -10]], [[96, -40], [96, -20], [70, -18]], [[-60, 26], [-60, 46]]];
    rotas.forEach((r, j) => {
      const a = clamp(linhas * rotas.length - j); if (a <= 0) return;
      let resto = a * r.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0);
      for (const [lw, al] of [[8, 0.25], [3, 1]]) {
        ctx.strokeStyle = cor; ctx.globalAlpha = al * vivo; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(r[0][0], r[0][1]);
        let sobra = resto;
        for (let i = 1; i < r.length && sobra > 0; i++) { const d = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]), f = Math.min(1, sobra / d);
          ctx.lineTo(lerp(r[i - 1][0], r[i][0], f), lerp(r[i - 1][1], r[i][1], f)); sobra -= d; }
        ctx.stroke();
      }
    });
    ctx.restore(); ctx.restore(); ctx.globalAlpha = 1;
    luz(x, y, 260 * s * 0.5, 'rgba(90,255,220,1)', 0.25 * Math.max(acende, linhas));
  }
  function caixaForrada(x, y, w, h, tampa) {   // estojo de transporte: espuma cinza por dentro, tampa que abre para trás
    sombra(x, y + h / 2 + 6, w * 0.55, 0.3);
    ar(ctx, x - w / 2, y - h / 2, w, h, 14, '#2b2f3a'); ar(ctx, x - w / 2 + 12, y - h / 2 + 12, w - 24, h - 24, 10, '#4a4f5c');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) el(ctx, x - w / 2 + 34 + i * (w - 60) / 7, y - h / 2 + 30 + j * (h - 60) / 2, 7, 5, '#3a3f4b');
    rt(ctx, x - 40, y + h / 2 - 8, 80, 10, '#e8742a');
    if (tampa < 1) { const th = h * (1 - tampa); ar(ctx, x - w / 2 - 4, y - h / 2 - 6 - (h - th) * 0.1, w + 8, th + 6, 14, '#22262e'); rt(ctx, x - w / 2 + 20, y - h / 2 + th * 0.45, w - 40, 6, '#3a3f4b'); ar(ctx, x - 50, y - h / 2 - 22, 100, 18, 8, '#5d6575'); }
    else ar(ctx, x - w / 2 - 4, y - h / 2 - 70, w + 8, 64, 14, '#22262e');
  }
  // "A placa da cratera entra no Laboratório, dentro de uma caixa forrada, e vai para a mesa de testes": dois colonos
  // trazem o estojo pelas alças, põem na mesa e abrem; a placa aparece deitada na espuma
  CENAS.estudoTraz = (t, k) => {
    const tags = [], [a, b] = equipe(['ciencia', 'geologia'], 2, 0);
    salaLab(t); mesaTeste(700, 960, 560);
    const anda = suave(faixa(k, 0, 0.5)), desce = suave(faixa(k, 0.5, 0.65)), abre = suave(faixa(k, 0.66, 0.85));
    const cx = lerp(260, 700, anda), cy = lerp(880, 920, desce) + (anda < 1 ? Math.sin(t * 8) * 4 : 0), w = 320, h = 90;
    if (abre > 0.3) { ctx.save(); ctx.globalAlpha = clamp((abre - 0.3) * 2); metalPlaca(cx, cy - 8, 1.0, 0, t, batida(t) * 0.5); ctx.restore(); }
    caixaForrada(cx, cy, w, h, abre);
    const solta = desce >= 1, s = 3.1;
    if (!solta) {
      operario(tags, a, cx - w / 2 - 70, CHAO, s, { dir: 1, anda: anda < 1 ? t * 5 : 0, mF: { x: cx - w / 2 + 6, y: cy - 6 }, mT: { x: cx - w / 2 + 14, y: cy + 4 }, incl: 0.1 }, t);
      operario(tags, b, cx + w / 2 + 70, CHAO, s, { dir: -1, anda: anda < 1 ? t * 5 : 0, mF: { x: cx + w / 2 - 6, y: cy - 6 }, mT: { x: cx + w / 2 - 14, y: cy + 4 }, incl: 0.1 }, t);
    } else {
      operario(tags, a, cx - w / 2 - 90, CHAO, s, { dir: 1, mF: { x: cx - 40, y: cy - h / 2 - 30 }, incl: 0.25, boca: 'o' }, t);
      operario(tags, b, cx + w / 2 + 100, CHAO, s, { dir: -1, maoF: { x: 20, y: -70 }, incl: 0.2, boca: 'o' }, t);
    }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(abre > 0.5 ? 'A PLACA NO LABORATÓRIO' : 'CAIXA FORRADA', 160, '#7fffe0', 38); };
  };
  // "a limpeza: pincel macio e ar comprimido, nada de água": a placa de perto, a poeira cobrindo os riscos; um pincel
  // passa da esquerda para a direita e o bico de ar sopra atrás dele, e os riscos vão aparecendo
  CENAS.estudoLimpa = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#2a3348', '#12161f'));
    ar(ctx, 40, 360, W - 80, 820, 40, '#c3c9d4'); ar(ctx, 60, 380, W - 120, 780, 30, '#aeb6c4');
    luz(540, 300, 700, 'rgba(255,250,230,0.5)', 0.5);
    const px = 540, py = 770, s = 3.6, varre = faixa(k, 0.05, 0.9), sx = lerp(80, 1000, varre);
    metalPlaca(px, py, s, 0, t, 0);
    ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W - sx, H); ctx.clip();   // poeira só onde o pincel ainda não passou
    particulas(220, (i, a, b, c) => { ctx.globalAlpha = 0.55 + c * 0.3; el(ctx, 100 + a * 880, 570 + b * 400, 14 + c * 26, 8 + c * 14, i % 3 ? '#9a6a4a' : '#b8825a'); });
    ctx.restore(); ctx.globalAlpha = 1;
    // poeira saindo no ar, atrás do pincel
    particulas(30, (i, a, b) => { const u = (t * 1.6 + a) % 1; ctx.globalAlpha = (1 - u) * 0.6; el(ctx, sx - 40 - u * 260, 700 + (b - 0.5) * 300 - u * 120, 6 + u * 10, 5 + u * 8, '#c08a62'); });
    ctx.globalAlpha = 1;
    // braços com luva: o pincel (mão de cima) e o bico de ar (mão de baixo), entrando pela borda
    const pin = { x: sx, y: 700 + Math.sin(t * 9) * 30 }, bic = { x: sx - 160, y: 900 };
    ln(ctx, W + 40, 300, pin.x + 120, pin.y - 120, 70, '#e8ebf1'); el(ctx, pin.x + 110, pin.y - 110, 44, 40, '#2a3140');
    ctx.save(); ctx.translate(pin.x, pin.y); ctx.rotate(-0.7); ar(ctx, 0, -12, 150, 24, 10, '#c9763a'); rt(ctx, -20, -16, 24, 32, '#c3c9d4');
    for (let i = 0; i < 9; i++) ln(ctx, -20, -14 + i * 3.5, -70, -20 + i * 5, 3, '#f0e6c8'); ctx.restore();
    ln(ctx, -40, 1300, bic.x - 120, bic.y + 80, 70, '#e8ebf1'); el(ctx, bic.x - 110, bic.y + 70, 44, 40, '#2a3140');
    ctx.save(); ctx.translate(bic.x, bic.y); ctx.rotate(-0.4); ar(ctx, -110, -18, 110, 36, 12, '#3a4258'); rt(ctx, 0, -6, 70, 12, '#aeb4c0'); ctx.restore();
    mangueira({ x: bic.x - 110, y: bic.y + 10 }, { x: -20, y: 1180 }, '#e04f5f');
    particulas(12, (i, a) => { const u = (t * 4 + a) % 1; ctx.globalAlpha = (1 - u) * 0.5; el(ctx, bic.x + 70 + u * 120, bic.y - 26 - u * 50, 8 + u * 14, 4 + u * 6, '#ffffff'); });
    ctx.globalAlpha = 1;
    return () => { selo('LIMPEZA SEM ÁGUA', 160, '#bfeaff', 40); texto(`${Math.round(varre * 9)} / 9 RISCOS À MOSTRA`, W / 2, 1180, 28, '#ffffff'); };
  };
  // "o braço robótico leva a pedra para perto da placa. Dez centímetros... cinco... dois...": de lado, na mesa, a placa
  // em pé no suporte à direita; o braço vem da esquerda com a pedra na garra; régua e contador; as duas luzes piscam
  // cada vez mais rápido e em sincronia; quem controla o braço fica atrás, com o tablet
  CENAS.estudoAproxima = (t, k) => {
    const tags = [], [op] = equipe(['robotica', 'ciencia'], 1, 1);
    salaLab(t); mesaTeste(560, 1000, 960);
    // (dono 17/12) movimento contínuo, sem contagem: a distância é um número real e o braço desliza; um tremor leve de
    // motor fino na garra; a pedra pisca cada vez mais rápido conforme chega perto
    const dist = lerp(10, 0.6, suave(faixa(k, 0.04, 0.98))), ritmo = 1 + (10 - dist) * 0.25, p = batida(t * ritmo);
    // a placa em pé no suporte
    rt(ctx, 780, 960, 120, 40, '#5d6575'); rt(ctx, 830, 740, 20, 230, '#7d8597');
    ctx.save(); ctx.translate(840, 760); ctx.rotate(Math.PI / 2 - 0.12); metalPlaca(0, 0, 1.25, 0, t, p); ctx.restore();
    // o braço: base na mesa, ombro, cotovelo, garra com a pedra
    const gx = 800 - 40 - dist * 30, gy = 760 + Math.sin(t * 23) * 0.8, base = { x: 180, y: 1000 }, omb = { x: 180, y: 860 };
    const cot = ik(omb.x, omb.y, gx - 60, gy, 300, 280, -1);
    ar(ctx, base.x - 70, base.y - 40, 140, 44, 10, '#e8742a'); listras(base.x - 70, base.y - 10, 140, 12);
    ln(ctx, base.x, base.y - 30, omb.x, omb.y, 46, '#c3c9d4'); el(ctx, omb.x, omb.y, 34, 34, '#5d6575');
    ln(ctx, omb.x, omb.y, cot.x, cot.y, 40, '#e8ebf1'); el(ctx, cot.x, cot.y, 28, 28, '#5d6575'); ln(ctx, cot.x, cot.y, gx - 60, gy, 34, '#e8ebf1');
    el(ctx, gx - 60, gy, 22, 22, '#3a3f4b'); ln(ctx, gx - 50, gy - 14, gx - 10, gy - 40, 10, '#3a3f4b'); ln(ctx, gx - 50, gy + 14, gx - 10, gy + 40, 10, '#3a3f4b');
    pedraBrilho(gx, gy + 30, 42, p);
    // um feixe fino de laser de medição entre a pedra e a placa (sem números)
    ctx.save(); ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 8); ln(ctx, gx + 40, gy + 30, 780, gy + 30, 3, '#ff5a5a'); ctx.restore();
    // quem controla, atrás da mesa, à direita
    const tab = { x: 930, y: 1030 };
    operario(tags, op, 1000, CHAO, 2.6, { dir: -1, mF: { x: tab.x - 20, y: tab.y }, mT: { x: tab.x + 18, y: tab.y + 6 }, incl: 0.25 }, t);
    ferramenta('tablet', tab, 0.1, 2.6, { tela: '#123a5a', linhas: true });
    return () => {
      soltarTags(tags, faixa(k, 0.02, 0.1)); selo('DEVAGAR...', 160, COR.ouro, 40);
    };
  };
  // "Encostou! Os riscos da placa acendem, um por um, e formam linhas que atravessam o metal inteiro": a placa enorme;
  // a pedra encosta pela esquerda com um clarão; os 9 riscos acendem em fila e as linhas correm até as bordas
  CENAS.estudoAcende = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#0c1220', '#04060c'));
    const clarao = 1 - faixa(k, 0, 0.12), acende = faixa(k, 0.1, 0.55), linhas = faixa(k, 0.5, 0.95), p = batida(t * 1.8);
    luz(540, 760, 900, 'rgba(60,220,190,1)', 0.15 + 0.35 * Math.max(acende, linhas));
    placaAcesa(600, 760, 3.7, t, acende, linhas, p);
    pedraBrilho(110, 820, 70, p);
    if (clarao > 0) { ctx.save(); ctx.globalAlpha = clarao * 0.85; rt(ctx, 0, 0, W, H, '#d8fff5'); ctx.restore(); }
    particulas(40, (i, a, b, c) => { const u = (t * 0.6 + a) % 1; ctx.globalAlpha = (1 - u) * 0.6 * Math.max(acende, linhas); el(ctx, 140 + b * 880, 1000 - u * 520, 2 + c * 3, 2 + c * 3, '#9dffe9'); });
    ctx.globalAlpha = 1;
    return () => { selo(linhas > 0.2 ? 'LINHAS NO METAL' : 'ENCOSTOU!', 160, '#7fffe0', 44); texto(`RISCOS ACESOS: ${Math.round(acende * 9)} / 9`, W / 2, 1180, 30, '#ffffff'); };
  };
  // "Ninguém sabe o que essas linhas querem dizer. A equipe fotografou tudo": a mesa de longe, a placa acesa deitada,
  // a Lia de um lado com o tablet fotografando (flash) e outro colono do outro lado, de braços cruzados, pensando; a
  // foto aparece grande na tela do tablet; a pedra continua piscando ao lado da placa
  CENAS.estudoFoto = (t, k) => {
    const tags = [], [c] = equipe(['ciencia', 'geologia'], 1, 2), p = batida(t * 1.8);
    salaLab(t); mesaTeste(560, 980, 620);
    placaAcesa(560, 930, 1.3, t, 1, 1, p); pedraBrilho(330, 960, 26, p);
    const tab = { x: 300, y: 1000 }, foto = Math.floor(t * 0.9) % 2 === 0 && (t * 0.9) % 1 < 0.08;
    gente(200, CHAO + 6, 3.4, { ...LIA, dir: 1, maoF: { x: 30, y: -86 }, maoT: { x: 34, y: -80 }, incl: 0.1, boca: 'o' });
    ferramenta('tablet', { x: 300, y: CHAO - 290 }, 0, 3.4, { tela: '#16304a' });
    if (foto) { luz(300, CHAO - 290, 600, 'rgba(255,255,255,1)', 0.9); ctx.save(); ctx.globalAlpha = 0.25; rt(ctx, 0, 0, W, H, '#ffffff'); ctx.restore(); }
    operario(tags, c, 900, CHAO, 3.2, { dir: -1, maoF: { x: 14, y: -64 }, maoT: { x: 22, y: -66 }, incl: 0.15, boca: 'o' }, t);
    void tab;
    return () => {
      soltarTags(tags, faixa(k, 0.02, 0.1)); tagNome({ nome: 'Doutora Lia', rede: '' }, 200, CHAO - 470, faixa(k, 0.02, 0.1));
      const fa = suave(faixa(k, 0.35, 0.55));
      if (fa > 0) { ctx.save(); ctx.globalAlpha = fa; ar(ctx, 150, 260, 780, 440, 22, '#e8ebf1'); ar(ctx, 170, 280, 740, 360, 12, '#0c1220');
        ctx.beginPath(); ctx.rect(170, 280, 740, 360); ctx.clip(); placaAcesa(540, 460, 2.6, t, 1, 1, p); ctx.restore();
        ctx.save(); ctx.globalAlpha = fa; texto('FOTO 1 DE 48', 540, 672, 22, '#2a3140', { contorno: false }); ctx.restore(); }
      selo('NINGUÉM SABE O QUE É', 160, '#7fffe0', 40);
    };
  };

  // ------------------------------------------------------------------ ep. 23 · O SOCORRO E O ROBÔ QUE ACORDOU
  // Geografia fixa em todas as cenas: NORTE = para a esquerda (rover saindo) e, no mapa, para cima; LESTE = para a direita.
  const VERDE_PLACA = '#7fffe0';
  /**
   * Robozinho reserva: pernas curtas, corpo branco com faixa laranja, bateria amarela nas costas, visor com dois olhos
   * da mesma cor dos riscos da placa. Pés em (x, y); altura ~84 unidades.
   * o: { dir, olhos 0..1, braco 0..1 (levanta e aponta para a frente), anda (fase), cabeca (rad), bateria, treme }
   */
  function reserva(x, y, s, o, t) {
    const d = o.dir || 1, ol = clamp(o.olhos ?? 1), bob = o.anda ? Math.abs(Math.sin(o.anda)) * 1.6 : 0, tr = (o.treme || 0) * Math.sin(t * 60);
    sombra(x, y + 2, 22 * s, 0.3);
    ctx.save(); ctx.translate(x + tr * s, y); ctx.scale(s * d, s); ctx.lineJoin = 'round';
    const p = o.anda ? Math.sin(o.anda) * 7 : 0;
    // braço de trás
    ln(ctx, -9, -46 - bob, -13 + p * 0.4, -26 - bob, 5, '#8e96a6'); el(ctx, -13 + p * 0.4, -24 - bob, 4, 4, '#5d6575');
    for (const [px, cor] of [[-7 - p, '#8e96a6'], [7 + p, '#aeb4c0']]) {   // pernas e pés
      ln(ctx, px * 0.55 + (px < 0 ? -2 : 2), -20 - bob, px, -5, 6, cor); el(ctx, px * 0.8, -13 - bob / 2, 3.6, 3.6, '#5d6575');
      ar(ctx, px - 7, -6, 16, 7, 3, '#3a3f4b'); rt(ctx, px - 7, -1, 16, 2, '#22262e');
    }
    ctx.translate(0, -bob);
    // bateria nas costas (ou o encaixe vazio)
    if (o.bateria === false) { ar(ctx, -22, -47, 7, 22, 2, '#1b1e26'); for (let i = 0; i < 3; i++) rt(ctx, -20, -43 + i * 6, 4, 2, '#d9a441'); }
    else { ar(ctx, -26, -48, 11, 24, 3, '#c9971a'); ar(ctx, -26, -48, 9, 24, 3, '#f2c230'); rt(ctx, -24, -44, 5, 2, '#2a2d36'); rt(ctx, -24, -40, 5, 2, '#2a2d36'); }
    // corpo
    ar(ctx, -17, -52, 34, 34, 8, '#8e96a6'); ar(ctx, -17, -52, 31, 33, 8, '#e8ebf1'); rt(ctx, -17, -32, 32, 5, '#e8742a'); rt(ctx, -17, -27, 32, 1.4, '#9a4412');
    ar(ctx, 0, -48, 11, 12, 2, '#2a3140');
    for (let i = 0; i < 3; i++) rt(ctx, 2, -46 + i * 3.4, 3 + ((i * 5) % 5), 1.6, ol > 0.3 ? VERDE_PLACA : '#3f4a5c');
    for (const [q, w] of [[-13, -48], [-13, -22], [11, -22]]) el(ctx, q, w, 1.2, 1.2, '#7d8597');
    rt(ctx, -11, -45, 7, 1.6, '#c3c9d4'); rt(ctx, -11, -42, 5, 1.6, '#c3c9d4');
    // cabeça
    ctx.save(); ctx.translate(1, -53); ctx.rotate(o.cabeca || 0);
    rt(ctx, -4, -5, 8, 7, '#5d6575'); ar(ctx, -17, -31, 35, 27, 9, '#8e96a6'); ar(ctx, -17, -31, 32, 26, 9, '#f2f4f8'); ar(ctx, -10, -26, 27, 17, 6, '#0f1626');
    ln(ctx, -8, -31, -11, -41, 2, '#7d8597'); el(ctx, -11, -42, 2.6, 2.6, ol > 0.3 ? VERDE_PLACA : '#5d6575');
    const pisca = (t % 3.4) < 0.1 && ol >= 1 ? 0.15 : 1;
    for (const ex of [-2, 10]) {
      el(ctx, ex, -17.5, 4, 5, '#1c2740'); if (ol <= 0) continue;
      ctx.save(); ctx.globalAlpha = Math.min(1, ol * 1.4); el(ctx, ex, -17.5, 3.4, 4.6 * ol * pisca, VERDE_PLACA); el(ctx, ex + 1, -19, 1, 1.3 * pisca, '#ffffff'); ctx.restore();
    }
    rt(ctx, -8, -25, 12, 1.5, 'rgba(255,255,255,0.35)');
    if (ol > 0.05) luz(4, -17, 42, 'rgba(90,255,220,1)', 0.45 * ol);
    ctx.restore();
    // braço da frente: solto ao lado do corpo ou esticado, com um dedo apontando
    const b = suave(o.braco || 0), ang = lerp(Math.PI / 2 + (o.anda ? Math.sin(o.anda + 2) * 0.35 : 0.08), -0.1, b), ox = 9, oy = -45;
    const cx = ox + Math.cos(ang) * 14, cy = oy + Math.sin(ang) * 14, mx = ox + Math.cos(ang) * 28, my = oy + Math.sin(ang) * 28;
    ln(ctx, ox, oy, cx, cy, 6.4, '#5d6575'); ln(ctx, ox, oy, cx, cy, 5, '#c3c9d4'); ln(ctx, cx, cy, mx, my, 5.8, '#5d6575'); ln(ctx, cx, cy, mx, my, 4.4, '#dfe3ea');
    el(ctx, ox, oy, 4.6, 4.6, '#e8742a'); el(ctx, cx, cy, 3, 3, '#5d6575'); el(ctx, mx, my, 4, 4, '#3a3f4b');
    ln(ctx, mx, my, mx + Math.cos(ang) * 9, my + Math.sin(ang) * 9, 2.6, '#3a3f4b'); ln(ctx, mx, my, mx + Math.cos(ang + 0.9) * 5, my + Math.sin(ang + 0.9) * 5, 2.4, '#3a3f4b');
    ctx.restore();
  }
  const ENZO = () => (EP.mundo.andarilhos || []).find((a) => /enzogabriel/i.test(a.handle)) || EP.mundo.colonos[1];
  const DANIEL = () => ({ ...((EP.mundo.andarilhos || []).find((a) => /danielsilva/i.test(a.handle)) || EP.mundo.colonos[2]), nome: 'Daniel Silva' });
  const cilindro = (x, y, s) => {
    ar(ctx, x - 9 * s, y - 34 * s, 18 * s, 34 * s, 7 * s, '#3d6ea8'); ar(ctx, x - 9 * s, y - 34 * s, 7 * s, 34 * s, 6 * s, '#7fa9d8');
    rt(ctx, x - 9 * s, y - 22 * s, 18 * s, 4 * s, '#ffffff'); ar(ctx, x - 4 * s, y - 40 * s, 8 * s, 7 * s, 2, '#aeb4c0');
  };
  // quem saiu no resgate não aparece no resto do dia
  const time23 = (cargos, n, off = 0) => equipe(cargos, n + 4, off).filter((p) => !/enzogabriel|danielsilva/i.test(p.handle || '')).slice(0, n);
  const feixeRover = (x, y, alc) => {   // farol para a esquerda
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x, 0, x - alc, 0); g.addColorStop(0, 'rgba(255,246,210,0.55)'); g.addColorStop(1, 'rgba(255,246,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - alc, y - alc * 0.17); ctx.lineTo(x - alc, y + alc * 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
  };

  // "Pedido de socorro! O VinnY e o Batata chamaram do deserto": do 1º quadro, a sala de rádio em alerta vermelho; no
  // telão, o ponto da baliza pulsando no norte; a Vega debruçada no microfone, a onda do rádio tremendo
  CENAS.socorroRadio = (t) => {
    const pul = (t * 1.1) % 1, verm = 0.5 + 0.5 * Math.sin(t * 7);
    rt(ctx, 0, 0, W, H, grad(0, H, '#2a1420', '#140a14'));
    for (let x = 20; x < W; x += 266) ar(ctx, x, 60, 246, 1120, 20, 'rgba(255,255,255,0.03)');
    for (const lx of [90, 990]) { ar(ctx, lx - 36, 232, 72, 26, 8, '#3a3f4b'); el(ctx, lx, 232, 30, 26, '#ff3b4a'); luz(lx, 232, 560, 'rgba(255,40,60,1)', 0.25 + verm * 0.45); }
    // o telão
    ar(ctx, 70, 270, 940, 640, 34, '#0a0d14'); ar(ctx, 90, 290, 900, 600, 24, '#0b2130');
    ctx.save(); ctx.beginPath(); ctx.roundRect(90, 290, 900, 600, 24); ctx.clip();
    for (let i = 0; i < 12; i++) { ln(ctx, 90 + i * 82, 290, 90 + i * 82, 890, 1.5, 'rgba(110,210,255,0.14)'); ln(ctx, 90, 290 + i * 60, 990, 290 + i * 60, 1.5, 'rgba(110,210,255,0.14)'); }
    ctx.strokeStyle = 'rgba(230,150,100,0.35)'; ctx.lineWidth = 4;
    for (let j = 0; j < 6; j++) { ctx.beginPath(); for (let x = 90; x <= 990; x += 20) ctx.lineTo(x, 470 + j * 52 + Math.sin(x * 0.011 + j) * 22); ctx.stroke(); }
    const bx = 610, by = 430, cx = 560, cy = 800;
    for (let i = 0; i < 3; i++) { const q = (pul + i / 3) % 1; ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ff4a5a'; ctx.lineWidth = 9 * (1 - q) + 2; ctx.beginPath(); ctx.arc(bx, by, 24 + q * 190, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1; el(ctx, bx, by, 24, 24, '#ff4a5a'); el(ctx, bx, by, 11, 11, '#ffffff'); luz(bx, by, 220, 'rgba(255,60,80,1)', 0.7);
    ctx.setLineDash([16, 14]); ln(ctx, cx, cy - 34, bx, by + 34, 5, 'rgba(255,255,255,0.65)'); ctx.setLineDash([]);
    ctx.fillStyle = '#bfeaff'; for (const [dx, r] of [[-34, 20], [0, 28], [36, 18]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy, r, r * 0.9, 0, Math.PI, 0); ctx.fill(); }
    ctx.restore();
    // a Vega debruçada e, na frente, a mesa do rádio com a onda da transmissão
    gente(250, 1500, 5.2, { ...VEGA, dir: 1, tronco: 0.24, boca: Math.floor(t * 6) % 2 ? 'o' : 'aberta', maoF: { x: 44, y: -76 }, maoT: { x: 34, y: -72 } });
    ar(ctx, 600, 960, 420, 180, 18, '#22262e'); ar(ctx, 620, 978, 380, 104, 10, '#0b1a14');
    ctx.strokeStyle = '#ff6a7a'; ctx.lineWidth = 6; ctx.beginPath(); for (let x = 630; x < 990; x += 6) ctx.lineTo(x, 1030 + Math.sin(x * 0.21 + t * 24) * 34 * Math.abs(Math.sin(x * 0.02 + t * 5))); ctx.stroke();
    for (let i = 0; i < 6; i++) el(ctx, 646 + i * 64, 1110, 9, 9, ['#ff5a5a', '#ffc83d', '#4ed37a'][(i + Math.floor(t * 4)) % 3]);
    ln(ctx, 520, 1140, 480, 1040, 8, '#aeb4c0'); ar(ctx, 450, 984, 54, 68, 20, '#3a3f4b'); for (let i = 0; i < 4; i++) rt(ctx, 457, 996 + i * 13, 40, 3, '#7d8597');
    ar(ctx, -20, 1132, W + 40, 60, 12, '#5a5468'); rt(ctx, 0, 1184, W, H - 1184, grad(1184, H, '#2c2836', '#120e18')); for (let x = 60; x < W; x += 240) ar(ctx, x, 1230, 200, 420, 14, 'rgba(255,255,255,0.03)');
    ctx.save(); ctx.globalAlpha = 0.1 * verm; rt(ctx, 0, 0, W, H, '#ff2038'); ctx.restore();
    return () => {
      selo('PEDIDO DE SOCORRO', 160, COR.alerta, 48);
      texto('NORTE', 190, 344, 28, '#ffffff', { contorno: false }); ln(ctx, 275, 362, 275, 328, 5, '#ffffff'); ln(ctx, 275, 328, 265, 340, 5, '#ffffff'); ln(ctx, 275, 328, 285, 340, 5, '#ffffff');
      texto('VINNY E BATATA', bx + 10, by + 76, 28, '#ffb0b8', { maxW: 420 }); texto('COLÔNIA', cx, cy + 34, 22, '#bfeaff', { contorno: false }); texto('45 KM', 740, 660, 38, '#ffffff');
    };
  };
  // "um robô da colônia acordou sozinho!": o rosto do robozinho no escuro; os olhos falham, falham, e acendem de uma vez
  CENAS.roboOlhos = (t, k) => {
    const f = faixa(k, 0.18, 0.5), ol = k > 0.5 ? 1 : f > 0 && Math.sin(t * 31) > 0.2 ? f * 0.7 : 0;
    rt(ctx, 0, 0, W, H, grad(0, H, '#141c2c', '#06080e'));
    for (let i = 0; i < 5; i++) { ar(ctx, 60 + i * 200, 260, 160, 760, 12, 'rgba(120,140,180,0.07)'); el(ctx, 90 + i * 200, 300, 5, 5, i % 2 ? '#5a2a30' : '#2a5a40'); }
    if (ol > 0) luz(560, 700, 1000, 'rgba(60,230,200,1)', 0.4 * ol);
    reserva(500, 1690, 14 + k * 0.8, { dir: 1, olhos: ol, cabeca: lerp(0.3, -0.03, suave(faixa(k, 0.45, 0.65))), treme: k > 0.18 && k < 0.6 ? 0.25 : 0 }, t);
    return () => selo(ol >= 1 ? 'QUEM LIGOU ELE?' : '. . .', 160, VERDE_PLACA, 46);
  };

  // "Enzo Gabriel, piloto de rover, sai para o resgate, com o Daniel Silva": a garagem; o Enzo corre com o cilindro de
  // ar nos braços até o rover; o Daniel vem atrás com a maleta de primeiros socorros
  CENAS.resgGaragem = (t, k) => {
    const tags = [], s = 3.5, chao = 1330, q = suave(faixa(k, 0, 0.72));
    rt(ctx, 0, 0, W, chao, grad(0, chao, '#3a4258', '#5d6880'));
    for (let i = 0; i < 9; i++) { rt(ctx, i * 130, 280, 6, chao - 280, 'rgba(0,0,0,0.12)'); rt(ctx, i * 130 + 6, 280, 3, chao - 280, 'rgba(255,255,255,0.06)'); }
    for (const x of [200, 540, 880]) { ar(ctx, x - 110, 236, 220, 24, 12, '#fff6d8'); luz(x, 250, 420, 'rgba(255,240,200,0.6)', 0.5); }
    ar(ctx, 40, 470, 210, 380, 14, '#2a3140');
    for (let i = 0; i < 6; i++) { ar(ctx, 70 + (i * 37) % 60, 484 + i * 60, 60, 26, 5, ['#e8742a', '#8e96a6', '#f2c230'][i % 3]); ln(ctx, 64, 514 + i * 60, 226, 514 + i * 60, 4, '#4a5262'); }
    rt(ctx, 0, chao, W, H - chao, grad(chao, H, '#4a5060', '#1e222c')); listras(0, chao, W, 26); for (let i = 0; i < 6; i++) rt(ctx, 0, chao + 70 + i * i * 22, W, 3, 'rgba(0,0,0,0.2)');
    for (const x of [90, 990]) { el(ctx, x, 330, 24, 22, '#ffb03a'); luz(x + Math.cos(t * 5) * 60, 330, 420, 'rgba(255,160,40,1)', 0.4 + 0.3 * Math.sin(t * 5)); }
    ctx.save(); ctx.translate(760, chao + 70); ctx.scale(24, 24); ARTE.roverNovo(ctx, 0, 0, -1, t, false, null); ctx.restore();   // de frente para a esquerda (norte)
    const e = ENZO(), da = DANIEL(), ex = lerp(-60, 540, q), dx = lerp(-330, 210, q), ye = chao + 110, yd = chao + 170, corre = q < 1;
    const mx = dx + 58, my = yd - 44 * s;
    operario(tags, da, dx, yd, s, { dir: 1, anda: corre ? t * 9 : 0, tronco: 0.12, mF: { x: mx, y: my }, mT: { x: mx - 12, y: my } }, t);
    ar(ctx, mx - 60, my + 4, 120, 82, 12, '#ffffff'); rt(ctx, mx - 60, my + 78, 120, 5, '#c9ced8'); rt(ctx, mx - 9, my + 18, 18, 54, '#e04f5f'); rt(ctx, mx - 27, my + 36, 54, 18, '#e04f5f'); ln(ctx, mx - 20, my + 2, mx + 20, my + 2, 9, '#5d6575');
    const ax = ex + 74, ay = ye - 40 * s;   // o cilindro abraçado contra o peito
    operario(tags, e, ex, ye, s, { dir: 1, anda: corre ? t * 9 + 1 : 0, tronco: 0.1, mT: { x: ax - 6, y: ay - 86 }, mF: { x: ax - 4, y: ay - 20 } }, t);
    cilindro(ax, ay + 10, 4.2); el(ctx, ax - 30, ay - 40, 15, 15, '#dfe3ea');
    return () => { soltarTags(tags, faixa(k, 0.04, 0.12)); selo('EQUIPE DE RESGATE', 160, COR.ouro, 44); };
  };
  // "Faróis acesos, portão aberto, rumo ao norte": de noite, o portão norte sobe e o rover passa por baixo, para a
  // esquerda, com os faróis varrendo a areia; dois colonos acenam em cima do muro
  CENAS.resgPortao = (t, k) => {
    const tags = [], hz = 960, chao = 1290;
    rt(ctx, 0, 0, W, hz, grad(0, hz, '#0a0a20', '#1e1a3a', '#4a2a3a')); estrelas(150, hz - 120); el(ctx, 250, 400, 28, 24, '#c9bfb0'); el(ctx, 380, 330, 13, 12, '#a89c90');
    morros(hz, '#3a1e24', 90, 2); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#5a2e24', '#1c0c0c')); chaoMarte(hz + 60, 5, false);
    const abre = suave(faixa(k, 0, 0.32)), rx = lerp(1300, -330, faixa(k, 0.2, 1) ** 1.2), alt = chao - 740;
    // vão do portão: a luz da colônia lá dentro e a porta subindo
    ar(ctx, 470, 700, 560, chao - 690, 18, '#141220'); ctx.save(); ctx.beginPath(); ctx.rect(490, 740, 520, alt); ctx.clip();
    rt(ctx, 490, 740, 520, alt, grad(740, chao, '#6a5a4a', '#a07850')); luz(750, 1080, 420, 'rgba(255,200,120,1)', 0.5);
    ctx.restore();
    const py = 740 - abre * (alt - 20);   // o farol só passa por baixo da porta
    ctx.save(); ctx.beginPath(); ctx.rect(0, Math.min(py + alt, chao), W, H); ctx.clip(); feixeRover(rx - 262, chao - 180, 900); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(490, 740, 520, alt); ctx.clip(); rt(ctx, 490, py, 520, alt, '#7d8597'); for (let i = 0; i < 8; i++) { rt(ctx, 490, py + i * 72, 520, 5, '#5d6575'); rt(ctx, 490, py + i * 72 + 5, 520, 3, 'rgba(255,255,255,0.2)'); }
    listras(490, py + alt - 34, 520, 34); ctx.restore();
    ctx.save(); ctx.translate(rx, chao + 30); ctx.scale(22, 22); ARTE.roverNovo(ctx, 0, 0, -1, t, k > 0.18, roupa(ENZO().seed).corpo); ctx.restore();
    if (abre > 0.6) luz(rx - 268, chao - 180, 120, 'rgba(255,248,220,1)', 0.9);
    // pilar da direita na frente do rover, viga e luzes
    rt(ctx, 1010, 640, 90, chao - 600, grad(640, chao, '#8e96a6', '#4a5262')); rt(ctx, 410, 600, 690, 100, '#aeb4c0'); rt(ctx, 410, 690, 690, 12, '#5d6575'); listras(410, 600, 690, 18);
    if (rx > 700 || rx < 150) rt(ctx, 430, 690, 60, chao - 670, grad(640, chao, '#9aa2b2', '#4a5262'));
    for (const lx of [460, 1040]) { const on = Math.floor(t * 4) % 2; el(ctx, lx, 588, 16, 14, on ? '#ffb03a' : '#6a4a1a'); luz(lx, 588, 180, 'rgba(255,170,50,1)', on ? 0.6 : 0.1); }
    const [a, b] = time23(['guarda', 'engenharia'], 2, 1);
    operario(tags, a, 610, 602, 2, { dir: -1, maoF: { x: -22, y: -100 + Math.sin(t * 8) * 8 } }, t); operario(tags, b, 890, 602, 2, { dir: -1, maoF: { x: -20, y: -98 + Math.sin(t * 7 + 1) * 8 } }, t);
    poeiraNoAr(t, 30, '#b08a70');
    return () => { soltarTags(tags, faixa(k, 0.04, 0.12)); texto('PORTÃO NORTE', 755, 656, 34, '#1b1530', { contorno: false }); selo('RUMO AO NORTE', 160, COR.ouro, 44); };
  };
  // "quarenta e cinco quilômetros de deserto": o rover pequenininho nas dunas, a luz vermelha da baliza pulsando lá longe
  CENAS.resgDeserto = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, 1000, '#060616', '#141434', '#4a2440')); estrelas(230, 900);
    const pul = 0.5 + 0.5 * Math.sin(t * 5), bx = 200, by = 890;
    const duna = (y, alt, fase, vel, c1, c2) => {
      const f = (x) => y - Math.sin(x * 0.0042 + fase + k * vel) * alt - Math.sin(x * 0.011 + fase * 2 + k * vel * 2) * alt * 0.22;
      ctx.fillStyle = grad(y - alt, y + 420, c1, c2); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, f(x)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); return f;
    };
    duna(955, 32, 1, -0.2, '#4a2030', '#2a1020');
    luz(bx, by, 260, 'rgba(255,40,60,1)', 0.35 + pul * 0.6); el(ctx, bx, by, 7 + pul * 4, 7 + pul * 4, '#ff5a6a');
    const f = duna(1120, 62, 2.6, -0.5, '#7a3a30', '#2e1218'), x = lerp(920, 470, k), y = f(x), inc = Math.atan2(f(x + 30) - f(x - 30), 60);
    for (let i = 1; i < 26; i++) { const q = x + 40 + i * 24; if (q < W) el(ctx, q, f(q) + 8, 8, 3, 'rgba(30,10,14,0.55)'); }
    feixeRover(x - 64, y - 48, 380);
    ctx.save(); ctx.translate(x, y + 4); ctx.rotate(inc); ctx.scale(5.6, 5.6); ARTE.roverNovo(ctx, 0, 0, -1, t, true, roupa(ENZO().seed).corpo); ctx.restore();
    duna(1430, 90, 0.4, -1.3, '#4a2222', '#140808'); poeiraNoAr(t, 40, '#c09a80');
    return () => {
      const cont = k > 0.5; selo(cont ? 'CONTINUA NOS VÍDEOS LONGOS' : '45 KM DE DESERTO', 160, cont ? '#ffffff' : COR.ouro, 40);
      texto('BALIZA', bx, by - 60, 24, '#ffb0b8', { contorno: false }); if (cont) texto('EXPEDIÇÃO NORTE', W / 2, 262, 40, COR.ouro);
    };
  };

  function bateriaMesa(x, y, s, carga) {   // a bateria separada do teste (base em x, y)
    ar(ctx, x - 60 * s, y - 84 * s, 120 * s, 84 * s, 10 * s, '#c9971a'); ar(ctx, x - 60 * s, y - 84 * s, 112 * s, 84 * s, 10 * s, '#f2c230'); rt(ctx, x - 60 * s, y - 24 * s, 116 * s, 8 * s, '#2a2d36');
    ar(ctx, x - 40 * s, y - 70 * s, 74 * s, 34 * s, 5 * s, '#14202e'); for (let i = 0; i < 4; i++) rt(ctx, x + (-34 + i * 17) * s, y - 63 * s, 12 * s, 20 * s, i < carga * 4 ? '#4ed37a' : '#24384a');
    for (const px of [-34, 30]) ar(ctx, x + (px - 9) * s, y - 98 * s, 18 * s, 16 * s, 3 * s, px < 0 ? '#e04f5f' : '#2a3140');
  }
  function cabo(pts, larg, corre, cor = '#2a2d36') {   // cabo grosso por pontos (curva suave); corre 0..1 = a luz andando por ele
    const u = pts.length - 1;
    const tr = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < u; i++) { const f = i === u - 1; ctx.quadraticCurveTo(pts[i].x, pts[i].y, f ? pts[u].x : (pts[i].x + pts[i + 1].x) / 2, f ? pts[u].y : (pts[i].y + pts[i + 1].y) / 2); } };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [c, w] of [['rgba(0,0,0,0.35)', larg + 6], [cor, larg], ['rgba(255,255,255,0.18)', larg * 0.25]]) { ctx.strokeStyle = c; ctx.lineWidth = w; tr(); ctx.stroke(); }
    if (corre > 0) {
      let L = 0; for (let i = 1; i <= u; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      ctx.setLineDash([L * corre, L * 3]);
      for (const [w, a] of [[larg * 1.5, 0.3], [larg * 0.6, 1]]) { ctx.strokeStyle = VERDE_PLACA; ctx.globalAlpha = a; ctx.lineWidth = w; tr(); ctx.stroke(); }
    }
    ctx.restore();
  }
  // "Uma bateria separada, um cabo grosso e um robozinho reserva na outra ponta": um colono põe a bateria na mesa com
  // as duas mãos; o outro, agachado, encaixa o plugue do cabo no peito do robô desligado
  CENAS.placaCabo = (t, k) => {
    const tags = [], [a, b] = time23(['robotica', 'energia', 'engenharia'], 2, 0), s = 3.2;
    salaLab(t); mesaTeste(380, 970, 700);
    rt(ctx, 130, 930, 150, 42, '#5d6575'); placaAcesa(205, 850, 0.95, t, 0.25, 0, batida(t) * 0.5); pedraBrilho(84, 955, 28, batida(t));
    const poe = suave(faixa(k, 0.18, 0.42)), bx = lerp(560, 420, poe), by = lerp(900, 970, poe) - Math.sin(poe * Math.PI) * 60;
    const liga = suave(faixa(k, 0.5, 0.78)), rx = 880, ry = CHAO + 170, alvoX = rx - 30, alvoY = ry - 228;
    const plug = { x: lerp(700, alvoX, liga), y: lerp(CHAO + 40, alvoY, liga) };
    operario(tags, a, bx + 150, CHAO + 10, s, { dir: -1, tronco: 0.1, mF: { x: bx + 56, y: by - 44 }, mT: { x: bx + 40, y: by - 12 }, incl: 0.2 }, t);
    bateriaMesa(bx, by, 1.3, 1);
    if (poe >= 1) cabo([{ x: 290, y: 880 }, { x: 325, y: 960 }, { x: 376, y: 850 }], 14, 0);
    reserva(rx, ry, 5.4, { dir: -1, olhos: 0, cabeca: 0.3 }, t);
    if (k > 0.44) {
      cabo([{ x: 459, y: 850 }, { x: 520, y: 900 }, { x: 470, y: CHAO + 40 }, { x: 520, y: CHAO + 170 }, { x: 700, y: CHAO + 150 }, plug], 22, 0);
      operario(tags, b, 640, CHAO + 180, s, { dir: 1, pose: 'agacha', tronco: 0.12, mF: plug, mT: { x: plug.x - 26, y: plug.y + 14 }, incl: 0 }, t);
      ar(ctx, plug.x - 24, plug.y - 18, 48, 38, 8, '#e8742a');
    }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(k > 0.5 ? 'ROBÔ RESERVA' : k > 0.16 ? 'BATERIA SEPARADA' : 'O GRANDE TESTE', 160, k > 0.5 ? VERDE_PLACA : COR.ouro, 44); };
  };
  // "Três, dois, um... ligou! Os riscos acendem, a luz corre pelo cabo": a placa de perto, a chave na mão da Lia; ela
  // baixa, os riscos acendem em fila e a luz sai pela direita, dentro do cabo
  CENAS.placaLiga = (t, k, c) => {
    const tl = palavraEm(c, /^ligou/i) ?? lerp(c.inicio, c.fim, 0.2), u = t - tl, on = u >= 0;
    const ac = clamp(u / 0.9), li = clamp((u - 0.5) / 0.9), co = clamp((u - 1.1) / 1.0);
    rt(ctx, 0, 0, W, H, grad(0, H, '#111a2c', '#05070d'));
    for (let i = 0; i < 4; i++) ar(ctx, 30 + i * 265, 230, 245, 630, 18, 'rgba(140,170,220,0.05)');
    if (on) luz(480, 640, 1000, 'rgba(60,230,200,1)', 0.15 + 0.35 * ac);
    ar(ctx, 40, 860, W - 80, 46, 14, '#aeb4c0'); rt(ctx, 40, 868, W - 80, 6, 'rgba(255,255,255,0.5)'); rt(ctx, 0, 906, W, H, grad(906, H, '#20283a', '#080b12'));
    cabo([{ x: 760, y: 640 }, { x: 960, y: 660 }, { x: 860, y: 900 }, { x: 960, y: 1010 }, { x: 1140, y: 1040 }], 40, co);
    ar(ctx, 726, 590, 74, 100, 14, '#e8742a'); placaAcesa(440, 640, 2.7, t, ac, li, on ? batida(t * 1.8) : batida(t) * 0.4);
    // a chave: base, lâmina de cobre e o punho vermelho; a mão da Lia desce com ele
    const g = lerp(-1.05, 0.1, clamp((u + 0.22) / 0.22)), px = 330, py = 1120, P = (r) => [px + Math.cos(g) * r, py + Math.sin(g) * r], [hx, hy] = P(262);
    ar(ctx, 270, 1080, 360, 84, 14, '#3a4258'); listras(270, 1146, 360, 18); ar(ctx, 520, 1092, 40, 44, 6, '#d9a441');
    ln(ctx, px, py, ...P(215), 24, '#c9763a'); ln(ctx, px, py, ...P(215), 8, '#ffb070'); el(ctx, px, py, 26, 26, '#d9a441');
    ln(ctx, 1140, hy - 170, hx + 50, hy - 16, 84, '#aeb6c4'); ln(ctx, 1140, hy - 178, hx + 56, hy - 24, 62, '#e8ebf1'); ln(ctx, ...P(205), ...P(310), 34, '#e04f5f');
    el(ctx, hx + 12, hy - 10, 48, 40, '#00b8a9'); for (let i = 0; i < 4; i++) el(ctx, hx - 20 + i * 18, hy + 18, 12, 17, '#00a094');
    if (on && u < 0.35) { ctx.save(); ctx.globalAlpha = (1 - u / 0.35) * 0.8; rt(ctx, 0, 0, W, H, '#dffff7'); ctx.restore(); }
    if (on) particulas(26, (i, a, b, z) => { const q = (u * 1.1 + a) % 1; ctx.globalAlpha = (1 - q) * ac; el(ctx, 130 + b * 640, 760 - q * 420, 3 + z * 4, 3 + z * 4, '#b8fff0'); });
    return () => {
      const ini = c.fala_inicio ?? c.inicio, conta = 3 - Math.floor(clamp((t - ini) / Math.max(0.3, tl - ini)) * 3);
      if (!on) texto(String(Math.max(1, conta)), W / 2, 330, 190, '#ffffff'); else selo('LIGOU!', 160, VERDE_PLACA, 60);
    };
  };
  // "e o robozinho abre os olhos. Ninguém apertou o botão dele": o robô de corpo inteiro; a luz chega pelo cabo, ele
  // treme, levanta a cabeça; a Lia e um colono recuam; ampliado, o botão dele continua em DESLIGADO
  CENAS.roboAcorda = (t, k) => {
    const tags = [], [a] = time23(['robotica'], 1, 0), chega = faixa(k, 0, 0.14), ac = faixa(k, 0.14, 0.3), rec = suave(faixa(k, 0.24, 0.45));
    salaLab(t); const rx = 540, ry = CHAO + 90, py = ry - 262;
    luz(rx, ry - 480, 760, 'rgba(60,230,200,1)', 0.35 * ac);
    gente(200 - rec * 60, CHAO + 40, 3.5, { ...LIA, capacete: true, dir: 1, tronco: -0.2 * rec, maoF: { x: 26, y: -74 - rec * 14 }, maoT: { x: 20, y: -70 - rec * 10 } });
    operario(tags, a, 890 + rec * 70, CHAO + 40, 3.5, { dir: -1, tronco: -0.22 * rec, maoF: { x: -28, y: -70 - rec * 22 }, maoT: { x: -20, y: -60 - rec * 26 } }, t);
    reserva(rx, ry, 8.6, { dir: 1, olhos: ac * (ac < 1 && Math.sin(t * 40) > 0.3 ? 0.4 : 1), cabeca: lerp(0.32, 0, suave(ac)) + (k > 0.55 ? Math.sin((k - 0.55) * 9) * 0.1 : 0), treme: ac > 0 && ac < 1 ? 0.5 : 0 }, t);
    cabo([{ x: -30, y: CHAO + 150 }, { x: 180, y: CHAO + 210 }, { x: 330, y: CHAO + 120 }, { x: rx - 60, y: py + 6 }], 26, chega); ar(ctx, rx - 74, py - 18, 64, 44, 8, '#e8742a');
    const z = suave(faixa(k, 0.42, 0.55));
    if (z > 0) {   // o botão, ampliado
      ctx.save(); ctx.translate(850, 470); ctx.scale(z, z); el(ctx, 0, 0, 166, 166, '#140f26'); el(ctx, 0, 0, 154, 154, '#c3c9d4'); ar(ctx, -78, -72, 156, 76, 38, '#3a3f4b'); el(ctx, -40, -34, 32, 32, '#e04f5f'); el(ctx, -48, -42, 10, 8, 'rgba(255,255,255,0.6)'); ctx.restore();
      ln(ctx, 836, 634, 706, 930, 6, '#140f26'); el(ctx, 706, 930, 10, 10, '#140f26');
    }
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(ac >= 1 ? 'NINGUÉM LIGOU ELE' : 'A LUZ CHEGOU...', 160, VERDE_PLACA, 44); if (z > 0.8) texto('DESLIGADO', 850, 520, 26, '#a01c2c', { contorno: false, maxW: 230 }); };
  };
  // "Ele solta o cabo, passa no meio da equipe e sai pela porta": o plugue cai no chão soltando faísca; o robô anda
  // entre dois colonos, que abrem passagem; a porta desliza e a luz de Marte entra
  CENAS.roboSai = (t, k) => {
    const tags = [], [a, b] = time23(['robotica', 'ciencia'], 2, 1), solta = faixa(k, 0.04, 0.16), an = faixa(k, 0.14, 0.95), rx = lerp(230, 1010, an), ry = CHAO + 80;
    salaLab(t);
    const pa = suave(faixa(k, 0.48, 0.66)), vao = CHAO - 584; ar(ctx, 830, 560, 270, CHAO - 560, 16, '#22262e'); ctx.save(); ctx.beginPath(); ctx.rect(850, 584, 230, vao); ctx.clip();
    rt(ctx, 850, 584, 230, vao, grad(584, CHAO, '#e8a070', '#f8d6ae')); rt(ctx, 850, CHAO - 130, 230, 140, '#c07048'); rt(ctx, 850, 584 - pa * vao, 230, vao, '#8e96a6'); listras(850, CHAO - 34 - pa * vao, 230, 34); ctx.restore();
    if (pa > 0) luz(960, 900, 620, 'rgba(255,200,140,1)', 0.5 * pa);
    const plug = { x: lerp(262, 190, solta), y: lerp(ry - 190, ry + 60, solta ** 2) };
    const perto = (x) => suave(clamp(1 - Math.abs(rx - x) / 260)), ra = perto(480), rb = perto(700);
    operario(tags, b, 720 + rb * 34, CHAO - 10, 3.1, { dir: -1, tronco: -0.25 * rb, maoF: { x: -14 - rb * 14, y: -54 - rb * 30 }, maoT: { x: -4 - rb * 20, y: -50 - rb * 34 } }, t);
    reserva(rx, ry, 5.6, { dir: 1, olhos: 1, anda: an > 0 && an < 1 ? t * 7 : 0, cabeca: -0.02 }, t);
    cabo([{ x: -30, y: ry + 40 }, { x: 60, y: ry + 90 }, { x: 120, y: ry + 70 }, plug], 24, 0); ar(ctx, plug.x - 24, plug.y - 18, 50, 38, 8, '#e8742a');
    if (solta >= 1 && k < 0.4) particulas(9, (i, q, r) => { const u = (t * 2.4 + q) % 1; ctx.globalAlpha = 1 - u; el(ctx, plug.x + 26 + (r - 0.3) * 130 * u, plug.y - u * 90 + u * u * 80, 4, 4, '#ffe08a'); });
    operario(tags, a, 440 - ra * 50, CHAO + 210, 3.4, { dir: 1, tronco: -0.2 * ra, maoF: { x: 26, y: -58 - ra * 26 }, maoT: { x: 16, y: -54 - ra * 20 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo('SEM NINGUÉM NO CONTROLE', 160, COR.alerta, 40); };
  };
  // "O robô atravessa a colônia, chega ao muro leste e para": travelling para a direita; casas e colonos ficam para trás
  CENAS.roboAtravessa = (t, k) => {
    const tags = [], hz = 860, an = suave(faixa(k, 0, 0.86)), off = an * 1500, ry = 1260;
    ceuMarte(hz, ['#c9825c', '#eeb488', '#f8d6ae']); el(ctx, 260, 360, 34, 34, '#fff6e0'); luz(260, 360, 380, 'rgba(255,240,200,1)', 0.5);
    ctx.fillStyle = '#c98a62'; ctx.beginPath(); ctx.moveTo(0, hz + 20); for (let x = 0; x <= W; x += 20) { const q = x + off * 0.15; ctx.lineTo(x, hz - 40 - Math.sin(q * 0.006) * 34 - Math.sin(q * 0.017) * 10); } ctx.lineTo(W, hz + 20); ctx.fill();
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#c06a44', '#6a2f1e'));
    for (const [x, r] of [[180, 150], [560, 190], [980, 140], [1330, 170]]) casaDomo(x - off * 0.75, hz + 120, r, t);
    const mu = 2240 - off;   // muro leste, no fim do caminho
    rt(ctx, mu, hz - 40, 90, 440, grad(hz - 40, hz + 400, '#d5d9e1', '#8e96a6')); rt(ctx, mu - 15, hz - 60, 120, 28, '#e8ebf1'); listras(mu, hz + 210, 90, 26);
    for (let i = 0; i < 26; i++) { const x = ((hashN(i, 3) * 2600 - off) % 2600 + 2600) % 2600 - 60, r = hashN(i, 7); el(ctx, x, 1130 + hashN(i, 5) * 640, 10 + r * 18, 5 + r * 8, 'rgba(90,40,26,0.55)'); }
    time23(['botanica', 'cozinha', 'medicina', 'engenharia'], 3, 3).forEach((p, i) => {
      const x = 640 + i * 480 - off, d = x < 430 ? 1 : -1;
      if (x > -120 && x < W + 120) operario(tags, p, x, 1130 + (i % 2) * 24, 2.9, { dir: d, maoF: { x: d * 22, y: -62 - Math.abs(Math.sin(t * 2 + i)) * 10 } }, t);
    });
    for (let i = 1; i < 9; i++) if (an > i * 0.03) ar(ctx, 416 - i * 62 - 14, ry + 14 + (i % 2) * 16, 30, 11, 5, 'rgba(70,28,18,0.4)');
    reserva(430, ry + 20, 6, { dir: 1, olhos: 1, anda: k < 0.86 ? t * 7.5 : 0 }, t); poeiraNoAr(t, 36);
    return () => { soltarTags(tags); selo(k > 0.8 ? 'MURO LESTE' : 'PARA ONDE ELE VAI?', 160, k > 0.8 ? COR.ouro : '#ffffff', 44); };
  };
  // "Levanta o braço e aponta para a areia. Lá, não tem nada": o robô no muro, de lado; o braço sobe devagar; à direita,
  // só deserto vazio, com o vento passando
  CENAS.roboAponta = (t, k) => {
    const hz = 900, b = faixa(k, 0.06, 0.4);
    ceuMarte(hz, ['#a8603e', '#e09a6a', '#f8d6ae']); luz(900, 860, 700, 'rgba(255,225,170,1)', 0.5);
    ctx.fillStyle = '#d09468'; ctx.beginPath(); ctx.moveTo(0, hz + 10); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, hz - 12 - Math.sin(x * 0.004 + 1) * 14); ctx.lineTo(W, hz + 10); ctx.fill();
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#cc7a50', '#7a3a24'));
    for (let j = 0; j < 9; j++) { const y = hz + 26 + j * j * 9; ctx.strokeStyle = 'rgba(110,50,30,0.3)'; ctx.lineWidth = 2 + j * 0.8; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.01 + j * 2) * (3 + j)); ctx.stroke(); }
    // o muro atrás do robô, à esquerda, em perspectiva
    pol(ctx, [[-10, 560], [330, 720], [330, 1010], [-10, 1200]], '#aeb4c0'); pol(ctx, [[-10, 530], [350, 700], [350, 730], [-10, 580]], '#e8ebf1'); for (let i = 1; i < 4; i++) ln(ctx, i * 85, 625 + i * 38, i * 85, 1140 - i * 42, 4, 'rgba(60,66,80,0.35)');
    particulas(46, (i, a, c, z) => { const x = (a * 1400 + t * (260 + z * 240)) % 1400 - 100, y = 780 + c * 420; ctx.globalAlpha = 0.12 + z * 0.25; ln(ctx, x, y, x + 60 + z * 70, y - 3, 2 + z * 2, '#ffe0b8'); });
    reserva(360, 1290, 8.4, { dir: 1, olhos: 1, braco: b }, t);
    return () => { selo(k > 0.62 ? 'NÃO TEM NADA LÁ' : 'ELE APONTA PARA O LESTE', 160, k > 0.62 ? '#ffffff' : VERDE_PLACA, 42); };
  };
  // "A equipe tira a bateria dele. Os olhos apagam... e acendem de novo": um colono ajoelhado puxa a bateria das costas
  // com as duas mãos; os olhos morrem; os olhos voltam; todos recuam. O braço nunca desce
  CENAS.roboSemBateria = (t, k, c) => {
    const tags = [], [a, b] = time23(['engenharia', 'robotica'], 2, 2), hz = 900;
    const tA = palavraEm(c, /^apagam/i) ?? lerp(c.inicio, c.fim, 0.35), tV = palavraEm(c, /^acendem/i) ?? lerp(c.inicio, c.fim, 0.5);
    const puxa = suave(clamp((t - tA + 0.9) / 0.8)), fora = t >= tA, volta = t >= tV, su = suave(clamp((t - tV) / 0.35));
    ceuMarte(hz, ['#7a3e3a', '#c87a54', '#f0b98a']); morros(hz + 6, '#b8704a', 34, 3); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#b8643f', '#5a281a')); chaoMarte(hz, 8, false);
    if (volta) luz(600, 760, 900, 'rgba(60,240,205,1)', 0.35 * su);
    const rx = 540, ry = 1300, s = 7.6, bat = { x: rx - 156 - puxa * 90, y: ry - 270 + puxa * 24 };
    operario(tags, b, 900 + su * 50, 1500, 3.7, { dir: -1, tronco: -0.24 * su, maoF: { x: -20 - su * 8, y: -60 - su * 26 }, maoT: { x: -12, y: -56 - su * 30 } }, t);
    reserva(rx, ry, s, { dir: 1, olhos: volta ? 0.4 + su * 0.6 : fora ? 0 : 1, braco: 1, bateria: puxa <= 0.02, cabeca: fora && !volta ? 0.2 : volta ? lerp(0.2, 0, su) : 0, treme: volta && su < 1 ? 0.5 : 0 }, t);
    if (puxa > 0.02) { ar(ctx, bat.x - 42, bat.y - 96, 84, 184, 20, '#c9971a'); ar(ctx, bat.x - 42, bat.y - 96, 70, 184, 20, '#f2c230'); rt(ctx, bat.x - 26, bat.y - 66, 38, 14, '#2a2d36'); rt(ctx, bat.x - 26, bat.y - 38, 38, 14, '#2a2d36'); }
    operario(tags, a, 185 - su * 25, 1390, 3.9, { dir: 1, pose: 'ajoelha', tronco: 0.05 - 0.2 * su, mF: { x: bat.x - 30, y: bat.y + 60 }, mT: { x: bat.x - 36, y: bat.y - 10 }, incl: volta ? -0.15 : 0.1 }, t);
    poeiraNoAr(t, 26);
    return () => { soltarTags(tags, faixa(k, 0.02, 0.1)); selo(volta ? 'SEM BATERIA NENHUMA!' : fora ? 'APAGOU...' : 'TIRANDO A BATERIA', 160, volta ? COR.alerta : '#ffffff', 44); };
  };
  // votação: a colônia vista de cima; ao norte a baliza e o rover do Enzo indo; a leste o robô no muro apontando para o
  // vazio (só areia: nada é mostrado lá). Depois os botões
  CENAS.votaLeste = (t, k, cena) => {
    const tC = palavraEm(cena, /^comenta/i) ?? lerp(cena.inicio, cena.fim, 0.6), tL = palavraEm(cena, /^rob[ôo]/i) ?? lerp(cena.inicio, cena.fim, 0.2);
    rt(ctx, 0, 0, W, H, grad(0, H, '#b8643f', '#a5563a', '#8a4430'));
    particulas(240, (i, a, b, z) => { ctx.globalAlpha = 0.35; el(ctx, a * W, b * H, 3 + z * 12, 2 + z * 7, i % 3 ? '#8a4028' : '#d08a60'); });
    for (const [x, y, r] of [[160, 700, 70], [860, 600, 48], [200, 1560, 90], [900, 1640, 60]]) { el(ctx, x, y, r, r * 0.8, '#7a3a26'); el(ctx, x + 6, y + 8, r * 0.8, r * 0.62, '#944a30'); }
    const cx = 350, cy = 1090, by = 560, pul = (t * 1.1) % 1;
    el(ctx, cx, cy, 236, 196, '#c9ced8'); el(ctx, cx, cy, 218, 180, '#a85a3c');
    for (const [dx, dy, r] of [[0, 0, 46], [-110, -50, 30], [-60, 80, 32], [70, -84, 30], [96, 50, 32], [-130, 40, 24], [10, 124, 24], [-40, -110, 24]]) { el(ctx, cx + dx + 6, cy + dy + 8, r, r * 0.9, 'rgba(0,0,0,0.25)'); el(ctx, cx + dx, cy + dy, r, r * 0.9, '#e8ebf1'); el(ctx, cx + dx - r * 0.25, cy + dy - r * 0.25, r * 0.45, r * 0.36, '#ffffff'); }
    ctx.setLineDash([16, 16]); ln(ctx, cx, cy - 210, cx, by + 40, 6, 'rgba(255,255,255,0.7)'); ctx.setLineDash([]);
    ctx.globalAlpha = 1 - pul; ctx.strokeStyle = '#ff4a5a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, by, 20 + pul * 70, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; el(ctx, cx, by, 18, 18, '#ff4a5a'); el(ctx, cx, by, 8, 8, '#ffffff');
    const ry = lerp(840, 720, k); ar(ctx, cx - 17, ry - 26, 34, 52, 8, '#ffffff'); rt(ctx, cx - 17, ry - 4, 34, 7, '#e8742a'); luz(cx, ry - 60, 90, 'rgba(255,246,210,1)', 0.7);
    const a = clamp((t - tL) / 0.5);
    reserva(cx + 270, cy + 90, 2.9, { dir: 1, olhos: 1, braco: a }, t);
    if (a >= 1) { ctx.save(); ctx.setLineDash([24, 20]); ctx.lineDashOffset = -t * 90; ln(ctx, cx + 400, cy - 52, W + 20, cy - 52, 9, VERDE_PLACA); ctx.restore(); }
    return () => {
      texto('NORTE', cx - 150, by + 6, 32, '#ffffff'); if (a >= 1) { texto('LESTE', 900, cy - 110, 40, VERDE_PLACA); texto('?', 930, cy + 40, 110, '#ffffff'); }
      const v = saida(clamp((t - tC + 0.2) / 0.35)); selo('VOTAÇÃO DA COLÔNIA', 160, COR.ouro, 38);
      if (v > 0) {
        texto(((cena || {}).votacao || {}).tela || '', W / 2, 256, 38, '#ffffff', { maxW: W - 80 });
        [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([r, c, l], i) => {
          const liga = Math.floor(t * 2) % 2 === i, s2 = v * (liga ? 1.08 : 1);
          ctx.save(); ctx.translate(W / 2 + l * 215, 380); ctx.scale(s2, s2); ar(ctx, -170, -55, 340, 110, 28, liga ? c : '#140f26'); texto(r, 0, 4, 54, liga ? '#140f26' : c, { contorno: false }); ctx.restore();
        });
      }
      if (t > tC + 2.4) selo('COMENTE + SUA PROFISSÃO', 1780, COR.agua, 34);
    };
  };

  // ------------------------------------------------------------------ ep. 24 · O ROBÔ SAIU DE MADRUGADA (e a escotilha)
  // Tudo de noite (3 da manhã). LESTE = para a direita, como no ep. 23.
  function ceuNoite(hz, fobos = true) {
    rt(ctx, 0, 0, W, hz, grad(0, hz, '#04050d', '#0d1026', '#2a1830')); estrelas(170, hz - 40);
    if (fobos) { el(ctx, 830, 300, 20, 16, '#b9ad9e'); el(ctx, 836, 296, 6, 4, '#8f8579'); luz(830, 300, 120, 'rgba(220,210,190,1)', 0.18); }
  }
  const feixeDir = (x, y, alc, a = 0.55) => {   // farol para a direita (leste)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x, 0, x + alc, 0); g.addColorStop(0, `rgba(255,246,210,${a})`); g.addColorStop(1, 'rgba(255,246,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + alc, y - alc * 0.16); ctx.lineTo(x + alc, y + alc * 0.32); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  /** O símbolo da Operação Marte Zero: disco amarelo, Marte laranja e o "0" branco no meio. */
  function emblema(x, y, r, gasto = 0) {
    el(ctx, x, y, r, r, '#ffc83d'); el(ctx, x, y, r * 0.84, r * 0.84, '#e2603b'); el(ctx, x - r * 0.2, y - r * 0.24, r * 0.3, r * 0.22, 'rgba(255,255,255,0.18)');
    ctx.strokeStyle = '#f3eefe'; ctx.lineWidth = r * 0.15; ctx.beginPath(); ctx.ellipse(x, y, r * 0.3, r * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    if (gasto > 0) particulas(40, (i, a, b, c) => { ctx.globalAlpha = gasto * (0.3 + c * 0.4); const an = a * Math.PI * 2, d = Math.sqrt(b) * r; el(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d, 2 + c * r * 0.06, 1.5 + c * r * 0.04, '#5a2e1e'); });
  }
  /** Escotilha redonda vista de cima e de lado (ry < rx dá a perspectiva). areia 0..1 = quanto ainda está coberta. */
  function escotilha(x, y, rx, ry, o = {}) {
    el(ctx, x, y + ry * 0.12, rx * 1.08, ry * 1.08, 'rgba(0,0,0,0.45)');
    el(ctx, x, y, rx, ry, '#4a5262'); el(ctx, x, y - ry * 0.04, rx * 0.92, ry * 0.92, '#7d8597'); el(ctx, x, y - ry * 0.04, rx * 0.8, ry * 0.8, '#5d6575');
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; el(ctx, x + Math.cos(a) * rx * 0.86, y - ry * 0.04 + Math.sin(a) * ry * 0.86, rx * 0.025, ry * 0.025, '#c3c9d4'); }
    if (o.emblema) { ctx.save(); ctx.translate(x, y - ry * 0.04); ctx.scale(1, ry / rx); emblema(0, 0, rx * 0.34, o.gasto ?? 0.5); ctx.restore(); }
    if (o.roda) { ctx.save(); ctx.translate(x, y - ry * 0.04); ctx.scale(1, ry / rx); ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = rx * 0.05; ctx.beginPath(); ctx.arc(0, 0, rx * 0.56, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; ln(ctx, 0, 0, Math.cos(a) * rx * 0.56, Math.sin(a) * rx * 0.56, rx * 0.035, '#2a2d36'); } ctx.restore(); }
    rt(ctx, x - rx * 0.5, y + ry * 0.55, rx * 0.12, ry * 0.12, '#f2c230');
    const ar_ = clamp(o.areia ?? 0);
    if (ar_ > 0) {   // areia por cima: escorre do meio para as bordas
      const r0 = 1 - ar_;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2); ctx.ellipse(x, y, rx * r0, ry * r0, 0, 0, Math.PI * 2); ctx.fillStyle = '#8a4430'; ctx.fill('evenodd'); ctx.restore();
      particulas(260, (i, a, b, c) => {
        const an = a * Math.PI * 2, d = r0 + (1.05 - r0) * b;
        ctx.globalAlpha = 0.8; el(ctx, x + Math.cos(an) * d * rx, y + Math.sin(an) * d * ry, rx * (0.02 + c * 0.03), ry * (0.02 + c * 0.03), i % 3 ? '#6a3020' : '#b0603e');
      });
    }
    ctx.globalAlpha = 1;
  }
  function ladoNoite(hz, cor1 = '#3a1c20', cor2 = '#0e0506') { rt(ctx, 0, hz, W, H - hz, grad(hz, H, cor1, cor2)); for (let i = 0; i < 9; i++) rt(ctx, 0, hz + 18 + i * i * 13, W, 3, 'rgba(0,0,0,0.18)'); }
  const lanterna = (x, y, ang, alc, a = 0.35) => {   // luz do capacete
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, alc, 0); g.addColorStop(0, `rgba(210,235,255,${a})`); g.addColorStop(1, 'rgba(210,235,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(alc, -alc * 0.22); ctx.lineTo(alc, alc * 0.22); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  const time24 = (cargos, n, off = 0) => time23(cargos, n + 2, off).filter((p) => p && p.codigo !== (EP.problema || {}).heroi_codigo).slice(0, n);

  // "Três da manhã! O portão leste abriu sozinho": dentro da colônia, tudo dormindo; no painel do muro, 03:00; as duas
  // folhas do portão se abrem para os lados sem ninguém por perto; a luz âmbar gira; o robô passa e sai
  CENAS.madPortao = (t, k) => {
    const hz = 930, chao = 1330, x0 = 330, w = 440, y0 = 640, ab = suave(faixa(k, 0.22, 0.55)), gira = t * 3.2;
    ceuNoite(hz); morros(hz, '#160a12', 70, 4); ladoNoite(hz, '#2a1418', '#0a0406');
    // o muro leste de frente, com o vão do portão
    rt(ctx, 0, 560, W, chao - 560, grad(560, chao, '#3e4454', '#1e222c')); rt(ctx, 0, 548, W, 26, '#5d6575');
    for (let x = 40; x < W; x += 180) { rt(ctx, x, 600, 4, chao - 610, 'rgba(0,0,0,0.3)'); rt(ctx, x + 4, 600, 2, chao - 610, 'rgba(255,255,255,0.05)'); }
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, chao - y0); ctx.clip();
    rt(ctx, x0, y0, w, chao - y0, grad(y0, chao, '#0b0d22', '#20142a', '#2c1418')); estrelas(30, 900);
    ctx.fillStyle = '#1a0a0e'; ctx.beginPath(); ctx.moveTo(x0, chao); for (let q = 0; q <= w; q += 20) ctx.lineTo(x0 + q, 1010 - Math.sin(q * 0.02) * 30); ctx.lineTo(x0 + w, chao); ctx.fill();
    const meia = w / 2, desl = ab * (meia - 12);
    for (const lado of [-1, 1]) {   // as duas folhas correm para dentro do muro
      const fx = lado < 0 ? x0 - desl : x0 + meia + desl;
      rt(ctx, fx, y0, meia, chao - y0, grad(y0, chao, '#7d8597', '#4a5262'));
      for (let i = 0; i < 7; i++) rt(ctx, fx, y0 + 40 + i * 92, meia, 4, 'rgba(0,0,0,0.25)');
      listras(lado < 0 ? fx + meia - 30 : fx, y0, 30, chao - y0);
    }
    ctx.restore();
    rt(ctx, x0 - 26, y0 - 30, w + 52, 30, '#8e96a6'); rt(ctx, x0 - 26, y0, 26, chao - y0, '#5d6575'); rt(ctx, x0 + w, y0, 26, chao - y0, '#5d6575');
    // a luz âmbar girando em cima do portão
    const bx = x0 + w / 2, by = y0 - 60; ar(ctx, bx - 30, by - 10, 60, 40, 8, '#2a2d36'); el(ctx, bx, by, 24, 22, ab > 0 ? '#ffb03a' : '#6a4a1a');
    if (ab > 0) { luz(bx + Math.cos(gira) * 160, by + 40, 520, 'rgba(255,160,40,1)', 0.35 + 0.25 * Math.sin(gira)); luz(bx, by, 120, 'rgba(255,200,90,1)', 0.8); }
    // o painel do muro: a hora e o estado do portão
    ar(ctx, 70, 760, 200, 150, 14, '#14161e'); ar(ctx, 84, 774, 172, 122, 8, '#06130e');
    // o robô passando pelo vão, sozinho
    const an = faixa(k, 0.5, 1), rx = lerp(-80, 640, an);
    ctx.save(); ctx.beginPath(); ctx.rect(-200, 0, x0 + w + 200, H); ctx.clip();
    if (an > 0) reserva(rx, chao + 36, 4.6, { dir: 1, olhos: 1, anda: an < 1 ? t * 7.5 : 0 }, t);
    ctx.restore();
    // primeiro plano: caixas e um carrinho de ferramentas no escuro
    ar(ctx, -30, 1500, 300, 260, 16, '#14161e'); ar(ctx, 220, 1600, 200, 170, 12, '#1b1e26'); rt(ctx, 0, 1760, W, H - 1760, '#07080c');
    ar(ctx, 820, 1470, 300, 300, 18, '#14161e'); for (let i = 0; i < 3; i++) rt(ctx, 840, 1510 + i * 70, 240, 8, '#2a2d36');
    rt(ctx, 0, 0, W, H, 'rgba(8,10,40,0.18)');
    return () => {
      const pisca = Math.floor(t * 2) % 2;
      texto('03:00', 170, 818, 52, '#5aff9a', { contorno: false }); texto(ab > 0.1 ? (pisca ? 'ABERTO' : '') : 'FECHADO', 170, 872, 24, ab > 0.1 ? '#ff6a6a' : '#5aff9a', { contorno: false });
      texto('PORTÃO LESTE', bx, y0 - 118, 30, '#c3c9d4', { contorno: false });
      selo(k < 0.3 ? 'TRÊS DA MANHÃ' : 'NINGUÉM ABRIU O PORTÃO', 160, COR.alerta, 44);
    };
  };
  // "E o robô que acordou ontem saiu andando para o deserto": plano aberto de noite; as luzes da colônia ficam para trás
  // à esquerda e o robozinho segue para a direita, deixando uma fila de pegadas; os olhos verdes são a única luz no deserto
  CENAS.madDeserto = (t, k) => {
    const hz = 1000; ceuNoite(hz);
    morros(hz, '#1c0c12', 90, 1.4); ladoNoite(hz, '#3a1a1c', '#0c0405');
    // a colônia lá atrás: domos escuros com janelinhas acesas
    for (const [x, r] of [[60, 70], [170, 46], [250, 60]]) { ctx.fillStyle = '#120a12'; ctx.beginPath(); ctx.ellipse(x, hz + 20, r, r * 0.8, 0, Math.PI, 0); ctx.fill(); el(ctx, x, hz - r * 0.3, 4, 4, '#ffd98a'); }
    rt(ctx, 0, hz - 26, 320, 46, '#161018'); el(ctx, 300, hz - 40, 5, 5, Math.floor(t * 2) % 2 ? '#ffb03a' : '#4a3010');
    const caminho = (q) => ({ x: lerp(340, 980, q), y: lerp(hz + 40, 1500, q) - Math.sin(q * Math.PI) * 120 });
    const an = lerp(0.12, 0.62, suave(k)), p = caminho(an), s = lerp(2.2, 4.4, an);
    for (let i = 0; i < 30; i++) { const q = i / 30 * an; if (q > an - 0.015) break; const c = caminho(q); ar(ctx, c.x - 7 * (0.6 + q), c.y + (i % 2) * 8 - 3, 14 * (0.6 + q), 6 * (0.6 + q), 3, 'rgba(10,4,4,0.6)'); }
    luz(p.x + 30, p.y - 60 * s, 260, 'rgba(60,230,200,1)', 0.35);
    reserva(p.x, p.y, s, { dir: 1, olhos: 1, anda: t * 7 }, t);
    ctx.fillStyle = '#0a0304'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, 1700 - Math.sin(x * 0.006 + 2) * 60); ctx.lineTo(W, H); ctx.fill();
    poeiraNoAr(t, 24, '#8a5a50');
    return () => { selo('SAIU ANDANDO PARA O DESERTO', 160, VERDE_PLACA, 40); texto('LESTE', 960, hz - 120, 34, VERDE_PLACA); ln(ctx, 900, hz - 80, 1010, hz - 80, 5, VERDE_PLACA); ln(ctx, 1010, hz - 80, 994, hz - 92, 5, VERDE_PLACA); ln(ctx, 1010, hz - 80, 994, hz - 68, 5, VERDE_PLACA); };
  };
  // "{heroi} liga os faróis e segue as pegadas do robô": o rover de lado, andando para a direita; o chão corre para a
  // esquerda e, dentro do farol, aparece a fila de pegadas pequenas do robô
  CENAS.madPegadas = (t, k) => {
    const hz = 900, chao = 1080, h = heroiEp(), liga = suave(faixa(k, 0.04, 0.2)), off = t * 260;
    ceuNoite(hz); morros(hz, '#1a0c12', 60, 2.2); ladoNoite(hz, '#4a2224', '#120607');
    for (let i = 0; i < 40; i++) { const x = ((i * 157 - off * 0.6) % 1400 + 1400) % 1400 - 160; el(ctx, x, chao + 40 + (i % 5) * 70, 10 + (i % 3) * 8, 4 + (i % 3) * 3, 'rgba(10,4,4,0.45)'); }
    const rx = 360, ry = chao + 20;
    if (liga > 0) feixeDir(rx + 250, ry - 110, 900, 0.6 * liga);
    for (let i = 0; i < 26; i++) {   // as pegadas do robô: só aparecem bem dentro do farol
      const x = ((i * 70 - off) % 1820 + 1820) % 1820 - 100, y = ry + 50 + (i % 2) * 16, dentro = x > rx + 230 && x < rx + 1100 ? liga * clamp(1 - (x - rx - 230) / 870) : 0.12;
      ctx.globalAlpha = 0.25 + dentro * 0.75; ar(ctx, x - 11, y - 5, 22, 10, 5, '#2a0e0a'); rt(ctx, x - 7, y - 4, 3, 8, '#140605'); rt(ctx, x + 4, y - 4, 3, 8, '#140605');
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(rx, ry); ctx.scale(10, 10); ARTE.roverNovo(ctx, 0, 0, 1, t, true, roupa(h.seed).corpo); ctx.restore();
    if (liga > 0) luz(rx + 256, ry - 110, 90, 'rgba(255,248,220,1)', liga);
    poeiraNoAr(t, 30, '#a07060');
    return () => { tagNome(h, rx, ry - 330, faixa(k, 0.05, 0.15)); selo('SEGUINDO AS PEGADAS', 160, COR.ouro, 44); };
  };
  // "Oitenta graus abaixo de zero, e ele não diminui o passo": de dentro da cabine; o gelo vai tomando o vidro pelas
  // bordas, o termômetro do painel desce até -80 e, lá na frente, no farol, o robozinho continua andando no mesmo ritmo
  CENAS.madFrio = (t, k) => {
    const temp = Math.round(lerp(-61, -80, suave(faixa(k, 0, 0.6))));
    rt(ctx, 0, 0, W, H, '#06070c');
    // o vidro: céu, deserto e o cone do farol
    const vx = 60, vy = 300, vw = W - 120, vh = 900;
    ctx.save(); ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, 60); ctx.clip();
    rt(ctx, vx, vy, vw, vh, grad(vy, vy + vh, '#05061a', '#151230', '#2a1420')); estrelas(80, vy + 480);
    rt(ctx, vx, vy + 520, vw, vh - 520, grad(vy + 520, vy + vh, '#2a1216', '#4a2420'));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, vy + vh, 0, vy + 520); g.addColorStop(0, 'rgba(255,240,200,0.5)'); g.addColorStop(1, 'rgba(255,240,200,0.04)'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(vx + 120, vy + vh); ctx.lineTo(W / 2 - 60, vy + 540); ctx.lineTo(W / 2 + 60, vy + 540); ctx.lineTo(vx + vw - 120, vy + vh); ctx.fill(); ctx.restore();
    for (let i = 0; i < 12; i++) { const q = ((i / 12 + t * 0.5) % 1), y = lerp(vy + 560, vy + vh, q * q), x = W / 2 + (i % 2 ? 1 : -1) * lerp(8, 140, q * q); ar(ctx, x - 6 - q * 10, y, 12 + q * 20, 4 + q * 6, 3, 'rgba(30,8,6,0.6)'); }
    reserva(W / 2 + Math.sin(t * 0.8) * 6, vy + 600, 1.5, { dir: 1, olhos: 1, anda: t * 7 }, t);   // de longe, sempre no mesmo passo
    luz(W / 2 + 10, vy + 540, 70, 'rgba(60,230,200,1)', 0.6);
    // o gelo entrando pelas bordas
    const ge = suave(faixa(k, 0.05, 0.9));
    particulas(220, (i, a, b, c) => {
      const borda = i % 4, u = a, d = b * b * b * (0.03 + ge * 0.16);
      const x = borda === 0 ? vx + d * vw : borda === 1 ? vx + vw - d * vw : vx + u * vw, y = borda < 2 ? vy + u * vh : borda === 2 ? vy + d * vh : vy + vh - d * vh;
      ctx.globalAlpha = 0.25 + c * 0.45; ln(ctx, x, y, x + (c - 0.5) * 40, y + (b - 0.5) * 40, 2 + c * 3, '#dff4ff');
    });
    ctx.globalAlpha = 1; ctx.restore();
    ar(ctx, vx - 20, vy - 20, vw + 40, vh + 40, 72, 'rgba(0,0,0,0)'); ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 40; ctx.beginPath(); ctx.roundRect(vx - 10, vy - 10, vw + 20, vh + 20, 66); ctx.stroke();
    // o painel e as luvas no volante
    rt(ctx, 0, 1220, W, H - 1220, grad(1220, H, '#22262e', '#0a0b10')); ar(ctx, 600, 1450, 380, 200, 20, '#0d1218'); ar(ctx, 616, 1466, 348, 168, 12, '#061018');
    ctx.strokeStyle = '#14161e'; ctx.lineWidth = 46; ctx.beginPath(); ctx.arc(300, 1760, 260, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const [x, y] of [[130, 1640], [470, 1630]]) { el(ctx, x, y, 62, 50, '#e8ebf1'); el(ctx, x, y + 8, 50, 38, '#c3c9d4'); }
    return () => {
      texto(`${temp} °C`, 790, 1550, 76, temp <= -78 ? '#7fd8ff' : '#ffffff', { contorno: false }); texto('LÁ FORA', 790, 1610, 24, '#7d8597', { contorno: false });
      selo(k < 0.5 ? 'OITENTA GRAUS NEGATIVOS' : 'ELE NÃO DIMINUI O PASSO', 160, k < 0.5 ? '#7fd8ff' : VERDE_PLACA, 42);
    };
  };
  // "Os trajes têm ar para quatro horas": o braço do traje de perto, com o visor do pulso; o relógio do ar começa a
  // descer e a barra azul vai encolhendo
  CENAS.madAr = (t, k) => {
    rt(ctx, 0, 0, W, H, grad(0, H, '#0b0c1c', '#1c1020', '#2e1416')); estrelas(60, 700);
    ctx.save(); ctx.filter = 'blur(6px)'; morros(1100, '#2a1418', 120, 3); rt(ctx, 0, 1100, W, H - 1100, '#1a0a0c'); ctx.restore();
    lanterna(1100, 360, Math.PI * 0.8, 900, 0.2);
    const seg = Math.max(0, 4 * 3600 - Math.floor(k * 40 * 60)), hh = Math.floor(seg / 3600), mm = Math.floor((seg % 3600) / 60), fr = seg / (4 * 3600);
    // o braço atravessando a tela, com a luva
    ctx.save(); ctx.translate(560, 820); ctx.rotate(-0.18);
    ar(ctx, -720, -150, 900, 300, 140, '#c3c9d4'); ar(ctx, -720, -150, 900, 250, 130, '#e8ebf1'); for (let i = 0; i < 4; i++) rt(ctx, -620 + i * 120, -140, 10, 280, 'rgba(0,0,0,0.08)');
    ar(ctx, 150, -170, 120, 340, 40, '#e8742a'); el(ctx, 380, 0, 190, 170, '#e8ebf1'); el(ctx, 380, 20, 160, 140, '#c3c9d4');
    for (let i = 0; i < 4; i++) ar(ctx, 470, -110 + i * 62, 150, 54, 26, '#e8ebf1');
    // o visor do pulso
    ar(ctx, -300, -190, 400, 330, 34, '#2a2d36'); ar(ctx, -280, -170, 360, 290, 24, '#04121c');
    ar(ctx, -250, 50, 300, 34, 17, '#0e2433'); ar(ctx, -250, 50, 300 * fr, 34, 17, fr < 0.85 ? '#5ab8ff' : '#7fe0ff');
    ctx.restore();
    return () => {
      ctx.save(); ctx.translate(560, 820); ctx.rotate(-0.18);
      texto('AR NO TRAJE', -100, -130, 30, '#7fd8ff', { contorno: false }); texto(`${hh}:${String(mm).padStart(2, '0')}`, -100, -30, 120, '#ffffff', { contorno: false });
      ctx.restore();
      selo('AR PARA QUATRO HORAS', 160, '#7fd8ff', 44);
    };
  };
  // "Três quilômetros depois, o robô para em cima de uma duna": plano aberto; o rover parado de faróis acesos, a equipe
  // descendo com as luzes do capacete; o robô sobe a duna e para no topo, de cabeça baixa. Lá atrás, a colônia a 3 km
  CENAS.madDuna = (t, k) => {
    const tags = [], hz = 860, h = heroiEp(), [a] = time24(['ciencia', 'robotica', 'engenharia'], 1, 0);
    ceuNoite(hz); morros(hz, '#1a0c12', 50, 5);
    rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#3a1a1c', '#120607'));
    el(ctx, 120, hz - 6, 30, 10, 'rgba(255,210,140,0.5)'); luz(120, hz - 10, 80, 'rgba(255,200,120,1)', 0.5);   // a colônia, pontinho lá atrás
    ctx.setLineDash([12, 14]); ln(ctx, 150, hz + 10, 380, 1480, 4, 'rgba(255,255,255,0.35)'); ctx.setLineDash([]);
    const duna = (x) => 1250 - Math.exp(-((x - 760) ** 2) / (2 * 190 ** 2)) * 330;
    ctx.fillStyle = grad(900, 1300, '#6a3426', '#2a1012'); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, duna(x)); ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,170,0.25)'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 560; x <= 960; x += 10) ctx.lineTo(x, duna(x) + 2); ctx.stroke();
    const an = suave(faixa(k, 0, 0.55)), bx = lerp(560, 760, an), parado = an >= 1;
    for (let i = 0; i < 6; i++) { const q = 560 + i * 34; if (q < bx - 20) ar(ctx, q - 8, duna(q) - 2, 16, 6, 3, 'rgba(10,4,4,0.6)'); }
    luz(bx + 20, duna(bx) - 140, 200, 'rgba(60,230,200,1)', 0.35);
    reserva(bx, duna(bx) + 2, 3.4, { dir: 1, olhos: 1, anda: parado ? 0 : t * 7, cabeca: parado ? lerp(0, 0.35, faixa(k, 0.6, 0.8)) : 0 }, t);
    ctx.save(); ctx.translate(200, 1640); ctx.scale(7, 7); ARTE.roverNovo(ctx, 0, 0, 1, t, false, roupa(h.seed).corpo); ctx.restore();
    feixeDir(380, 1570, 520, 0.4);
    const desce = suave(faixa(k, 0.2, 0.7));
    operario(tags, h, lerp(420, 560, desce), 1880, 2.5, { dir: 1, anda: desce > 0 && desce < 1 ? t * 8 : 0 }, t);
    if (a) operario(tags, a, lerp(330, 450, desce), 1910, 2.6, { dir: 1, anda: desce > 0 && desce < 1 ? t * 8 + 1 : 0 }, t);
    lanterna(lerp(420, 560, desce) + 20, 1880 - 115 * 2.5, -0.6, 700, 0.3);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); texto('COLÔNIA · 3 KM', 230, hz - 50, 26, '#ffd9a0', { contorno: false }); selo(parado ? 'ELE PAROU' : 'TRÊS QUILÔMETROS DEPOIS', 160, parado ? VERDE_PLACA : COR.ouro, 44); };
  };
  // "Ele cava com o braço": o robô de perto, ajoelhado na areia; o braço desce e sobe, a areia voa, o buraco cresce e,
  // no fundo, aparece uma borda de metal brilhando na luz dos capacetes
  CENAS.madCava = (t, k) => {
    const hz = 760, gx = 560, gy = 1580;
    ceuNoite(hz, false); morros(hz, '#1a0c12', 40, 6); rt(ctx, 0, hz, W, H - hz, grad(hz, H, '#5a2a22', '#1c0a0a'));
    lanterna(-40, 700, 0.55, 1200, 0.28); lanterna(1120, 760, Math.PI - 0.55, 1100, 0.22);
    const fundo = suave(faixa(k, 0, 0.9)), hw = 160 + fundo * 130, hd = 40 + fundo * 60;
    el(ctx, gx + 80, gy + 30, hw + 30, hd + 26, '#8a4a30'); el(ctx, gx + 80, gy + 30, hw, hd, '#1a0806');
    if (k > 0.8) { const b = faixa(k, 0.8, 0.95); ctx.save(); ctx.beginPath(); ctx.ellipse(gx + 80, gy + 30, hw, hd, 0, 0, Math.PI * 2); ctx.clip(); el(ctx, gx + 80, gy + 30 + hd * 0.9, hw * 0.8 * b, hd * 0.5, '#8e96a6'); el(ctx, gx + 40, gy + 30 + hd * 0.7, hw * 0.3 * b, hd * 0.12, '#e8ebf1'); ctx.restore(); luz(gx + 80, gy + 50, 200, 'rgba(220,235,255,1)', 0.4 * b); }
    const cav = Math.abs(Math.sin(t * 5.5)), braco = 0.15 + cav * 0.55;
    reserva(gx - 150, gy + 40, 9, { dir: 1, olhos: 1, braco, cabeca: 0.38, treme: 0.15 }, t);
    particulas(30, (i, a, b, c) => { const q = (t * 1.6 + a) % 1; ctx.globalAlpha = (1 - q) * 0.9; el(ctx, gx + 80 + (b - 0.5) * 380 * q, gy - 20 - Math.sin(q * Math.PI) * (160 + c * 200), 5 + c * 6, 4 + c * 4, i % 2 ? '#a5563a' : '#d08a60'); });
    ctx.globalAlpha = 1;
    // a areia jogada vai formando um monte do lado
    pol(ctx, [[gx + 300, gy + 80], [gx + 380 - fundo * 20, gy + 40 - fundo * 120], [gx + 520, gy + 80]], '#9a5030');
    return () => selo(k > 0.86 ? 'TEM METAL AÍ EMBAIXO' : 'ELE ESTÁ CAVANDO', 160, k > 0.86 ? '#dfe8ff' : VERDE_PLACA, 44);
  };
  // "Embaixo da areia, aparece uma escotilha de metal": vista de cima, em ângulo; a areia escorre para os lados e a
  // tampa redonda aparece inteira, com a roda de abrir; a equipe chega na borda com as luzes do capacete
  CENAS.madEscotilha = (t, k) => {
    const tags = [], h = heroiEp(), [a] = time24(['ciencia', 'robotica', 'engenharia'], 1, 0);
    rt(ctx, 0, 0, W, H, grad(0, H, '#4a2420', '#2a1012', '#120606'));
    particulas(200, (i, x, y, c) => { ctx.globalAlpha = 0.3; el(ctx, x * W, y * H, 3 + c * 10, 2 + c * 6, i % 3 ? '#3a160e' : '#7a3a26'); }); ctx.globalAlpha = 1;
    const cx = 540, cy = 1000;
    luz(cx, cy, 520, 'rgba(210,235,255,1)', 0.3);
    escotilha(cx, cy, 300, 200, { roda: true, areia: 1 - suave(faixa(k, 0.05, 0.85)) });
    reserva(890, 820, 4.2, { dir: -1, olhos: 1, cabeca: 0.3 }, t);
    operario(tags, h, 200, 1890, 2.9, { dir: 1, tronco: 0.25, maoF: { x: 30, y: -60 } }, t);
    if (a) operario(tags, a, 880, 1900, 2.9, { dir: -1, tronco: 0.25, maoF: { x: -30, y: -60 } }, t);
    lanterna(240, 1890 - 116 * 2.9, -1.0, 800, 0.3); lanterna(840, 1900 - 116 * 2.9, Math.PI + 1.0, 800, 0.3);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); selo('UMA ESCOTILHA!', 160, '#dfe8ff', 52); };
  };
  // "...com o símbolo da Operação Marte Zero. Só que ninguém da colônia construiu isso.": a tampa de perto; a luva
  // varre a areia e aparece o símbolo da colônia, com letras gastas; em "ninguém", a luz do capacete treme
  CENAS.madSimbolo = (t, k, c) => {
    const tN = palavraEm(c, /^ningu[ée]m/i) ?? lerp(c.inicio, c.fim, 0.5), depois = t >= tN;
    rt(ctx, 0, 0, W, H, '#1a0a08');
    const cx = 540, cy = 980, r = 470, var_ = suave(faixa(k, 0.02, 0.45));
    luz(cx - 100, cy - 200, 900, 'rgba(210,235,255,1)', depois ? 0.3 + Math.abs(Math.sin(t * 13)) * 0.15 : 0.35);
    el(ctx, cx, cy, r + 40, r + 40, '#3a3f4b'); el(ctx, cx, cy, r, r, '#7d8597'); el(ctx, cx, cy, r * 0.92, r * 0.92, '#5d6575');
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; el(ctx, cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96, 12, 12, '#aeb4c0'); }
    emblema(cx, cy - 40, 200, 0.55);
    ar(ctx, cx - 300, cy + 200, 600, 70, 10, 'rgba(20,16,30,0.35)');
    ctx.save(); ctx.globalAlpha = 0.85; texto('OPERAÇÃO MARTE ZERO', cx, cy + 236, 40, '#f3eefe', { contorno: false, maxW: 560 }); ctx.restore();
    for (let i = 0; i < 14; i++) ln(ctx, cx - r + hashN(i, 4) * r * 2, cy - r + hashN(i, 5) * r * 2, cx - r + hashN(i, 4) * r * 2 + 60, cy - r + hashN(i, 5) * r * 2 + 8, 2, 'rgba(20,20,30,0.4)');   // riscos: está aqui faz tempo
    // a areia ainda em cima, do lado que a luva não varreu
    const varrido = var_ * Math.PI * 2.1, ang = varrido + Math.PI / 2;   // a luva gira em volta, a partir de baixo
    particulas(520, (i, a, b, z) => { const q = a * Math.PI * 2; if (q < varrido) return; const an = q + Math.PI / 2, d = Math.sqrt(b) * r * 0.97; ctx.globalAlpha = 0.95; el(ctx, cx + Math.cos(an) * d, cy + Math.sin(an) * d, 9 + z * 14, 6 + z * 9, i % 3 ? '#7a3a26' : '#a5563a'); });
    ctx.globalAlpha = 1;
    if (var_ < 1) { const gx = cx + Math.cos(ang) * 240, gy = cy + Math.sin(ang) * 240; el(ctx, gx, gy, 110, 90, '#e8ebf1'); el(ctx, gx + 8, gy + 14, 90, 70, '#c3c9d4'); ln(ctx, gx - 60, gy + 60, -40, H + 40, 150, '#e8ebf1'); }
    return () => selo(depois ? 'NINGUÉM DA COLÔNIA FEZ ISSO' : 'O SÍMBOLO DA COLÔNIA?!', 160, depois ? COR.alerta : COR.ouro, 42);
  };
  // votação: a equipe em volta da escotilha fechada, o robô apontando para ela; no alto, o ar dos trajes. Depois os botões
  CENAS.votaEscotilha = (t, k, cena) => {
    const tags = [], tC = palavraEm(cena, /^comenta/i) ?? lerp(cena.inicio, cena.fim, 0.6), h = heroiEp(), [a] = time24(['ciencia', 'robotica', 'engenharia'], 1, 0);
    ceuNoite(760); rt(ctx, 0, 760, W, H - 760, grad(760, H, '#4a2420', '#140707'));
    escotilha(540, 1040, 280, 150, { roda: true, emblema: true });
    luz(540, 1040, 420, 'rgba(210,235,255,1)', 0.25 + 0.05 * Math.sin(t * 3));
    reserva(860, 960, 4.4, { dir: -1, olhos: 1, braco: 0.75, cabeca: 0.3 }, t);
    operario(tags, h, 230, 1880, 2.6, { dir: 1, maoF: { x: 26, y: -70 } }, t);
    if (a) operario(tags, a, 560, 1910, 2.7, { dir: 1, tronco: 0.1 }, t);
    lanterna(260, 1880 - 116 * 2.6, -0.9, 800, 0.3);
    const seg = Math.max(0, 2 * 3600 + 50 * 60 - Math.floor((t - cena.inicio) * 30)), hh = Math.floor(seg / 3600), mm = Math.floor((seg % 3600) / 60);
    return () => {
      soltarTags(tags, faixa(k, 0.05, 0.15)); selo('VOTAÇÃO DA COLÔNIA', 160, COR.ouro, 38);
      ar(ctx, 60, 560, 270, 90, 16, '#140f26e6'); texto(`AR ${hh}:${String(mm).padStart(2, '0')}`, 195, 606, 40, '#7fd8ff', { contorno: false });
      const v = saida(clamp((t - tC + 0.2) / 0.35));
      if (v > 0) {
        texto(((cena || {}).votacao || {}).tela || '', W / 2, 256, 38, '#ffffff', { maxW: W - 80 });
        [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([r, c, l], i) => {
          const liga = Math.floor(t * 2) % 2 === i, s2 = v * (liga ? 1.08 : 1);
          ctx.save(); ctx.translate(W / 2 + l * 215, 380); ctx.scale(s2, s2); ar(ctx, -170, -55, 340, 110, 28, liga ? c : '#140f26'); texto(r, 0, 4, 54, liga ? '#140f26' : c, { contorno: false }); ctx.restore();
        });
      }
      if (t > tC + 2.4) selo('COMENTE + O PORQUÊ', 1500, COR.agua, 34);
    };
  };

  // ------------------------------------------------------------------ ep. 25 · O COLONO ZERO (dentro da escotilha)
  // Lá fora ainda é noite; lá dentro é metal azulado com luz fria (ciano). Nada aqui reaproveita cena do ep. 24.
  const AZUL_D = '#7fd8ff';
  function paredeMetal(x, y, w, h, c1 = '#2c3444', c2 = '#141922') {
    rt(ctx, x, y, w, h, grad(y, y + h, c1, c2));
    for (let i = 0; i < Math.ceil(w / 150); i++) { rt(ctx, x + i * 150, y, 3, h, 'rgba(0,0,0,0.35)'); rt(ctx, x + i * 150 + 3, y, 2, h, 'rgba(255,255,255,0.05)'); }
    for (let j = 0; j < Math.ceil(h / 220); j++) for (let i = 0; i < Math.ceil(w / 150); i++) el(ctx, x + i * 150 + 16, y + j * 220 + 20, 4, 4, 'rgba(200,210,230,0.25)');
  }
  // "A escotilha abriu com um chiado... e saiu AR lá de dentro!": a tampa ocupa a tela desde o 1º quadro; ela levanta
  // pela dobradiça de trás, o vapor escapa pelas bordas com força e uma luz azul sobe do buraco
  CENAS.zeroChiado = (t, k) => {
    const cx = 540, cy = 900, rx = 450, ry = 260, ab = suave(faixa(k, 0, 0.55)), sopro = 1 - faixa(k, 0.55, 1) * 0.5;
    rt(ctx, 0, 0, W, H, grad(0, H, '#05061a', '#2a1418', '#120606')); estrelas(90, 520);
    particulas(160, (i, x, y, c) => { ctx.globalAlpha = 0.35; el(ctx, x * W, 640 + y * (H - 640), 3 + c * 9, 2 + c * 5, i % 3 ? '#3a160e' : '#7a3a26'); }); ctx.globalAlpha = 1;
    // aro e buraco
    el(ctx, cx, cy + 18, rx * 1.12, ry * 1.12, 'rgba(0,0,0,0.5)'); el(ctx, cx, cy, rx * 1.06, ry * 1.06, '#4a5262'); el(ctx, cx, cy, rx * 0.94, ry * 0.94, '#03050c');
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2); ctx.clip();
    rt(ctx, cx - rx, cy - ry, rx * 2, ry * 2, grad(cy - ry, cy + ry, '#0a2c44', '#5ab8ff')); for (let i = 0; i < 6; i++) rt(ctx, cx - rx + 60, cy - ry + 120 + i * 60, rx * 2 - 120, 8, 'rgba(10,20,40,0.6)');
    ctx.restore();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; el(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 10, 7, '#c3c9d4'); }
    // a coluna de luz azul subindo
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, cy, 0, 0); g.addColorStop(0, `rgba(120,210,255,${0.55 * ab})`); g.addColorStop(1, 'rgba(120,210,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx * 0.9, cy); ctx.lineTo(cx - rx * 0.5, 0); ctx.lineTo(cx + rx * 0.5, 0); ctx.lineTo(cx + rx * 0.9, cy); ctx.fill(); ctx.restore();
    // a tampa: gira para trás pela dobradiça do alto (a projeção encolhe e sobe)
    const hy = cy - ry * 0.98, ang = ab * 1.25, ryT = ry * Math.cos(ang), cyT = hy + ryT;
    el(ctx, cx, cyT + 14, rx * 1.02, Math.max(6, ryT * 1.02), 'rgba(0,0,0,0.4)');
    el(ctx, cx, cyT, rx, Math.max(4, ryT), '#7d8597'); el(ctx, cx, cyT - ryT * 0.04, rx * 0.86, Math.max(3, ryT * 0.86), '#5d6575');
    if (ryT > 30) { ctx.save(); ctx.translate(cx, cyT); ctx.scale(1, ryT / rx); emblema(0, 0, rx * 0.3, 0.5); ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = rx * 0.05; ctx.beginPath(); ctx.arc(0, 0, rx * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    rt(ctx, cx - 60, hy - 24, 120, 34, '#3a3f4b');   // dobradiça
    // o vapor: jatos pelas bordas desde o 1º quadro, depois uma nuvem que sobe
    particulas(140, (i, a, b, c) => {
      const q = (t * (0.9 + c * 0.8) + a) % 1, an = b * Math.PI * 2, bx = cx + Math.cos(an) * rx * 0.95, by = cy + Math.sin(an) * ry * 0.95;
      const x = bx + Math.cos(an) * q * 260 * sopro, y = by - q * (300 + c * 500) * sopro, r = 18 + q * 90 * (0.5 + c);
      ctx.globalAlpha = (1 - q) * 0.4 * sopro; el(ctx, x, y, r, r * 0.7, i % 4 ? '#e8f4ff' : '#bfe6ff');
    });
    ctx.globalAlpha = 1; luz(cx, cy - 40, 560, 'rgba(120,210,255,1)', 0.25 + 0.35 * ab);
    return () => selo(k < 0.45 ? 'A ESCOTILHA ABRIU' : 'SAIU AR LÁ DE DENTRO!', 160, k < 0.45 ? COR.alerta : AZUL_D, 50);
  };
  // "{heroi} desce primeiro pela escada, devagar": corte do poço; a escada de metal na parede, a pessoa descendo
  // degrau por degrau com a luz do capacete apontada para baixo; lá em cima, o círculo da noite e o robô espiando
  CENAS.zeroDesce = (t, k) => {
    const tags = [], h = heroiEp();
    rt(ctx, 0, 0, W, H, '#07090f');
    paredeMetal(180, 0, 720, H, '#232a38', '#0c0f16');
    rt(ctx, 150, 0, 30, H, '#3a3f4b'); rt(ctx, 900, 0, 30, H, '#3a3f4b');
    // o topo: a boca da escotilha com a noite e o robô olhando para baixo
    el(ctx, 540, 60, 380, 120, '#03050c'); ctx.save(); ctx.beginPath(); ctx.ellipse(540, 60, 360, 110, 0, 0, Math.PI * 2); ctx.clip(); rt(ctx, 0, 0, W, 200, grad(0, 180, '#05061a', '#1a1030')); estrelas(20, 170); ctx.restore();
    reserva(760, 150, 2.6, { dir: -1, olhos: 1, cabeca: 0.6 }, t); luz(760, 120, 140, 'rgba(60,230,200,1)', 0.35);
    // a escada
    const lx = 420; rt(ctx, lx - 6, 0, 12, H, '#8e96a6'); rt(ctx, lx + 214, 0, 12, H, '#8e96a6');
    for (let y = 40; y < H; y += 90) { rt(ctx, lx, y, 220, 14, '#aeb4c0'); rt(ctx, lx, y + 14, 220, 4, 'rgba(0,0,0,0.35)'); }
    // o fundo, lá embaixo, aceso de azul
    luz(540, H + 80, 700, 'rgba(120,210,255,1)', 0.35);
    // a descida: um degrau de cada vez (anda, para, anda)
    const passos = k * 5, deg = Math.floor(passos) + suave(clamp((passos % 1) * 2)), y = 760 + deg * 90;
    lanterna(lx + 140, y - 300, Math.PI * 0.42, 900, 0.32);
    operario(tags, h, lx + 110, y, 3.6, { dir: 1, mF: { x: 18, y: -128 + (Math.floor(passos) % 2) * 10 }, mT: { x: 4, y: -118 }, tronco: -0.05 }, t);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); selo(k < 0.5 ? 'DESCENDO PRIMEIRO' : 'DEVAGAR, COMO VOCÊS PEDIRAM', 160, COR.ouro, 42); };
  };
  // "Lá embaixo tem um corredor de metal. As luzes acendem sozinhas, uma por uma.": perspectiva de um ponto; tudo escuro
  // e, em "luzes", as lâmpadas do teto acendem da mais perto para a mais longe; a equipe de costas no primeiro plano
  CENAS.zeroCorredor = (t, k, c) => {
    const tags = [], h = heroiEp(), tL = palavraEm(c, /^luzes/i) ?? lerp(c.inicio, c.fim, 0.45), fv = 540, fy = 860;
    rt(ctx, 0, 0, W, H, '#05070c');
    const anel = (q) => ({ w: lerp(1080, 70, q), y0: lerp(-40, fy - 40, q), y1: lerp(H + 60, fy + 50, q) });
    const n = 8, acesas = t < tL ? 0 : Math.min(n, (t - tL) / 0.32);
    for (let i = n - 1; i >= 0; i--) {   // segmentos do corredor, do fundo para a frente
      const q0 = i / n, q1 = (i + 1) / n, a0 = anel(Math.pow(q0, 0.7)), a1 = anel(Math.pow(q1, 0.7)), luzI = clamp(acesas - i);
      const cl = (v) => Math.round(v * (0.25 + luzI * 0.75));
      ctx.fillStyle = `rgb(${cl(60)},${cl(72)},${cl(92)})`; ctx.beginPath(); ctx.moveTo(fv - a0.w / 2, a0.y0); ctx.lineTo(fv - a1.w / 2, a1.y0); ctx.lineTo(fv - a1.w / 2, a1.y1); ctx.lineTo(fv - a0.w / 2, a0.y1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fv + a0.w / 2, a0.y0); ctx.lineTo(fv + a1.w / 2, a1.y0); ctx.lineTo(fv + a1.w / 2, a1.y1); ctx.lineTo(fv + a0.w / 2, a0.y1); ctx.fill();
      ctx.fillStyle = `rgb(${cl(40)},${cl(46)},${cl(60)})`; ctx.beginPath(); ctx.moveTo(fv - a0.w / 2, a0.y1); ctx.lineTo(fv - a1.w / 2, a1.y1); ctx.lineTo(fv + a1.w / 2, a1.y1); ctx.lineTo(fv + a0.w / 2, a0.y1); ctx.fill();
      ctx.fillStyle = `rgb(${cl(30)},${cl(34)},${cl(46)})`; ctx.beginPath(); ctx.moveTo(fv - a0.w / 2, a0.y0); ctx.lineTo(fv - a1.w / 2, a1.y0); ctx.lineTo(fv + a1.w / 2, a1.y0); ctx.lineTo(fv + a0.w / 2, a0.y0); ctx.fill();
      // costela do anel e a lâmpada do teto
      ctx.strokeStyle = `rgb(${cl(110)},${cl(120)},${cl(140)})`; ctx.lineWidth = Math.max(2, a0.w * 0.02); ctx.strokeRect(fv - a0.w / 2, a0.y0, a0.w, a0.y1 - a0.y0);
      const lw = a0.w * 0.3, ly = a0.y0 + (a0.y1 - a0.y0) * 0.04;
      ar(ctx, fv - lw / 2, ly, lw, Math.max(3, a0.w * 0.02), 4, luzI > 0 ? '#dff4ff' : '#2a3040');
      if (luzI > 0) { luz(fv, ly + 10, a0.w * 0.5, 'rgba(140,220,255,1)', 0.45 * luzI); if (luzI < 1) luz(fv, ly, a0.w * 0.2, 'rgba(255,255,255,1)', (1 - luzI)); }
    }
    luz(fv, fy, 120, 'rgba(120,210,255,1)', 0.2 + acesas / n * 0.4);
    // a equipe de costas, entrando
    operario(tags, h, 330, 1840, 3.2, { dir: 1, tronco: 0.05 }, t);
    if (t < tL) lanterna(360, 1840 - 116 * 3.2, -0.25, 900, 0.3);
    return () => { soltarTags(tags, faixa(k, 0.05, 0.15)); selo(t < tL ? 'UM CORREDOR DE METAL' : 'AS LUZES ACENDERAM SOZINHAS', 160, t < tL ? '#c3c9d4' : AZUL_D, 44); };
  };
  // "O medidor do traje sobe: tem ar de verdade aqui dentro. Alguém pressurizou esse lugar.": o mostrador redondo do
  // peito do traje, enorme; o ponteiro sai do VÁCUO (vermelho) e vai até AR RESPIRÁVEL (verde); em "Alguém", ele treme
  CENAS.zeroAr = (t, k, c) => {
    const tA = palavraEm(c, /^algu[ée]m/i) ?? lerp(c.inicio, c.fim, 0.62), sobe = suave(faixa(k, 0.05, 0.55)), depois = t >= tA;
    rt(ctx, 0, 0, W, H, grad(0, H, '#0a1a28', '#141c2a', '#06080c'));
    ctx.save(); ctx.filter = 'blur(8px)'; for (let i = 0; i < 5; i++) ar(ctx, 140 + i * 180, 140, 90, 18, 6, '#dff4ff'); ctx.restore(); luz(540, 160, 600, 'rgba(140,220,255,1)', 0.25);
    // o peito do traje e o mostrador
    ar(ctx, 40, 420, 1000, 1500, 200, '#d8dce4'); ar(ctx, 40, 420, 1000, 1500, 200, 'rgba(0,0,0,0)'); rt(ctx, 40, 1000, 1000, 30, '#e8742a');
    const cx = 540, cy = 800, r = 330;
    el(ctx, cx, cy, r + 40, r + 40, '#2a2d36'); el(ctx, cx, cy, r, r, '#05101a');
    const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    ctx.lineWidth = 46; for (const [f0, f1, cor] of [[0, 0.33, '#ff5a5a'], [0.33, 0.66, '#ffc83d'], [0.66, 1, '#5aff9a']]) { ctx.strokeStyle = cor; ctx.beginPath(); ctx.arc(cx, cy, r - 50, lerp(a0, a1, f0), lerp(a0, a1, f1)); ctx.stroke(); }
    for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); ln(ctx, cx + Math.cos(a) * (r - 90), cy + Math.sin(a) * (r - 90), cx + Math.cos(a) * (r - 120), cy + Math.sin(a) * (r - 120), 5, '#c3c9d4'); }
    const v = lerp(0.03, 0.9, sobe) + (depois ? Math.sin(t * 40) * 0.012 : 0), an = lerp(a0, a1, v);
    ln(ctx, cx, cy, cx + Math.cos(an) * (r - 70), cy + Math.sin(an) * (r - 70), 14, '#ffffff'); el(ctx, cx, cy, 34, 34, '#8e96a6');
    const kpa = Math.round(lerp(0.6, 101, Math.pow(sobe, 1.4)) * 10) / 10;
    return () => {
      texto(`${kpa.toLocaleString('pt-BR')} kPa`, cx, cy + 170, 64, '#ffffff', { contorno: false });
      texto('LÁ FORA: 0,6 kPa', cx, 1190, 34, '#2a2d36', { contorno: false });
      texto(v > 0.66 ? 'AR RESPIRÁVEL' : 'VÁCUO', cx, cy - 175, 40, v > 0.66 ? '#5aff9a' : '#ff6a6a', { contorno: false });
      selo(depois ? 'ALGUÉM PRESSURIZOU ISSO' : 'TEM AR DE VERDADE', 160, depois ? COR.alerta : AZUL_D, 44);
    };
  };
  // "Em cima de uma mesa, um capacete igual aos nossos.": uma sala pequena; um facho de luz do teto cai sobre uma mesa
  // de metal e, em cima dela, um capacete com poeira; a pessoa entra pela esquerda com a mão estendida
  CENAS.zeroMesa = (t, k) => {
    const tags = [], h = heroiEp();
    paredeMetal(0, 0, W, 1160, '#1e2634', '#0e121a'); rt(ctx, 0, 1160, W, H - 1160, grad(1160, H, '#1a1f2a', '#07090d'));
    for (let i = 0; i < 9; i++) rt(ctx, 0, 1180 + i * i * 9, W, 3, 'rgba(0,0,0,0.3)');
    // o facho
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, 'rgba(200,235,255,0.45)'); g.addColorStop(1, 'rgba(200,235,255,0.05)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(720, 0); ctx.lineTo(900, 1120); ctx.lineTo(420, 1120); ctx.fill(); ctx.restore();
    particulas(60, (i, a, b, c) => { const y = ((b * 1100 + t * (8 + c * 14)) % 1100); ctx.globalAlpha = 0.5 * c; el(ctx, 450 + a * 420 * (y / 1100) + (1 - y / 1100) * 150, y, 2 + c * 2, 2 + c * 2, '#dff4ff'); }); ctx.globalAlpha = 1;
    // a mesa
    rt(ctx, 380, 1080, 560, 40, '#8e96a6'); rt(ctx, 380, 1120, 560, 16, '#4a5262'); rt(ctx, 420, 1136, 22, 220, '#3a3f4b'); rt(ctx, 880, 1136, 22, 220, '#3a3f4b');
    el(ctx, 660, 1090, 220, 30, 'rgba(0,0,0,0.35)');
    // o capacete (igual ao da colônia: casco branco, visor dourado), com poeira
    const hx = 660, hy = 960, z = 1 + suave(faixa(k, 0, 1)) * 0.06;
    ctx.save(); ctx.translate(hx, hy); ctx.scale(z, z);
    el(ctx, 0, 0, 150, 140, '#e8ebf1'); el(ctx, -20, -30, 60, 40, 'rgba(255,255,255,0.6)'); el(ctx, 20, 20, 110, 80, '#b88a2a'); el(ctx, 0, 6, 104, 74, grad(-60, 80, '#ffd98a', '#7a4a10')); el(ctx, -30, -10, 30, 16, 'rgba(255,255,255,0.45)');
    rt(ctx, -120, 110, 240, 30, '#c3c9d4');
    particulas(90, (i, a, b, c) => { ctx.globalAlpha = 0.5; el(ctx, (a - 0.5) * 260, (b - 0.7) * 200, 2 + c * 4, 2 + c * 3, '#9a8a7a'); }); ctx.globalAlpha = 1;
    ctx.restore();
    luz(hx, hy, 220, 'rgba(220,240,255,1)', 0.3);
    const entra = suave(faixa(k, 0, 0.6));
    operario(tags, h, lerp(-60, 210, entra), 1890, 3.4, { dir: 1, anda: entra > 0 && entra < 1 ? t * 7 : 0, mF: { x: 60, y: -96 } }, t);
    return () => { soltarTags(tags, faixa(k, 0.1, 0.2)); selo('UM CAPACETE IGUAL AOS NOSSOS', 160, '#ffffff', 42); };
  };
  // "Na etiqueta: colono número zero.": a lateral do capacete bem de perto; a luva passa da esquerda para a direita
  // limpando a poeira e aparece a plaquinha com o símbolo da colônia e "COLONO Nº 0"
  CENAS.zeroEtiqueta = (t, k) => {
    rt(ctx, 0, 0, W, H, '#0c1018');
    luz(540, 700, 900, 'rgba(200,235,255,1)', 0.22);
    el(ctx, 540, 900, 760, 700, '#c3c9d4'); el(ctx, 540, 880, 740, 680, '#e8ebf1'); el(ctx, 360, 600, 200, 120, 'rgba(255,255,255,0.5)');
    for (let i = 0; i < 10; i++) ln(ctx, 200 + hashN(i, 7) * 680, 560 + hashN(i, 8) * 600, 260 + hashN(i, 7) * 680, 570 + hashN(i, 8) * 600, 3, 'rgba(60,60,70,0.25)');
    // a plaquinha
    const px = 180, py = 720, pw = 720, ph = 300;
    ar(ctx, px - 10, py - 10, pw + 20, ph + 20, 26, '#4a5262'); ar(ctx, px, py, pw, ph, 20, '#aeb4c0');
    for (const [x, y] of [[px + 24, py + 24], [px + pw - 24, py + 24], [px + 24, py + ph - 24], [px + pw - 24, py + ph - 24]]) el(ctx, x, y, 10, 10, '#5d6575');
    emblema(px + 130, py + ph / 2, 90, 0.3);
    const limpa = suave(faixa(k, 0.03, 0.42)), lx = lerp(px - 40, px + pw + 120, limpa);
    // texto escrito antes da poeira: a poeira cobre o que a luva ainda não passou
    texto('COLONO', px + 470, py + 110, 64, '#2a2d36', { contorno: false });
    texto('Nº 0', px + 470, py + 215, 110, '#c0392b', { contorno: false });
    particulas(700, (i, a, b, c) => { const x = px - 20 + a * (pw + 40); if (x < lx) return; ctx.globalAlpha = 0.95; el(ctx, x, py - 20 + b * (ph + 40), 7 + c * 11, 5 + c * 8, i % 3 ? '#8a6a52' : '#a5866a'); });
    ctx.globalAlpha = 1;
    if (limpa < 1) { el(ctx, lx + 40, py + ph / 2, 150, 130, '#e8ebf1'); el(ctx, lx + 50, py + ph / 2 + 16, 120, 100, '#c3c9d4'); ln(ctx, lx + 100, py + ph / 2 + 90, lx + 300, H + 40, 180, '#e8ebf1'); }
    if (limpa >= 1) luz(px + 470, py + 215, 200, 'rgba(255,90,90,1)', 0.15 + 0.1 * Math.sin(t * 6));
    return () => selo(limpa < 1 ? 'TEM UMA ETIQUETA' : 'COLONO NÚMERO ZERO', 160, limpa < 1 ? '#ffffff' : COR.alerta, 50);
  };
  // "E o robô? Ele para na frente de uma porta trancada... e não sai dali.": fim do corredor; uma porta redonda de
  // pressão com o símbolo e uma luz vermelha de TRANCADO piscando; o robô chega, para e fica olhando; a equipe atrás
  CENAS.zeroPorta = (t, k, c) => {
    const tags = [], h = heroiEp(), [a] = time24(['ciencia', 'robotica', 'engenharia'], 1, 0), tS = palavraEm(c, /^sai$/i) ?? lerp(c.inicio, c.fim, 0.8);
    paredeMetal(0, 0, W, 1240, '#202a3a', '#0e121a'); rt(ctx, 0, 1240, W, H - 1240, grad(1240, H, '#1c2230', '#06080c'));
    for (let i = 0; i < 5; i++) { ar(ctx, 140 + i * 180, 70, 90, 16, 6, '#dff4ff'); luz(185 + i * 180, 80, 120, 'rgba(140,220,255,1)', 0.25); }
    // a porta
    const dx = 540, dy = 760, r = 330, pisca = Math.floor(t * 2.5) % 2;
    el(ctx, dx, dy, r + 50, r + 50, '#3a3f4b'); el(ctx, dx, dy, r, r, '#6d7587'); el(ctx, dx, dy, r * 0.88, r * 0.88, '#5d6575');
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; rt(ctx, dx + Math.cos(an) * r * 0.93 - 18, dy + Math.sin(an) * r * 0.93 - 18, 36, 36, '#2a2d36'); }
    emblema(dx, dy, 120, 0.4);
    ar(ctx, dx + r + 70, dy - 90, 110, 180, 14, '#14161e'); el(ctx, dx + r + 125, dy - 30, 30, 30, pisca ? '#ff3a3a' : '#5a1010'); if (pisca) luz(dx + r + 125, dy - 30, 180, 'rgba(255,60,60,1)', 0.5);
    luz(dx, dy, 500, 'rgba(255,60,60,1)', pisca ? 0.08 : 0.02);
    // o robô chega e para
    const ch = suave(faixa(k, 0, 0.4)), rx = lerp(1180, 720, ch);
    reserva(rx, 1190, 4.4, { dir: -1, olhos: 1, anda: ch < 1 ? t * 7 : 0, cabeca: ch >= 1 ? 0.15 : 0 }, t);
    luz(rx - 40, 950, 160, 'rgba(60,230,200,1)', 0.3);
    operario(tags, h, 210, 1890, 3, { dir: 1, mF: t > tS ? { x: 70, y: -80 } : undefined }, t);
    if (a) operario(tags, a, 60, 1910, 3.1, { dir: 1 }, t);
    return () => {
      soltarTags(tags, faixa(k, 0.05, 0.15)); texto('TRANCADA', dx + r + 125, dy + 50, 24, pisca ? '#ff6a6a' : '#7a2a2a', { contorno: false });
      selo(t < tS ? 'UMA PORTA TRANCADA' : 'ELE NÃO SAI DALI', 160, t < tS ? '#c3c9d4' : VERDE_PLACA, 46);
    };
  };
  // votação: a porta trancada de frente, o robô parado na frente dela e a equipe olhando para nós; depois os botões
  CENAS.votaPortaZero = (t, k, cena) => {
    const tags = [], tC = palavraEm(cena, /^comenta/i) ?? lerp(cena.inicio, cena.fim, 0.6), h = heroiEp(), [a] = time24(['ciencia', 'robotica', 'engenharia'], 1, 0);
    paredeMetal(0, 0, W, 1260, '#1c2434', '#0c1018'); rt(ctx, 0, 1260, W, H - 1260, grad(1260, H, '#1a1f2a', '#06080c'));
    const dx = 540, dy = 740, r = 280, pisca = Math.floor(t * 2.5) % 2;
    el(ctx, dx, dy, r + 44, r + 44, '#3a3f4b'); el(ctx, dx, dy, r, r, '#6d7587'); emblema(dx, dy, 110, 0.4);
    rt(ctx, dx - r - 20, dy - 14, 2 * r + 40, 28, '#2a2d36'); el(ctx, dx + r + 70, dy, 24, 24, pisca ? '#ff3a3a' : '#5a1010'); if (pisca) luz(dx + r + 70, dy, 160, 'rgba(255,60,60,1)', 0.45);
    reserva(dx, 1150, 3.6, { dir: 1, olhos: 1, cabeca: 0.1 }, t);
    operario(tags, h, 180, 1860, 2.8, { dir: 1 }, t);
    if (a) operario(tags, a, 900, 1880, 2.8, { dir: -1 }, t);
    return () => {
      soltarTags(tags, faixa(k, 0.05, 0.15)); selo('VOTAÇÃO DA COLÔNIA', 160, COR.ouro, 38);
      const v = saida(clamp((t - tC + 0.2) / 0.35));
      if (v > 0) {
        texto(((cena || {}).votacao || {}).tela || '', W / 2, 256, 36, '#ffffff', { maxW: W - 80 });
        [['SIM', COR.ok, -1], ['NÃO', COR.alerta, 1]].forEach(([rr, cc, l], i) => {
          const liga = Math.floor(t * 2) % 2 === i, s2 = v * (liga ? 1.08 : 1);
          ctx.save(); ctx.translate(W / 2 + l * 215, 380); ctx.scale(s2, s2); ar(ctx, -170, -55, 340, 110, 28, liga ? cc : '#140f26'); texto(rr, 0, 4, 54, liga ? '#140f26' : cc, { contorno: false }); ctx.restore();
        });
      }
      if (t > tC + 2.4) selo('COMENTE + O PORQUÊ', 1500, COR.agua, 34);
    };
  };

  /** Desenha a cena nova na tela cheia, com um empurrão leve de câmera. */
  function desenharCenaNova(tm, t) {
    const k = clamp((t - tm.ini) / (tm.fim - tm.ini)), z = 1 + k * 0.05;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    A.modoLonge(99);
    const extra = CENAS[tm.tipo](t, k, tm.cena);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.imageSmoothingEnabled = true;
    // o empurrão é feito no fim (cópia ampliada), assim cada cena pode mexer no transform à vontade
    if (z > 1.001) ctx.drawImage(cv, W / 2 - W / z / 2, H * 0.4 - H / z * 0.4, W / z, H / z, 0, 0, W, H);
    ctx.drawImage(vinheta, 0, 0);
    if (extra) extra();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const corte = (EP.gancho_primeiro && tm.ini <= 0) ? 0 : clamp(1 - (t - tm.ini) / 0.12);   // ep. 22+: o 1º quadro do vídeo sem clarão
    if (corte > 0) { ctx.globalAlpha = corte * 0.5; rt(ctx, 0, 0, W, H, '#ffffff'); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // ferramentas para os vídeos extras na arte nova (construcao_laboratorio.js em diante)
  window.KIT_NOVO = { A, hashN, el, rt, ar, ln, pol, grad, lerpP, faixa, luz, roupa, LIA, VEGA, selo, mistCor, ik, CHAO, ceuMarte, morros, salaNova, gente, particulas,
    rob, equipe, tagNome, operario, soltarTags, ferramenta, mangueira, mochila, sombra, chaoMarte, horizonteColonia, poeiraNoAr, parafuso, listras, equipSala, mesaTeste, pedraBrilho, batida, estrelas, CENAS };
  window.coresNovas = coresDe; window.CENAS_NOVAS = CENAS; window.desenharCenaNova = desenharCenaNova; window.desenharMapaEp = desenharMapaEp;
})();
