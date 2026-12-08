// Operação Marte Zero · tutoriais animados. A página (tutoriais.py) traz INFO (linha do tempo), CX (caixas das telas,
// em px CSS), IMGS (telas do site), LIDS (liderança), PROFS (profissões) e os sprites do diretor.js + traje.js.
// quadro(i) desenha o quadro i e devolve um JPEG. O mundo é pixel art numa tela pequena (360x640) ampliada 3x;
// celular, textos, dedo e legendas são desenhados por cima na resolução cheia (1080x1920).

const W = 1080, H = 1920, LW = 360, LH = 640, K = 3, FPS = INFO.fps;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const x = cv.getContext('2d');
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; return [c, k]; }
const [pc, p] = mk(LW, LH);

// ------------------------------------------------------------------ utilidades
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const sv = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const volta = (k) => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const pisca = (t, f = 2) => Math.floor(t * f) % 2 === 0;

// ------------------------------------------------------------------ carga
const IM = {}; let falta = 0, fonteOk = false;
for (const [n, u] of Object.entries(IMGS)) { falta++; const im = new Image(); im.onload = () => { falta--; checar(); }; im.src = u; IM[n] = im; }
document.fonts.load('20px P').then(() => { fonteOk = true; checar(); });
function checar() { if (!falta && fonteOk && !window.PRONTO) { preparar(); window.PRONTO = true; } }

const AMOSTRA = {};
function corEm(nome, xi, yi) {
  const im = IM[nome];
  if (!AMOSTRA[nome]) { const [, k] = mk(im.width, im.height); k.drawImage(im, 0, 0); AMOSTRA[nome] = k; }
  const d = AMOSTRA[nome].getImageData(clamp(xi | 0, 0, im.width - 1), clamp(yi | 0, 0, im.height - 1), 1, 1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}

// ------------------------------------------------------------------ sprites
const SPR = new Map();
function sprCanvas(key, grid) {
  let c = SPR.get(key);
  if (!c) {
    [c] = mk(grid[0].length, grid.length);
    const k = c.getContext('2d');
    grid.forEach((l, j) => l.forEach((cor, i) => { if (cor) { k.fillStyle = cor; k.fillRect(i, j, 1, 1); } }));
    SPR.set(key, c);
  }
  return c;
}
const gMapa = (n) => MAPAS[n].map((l) => [...l].map((ch) => (ch === '.' ? null : PALETA[ch])));
const VEGA = () => sprCanvas('vega', gMapa('vega'));
const LIA = () => sprCanvas('lia', gMapa('lia'));
const LID = (id) => LIDS.find((l) => l.id === id);
const boneco = (seed, lid) => sprCanvas('s' + seed + (lid ? lid.id : ''), lid ? vestirTraje(gerarSprite(seed), lid) : gerarSprite(seed));
let ANA = null;   // o boneco montado no celular (tirado da prévia da tela boneco_2)
const SEED_PROF = {};
PROFS.forEach((c, i) => { SEED_PROF[c.id] = 1000 + i * 7919; });

function fig(c, can, cx, yb, s, o = {}) {
  const w = can.width * s, h = can.height * s;
  c.save(); c.globalAlpha = o.alfa ?? 1;
  c.translate(Math.round(cx), Math.round(yb - h - (o.bob || 0)));
  if (o.flip) c.scale(-1, 1);
  c.drawImage(can, -w / 2, 0, w, h);
  c.restore();
}
function sombra(c, cx, yb, w) { c.fillStyle = 'rgba(25,10,30,0.35)'; c.beginPath(); c.ellipse(cx, yb, w, Math.max(1.5, w * 0.28), 0, 0, 7); c.fill(); }
function anda(t, v = 7) { return Math.floor(t * v) % 2; }

// ------------------------------------------------------------------ texto na resolução cheia
function T(s, X, Y, tam, cor, o = {}) {
  x.font = `${tam}px P`;
  if (o.max) while (x.measureText(s).width > o.max && tam > 10) { tam -= 2; x.font = `${tam}px P`; }
  x.textAlign = o.al || 'center'; x.textBaseline = o.base || 'middle';
  if (o.borda !== false) { x.lineJoin = 'round'; x.lineWidth = o.lb || Math.max(6, tam / 4); x.strokeStyle = o.cb || '#140f26'; x.strokeText(s, X, Y); }
  x.fillStyle = cor; x.fillText(s, X, Y);
  return x.measureText(s).width;
}
function linhas(s, tam, max) {
  x.font = `${tam}px P`;
  const out = []; let l = '';
  for (const w of s.split(' ')) { const t2 = l ? l + ' ' + w : w; if (x.measureText(t2).width > max && l) { out.push(l); l = w; } else l = t2; }
  if (l) out.push(l);
  return out;
}
function rr(X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function chip(s, X, Y, tam, fundo, cor) {
  x.font = `${tam}px P`; const w = x.measureText(s).width + tam * 1.4, h = tam * 2;
  x.fillStyle = '#140f26'; rr(X - w / 2 + 6, Y - h / 2 + 6, w, h, 8); x.fill();
  x.fillStyle = fundo; rr(X - w / 2, Y - h / 2, w, h, 8); x.fill();
  T(s, X, Y + 2, tam, cor, { borda: false });
  return w;
}

// ------------------------------------------------------------------ cenário de Marte (baixa resolução)
function montes(c, hz, off, cor, alt, sd) {
  c.fillStyle = cor; c.beginPath(); c.moveTo(0, hz);
  for (let xx = 0; xx <= LW; xx += 4) { const u = (xx + off) / 50; c.lineTo(xx, hz - alt * (0.5 + 0.3 * Math.sin(u + sd) + 0.2 * Math.sin(u * 2.7 + sd * 3))); }
  c.lineTo(LW, hz); c.fill();
}
function cenario(c, t, o = {}) {
  const hz = o.hz ?? 330, noite = o.noite ?? 0, cam = o.cam ?? 0;
  const g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, noite ? '#060414' : '#1a1033'); g.addColorStop(0.6, noite ? '#171035' : '#4b2346'); g.addColorStop(1, noite ? '#3b1f3f' : '#c0613a');
  c.fillStyle = g; c.fillRect(0, 0, LW, hz + 2);
  for (let i = 0; i < 90; i++) {
    const sx = (((hash(i) * 997 - cam * 0.04) % LW) + LW) % LW, sy = hash(i + 50) * hz * 0.8;
    const a = (noite ? 0.95 : 0.5) * (0.55 + 0.45 * Math.sin(t * 2.3 + i * 1.7));
    c.fillStyle = `rgba(255,250,235,${a.toFixed(2)})`; c.fillRect(sx | 0, sy | 0, 1, 1);
  }
  const fx = (((300 - cam * 0.03) % LW) + LW) % LW;
  c.fillStyle = '#cdb9a8'; c.beginPath(); c.arc(fx, 58, 7, 0, 7); c.fill();
  c.fillStyle = '#8f7b6e'; c.beginPath(); c.arc(fx + 2, 60, 3, 0, 7); c.fill(); c.fillRect(fx - 4, 55, 2, 2);
  c.fillStyle = '#e6d5c5'; c.fillRect((((70 - cam * 0.02) % LW) + LW) % LW, 92, 3, 3);
  montes(c, hz, cam * 0.15, noite ? '#3d1d2e' : '#6e2f33', 42, 11);
  montes(c, hz, cam * 0.35, noite ? '#562819' : '#8e3b2a', 22, 23);
  const gc = c.createLinearGradient(0, hz, 0, LH);
  gc.addColorStop(0, noite ? '#7a3520' : '#b5532f'); gc.addColorStop(1, noite ? '#4a1f14' : '#7c3420');
  c.fillStyle = gc; c.fillRect(0, hz, LW, LH - hz);
  for (let i = 0; i < 70; i++) {
    const f = hash(i + 300) ** 1.5, ry = hz + 3 + f * (LH - hz);
    const rx = (((hash(i + 400) * 900 - cam * (0.6 + f * 1.4)) % LW) + LW) % LW, rw = 2 + hash(i + 500) * 3 * (1 + f * 3);
    c.fillStyle = i % 3 ? (noite ? '#5e2616' : '#9a4428') : (noite ? '#8a3f28' : '#c96a45');
    c.fillRect(rx | 0, ry | 0, rw | 0, Math.max(1, (rw / 2.5) | 0));
  }
}
function domo(c, cx, yb, w, h, corpo, faixa, prog = 1, luz = 0) {
  if (prog <= 0) return;
  c.save(); c.beginPath(); c.rect(cx - w / 2 - 2, yb - h * prog - 1, w + 4, h * prog + 2); c.clip();
  const hb = h * 0.38, r = w / 2;
  sombra(c, cx + 3, yb, r + 3);
  c.fillStyle = corpo; c.fillRect(cx - r, yb - hb, w, hb);
  c.beginPath(); c.ellipse(cx, yb - hb, r, h - hb, 0, Math.PI, 0); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(cx + r * 0.25, yb - hb, r * 0.75, hb);
  c.beginPath(); c.ellipse(cx, yb - hb, r, h - hb, 0, -Math.PI / 2, 0); c.lineTo(cx, yb - hb); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(cx - r * 0.55, yb - hb - (h - hb) * 0.6, 3, 2);
  c.fillStyle = faixa; c.fillRect(cx - r, yb - hb, w, 2);
  c.fillStyle = '#2a2350'; c.fillRect(cx - 3, yb - 8, 6, 8);
  c.fillStyle = luz ? '#ffd76a' : '#3fd0c9'; c.fillRect(cx - r * 0.7, yb - hb + 4, 4, 3); c.fillRect(cx + r * 0.7 - 4, yb - hb + 4, 4, 3);
  c.restore();
}
function estufa(c, cx, yb, w, h, t, verde = 1) {
  sombra(c, cx + 2, yb, w / 2 + 2);
  c.fillStyle = '#7a6f8f'; c.fillRect(cx - w / 2, yb - 3, w, 3);
  for (let i = 0; i < 7; i++) {
    const px = cx - w / 2 + 5 + i * (w - 10) / 6, hh = (4 + (i % 3) * 2) * verde + 1;
    c.fillStyle = verde > 0.5 ? '#2bb673' : '#8a6d3b'; c.fillRect(px | 0, (yb - 3 - hh) | 0, 3, hh | 0);
    c.fillStyle = verde > 0.5 ? '#4ed37a' : '#a88a4a'; c.fillRect((px - 1) | 0, (yb - 3 - hh) | 0, 5, 2);
  }
  c.fillStyle = 'rgba(140,235,190,0.28)'; c.beginPath(); c.ellipse(cx, yb - 3, w / 2, h, 0, Math.PI, 0); c.fill();
  c.strokeStyle = '#c8f7df'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, yb - 3, w / 2, h, 0, Math.PI, 0); c.stroke();
  c.beginPath(); c.moveTo(cx, yb - 3 - h); c.lineTo(cx, yb - 3); c.moveTo(cx - w / 2 + 3, yb - 3 - h * 0.45); c.lineTo(cx + w / 2 - 3, yb - 3 - h * 0.45); c.stroke();
}
function antena(c, cx, yb, t) {
  c.strokeStyle = '#9aa0b5'; c.lineWidth = 1; c.beginPath();
  c.moveTo(cx - 6, yb); c.lineTo(cx, yb - 40); c.lineTo(cx + 6, yb); c.moveTo(cx - 4, yb - 13); c.lineTo(cx + 4, yb - 13); c.moveTo(cx - 2, yb - 27); c.lineTo(cx + 2, yb - 27); c.stroke();
  c.fillStyle = '#eef0f8'; c.beginPath(); c.ellipse(cx + 3, yb - 42, 8, 4, -0.5, 0, 7); c.fill();
  if (pisca(t)) { c.fillStyle = '#ff4d4d'; c.fillRect(cx - 1, yb - 47, 2, 2); }
}
function paineis(c, x0, yb, n) {
  for (let i = 0; i < n; i++) {
    const px = x0 + i * 13;
    c.fillStyle = '#6b6f86'; c.fillRect(px + 5, yb - 6, 2, 6);
    c.fillStyle = '#24408f'; c.beginPath(); c.moveTo(px, yb - 6); c.lineTo(px + 12, yb - 6); c.lineTo(px + 10, yb - 12); c.lineTo(px + 2, yb - 12); c.fill();
    c.fillStyle = '#5aa0ff'; c.fillRect(px + 3, yb - 11, 2, 4); c.fillRect(px + 7, yb - 11, 2, 4);
  }
}
function tanque(c, cx, yb) {
  sombra(c, cx + 2, yb, 9); c.fillStyle = '#c9ced9'; c.fillRect(cx - 7, yb - 18, 14, 18);
  c.fillStyle = '#9aa0b5'; c.fillRect(cx + 2, yb - 18, 5, 18); c.fillStyle = '#e2603b'; c.fillRect(cx - 7, yb - 12, 14, 2);
  c.fillStyle = '#eef0f8'; c.beginPath(); c.ellipse(cx, yb - 18, 7, 2.5, 0, 0, 7); c.fill();
}
const CORES = ['#e2603b', '#3f8efc', '#2bb673', '#ffc83d', '#9b59b6', '#00b8a9'];
function colonia(c, t, cx, hz, o = {}) {
  const L = [[-215, 'antena'], [-185, 'casa', 5], [-150, 'paineis'], [-105, 'casa', 0], [-75, 'estufa'], [-40, 'casa', 1], [0, 'comando'],
    [40, 'casa', 2], [68, 'antena'], [95, 'casa', 3], [125, 'tanque'], [152, 'casa', 4], [190, 'estufa'], [228, 'casa', 1]];
  for (const [dx, tipo, k] of L) {
    const X = cx + dx;
    if (X < -60 || X > LW + 60 || (o.pula && o.pula(dx))) continue;
    if (tipo === 'casa') domo(c, X, hz, 26, 17, '#dcdfe9', CORES[k], 1, o.noite);
    else if (tipo === 'estufa') estufa(c, X, hz, 40, 20, t);
    else if (tipo === 'antena') antena(c, X, hz, t);
    else if (tipo === 'paineis') paineis(c, X - 20, hz, 4);
    else if (tipo === 'tanque') tanque(c, X, hz);
    else if (tipo === 'comando') { domo(c, X, hz, 62, 34, '#dcdfe9', '#e2603b', 1, 1); c.fillStyle = '#9aa0b5'; c.fillRect(X - 1, hz - 45, 2, 12); c.fillStyle = Math.sin(t * 4) > 0 ? '#3fd0c9' : '#1f6f6b'; c.fillRect(X - 2, hz - 47, 4, 3); }
  }
}
function robo(c, X, yb, t, o = {}) {
  const b = anda(t, 6), s = o.s || 1;
  c.save(); c.translate(Math.round(X), Math.round(yb)); if (o.flip) c.scale(-1, 1); c.scale(s, s);
  sombra(c, 0, 0, 7);
  c.fillStyle = '#1b1530'; c.fillRect(-6, -3, 4, 3); c.fillRect(2, -3, 4, 3);
  c.fillStyle = '#b7bccb'; c.fillRect(-6, -12 - b, 12, 9);
  c.fillStyle = '#6b6f86'; c.fillRect(-6, -5 - b, 12, 2);
  c.fillStyle = '#3fd0c9'; c.fillRect(1, -10 - b, 3, 2);
  c.fillStyle = '#9aa0b5'; c.fillRect(-1, -15 - b, 1, 3); c.fillStyle = '#ff4d4d'; c.fillRect(-2, -16 - b, 2, 1);
  if (o.carga) { c.fillStyle = '#b5651d'; c.fillRect(-5, -19 - b, 9, 7); c.fillStyle = '#8a4a15'; c.fillRect(-5, -16 - b, 9, 1); }
  if (o.solda && pisca(t, 12)) { c.fillStyle = '#fff4b0'; c.fillRect(7, -9 - b, 2, 2); c.fillStyle = '#ffc83d'; c.fillRect(9, -11 - b, 1, 1); c.fillRect(8, -7 - b, 1, 1); }
  c.restore();
}
function transeuntes(c, t, yb, n = 5) {
  for (let i = 0; i < n; i++) {
    const v = (8 + hash(i + 70) * 10) * (i % 2 ? 1 : -1), base = hash(i + 90) * 480;
    const X = ((((base + v * t) % 480) + 480) % 480) - 60, y = yb + (i % 3) * 14;
    if (i % 3 === 2) robo(c, X, y, t + i, { flip: v < 0, carga: i % 2 === 0 });
    else { sombra(c, X, y, 6); fig(c, boneco(300 + i * 31), X, y, 1.5, { flip: v < 0, bob: anda(t + i * 0.3) }); }
  }
}
function capsula(c, X, yb, t, fogo = 0) {
  if (fogo > 0) {
    const f = 6 + Math.sin(t * 40) * 2;
    c.fillStyle = '#ffc83d'; c.beginPath(); c.moveTo(X - 5, yb); c.lineTo(X + 5, yb); c.lineTo(X, yb + f * 2 * fogo); c.fill();
    c.fillStyle = '#fff4b0'; c.beginPath(); c.moveTo(X - 2, yb); c.lineTo(X + 2, yb); c.lineTo(X, yb + f * fogo); c.fill();
  }
  c.fillStyle = '#dcdfe9'; c.beginPath(); c.moveTo(X - 9, yb); c.lineTo(X + 9, yb); c.lineTo(X + 6, yb - 16); c.lineTo(X - 6, yb - 16); c.fill();
  c.fillStyle = '#eef0f8'; c.beginPath(); c.ellipse(X, yb - 16, 6, 5, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#3fd0c9'; c.fillRect(X - 3, yb - 14, 6, 4);
  c.fillStyle = '#e2603b'; c.fillRect(X - 9, yb - 3, 18, 3);
  c.fillStyle = '#6b6f86'; c.fillRect(X - 9, yb, 2, 3); c.fillRect(X + 7, yb, 2, 3);
}
function poeira(c, X, yb, k, n = 14, sd = 0) {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, d = k * (14 + hash(i + sd) * 22);
    c.fillStyle = `rgba(214,150,110,${(1 - k) * 0.8})`;
    c.fillRect(X + Math.cos(a) * d * (i % 2 ? 1 : -1) - 2, yb - Math.sin(a) * d * 0.35 - 2, 4, 3);
  }
}
function confete(c, t0, t, n = 40) {
  if (t < t0) return;
  for (let i = 0; i < n; i++) {
    const k = t - t0, vx = (hash(i) - 0.5) * 120, vy = -60 - hash(i + 9) * 90;
    const X = LW / 2 + vx * k, Y = 260 + vy * k + 70 * k * k;
    if (Y > LH) continue;
    c.fillStyle = CORES[i % 6]; c.fillRect(X | 0, Y | 0, 2 + (i % 2), 2);
  }
}

// ------------------------------------------------------------------ zoom, etiquetas e fundadoras
let ZOOM = { z: 1, fx: LW / 2, fy: LH / 2, sx: 0, sy: 0 };
const ETQ = [];
function zoom(z, fx, fy) { ZOOM.z = z; ZOOM.fx = fx; ZOOM.fy = fy; }
function blit() {
  const z = ZOOM.z, sw = LW / z, sh = LH / z;
  ZOOM.sx = clamp(ZOOM.fx - sw / 2, 0, LW - sw); ZOOM.sy = clamp(ZOOM.fy - sh / 2, 0, LH - sh);
  x.imageSmoothingEnabled = false;
  x.drawImage(pc, ZOOM.sx, ZOOM.sy, sw, sh, 0, 0, W, H);
}
const L2F = (xl, yl) => [(xl - ZOOM.sx) * K * ZOOM.z, (yl - ZOOM.sy) * K * ZOOM.z];
function etq(xl, yl, txt, cor = '#ffffff', o = {}) { ETQ.push({ xl, yl, txt, cor, ...o }); }
function etiquetas() {
  for (const e of ETQ) {
    const [X, Y] = L2F(e.xl, e.yl), tam = e.tam || 22;
    x.globalAlpha = e.alfa ?? 1;
    x.font = `${tam}px P`; const w = x.measureText(e.txt).width + tam * 0.9, h = tam * 1.7;
    const s = e.pop != null ? volta(e.pop) : 1;
    x.save(); x.translate(X, Y); x.scale(s, s);
    x.fillStyle = '#140f26e8'; rr(-w / 2, -h, w, h, 6); x.fill();
    x.fillStyle = e.cor; x.fillRect(-w / 2 + 4, -h, w - 8, 4);
    T(e.txt, 0, -h / 2 + 2, tam, e.cor, { borda: false });
    x.restore(); x.globalAlpha = 1;
  }
  ETQ.length = 0;
}
const FALA = (c, t) => t >= c.fala_ini && t <= c.fala_fim;
function fundadora(c2, nome, cx, yb, s, t, falando, o = {}) {
  const bob = falando ? anda(t, 6) * Math.max(1, s * 0.5) : (Math.sin(t * 2) > 0.92 ? 1 : 0);
  sombra(c2, cx, yb, s * 5);
  fig(c2, nome === 'vega' ? VEGA() : LIA(), cx, yb, s, { bob: bob + (o.pulo || 0), flip: o.flip });
  if (o.acena) { const a = Math.sin(t * 10) > 0; c2.fillStyle = PALETA.S; c2.fillRect(cx + s * 5 + (a ? 1 : 0), yb - s * 12 - (o.pulo || 0) - bob, s, s * 2); }
}

// ------------------------------------------------------------------ celular
const PHX = 400, PHY = 300, PHW = 640, PHH = 980;
const SX = PHX + 18, SY = PHY + 18, SWD = PHW - 36, SHD = PHH - 36, TOPO_TELA = 96;
const CW = SWD, CHT = SHD - TOPO_TELA - 6, S = CW / 412;
const [tc, tk] = mk(CW, CHT);
let PASSOS = [], FUNDO = '#150f27';
const GRUPO = (tela) => (tela || '').replace(/_(dados|completo|cheio|vazio|copiado|convite|\d)$/, '');
const grupoDe = (tela) => ({ form: 'form', entrar: 'entrar', convite: 'convite', epica: 'epica', home: 'home', mundo: 'mundo' }[GRUPO(tela)] || GRUPO(tela));
const topoDe = (tela) => (IM[tela].height / 2 < CHT / S ? 40 : 0);

function preparar() {
  FUNDO = corEm('home', 4, 1500);
  // o boneco da Ana: as 12x12 células da prévia (boneco_2), sem o fundo
  if (IM.boneco_2) {
    const [px0, py0, pw] = CX.boneco.preview, cel = (pw / 12) * 2, g = [];
    const dist = (a, b) => { const A = a.match(/\d+/g).map(Number), B = b.match(/\d+/g).map(Number); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]); };
    for (let j = 0; j < 12; j++) {
      const l = [], f1 = corEm('boneco_2', px0 * 2 + cel * 0.5, py0 * 2 + cel * (j + 0.5)), f2 = corEm('boneco_2', px0 * 2 + cel * 11.5, py0 * 2 + cel * (j + 0.5));
      for (let i = 0; i < 12; i++) { const cor = corEm('boneco_2', px0 * 2 + cel * (i + 0.5), py0 * 2 + cel * (j + 0.5)); l.push(dist(cor, f1) < 24 || dist(cor, f2) < 24 ? null : cor); }
      g.push(l);
    }
    ANA = sprCanvas('ana', g);
  }
  for (const c of INFO.cenas) {
    for (const s of c.celular || []) {
      let t;
      if (s.pal) { const w = c.palavras.find((w) => norm(w.p).startsWith(norm(s.pal))); t = w ? w.i : c.fala_ini; }
      else if (!s.em) t = c.ini;
      else t = c.fala_ini + s.em * (c.fala_fim - c.fala_ini);
      t += s.atraso || 0;
      PASSOS.push({ ...s, t });
      if (s.sobre) PASSOS.push({ t: t + 0.38, sobreTela: s.sobre });
      if (s.depois) PASSOS.push({ t: t + 0.38, tela: s.depois, mantem: true });
    }
  }
  PASSOS.sort((a, b) => a.t - b.t);
}

function estadoCel(t) {
  const st = { tela: null, telaAnt: null, rolarAnt: 0, tTela: -99, desl: false, url: '', rolar: 0, rolarDe: 0, tRolar: -99, sobre: null,
    vazios: {}, ocultos: {}, dig: {}, most: {}, toques: [], lupa: null, dest: null, flash: -99, moedas: -99, coroa: 1e9, entra: -99, sai: 1e9 };
  const rol = (tt) => lerp(st.rolarDe, st.rolar, sv((tt - st.tRolar) / 0.8));
  for (const s of PASSOS) {
    if (s.t > t + 0.6) break;
    if (s.toque) st.toques.push({ alvo: s.toque, tap: s.t + 0.3 });
    if (s.t > t) continue;
    if (s.tela && s.tela !== st.tela) {
      st.telaAnt = st.tela; st.rolarAnt = st.tela ? rol(s.t) : 0; st.tela = s.tela; st.tTela = s.t; st.desl = !!s.desliza && !!st.telaAnt;
      if (!s.mantem && (s.desliza || !st.telaAnt)) { st.rolarDe = st.rolar = s.rolar ?? 0; st.tRolar = -99; }
    }
    if (s.vazios) { st.vazios = {}; s.vazios.forEach(([k, n]) => { st.vazios[k] = n; }); }
    if (s.ocultos) { st.ocultos = {}; s.ocultos.forEach((k) => { st.ocultos[k] = 1; }); }
    if (s.url) st.url = s.url;
    if (s.rolar != null && !(s.tela && (s.desliza || st.tTela === s.t))) { st.rolarDe = rol(s.t); st.rolar = s.rolar; st.tRolar = s.t; }
    if (s.sobreTela) st.sobre = s.sobreTela;
    if (s.digitar) st.dig[s.digitar] = s.t + 0.4;
    if (s.mostrar) st.most[s.mostrar] = s.t;
    if (s.lupa) st.lupa = { alvo: s.lupa, t: s.t, dur: s.dur || 2 };
    if (s.destaque) st.dest = { alvo: s.destaque, t: s.t, dur: s.dur || 2 };
    if (s.flash) st.flash = s.t + 0.3;
    if (s.moedas) st.moedas = s.t + 0.3;
    if (s.coroa) st.coroa = s.t;
    if (s.entra) { st.entra = s.t; st.sai = 1e9; }
    if (s.sai) st.sai = s.t + 0.9;
  }
  st.rol = rol;
  return st;
}
// caixa (CSS da imagem) → px dentro da tela de conteúdo (tc)
function caixaTela(alvo, tela, rolar, dy = 0) {
  const [g, n] = alvo.split('.'), b = CX[g] && CX[g][n];
  if (!b || !IM[tela]) return null;
  const cw = IM[tela].width / 2, offX = (412 - cw) / 2, top = topoDe(tela);
  return { x: (offX + b[0]) * S, y: (top + b[1] - rolar) * S + dy, w: b[2] * S, h: b[3] * S, b };
}
function desenharTela(st, t) {
  tk.fillStyle = FUNDO; tk.fillRect(0, 0, CW, CHT);
  const uma = (tela, rolar, dy) => {
    const im = IM[tela]; if (!im) return;
    const cw = im.width / 2, offX = (412 - cw) / 2, top = topoDe(tela);
    if (top) { tk.fillStyle = '#e8e2ff'; tk.font = `${Math.round(13 * S)}px P`; tk.textAlign = 'left'; tk.textBaseline = 'middle';
      const rot = { entrar: 'Entrar na sua conta', convite: 'Colônia ao vivo', epica: 'Missões épicas da semana' }[grupoDe(tela)];
      if (rot) tk.fillText(rot, offX * S, 18 * S + dy); }
    tk.drawImage(im, offX * S, (top - rolar) * S + dy, cw * S, (im.height / 2) * S);
    if (tela !== st.tela) return;
    const g = grupoDe(tela);
    if (st.sobre && g === 'form' && IM[st.sobre]) { const b = caixaTela('form.boneco', tela, rolar, dy); tk.drawImage(IM[st.sobre], b.x, b.y, b.w, b.h); }
    for (const [k, n] of Object.entries(st.vazios)) {
      if (k.split('.')[0] !== g) continue;
      const b = caixaTela(k, tela, rolar, dy); if (!b) continue;
      const d0 = st.dig[k], dur = n * 0.075 + 0.15, prog = d0 != null ? clamp((t - d0) / dur) : 0;
      const ini = 12 + prog * (n * 8.4 + 2);
      if (prog < 1) { tk.fillStyle = corEm(tela, (b.b[0] + b.b[2] - 10) * 2, (b.b[1] + b.b[3] / 2) * 2); tk.fillRect(b.x + ini * S, b.y + 5 * S, b.w - (ini + 5) * S, b.h - 10 * S); }
      if (d0 != null && t > d0 - 0.3 && t < d0 + dur + 0.7 && pisca(t, 3)) { tk.fillStyle = '#ffd84a'; tk.fillRect(b.x + (ini + 1) * S, b.y + b.h * 0.25, 2.5 * S, b.h * 0.5); }
    }
    for (const k of Object.keys(st.ocultos)) {
      if (k.split('.')[0] !== g) continue;
      const b = caixaTela(k, tela, rolar, dy), m = st.most[k];
      const a = m == null ? 1 : 1 - seg(t, m, m + 0.3);
      if (a > 0) { tk.globalAlpha = a; tk.fillStyle = corEm(tela, (b.b[0] + b.b[2] - 3) * 2, (b.b[1] + 3) * 2); tk.fillRect(b.x, b.y, b.w, b.h); tk.globalAlpha = 1; }
    }
  };
  if (st.desl && st.telaAnt && t - st.tTela < 0.55) { const q = sv((t - st.tTela) / 0.55); uma(st.telaAnt, st.rolarAnt, -q * CHT); uma(st.tela, st.rol(t), (1 - q) * CHT); }
  else uma(st.tela, st.rol(t), 0);
}
const MAO = ['...KK.......', '..KWWK......', '..KWWK......', '..KWWK......', '..KWWKKK....', '..KWWKWWKK..', 'KKKWWKWWKWK.',
  'KWKWWWWWWWWK', 'KWWWWWWWWWWK', '.KWWWWWWWWWK', '..KWWWWWWWK.', '...KWWWWWK..', '....KKKKK...'];
const MAOC = () => sprCanvas('mao', MAO.map((l) => [...l].map((ch) => (ch === 'K' ? '#1b1530' : ch === 'W' ? '#f4f1ff' : null))));
function desenharMao(X, Y, aperta, alfa) {
  const s = 9, can = MAOC();
  x.save(); x.globalAlpha = alfa; x.imageSmoothingEnabled = false;
  x.translate(X, Y + (aperta ? 8 : 0)); x.rotate(-0.18); const k = aperta ? 0.92 : 1; x.scale(k, k);
  x.drawImage(can, -3.5 * s, 0, can.width * s, can.height * s);
  x.restore();
}
function moldura(X, Y, url) {
  x.fillStyle = 'rgba(10,5,20,0.45)'; rr(X + 18, Y + 22, PHW, PHH, 64); x.fill();
  x.fillStyle = '#5a4b94'; rr(X - 7, Y - 7, PHW + 14, PHH + 14, 68); x.fill();
  x.fillStyle = '#0e0b1c'; rr(X, Y, PHW, PHH, 60); x.fill();
  x.fillStyle = '#5a4b94'; x.fillRect(X + PHW + 5, Y + 210, 9, 100); x.fillRect(X - 14, Y + 180, 9, 64);
  const sx = X + 18, sy = Y + 18;
  x.fillStyle = FUNDO; rr(sx, sy, SWD, SHD, 44); x.fill();
  T('9:41', sx + 70, sy + 26, 18, '#e8e2ff', { borda: false });
  x.fillStyle = '#e8e2ff'; x.fillRect(sx + SWD - 82, sy + 18, 40, 18); x.fillRect(sx + SWD - 40, sy + 23, 4, 8);
  x.fillStyle = '#0e0b1c'; rr(sx + SWD / 2 - 70, sy + 8, 140, 30, 15); x.fill();
  x.fillStyle = '#2a2150'; rr(sx + 16, sy + 46, SWD - 32, 42, 21); x.fill();
  T('🔒', sx + 40, sy + 68, 16, '#9be7a0', { borda: false });
  T(INFO.site + (url || ''), sx + SWD / 2 + 10, sy + 68, 16, '#d9d2ff', { borda: false, max: SWD - 100 });
}
function celular(c, lt, t) {
  const st = estadoCel(t);
  if (!st.tela) return;
  let dy = 0;
  if (t - st.entra < 0.65) dy = (1 - volta(seg(t, st.entra, st.entra + 0.65))) * 1400;
  if (t > st.sai) dy = sv((t - st.sai) / 0.5) * 1500;
  const X = PHX, Y = PHY + dy;
  desenharTela(st, t);
  moldura(X, Y, st.url);
  x.save(); rr(SX, SY + dy + TOPO_TELA, CW, CHT, [0, 0, 44, 44]); x.clip();
  x.drawImage(tc, SX, SY + dy + TOPO_TELA);
  x.restore();
  const tela2full = (b) => ({ x: SX + b.x, y: SY + dy + TOPO_TELA + b.y, w: b.w, h: b.h });
  // destaque
  if (st.dest && t < st.dest.t + st.dest.dur) {
    const b0 = caixaTela(st.dest.alvo, st.tela, st.rol(t)); if (b0) {
      const b = tela2full(b0), k = volta(seg(t, st.dest.t, st.dest.t + 0.3)), pul = 6 + Math.sin(t * 9) * 4;
      x.globalAlpha = k; x.strokeStyle = '#ffd84a'; x.lineWidth = pul; rr(b.x - 10, b.y - 8, b.w + 20, b.h + 16, 10); x.stroke();
      const ax = b.x - 46 + Math.sin(t * 8) * 10, ay = b.y + b.h / 2;
      x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(ax + 30, ay); x.lineTo(ax, ay - 22); x.lineTo(ax, ay + 22); x.fill();
      x.globalAlpha = 1;
    }
  }
  // lupa
  if (st.lupa && t < st.lupa.t + st.lupa.dur) {
    const b0 = caixaTela(st.lupa.alvo, st.tela, st.rol(t));
    if (b0) {
      const k = Math.min(volta(seg(t, st.lupa.t, st.lupa.t + 0.35)), 1 - seg(t, st.lupa.t + st.lupa.dur - 0.25, st.lupa.t + st.lupa.dur));
      const r = 190 * k, m = 2.0, cx0 = b0.x + Math.min(b0.w, 260) / 2 + (b0.w > 300 ? 0 : 0), cy0 = b0.y + b0.h / 2;
      const LX = clamp(SX + cx0, SX + 120, SX + CW - 120), LY = clamp(SY + dy + TOPO_TELA + cy0 - 40, SY + dy + 200, SY + dy + SHD - 200);
      if (r > 4) {
        x.save(); x.beginPath(); x.arc(LX, LY, r, 0, 7); x.clip();
        x.fillStyle = FUNDO; x.fillRect(LX - r, LY - r, r * 2, r * 2);
        x.imageSmoothingEnabled = true; x.drawImage(tc, cx0 - r / m, cy0 - r / m, (r * 2) / m, (r * 2) / m, LX - r, LY - r, r * 2, r * 2); x.imageSmoothingEnabled = false;
        x.restore();
        x.strokeStyle = '#140f26'; x.lineWidth = 20; x.beginPath(); x.arc(LX, LY, r + 4, 0, 7); x.stroke();
        x.strokeStyle = '#ffd84a'; x.lineWidth = 10; x.beginPath(); x.arc(LX, LY, r + 4, 0, 7); x.stroke();
        x.strokeStyle = '#ffd84a'; x.lineWidth = 22; x.beginPath(); x.moveTo(LX + r * 0.75, LY + r * 0.75); x.lineTo(LX + r * 1.15, LY + r * 1.15); x.stroke();
      }
    }
  }
  // dedo
  const prox = st.toques.find((q) => t < q.tap + 1.4);
  if (prox && t > prox.tap - 0.6) {
    const i = st.toques.indexOf(prox), ant = st.toques[i - 1];
    const rol = st.rol(Math.min(t, prox.tap));
    const b0 = caixaTela(prox.alvo, st.tela, rol);
    if (b0) {
      const alvo = tela2full(b0), tx = alvo.x + Math.min(alvo.w * 0.5, 120), ty = alvo.y + alvo.h * 0.55;
      const desc = [SX + CW * 0.82, SY + dy + SHD + 60];
      let de = desc;
      if (ant && prox.tap - ant.tap < 1.6) { const ba = caixaTela(ant.alvo, st.tela, st.rol(ant.tap)); if (ba) { const fa = tela2full(ba); de = [fa.x + Math.min(fa.w * 0.5, 120), fa.y + fa.h * 0.55]; } }
      let px, py, a = 1;
      if (t < prox.tap) { const k = sv(seg(t, prox.tap - 0.55, prox.tap - 0.05)); px = lerp(de[0], tx, k); py = lerp(de[1], ty, k); a = de === desc ? seg(t, prox.tap - 0.6, prox.tap - 0.4) : 1; }
      else { const k = sv(seg(t, prox.tap + 0.9, prox.tap + 1.35)); px = lerp(tx, desc[0], k); py = lerp(ty, desc[1], k); a = 1 - k; }
      const dt = t - prox.tap;
      if (dt >= 0 && dt < 0.6) for (let j = 0; j < 2; j++) { const q = clamp(dt / 0.5 - j * 0.3); if (q > 0 && q < 1) { x.strokeStyle = `rgba(255,216,74,${1 - q})`; x.lineWidth = 8; x.beginPath(); x.arc(tx, ty, 20 + q * 70, 0, 7); x.stroke(); } }
      desenharMao(px, py, dt >= 0 && dt < 0.2, a);
    }
  }
  // moedas
  if (t > st.moedas && t < st.moedas + 2.6) {
    const k = t - st.moedas, b0 = caixaTela('epica.botao', st.tela, st.rol(t)), b = b0 ? tela2full(b0) : { x: SX + CW / 2, y: SY + 400, w: 10, h: 10 };
    for (let i = 0; i < 26; i++) {
      const vx = (hash(i) - 0.5) * 900, vy = -500 - hash(i + 5) * 700, X = b.x + b.w / 2 + vx * k, Y = b.y + vy * k + 900 * k * k;
      x.fillStyle = '#ffd84a'; x.fillRect(X - 12, Y - 12, 24, 24); x.fillStyle = '#e2a200'; x.fillRect(X - 4, Y - 8, 8, 16);
    }
    const s = volta(seg(t, st.moedas, st.moedas + 0.35));
    x.save(); x.translate(PHX + PHW / 2, PHY + 700 - k * 30); x.scale(s, s);
    x.fillStyle = '#140f26e8'; rr(-280, -70, 560, 200, 20); x.fill();
    T('+300 MOEDAS', 0, 0, 56, '#ffd84a', { lb: 14 }); T('+150 XP', 0, 80, 44, '#8fe6ff', { lb: 12 });
    x.restore();
  }
  // flash
  if (t > st.flash && t < st.flash + 0.7) { x.fillStyle = `rgba(255,255,255,${(1 - (t - st.flash) / 0.7).toFixed(2)})`; x.fillRect(0, 0, W, H); }
  return st;
}
function cenaCelular(c, lt, d, t) {
  cenario(p, t, { hz: 300, cam: t * 6 });
  colonia(p, t, 180 - t * 3, 300);
  transeuntes(p, t, 470, 6);
  const fala = c.voz === c.quem && FALA(c, t);
  return () => {
    blit(); etiquetas();
    // a apresentadora em pé, ao lado do celular
    const st = estadoCel(t);
    x.imageSmoothingEnabled = false;
    const s = 21, can = c.quem === 'vega' ? VEGA() : LIA(), bob = fala ? anda(t, 6) * 9 : 0;
    x.fillStyle = 'rgba(25,10,30,0.4)'; x.beginPath(); x.ellipse(205, 1268, 110, 26, 0, 0, 7); x.fill();
    x.drawImage(can, 205 - 6 * s, 1268 - 12 * s - bob, 12 * s, 12 * s);
    if (t > st.coroa) {
      const k = volta(seg(t, st.coroa, st.coroa + 0.4)), y0 = 1268 - 12 * s - 90 - Math.sin(t * 5) * 10;
      x.save(); x.translate(205, y0); x.scale(k, k);
      x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(-70, 40); x.lineTo(-70, -20); x.lineTo(-35, 10); x.lineTo(0, -40); x.lineTo(35, 10); x.lineTo(70, -20); x.lineTo(70, 40); x.fill();
      x.fillStyle = '#e04f5f'; x.fillRect(-10, 12, 20, 20);
      x.restore();
      T('CONCORRA A', 205, y0 - 110, 30, '#ffd84a'); T('CARGOS!', 205, y0 - 70, 30, '#ffd84a');
    }
    celular(p, lt, t);
  };
}

// ------------------------------------------------------------------ cenas do cadastro
function cenaGanchoCasa(c, lt, d, t) {
  cenario(p, t, { hz: 360 });
  colonia(p, t, 180, 360, { pula: (dx) => dx === 40 });
  const lx = 220, ly = 360;
  // terreno livre: contorno piscando e placa
  p.strokeStyle = pisca(t, 3) ? '#ffd84a' : '#fff4b0'; p.setLineDash([3, 2]); p.lineWidth = 1;
  p.strokeRect(lx - 16, ly - 4, 32, 7); p.setLineDash([]);
  p.fillStyle = '#6b4a2a'; p.fillRect(lx + 18, ly - 16, 2, 16); p.fillStyle = '#eef0f8'; p.fillRect(lx + 12, ly - 24, 16, 10);
  p.fillStyle = '#e04f5f'; p.fillRect(lx + 18, ly - 22, 3, 4); p.fillRect(lx + 18, ly - 17, 3, 2);
  // a casa "fantasma" que pode ser sua
  p.globalAlpha = 0.25 + 0.2 * Math.sin(t * 4); domo(p, lx, ly, 26, 17, '#ffd84a', '#ffd84a', 1); p.globalAlpha = 1;
  const vx = lerp(-20, lx - 40, sv(seg(lt, 0.2, 2.2)));
  fundadora(p, 'vega', vx, ly + 20, 2, t, FALA(c, t) && lt > 2.2);
  transeuntes(p, t, 470, 5);
  zoom(lerp(1, 1.9, sv(seg(lt, 0.4, d * 0.7))), lx - 10, ly - 10);
  etq(lx, ly - 24, 'SUA CASA?', '#ffd84a', { tam: 22, pop: seg(lt, 1.6, 2.0) });
  return () => { blit(); etiquetas(); isca(lt); };
}
function isca(lt) {
  const s = volta(seg(lt, 0.05, 0.45)), ls = linhas(INFO.isca, 76, 960);
  x.save(); x.translate(W / 2, 250); x.scale(s, s); x.rotate(-0.03);
  x.fillStyle = '#140f26e0'; rr(-520, -90 - (ls.length - 1) * 45, 1040, 150 + (ls.length - 1) * 95, 22); x.fill();
  x.fillStyle = '#e04f5f'; x.fillRect(-520, -90 - (ls.length - 1) * 45, 16, 150 + (ls.length - 1) * 95);
  ls.forEach((l, i) => T(l, 8, -15 - (ls.length - 1) * 45 + i * 95, 76, i === ls.length - 1 ? '#ffd84a' : '#ffffff', { lb: 16 }));
  x.restore();
}
function cenaChegada(c, lt, d, t) {
  const hz = 300, X = 175, yb = 400;
  cenario(p, t, { hz, noite: 0.4 });
  colonia(p, t, 180, hz);
  const a = d * 0.3, pou = d * 0.38;
  const yC = lerp(-80, yb, sv(seg(lt, 0.2, a)) ** 0.8);
  const em = (fn) => { p.save(); p.translate(X, yb); p.scale(3, 3); fn(); p.restore(); };
  if (lt < pou + 0.6) { p.save(); p.translate(X, yC); p.scale(3, 3); capsula(p, 0, 0, t, lt < a ? 1 : 0); p.restore(); }
  em(() => poeira(p, 0, 0, seg(lt, a, a + 0.9)));
  // a casa sobe, com robôs ajudando
  const prog = sv(seg(lt, pou, d * 0.62));
  em(() => domo(p, 0, 0, 34, 22, '#dcdfe9', '#2bb673', prog, 1));
  if (prog > 0 && prog < 1) {
    robo(p, X - 72, yb + 6, t, { solda: true, s: 2.5 }); robo(p, X + 72, yb + 6, t + 0.5, { solda: true, flip: true, s: 2.5 });
    for (let i = 0; i < 8; i++) { p.fillStyle = '#fff4b0'; p.fillRect(X - 45 + hash(i + Math.floor(t * 12)) * 90, yb - prog * 66 + hash(i + 3) * 8, 2, 2); }
  }
  // a Ana sai pela porta
  const sai = seg(lt, d * 0.62, d * 0.78), ax = X + sai * 62;
  if (sai > 0 && ANA) { sombra(p, ax, yb + 32, 16); fig(p, ANA, ax, yb + 32, 4, { bob: sai < 1 ? anda(t) * 2 : (Math.sin(t * 8) > 0 ? 4 : 0) }); }
  // Vega e Lia chegam acenando
  const ch = sv(seg(lt, d * 0.66, d * 0.86));
  fundadora(p, 'vega', lerp(-40, 62, ch), yb + 60, 4, t, false, { acena: ch >= 1 });
  fundadora(p, 'lia', lerp(LW + 40, 300, ch), yb + 60, 4, t, false, { acena: ch >= 1, flip: true });
  confete(p, d * 0.74, lt);
  if (sai > 0.3) { etq(ax, yb - 22, 'ANA', '#ffffff', { tam: 30, pop: seg(sai, 0.3, 0.6) }); etq(ax, yb - 40, 'BOTÂNICO(A)', '#4ed37a', { tam: 22, pop: seg(sai, 0.5, 0.8) }); }
  return () => {
    blit(); etiquetas();
    if (lt > d * 0.74) { const s = volta(seg(lt, d * 0.74, d * 0.74 + 0.4)); x.save(); x.translate(W / 2, 360); x.scale(s, s); T('VOCÊ CHEGOU!', 0, 0, 72, '#ffd84a', { lb: 16 }); x.restore(); }
    else if (lt < d * 0.62) T('SUA CASA ESTÁ CHEGANDO...', W / 2, 330, 44, '#ffffff', { max: 980 });
  };
}
const NOMES = ['Leo', 'Mari', 'Zeca', 'Bia', 'Duda', 'Caio', 'Lu', 'Theo', 'Nina', 'Rafa', 'Gabi', 'Juca', 'Pri', 'Vini', 'Lara'];
function cenaAoVivo(c, lt, d, t) {
  const hz = 300, fase2 = d * 0.48;
  cenario(p, t, { hz });
  colonia(p, t, 180, hz);
  const anaX = 236, anaY = 420;
  const gente = [];
  for (let i = 0; i < 15; i++) {
    const v = (6 + hash(i + 7) * 8) * (i % 2 ? 1 : -1), X = ((((hash(i) * 420 + v * t) % 420) + 420) % 420) - 30, Y = 340 + hash(i + 40) * 230;
    if (Math.abs(X - anaX) < 26 && Math.abs(Y - anaY) < 30) continue;
    gente.push([Y, () => { sombra(p, X, Y, 6); fig(p, boneco(500 + i * 13), X, Y, 2, { flip: v < 0, bob: anda(t + i) }); etq(X, Y - 26, NOMES[i], '#ffffff', { tam: 15 }); }]);
  }
  gente.push([anaY, () => { if (ANA) { sombra(p, anaX, anaY, 7); fig(p, ANA, anaX, anaY, 2, { bob: Math.sin(t * 3) > 0.6 ? 1 : 0 }); } etq(anaX, anaY - 26, 'ANA', '#ffd84a', { tam: 18 }); }]);
  gente.sort((a, b) => a[0] - b[0]).forEach((g) => g[1]());
  const ac = sv(seg(lt, d * 0.2, d * 0.36));
  zoom(lerp(1, 2.2, ac), lerp(LW / 2, anaX, ac), lerp(LH / 2, anaY - 20, ac));
  if (ac > 0.6) { p.strokeStyle = pisca(t, 4) ? '#ffd84a' : '#fff4b0'; p.lineWidth = 1; p.beginPath(); p.ellipse(anaX, anaY, 12, 4, 0, 0, 7); p.stroke(); }
  return () => {
    blit(); etiquetas();
    // barra de busca (como no site)
    const k1 = seg(lt, 0.3, d * 0.18), txt = 'Ana'.slice(0, Math.ceil(k1 * 3));
    if (lt < fase2) {
      x.fillStyle = '#140f26e8'; rr(90, 330, 900, 110, 14); x.fill(); x.strokeStyle = '#7a6cc4'; x.lineWidth = 4; rr(90, 330, 900, 110, 14); x.stroke();
      T(txt ? txt + (pisca(t, 3) ? '|' : '') : 'Procure seu nome...', 130, 387, 34, txt ? '#ffffff' : '#9a91c4', { al: 'left', borda: false });
      x.fillStyle = '#e2603b'; rr(760, 345, 210, 80, 10); x.fill(); T('PROCURAR', 865, 388, 22, '#ffffff', { borda: false });
      if (ac > 0.6) { const [X, Y] = L2F(anaX, anaY - 40); T('VOCÊ!', X, Y - 30 - Math.abs(Math.sin(t * 6)) * 20, 50, '#ffd84a'); }
    }
    // a TV do episódio
    if (lt > fase2) {
      const k = volta(seg(lt, fase2, fase2 + 0.45)), q = lt - fase2;
      x.save(); x.translate(W / 2, 760); x.scale(k, k);
      tvEpisodio(q, d - fase2, t);
      x.restore();
    }
  };
}
const [tvc, tv] = mk(220, 140);
function tvEpisodio(q, dur, t) {
  tv.fillStyle = '#2a1a3e'; tv.fillRect(0, 0, 220, 140);
  const hz = 110; const g = tv.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#1a1033'); g.addColorStop(1, '#c0613a'); tv.fillStyle = g; tv.fillRect(0, 0, 220, hz);
  tv.fillStyle = '#b5532f'; tv.fillRect(0, hz, 220, 30);
  const cura = sv(seg(q, dur * 0.45, dur * 0.75));
  estufa(tv, 110, hz, 150, 60, t, 0.25 + cura * 0.75);
  const ax = lerp(250, 130, sv(seg(q, dur * 0.2, dur * 0.45)));
  if (ANA) { fig(tv, ANA, ax, hz + 8, 2, { bob: anda(t), flip: true }); }
  if (cura > 0 && cura < 1) for (let i = 0; i < 6; i++) { tv.fillStyle = '#8fe6ff'; tv.fillRect(ax - 26 + i * 3, hz - 18 + ((t * 40 + i * 7) % 14), 1, 2); }
  x.fillStyle = '#140f26'; rr(-430, -330, 860, 640, 30); x.fill();
  x.fillStyle = '#5a4b94'; rr(-414, -314, 828, 608, 22); x.fill();
  x.imageSmoothingEnabled = false; x.drawImage(tvc, -400, -250, 800, 509);
  x.fillStyle = '#e04f5f'; x.fillRect(-400, -300, 800, 52);
  T('EPISÓDIO DE HOJE', -380, -273, 28, '#ffffff', { al: 'left', borda: false });
  if (pisca(t)) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(370, -274, 10, 0, 7); x.fill(); }
  const msg = cura < 0.05 ? 'PROBLEMA NA ESTUFA!' : 'ANA, DA EQUIPE DA ESTUFA, SALVOU AS MUDAS!';
  x.fillStyle = '#140f26e8'; rr(-390, 150, 780, 96, 10); x.fill();
  const ls = linhas(msg, 26, 740); ls.forEach((l, i) => T(l, 0, 182 + i * 36 - (ls.length - 1) * 10, 26, cura < 0.05 ? '#ff8a8a' : '#ffd84a', { borda: false }));
}
function cenaCTA(c, lt, d, t) {
  cenario(p, t, { hz: 400, noite: 1 });
  colonia(p, t, 180, 400, { noite: 1 });
  for (let f = 0; f < 3; f++) {   // fogos
    const t0 = (f * 0.9 + 0.3) % 2.7, k = ((lt + t0) % 2.7) / 1.2;
    if (k < 1) for (let i = 0; i < 16; i++) { const a = (i / 16) * 7, r = k * 40; p.fillStyle = CORES[(i + f) % 6]; p.globalAlpha = 1 - k; p.fillRect(60 + f * 120 + Math.cos(a) * r, 120 + f * 25 + Math.sin(a) * r + k * k * 10, 2, 2); p.globalAlpha = 1; }
  }
  fundadora(p, 'vega', 110, 590, 5, t, c.voz === 'vega' && FALA(c, t), { acena: true });
  fundadora(p, 'lia', 250, 590, 5, t, c.voz === 'lia' && FALA(c, t), { acena: true, flip: true });
  return () => {
    blit();
    const s = volta(seg(lt, 0.05, 0.5));
    x.save(); x.translate(W / 2, 420); x.scale(s, s);
    T('OPERAÇÃO', 0, -60, 92, '#ffd84a', { lb: 18 }); T('MARTE ZERO', 0, 60, 92, '#ffd84a', { lb: 18 });
    x.restore();
    const b = 1 + Math.sin(t * 6) * 0.04;
    x.save(); x.translate(W / 2, 700); x.scale(b, b);
    x.fillStyle = '#140f26'; rr(-330 + 8, -55 + 8, 660, 110, 10); x.fill();
    x.fillStyle = '#ffd84a'; rr(-330, -55, 660, 110, 10); x.fill();
    T(INFO.botao, 0, 3, 40, '#140f26', { borda: false, max: 610 });
    x.restore();
    T('LINK NO PERFIL', W / 2, 840, 44, '#ffffff');
    T(INFO.site, W / 2, 910, 26, '#8fe6ff', { max: 1000 });
    const r = volta(seg(lt, 0.8, 1.2));
    x.save(); x.translate(W / 2, 1010); x.rotate(-0.06); x.scale(r, r);
    x.fillStyle = '#2bb673'; rr(-110, -40, 220, 80, 10); x.fill(); T('É GRÁTIS', 0, 3, 28, '#ffffff', { borda: false });
    x.restore();
  };
}

// ------------------------------------------------------------------ cenas dos cargos
function cenaFila(c, lt, d, t) {
  cenario(p, t, { hz: 330 });
  colonia(p, t, 180, 330);
  const n = PROFS.length;
  const pos = PROFS.map((pr, i) => (i < 7 ? [40 + i * 46, 420] : [63 + (i - 7) * 46, 500]));
  PROFS.forEach((pr, i) => {
    const [X, Y] = pos[i], ch = seg(lt, 0.15 + i * 0.12, 1.2 + i * 0.12), xx = lerp(LW + 40, X, sv(ch));
    sombra(p, xx, Y, 8); fig(p, boneco(SEED_PROF[pr.id]), xx, Y, 2.5, { bob: ch < 1 ? anda(t + i) : 0 });
    const q = seg(lt, d * 0.45 + i * 0.07, d * 0.45 + i * 0.07 + 0.3);
    if (q > 0) etq(xx, Y - 34, '?', '#ffd84a', { tam: 26, pop: q });
  });
  fundadora(p, 'vega', 180, 600, 4, t, FALA(c, t));
  return () => { blit(); etiquetas(); isca(lt); };
}
// vinhetas de cada profissão (painel de LW x h na baixa resolução)
const VIN = {
  engenharia(c, w, h, t) {
    cenario(c, t, { hz: h - 14 }); const yb = h - 10, prog = (t * 0.25) % 1;
    const dh = Math.round(h * 0.6);
    domo(c, w * 0.5, yb, 60, dh, '#dcdfe9', '#ffc83d', 0.3 + prog * 0.7);
    c.strokeStyle = '#ffc83d'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.strokeRect(w * 0.5 - 36 + i * 18, yb - dh - 2, 18, dh + 2); }
    const hx = w * 0.5 + 8, hy = yb - dh - 2; fig(c, boneco(SEED_PROF.engenharia), hx, hy, 2, {});
    const bate = Math.sin(t * 14) > 0; c.fillStyle = '#9aa0b5'; c.fillRect(hx + 10, hy - 18 + (bate ? 4 : 0), 6, 3);
    if (bate) { c.fillStyle = '#fff4b0'; c.fillRect(hx + 17, hy - 12, 2, 2); c.fillRect(hx + 20, hy - 16, 1, 1); }
    robo(c, w * 0.2, yb + 2, t, { carga: true }); robo(c, w * 0.82, yb + 2, t + 1, { solda: true, flip: true });
  },
  piloto(c, w, h, t) {
    cenario(c, t, { hz: h - 14 }); const k = (t * 0.3) % 1, y = lerp(-10, h - 20, sv(k));
    c.fillStyle = '#6b6f86'; c.fillRect(w * 0.6 - 24, h - 14, 48, 4);
    c.save(); c.translate(w * 0.6, y); c.scale(3, 3); fig(c, sprCanvas('foguete', gMapa('foguete')), 0, 0, 1, {}); c.restore();
    if (k < 0.9) { c.fillStyle = '#ffc83d'; c.fillRect(w * 0.6 - 3, y, 6, 8 + Math.sin(t * 40) * 3); }
    fig(c, boneco(SEED_PROF.piloto), w * 0.2, h - 10, 2, { bob: Math.sin(t * 6) > 0 ? 1 : 0 });
    c.fillStyle = '#3fd0c9'; c.fillRect(w * 0.2 + 8, h - 38, 3, 3);
  },
  rover(c, w, h, t) {
    cenario(c, t, { hz: h * 0.55, cam: t * 60 });
    c.fillStyle = '#c96a45'; c.beginPath(); c.moveTo(0, h); for (let xx = 0; xx <= w; xx += 4) c.lineTo(xx, h - 22 - Math.sin((xx + t * 60) / 30) * 8); c.lineTo(w, h); c.fill();
    const X = w * 0.45, Y = h - 26 - Math.sin((X + t * 60) / 30) * 8;
    for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(214,150,110,${0.7 - i * 0.1})`; c.fillRect(X - 30 - i * 9, Y - 4 + Math.sin(t * 9 + i) * 2, 5, 3); }
    c.save(); c.translate(X, Y + 2); c.scale(4, 4); fig(c, sprCanvas('rover', gMapa('rover')), 0, 0, 1, {}); c.restore();
  },
  botanica(c, w, h, t) {
    c.fillStyle = '#1f3a2e'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(140,235,190,0.15)'; c.fillRect(0, 0, w, h * 0.6);
    c.fillStyle = '#5a3825'; c.fillRect(0, h - 16, w, 16);
    for (let i = 0; i < 7; i++) { const g = clamp(((t * 0.5 + i * 0.13) % 1.4)), px = 30 + i * 44; c.fillStyle = '#2bb673'; c.fillRect(px, h - 16 - g * 30, 3, g * 30); c.fillStyle = '#4ed37a'; c.fillRect(px - 5, h - 16 - g * 30, 13, 4); if (g > 0.7) { c.fillStyle = '#e04f5f'; c.fillRect(px + 4, h - 16 - g * 22, 4, 4); } }
    const bx = w * 0.5 + Math.sin(t * 0.8) * 60; fig(c, boneco(SEED_PROF.botanica), bx, h - 14, 2, { bob: anda(t) });
    for (let i = 0; i < 5; i++) { c.fillStyle = '#8fe6ff'; c.fillRect(bx + 14 + i * 2, h - 34 + ((t * 50 + i * 6) % 18), 1, 2); }
  },
  medicina(c, w, h, t) {
    c.fillStyle = '#e9edf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#cfd5e2'; c.fillRect(0, h - 16, w, 16);
    c.fillStyle = '#9aa0b5'; c.fillRect(w * 0.25, h - 30, 90, 6); c.fillRect(w * 0.25, h - 24, 3, 10); c.fillRect(w * 0.25 + 87, h - 24, 3, 10);
    c.save(); c.translate(w * 0.25 + 45, h - 36); c.rotate(-Math.PI / 2); fig(c, boneco(77), 0, 6, 2, {}); c.restore();
    c.fillStyle = '#1b1530'; c.fillRect(w * 0.68, h * 0.15, 80, 50); c.strokeStyle = '#4ed37a'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 78; i++) { const u = (i + t * 60) % 40; c.lineTo(w * 0.68 + 1 + i, h * 0.15 + 28 - (u > 18 && u < 22 ? (u - 18) * 8 * (u < 20 ? 1 : -1) : 0)); } c.stroke();
    const s = 1 + Math.max(0, Math.sin(t * 8)) * 0.4; c.fillStyle = '#e04f5f'; c.fillRect(w * 0.68 + 62 - 3 * s, h * 0.15 + 6 - 2 * s, 6 * s, 5 * s);
    fig(c, boneco(SEED_PROF.medicina, LID('saude')), w * 0.15, h - 12, 2, {});
  },
  cozinha(c, w, h, t) {
    c.fillStyle = '#3a2547'; c.fillRect(0, 0, w, h); c.fillStyle = '#6b6f86'; c.fillRect(w * 0.42, h - 30, 70, 30);
    c.fillStyle = '#9aa0b5'; c.fillRect(w * 0.45, h - 54, 56, 24); c.fillStyle = '#c9ced9'; c.fillRect(w * 0.45 - 3, h - 56, 62, 4);
    for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i * 0.2) % 1; c.fillStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.fillRect(w * 0.47 + i * 11, h - 58 - k * 30, 5, 5); }
    const k = (t * 0.8) % 1, bx = lerp(w * 0.2, w * 0.5, k), by = h - 40 - Math.sin(k * Math.PI) * 30;
    c.fillStyle = '#c8a26b'; c.fillRect(bx, by, 7, 5);
    fig(c, boneco(SEED_PROF.cozinha), w * 0.82, h - 4, 2, { bob: anda(t, 4), flip: true });
    c.fillStyle = '#eef0f8'; c.fillRect(w * 0.82 - 6, h - 34, 12, 4);
  },
  ciencia(c, w, h, t) {
    cenario(c, t, { hz: h - 18 });
    const bx = (t * 30) % (w + 40) - 20; c.fillStyle = '#6b4a2a'; c.fillRect(bx, h - 18, 10, 5); c.fillStyle = '#3a2f63'; c.fillRect(bx + 8, h - 19, 4, 4);
    for (let i = 0; i < 3; i++) c.fillRect(bx + 1 + i * 3, h - 13 + (anda(t + i, 12)), 1, 2);
    const sx = bx - 40; fig(c, boneco(SEED_PROF.ciencia), sx, h - 10, 2, { bob: anda(t) });
    c.strokeStyle = '#ffd84a'; c.lineWidth = 2; c.beginPath(); c.arc(sx + 22, h - 24, 7, 0, 7); c.stroke(); c.beginPath(); c.moveTo(sx + 17, h - 19); c.lineTo(sx + 12, h - 14); c.stroke();
    if (pisca(t, 2)) { c.fillStyle = '#ffd84a'; c.fillRect(sx - 2, h - 48, 3, 7); c.fillRect(sx - 2, h - 39, 3, 2); }
  },
  geologia(c, w, h, t) {
    cenario(c, t, { hz: h - 18 }); const k = (t * 1.2) % 2, quebra = k > 1;
    c.fillStyle = '#7c3420'; if (!quebra) c.fillRect(w * 0.55, h - 40, 40, 26); else { c.fillRect(w * 0.55 - 6, h - 28, 18, 14); c.fillRect(w * 0.55 + 28, h - 26, 18, 12); c.fillStyle = '#8fe6ff'; c.fillRect(w * 0.55 + 14, h - 30, 10, 14); c.fillStyle = '#ffffff'; if (pisca(t, 6)) c.fillRect(w * 0.55 + 16, h - 28, 2, 2); }
    const px = w * 0.38; fig(c, boneco(SEED_PROF.geologia), px, h - 10, 2, {});
    const ang = !quebra ? -1.2 + Math.max(0, Math.sin(t * 7)) * 1.4 : 0.2; c.save(); c.translate(px + 8, h - 26); c.rotate(ang); c.fillStyle = '#8a5a2b'; c.fillRect(0, -1, 18, 2); c.fillStyle = '#9aa0b5'; c.fillRect(16, -5, 3, 10); c.restore();
  },
  astronomia(c, w, h, t) {
    cenario(c, t, { hz: h - 18, noite: 1 });
    const k = (t * 0.5) % 1; c.strokeStyle = `rgba(255,244,176,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.9 - k * 140, 10 + k * 40); c.lineTo(w * 0.9 - k * 140 + 20, 10 + k * 40 - 6); c.stroke();
    c.save(); c.translate(w * 0.6, h - 30); c.rotate(-0.6); c.fillStyle = '#dcdfe9'; c.fillRect(0, -4, 44, 8); c.fillStyle = '#3f8efc'; c.fillRect(40, -5, 6, 10); c.restore();
    c.fillStyle = '#6b6f86'; c.fillRect(w * 0.6 - 2, h - 30, 3, 14); c.fillRect(w * 0.6 - 8, h - 18, 15, 2);
    fig(c, boneco(SEED_PROF.astronomia), w * 0.6 - 18, h - 10, 2, {});
  },
  robotica(c, w, h, t) {
    c.fillStyle = '#2a2350'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2f63'; c.fillRect(0, h - 16, w, 16);
    const k = (t * 0.5) % 1;
    robo(c, w * 0.5, h - 12, k > 0.6 ? t : 0, { s: 3, flip: true });
    if (k < 0.6) { if (pisca(t, 14)) { c.fillStyle = '#fff4b0'; c.fillRect(w * 0.5 + 14, h - 40, 3, 3); c.fillRect(w * 0.5 + 18, h - 44, 2, 2); } }
    else { c.fillStyle = '#4ed37a'; c.fillRect(w * 0.5 - 30, h - 70, 4, 4); }
    fig(c, boneco(SEED_PROF.robotica), w * 0.5 + 38, h - 12, 2, { flip: true });
  },
  comunicacao(c, w, h, t) {
    cenario(c, t, { hz: h - 16, noite: 0.6 }); antena(c, w * 0.3, h - 16, t);
    c.fillStyle = '#3f8efc'; c.beginPath(); c.arc(w * 0.85, 20, 8, 0, 7); c.fill(); c.fillStyle = '#2bb673'; c.fillRect(w * 0.85 - 4, 16, 5, 4);
    for (let i = 0; i < 4; i++) { const k = ((t * 0.8 + i * 0.25) % 1); c.strokeStyle = `rgba(143,230,255,${1 - k})`; c.lineWidth = 1; c.beginPath(); c.arc(lerp(w * 0.32, w * 0.83, k), lerp(h - 58, 22, k), 4 + k * 6, -1.2, 0.4); c.stroke(); }
    fig(c, boneco(SEED_PROF.comunicacao), w * 0.5, h - 10, 2, { bob: Math.sin(t * 5) > 0.5 ? 1 : 0 });
  },
  energia(c, w, h, t) {
    cenario(c, t, { hz: h - 16 }); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(30, 22, 10, 0, 7); c.fill();
    paineis(c, w * 0.2, h - 14, 6);
    const k = (t * 0.4) % 1; c.fillStyle = '#1b1530'; c.fillRect(w * 0.82, h - 52, 22, 40); c.fillStyle = '#4ed37a'; c.fillRect(w * 0.82 + 3, h - 15 - k * 34, 16, k * 34);
    c.fillStyle = '#9aa0b5'; c.fillRect(w * 0.82 + 7, h - 56, 8, 4);
    fig(c, boneco(SEED_PROF.energia), w * 0.72, h - 10, 2, {});
  },
  guarda(c, w, h, t) {
    cenario(c, t, { hz: h - 18 }); const k = (t * 0.45) % 1;
    const vx = w * 0.72 + k * 40, vy = h - 18 + (k > 0.5 ? (k - 0.5) * 30 : 0);
    c.fillStyle = '#c8a26b'; for (let i = 0; i < 5; i++) c.fillRect(vx + i * 5, vy - 6 - Math.sin(t * 8 + i) * 2, 5, 6); c.fillStyle = '#e88a9a'; c.fillRect(vx - 3, vy - 7, 4, 4);
    for (let i = 0; i < 3; i++) { const q = (t * 1.2 + i / 3) % 1; c.strokeStyle = `rgba(143,230,255,${1 - q})`; c.lineWidth = 1; c.beginPath(); c.arc(w * 0.4, h - 18, 6 + q * 60, -0.7, 0.2); c.stroke(); }
    c.fillStyle = '#6b6f86'; c.fillRect(w * 0.4 - 2, h - 30, 4, 14); c.fillStyle = '#3fd0c9'; c.fillRect(w * 0.4 - 3, h - 33, 6, 4);
    fig(c, boneco(SEED_PROF.guarda, LID('guarda')), w * 0.25, h - 10, 2, {});
  },
};
const [vc, vk] = mk(LW, 120);
function cenaProfissoes(c, lt, d, t) {
  cenario(p, t, { hz: 330, noite: 0.3 });
  colonia(p, t, 180, 330, { noite: 1 });
  const itens = c.itens, n = itens.length;
  const tem = itens.map(([id, pal]) => { const w = c.palavras.find((w) => norm(w.p).startsWith(norm(pal))); return w ? w.i : c.fala_ini; });
  return () => {
    blit();
    x.fillStyle = 'rgba(20,15,38,0.45)'; x.fillRect(0, 0, W, H);
    const y0 = 340, total = 930, gap = 22, ph = (total - gap * (n - 1)) / n;
    itens.forEach(([id], i) => {
      const yy = y0 + i * (ph + gap), k = seg(t, tem[i] - 0.25, tem[i] + 0.2), ox = (1 - volta(k)) * 1100;
      if (k <= 0) { x.strokeStyle = '#ffffff44'; x.setLineDash([16, 12]); x.lineWidth = 4; rr(60, yy, 960, ph, 18); x.stroke(); x.setLineDash([]); T('?', W / 2, yy + ph / 2, 60, '#ffffff55', { borda: false }); return; }
      const VWI = 200, esc = 960 / VWI, hl = Math.round(ph / esc);
      vc.width = VWI; vc.height = hl; vk.imageSmoothingEnabled = false; vk.clearRect(0, 0, VWI, hl);
      VIN[id](vk, VWI, hl, t + i * 3);
      x.save(); x.translate(ox, 0);
      x.fillStyle = '#140f26'; rr(60 + 10, yy + 10, 960, ph, 18); x.fill();
      x.save(); rr(60, yy, 960, ph, 18); x.clip(); x.imageSmoothingEnabled = false; x.drawImage(vc, 0, 0, VWI, hl, 60, yy, 960, hl * esc); x.restore();
      x.strokeStyle = k >= 1 && t - tem[i] < 0.7 ? '#ffffff' : '#ffd84a'; x.lineWidth = 6; rr(60, yy, 960, ph, 18); x.stroke();
      const pr = PROFS.find((q) => q.id === id), nome = pr.nome.toUpperCase();
      x.font = '30px P'; const tw = Math.min(900, x.measureText(nome).width + 40);
      x.fillStyle = '#140f26e8'; rr(80, yy + ph - 70, tw, 56, 10); x.fill();
      T(nome, 100, yy + ph - 41, 30, '#ffd84a', { al: 'left', borda: false, max: 860 });
      x.restore();
    });
  };
}
function cenaChamado(c, lt, d, t) {
  const hz = 300, f2 = d * 0.3, f3 = d * 0.68;
  cenario(p, t, { hz });
  const treme = lt < f2 ? Math.sin(t * 50) * 1.5 : 0;
  p.save(); p.translate(treme, 0); colonia(p, t, 180, hz); p.restore();
  const fila = [[1301, 'botanica'], [1777, 'medicina'], [762429507, 'guarda'], [2903, 'engenharia'], [3301, 'ciencia']];
  const crX = 180, lock = sv(seg(lt, f2 + 1.2, f2 + 2.2));
  let luz = lerp(60 + Math.sin(lt * 3) * 120 + 120, crX, lock);
  // vermes pequenos que espiam
  for (let i = 0; i < 4; i++) { const k = ((lt * 0.8 + i * 0.27) % 1), sobe = Math.sin(k * Math.PI), vx = 40 + i * 85, recua = lt > f3 ? seg(lt, f3 + 0.8, f3 + 1.6) : 0;
    const y = hz + 30 + i * 8 + (1 - sobe) * 10 + recua * 20; if (recua < 1) { p.fillStyle = '#c8a26b'; p.fillRect(vx, y - 8 * sobe * (1 - recua), 6, 8 * sobe * (1 - recua)); p.fillStyle = '#e88a9a'; p.fillRect(vx + 1, y - 9 * sobe * (1 - recua), 4, 2); } }
  if (lt > f2) {
    p.fillStyle = 'rgba(10,5,25,0.45)'; p.fillRect(0, 0, LW, LH);
    p.fillStyle = 'rgba(255,244,176,0.22)'; p.beginPath(); p.moveTo(luz - 6, 0); p.lineTo(luz + 6, 0); p.lineTo(luz + 30, 430); p.lineTo(luz - 30, 430); p.fill();
    fila.forEach(([sd], i) => { const X = 40 + i * 70; sombra(p, X, 430, 10); fig(p, boneco(sd), X, 430, 4, { bob: anda(t + i, 3) }); });
    if (lock > 0.9) etq(crX, 376, 'CHRISROCK · GUARDA', '#3f8efc', { tam: 24, pop: seg(lt, f2 + 2.2, f2 + 2.6) });
  }
  if (lt > f3) {
    const e = seg(lt, f3, f3 + 0.5); p.fillStyle = '#6b6f86'; p.fillRect(crX + 30, 430 - 24 * e, 5, 24 * e); p.fillStyle = '#3fd0c9'; p.fillRect(crX + 29, 432 - 24 * e - 3, 7, 5);
    for (let i = 0; i < 4; i++) { const q = ((lt - f3) * 1.2 + i / 4) % 1; p.strokeStyle = `rgba(143,230,255,${1 - q})`; p.lineWidth = 1; p.beginPath(); p.ellipse(crX + 32, 430, 8 + q * 130, 3 + q * 32, 0, 0, 7); p.stroke(); }
  }
  return () => {
    blit(); etiquetas();
    if (lt < f2 + 0.3) {
      const a = 1 - seg(lt, f2, f2 + 0.3), s = volta(seg(lt, 0.05, 0.4));
      x.globalAlpha = a; x.save(); x.translate(W / 2, 420); x.scale(s, s);
      x.fillStyle = pisca(t, 4) ? '#e04f5f' : '#a8323f'; rr(-480, -150, 960, 300, 20); x.fill();
      T('PROBLEMA DO DIA', 0, -80, 44, '#ffffff', { borda: false }); T('VERMES DEBAIXO', 0, 10, 62, '#ffd84a'); T('DAS CASAS!', 0, 90, 62, '#ffd84a');
      x.restore(); x.globalAlpha = 1;
    } else if (lt < f3) {
      T('QUEM VAI RESOLVER?', W / 2, 380, 52, '#ffffff');
      if (lock > 0.9) { const s = volta(seg(lt, f2 + 2.4, f2 + 2.8)); x.save(); x.translate(W / 2, 520); x.rotate(-0.06); x.scale(s, s); x.strokeStyle = '#e04f5f'; x.lineWidth = 10; rr(-400, -60, 800, 120, 14); x.stroke(); T('CHAMADO PELO NOME!', 0, 4, 46, '#e04f5f'); x.restore(); }
    } else { T('RESOLVIDO NO EP. 15!', W / 2, 400, 56, '#4ed37a', { max: 980 }); }
  };
}
function cenaLideranca(c, lt, d, t) {
  cenario(p, t, { hz: 250, noite: 0.6 });
  const deg = [[10, 455, 340], [30, 400, 300], [118, 345, 124], [133, 290, 94]];
  p.fillStyle = '#4a3f7a'; deg.forEach(([a, b, w]) => p.fillRect(a, b, w, 520 - b));
  p.fillStyle = '#ffd84a'; deg.forEach(([a, b, w]) => p.fillRect(a, b, w, 3));
  const chefes = LIDS.filter((l) => l.id !== 'lider' && l.id !== 'vice');
  const lugares = [];
  chefes.slice(0, 5).forEach((l, i) => lugares.push([l, 44 + i * 68, 455, 0.05 + i * 0.05, 3]));
  chefes.slice(5, 10).forEach((l, i) => lugares.push([l, 58 + i * 61, 400, 0.3 + i * 0.05, 3]));
  lugares.push([LID('vice'), 180, 345, 0.58, 3.5]); lugares.push([LID('lider'), 180, 290, 0.68, 4.5]);
  if (lt > d * 0.66) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 7 + t * 0.6; p.fillStyle = 'rgba(255,216,74,0.16)'; p.beginPath(); p.moveTo(180, 260); p.lineTo(180 + Math.cos(a) * 220, 260 + Math.sin(a) * 220); p.lineTo(180 + Math.cos(a + 0.2) * 220, 260 + Math.sin(a + 0.2) * 220); p.fill(); } }
  lugares.forEach(([l, X, Y, q, s], i) => {
    const k = seg(lt, d * q, d * q + 0.35); if (k <= 0) return;
    fig(p, boneco(4000 + i * 37, l), X, Y - (1 - volta(k)) * 20, s, { alfa: k, bob: l.id === 'lider' ? (Math.sin(t * 4) > 0 ? 1 : 0) : 0 });
    etq(X, Y - 12 * s - 3, l.tag, l.cor, { tam: l.id === 'lider' ? 24 : l.id === 'vice' ? 18 : 14, pop: seg(k, 0.4, 1) });
  });
  return () => { blit(); etiquetas(); T('A LIDERANÇA', W / 2, 330, 64, '#ffd84a'); T('TRAJE E TAG EXCLUSIVOS', W / 2, 410, 34, '#ffffff'); };
}
function cenaTagMapa(c, lt, d, t) {
  const hz = 270;
  cenario(p, t, { hz }); colonia(p, t, 180, hz);
  const lx = lerp(40, 300, lt / d);
  for (let i = 0; i < 7; i++) {
    const X = 30 + i * 52, Y = 350 + (i % 2) * 70, viu = Math.abs(X - lx) < 40;
    sombra(p, X, Y, 8); fig(p, boneco(600 + i * 17), X, Y, 3, { flip: X > lx });
    etq(X, Y - 39, NOMES[i + 3], '#ffffff', { tam: 15 });
    if (viu) etq(X + 12, Y - 56, '!', '#ffd84a', { tam: 20 });
  }
  sombra(p, lx, 395, 12); fig(p, boneco(4444, LID('lider')), lx, 395, 4.5, { bob: anda(t) });
  etq(lx, 395 - 57, 'LÍDER', '#ffd84a', { tam: 24 });
  etq(lx, 395 - 75, 'Líder Ana', '#ffd84a', { tam: 18 });
  const zk = sv(seg(lt, d * 0.25, d * 0.5)) * (1 - sv(seg(lt, d * 0.75, d * 0.92)));
  zoom(1 + zk * 1.1, lx, 360);
  return () => { blit(); etiquetas(); T('NO MAPA E NOS VÍDEOS', W / 2, 330, 50, '#ffffff'); T('(EXEMPLO)', W / 2, 400, 24, '#c9c2e8'); };
}
function cenaConquistar(c, lt, d, t) {
  cenario(p, t, { hz: 330, noite: 0.5 }); colonia(p, t, 180, 330, { noite: 1 });
  const pals = ['participa', 'comenta', 'convida', 'concorre'];
  const tm = pals.map((pal) => { const w = c.palavras.find((w) => norm(w.p).startsWith(pal)); return w ? w.i : c.fala_ini; });
  return () => {
    blit();
    x.fillStyle = 'rgba(20,15,38,0.5)'; x.fillRect(0, 0, W, H);
    const itens = [['PARTICIPAR', '#3fd0c9'], ['COMENTAR', '#ff8a3d'], ['CONVIDAR', '#4ed37a']];
    itens.forEach(([nome, cor], i) => {
      const y = 420 + i * 230, k = seg(t, tm[i] - 0.2, tm[i] + 0.25); if (k <= 0) return;
      const s = volta(k);
      x.save(); x.translate(W / 2, y); x.scale(s, s);
      x.fillStyle = '#140f26e8'; rr(-440, -90, 880, 180, 18); x.fill(); x.strokeStyle = cor; x.lineWidth = 6; rr(-440, -90, 880, 180, 18); x.stroke();
      // ícones
      x.fillStyle = cor;
      if (i === 0) { rr(-400, -40, 110, 70, 18); x.fill(); x.fillStyle = '#140f26'; x.fillRect(-380, -12, 30, 10); x.fillRect(-370, -22, 10, 30); x.fillRect(-320, -16, 12, 12); }
      if (i === 1) { rr(-400, -50, 110, 75, 14); x.fill(); x.beginPath(); x.moveTo(-380, 25); x.lineTo(-385, 55); x.lineTo(-355, 25); x.fill(); x.fillStyle = '#140f26'; for (let j = 0; j < 3; j++) x.fillRect(-378 + j * 30, -18, 14, 14); }
      if (i === 2) { x.lineWidth = 16; x.strokeStyle = cor; rr(-405, -35, 70, 50, 24); x.stroke(); rr(-355, -15, 70, 50, 24); x.stroke(); }
      T(nome, -230, -20, 44, '#ffffff', { al: 'left', borda: false });
      const b = sv(seg(t, tm[i], tm[i] + 0.8));
      x.fillStyle = '#2a2150'; x.fillRect(-230, 25, 620, 26); x.fillStyle = cor; x.fillRect(-230, 25, 620 * b, 26);
      x.restore();
    });
    const kc = seg(t, tm[3] - 0.1, tm[3] + 0.4);
    if (kc > 0) {
      const s = volta(kc), y = 1180 + Math.sin(t * 5) * 8;
      x.save(); x.translate(W / 2, y); x.scale(s, s);
      x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(-90, 50); x.lineTo(-90, -30); x.lineTo(-45, 10); x.lineTo(0, -55); x.lineTo(45, 10); x.lineTo(90, -30); x.lineTo(90, 50); x.fill();
      x.fillStyle = '#e04f5f'; x.fillRect(-14, 14, 28, 28);
      x.restore();
      T('CARGO DE LIDERANÇA', W / 2, 1290, 44, '#ffd84a');
    }
  };
}

// ------------------------------------------------------------------ cenas do convite
function cenaGanchoLink(c, lt, d, t) {
  const hz = 300;
  cenario(p, t, { hz }); colonia(p, t, 120, hz, { pula: (dx) => dx > 60 });
  [[0.3, 230, 380], [0.5, 290, 405], [0.7, 330, 365]].forEach(([q, X, Y], i) => {
    const k = seg(lt, d * q, d * q + 1.1); if (k <= 0) return;
    p.save(); p.translate(X, k < 1 ? lerp(-60, Y, sv(k)) : Y); p.scale(2.2, 2.2);
    if (k < 1) capsula(p, 0, 0, t, 1);
    else { domo(p, 0, 0, 24, 15, '#dcdfe9', CORES[i + 1], seg(lt, d * q + 1.1, d * q + 1.7)); poeira(p, 0, 0, seg(lt, d * q + 1.1, d * q + 1.9), 12, i); }
    p.restore();
    if (k >= 1) etq(X, Y - 40, '+1 COLONO', '#4ed37a', { tam: 22, pop: seg(lt, d * q + 1.1, d * q + 1.4) });
  });
  fundadora(p, 'lia', 95, 445, 8, t, FALA(c, t));
  return () => {
    blit(); etiquetas(); isca(lt);
    const k = volta(seg(lt, 0.6, 1.0)), b = 1 + Math.sin(t * 6) * 0.05;
    x.save(); x.translate(330, 760); x.scale(k * b, k * b);
    x.fillStyle = '#140f26e8'; rr(-230, -80, 460, 160, 20); x.fill(); x.strokeStyle = '#4ed37a'; x.lineWidth = 8; rr(-230, -80, 460, 160, 20); x.stroke();
    x.lineWidth = 16; x.strokeStyle = '#4ed37a'; rr(-195, -30, 80, 52, 26); x.stroke(); rr(-140, -12, 80, 52, 26); x.stroke();
    T('SEU LINK', 60, 4, 40, '#ffffff', { borda: false });
    x.restore();
  };
}
function cenaMandar(c, lt, d, t) {
  cenario(p, t, { hz: 300, cam: t * 6 }); colonia(p, t, 180 - t * 3, 300);
  const alvos = [['familia', 'FAMÍLIA', 170, 600], ['amigos', 'AMIGOS', 910, 600], ['stories', 'STORIES', 540, 1500]];
  const tm = alvos.map(([pal]) => { const w = c.palavras.find((w) => norm(w.p).startsWith(pal)); return w ? w.i : c.fala_ini; });
  return () => {
    blit();
    const k0 = volta(seg(lt, 0, 0.6)), Y = 380 + (1 - k0) * 1400, X = 290, w = 500, h = 820;
    x.fillStyle = '#5a4b94'; rr(X - 7, Y - 7, w + 14, h + 14, 58); x.fill(); x.fillStyle = '#0e0b1c'; rr(X, Y, w, h, 52); x.fill();
    x.fillStyle = '#efeaf8'; rr(X + 16, Y + 16, w - 32, h - 32, 38); x.fill();
    let ativo = 0; tm.forEach((tt, i) => { if (t > tt - 0.2) ativo = i; });
    x.fillStyle = '#5a4b94'; rr(X + 16, Y + 16, w - 32, 110, [38, 38, 0, 0]); x.fill();
    T(ativo === 2 ? 'SEU STORY' : alvos[ativo][1], X + w / 2, Y + 80, 30, '#ffffff', { borda: false });
    if (ativo < 2) {
      x.fillStyle = '#ffffff'; rr(X + 40, Y + 160, 260, 70, 16); x.fill(); T(ativo ? 'bora jogar?' : 'bom dia!', X + 60, Y + 196, 20, '#3a2f63', { al: 'left', borda: false });
      const ks = seg(t, tm[ativo], tm[ativo] + 0.4);
      if (ks > 0) { const yy = Y + 270 + (1 - ks) * 100; x.globalAlpha = ks; x.fillStyle = '#4ed37a'; rr(X + 90, yy, 370, 170, 16); x.fill();
        T('vem morar em', X + 110, yy + 40, 20, '#140f26', { al: 'left', borda: false }); T('Marte comigo!', X + 110, yy + 72, 20, '#140f26', { al: 'left', borda: false });
        T('...vercel.app/c/NM000123', X + 110, yy + 124, 16, '#1e3fa0', { al: 'left', borda: false }); x.globalAlpha = 1; }
    } else {
      const g = x.createLinearGradient(0, Y + 130, 0, Y + h - 20); g.addColorStop(0, '#e2603b'); g.addColorStop(1, '#3a1f3a'); x.fillStyle = g; x.fillRect(X + 16, Y + 126, w - 32, h - 142);
      T('VEM PRA MARTE!', X + w / 2, Y + 330, 34, '#ffd84a'); x.fillStyle = '#ffffff'; rr(X + 70, Y + 420, w - 140, 80, 40); x.fill(); T('🔗 MEU LINK', X + w / 2, Y + 462, 24, '#3a2f63', { borda: false });
    }
    // aviõezinhos voando para cada alvo
    alvos.forEach(([, nome, ax, ay], i) => {
      const k = seg(t, tm[i] + 0.1, tm[i] + 0.9); if (k <= 0) return;
      const px = lerp(X + w / 2, ax, sv(k)), py = lerp(Y + 400, ay, sv(k)) - Math.sin(k * Math.PI) * 120;
      if (k < 1) { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(px + 30, py); x.lineTo(px - 24, py - 18); x.lineTo(px - 10, py); x.lineTo(px - 24, py + 18); x.fill(); }
      const s = volta(seg(t, tm[i] + 0.8, tm[i] + 1.2));
      if (s > 0) { x.save(); x.translate(ax, ay); x.scale(s, s); x.fillStyle = '#140f26e8'; rr(-130, -55, 260, 110, 16); x.fill(); x.strokeStyle = '#4ed37a'; x.lineWidth = 6; rr(-130, -55, 260, 110, 16); x.stroke(); T(nome, 0, 0, 28, '#ffffff', { borda: false }); T('✓', 110, -50, 34, '#4ed37a'); x.restore(); }
    });
  };
}
function cenaChegam(c, lt, d, t) {
  const hz = 280;
  cenario(p, t, { hz }); colonia(p, t, 120, hz, { pula: (dx) => dx > 0 });
  const casa = 80, yc = 400;
  p.save(); p.translate(casa, yc); p.scale(2.6, 2.6); domo(p, 0, 0, 30, 19, '#dcdfe9', '#2bb673', 1, 1); p.restore();
  if (ANA) { sombra(p, casa + 34, yc + 22, 10); fig(p, ANA, casa + 34, yc + 22, 3.5, { bob: Math.sin(t * 6) > 0.7 ? 3 : 0 }); }
  etq(casa + 34, yc - 24, 'VOCÊ', '#ffd84a', { tam: 22 });
  const slots = [[190, 350, 0.1, 'Leo'], [260, 410, 0.34, 'Mari'], [318, 345, 0.58, 'Zeca']];
  let n = 0;
  slots.forEach(([X, Y, q, nome], i) => {
    const k = seg(lt, d * q, d * q + 1.0); if (k <= 0) return;
    p.save(); p.translate(X, k < 1 ? lerp(-60, Y, sv(k)) : Y); p.scale(2.2, 2.2);
    if (k < 1) capsula(p, 0, 0, t, 1);
    else { domo(p, 0, 0, 24, 15, '#dcdfe9', CORES[i + 1], seg(lt, d * q + 1, d * q + 1.6), 1); poeira(p, 0, 0, seg(lt, d * q + 1, d * q + 1.8), 12, i); }
    p.restore();
    if (k >= 1) {
      n++;
      const sai = seg(lt, d * q + 1.6, d * q + 2.2);
      if (sai > 0) { fig(p, boneco(800 + i * 41), X + 26 * sai, Y + 18, 3, { bob: anda(t) }); etq(X + 26 * sai, Y - 22, nome, '#ffffff', { tam: 18, pop: sai }); }
      p.strokeStyle = 'rgba(78,211,122,0.9)'; p.setLineDash([3, 3]); p.lineWidth = 1; p.beginPath(); p.moveTo(casa + 20, yc - 50); p.quadraticCurveTo((casa + X) / 2, Math.min(yc, Y) - 110, X, Y - 40); p.stroke(); p.setLineDash([]);
    }
  });
  return () => {
    blit(); etiquetas();
    x.fillStyle = '#140f26e8'; rr(120, 330, 840, 160, 16); x.fill(); x.strokeStyle = '#5a4b94'; x.lineWidth = 5; rr(120, 330, 840, 160, 16); x.stroke();
    T('🤝 SEU LINK DE CONVITE', 160, 378, 26, '#ffd84a', { al: 'left', borda: false });
    T(`Você já trouxe ${n} colono${n === 1 ? '' : 's'}`, 160, 440, 34, '#ffffff', { al: 'left', borda: false });
  };
}

// ------------------------------------------------------------------ faixa de cima, legendas e quadro
const CENAS = { gancho_casa: cenaGanchoCasa, celular: cenaCelular, chegada: cenaChegada, aovivo: cenaAoVivo, cta: cenaCTA,
  fila: cenaFila, profissoes: cenaProfissoes, chamado: cenaChamado, lideranca: cenaLideranca, tag_mapa: cenaTagMapa,
  conquistar: cenaConquistar, gancho_link: cenaGanchoLink, mandar: cenaMandar, chegam: cenaChegam };
function topo(c, lt) {
  if (!c.topo) return;
  const k = volta(seg(lt, 0, 0.4));
  x.save(); x.translate(0, (1 - k) * -300);
  chip(c.topo[0], W / 2, 120, 30, '#ffd84a', '#140f26');
  T(c.topo[1], W / 2, 215, 64, '#ffffff', { lb: 16, max: 1020 });
  x.restore();
}
const COR_VOZ = { vega: '#ff8a3d', lia: '#c9a0ff' };
function legenda(c, t) {
  const ws = c.palavras; if (!ws.length || t < c.fala_ini - 0.05 || t > c.fala_fim + 0.3) return;
  let k = ws.findIndex((w) => t < w.f); if (k < 0) k = ws.length - 1;
  const grupos = []; let cur = [], len = 0;
  ws.forEach((w, i) => { const fimFrase = i > 0 && /[.!?:,]$/.test(ws[i - 1].p); if (cur.length && (len + w.p.length > 20 || (fimFrase && len > 6))) { grupos.push(cur); cur = []; len = 0; } cur.push(i); len += w.p.length + 1; });
  if (cur.length) grupos.push(cur);
  const g = grupos.find((a) => a.includes(k)) || grupos[0];
  const tam = 54, Y = c.tipo === 'celular' ? 1400 : 1490;
  x.font = `${tam}px P`;
  const pals = g.map((i) => ws[i].p.toUpperCase()), larg = pals.map((s) => x.measureText(s).width), esp = 38;
  let tot = larg.reduce((a, b) => a + b, 0) + esp * (pals.length - 1), sc = Math.min(1, 1000 / tot);
  x.save(); x.translate(W / 2, Y); x.scale(sc, sc);
  let X = -tot / 2;
  pals.forEach((s, j) => {
    const i = g[j], at = i === k;
    x.save(); x.translate(X + larg[j] / 2, 0); if (at) x.scale(1.12, 1.12);
    T(s, 0, 0, tam, at ? '#ffd84a' : '#ffffff', { lb: 16 });
    x.restore(); X += larg[j] + esp;
  });
  x.restore();
  if (c.voz && COR_VOZ[c.voz]) chip(c.voz.toUpperCase(), W / 2, Y - 84, 24, COR_VOZ[c.voz], '#140f26');
}
function cenaIdx(t) { const cs = INFO.cenas; for (let i = cs.length - 1; i >= 0; i--) if (t >= cs[i].ini) return i; return 0; }
function quadroEm(t) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.globalAlpha = 1;
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.clearRect(0, 0, LW, LH);
  ETQ.length = 0; zoom(1, LW / 2, LH / 2);
  const i = cenaIdx(t), c = INFO.cenas[i], lt = t - c.ini, d = c.fim - c.ini;
  const frente = CENAS[c.tipo](c, lt, d, t);
  frente();
  topo(c, lt);
  legenda(c, t);
  const ant = INFO.cenas[i - 1];
  if (i > 0 && lt < 0.22 && !(c.tipo === 'celular' && ant && ant.tipo === 'celular')) { x.fillStyle = `rgba(20,15,38,${(1 - lt / 0.22).toFixed(2)})`; x.fillRect(0, 0, W, H); }
  return cv.toDataURL('image/jpeg', 0.9);
}
function quadro(i) { return quadroEm(i / FPS); }
