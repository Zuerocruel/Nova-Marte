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
    const todos = [...and.filter((a) => a.novo), ...EP.mundo.colonos, ...and.filter((a) => !a.novo)];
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
    const corte = clamp(1 - (t - tm.ini) / 0.12);
    if (corte > 0) { ctx.globalAlpha = corte * 0.5; rt(ctx, 0, 0, W, H, '#ffffff'); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  window.coresNovas = coresDe; window.CENAS_NOVAS = CENAS; window.desenharCenaNova = desenharCenaNova; window.desenharMapaEp = desenharMapaEp;
})();
