// GERADO por fabrica/sincronizar_predios.py a partir de lib/predios.ts: NÃO edite aqui.
const PREDIOS = (() => {
/**
 * Prédios, robôs e detalhes do módulo no MAPA — UM SÓ código para o site e para os episódios.
 *
 * Este arquivo é a fonte. O fabrica/predios.js (usado pelo render.html dos episódios) é GERADO daqui por
 * fabrica/sincronizar_predios.py (roda sozinho antes de cada filmagem): não edite o predios.js à mão.
 * Escrito em JavaScript puro (sem tipos) para funcionar igual nos dois lados.
 *
 * Tudo em "pixels do mundo" (1 casa = 16 px). Os prédios são vistos de frente, apoiados na borda de baixo
 * do terreno deles (r.y1), e sobem de baixo para cima conforme o progresso da obra (predioEmObra).
 */

const CASA = 16;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const suave = (k) => k * k * (3 - 2 * k);
const hashP = (x, y, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ pincéis
function R(c, x, y, w, h, cor) {   // retângulo (aceita largura/altura negativas)
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  const X = Math.round(x), Y = Math.round(y), W = Math.round(x + w) - X, H = Math.round(y + h) - Y;
  if (W <= 0 || H <= 0) return;
  c.fillStyle = cor; c.fillRect(X, Y, W, H);
}
function D(c, cx, cy, r, cor, ach = 1, metade = false) {   // disco em pixels (achatado; metade = só a de cima)
  c.fillStyle = cor;
  for (let dy = -r; dy <= (metade ? 0 : r); dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    c.fillRect(Math.round(cx - w), Math.round(cy + dy * ach), 2 * w + 1, Math.max(1, Math.ceil(ach)));
  }
}
function elipse(c, cx, cy, rx, ry, cor) {
  c.fillStyle = cor;
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) * (dy / ry))));
    c.fillRect(Math.round(cx - w), Math.round(cy + dy), 2 * w + 1, 1);
  }
}
function A(c, a, f) { const g = c.globalAlpha; c.globalAlpha = g * a; f(); c.globalAlpha = g; }
const pisca = (t, v, fase = 0) => Math.floor(t * v + fase) % 2 === 0;
function sombra(c, cx, y, rx) { A(c, 0.22, () => elipse(c, cx, y, rx, 3, '#000000')); }
function fumaca(c, x, y, t, n, cor = '#f3eefe') {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.5 + i / n) % 1;
    A(c, 0.55 * (1 - k), () => D(c, x + Math.sin(t * 2 + i) * 2, y - k * 18, 2 + Math.floor(k * 3), cor));
  }
}
function linha(c, x0, y0, x1, y1, cor, passo = 1) {   // linha de pixels
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / passo));
  for (let i = 0; i <= n; i++) R(c, lerp(x0, x1, i / n), lerp(y0, y1, i / n), 1, 1, cor);
}
function luz(c, x, y, acesa, cor = '#4ed37a', apagada = '#2a2140') { R(c, x, y, 1, 1, acesa ? cor : apagada); }
function hachura(c, x, y, w, h) {   // faixa de perigo amarela e preta
  for (let i = 0; i < w; i += 2) R(c, x + i, y, Math.min(2, w - i), h, (i / 2) % 2 ? '#1b1530' : '#ffc83d');
}
function cilindro(c, x, y, w, h, claro, meio, escuro) {   // tanque em pé, com luz da esquerda
  R(c, x, y, w, h, meio);
  R(c, x + 1, y, Math.max(1, Math.round(w * 0.22)), h, claro);
  R(c, x + w - Math.max(1, Math.round(w * 0.25)), y, Math.max(1, Math.round(w * 0.25)), h, escuro);
  D(c, x + w / 2, y, Math.floor(w / 2), claro, 0.3);
}

const retanguloDoPredio = (o) => ({ x0: o.x * CASA, y0: o.y * CASA, x1: (o.x + o.w) * CASA, y1: (o.y + o.h) * CASA });

// ------------------------------------------------------------------ obra subindo (fundação → prédio com andaime)
// Até 15% a obra é só a FUNDAÇÃO: vala → fôrmas e malha de aço → laje de concreto com os chumbadores.
const FUNDACAO = 0.16;
function fundacaoDaObra(c, r, p) {
  const k = Math.min(1, p / 0.15), x0 = r.x0 + 3, y0 = r.y0 + 6, w = r.x1 - r.x0 - 6, h = r.y1 - r.y0 - 9;
  R(c, x0 - 1, y0 - 1, w + 2, h + 2, '#5a2a18'); R(c, x0, y0, w, h, '#2a120a');
  if (k > 0.35) {
    c.fillStyle = '#c99a1f'; c.fillRect(x0, y0, w, 1); c.fillRect(x0, y0 + h - 1, w, 1); c.fillRect(x0, y0, 1, h); c.fillRect(x0 + w - 1, y0, 1, h);
    c.fillStyle = '#e2603b';
    for (let x = x0 + 5; x < x0 + w - 2; x += 5) c.fillRect(Math.round(x), y0 + 1, 1, h - 2);
    for (let y = y0 + 5; y < y0 + h - 2; y += 5) c.fillRect(x0 + 1, Math.round(y), w - 2, 1);
  }
  if (k > 0.6) {
    const cw = (w - 2) * Math.min(1, (k - 0.6) / 0.4);
    R(c, x0 + 1, y0 + 1, cw, h - 2, '#9aa0b5'); R(c, x0 + 1, y0 + 1, cw, 1, '#c9ced9');
  }
  if (k >= 1) for (let i = 0; i < 4; i++) R(c, x0 + 3 + i * (w - 8) / 3, y0 + 3, 2, 2, '#e2603b');
}

function predioEmObra(c, r, st, t, pintar) {
  if (st.p <= 0) return;
  if (st.p < FUNDACAO) { fundacaoDaObra(c, r, st.p); return; }
  const W = r.x1 - r.x0, H = r.y1 - r.y0;
  if (st.p >= 1) sombra(c, (r.x0 + r.x1) / 2 + 3, r.y1 - 2, W / 2);
  R(c, r.x0 + 1, r.y1 - 4, W - 2, 4, '#7a7f96');                        // laje
  R(c, r.x0 + 1, r.y1 - 4, W - 2, 1, '#9aa0b5');
  const topo = r.y1 - Math.max(4, st.p * H);
  c.save(); c.beginPath(); c.rect(r.x0 - 12, topo, W + 24, r.y1 - topo + 10); c.clip();
  pintar(c, r, st, t);
  c.restore();
  if (st.p < 1) {                                                         // andaime
    for (const x of [r.x0 + 1, r.x1 - 3]) {
      R(c, x, topo - 2, 2, r.y1 - topo + 2, '#6b4a2e');
      for (let y = topo + 4; y < r.y1 - 4; y += 6) linha(c, x, y, x + (x === r.x0 + 1 ? 6 : -6), y + 5, '#8a6a44');
    }
    R(c, r.x0 + 1, topo - 2, W - 2, 2, '#ffc83d');
    if (Math.floor(t * 4) % 2) R(c, r.x0 + 4 + ((t * 30) % Math.max(1, W - 8)), topo - 4, 2, 2, '#ffe58a');
  }
}

// ------------------------------------------------------------------ Estufa: vidro de verdade, com a plantação dentro
function planta(c, px, yb, tipo, t, k) {
  const b = Math.round(Math.sin(t * 1.3 + px * 0.7) * 0.6);   // balanço leve das pontas
  if (tipo === 0) {        // alface
    R(c, px - 2, yb - 3, 5, 3, '#1f7a4d'); R(c, px - 1, yb - 4, 3, 3, '#2bb673'); R(c, px, yb - 4, 1, 1, '#7ee8a8');
  } else if (tipo === 1) { // tomateiro (com tomates)
    R(c, px, yb - 7, 1, 7, '#2a8a4a'); R(c, px - 1 + b, yb - 6, 1, 2, '#4ed37a'); R(c, px + 1, yb - 4, 1, 2, '#4ed37a');
    R(c, px - 1, yb - 3, 1, 1, '#e04f5f'); R(c, px + 1 + b, yb - 7, 1, 1, '#ff6b5a'); if (k > 0.5) R(c, px + 1, yb - 2, 1, 1, '#e04f5f');
  } else if (tipo === 2) { // milho / trigo alto
    R(c, px, yb - 9, 1, 9, '#7bbf4a'); R(c, px - 1, yb - 6, 1, 2, '#9fd35a'); R(c, px + 1, yb - 4, 1, 2, '#9fd35a');
    R(c, px + b, yb - 10, 1, 2, '#ffc83d');
  } else {                 // batata (folhagem baixa com flor)
    R(c, px - 2, yb - 2, 5, 2, '#2bb673'); R(c, px - 1, yb - 3, 3, 1, '#4ed37a'); R(c, px + b, yb - 4, 1, 1, '#f3eefe');
  }
}
function pintarEstufa(c, r, st, t) {
  const x0 = r.x0 + 5, x1 = r.x1 - 5, W = x1 - x0, cx = (x0 + x1) / 2, base = r.y1 - 7;
  const parede = 22, arco = 18;
  const topo = (i) => { const u = (i + 0.5 - W / 2) / (W / 2); return Math.round(base - parede - arco * Math.sqrt(Math.max(0, 1 - u * u))); };
  // fundo (o que se vê através do vidro)
  for (let i = 0; i < W; i++) {
    const y = topo(i);
    R(c, x0 + i, y, 1, base - parede - y, '#2c4a5e');
    R(c, x0 + i, base - parede, 1, parede, '#1d3a33');
  }
  // lâmpadas de cultivo (roxas) e o brilho delas sobre as plantas
  if (st.energia) {
    for (let i = 4; i < W - 4; i += 9) R(c, x0 + i, base - parede - 4, 5, 1, '#ffb3ee');
    A(c, 0.16 + 0.04 * Math.sin(t * 2), () => R(c, x0 + 1, base - parede - 3, W - 2, parede + 3, '#ff7ad9'));
  }
  // três canteiros (fundo, meio e frente), cada um com sua cultura
  const filas = [[base - 15, 0.55], [base - 8, 0.8], [base - 1, 1]];
  filas.forEach(([yb, k], f) => {
    A(c, k, () => {
      R(c, x0 + 2, yb, W - 4, 2, '#5a3825'); R(c, x0 + 2, yb, W - 4, 1, '#7a4a30');
      for (let px = x0 + 4 + (f % 2) * 2; px < x1 - 3; px += 5) {
        if (f === 2 && Math.abs(px - cx) < 8) continue;   // corredor da porta
        planta(c, px, yb, Math.floor(hashP(Math.floor((px - x0) / 15), f, 3) * 4), t, hashP(px, f));
      }
    });
  });
  // regador automático: gotinhas descendo do cano
  if (st.energia) {
    R(c, x0 + 2, base - parede + 2, W - 4, 1, '#6b6f86');
    for (let i = 0; i < 6; i++) { const k = (t * 1.2 + i * 0.37) % 1; A(c, 0.8 * (1 - k), () => R(c, x0 + 8 + i * 12, base - parede + 3 + k * 6, 1, 1, '#8fe6ff')); }
  }
  // vidro por cima
  for (let i = 0; i < W; i++) A(c, 0.2, () => R(c, x0 + i, topo(i), 1, base - topo(i), '#bff3ff'));
  // estrutura: costelas, travessa e contorno da abóbada
  for (let i = 0; i < W; i += 10) { R(c, x0 + i, topo(i), 1, base - topo(i), '#eef0f8'); A(c, 0.6, () => R(c, x0 + i + 1, topo(i) + 1, 1, base - topo(i) - 1, '#9aa0b5')); }
  R(c, x0 + W - 1, topo(W - 1), 1, base - topo(W - 1), '#eef0f8');
  R(c, x0, base - parede, W, 1, '#c9ced9');
  A(c, 0.5, () => R(c, x0, base - 11, W, 1, '#c9ced9'));
  for (let i = 0; i < W; i++) { R(c, x0 + i, topo(i) - 1, 1, 1, '#eef0f8'); R(c, x0 + i, topo(i) - 2, 1, 1, '#3a2f63'); }
  R(c, x0 - 1, topo(0) - 1, 1, base - topo(0) + 1, '#3a2f63'); R(c, x1, topo(W - 1) - 1, 1, base - topo(W - 1) + 1, '#3a2f63');
  // reflexos no vidro
  A(c, 0.6, () => { for (let k = 0; k < 6; k++) R(c, x0 + 6 + k * 2, topo(6 + k * 2) + 2, 2, 1, '#ffffff'); });
  A(c, 0.22, () => { for (let k = 0; k < 9; k++) R(c, x0 + W * 0.62 + k, base - parede + 2 + k * 2, 2, 2, '#ffffff'); });
  // ventilador no alto
  const ty = topo(Math.floor(W / 2));
  R(c, cx - 5, ty - 5, 10, 4, '#6b6f86'); R(c, cx - 5, ty - 5, 10, 1, '#9aa0b5');
  const g = st.energia ? Math.floor(t * 10) % 2 : 0;
  R(c, cx - 3 + g * 2, ty - 4, 2, 2, '#2a2140'); R(c, cx + 1 - g * 2, ty - 4, 2, 2, '#2a2140');
  // base, porta-eclusa e tanque de água ao lado
  R(c, x0 - 3, base, W + 6, 3, '#6b6f86'); R(c, x0 - 3, base, W + 6, 1, '#9aa0b5'); R(c, x0 - 3, base + 3, W + 6, 1, '#4a4d60');
  R(c, cx - 6, base - 14, 12, 14, '#9aa0b5'); R(c, cx - 5, base - 13, 10, 13, '#2a2140');
  A(c, 0.85, () => R(c, cx - 4, base - 12, 8, 5, '#3fd0c9')); R(c, cx - 4, base - 12, 2, 1, '#bff3ff');
  R(c, cx - 1, base - 13, 1, 13, '#4a4d60');
  luz(c, cx - 1, base - 16, st.energia && pisca(t, 1.2), '#4ed37a', '#1f7a4d'); R(c, cx, base - 16, 1, 1, st.energia ? '#4ed37a' : '#1f7a4d');
  cilindro(c, r.x0 + 1, base - 16, 5, 16, '#bff3ff', '#3fd0c9', '#2a8f8a');
  R(c, r.x0 + 6, base - 6, 4, 1, '#6b6f86');
}

// ------------------------------------------------------------------ Fazenda Solar: painéis com células, brilho e baterias
function desenharSolar(c, o, r, st, base, t) {
  const cols = o.w, linhas = o.h - 1, N = cols * linhas, vis = st.p * N;
  for (let k = 0; k < N; k++) {
    const s = clamp(vis - k);
    if (s <= 0) break;
    const col = k % cols, l = Math.floor(k / cols);
    const x = r.x0 + col * CASA + 1, y = Math.round(r.y0 + 6 + l * CASA - (1 - suave(s)) * 14);
    A(c, clamp(s * 2), () => {
      A(c, 0.25, () => R(c, x + 1, y + 12, 14, 2, '#000000'));            // sombra no chão
      R(c, x + 3, y + 9, 1, 4, '#4a4d60'); R(c, x + 10, y + 9, 1, 4, '#4a4d60');
      R(c, x, y + 9, 14, 2, '#6b6f86');                                     // espessura (painel inclinado)
      R(c, x, y, 14, 10, '#c9ced9'); R(c, x, y, 14, 1, '#eef0f8');          // moldura
      R(c, x + 1, y + 1, 12, 8, '#4766c8');
      for (let cc = 0; cc < 3; cc++) for (let rr = 0; rr < 2; rr++) {      // células
        const px = x + 1 + cc * 4, py = y + 1 + rr * 4;
        R(c, px, py, 3, 3, '#22357a'); R(c, px, py, 1, 1, '#3a56b0');
      }
      const g = (t * 0.22 + col * 0.13 + l * 0.21) % 1.7;                   // reflexo do sol passando
      if (g < 1) A(c, 0.45, () => { for (let j = 0; j < 8; j++) { const xx = x + 1 + Math.round(g * 16 - j * 0.6); if (xx >= x + 1 && xx <= x + 11) R(c, xx, y + 1 + j, 2, 1, '#cfe0ff'); } });
      if (st.energia && Math.floor(t * 2 + k) % 4 === 0) R(c, x + 12, y + 1, 1, 1, '#4ed37a');
    });
  }
  if (st.p >= 1) {   // inversor e baterias no canto de baixo
    const ix = r.x1 - 34, iy = r.y1 - 13;
    sombra(c, ix + 16, iy + 11, 16);
    R(c, ix, iy, 12, 11, '#6b6f86'); R(c, ix + 1, iy + 1, 10, 9, '#9aa0b5'); R(c, ix + 1, iy + 1, 10, 1, '#c9ced9');
    R(c, ix + 2, iy + 3, 8, 3, '#1b1530');
    if (st.energia) for (let b = 0; b < 4; b++) R(c, ix + 3 + b * 2, iy + 5 - ((Math.floor(t * 3) + b) % 3), 1, 1 + ((Math.floor(t * 3) + b) % 3), '#4ed37a');
    luz(c, ix + 2, iy + 8, st.energia && pisca(t, 2), '#4ed37a'); luz(c, ix + 4, iy + 8, st.energia, '#ffc83d');
    for (let b = 0; b < 3; b++) {
      const bx = ix + 14 + b * 6;
      cilindro(c, bx, iy + 2, 5, 9, '#6b6f86', '#3a2f63', '#2a2140');
      const nivel = st.energia ? 3 + Math.round(2 * Math.sin(t * 0.5 + b)) : 1;
      R(c, bx + 2, iy + 10 - nivel, 1, nivel, '#4ed37a');
    }
    cabo(c, r, base, t, st.energia);
  }
}

function cabo(c, r, base, t, energia) {   // cabo de energia até o módulo de comando
  const b = retanguloDoPredio(base);
  const x0 = r.x0, y0 = Math.round((r.y0 + r.y1) / 2), x1 = b.x1 - 6, y1 = Math.round((b.y0 + b.y1) / 2) + 4;
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k) + Math.sin(k * Math.PI) * 6;
    R(c, Math.round(x), Math.round(y), 2, 2, '#2a2140');
    if (energia && ((k * 6 - t * 1.6) % 1 + 1) % 1 < 0.08) R(c, Math.round(x) - 1, Math.round(y) - 1, 4, 4, '#ffd84a');
  }
}

// ------------------------------------------------------------------ Antena: torre treliçada, prato, cabana e sinal
function desenharAntena(c, o, r, st, t) {
  if (st.p <= 0) return;
  const cx = Math.round((r.x0 + r.x1) / 2), Hf = r.y1 - r.y0, alt = Math.round((Hf - 14) * clamp(st.p / 0.85));
  const chao = o.colina ? Math.round((o.y + o.h / 2 + (o.colina.dy || 0)) * CASA) - 10 : r.y1 - 4;
  sombra(c, cx + 2, chao + 3, 13);
  R(c, cx - 11, chao, 22, 4, '#6b6f86'); R(c, cx - 11, chao, 22, 1, '#9aa0b5');
  // estais (cabos que seguram a torre)
  if (st.p > 0.5) { const ty = chao - alt * 0.7; A(c, 0.7, () => { linha(c, cx - 3, ty, cx - 15, chao + 2, '#4a4d60', 3); linha(c, cx + 3, ty, cx + 15, chao + 2, '#4a4d60', 3); }); }
  // treliça: pernas, travessas e X
  const larg = (y) => lerp(8, 2, y / Hf);
  for (let y = 0; y < alt; y++) { R(c, cx - larg(y), chao - y, 1, 1, '#c9ced9'); R(c, cx + larg(y), chao - y, 1, 1, '#9aa0b5'); }
  for (let y = 0; y + 8 <= alt; y += 8) {
    R(c, cx - larg(y), chao - y, 2 * larg(y) + 1, 1, '#6b6f86');
    linha(c, cx - larg(y), chao - y, cx + larg(y + 8), chao - y - 8, '#6b6f86');
    linha(c, cx + larg(y), chao - y, cx - larg(y + 8), chao - y - 8, '#6b6f86');
  }
  const ty = chao - alt;
  R(c, cx - 4, ty - 1, 9, 2, '#6b6f86');
  if (st.p > 0.85) {
    // prato inclinado com braço e receptor
    R(c, cx + 1, ty - 4, 6, 1, '#4a4d60');
    D(c, cx + 8, ty - 5, 8, '#6b6f86', 0.55); D(c, cx + 8, ty - 5, 7, '#eef0f8', 0.55); D(c, cx + 9, ty - 4, 4, '#c9ced9', 0.55);
    A(c, 0.8, () => R(c, cx + 4, ty - 8, 2, 1, '#ffffff'));
    linha(c, cx + 8, ty - 5, cx + 4, ty - 13, '#4a4d60'); R(c, cx + 3, ty - 14, 2, 2, '#ffc83d');
    // mastro com luz de aviso
    R(c, cx - 1, ty - 10, 1, 9, '#9aa0b5');
    R(c, cx - 2, ty - 12, 3, 2, st.energia && pisca(t, 2) ? '#ff4d4d' : '#7a2a2a');
    if (st.energia) {   // ondas de sinal saindo do receptor
      for (let w = 0; w < 2; w++) {
        const k = (t * 0.6 + w * 0.5) % 1, raio = 4 + k * 18;
        A(c, 0.6 * (1 - k), () => { for (let a = -1.1; a <= 0.3; a += 0.12) R(c, cx + 4 + Math.cos(a - 0.6) * raio, ty - 13 + Math.sin(a - 0.6) * raio, 1, 1, '#8fe6ff'); });
      }
    }
  }
  if (st.p > 0.5) {   // cabana dos equipamentos
    const sx = cx + 10;
    R(c, sx, chao - 8, 9, 8, '#c9ced9'); R(c, sx + 7, chao - 8, 2, 8, '#9aa0b5'); R(c, sx - 1, chao - 9, 11, 2, '#6b6f86');
    R(c, sx + 1, chao - 6, 3, 6, '#3a2f63'); luz(c, sx + 6, chao - 6, st.energia && pisca(t, 3), '#4ed37a'); luz(c, sx + 6, chao - 4, st.energia, '#ffc83d');
  }
}

// ------------------------------------------------------------------ Extrator de Gelo: tanque isolado, sonda e compressor
function pintarGelo(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 4, cx = x + 46;
  // tanque isolado com visor (água e gelo boiando)
  cilindro(c, x + 3, chao - 30, 22, 30, '#eef0f8', '#c9ced9', '#9aa0b5');
  for (let y = chao - 24; y < chao; y += 8) R(c, x + 3, y, 22, 1, '#9aa0b5');
  R(c, x + 8, chao - 26, 12, 2, '#3fd0c9');
  R(c, x + 8, chao - 22, 12, 17, '#2a2140'); R(c, x + 9, chao - 21, 10, 15, '#1e3640');
  const nivel = st.energia ? 9 + Math.round(Math.sin(t * 0.8)) : 3;
  R(c, x + 9, chao - 6 - nivel, 10, nivel, '#3fd0c9'); R(c, x + 9, chao - 6 - nivel, 10, 1, '#8fe6ff');
  if (st.energia) { R(c, x + 11 + Math.round(Math.sin(t) * 2), chao - 7 - nivel, 3, 2, '#eef0f8'); R(c, x + 16, chao - 6 - nivel, 2, 1, '#eef0f8'); }
  A(c, 0.8, () => { R(c, x + 6, chao - 32, 3, 1, '#ffffff'); R(c, x + 14, chao - 33, 2, 1, '#ffffff'); R(c, x + 20, chao - 32, 2, 1, '#ffffff'); });   // geada
  // cano com válvula até a sonda
  R(c, x + 25, chao - 11, 14, 3, '#6b6f86'); R(c, x + 25, chao - 11, 14, 1, '#9aa0b5');
  R(c, x + 30, chao - 15, 3, 4, '#4a4d60'); R(c, x + 29, chao - 16, 5, 1, '#e04f5f');
  // torre da sonda (treliça) com a broca girando
  for (let k = 0; k < 36; k++) { const w = lerp(9, 3, k / 36); R(c, cx - w, chao - k, 1, 1, '#c9ced9'); R(c, cx + w, chao - k, 1, 1, '#9aa0b5'); }
  for (let k = 0; k + 6 <= 36; k += 6) {
    const w0 = lerp(9, 3, k / 36), w1 = lerp(9, 3, (k + 6) / 36);
    linha(c, cx - w0, chao - k, cx + w1, chao - k - 6, '#6b6f86'); linha(c, cx + w0, chao - k, cx - w1, chao - k - 6, '#6b6f86');
  }
  R(c, cx - 4, chao - 39, 9, 3, '#e2603b'); R(c, cx - 4, chao - 39, 9, 1, '#ff8a5c');
  R(c, cx - 1, chao - 36, 2, 36, '#4a4d60');
  if (st.energia) for (let k = 0; k < 36; k += 5) R(c, cx - 1, chao - 36 + ((k + t * 24) % 36), 2, 1, '#ffc83d');
  // motor da sonda com faixa de perigo e luz
  R(c, cx - 8, chao - 10, 16, 8, '#6b6f86'); R(c, cx - 7, chao - 9, 14, 6, '#9aa0b5'); R(c, cx - 7, chao - 9, 14, 1, '#c9ced9');
  hachura(c, cx - 8, chao - 3, 16, 2);
  luz(c, cx + 4, chao - 8, st.energia && pisca(t, 1.5), '#4ed37a'); luz(c, cx - 5, chao - 8, st.energia, '#3fd0c9');
  if (st.energia) fumaca(c, cx + 9, chao - 4, t, 2, '#dff6ff');
  // blocos de gelo extraídos, brilhando
  R(c, x + 57, chao - 4, 5, 4, '#bff3ff'); R(c, x + 57, chao - 4, 5, 1, '#ffffff'); R(c, x + 60, chao - 2, 3, 2, '#8fe6ff');
  if (pisca(t, 1.3)) R(c, x + 58, chao - 6, 1, 1, '#ffffff');
}

// ------------------------------------------------------------------ Gerador de Oxigênio: eletrolisador, tanques esféricos e chaminé
function tanqueEsferico(c, cx, cy, raio, faixa, chao) {
  R(c, cx - raio + 2, cy, 1, chao - cy, '#4a4d60'); R(c, cx + raio - 3, cy, 1, chao - cy, '#4a4d60'); R(c, cx - 1, cy, 1, chao - cy, '#4a4d60');
  D(c, cx, cy, raio, '#6b6f86'); D(c, cx, cy, raio - 1, '#c9ced9'); D(c, cx - 1, cy - 1, raio - 2, '#e4e6f0');
  c.fillStyle = faixa;
  for (let dy = 0; dy <= 2; dy++) { const w = Math.floor(Math.sqrt((raio - 1) ** 2 - dy * dy)); c.fillRect(Math.round(cx - w), Math.round(cy + dy), 2 * w + 1, 1); }
  A(c, 0.8, () => { D(c, cx - raio * 0.4, cy - raio * 0.45, Math.max(1, Math.floor(raio * 0.25)), '#ffffff'); });
}
function pintarOxigenio(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 4, cx = x + 24;
  // chaminé de respiro (atrás)
  R(c, cx - 1, chao - 40, 3, 24, '#9aa0b5'); R(c, cx - 1, chao - 40, 1, 24, '#c9ced9'); R(c, cx - 2, chao - 41, 5, 2, '#6b6f86');
  for (let y = chao - 36; y < chao - 18; y += 6) R(c, cx - 1, y, 3, 1, '#e2603b');
  if (st.energia) fumaca(c, cx, chao - 42, t, 3);
  // tanques: oxigênio (faixa azul) e hidrogênio (faixa laranja)
  tanqueEsferico(c, x + 11, chao - 25, 10, '#3f8efc', chao);
  tanqueEsferico(c, x + 38, chao - 22, 8, '#e2603b', chao);
  // canos dos tanques até o eletrolisador, com válvulas
  R(c, x + 10, chao - 15, 2, 9, '#6b6f86'); R(c, x + 10, chao - 7, 6, 2, '#6b6f86'); R(c, x + 8, chao - 12, 6, 1, '#e04f5f');
  R(c, x + 37, chao - 14, 2, 8, '#6b6f86'); R(c, x + 33, chao - 7, 6, 2, '#6b6f86'); R(c, x + 35, chao - 11, 6, 1, '#e04f5f');
  if (st.energia) { const k = (t * 1.5) % 1; R(c, x + 10, chao - 15 + k * 8, 2, 1, '#8fe6ff'); R(c, x + 37, chao - 14 + k * 7, 2, 1, '#ffb38a'); }
  // eletrolisador: caixa com visor de água borbulhando, mostrador e luzes
  R(c, x + 14, chao - 17, 20, 17, '#6b6f86'); R(c, x + 15, chao - 16, 18, 16, '#c9ced9'); R(c, x + 15, chao - 16, 18, 1, '#eef0f8');
  R(c, x + 13, chao - 18, 22, 2, '#4a4d60'); R(c, x + 15, chao - 13, 18, 1, '#3fd0c9');
  R(c, x + 17, chao - 11, 9, 9, '#1b1530'); R(c, x + 18, chao - 10, 7, 7, '#2a6f9a');
  if (st.energia) for (let b = 0; b < 5; b++) { const k = (t * 0.9 + b * 0.23) % 1; R(c, x + 18 + (b * 3) % 7, chao - 4 - k * 6, 1, 1, '#bff3ff'); }
  A(c, 0.6, () => R(c, x + 18, chao - 10, 2, 1, '#ffffff'));
  D(c, x + 29, chao - 8, 3, '#4a4d60'); D(c, x + 29, chao - 8, 2, '#eef0f8');
  const ag = -2.4 + (st.energia ? 1.6 + Math.sin(t * 1.7) * 0.3 : 0);
  R(c, x + 29 + Math.round(Math.cos(ag) * 2), chao - 8 + Math.round(Math.sin(ag) * 2), 1, 1, '#e04f5f'); R(c, x + 29, chao - 8, 1, 1, '#1b1530');
  luz(c, x + 27, chao - 3, st.energia && pisca(t, 2), '#4ed37a'); luz(c, x + 29, chao - 3, st.energia, '#ffc83d'); luz(c, x + 31, chao - 3, st.energia && pisca(t, 3, 1), '#3fd0c9');
  // ventoinha de refrigeração (embaixo, à esquerda)
  R(c, x + 1, chao - 8, 9, 8, '#4a4d60'); R(c, x + 2, chao - 7, 7, 6, '#2a2140');
  const g = st.energia ? Math.floor(t * 12) % 2 : 0;
  if (g) { R(c, x + 3, chao - 4, 5, 1, '#9aa0b5'); R(c, x + 5, chao - 6, 1, 5, '#9aa0b5'); }
  else { linha(c, x + 3, chao - 6, x + 7, chao - 2, '#9aa0b5'); linha(c, x + 7, chao - 6, x + 3, chao - 2, '#9aa0b5'); }
}

// ------------------------------------------------------------------ Oficina dos Robôs: galpão com portão, braço robótico e tambores
function pintarOficina(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 4;
  // galpão de chapa ondulada
  R(c, x + 3, chao - 33, 74, 33, '#6b6f86'); R(c, x + 4, chao - 32, 72, 32, '#9aa0b5');
  for (let i = 0; i < 72; i += 3) R(c, x + 4 + i, chao - 32, 1, 32, '#b3b8c9');
  R(c, x + 70, chao - 32, 6, 32, '#7a7f96');
  // telhado com claraboias e exaustor girando
  R(c, x + 1, chao - 38, 78, 6, '#4a4d60'); R(c, x + 1, chao - 38, 78, 1, '#6b6f86');
  for (let i = 0; i < 3; i++) R(c, x + 8 + i * 22, chao - 37, 9, 2, st.energia ? '#ffe58a' : '#8fe6ff');
  R(c, x + 62, chao - 44, 10, 6, '#6b6f86'); R(c, x + 63, chao - 43, 8, 4, '#2a2140');
  if (st.energia ? Math.floor(t * 10) % 2 : 0) R(c, x + 64, chao - 42, 6, 1, '#9aa0b5'); else R(c, x + 66, chao - 43, 1, 4, '#9aa0b5');
  // placa com engrenagem
  R(c, x + 29, chao - 31, 22, 7, '#2a2140'); R(c, x + 29, chao - 31, 22, 1, '#4a4d60');
  D(c, x + 40, chao - 28, 2, '#ffc83d'); for (const [dx, dy] of [[0, -3], [0, 3], [-3, 0], [3, 0]]) R(c, x + 40 + dx, chao - 28 + dy, 1, 1, '#ffc83d');
  R(c, x + 40, chao - 28, 1, 1, '#2a2140');
  R(c, x + 31, chao - 28, 5, 1, '#ffc83d'); R(c, x + 45, chao - 28, 5, 1, '#ffc83d');
  // portão: por dentro, braço robótico montando um robô (some quando o portão fecha)
  const X0 = x + 26, W = 28, H = 23;
  R(c, X0, chao - H, W, H, '#2a2140');
  if (st.energia) A(c, 0.14, () => R(c, X0, chao - H, W, H, '#ffe58a'));
  R(c, X0 + 3, chao - 6, 5, 6, '#c99a1f'); R(c, X0 + 4, chao - 6, 3, 1, '#ffc83d');
  const ang = Math.sin(t * 1.2) * 0.35, ox = X0 + 5, oy = chao - 6;
  const ex = ox + Math.round(Math.cos(-1.2 + ang) * 9), ey = oy + Math.round(Math.sin(-1.2 + ang) * 9);
  linha(c, ox, oy, ex, ey, '#ffc83d'); linha(c, ox + 1, oy, ex + 1, ey, '#c99a1f');
  const fx = ex + 7, fy = ey + 3 + Math.round(Math.sin(t * 2.4));
  linha(c, ex, ey, fx, fy, '#ffc83d'); R(c, ex - 1, ey - 1, 3, 3, '#4a4d60');
  R(c, X0 + 15, chao - 4, 11, 4, '#6b6f86'); R(c, X0 + 15, chao - 4, 11, 1, '#9aa0b5');                     // bancada
  R(c, X0 + 17, chao - 11, 6, 7, '#e2603b'); R(c, X0 + 18, chao - 10, 4, 2, '#1b1530'); R(c, X0 + 19, chao - 10, 1, 1, '#8fe6ff');
  if (st.energia && pisca(t, 12)) { R(c, fx, fy, 1, 1, '#ffffff'); R(c, fx + 1, fy - 1, 1, 1, '#ffe58a'); R(c, fx - 1, fy + 1, 1, 1, '#ffc83d'); }
  const aberto = st.energia ? 0.55 + 0.15 * Math.sin(t * 0.8) : 0;
  const fecha = Math.round(H * (1 - aberto));
  for (let k = 0; k < fecha; k += 2) { R(c, X0, chao - H + k, W, 1, '#c9ced9'); R(c, X0, chao - H + k + 1, W, 1, '#9aa0b5'); }
  if (fecha > 0) R(c, X0, chao - H + fecha - 1, W, 1, '#4a4d60');
  R(c, X0 - 2, chao - H - 1, W + 4, 1, '#4a4d60');
  for (let k = 0; k < H; k += 3) { R(c, X0 - 2, chao - H + k, 2, 2, (k / 3) % 2 ? '#1b1530' : '#ffc83d'); R(c, X0 + W, chao - H + k, 2, 2, (k / 3) % 2 ? '#1b1530' : '#ffc83d'); }
  // janela das ferramentas (esq.) e estação de recarga (dir.)
  R(c, x + 8, chao - 25, 14, 10, '#4a4d60'); R(c, x + 9, chao - 24, 12, 8, st.energia ? '#ffe58a' : '#2b2350');
  R(c, x + 10, chao - 23, 1, 6, '#6b6f86'); R(c, x + 13, chao - 23, 3, 1, '#6b6f86'); R(c, x + 14, chao - 23, 1, 5, '#6b6f86'); R(c, x + 18, chao - 23, 2, 2, '#6b6f86'); R(c, x + 18, chao - 21, 1, 4, '#6b6f86');
  R(c, x + 59, chao - 25, 12, 10, '#4a4d60'); R(c, x + 60, chao - 24, 10, 8, st.energia ? '#ffe58a' : '#2b2350');
  R(c, x + 61, chao - 12, 7, 12, '#4a4d60'); R(c, x + 62, chao - 11, 5, 4, '#1b1530');
  const carga = st.energia ? 1 + (Math.floor(t * 2) % 4) : 0;
  for (let b = 0; b < carga; b++) R(c, x + 63, chao - 8 - b, 3, 1, '#4ed37a');
  R(c, x + 68, chao - 9, 3, 1, '#2a2140'); R(c, x + 70, chao - 9, 1, 9, '#2a2140');
  // tambores de óleo do lado de fora
  for (const [bx, cor, esc] of [[x + 6, '#e2603b', '#a83d22'], [x + 12, '#3f8efc', '#2c4fb8']]) {
    R(c, bx, chao - 8, 5, 8, cor); R(c, bx + 3, chao - 8, 2, 8, esc); R(c, bx, chao - 6, 5, 1, esc); R(c, bx, chao - 2, 5, 1, esc); R(c, bx, chao - 9, 5, 1, '#c9ced9');
  }
}

// ------------------------------------------------------------------ Cantina: cúpula com janelão, gente lá dentro e chaminé
function pintarCantina(c, r, st, t) {
  const cx = Math.round((r.x0 + r.x1) / 2), chao = r.y1 - 4, x0 = r.x0, x1 = r.x1;
  R(c, cx + 13, chao - 32, 4, 12, '#6b6f86'); R(c, cx + 13, chao - 32, 1, 12, '#9aa0b5'); R(c, cx + 12, chao - 33, 6, 2, '#4a4d60');
  if (st.energia) fumaca(c, cx + 15, chao - 34, t, 3);
  D(c, cx, chao, 25, '#a8622f', 1, true); D(c, cx, chao, 24, '#f4b46b', 1, true);
  D(c, cx + 6, chao, 18, '#e89a55', 1, true); D(c, cx - 7, chao - 10, 8, '#ffd39a', 1, true);
  for (const h of [9, 17]) { const w = Math.floor(Math.sqrt(24 * 24 - h * h)); R(c, cx - w, chao - h, 2 * w + 1, 1, '#c97a3f'); }
  for (const dx of [-14, 14]) { const h = Math.floor(Math.sqrt(24 * 24 - dx * dx)); R(c, cx + dx, chao - h, 1, h, '#c97a3f'); }
  // janelão com mesas e gente (quando há energia, luz quente)
  R(c, cx - 18, chao - 15, 36, 8, '#7a4a20'); R(c, cx - 17, chao - 14, 34, 6, st.energia ? '#ffd27a' : '#2b2350');
  if (st.energia) {
    for (let p = 0; p < 4; p++) {
      const px = cx - 14 + p * 9 + Math.round(Math.sin(t * 0.7 + p * 2) * 1.5);
      R(c, px, chao - 13, 2, 2, '#7a4a20'); R(c, px - 1, chao - 11, 4, 3, '#a8622f');
    }
    R(c, cx - 10, chao - 10, 6, 1, '#5a3825'); R(c, cx + 5, chao - 10, 6, 1, '#5a3825');
    A(c, 0.5, () => { R(c, cx - 4, chao - 13, 1, 1, '#ffffff'); R(c, cx + 9, chao - 12, 1, 1, '#ffffff'); });
  }
  for (let i = -12; i <= 12; i += 8) R(c, cx + i, chao - 14, 1, 6, '#a8622f');
  // placa (garfo e xícara) e porta
  R(c, cx - 8, chao - 23, 16, 6, '#e04f5f'); R(c, cx - 8, chao - 23, 16, 1, '#ff7a85');
  R(c, cx - 5, chao - 22, 1, 4, '#ffffff'); R(c, cx - 6, chao - 22, 1, 2, '#ffffff'); R(c, cx - 4, chao - 22, 1, 2, '#ffffff');
  R(c, cx + 1, chao - 21, 3, 3, '#ffffff'); R(c, cx + 4, chao - 20, 1, 1, '#ffffff');
  if (st.energia && pisca(t, 0.8)) A(c, 0.6, () => R(c, cx + 2, chao - 24, 1, 2, '#ffffff'));
  R(c, cx - 4, chao - 7, 8, 7, '#7a4a20'); R(c, cx - 3, chao - 6, 6, 6, '#3a2f63'); R(c, cx - 3, chao - 6, 6, 2, '#3fd0c9');
  // banco e vaso do lado de fora
  R(c, x0 + 1, chao - 3, 6, 1, '#8a5a3a'); R(c, x0 + 1, chao - 2, 1, 2, '#5a3825'); R(c, x0 + 6, chao - 2, 1, 2, '#5a3825');
  R(c, x1 - 6, chao - 3, 4, 3, '#a0613f'); R(c, x1 - 7, chao - 7, 6, 4, '#2bb673'); R(c, x1 - 5, chao - 8, 2, 1, '#4ed37a');
}

// ------------------------------------------------------------------ Enfermaria: parede de água, cruz, leitos e quarto de isolamento
function pintarEnfermaria(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 4;
  // bloco principal
  R(c, x + 3, chao - 29, 34, 29, '#9aa0b5'); R(c, x + 4, chao - 28, 32, 28, '#eef0f8'); R(c, x + 32, chao - 28, 4, 28, '#d2d5e2');
  R(c, x + 4, chao - 28, 32, 3, '#3fd0c9');                                   // parede de água (proteção contra radiação)
  R(c, x + 4 + ((t * 8) % 30), chao - 27, 3, 1, '#8fe6ff');
  R(c, x + 2, chao - 31, 36, 3, '#c9ced9'); R(c, x + 2, chao - 31, 36, 1, '#ffffff');
  // placa com a cruz vermelha
  R(c, x + 13, chao - 25, 14, 13, '#c9ced9'); R(c, x + 14, chao - 24, 12, 11, '#ffffff');
  R(c, x + 18, chao - 23, 4, 9, '#e04f5f'); R(c, x + 15, chao - 20, 10, 3, '#e04f5f');
  // janelas com leitos (e suporte de soro)
  for (const wx of [x + 5, x + 28]) {
    R(c, wx, chao - 22, 7, 7, '#4a4d60'); R(c, wx + 1, chao - 21, 5, 5, st.energia ? '#bff3ff' : '#2b2350');
    R(c, wx + 1, chao - 18, 5, 2, '#eef0f8'); R(c, wx + 1, chao - 18, 1, 1, '#9aa0b5'); R(c, wx + 5, chao - 21, 1, 3, '#6b6f86');
  }
  // porta de vidro
  R(c, x + 15, chao - 11, 10, 11, '#9aa0b5'); R(c, x + 16, chao - 10, 8, 10, '#3fd0c9'); R(c, x + 20, chao - 10, 1, 10, '#2a8f8a');
  A(c, 0.6, () => { R(c, x + 17, chao - 9, 1, 3, '#ffffff'); R(c, x + 22, chao - 9, 1, 2, '#ffffff'); });
  // luz de emergência no telhado
  R(c, x + 17, chao - 34, 6, 3, '#6b6f86'); R(c, x + 18, chao - 34, 4, 2, st.energia && pisca(t, 1.5) ? '#4ed37a' : '#1f7a4d');
  // quarto de isolamento (antecâmara com luz verde/vermelha e exaustor)
  R(c, x + 37, chao - 19, 10, 19, '#9aa0b5'); R(c, x + 38, chao - 18, 8, 18, '#e4e6f0');
  R(c, x + 40, chao - 11, 4, 11, '#3a2f63'); R(c, x + 41, chao - 10, 2, 3, '#3fd0c9');
  R(c, x + 41, chao - 16, 2, 2, st.energia ? (pisca(t, 0.5) ? '#4ed37a' : '#e04f5f') : '#7a2a2a');
  R(c, x + 39, chao - 22, 6, 3, '#6b6f86'); if (st.energia && Math.floor(t * 10) % 2) R(c, x + 40, chao - 21, 4, 1, '#c9ced9');
}

// ------------------------------------------------------------------ Abrigo antirradiação: cúpula de tijolos de regolito
function pintarAbrigo(c, r, st, t) {
  const cx = Math.round((r.x0 + r.x1) / 2), W = r.x1 - r.x0, chao = r.y1 - 4;
  for (let fila = 0; fila < 6; fila++) {
    const y = chao - 6 - fila * 6, Rd = (W - 4) / 2, larg = 2 * Math.sqrt(Math.max(0, Rd * Rd - (fila * 6 + 2) ** 2)) * 1.0, x0 = cx - larg / 2;
    if (larg < 8) continue;
    for (let x = x0 + ((fila % 2) * 4); x < x0 + larg - 2; x += 8) {
      const lado = x > cx + 4;
      R(c, x, y, 8, 6, '#5e2c1b');
      R(c, x + 1, y + 1, 6, 4, lado ? ((fila + Math.floor(x / 8)) % 2 ? '#8a4f33' : '#9a5a3c') : ((fila + Math.floor(x / 8)) % 2 ? '#a0613f' : '#b8754f'));
      if (!lado) R(c, x + 1, y + 1, 6, 1, '#c98a5c');
    }
  }
  // janelinhas redondas
  for (const dx of [-17, 17]) { D(c, cx + dx, chao - 12, 2, '#4a4d60'); R(c, cx + dx - 1, chao - 13, 2, 2, st.energia ? '#ffe58a' : '#2b2350'); }
  // túnel de entrada com eclusa e faixa de perigo
  R(c, cx - 8, chao - 13, 16, 13, '#9aa0b5'); D(c, cx, chao - 13, 8, '#9aa0b5', 1, true); D(c, cx, chao - 13, 6, '#c9ced9', 1, true);
  R(c, cx - 6, chao - 13, 12, 13, '#c9ced9');
  R(c, cx - 5, chao - 11, 10, 11, '#2a2140'); R(c, cx - 1, chao - 11, 1, 11, '#4a4d60');
  hachura(c, cx - 6, chao - 14, 12, 2);
  luz(c, cx + 3, chao - 9, st.energia && pisca(t, 1), '#4ed37a');
  // placa de radiação (trevo)
  R(c, cx + 11, chao - 29, 9, 9, '#1b1530'); R(c, cx + 12, chao - 28, 7, 7, '#ffc83d');
  R(c, cx + 15, chao - 25, 1, 1, '#1b1530'); R(c, cx + 14, chao - 28, 3, 2, '#1b1530'); R(c, cx + 12, chao - 23, 2, 2, '#1b1530'); R(c, cx + 17, chao - 23, 2, 2, '#1b1530');
  // respiro no topo
  R(c, cx + 8, r.y0 + 4, 3, 9, '#6b6f86'); R(c, cx + 7, r.y0 + 3, 5, 2, '#4a4d60');
  luz(c, cx + 9, r.y0 + 1, st.energia && pisca(t, 2), '#4ed37a');
}

// ------------------------------------------------------------------ Laboratório: cúpula de amostras com scanner, frascos e estação do tempo
function pintarLaboratorio(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 4;
  R(c, x + 3, chao - 17, 58, 17, '#9aa0b5'); R(c, x + 4, chao - 16, 56, 16, '#e4e6f0'); R(c, x + 4, chao - 16, 56, 2, '#9b59b6');
  R(c, x + 56, chao - 16, 4, 16, '#c9ced9');
  // cúpula de vidro com rocha marciana e planta em teste
  D(c, x + 20, chao - 17, 15, '#9aa0b5', 1, true); D(c, x + 20, chao - 17, 14, '#1e3640', 1, true);
  R(c, x + 15, chao - 21, 8, 4, '#a83d22'); R(c, x + 16, chao - 22, 5, 1, '#c0623d'); R(c, x + 19, chao - 21, 1, 1, '#3fd0c9'); R(c, x + 17, chao - 20, 1, 1, '#8fe6ff');
  R(c, x + 26, chao - 21, 1, 4, '#2bb673'); R(c, x + 25, chao - 23, 3, 2, '#4ed37a');
  R(c, x + 13, chao - 18, 16, 1, '#6b6f86');
  if (st.energia) { const bx = x + 20 + Math.round(Math.sin(t * 1.5) * 10); A(c, 0.4, () => R(c, bx, chao - 30, 1, 12, '#4ed37a')); R(c, bx - 1, chao - 30, 3, 1, '#4ed37a'); }
  A(c, 0.22, () => D(c, x + 20, chao - 17, 14, '#bff3ff', 1, true));
  R(c, x + 20, chao - 31, 1, 14, '#c9ced9'); A(c, 0.7, () => { R(c, x + 12, chao - 27, 2, 1, '#ffffff'); R(c, x + 10, chao - 24, 1, 2, '#ffffff'); });
  // janelas com frascos coloridos
  for (let i = 0; i < 2; i++) {
    const wx = x + 38 + i * 8;
    R(c, wx, chao - 12, 6, 6, '#4a4d60'); R(c, wx + 1, chao - 11, 4, 4, st.energia ? '#bff3ff' : '#2b2350');
    R(c, wx + 1, chao - 9, 1, 2, i ? '#e04f5f' : '#4ed37a'); R(c, wx + 3, chao - 10, 1, 3, i ? '#ffc83d' : '#9b59b6');
  }
  R(c, x + 53, chao - 10, 6, 10, '#3a2f63'); R(c, x + 54, chao - 9, 4, 3, '#3fd0c9');
  // estação meteorológica: mastro, anemômetro girando e prato
  R(c, x + 47, chao - 36, 2, 20, '#9aa0b5');
  const giro = Math.floor(t * 8) % 2;
  R(c, x + 44, chao - 37, 8, 1, '#6b6f86');
  R(c, x + (giro ? 43 : 51), chao - 38, 2, 2, '#e04f5f'); R(c, x + (giro ? 51 : 43), chao - 37, 2, 2, '#e04f5f');
  R(c, x + 48, chao - 40, 1, 3, '#6b6f86'); R(c, x + 49, chao - 40, 3, 2, '#ffc83d');
  R(c, x + 57, chao - 22, 1, 6, '#6b6f86'); D(c, x + 57, chao - 23, 4, '#eef0f8', 0.6); R(c, x + 56, chao - 24, 1, 1, '#9aa0b5');
  for (let i = 0; i < 5; i++) {
    const aceso = st.energia && Math.floor(t * 3 + i * 1.7) % 3 === 0;
    R(c, x + 6 + i * 6, chao - 4, 2, 2, aceso ? (i % 2 ? '#4ed37a' : '#ffc83d') : '#6b6f86');
  }
}

// ------------------------------------------------------------------ Módulo de Comando: telas, telescópio, mastro e placas solares
function pintarComando(c, r, st, t) {
  const x = r.x0, chao = r.y1 - 2, W = r.x1 - r.x0, cx = Math.round((r.x0 + r.x1) / 2);
  R(c, x + 6, chao - 27, 14, 3, '#22357a'); R(c, x + 6, chao - 27, 14, 1, '#4766c8'); R(c, x + 9, chao - 24, 1, 2, '#4a4d60');   // placa no teto
  R(c, x + 3, chao - 22, W - 6, 22, '#9aa0b5'); R(c, x + 4, chao - 21, W - 8, 20, '#e4e6f0'); R(c, x + W - 8, chao - 21, 4, 20, '#c9ced9');
  R(c, x + 4, chao - 21, W - 8, 3, '#2c4fb8'); R(c, x + 4, chao - 21, W - 8, 1, '#4766c8');
  for (let i = 0; i < 4; i++) {   // janelas com as telas de controle
    const wx = x + 6 + i * 9;
    R(c, wx, chao - 16, 7, 6, '#1b1530');
    if (st.energia) {
      R(c, wx + 1, chao - 15, 5, 4, i === 2 ? '#123a2a' : '#1a2f6e');
      if (i === 2) for (let k = 0; k < 5; k++) R(c, wx + 1 + k, chao - 12 - Math.round(1.5 + Math.sin(t * 3 + k) * 1.5), 1, 1, '#4ed37a');
      else { R(c, wx + 1, chao - 14, 3 + (Math.floor(t + i) % 3), 1, '#8fe6ff'); R(c, wx + 1, chao - 12, 2 + (Math.floor(t * 1.3 + i) % 4), 1, '#8fe6ff'); }
      if (i === 1) { R(c, wx + 2, chao - 13, 2, 2, '#e0ac7e'); R(c, wx + 1, chao - 11, 4, 1, '#2c4fb8'); }
    } else R(c, wx + 1, chao - 15, 5, 4, '#2b2350');
  }
  R(c, cx - 4, chao - 9, 8, 9, '#3a2f63'); R(c, cx - 3, chao - 8, 6, 2, '#3fd0c9'); R(c, cx - 5, chao - 10, 10, 1, '#6b6f86');
  // cúpula do telescópio (com a fenda aberta)
  D(c, cx + 6, chao - 22, 11, '#9aa0b5', 1, true); D(c, cx + 6, chao - 22, 9, '#eef0f8', 1, true); D(c, cx + 9, chao - 22, 5, '#d2d5e2', 1, true);
  R(c, cx + 5, chao - 31, 3, 9, '#2a2140');
  const a = -0.9 + Math.sin(t * 0.25) * 0.25, tx = cx + 6, ty = chao - 27;
  for (let k = 0; k < 14; k++) R(c, tx + Math.cos(a) * k - 1, ty + Math.sin(a) * k - 1, 3, 3, k > 11 ? '#2a2140' : '#6b6f86');
  R(c, tx + Math.cos(a) * 13, ty + Math.sin(a) * 13, 1, 1, '#8fe6ff');
  // mastro com bandeira e luz
  R(c, x + 6, chao - 36, 1, 14, '#9aa0b5');
  const ond = Math.floor(t * 3) % 2;
  R(c, x + 7, chao - 36, 6, 2, '#3f7bff'); R(c, x + 7, chao - 34, 5 + ond, 2, '#ffffff');
  if (st.energia && pisca(t, 2)) R(c, x + 5, chao - 38, 3, 2, '#ff4d4d');
}

const PINTORES = {
  estufa: pintarEstufa, gelo: pintarGelo, comando: pintarComando, oxigenio: pintarOxigenio, oficina: pintarOficina,
  cantina: pintarCantina, enfermaria: pintarEnfermaria, abrigo: pintarAbrigo, laboratorio: pintarLaboratorio,
};

/** Desenha a construção `o` (do colonia.json) no estado `st` = { p: 0..1, energia }. A demarcação fica com quem chama. */
function desenharPredio(c, o, st, t, base) {
  const r = retanguloDoPredio(o);
  const pintar = (k) => {
    if (o.tipo === 'solar') return desenharSolar(k, o, r, st, base, t);
    if (o.tipo === 'antena') return desenharAntena(k, o, r, st, t);
    predioEmObra(k, r, st, t, PINTORES[o.tipo] || pintarEstufa);
  };
  if (!ARTE_25D || o.tipo === 'solar') return pintar(c);
  comVolume(c, o.slug || o.tipo, r, pintar);
}

// 2,5D dos prédios: o prédio é pintado num canvas à parte; no chão vai a SOMBRA projetada (a silhueta dele
// inclinada para a direita-baixo, longe do sol) e por cima dele uma luz lateral (esquerda clara, direita escura).
let ARTE_25D = false;
function usarArte25(v) { ARTE_25D = !!v; }
// Sol: lado e comprimento da sombra (dx: -1.6 manhã, sombra para a esquerda ... +1.6 fim de tarde, para a direita)
// e força (a: 1 de dia, ~0.35 à noite). Site: pelo relógio; vídeo: alonga quando a narração anoitece.
let SOL_DX = 1, SOL_A = 1;
function usarSol(dx, a = 1) { SOL_DX = dx; SOL_A = a; }
/** Sol pela hora local (0–24): sombra curta ao meio-dia, comprida de manhã e no fim da tarde, fraca à noite. */
function solDaHora(h) {
  if (h < 6 || h >= 18.5) return usarSol(0.4, 0.35);
  let dx = (h - 12) / 4;
  if (Math.abs(dx) < 0.3) dx = dx < 0 ? -0.3 : 0.3;
  usarSol(Math.max(-1.6, Math.min(1.6, dx)), 1);
}
const telas25 = new Map();
function comVolume(c, chave, r, pintar) {
  const M = 48, w = Math.ceil(r.x1 - r.x0) + 2 * M, h = Math.ceil(r.y1 - r.y0) + 2 * M + 40;
  let k = telas25.get(chave);
  if (!k || k.width !== w || k.height !== h) { k = novoCanvas(w, h); telas25.set(chave, k); }
  const x = k.getContext('2d'), ox = r.x0 - M, oy = r.y0 - M - 40;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = false;
  x.translate(-ox, -oy); pintar(x); x.setTransform(1, 0, 0, 1, 0, 0);
  // silhueta para a sombra
  let s = telas25.get(chave + '|s');
  if (!s || s.width !== w || s.height !== h) { s = novoCanvas(w, h); telas25.set(chave + '|s', s); }
  const sx = s.getContext('2d');
  sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, w, h); sx.drawImage(k, 0, 0);
  sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgb(48,14,10)'; sx.fillRect(0, 0, w, h);
  c.save(); c.globalAlpha = 0.26 * SOL_A;
  c.translate(0, r.y1); c.transform(1, 0, -0.75 * SOL_DX, -0.22 * (0.7 + 0.3 * Math.abs(SOL_DX)), 0, 0); c.translate(0, -r.y1);
  c.drawImage(s, ox, oy); c.restore();
  // luz lateral só sobre o prédio
  x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(M, 0, w - M, 0);
  g.addColorStop(0, 'rgba(255,236,210,0.16)'); g.addColorStop(0.45, 'rgba(255,236,210,0)'); g.addColorStop(1, 'rgba(26,8,40,0.26)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const gv = x.createLinearGradient(0, 0, 0, h);   // topo mais claro (recebe o sol), pé mais escuro
  gv.addColorStop(0, 'rgba(255,245,225,0.10)'); gv.addColorStop(0.75, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(26,8,40,0.18)');
  x.fillStyle = gv; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-over';
  c.drawImage(k, ox, oy);
}

// ------------------------------------------------------------------ detalhes do módulo de pouso (o corpo fica com quem chama)
function detalhesDoModulo(c, cx, y, t, azul) {
  const costura = azul ? '#2c4fb8' : '#b9bdcc';
  for (const dx of [-15, 15]) { const h = Math.floor(Math.sqrt(21 * 21 - dx * dx)); R(c, cx + dx, y - h + 1, 1, h * 2 - 2, costura); }
  for (let dx = -18; dx <= 18; dx += 6) R(c, cx + dx, y + 9, 1, 1, azul ? '#9fb8ff' : '#9aa0b5');
  A(c, 0.35, () => D(c, cx - 9, y - 10, 4, '#ffffff'));
  A(c, 0.7, () => R(c, cx - 12, y - 13, 2, 2, '#ffffff'));
}

// ------------------------------------------------------------------ robôs
// Modelos: 'tatu' (carga, amarelo, esteira), 'formiga' (comprido, laranja, 6 rodas), 'espanador' (alto, branco,
// limpa painéis), 'rodinha' (redondo, verde, varre o chão). (x, y) = ponto no chão, embaixo do robô.
// o = { dir: 1|-1, anda, carregado, trabalhando, solda, vis, turbo (só o espanador: a versão turbinada) }
/** O R-03 Espanador foi turbinado no ep. 17 (votação dos robôs-escova = SIM): escova-rolo e soprador. */
const ESPANADOR_TURBO = { desde: 17 };
function desenharRobo(c, modelo, x, y, t, o = {}) {
  const d = o.dir || 1, anda = !!o.anda, X = Math.round(x), Y = Math.round(y);
  const passo = anda ? Math.floor(t * 10) % 3 : 0;
  const a0 = c.globalAlpha; c.globalAlpha = a0 * (o.vis ?? 1);
  if (ARTE_25D) sombra25(c, X, Y, 6, 1, 0.3); else A(c, 0.25, () => elipse(c, X, Y, 6, 1, '#000000'));
  const visor = (vx, vy, w = 3) => { R(c, vx, vy, w, 2, '#1b1530'); R(c, vx + (d > 0 ? w - 1 : 0), vy, 1, 1, pisca(t, 0.7, X * 0.01) || Math.floor(t * 3) % 5 ? '#8fe6ff' : '#1b1530'); };
  if (modelo === 'formiga') {
    for (let k = 0; k < 3; k++) {
      const wx = X - 7 + k * 5, sobe = anda && (k + passo) % 2 ? 1 : 0;
      R(c, wx, Y - 3 - sobe, 3, 3, '#2a2140'); R(c, wx + 1, Y - 2 - sobe, 1, 1, '#9aa0b5');
    }
    R(c, X - 8, Y - 6, 16, 2, '#a83d22');
    R(c, X - 8, Y - 9, 16, 3, '#e2603b'); R(c, X - 8, Y - 9, 16, 1, '#ff8a5c');
    hachura(c, X - 8, Y - 6, 16, 1);
    const cab = X + d * 5;
    R(c, cab - 3, Y - 14, 6, 5, '#e2603b'); R(c, cab - 3, Y - 14, 6, 1, '#ff8a5c');
    R(c, cab + (d > 0 ? 0 : -2), Y - 13, 3, 2, '#8fe6ff'); visor(cab + (d > 0 ? 0 : -2), Y - 11, 3);
    R(c, X - d * 7, Y - 15, 1, 6, '#6b6f86'); R(c, X - d * 7 + (d > 0 ? 1 : -3), Y - 15, 3, 2, '#ffc83d');
    R(c, X - d * 6 - (d > 0 ? 0 : 0), Y - 11, -d * 0 + 1, 2, '#a83d22');
    if (o.carregado) {
      const bx = X - d * 4;
      R(c, bx - 4, Y - 13, 4, 4, '#a0613f'); R(c, bx, Y - 12, 3, 3, '#8a5034'); R(c, bx - 4, Y - 13, 4, 1, '#c98a5c'); R(c, bx - 2, Y - 13, 1, 4, '#6b4a2e');
    }
  } else if (modelo === 'espanador') {
    R(c, X - 3, Y - 4, 2, 3, '#4a4d60'); R(c, X + 1, Y - 4, 2, 3, '#4a4d60');
    R(c, X - 4, Y - 1, 3, 1, '#2a2140'); R(c, X + 1, Y - 1, 3, 1, '#2a2140');
    R(c, X - 3, Y - 12, 6, 8, '#eef0f8'); R(c, X + 2, Y - 12, 1, 8, '#c9ced9'); R(c, X - 3, Y - 12, 6, 1, '#ffffff');
    R(c, X - 1, Y - 9, 2, 2, o.trabalhando && pisca(t, 4) ? '#8fe6ff' : '#3fd0c9');
    R(c, X - 1, Y - 13, 2, 1, '#6b6f86');
    R(c, X - 3, Y - 18, 6, 5, '#eef0f8'); R(c, X - 3, Y - 18, 6, 1, '#ffffff');
    R(c, X - 2, Y - 17, 4, 3, '#1b1530');
    const olho = pisca(t, 0.5, X * 0.03) || Math.floor(t * 4) % 6 ? '#8fe6ff' : '#1b1530';
    R(c, X - 1 + (d > 0 ? 1 : -1), Y - 16, 1, 1, olho); R(c, X + 1 + (d > 0 ? 0 : -1), Y - 16, 1, 1, olho);
    R(c, X - 4, Y - 17, 1, 3, '#3fd0c9'); R(c, X + 3, Y - 17, 1, 3, '#3fd0c9');
    const br = o.trabalhando ? Math.round(Math.sin(t * 9) * 2) : 0;
    if (!o.turbo) {
      linha(c, X + d * 3, Y - 10, X + d * 7, Y - 9 + br, '#9aa0b5');
      R(c, X + d * 7 - 1, Y - 12 + br, 2, 4, '#3fd0c9'); R(c, X + d * 8 + (d > 0 ? 0 : -1), Y - 12 + br, 1, 4, '#ffc83d');
      R(c, X - d * 4 - (d > 0 ? 0 : 0), Y - 10, 1, 3, '#9aa0b5');
      if (o.trabalhando && pisca(t, 6)) { R(c, X + d * 9, Y - 14 + br, 1, 1, '#e8b48c'); R(c, X + d * 10, Y - 15 + br, 1, 1, '#e8b48c'); }
    } else {
      // TURBO (votação do ep. 16 = SIM): faixa de alerta, soprador nas costas soltando ar, braço mais longo com uma
      // escova-rolo girando e a sirene do capacete piscando quando trabalha
      for (let k = 0; k < 6; k++) R(c, X - 3 + k, Y - 6, 1, 1, k % 2 ? '#1b1530' : '#ffc83d');
      const sx = X - d * 5 - (d > 0 ? 1 : 0);
      R(c, sx, Y - 15, 3, 8, '#6b6f86'); R(c, sx, Y - 15, 3, 1, '#9aa0b5'); R(c, sx + 1, Y - 13, 1, 4, '#4a4d60');
      R(c, X - d * 7 - (d > 0 ? 0 : 1), Y - 9, 2, 2, '#2a2140');   // o bocal do soprador
      if (anda || o.trabalhando) for (let j = 0; j < 3; j++) {
        const q = (t * 3 + j / 3) % 1;
        A(c, 0.55 * (1 - q), () => R(c, X - d * (8 + q * 9) - (d > 0 ? 1 : 0), Y - 9 - Math.round(q * 2), 2, 2, '#e8d8c8'));
      }
      linha(c, X + d * 3, Y - 10, X + d * 9, Y - 9 + br, '#9aa0b5');
      const rx0 = X + d * 9 - 1, g = Math.floor(t * (o.trabalhando ? 24 : 6)) % 3;
      R(c, rx0, Y - 14 + br, 3, 8, '#3fd0c9'); R(c, rx0 + (d > 0 ? 2 : 0), Y - 14 + br, 1, 8, '#1f9a94');
      for (let s = 0; s < 3; s++) R(c, rx0, Y - 14 + br + ((s * 3 + g) % 8), 3, 1, '#ffc83d');   // as cerdas girando
      R(c, X - 1, Y - 20, 2, 2, o.trabalhando && pisca(t, 5) ? '#e04f5f' : pisca(t, 5) ? '#3f7bff' : '#7a2a2a');
      if (o.trabalhando) for (let j = 0; j < 3; j++) if (pisca(t, 7, j)) R(c, X + d * (11 + j), Y - 15 + br - j, 1, 1, '#e8b48c');
    }
  } else if (modelo === 'rodinha') {
    elipse(c, X, Y - 3, 6, 2, '#1f7a4d');
    elipse(c, X, Y - 4, 6, 2, '#2bb673'); elipse(c, X - 1, Y - 5, 4, 1, '#7ee8a8');
    D(c, X, Y - 7, 2, '#2bb673'); R(c, X - 1, Y - 9, 2, 1, '#7ee8a8');
    R(c, X - 1 + (d > 0 ? 1 : -1), Y - 8, 3, 2, '#1b1530'); R(c, X + (d > 0 ? 1 : -1), Y - 8, 1, 1, pisca(t, 0.6) || Math.floor(t * 4) % 5 ? '#8fe6ff' : '#1b1530');
    R(c, X, Y - 12, 1, 3, '#6b6f86'); R(c, X, Y - 13, 1, 1, pisca(t, 2) ? '#4ed37a' : '#1f7a4d');
    const g = Math.floor(t * 12) % 2;
    R(c, X - 7 + g, Y - 1, 2, 1, '#ffc83d'); R(c, X + 5 - g, Y - 1, 2, 1, '#ffc83d');
    if (o.trabalhando) A(c, 0.35, () => R(c, X - d * 10, Y - 1, 5, 1, '#d6a07a'));
  } else {   // 'tatu' (padrão): robô de carga amarelo em esteira
    R(c, X - 6, Y - 4, 12, 4, '#2a2140'); R(c, X - 6, Y - 4, 12, 1, '#4a4d60');
    for (let w = 0; w < 3; w++) R(c, X - 5 + w * 4, Y - 3, 2, 2, '#6b6f86');
    for (let k = 0; k < 6; k++) R(c, X - 6 + ((k * 2 + (anda ? Math.floor(t * 12) : 0)) % 12), Y - 1, 1, 1, '#4a4d60');
    R(c, X - 5, Y - 10, 10, 6, '#c99a1f'); R(c, X - 5, Y - 10, 10, 5, '#ffc83d'); R(c, X - 5, Y - 10, 10, 1, '#fff0a0');
    hachura(c, X - 5, Y - 5, 10, 1);
    R(c, X - 4, Y - 8, 1, 1, '#c99a1f'); R(c, X + 3, Y - 8, 1, 1, '#c99a1f');
    R(c, X - 2 + d, Y - 14, 5, 4, '#9aa0b5'); R(c, X - 2 + d, Y - 14, 5, 1, '#c9ced9');
    visor(X - 1 + d + (d > 0 ? 1 : -1), Y - 13, 3);
    R(c, X - d * 3, Y - 17, 1, 3, '#6b6f86'); R(c, X - d * 3, Y - 18, 1, 1, pisca(t, 2) ? '#e04f5f' : '#7a2a2a');
    R(c, X + d * 5, Y - 8, d * 2, 1, '#6b6f86'); R(c, X + d * 7, Y - 9, d * 1, 3, '#9aa0b5');
    if (o.carregado) {
      const bx = X - d * 3;
      R(c, bx - 3, Y - 15, 6, 5, '#a0613f'); R(c, bx - 3, Y - 15, 6, 1, '#c98a5c'); R(c, bx, Y - 15, 1, 5, '#6b4a2e');
    }
    if (o.solda) {
      linha(c, X + d * 5, Y - 9, X + d * 7, Y - 13, '#6b6f86');
      if (Math.floor(t * 12) % 2) { R(c, X + d * 8, Y - 14, 2, 2, '#ffffff'); R(c, X + d * 10, Y - 16, 1, 1, '#ffe58a'); R(c, X + d * 9, Y - 12, 1, 1, '#ffc83d'); }
    }
  }
  c.globalAlpha = a0;
}

// ------------------------------------------------------------------ bandeira da praça: a Terra e as iniciais OMZ, ao vento
const LETRAS = {
  O: ['111', '101', '101', '101', '111'],
  M: ['101', '111', '111', '101', '101'],
  Z: ['111', '001', '010', '100', '111'],
};
const BW = 24, BH = 11;
let PANO = null;   // cores do pano (montadas uma vez)
function panoDaBandeira() {
  if (PANO) return PANO;
  const m = [];
  for (let y = 0; y < BH; y++) { m.push([]); for (let x = 0; x < BW; x++) m[y].push(y === BH - 1 ? '#14245e' : '#1c2f78'); }
  // a Terra: oceano, continentes, nuvem e o brilho
  const cx = 5, cy = 5, r = 4;
  for (let y = 0; y < BH; y++) for (let x = 0; x < 11; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= r + 0.3) m[y][x] = d > r - 0.7 ? '#2c63d8' : '#3f8efc';
  }
  for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4], [4, 5], [6, 6], [7, 6], [6, 7], [5, 7], [7, 3], [3, 7]]) m[y][x] = '#4ed37a';
  for (const [x, y] of [[4, 2], [5, 2], [7, 5], [8, 5]]) m[y][x] = '#eef0f8';
  m[3][3] = '#7ee8a8';
  // OMZ em dourado
  ['O', 'M', 'Z'].forEach((l, i) => LETRAS[l].forEach((linha, y) => [...linha].forEach((b, x) => { if (b === '1') m[3 + y][11 + i * 4 + x] = '#ffd84a'; })));
  PANO = m;
  return m;
}
/** Mastro com a bandeira da colônia no alto da praça `p` (em casas), tremulando ao vento. */
function desenharBandeiraDaPraca(c, p, t) {
  const mx = Math.round((p.x + p.w / 2) * CASA), base = Math.round(p.y * CASA + 36);   // dentro da praça, abaixo da placa com o nome
  sombra(c, mx + 2, base + 2, 5);
  D(c, mx, base, 3, '#4a4d60', 0.6); D(c, mx, base - 1, 2, '#6b6f86', 0.6);
  const topo = base - 30;
  R(c, mx - 1, topo, 2, base - topo, '#9aa0b5'); R(c, mx - 1, topo, 1, base - topo, '#eef0f8');
  D(c, mx, topo - 1, 1, '#ffc83d');
  // poeira levada pelo vento
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.35 + i * 0.27) % 1;
    A(c, 0.5 * Math.sin(k * Math.PI), () => R(c, mx - 20 + k * 50, topo + 6 + i * 6 + Math.sin(t * 2 + i) * 2, 2, 1, '#f6d7a7'));
  }
  // o pano ondula: cada coluna sobe e desce, mais solta na ponta, e as dobras ficam mais escuras
  const m = panoDaBandeira(), fx = mx + 1, fy = topo + 1;
  for (let x = 0; x < BW; x++) {
    const solto = Math.min(1, (x + 3) / BW), fase = t * 4 - x * 0.24 + Math.sin(t * 1.3) * 0.6;
    const dy = Math.round(Math.sin(fase) * 1.4 * solto), dobra = Math.cos(fase) * solto;
    for (let y = 0; y < BH; y++) R(c, fx + x, fy + y + dy, 1, 1, m[y][x]);
    if (dobra < -0.55) A(c, 0.16, () => R(c, fx + x, fy + dy, 1, BH, '#000000'));
    else if (dobra > 0.75) A(c, 0.12, () => R(c, fx + x, fy + dy, 1, BH, '#ffffff'));
  }
}

/** Torre de vigia (votação 'torre-vigia' do ep. 15 = SIM; erguida no ep. 16): canto noroeste da borda da colônia,
 * depois da curva do primeiro anel. Em casas. Treliça com cabine de vidro; vigia embaixo (sondas no chão, ondas de
 * sonar), em cima (radar do céu girando) e em volta (4 câmeras com os cones girando, 360°). */
const TORRE_VIGIA = { x: -12, y: -25, desde: 16 };
function desenharTorreVigia(c, t) {
  const mx = TORRE_VIGIA.x * CASA + 8, base = TORRE_VIGIA.y * CASA + 14, alt = 34, topo = base - alt;
  // em volta: os 4 cones das câmeras girando juntos, bem fraquinhos no chão
  for (let j = 0; j < 4; j++) {
    const a = t * 0.8 + j * Math.PI / 2;
    A(c, 0.07, () => { c.fillStyle = j % 2 ? '#ffc83d' : '#8fe6ff'; c.beginPath(); c.moveTo(mx, base); c.arc(mx, base, 70, a - 0.4, a + 0.4); c.closePath(); c.fill(); });
  }
  // embaixo: as ondas do sonar saindo das sondas
  for (let r = 0; r < 2; r++) { const q = (t * 0.5 + r / 2) % 1; A(c, 0.35 * (1 - q), () => { c.strokeStyle = '#3fd0c9'; c.lineWidth = 1; c.beginPath(); c.ellipse(mx, base, 6 + q * 26, 2 + q * 9, 0, 0, Math.PI * 2); c.stroke(); }); }
  sombra(c, mx + 4, base + 1, 10);
  // a treliça afinando para cima
  for (let y = 0; y <= alt; y++) { const w = Math.round(10 - (y / alt) * 6); R(c, mx - w / 2, base - y, 1, 1, '#9aa0b5'); R(c, mx + w / 2 - 1, base - y, 1, 1, '#9aa0b5'); if (y % 6 === 0) R(c, mx - w / 2, base - y, w, 1, '#6b6f86'); else { const f = (y % 6) / 6; R(c, mx - w / 2 + Math.round(f * (w - 1)), base - y, 1, 1, '#6b6f86'); } }
  R(c, mx - 7, base - 1, 14, 2, '#4a4466');
  // a cabine de vidro com sacada
  R(c, mx - 6, topo - 6, 12, 6, '#3a2f63'); R(c, mx - 5, topo - 5, 10, 3, '#8fe6ff'); R(c, mx - 4, topo - 5, 2, 3, '#ffffff');
  R(c, mx - 8, topo, 16, 1, '#4a4466');
  for (const s of [-1, 1]) R(c, mx + s * 8 - 1, topo - 3, 2, 2, '#2a2140');   // câmeras dos lados
  // a sirene e o radar do céu girando por cima
  const pisca = Math.floor(t * 3) % 2 === 0;
  R(c, mx - 1, topo - 8, 2, 2, pisca ? '#ff4d4d' : '#a83d22');
  if (pisca) A(c, 0.3, () => D(c, mx, topo - 7, 4, '#ff4d4d', 1));
  const rw = Math.max(1, Math.round(Math.abs(Math.cos(t * 2.4)) * 5));
  R(c, mx, topo - 11, 1, 3, '#6b6f86'); R(c, mx - rw, topo - 12, rw * 2 + 1, 1, '#e4e6f0'); R(c, mx - rw + 1, topo - 13, Math.max(1, rw * 2 - 1), 1, '#c9ced9');
}

// ================================================================== ARTE 2,5D (marco dos 50 colonos, dono 11/12/2026)
// Luz do sol vindo do alto à esquerda: tudo tem volume (lado claro / lado na sombra) e sombra projetada para a
// direita-baixo. Cada peça é pintada pixel a pixel UMA vez num canvas guardado (cache) e depois só copiada:
// o mapa do site e o vídeo têm centenas de casas e colonos por quadro.
const GRAFICO_25D_DESDE = 19;   // episódio da "reforma da colônia": a partir dele o vídeo usa a arte nova
const LUZ = (() => { const v = [-0.55, -0.62, 0.56], n = Math.hypot(...v); return v.map((x) => x / n); })();
const cache25 = new Map();
function novoCanvas(w, h) {
  const k = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h);
  k.width = w; k.height = h; return k;
}
function rgb(hex) { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function tom(hex, k, brilho = 0) {   // cor com luz k (0 = escuro, 1 = cor cheia, >1 = clareia) e brilho especular
  const [r, g, b] = rgb(hex);
  const f = (v) => Math.round(Math.max(0, Math.min(255, v * k + (255 - v * k) * brilho)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function luzDe(nx, ny, nz) {
  const d = Math.max(0, nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]);
  const esp = Math.pow(Math.max(0, 2 * d * nz - LUZ[2]), 18);   // reflexo do sol no topo
  return { k: 0.42 + 0.7 * d, esp: Math.min(0.85, esp) };
}
function emCache(chave, w, h, pintar) {
  let k = cache25.get(chave);
  if (!k) { k = novoCanvas(w, h); pintar(k.getContext('2d')); cache25.set(chave, k); }
  return k;
}
function px(c, x, y, cor) { c.fillStyle = cor; c.fillRect(x, y, 1, 1); }
/** Cúpula (meia esfera achatada) com luz por pixel. cx, base = centro da base; r = raio; ach = achatamento vertical. */
function cupula25(c, cx, base, r, ach, cor, vidro = false) {
  for (let y = -Math.ceil(r * ach); y <= 0; y++) for (let x = -r; x <= r; x++) {
    const nx = (x + 0.5) / r, ny = (y + 0.5) / (r * ach);
    const q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q), l = luzDe(nx, ny * 0.8, nz);
    px(c, cx + x, base + y, vidro ? tom(cor, 0.55 + 0.6 * l.k, l.esp * 0.9) : tom(cor, l.k, l.esp));
  }
}
/** Parede de cilindro (frente) com luz pela curvatura: de x0 a x1, do topo y0 até y1 (embaixo é arredondado). */
function parede25(c, x0, x1, y0, y1, cor, curva = 2) {
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
  for (let x = x0; x <= x1; x++) {
    const nx = (x + 0.5 - cx) / rx, nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    const fundo = y1 + Math.round(curva * nz);
    const l = luzDe(nx, 0.15, nz);
    for (let y = y0; y <= fundo; y++) px(c, x, y, tom(cor, l.k * (y === fundo ? 0.8 : 1)));
  }
}
/** Sombra projetada no chão (elipse esticada para a direita-baixo, longe do sol). */
function sombra25(c, cx, cy, rx, ry, forca = 0.3) {
  c.fillStyle = `rgba(48,14,10,${forca * SOL_A})`;
  if (ry <= 1) { c.fillRect(Math.round(cx - rx + 1 + rx * 0.35 * (SOL_DX - 1)), Math.round(cy - 1), Math.round(2 * rx * (0.8 + 0.25 * Math.abs(SOL_DX))), 2); return; }   // boneco: 1 retângulo, leve
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) * (dy / ry))));
    c.fillRect(Math.round(cx - w + dy * 0.6 * SOL_DX + rx * 0.35 * SOL_DX), Math.round(cy + dy), 2 * w + 1, 1);
  }
}

// ------------------------------------------------------------------ colono de traje espacial
/** O boneco 12x12 do seed (pele, cor da roupa, cor da calça) vestido de astronauta: capacete com visor (o rosto
 * aparece atrás do vidro), traje branco com a cor da pessoa no peito e nas faixas, mochila de oxigênio e botas.
 * `lid` (liderança ou traje da loja) pinta as faixas e o peito com a cor do cargo. */
function vestirAstronauta(m, lid, luxo = false) {
  const pele = m[3][5] || '#f2c9a0', roupa = (lid && ((lid.traje && lid.traje.corpo) || lid.cor)) || m[7][4] || '#3f8efc';
  const calca = (lid && lid.traje && lid.traje.calca) || m[9][4] || roupa;
  // luxo = comprou o Traje Espacial na loja: visor dourado espelhado e frisos de ouro (destaque só de quem comprou)
  // TRAJE BÁSICO (todo mundo, dono 11/12): branco igual para todos; só as cores do cadastro mudam (peito, anel, joelhos).
  // TRAJE COMPRADO (loja de moedas, liderança ou Traje Espacial da loja paga): o traje INTEIRO muda de cor, o visor
  // e os frisos também, e vêm acessórios — tem que dar para reconhecer de longe que a pessoa comprou.
  const tr = (lid && lid.traje) || {}, comprado = !!(lid && (tr.corpo || lid.cor));
  const corpo = tr.corpo || (comprado ? lid.cor : null);
  const C = '#1b1530';
  const B = luxo && !corpo ? '#3a3550' : corpo ? tom(corpo, 1.05) : '#eef0f7';
  const Bs = luxo && !corpo ? '#26223a' : corpo ? tom(corpo, 0.72) : '#b9bdd2';
  const friso = luxo ? '#ffd85a' : tr.detalhe || null;
  const V = luxo ? '#b07d10' : comprado ? tom(tr.detalhe || lid.cor || '#3fd0c9', 0.45) : '#1d2c5c';
  const Vs = luxo ? '#e0a920' : comprado ? tom(tr.detalhe || lid.cor || '#3fd0c9', 0.75) : '#2c4a8a';
  const BR = luxo ? '#fff3c0' : comprado ? '#ffffff' : '#9fd8ff';
  const g = Array.from({ length: 12 }, () => Array(12).fill(null));
  const linha = (y, x0, x1, cor, sombra) => { for (let x = x0; x <= x1; x++) g[y][x] = x >= 7 && sombra ? sombra : cor; };
  linha(0, 4, 7, B, Bs); linha(1, 3, 8, B, Bs);
  for (let y = 2; y <= 4; y++) { g[y][2] = B; g[y][9] = Bs; linha(y, 3, 8, V, Vs); }
  // SIMPLES DE PROPÓSITO (dono 11/12): a colônia vai crescer muito, o boneco do mapa tem poucos detalhes.
  // Visor liso com um reflexo (sem rosto), anel e peito na cor da pessoa, mochila, cinto e botas. Nada mais.
  void C;
  g[3][5] = pele; g[3][6] = tom(pele, 0.82);                                    // rosto: só um toque de pele atrás do vidro
  g[2][3] = BR; g[2][4] = BR;                                                   // reflexo no vidro
  linha(5, 3, 8, roupa, tom(roupa, 0.7));                                       // anel do capacete na cor da pessoa
  g[6][1] = g[7][1] = '#6b6f86';                                               // mochila de oxigênio
  linha(6, 2, 9, B, Bs); linha(7, 2, 9, B, Bs);
  g[6][5] = g[6][6] = g[7][5] = g[7][6] = roupa;                                // peito na cor da pessoa
  linha(8, 3, 8, '#6b6f86', '#565a70');                                         // cinto
  g[8][2] = tom(roupa, 0.85); g[8][9] = tom(roupa, 0.65);                       // luvas na cor da pessoa (marcam os braços)
  g[0][4] = tom(B, 0.92); g[1][3] = tom(B, 0.9);                                // capacete arredondado
  for (const y of [9, 10]) { g[y][3] = B; g[y][4] = B; g[y][7] = Bs; g[y][8] = Bs; }
  g[9][4] = calca; g[9][7] = tom(calca, 0.75);                                  // joelheiras: a 2ª cor do cadastro
  g[11][3] = g[11][4] = g[11][7] = g[11][8] = '#3b3f55';                        // botas
  if (friso) {   // frisos do traje comprado: ombros, cinto e botas na cor do detalhe
    g[6][2] = friso; g[6][9] = tom(friso, 0.75); linha(8, 3, 8, friso, tom(friso, 0.75));
    g[11][3] = g[11][4] = tom(friso, 0.6); g[11][7] = g[11][8] = tom(friso, 0.45);
  }
  if (luxo) {   // Traje Espacial (loja paga): visor dourado espelhado, mochila-jato e luzes nas botas
    g[3][5] = '#ffd85a'; g[3][6] = '#e0a920'; g[4][5] = '#e0a920'; g[4][6] = '#b07d10'; linha(5, 3, 8, '#ffd85a', '#e0a920');
    g[6][0] = '#ffd85a'; g[7][0] = '#e0a920'; g[8][0] = '#ff9a3a'; g[8][1] = '#ffd85a';
    g[10][3] = '#3fd0c9'; g[10][8] = '#3fd0c9';
  }
  if (lid && lid.id && /especial/.test(lid.id)) {   // ✨ especiais da loja de moedas: luzes no capacete e no peito
    g[0][5] = '#ffffff'; g[7][5] = '#ffffff'; g[10][3] = tom(lid.cor || '#ffd84a', 1.2); g[10][8] = tom(lid.cor || '#ffd84a', 1.2);
  }
  const ac = (lid && lid.acessorios) || [];
  const cor = (lid && lid.cor) || '#ffd84a';
  if (ac.includes('coroa')) { g[0][4] = g[0][6] = '#ffd84a'; g[0][5] = '#e04f5f'; }
  if (ac.includes('antena')) { g[0][8] = '#ff4d4d'; g[1][9] = '#9aa0b5'; }
  if (ac.includes('folha')) { g[0][7] = '#4ed37a'; g[0][8] = '#2bb673'; }
  if (ac.includes('estrela')) g[6][4] = '#ffd84a';
  if (ac.includes('cruz')) { g[1][5] = '#e04f5f'; g[1][6] = '#e04f5f'; }
  if (ac.includes('capa')) for (let y = 6; y <= 10; y++) { g[y][1] = cor; g[y][10] = tom(cor, 0.7); }
  if (ac.includes('capacete')) { g[0][4] = cor; g[0][5] = cor; g[0][6] = tom(cor, 0.8); g[0][7] = tom(cor, 0.7); }   // crista no capacete
  if (ac.includes('boina')) { g[1][4] = cor; g[1][5] = cor; g[1][6] = cor; }
  if (ac.includes('mochila')) { g[6][1] = tom(cor, 0.8); g[7][1] = tom(cor, 0.6); g[8][1] = '#6b6f86'; }
  if (ac.includes('oculos')) { linha(2, 3, 8, tom(cor, 0.9), tom(cor, 0.7)); }   // faixa de proteção no visor
  // ---- trajes com referência a gêneros de jogo (loja de moedas, "especial"): estilo do gênero, nunca cópia de personagem
  if (ac.includes('pluma')) { g[0][5] = '#e04f5f'; g[0][6] = '#ff6b6b'; g[0][7] = '#c0392b'; g[1][8] = '#e04f5f'; }        // RPG: pluma no elmo
  if (ac.includes('escudo')) { for (let y = 6; y <= 9; y++) { g[y][10] = y === 6 || y === 9 ? '#8d92ad' : '#c9cde0'; g[y][11] = '#6b6f86'; } g[7][10] = '#e04f5f'; }
  if (ac.includes('viseira')) { linha(3, 3, 8, '#1b1530', '#1b1530'); g[3][4] = '#ff4d4d'; g[3][7] = '#ff4d4d'; }          // elmo fechado, olhos acesos
  if (ac.includes('lenco')) { g[5][9] = '#e04f5f'; g[5][10] = '#ff6b6b'; g[6][11] = '#e04f5f'; g[4][10] = '#c0392b'; }    // ninja: lenço ao vento
  if (ac.includes('neon')) { g[6][3] = g[7][3] = '#3fd0c9'; g[6][8] = g[7][8] = '#2aa59f'; g[9][3] = g[10][4] = '#3fd0c9'; g[9][8] = g[10][7] = '#2aa59f'; }
  if (ac.includes('ombreiras')) { g[5][1] = g[5][2] = tom(cor, 1.1); g[6][0] = g[6][1] = tom(cor, 0.9); g[5][9] = g[5][10] = tom(cor, 0.8); g[6][10] = g[6][11] = tom(cor, 0.65); }   // mecha
  if (ac.includes('antena-dupla')) { g[0][3] = '#9aa0b5'; g[0][8] = '#9aa0b5'; g[0][2] = '#ffd84a'; g[0][9] = '#ffd84a'; }
  if (ac.includes('cronometro')) { g[6][5] = '#ffffff'; g[6][6] = '#e8ebf5'; g[7][5] = '#1b1530'; g[7][6] = '#ffd84a'; }    // speedrun: relógio no peito
  if (ac.includes('raio')) { g[6][4] = '#ffd84a'; g[7][5] = '#ffd84a'; g[8][4] = '#ffd84a'; }
  if (ac.includes('tenis')) { g[11][3] = g[11][4] = '#e04f5f'; g[11][7] = g[11][8] = '#c0392b'; g[11][2] = '#ffffff'; g[11][9] = '#e8ebf5'; }
  if (ac.includes('chapeu-mago')) { g[0][5] = '#6a3fb5'; g[0][6] = '#4a2a85'; g[1][4] = g[1][5] = '#6a3fb5'; g[1][6] = g[1][7] = '#4a2a85'; g[0][4] = '#ffd84a'; }   // RPG: mago
  if (ac.includes('estrelas')) { g[7][3] = '#ffd84a'; g[9][8] = '#ffd84a'; g[6][7] = '#fff3c0'; }
  // ---- referências a jogos (piscadela nas cores e num detalhe, sem copiar personagem)
  if (ac.includes('blocos')) {   // Minecraft: capacete com tampo de grama em blocos, traje cor de terra
    for (let x = 3; x <= 8; x++) { g[0][x] = x % 2 ? '#5fb84a' : '#4a9a38'; g[1][x] = x % 3 ? '#79c05a' : '#5fb84a'; }
    g[7][3] = '#7a5230'; g[9][8] = '#6b4628'; g[6][7] = '#8b5e38';
  }
  if (ac.includes('visor-largo')) {   // Among Us: visor largo azul-claro com reflexo
    for (let y = 2; y <= 4; y++) linha(y, 3, 8, '#8fd3ff', '#5fb4e6');
    g[2][4] = '#ffffff'; g[2][5] = '#ffffff'; g[3][4] = '#d8f2ff';
  }
  if (ac.includes('chamas')) {   // Free Fire: chamas subindo das botas e no peito
    g[10][3] = '#ff7a2f'; g[10][4] = '#ffd84a'; g[10][7] = '#ff7a2f'; g[10][8] = '#ffd84a'; g[7][5] = '#ff7a2f'; g[6][5] = '#ffd84a';
  }
  if (ac.includes('tempestade')) {   // Fortnite: redemoinho roxo da tempestade e picareta nas costas
    g[6][3] = '#c792ff'; g[7][4] = '#9b59b6'; g[8][5] = '#c792ff'; g[6][7] = '#e0c8ff';
    g[4][10] = '#8d92ad'; g[5][10] = '#8d92ad'; g[4][11] = '#c9cde0'; g[3][10] = '#c9cde0';
  }
  if (ac.includes('meia-bola')) {   // Pokémon: capacete metade vermelho, metade branco, faixa e botão no meio
    for (let x = 4; x <= 7; x++) g[0][x] = x < 6 ? '#e04f5f' : '#b83a48';
    for (let x = 3; x <= 8; x++) g[1][x] = '#1b1530';
    g[1][5] = '#ffffff'; g[1][6] = '#ffffff';
  }
  // contorno escuro em volta do boneco: fica "bonitinho" e se destaca do chão vermelho (de graça: o sprite é guardado)
  const O = '#2a1a2e', cheio = (y, x) => y >= 0 && y < 12 && x >= 0 && x < 12 && !!g[y][x] && g[y][x] !== O;
  const borda = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++)
    if (!g[y][x] && (cheio(y, x - 1) || cheio(y, x + 1) || cheio(y - 1, x) || (cheio(y + 1, x) && y < 11))) borda.push([y, x]);
  for (const [y, x] of borda) g[y][x] = O;
  return g;
}

// ------------------------------------------------------------------ cápsulas e casinhas em 2,5D
/** Casinha de quem acabou de chegar (1 casa = 16 px): cúpula sobre um anel de parede, porta de frente, janela que
 * acende à noite (luz) e a faixa na cor do telhado do dono. melhorias: vaso, antena, placa solar, lanterna, cerca. */
function casinha25(c, x, y, cor, luz, melhorias = 0) {
  sombra25(c, x + 8, y + 13, 7, 2);
  c.drawImage(emCache(`casa|${cor}|${luz ? 1 : 0}|${Math.min(5, melhorias)}`, 18, 20, (k) => {
    const X = 1, Y = 4;   // canto da casa dentro do canvas (antena sobe acima)
    parede25(k, X + 1, X + 13, Y + 8, Y + 10, '#d9dceb', 1);
    for (let i = X + 1; i <= X + 13; i++) px(k, i, Y + 8, tom(cor, i < X + 8 ? 1.05 : 0.75));
    cupula25(k, X + 7, Y + 8, 6, 1, '#f2f3f8');
    px(k, X + 6, Y + 9, '#2b2350'); px(k, X + 7, Y + 9, '#2b2350'); px(k, X + 8, Y + 9, '#3a2f63');
    px(k, X + 6, Y + 10, '#2b2350'); px(k, X + 7, Y + 10, '#2b2350'); px(k, X + 8, Y + 10, '#3a2f63');
    px(k, X + 6, Y + 11, '#2b2350'); px(k, X + 7, Y + 11, '#2b2350'); px(k, X + 8, Y + 11, '#3a2f63');
    px(k, X + 8, Y + 10, '#ffd85a');                                    // maçaneta
    const jan = luz ? '#ffe58a' : '#2b2350';
    px(k, X + 3, Y + 4, jan); px(k, X + 4, Y + 4, jan); px(k, X + 3, Y + 5, luz ? '#ffd04a' : '#3a2f63'); px(k, X + 4, Y + 5, luz ? '#ffd04a' : '#3a2f63');
    if (melhorias >= 1) { px(k, X + 12, Y + 11, '#a0613f'); px(k, X + 13, Y + 11, '#7a4528'); px(k, X + 12, Y + 10, '#4ed37a'); px(k, X + 13, Y + 9, '#2bb673'); }
    if (melhorias >= 2) { for (let i = 0; i < 4; i++) px(k, X + 10, Y - 1 + i, '#9aa0b5'); px(k, X + 10, Y - 2, '#e2603b'); }
    if (melhorias >= 3) { px(k, X + 1, Y + 1, '#8fb0ff'); px(k, X + 2, Y + 1, '#3a5fb8'); px(k, X + 3, Y + 1, '#3a5fb8'); px(k, X + 2, Y + 2, '#2c4a8a'); px(k, X + 3, Y + 2, '#2c4a8a'); }
    if (melhorias >= 4) { px(k, X, Y + 10, '#ffe58a'); px(k, X, Y + 11, '#6b6f86'); }
    if (melhorias >= 5) for (let i = 0; i < 16; i += 3) { px(k, i, Y + 13, '#8a6a52'); px(k, i, Y + 12, '#a07c60'); }
  }), x - 1, y - 4);
}

/** Cápsula comprada (1x1): clássica, estufa, observatório ou dupla, com volume e sombra. */
function capsula25(c, x, y, variante, cor, luz, t = 0) {
  sombra25(c, x + 8, y + 13, 8, 2.5);
  capsulaSemSombra(c, x, y, variante, cor, luz);
}
function pintarCapsula(k, variante, cor, luz) {
    const X = 2, Y = 5, jan = luz ? '#ffe58a' : '#2b2350';
    if (variante === 'estufa') {
      parede25(k, X, X + 14, Y + 9, Y + 11, '#8c90a8', 1);
      for (let i = X; i <= X + 14; i++) px(k, i, Y + 9, tom(cor, i < X + 7 ? 1 : 0.75));
      cupula25(k, X + 7, Y + 9, 7, 1, '#7fd6f2', true);
      for (const [a, b, r, q] of [[3, 7, 2, '#2bb673'], [10, 7, 2, '#2bb673'], [7, 4, 2, '#5fd38a'], [6, 8, 1, '#3d9a5c']])
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) px(k, X + a + dx, Y + b + dy, tom(q, dx + dy < 0 ? 1.1 : 0.8));
      px(k, X + 9, Y + 4, '#ff7f50'); px(k, X + 4, Y + 6, '#ffd85a');
      px(k, X + 4, Y + 3, '#ffffff'); px(k, X + 5, Y + 3, '#ffffff'); px(k, X + 3, Y + 4, '#e8fbff');
      for (let j = 0; j < 3; j++) { px(k, X + 6, Y + 10 + j, '#2b2350'); px(k, X + 7, Y + 10 + j, '#2b2350'); px(k, X + 8, Y + 10 + j, '#3a2f63'); }
    } else if (variante === 'observatorio') {
      parede25(k, X, X + 14, Y + 7, Y + 11, '#7a7f98', 1);
      for (let i = X; i <= X + 14; i++) px(k, i, Y + 7, tom(cor, i < X + 7 ? 1 : 0.75));
      cupula25(k, X + 7, Y + 7, 7, 0.95, '#5a5f84');
      for (let j = 0; j < 7; j++) { px(k, X + 6, Y + j, '#161827'); px(k, X + 7, Y + j, '#22253a'); }
      for (let i = 0; i < 5; i++) { px(k, X + 7 + i, Y + 4 - i, '#c9cde0'); px(k, X + 8 + i, Y + 4 - i, '#8d92ad'); }
      px(k, X + 13, Y - 2, '#ffe58a');
      px(k, X + 2, Y + 9, jan); px(k, X + 3, Y + 9, jan); px(k, X + 12, Y + 9, jan);
      for (let j = 0; j < 3; j++) { px(k, X + 6, Y + 9 + j, '#22253a'); px(k, X + 7, Y + 9 + j, '#22253a'); px(k, X + 8, Y + 9 + j, '#2e3150'); }
    } else if (variante === 'dupla') {
      parede25(k, X + 3, X + 11, Y + 8, Y + 10, '#b9bccc', 1);           // túnel
      parede25(k, X, X + 7, Y + 8, Y + 11, '#d9dceb', 1); cupula25(k, X + 4, Y + 8, 4, 1, '#eef0f7');
      parede25(k, X + 8, X + 15, Y + 7, Y + 10, '#d9dceb', 1); cupula25(k, X + 12, Y + 7, 4, 1, '#eef0f7');
      for (let i = X; i <= X + 7; i++) px(k, i, Y + 8, tom(cor, 1)); for (let i = X + 8; i <= X + 15; i++) px(k, i, Y + 7, tom(cor, 0.8));
      for (let j = 0; j < 3; j++) { px(k, X + 3, Y + 9 + j, '#2b2350'); px(k, X + 4, Y + 9 + j, '#3a2f63'); }
      px(k, X + 11, Y + 4, jan); px(k, X + 12, Y + 4, jan); px(k, X + 2, Y + 5, jan);
      for (let i = 0; i < 4; i++) px(k, X + 14, Y - 1 + i, '#9a9db0'); px(k, X + 14, Y - 2, '#e04f5f');
    } else {   // clássica
      parede25(k, X, X + 14, Y + 8, Y + 11, '#d9dceb', 1);
      for (let i = X; i <= X + 14; i++) { px(k, i, Y + 8, tom(cor, i < X + 7 ? 1.05 : 0.75)); px(k, i, Y + 9, tom('#ffd85a', i < X + 7 ? 1 : 0.7)); }
      cupula25(k, X + 7, Y + 8, 7, 1, '#f2f3f8');
      for (let j = 0; j < 4; j++) { px(k, X + 6, Y + 9 + j, '#2b2350'); px(k, X + 7, Y + 9 + j, '#2b2350'); px(k, X + 8, Y + 9 + j, '#3a2f63'); }
      px(k, X + 3, Y + 4, jan); px(k, X + 4, Y + 4, jan); px(k, X + 10, Y + 4, jan); px(k, X + 11, Y + 4, tom(jan, 0.8));
      for (let i = 0; i < 4; i++) px(k, X + 7, Y - 3 + i, '#9a9db0'); px(k, X + 7, Y - 4, '#e04f5f');
      for (let i = 0; i < 4; i++) { px(k, X + 13 + i, Y + 11, '#3f5fae'); px(k, X + 13 + i, Y + 10, '#8fb3ff'); }
    }
}

/** Cápsula da Vila das Cápsulas (2x2 casas) sobre o lote calçado. */
function capsulaGrande25(c, x, y, variante, cor, luz, t = 0) {
  // lote: piso de placas com relevo (borda clara em cima/esquerda, escura embaixo/direita)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const a = x + 1 + i * 7.5, b = y + 1 + j * 7.5;
    c.fillStyle = (i + j) % 2 ? '#a95536' : '#b05a3a'; c.fillRect(a, b, 7, 7);
    c.fillStyle = '#c4714c'; c.fillRect(a, b, 7, 1); c.fillRect(a, b, 1, 7);
    c.fillStyle = '#8a4126'; c.fillRect(a, b + 6, 7, 1); c.fillRect(a + 6, b, 1, 7);
  }
  sombra25(c, x + 16, y + 27, 15, 4, 0.32);
  c.save(); c.translate(x + 16, y + 28); c.scale(2, 2);
  capsulaSemSombra(c, -8, -14, variante, cor, luz);
  c.restore();
  const pisca = Math.floor(t * 1.5) % 2;
  if (pisca) { c.fillStyle = '#ff4d4d'; c.fillRect(x + 16, y - 9, 1, 1); }
}
function capsulaSemSombra(c, x, y, variante, cor, luz) {
  c.drawImage(emCache(`cap|${variante}|${cor}|${luz ? 1 : 0}`, 20, 22, (k) => pintarCapsula(k, variante, cor, luz)), x - 2, y - 5);
}

// ------------------------------------------------------------------ chão com relevo
/** Pedra com volume: topo iluminado, lado direito escuro e sombra no chão. tam 1-4. */
function pedra25(c, x, y, tam, sem) {
  const r = 1 + tam, cor = ['#8a4a33', '#7a3d29', '#965238'][Math.floor(hashP(x, y, sem) * 3)];
  sombra25(c, x + 1, y + 1, r + 1, Math.max(1, r * 0.4), 0.28);
  for (let dy = -r; dy <= 0; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = dx / r, ny = dy / r, q = nx * nx + ny * ny * 1.6;
    if (q > 1) continue;
    const l = luzDe(nx, ny, Math.sqrt(Math.max(0, 1 - q)));
    px(c, x + dx, y + dy, tom(cor, l.k * 1.1, l.esp * 0.5));
  }
}
/** Cratera com relevo: borda alta (clara do lado do sol, escura do outro), fundo em sombra do lado de cima-esquerda. */
function cratera25(c, cx, cy, r) {
  const ach = 0.6;
  for (let y = -Math.ceil(r * ach) - 2; y <= Math.ceil(r * ach) + 2; y++) for (let x = -r - 2; x <= r + 2; x++) {
    const d = Math.hypot(x, y / ach);
    if (d > r + 2) continue;
    const ang = Math.atan2(y / ach, x);
    const lado = -(Math.cos(ang) * LUZ[0] + Math.sin(ang) * LUZ[1]);   // 1 = borda virada para o sol
    if (d > r) px(c, cx + x, cy + y, lado > 0 ? tom('#e39a72', 0.9 + 0.25 * lado) : tom('#b4603e', 0.9 + 0.3 * lado));   // aba de fora
    else if (d > r - 1.5) px(c, cx + x, cy + y, lado > 0 ? '#f0b38c' : '#7a3420');                                       // crista
    else {
      const k = d / r;   // fundo: a parede do lado do sol fica na sombra (ela tapa a luz)
      px(c, cx + x, cy + y, tom(lado > 0 ? '#6d2e1c' : '#a24e30', 0.85 + 0.25 * k));
    }
  }
}

/** Volume de esfera por cima de algo já pintado (o módulo de comando): brilho do sol em cima à esquerda e sombra
 * embaixo à direita, só dentro do círculo. */
function volumeEsfera(c, cx, cy, r) {
  if (!ARTE_25D) return;
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  const g = c.createRadialGradient(cx - r * 0.45, cy - r * 0.5, r * 0.1, cx, cy, r * 1.1);
  g.addColorStop(0, 'rgba(255,250,235,0.45)'); g.addColorStop(0.35, 'rgba(255,250,235,0.08)');
  g.addColorStop(0.7, 'rgba(20,8,40,0.05)'); g.addColorStop(1, 'rgba(20,8,40,0.45)');
  c.fillStyle = g; c.fillRect(cx - r, cy - r, 2 * r, 2 * r); c.restore();
}
function arte25Ligada() { return ARTE_25D; }

/** Fundadoras de traje (arte 2,5D): a Comandante Vega de traje laranja de comando com estrela; a Dra. Lia de traje
 * branco com frisos turquesa e a cruz médica no capacete. Canvas 12x12 guardado. */
function spriteFundadora25(id) {
  return emCache(`fund|${id}`, 12, 12, (k) => {
    const base = Array.from({ length: 12 }, () => Array(12).fill(null));
    base[3][5] = id === 'lia' ? '#f2c9a0' : '#e0ac7e';
    const lid = id === 'lia'
      ? { id: 'fund-lia', traje: { corpo: '#f4f6fb', detalhe: '#00b8a9', calca: '#00b8a9' }, acessorios: ['cruz'], cor: '#00b8a9' }
      : { id: 'fund-vega', traje: { corpo: '#e2603b', detalhe: '#ffc83d', calca: '#a83d22' }, acessorios: ['estrela', 'capacete'], cor: '#ffc83d' };
    vestirAstronauta(base, lid).forEach((l, j) => l.forEach((cor, i) => { if (cor) px(k, i, j, cor); }));
  });
}

return { retanguloDoPredio, predioEmObra, PINTORES, desenharPredio, usarArte25, usarSol, solDaHora, detalhesDoModulo, ESPANADOR_TURBO, desenharRobo, desenharBandeiraDaPraca, TORRE_VIGIA, desenharTorreVigia, GRAFICO_25D_DESDE, sombra25, vestirAstronauta, casinha25, capsula25, capsulaGrande25, pedra25, cratera25, volumeEsfera, arte25Ligada, spriteFundadora25 };
})();
