// GERADO por fabrica/sincronizar_predios.py a partir de lib/arte-nova.ts: NÃO edite aqui.
const ARTE = (() => {
/**
 * ARTE NOVA (protótipo, dono 11/12): realista estilizada, 2D com visão superior em 3/4.
 * Nada de pixel art: formas com curvas e sombreado, desenhadas em escala de mundo (1 casa = 16 px) e com a
 * suavização de imagem ligada. Peças paradas (chão, prédios, cápsulas) são pintadas UMA vez por faixa de zoom
 * e guardadas; só o que se mexe (astronautas, robôs, luzes) é desenhado a cada quadro, e de forma barata
 * (cores chapadas em 2 tons, sem degradê por quadro).
 *
 * Luz: o sol vem de cima à esquerda; sombra projetada para baixo à direita, sempre a mesma em tudo.
 * Ancoragem: todo objeto em pé tem o "pé" (base da frente) como ponto de ordenação de profundidade.
 *
 * Usado só com /mundo?arte=nova até o dono aprovar a direção visual.
 */

// ------------------------------------------------------------------ paleta
const PAL = {
  solo: ['#7e3a24', '#93452a', '#a65233', '#b8603c', '#c66f47', '#d4825a'],
  areia: '#d9a074', rocha: '#5b2e1f', rochaLuz: '#a8664a',
  branco: '#e8ebf1', brancoSombra: '#b9c0cd', brancoEsc: '#8e96a6',
  metal: '#9aa3b2', metalEsc: '#5d6575', grafite: '#3a3f4b', grafiteEsc: '#262a33',
  laranja: '#e8742a', amarelo: '#f2c230',
  azul: '#4fb3ff', azulEsc: '#1f4f7a', verde: '#56d68a', vermelho: '#ff5a4f',
  vidro: '#20324a', vidroLuz: '#6fa8d8',
  sombra: 'rgba(40,12,6,0.32)',
};

// ------------------------------------------------------------------ utilidades
const hash2 = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const suave = (t) => t * t * (3 - 2 * t);
function ruido(x, y, s) {   // ruído de valor, contínuo
  const ix = Math.floor(x), iy = Math.floor(y), fx = suave(x - ix), fy = suave(y - iy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function tom(hex, k) {   // k < 1 escurece, k > 1 clareia
  const [r, g, b] = hexRgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const novoCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

/** Faixa de resolução para o zoom atual: peças guardadas em 1x, 2x, 4x ou 6x (nítidas sem gastar memória). */
function faixaDoZoom(zoomTela) { return zoomTela < 0.7 ? 0.5 : zoomTela < 1.4 ? 1 : zoomTela < 2.8 ? 2 : zoomTela < 5 ? 4 : 6; }
/** Mapa afastado (colônia inteira na tela): os astronautas viram figurinhas prontas (4 quadros de caminhada),
 * em vez de montar o esqueleto de cada um a cada quadro. Chamado uma vez por quadro pelo mapa. */
let LONGE = false;
function modoLonge(zoomTela) { LONGE = zoomTela < 1.4; }

const guardados = new Map();   // chave → canvas
let bytesGuardados = 0;
const LIMITE_BYTES = 48 * 1024 * 1024;   // orçamento das peças guardadas (o chão tem o dele)
/** Pinta (uma vez) uma peça em escala `esc` e devolve o canvas. `caixa` = {x, y, w, h} em px do mundo, relativo à âncora. */
function guardado(chave, caixa, esc, pintar) {
  const k = `${chave}@${esc}`;
  let c = guardados.get(k);
  if (c) return c;
  if (bytesGuardados > LIMITE_BYTES) { guardados.clear(); bytesGuardados = 0; }
  c = novoCanvas(caixa.w * esc, caixa.h * esc);
  const x = c.getContext('2d');
  x.scale(esc, esc); x.translate(-caixa.x, -caixa.y);
  pintar(x);
  guardados.set(k, c); bytesGuardados += c.width * c.height * 4;
  return c;
}
function desenharGuardado(c, ax, ay, chave, caixa, esc, pintar) {
  c.drawImage(guardado(chave, caixa, esc, pintar), ax + caixa.x, ay + caixa.y, caixa.w, caixa.h);
}

// formas básicas
function ret(c, x, y, w, h, cor) { c.fillStyle = cor; c.fillRect(x, y, w, h); }
function arred(c, x, y, w, h, r, cor) {
  c.fillStyle = cor; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill();
}
function elipse(c, x, y, rx, ry, cor) { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); c.fill(); }
function linha(c, x1, y1, x2, y2, larg, cor) {
  c.strokeStyle = cor; c.lineWidth = larg; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
/** Sombra projetada (mesma direção para tudo: para baixo à direita). */
function sombraNova(c, x, y, rx, ry, forca = 1) {
  c.fillStyle = `rgba(40,12,6,${0.28 * forca})`;
  c.beginPath(); c.ellipse(x + rx * 0.25, y + ry * 0.2, rx, ry, 0, 0, Math.PI * 2); c.fill();
}

// ================================================================== TERRENO
const DUNAS_Y = -27;
/** Bloco do chão novo (BLOCO casas de lado), pintado em `res` px por px do mundo. Sem repetição: ruído contínuo
 * em 3 escalas + manchas + pedras, crateras e trilhas sorteadas pela posição (sempre iguais no mesmo lugar). */
function blocoTerrenoNovo(bx, by, BLOCO, CASA, res, livre, casa, rua) {
  const lado = BLOCO * CASA, W = Math.round(lado * res);
  const c = novoCanvas(W, W), t = c.getContext('2d');
  const X0 = bx * lado, Y0 = by * lado;
  // 1) solo base: ruído contínuo calculado numa grade de 4 px do mundo (barato) e ampliado com suavização;
  //    depois um grão fino reaproveitado (deslocado por bloco, então não aparece repetição)
  const G = Math.ceil(lado / 4) + 1, base = novoCanvas(G, G), bt = base.getContext('2d');
  const img = bt.createImageData(G, G), d = img.data;
  const cores = PAL.solo.map(hexRgb);
  for (let gy = 0; gy < G; gy++) {
    const wy = Y0 + gy * 4;
    for (let gx = 0; gx < G; gx++) {
      const wx = X0 + gx * 4;
      const g = ruido(wx / 190, wy / 190, 1) * 0.55 + ruido(wx / 52, wy / 52, 2) * 0.3 + ruido(wx / 13, wy / 13, 3) * 0.15;
      let k = Math.max(0, Math.min(0.999, (g - 0.22) * 1.65));
      if (wy / CASA < DUNAS_Y) {   // dunas do norte: ondas de areia com crista clara
        const onda = Math.sin(wx * 0.045 + Math.sin(wy * 0.02) * 2 + wy * 0.11);
        k = Math.max(0, Math.min(0.999, 0.55 + onda * 0.35 + (g - 0.5) * 0.3));
      }
      const fi = k * (cores.length - 1), i0 = Math.floor(fi), f = fi - i0, a = cores[i0], b = cores[Math.min(cores.length - 1, i0 + 1)];
      const o = (gy * G + gx) * 4;
      d[o] = a[0] + (b[0] - a[0]) * f; d[o + 1] = a[1] + (b[1] - a[1]) * f; d[o + 2] = a[2] + (b[2] - a[2]) * f; d[o + 3] = 255;
    }
  }
  bt.putImageData(img, 0, 0);
  t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
  t.drawImage(base, 0, 0, G, G, 0, 0, G * 4 * res, G * 4 * res);
  const gr = graoDoChao();
  t.save(); t.globalAlpha = 0.5; t.fillStyle = t.createPattern(gr, 'repeat');
  t.translate(-Math.floor(hash2(bx, by, 5) * 256), -Math.floor(hash2(bx, by, 6) * 256)); t.fillRect(0, 0, W + 256, W + 256); t.restore();
  t.scale(res, res); t.translate(-X0, -Y0);
  const x0 = bx * BLOCO, y0 = by * BLOCO;
  // 2) ruas: regolito compactado, bordas que somem no solo, cascalho nas margens e as marcas de pneu
  //    (avenidas mais largas, com refletores âmbar no meio; nos cruzamentos, só o chão batido)
  for (let y = y0; y < y0 + BLOCO; y++) for (let x = x0; x < x0 + BLOCO; x++) {
    const tipo = rua(x, y);
    if (!tipo) continue;
    const px = x * CASA, py = y * CASA, av = tipo === 'avenida';
    const n = !!rua(x, y - 1), so = !!rua(x, y + 1), o = !!rua(x - 1, y), l = !!rua(x + 1, y);
    // pavimento de placas de concreto (modelo do dono): meio-fio escuro nas bordas, juntas e poeira por cima
    const gp = t.createLinearGradient(px, py, px + CASA, py + CASA);
    gp.addColorStop(0, av ? '#b3a597' : '#a89a8c'); gp.addColorStop(1, av ? '#a69888' : '#9c8e80');
    t.fillStyle = gp; t.fillRect(px, py, CASA, CASA);
    t.fillStyle = 'rgba(60,50,44,0.35)'; t.fillRect(px + 7.9, py, 0.2, CASA); t.fillRect(px, py + 7.9, CASA, 0.2);
    for (let i = 0; i < 4; i++) elipse(t, px + hash2(x, y, 90 + i) * CASA, py + hash2(y, x, 94 + i) * CASA, 1.5 + hash2(x, i, 98) * 2.5, 0.8 + hash2(i, y, 99), 'rgba(185,95,55,0.16)');
    const meio = (x1, y1, w2, h2, claro) => { t.fillStyle = '#4b4a4c'; t.fillRect(x1, y1, w2, h2); t.fillStyle = claro; t.fillRect(x1 + (w2 > h2 ? 0 : (claro ? 0 : 0)), y1, w2 > h2 ? w2 : 0.3, w2 > h2 ? 0.3 : h2); };
    if (!n) meio(px, py, CASA, 1, 'rgba(255,255,255,0.25)');
    if (!so) meio(px, py + CASA - 1, CASA, 1, 'rgba(255,255,255,0.12)');
    if (!o) meio(px, py, 1, CASA, 'rgba(255,255,255,0.25)');
    if (!l) meio(px + CASA - 1, py, 1, CASA, 'rgba(255,255,255,0.12)');
    const hor = o || l, ver = n || so;
    if (hor && ver) continue;   // cruzamento: só o pavimento
    if (av) {   // faixa central tracejada
      t.fillStyle = 'rgba(242,194,48,0.75)';
      if (hor) { t.fillRect(px + 2, py + 7.6, 5, 0.8); t.fillRect(px + 10, py + 7.6, 5, 0.8); } else { t.fillRect(px + 7.6, py + 2, 0.8, 5); t.fillRect(px + 7.6, py + 10, 0.8, 5); }
    }
    if ((hor ? x : y) % 3 === 0) {   // poste de luz na borda: halo no chão, poste e lâmpada
      const lx = hor ? px + 8 : (!o ? px + 0.6 : px + CASA - 0.6), ly = hor ? (!n ? py + 0.6 : py + CASA - 0.6) : py + 8;
      t.fillStyle = 'rgba(255,205,120,0.16)'; t.beginPath(); t.ellipse(lx, ly + 1, 5, 3, 0, 0, Math.PI * 2); t.fill();
      elipse(t, lx + 0.8, ly + 0.4, 1.2, 0.5, 'rgba(30,10,5,0.35)');
      t.fillStyle = '#34363c'; t.fillRect(lx - 0.3, ly - 4.5, 0.6, 4.8);
      elipse(t, lx, ly - 4.7, 0.9, 0.55, '#fff0c2'); elipse(t, lx, ly - 4.7, 1.8, 1.2, 'rgba(255,220,140,0.3)');
    }
  }
  // 3) pátio de cada casa: cascalho claro
  for (let y = y0 - 1; y < y0 + BLOCO + 1; y++) for (let x = x0 - 1; x < x0 + BLOCO + 1; x++) {
    if (!casa(x, y)) continue;
    arred(t, x * CASA - 1, y * CASA + 1, CASA + 2, CASA, 3, 'rgba(200,140,100,0.55)');
  }
  // 4) crateras, rochas e pedrinhas (fora das ruas e das construções)
  for (let y = y0 - 2; y < y0 + BLOCO + 2; y++) for (let x = x0 - 2; x < x0 + BLOCO + 2; x++) {
    if (!livre(x, y)) continue;
    let perto = false;
    for (let j = -1; j <= 1 && !perto; j++) for (let i = -1; i <= 1 && !perto; i++) perto = !!rua(x + i, y + j);
    if (perto) continue;
    const h = hash2(x, y, 7), cx = x * CASA + 8 + (hash2(x, y, 8) - 0.5) * 8, cy = y * CASA + 8 + (hash2(x, y, 9) - 0.5) * 8;
    if (h < 0.004) rochedoNovo(t, cx, cy, 14 + hash2(x, y, 12) * 18, x * 13 + y * 7);
    else if (h < 0.014) crateraNova(t, cx, cy, 7 + hash2(x, y, 10) * 16);
    else if (h < 0.05) rochaNova(t, cx, cy, 2 + hash2(x, y, 11) * 4, x * 31 + y);
    else if (h < 0.16) for (let k = 0; k < 3; k++)
      rochaNova(t, cx + (hash2(x, y, 20 + k) - 0.5) * 14, cy + (hash2(x, y, 30 + k) - 0.5) * 14, 0.7 + hash2(x, y, 40 + k) * 1.1, x + k);
  }
  return c;
}
let grao = null;
function graoDoChao() {   // 256x256 de grão claro/escuro (feito uma vez)
  if (grao) return grao;
  grao = novoCanvas(256, 256); const k = grao.getContext('2d'), im = k.createImageData(256, 256), d = im.data;
  for (let i = 0; i < 256 * 256; i++) {
    const h = hash2(i % 256, Math.floor(i / 256), 12), o = i * 4;
    if (h < 0.18) { d[o] = 60; d[o + 1] = 20; d[o + 2] = 10; d[o + 3] = 70; }
    else if (h > 0.86) { d[o] = 255; d[o + 1] = 215; d[o + 2] = 175; d[o + 3] = 45; }
  }
  k.putImageData(im, 0, 0); return grao;
}
/** Rochedo (mesa marciana): bloco de rocha em camadas, topo plano iluminado, paredes com estrias e sombra longa. */
function rochedoNovo(c, x, y, r, s) {
  const alt = r * (0.55 + hash2(s, 1, 4) * 0.35), n = 9;
  const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = 0.75 + hash2(s, i, 5) * 0.3; pts.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * 0.5 * q]); }
  c.fillStyle = 'rgba(40,12,6,0.3)'; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a + r * 0.5, b + r * 0.25) : c.moveTo(a + r * 0.5, b + r * 0.25))); c.closePath(); c.fill();
  // paredes: cada aresta da metade de baixo vira uma face vertical, mais escura à direita
  for (let i = 0; i < n; i++) {
    const [a1, b1] = pts[i], [a2, b2] = pts[(i + 1) % n];
    if (b1 + b2 < 2 * y - r * 0.1) continue;
    const luz = 0.75 + 0.35 * Math.cos(Math.atan2(b2 - b1, a2 - a1) + 0.6);
    c.fillStyle = tom('#8a4128', luz); c.beginPath(); c.moveTo(a1, b1 - alt); c.lineTo(a2, b2 - alt); c.lineTo(a2, b2); c.lineTo(a1, b1); c.closePath(); c.fill();
    for (let j = 1; j < 4; j++) { c.strokeStyle = 'rgba(50,18,8,0.3)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(a1, b1 - alt * j / 4); c.lineTo(a2, b2 - alt * j / 4 + hash2(s, i + j, 6)); c.stroke(); }
  }
  c.fillStyle = '#b8664a'; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b - alt) : c.moveTo(a, b - alt))); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,210,170,0.25)'; c.beginPath(); c.ellipse(x - r * 0.2, y - alt - r * 0.12, r * 0.45, r * 0.18, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(50,18,8,0.55)'; c.lineWidth = 0.4; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b - alt) : c.moveTo(a, b - alt))); c.closePath(); c.stroke();
  for (let i = 0; i < 4; i++) rochaNova(c, x + (hash2(s, i, 7) - 0.3) * r * 1.4, y + r * 0.35 + hash2(s, i, 8) * 3, 1 + hash2(s, i, 9) * 1.8, s + i);
}
function rochaNova(c, x, y, r, s) {
  const ry = r * 0.62;
  elipse(c, x + r * 0.45, y + ry * 0.55, r * 1.05, ry * 0.75, 'rgba(40,12,6,0.32)');   // sombra
  c.fillStyle = PAL.rocha; c.beginPath();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, q = 0.78 + hash2(s, i, 3) * 0.3;
    const px = x + Math.cos(a) * r * q, py = y + Math.sin(a) * ry * q - (Math.sin(a) < 0 ? ry * 0.35 : 0);
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
  elipse(c, x - r * 0.22, y - ry * 0.45, r * 0.58, ry * 0.42, PAL.rochaLuz);   // topo iluminado
  elipse(c, x - r * 0.35, y - ry * 0.62, r * 0.22, ry * 0.16, 'rgba(255,220,190,0.35)');
}
function crateraNova(c, x, y, r) {
  const ry = r * 0.62;
  elipse(c, x, y + ry * 0.1, r * 1.22, ry * 1.25, 'rgba(225,160,115,0.35)');   // borda levantada (ejeção)
  elipse(c, x, y, r, ry, '#7a3420');                                              // fundo
  c.save(); c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.clip();
  elipse(c, x + r * 0.28, y + ry * 0.25, r * 0.95, ry * 0.9, '#a14d2e');          // parede de baixo à direita: recebe sol
  elipse(c, x + r * 0.38, y + ry * 0.36, r * 0.7, ry * 0.62, '#8c4128');
  c.restore();
  c.strokeStyle = 'rgba(240,185,140,0.55)'; c.lineWidth = Math.max(0.8, r * 0.08);
  c.beginPath(); c.ellipse(x, y, r, ry, 0, Math.PI * 0.05, Math.PI * 0.95); c.stroke();   // aro de baixo iluminado
  c.strokeStyle = 'rgba(60,20,10,0.35)';
  c.beginPath(); c.ellipse(x, y, r, ry, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();   // aro de cima na sombra
}

// ================================================================== HABITAÇÃO (casinha, 1 casa = 16 px)
/** Módulo habitacional pressurizado. Âncora = canto de cima à esquerda da casa (igual à casinha antiga). */
function habitacaoNova(c, x, y, cor, luz, esc, t) {
  // Módulo habitacional no estilo do modelo do dono (11/12): cilindro branco pressurizado sobre plataforma de
  // concreto escura, saia grafite, faixa laranja e friso na cor do dono, janelas redondas que acendem com gente em
  // casa, cúpula em gomos brancos e laranja com escotilha e antena, eclusa na frente com porta do tamanho de uma
  // pessoa, tanque e painel solar ao lado. Escala: o astronauta (~12 px) passa pela porta.
  const caixa = { x: -4, y: -14, w: 26, h: 34 };
  desenharGuardado(c, x, y, `hab6|${cor}|${luz ? 1 : 0}`, caixa, esc, (k) => {
    // plataforma
    ret(k, 0.5, 15.6, 16, 1.4, 'rgba(30,10,5,0.3)');
    const gp = k.createLinearGradient(0, 13, 0, 16); gp.addColorStop(0, '#5d6068'); gp.addColorStop(1, '#2f3137');
    arred(k, -1.4, 12.4, 18.8, 3.4, 0.8, gp);
    arred(k, -1.4, 7.6, 18.8, 6, 1.2, '#6b6f78'); arred(k, -0.6, 8.3, 17.2, 4.6, 0.8, '#5f636c');
    k.strokeStyle = 'rgba(242,194,48,0.8)'; k.lineWidth = 0.25; k.setLineDash([1, 0.8]); k.strokeRect(-0.2, 8.6, 16.4, 4); k.setLineDash([]);
    k.strokeStyle = 'rgba(18,20,26,0.7)'; k.lineWidth = 0.25; k.beginPath(); k.roundRect ? k.roundRect(-1.4, 7.6, 18.8, 8.2, 1.2) : k.rect(-1.4, 7.6, 18.8, 8.2); k.stroke();
    for (const lx of [-0.6, 16.6]) { elipse(k, lx, 12.6, 1.4, 0.9, 'rgba(255,200,110,0.22)'); ret(k, lx - 0.2, 10.8, 0.4, 1.8, '#3a3d45'); elipse(k, lx, 10.7, 0.4, 0.32, '#ffd98a'); }
    sombraElip(k, 8.5, 12.2, 7.6, 1.8);
    // tanque e painel solar atrás/ao lado
    tanqueV(k, 15.4, 10.6, 1.5, 6.4, '#e8ebf1', PAL.laranja);
    painelSolar(k, -3, 2.4, 5, 3, 1.6);
    // cilindro
    const cx = 7.6, r = 6.4, yb = 11.6, h = 9.6;
    const g = k.createLinearGradient(cx - r, 0, cx + r, 0);
    g.addColorStop(0, '#f6f8fb'); g.addColorStop(0.35, '#e9ecf1'); g.addColorStop(0.75, '#c3c9d4'); g.addColorStop(1, '#8e96a6');
    elipse(k, cx, yb, r, r * 0.34, '#3a3d45');
    k.fillStyle = g; k.fillRect(cx - r, yb - h, 2 * r, h);
    k.save(); k.beginPath(); k.rect(cx - r, yb - h, 2 * r, h); k.ellipse(cx, yb, r, r * 0.34, 0, 0, Math.PI); k.clip();
    ret(k, cx - r, yb - 2.2, 2 * r, 4, '#3a3d45'); ret(k, cx - r, yb - 2.2, 2 * r, 0.3, '#6b6f78');   // saia grafite
    ret(k, cx - r, yb - h + 2.2, 2 * r, 1, PAL.laranja); ret(k, cx - r, yb - h + 3.2, 2 * r, 0.25, '#9a4412');   // faixa laranja
    ret(k, cx - r, yb - 3.2, 2 * r, 0.6, cor);   // friso na cor do dono
    for (const f of [-0.62, -0.22, 0.22, 0.62]) ret(k, cx + f * r, yb - h, 0.2, h - 2.2, 'rgba(56,62,78,0.28)');   // costuras
    k.restore();
    k.strokeStyle = 'rgba(18,20,26,0.75)'; k.lineWidth = 0.32;
    k.beginPath(); k.moveTo(cx - r, yb - h); k.lineTo(cx - r, yb); k.ellipse(cx, yb, r, r * 0.34, 0, Math.PI, 0, true); k.lineTo(cx + r, yb - h); k.stroke();
    // janelas redondas (acendem com gente em casa)
    for (const [wx, wy] of [[cx - 3.9, yb - 5.6], [cx + 4.1, yb - 5.6]]) {
      if (luz) elipse(k, wx, wy, 1.8, 1.6, 'rgba(255,207,122,0.3)');
      elipse(k, wx, wy, 1.05, 1.05, '#4a505e'); elipse(k, wx, wy, 0.8, 0.8, luz ? '#ffcf7a' : '#2a4565');
      elipse(k, wx - 0.25, wy - 0.25, 0.28, 0.22, 'rgba(255,255,255,0.6)');
    }
    // cúpula em gomos
    const top = yb - h, ry = 4.6;
    const gd = k.createRadialGradient(cx - 2.4, top - 3.4, 0.4, cx, top - 1, r * 1.1);
    gd.addColorStop(0, '#ffffff'); gd.addColorStop(0.6, '#dfe3ea'); gd.addColorStop(1, '#9aa2b2');
    k.fillStyle = gd; k.beginPath(); k.ellipse(cx, top, r, ry, 0, Math.PI, Math.PI * 2); k.ellipse(cx, top, r, r * 0.34, 0, 0, Math.PI); k.fill();
    k.save(); k.beginPath(); k.ellipse(cx, top, r, ry, 0, Math.PI, Math.PI * 2); k.closePath(); k.clip();
    gomosCupula(k, cx, top, r, ry, 8, 'rgba(232,116,42,0.88)');
    k.strokeStyle = 'rgba(60,66,82,0.35)'; k.lineWidth = 0.18; k.beginPath(); k.ellipse(cx, top - ry * 0.55, r * 0.82, ry * 0.22, 0, 0, Math.PI * 2); k.stroke();
    k.fillStyle = 'rgba(255,255,255,0.2)'; k.fillRect(cx - r, top - ry, r * 0.7, ry);
    k.restore();
    k.strokeStyle = 'rgba(18,20,26,0.75)'; k.lineWidth = 0.32; k.beginPath(); k.ellipse(cx, top, r, ry, 0, Math.PI, Math.PI * 2); k.stroke();
    elipse(k, cx, top, r, r * 0.12, 'rgba(60,66,82,0.4)');
    elipse(k, cx, top - ry + 0.6, 1.4, 0.6, '#5d6575'); elipse(k, cx, top - ry + 0.45, 0.95, 0.38, '#8e96a6');   // escotilha
    linha(k, cx + 3.4, top - 2.6, cx + 3.4, top - 8.6, 0.3, PAL.metalEsc); elipse(k, cx + 3.4, top - 8.8, 0.42, 0.42, PAL.vermelho);   // antena
    // eclusa na frente com a porta
    const ex = cx - 2.6, ey = yb - 7.4;
    arred(k, ex - 0.4, ey, 6, 8.6, 1.4, '#b4bac7'); arred(k, ex - 0.4, ey, 4.6, 8.4, 1.3, '#dfe3ea');
    ret(k, ex - 0.4, ey + 1.4, 6, 0.6, PAL.laranja);
    arred(k, ex + 0.5, ey + 2.4, 4.2, 6.2, 0.8, '#8e96a6');
    for (let i = 0; i < 4; i++) { ret(k, ex + 0.5, ey + 2.8 + i * 1.5, 0.35, 0.75, PAL.amarelo); ret(k, ex + 4.35, ey + 3.55 + i * 1.5, 0.35, 0.75, PAL.amarelo); }
    const gdoor = k.createLinearGradient(ex + 1, 0, ex + 4.2, 0); gdoor.addColorStop(0, '#5a6172'); gdoor.addColorStop(1, '#3a3f4b');
    arred(k, ex + 0.95, ey + 2.8, 3.3, 5.8, 0.6, gdoor);
    ret(k, ex + 2.55, ey + 3, 0.15, 5.6, 'rgba(15,16,20,0.6)');
    arred(k, ex + 1.5, ey + 3.4, 2.2, 1, 0.3, luz ? 'rgba(255,207,122,0.9)' : 'rgba(110,160,210,0.6)');
    elipse(k, ex + 2.6, ey + 0.7, 0.4, 0.34, cor);   // luz da porta na cor do dono
    k.strokeStyle = 'rgba(18,20,26,0.7)'; k.lineWidth = 0.28; k.beginPath(); k.roundRect ? k.roundRect(ex - 0.4, ey, 6, 8.6, 1.4) : k.rect(ex - 0.4, ey, 6, 8.6); k.stroke();
    ret(k, ex - 0.6, ey + 8.6, 6.4, 0.5, '#c3c9d4');   // degrau
  });
  if (Math.floor(t * 1.3 + x) % 3 === 0) elipse(c, x + 7.6 + 3.4, y + 11.6 - 9.6 - 8.8, 0.6, 0.6, 'rgba(255,90,79,0.9)');
}
function sombraElip(k, x, y, rx, ry) { elipse(k, x + rx * 0.22, y + ry * 0.2, rx, ry, PAL.sombra); }

// ================================================================== CÁPSULA DA VILA (2x2 casas = 32 px)
/** Corpo da cápsula de pouso (desenho em coordenadas de 32 px de largura, centro em x=16), já com a variante no topo. */
function corpoCapsula(k, variante, cor, luz) {
  for (const [px, pe] of [[5, 1], [27, -1], [10, 0.4], [22, -0.4]]) {   // trem de pouso com amortecedor
    linha(k, px + pe * 3, 22, px - pe * 2, 29, 1, '#4a505e'); linha(k, px + pe * 2.2, 23.8, px - pe * 0.6, 27, 0.5, '#c3c9d5'); elipse(k, px - pe * 2, 29.4, 2, 0.8, '#2a2d35'); elipse(k, px - pe * 2, 29.1, 1.6, 0.55, '#6d7484');
  }
  elipse(k, 16, 25, 12.6, 3.5, '#16181d'); elipse(k, 16, 24.4, 12.8, 3.4, '#4b3a33');   // escudo térmico
  const meia = (y) => 6.5 + (y - 2.5) * 5.95 / 20.9;   // meia largura do cone em cada altura
  const cone = () => { k.beginPath(); k.moveTo(16 - meia(23.4), 23.4); k.lineTo(9.5, 2.5); k.lineTo(22.5, 2.5); k.lineTo(16 + meia(23.4), 23.4); k.ellipse(16, 23.4, meia(23.4), 3, 0, 0, Math.PI); k.closePath(); };
  const anel = (y0, h, q) => {   // faixa que acompanha a curva do casco
    const a = meia(y0), b = meia(y0 + h); k.fillStyle = q;
    k.beginPath(); k.moveTo(16 - a, y0); k.quadraticCurveTo(16, y0 + a * 0.44, 16 + a, y0); k.lineTo(16 + b, y0 + h); k.quadraticCurveTo(16, y0 + h + b * 0.44, 16 - b, y0 + h); k.closePath(); k.fill();
  };
  const emenda = (yy) => { const a = meia(yy); k.beginPath(); k.moveTo(16 - a, yy); k.quadraticCurveTo(16, yy + a * 0.44, 16 + a, yy); k.stroke(); };
  cone(); k.fillStyle = grad(k, 4, 0, 28, 0, '#d5dae3', '#ffffff', '#eef1f5', '#c9cfda', '#8a92a3'); k.fill();
  k.save(); cone(); k.clip();
  k.strokeStyle = 'rgba(90,98,115,0.34)'; k.lineWidth = 0.22;
  for (const px of [-0.72, -0.36, 0.36, 0.72]) { k.beginPath(); k.moveTo(16 + px * 6.5, 2.5); k.lineTo(16 + px * 13, 26); k.stroke(); }
  for (const yy of [8.4, 12, 15.6]) emenda(yy);
  anel(4.4, 1.5, PAL.laranja); anel(5.9, 0.25, '#9a4412'); anel(16.2, 0.9, cor);
  anel(18.6, 6.4, '#3d4048');   // ladrilhos térmicos
  k.strokeStyle = 'rgba(150,158,175,0.28)'; k.lineWidth = 0.18; for (const yy of [20, 21.6]) emenda(yy);
  k.save(); k.beginPath(); k.moveTo(0, 18.6); k.quadraticCurveTo(16, 24, 32, 18.6); k.lineTo(32, 30); k.lineTo(0, 30); k.closePath(); k.clip();
  for (let i = -7; i <= 7; i++) { k.beginPath(); k.moveTo(16 + i * 1.6, 18.6); k.lineTo(16 + i * 1.8, 27); k.stroke(); } k.restore();
  ret(k, 0, 15, 32, 12, grad(k, 0, 15, 0, 26, 'rgba(90,50,30,0)', 'rgba(120,62,36,0.42)'));   // poeira subindo da base
  poli(k, [[10.6, 2.5], [11.5, 2.5], [8, 18], [6.6, 18]], 'rgba(255,255,255,0.4)');
  k.restore(); cone(); tracar(k, 0.34);
  for (const s of [-1, 1]) { arred(k, 16 + s * 7.6 - 1.1, 8.4, 2.2, 2.6, 0.5, '#5d6575'); for (const yy of [9.1, 10.3]) elipse(k, 16 + s * 7.6, yy, 0.5, 0.36, '#16181d'); }   // propulsores de manobra
  if (variante === 'estufa') {   // cúpula de vidro com a horta dentro
    elipse(k, 16, 2.8, 8, 2.4, '#4a505e'); elipse(k, 16, 2.4, 7.5, 2.1, '#a6adbb');
    const dom = () => { k.beginPath(); k.ellipse(16, 2.4, 7.2, 8, 0, Math.PI, Math.PI * 2); k.ellipse(16, 2.4, 7.2, 1.9, 0, 0, Math.PI); k.closePath(); };
    k.save(); dom(); k.clip();
    ret(k, 8, -7, 16, 12, grad(k, 0, -6, 0, 4, '#7fb7a0', '#2f6a44')); ret(k, 8, 1.4, 16, 3, '#4a2f1e');
    for (let i = 0; i < 9; i++) {
      const px = 9.6 + i * 1.6, h = 2.4 + ((i * 7) % 4) * 0.8;
      linha(k, px, 2, px, 2 - h, 0.3, '#3f8a3a'); elipse(k, px - 0.5, 1.6 - h * 0.6, 1, 0.6, '#5fb84a'); elipse(k, px + 0.5, 1 - h * 0.9, 0.9, 0.6, '#8ed567'); if (i % 3 === 1) elipse(k, px, 1 - h * 0.4, 0.45, 0.45, '#ff5a3c');
    }
    ret(k, 10, -3.8, 12, 0.35, '#ffb4e6'); ret(k, 8, -4, 16, 8, 'rgba(255,150,220,0.16)'); ret(k, 8, -7, 16, 12, 'rgba(210,245,255,0.2)'); k.restore();
    k.strokeStyle = 'rgba(240,246,252,0.9)'; k.lineWidth = 0.34; dom(); k.stroke(); k.lineWidth = 0.26;
    for (const px of [-4.6, 0, 4.6]) { k.beginPath(); k.moveTo(16 + px, 3.6); k.quadraticCurveTo(16 + px * 1.05, -3, 16, -5.6); k.stroke(); }
    k.strokeStyle = 'rgba(255,255,255,0.8)'; k.lineWidth = 0.6; k.lineCap = 'round'; k.beginPath(); k.ellipse(16, 2.4, 5.7, 6.4, 0, Math.PI * 1.12, Math.PI * 1.36); k.stroke();
    arred(k, 15, -6.5, 2, 1, 0.4, '#8a92a2');
  } else if (variante === 'observatorio') {   // cúpula com a fenda aberta e o telescópio
    elipse(k, 16, 2.8, 8, 2.3, '#4a505e'); elipse(k, 16, 2.3, 7.4, 2, '#a6adbb');
    k.fillStyle = grad(k, 9, 0, 23, 0, '#e4e8ef', '#ffffff', '#c9cfda', '#8a92a3'); k.beginPath(); k.ellipse(16, 2.3, 7, 8, 0, Math.PI, Math.PI * 2); k.ellipse(16, 2.3, 7, 1.7, 0, 0, Math.PI); k.closePath(); k.fill(); tracar(k, 0.3);
    k.strokeStyle = 'rgba(90,98,115,0.4)'; k.lineWidth = 0.2; for (const px of [-5, 4.8]) { k.beginPath(); k.moveTo(16 + px, 3.4); k.quadraticCurveTo(16 + px, -3, 16, -5.6); k.stroke(); }
    poli(k, [[14, -5.4], [17.4, -5.6], [18.6, 3.2], [13.4, 3.2]], '#14161b');
    k.save(); k.translate(16, 1.2); k.rotate(0.42); arred(k, -1.25, -8.6, 2.5, 8.4, 0.5, grad(k, -1.2, 0, 1.2, 0, '#f4f6fa', '#c3c9d5', '#6d7484')); ret(k, -1.25, -6.4, 2.5, 0.8, PAL.laranja); arred(k, -1.5, -9.2, 3, 1, 0.4, '#3a3f4b'); elipse(k, 0, -9.1, 1.1, 0.4, '#5fa8e8'); k.restore();
    parabolica(k, 26.2, 5, 2.4, -0.6);
  } else {   // clássica: anel de acoplagem, paraquedas recolhido e antenas
    arred(k, 9.4, -0.2, 13.2, 3.2, 1.2, metalCinza(k, 9.4, 22.6)); moldura(k, 9.4, -0.2, 13.2, 3.2, 1.2, 0.26);
    elipse(k, 16, 0, 6.2, 1.6, '#c3c9d5'); elipse(k, 16, -0.2, 4.6, 1.15, '#3a3f4b'); elipse(k, 16, -0.4, 3.4, 0.8, '#8a92a2'); elipse(k, 16, -0.5, 1.8, 0.42, PAL.laranja);
    for (let i = 0; i < 6; i++) ret(k, 10.6 + i * 2.1, 1.6, 0.8, 0.9, '#2a2d35');
    linha(k, 21.4, -0.2, 22.8, -7.6, 0.35, '#5d6575'); elipse(k, 22.8, -7.8, 0.5, 0.5, PAL.vermelho); linha(k, 10.8, 0, 10, -4, 0.28, '#5d6575');
  }
  // escotilha com visor, volante e corrimãos
  arred(k, 11.8, 8, 8.4, 10.8, 2.6, '#5d6575'); arred(k, 12.3, 8.5, 7.4, 9.8, 2.3, grad(k, 12, 0, 20, 0, '#ffd66e', '#f2c230', '#c8941a')); arred(k, 13, 9.2, 6, 8.6, 1.9, grad(k, 13, 0, 19, 0, '#eef1f6', '#b4bac7')); moldura(k, 11.8, 8, 8.4, 10.8, 2.6, 0.26);
  if (luz) elipse(k, 16, 12, 3, 2.7, 'rgba(255,207,122,0.35)');
  elipse(k, 16, 12, 2, 1.8, '#4a505e'); elipse(k, 16, 12, 1.6, 1.42, luz ? '#ffd58a' : PAL.vidro); elipse(k, 15.4, 11.4, 0.6, 0.4, 'rgba(255,255,255,0.85)');
  elipse(k, 16, 15.9, 0.95, 0.95, '#5d6575'); elipse(k, 16, 15.9, 0.62, 0.62, '#b4bac7'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; linha(k, 16, 15.9, 16 + Math.cos(a) * 0.75, 15.9 + Math.sin(a) * 0.75, 0.22, '#4a505e'); }
  for (const s of [-1, 1]) linha(k, 16 + s * 5, 11, 16 + s * 5.5, 17, 0.32, '#f2c230');
  for (const s of [-1, 1]) { const px = 16 + s * 7.7; if (luz) elipse(k, px, 13.6, 2.1, 2.1, 'rgba(255,207,122,0.28)'); elipse(k, px, 13.6, 1.4, 1.6, '#5d6575'); elipse(k, px, 13.6, 1.05, 1.22, luz ? '#ffcf7a' : PAL.vidro); elipse(k, px - 0.3, 13.1, 0.35, 0.3, 'rgba(255,255,255,0.8)'); }
  for (let i = 0; i < 4; i++) arred(k, 14.4 - i * 0.2, 20.8 + i * 1.9, 3.2 + i * 0.4, 0.7, 0.25, '#c3c9d5');   // escadinha
}
/** Plataforma de pouso do lote: placa de regolito sinterizado com o anel de pouso, marcas amarelas e o caminho até a porta. */
function plataformaCapsula(k) {
  elipse(k, 17, 28.4, 17.5, 6.6, 'rgba(30,10,5,0.32)');
  elipse(k, 16, 27.4, 17, 6.2, '#34363c'); elipse(k, 16, 26.4, 17, 6.2, '#5d6068'); elipse(k, 16, 26, 16.4, 5.8, '#6b6f78');
  k.save(); k.beginPath(); k.ellipse(16, 26, 16.4, 5.8, 0, 0, Math.PI * 2); k.clip();
  k.strokeStyle = 'rgba(40,42,50,0.35)'; k.lineWidth = 0.25;
  for (let i = -3; i <= 3; i++) { k.beginPath(); k.moveTo(16 + i * 4.6, 20.4); k.lineTo(16 + i * 4.6, 31.6); k.stroke(); }
  for (const yy of [23, 26, 29]) { k.beginPath(); k.moveTo(0, yy); k.lineTo(32, yy); k.stroke(); }
  k.strokeStyle = PAL.amarelo; k.lineWidth = 0.6; k.setLineDash([2, 1.4]); k.beginPath(); k.ellipse(16, 26, 13.6, 4.6, 0, 0, Math.PI * 2); k.stroke(); k.setLineDash([]);
  k.restore();
  for (const [lx, ly] of [[1, 26], [31, 26], [6, 22], [26, 22]]) { elipse(k, lx, ly + 0.4, 1.6, 0.9, 'rgba(255,200,110,0.25)'); ret(k, lx - 0.2, ly - 1.6, 0.4, 1.8, '#3a3d45'); elipse(k, lx, ly - 1.7, 0.45, 0.36, '#ffd98a'); }
  k.strokeStyle = 'rgba(18,20,26,0.7)'; k.lineWidth = 0.3; k.beginPath(); k.ellipse(16, 26.4, 17, 6.2, 0, 0, Math.PI * 2); k.stroke();
  arred(k, 13.8, 29, 4.4, 4, 0.6, '#8e929b'); ret(k, 13.8, 29, 4.4, 0.3, 'rgba(255,255,255,0.3)');   // rampa até a porta
}
/** Cápsula de pouso na Vila das Cápsulas (lote 2x2), nas 4 variantes da loja: clássica, estufa, observatório e dupla
 * (duas cápsulas menores ligadas por um túnel pressurizado). `cor` = cor do dono; `luz` = tem gente em casa. */
function capsulaNova(c, x, y, variante, cor, luz, esc, t) {
  const caixa = { x: -4, y: -14, w: 42, h: 50 };
  esc = Math.max(esc, nitidez(c));
  desenharGuardado(c, x, y, `cap4|${variante}|${cor}|${luz ? 1 : 0}`, caixa, esc, (k) => {
    plataformaCapsula(k);
    if (variante === 'dupla') {   // a de trás primeiro, depois o túnel, depois a da frente
      const uma = (dx, dy) => { k.save(); k.translate(16 + dx, 26 + dy); k.scale(0.6, 0.6); k.translate(-16, -29); sombraElip(k, 16, 29, 13, 4.2); corpoCapsula(k, 'classica', cor, luz); k.restore(); };
      uma(8, -2);
      const g = k.createLinearGradient(0, 14, 0, 21); g.addColorStop(0, '#f2f4f8'); g.addColorStop(1, '#a9b0be');
      k.fillStyle = g; k.beginPath(); k.moveTo(13.6, 18); k.lineTo(19.2, 14.6); k.lineTo(19.6, 17.6); k.lineTo(14, 21); k.closePath(); k.fill();
      k.strokeStyle = 'rgba(80,88,104,0.45)'; k.lineWidth = 0.25;
      for (let i = 1; i < 5; i++) { const f = i / 5; k.beginPath(); k.moveTo(13.6 + 5.6 * f, 18 - 3.4 * f); k.lineTo(14 + 5.6 * f, 21 - 3.4 * f); k.stroke(); }
      uma(-8, 2.5);
      return;
    }
    sombraElip(k, 16, 29, 14, 4.5);
    corpoCapsula(k, variante, cor, luz);
    if (variante === 'estufa') {   // anexo de cultivo ao lado
      arred(k, 27, 21, 7, 5, 1, '#7d8a8c');
      k.fillStyle = 'rgba(160,230,190,0.55)'; k.beginPath(); k.ellipse(30.5, 21, 3.5, 3.4, 0, Math.PI, Math.PI * 2); k.closePath(); k.fill();
      for (let i = 0; i < 3; i++) elipse(k, 28.6 + i * 1.9, 20.4, 0.8, 0.7, '#5fb84a');
      tubo(k, [[26, 22.5], [27.4, 22.5]], 0.8);
    }
  });
  const pisca = Math.floor(t * 1.6 + x * 0.1) % 2 === 0;
  if (variante !== 'dupla') elipse(c, x + 16, y + 8.3, 0.7, 0.7, pisca ? PAL.verde : '#1f5c35');
  else { elipse(c, x + 8, y + 16.6, 0.45, 0.45, pisca ? PAL.verde : '#1f5c35'); elipse(c, x + 24, y + 12.1, 0.45, 0.45, pisca ? '#1f5c35' : PAL.verde); }
}

// ================================================================== LABORATÓRIO (4x3 casas = 64x48 px)
/** Laboratório de Pesquisa: hall pressurizado com teto de painéis, cúpula do observatório com a fenda e o
 * telescópio, tubo de ligação, tanques, antena parabólica e painéis solares. `p` < 1: em obra (andaimes,
 * cones e a parte de cima ainda faltando, na mesma proporção do progresso real). Âncora = canto de cima à esquerda. */
function laboratorioNovo(c, x, y, p, esc, t) {
  const caixa = { x: -8, y: -30, w: 82, h: 84 };
  const fase = p >= 1 ? 1 : Math.round(p * 20) / 20;
  desenharGuardado(c, x, y, `lab|${fase}`, caixa, esc, (k) => pintarLab(k, fase));
  if (p >= 1 || fase > 0.6) {   // luzes vivas: janelas do hall e o farol da antena
    const a = 0.55 + 0.35 * Math.sin(t * 1.7);
    c.globalAlpha = a; for (let i = 0; i < 5; i++) ret(c, x + 9 + i * 6.4, y + 30.2, 3.6, 1.6, '#9fe0ff'); c.globalAlpha = 1;
    if (Math.floor(t * 1.5) % 2 === 0) elipse(c, x + 6, y - 16.5, 0.9, 0.9, PAL.vermelho);
  }
}
function pintarLab(k, p) {
  // laje de concreto (vista de cima, com a frente em espessura)
  sombraElip(k, 34, 46, 34, 6);
  // chão compactado do canteiro: bordas que somem no solo (sem cara de placa)
  if (p > 0) plataforma(k, 64, 48, false, 0.4);
  const corte = (yTopo) => { k.save(); k.beginPath(); k.rect(-20, yTopo, 120, 100); k.clip(); };
  // em obra: a estrutura sobe de baixo para cima (o que falta não existe ainda)
  const topo = p >= 1 ? -40 : 44 - (44 + 26) * Math.min(1, p / 0.85);
  corte(topo);
  // painéis solares atrás (fundo do terreno)
  for (let i = 0; i < 3; i++) {
    const px = 2 + i * 11;
    k.fillStyle = PAL.azulEsc; k.beginPath(); k.moveTo(px, 10); k.lineTo(px + 9.5, 10); k.lineTo(px + 8.5, 3); k.lineTo(px + 1, 3); k.closePath(); k.fill();
    k.strokeStyle = 'rgba(140,200,255,0.5)'; k.lineWidth = 0.3; k.beginPath(); k.moveTo(px + 0.5, 6.5); k.lineTo(px + 9, 6.5); k.stroke();
    ret(k, px + 4.3, 10, 0.8, 2.5, PAL.metalEsc);
  }
  // tanques (esquerda)
  for (const [tx, h] of [[1.5, 18], [6.5, 14]]) {
    arred(k, tx - 2.4, 38 - h, 4.8, h, 2.4, PAL.brancoSombra); arred(k, tx - 2.4, 38 - h, 3.2, h, 2.2, PAL.branco);
    ret(k, tx - 2.4, 38 - h * 0.55, 4.8, 0.9, PAL.laranja); elipse(k, tx, 38 - h + 0.8, 2.2, 0.9, '#f6f8fb');
  }
  // hall principal: frente (parede) e teto (painéis claros)
  arred(k, 9, 14, 36, 25, 3.5, PAL.brancoSombra);
  const gf = k.createLinearGradient(0, 24, 0, 39); gf.addColorStop(0, '#d7dce5'); gf.addColorStop(1, '#a9b1bf');
  arred(k, 9, 24, 36, 15, 3, gf);
  const gt = k.createLinearGradient(9, 0, 45, 0); gt.addColorStop(0, '#fbfcfe'); gt.addColorStop(1, '#d3d8e1');
  arred(k, 9, 13, 36, 11.5, 3.5, gt);
  for (let i = 1; i < 6; i++) ret(k, 9 + i * 6, 13.4, 0.35, 10.8, 'rgba(110,118,135,0.4)');   // juntas do teto
  ret(k, 9, 24, 36, 0.6, 'rgba(80,88,104,0.45)');
  // faixa de identificação e janelas (acendem à noite) + porta da eclusa
  ret(k, 9, 34.4, 36, 1.4, PAL.laranja);
  for (let i = 0; i < 5; i++) { arred(k, 8.6 + i * 6.4, 29.6, 4.4, 2.8, 0.8, PAL.metalEsc); ret(k, 9 + i * 6.4, 30.2, 3.6, 1.6, PAL.vidro); }
  arred(k, 38.5, 26.5, 5.4, 12.4, 1.2, PAL.metal); arred(k, 39.1, 27.3, 4.2, 11.4, 1, PAL.grafite);
  for (let i = 0; i < 4; i++) { k.fillStyle = i % 2 ? PAL.grafiteEsc : PAL.amarelo; k.fillRect(38.5 + i * 1.35, 38.6, 1.35, 0.8); }
  k.fillStyle = '#2b3140'; k.font = 'bold 3.2px system-ui, sans-serif'; k.textAlign = 'left'; k.fillText('LAB-01', 11, 27.6);
  // detalhes do hall (dono 11/12: mais detalhe): rebites, juntas da parede, unidade de ar e respiros no teto,
  // painel de controle ao lado da eclusa, tubulação e caixotes no canteiro
  for (let xx = 10.4; xx < 44; xx += 2.3) elipse(k, xx, 25.2, 0.16, 0.16, 'rgba(60,66,82,0.6)');
  for (let i = 1; i < 6; i++) { ret(k, 9 + i * 6, 24.8, 0.22, 9.4, 'rgba(56,62,78,0.28)'); ret(k, 9.22 + i * 6, 24.8, 0.16, 9.4, 'rgba(255,255,255,0.22)'); }
  ret(k, 9.3, 36.6, 35.4, 0.8, '#8e96a6');
  arred(k, 33, 16.4, 5, 2.8, 0.5, '#9aa2b2'); arred(k, 33, 15.8, 5, 2.1, 0.5, '#dfe3ea');
  elipse(k, 35.5, 16.85, 1.4, 0.7, '#4a505e'); linha(k, 34.1, 16.85, 36.9, 16.85, 0.14, '#9aa2b2'); linha(k, 35.5, 16.2, 35.5, 17.5, 0.14, '#9aa2b2');
  for (const vx of [14, 17, 20]) { ret(k, vx - 0.5, 16, 1, 2, '#aeb5c2'); elipse(k, vx, 16, 0.5, 0.22, '#5d6575'); }
  arred(k, 44.6, 30, 1.6, 2.2, 0.3, '#2a2f3a'); elipse(k, 45.4, 30.6, 0.25, 0.25, PAL.verde); ret(k, 44.9, 31.3, 1, 0.3, '#5d6575');
  tubo(k, [[4, 30], [4, 33], [9, 33]], 0.8, '#5b8fd6');
  k.strokeStyle = 'rgba(38,42,54,0.45)'; k.lineWidth = 0.28; k.beginPath(); k.roundRect ? k.roundRect(9, 13, 36, 26, 3.5) : k.rect(9, 13, 36, 26); k.stroke();
  miudeza(k, 66, 42, 0); miudeza(k, 63, 43, 0); miudeza(k, 66.8, 39.6, 0);
  // antena parabólica no teto
  linha(k, 6, 14, 6, -15, 0.6, PAL.metalEsc);
  k.fillStyle = '#e9ecf2'; k.beginPath(); k.ellipse(6, -11, 5, 2.6, -0.5, 0, Math.PI * 2); k.fill();
  k.fillStyle = '#b9c0cd'; k.beginPath(); k.ellipse(6.6, -10.6, 3.6, 1.6, -0.5, 0, Math.PI * 2); k.fill();
  linha(k, 6, -11, 8.8, -14.2, 0.35, PAL.metalEsc);
  // tubo de ligação até a cúpula
  arred(k, 44, 27, 6, 6, 2.5, PAL.brancoSombra); arred(k, 44, 26.5, 6, 4, 2, PAL.branco);
  for (const px of [45.5, 48]) ret(k, px, 26.6, 0.4, 6.2, 'rgba(110,118,135,0.5)');
  // cúpula do observatório: cilindro + domo com a fenda e o telescópio
  const cx = 56, base = 37;
  arred(k, cx - 9, base - 10, 18, 10.5, 2, '#a7afbd'); arred(k, cx - 9, base - 10, 12, 10.5, 2, '#c9cfd9');
  ret(k, cx - 9, base - 3.2, 18, 1, PAL.laranja);
  k.beginPath(); k.ellipse(cx, base - 10, 9.6, 10.5, 0, Math.PI, Math.PI * 2); k.closePath();
  const gd = k.createRadialGradient(cx - 4, base - 17, 1, cx, base - 10, 12); gd.addColorStop(0, '#ffffff'); gd.addColorStop(0.6, '#dfe3ea'); gd.addColorStop(1, '#9aa2b2');
  k.fillStyle = gd; k.fill();
  elipse(k, cx, base - 10, 9.6, 2.2, 'rgba(120,128,145,0.5)');
  k.save(); k.beginPath(); k.ellipse(cx, base - 10, 9.6, 10.5, 0, Math.PI, Math.PI * 2); k.clip();
  ret(k, cx + 0.5, base - 21, 3, 11.5, PAL.grafiteEsc);
  linha(k, cx + 2, base - 11, cx + 5.5, base - 20, 1.6, PAL.metal); elipse(k, cx + 5.6, base - 20.2, 1.1, 0.8, PAL.grafite);
  k.restore();
  k.restore();
  if (p < 1) {   // canteiro: andaimes na frente, cones e uma bobina de cabo
    k.strokeStyle = '#d9a43a'; k.lineWidth = 0.6;
    for (let i = 0; i <= 6; i++) { k.beginPath(); k.moveTo(8 + i * 8, 42); k.lineTo(8 + i * 8, Math.max(topo - 2, 6)); k.stroke(); }
    for (let yy = 40; yy > Math.max(topo, 8); yy -= 7) { k.beginPath(); k.moveTo(8, yy); k.lineTo(56, yy); k.stroke(); }
    k.strokeStyle = 'rgba(217,164,58,0.6)'; k.lineWidth = 0.35;
    for (let i = 0; i < 6; i++) for (let yy = 40; yy > Math.max(topo, 8) + 7; yy -= 7) { k.beginPath(); k.moveTo(8 + i * 8, yy); k.lineTo(16 + i * 8, yy - 7); k.stroke(); }
    for (const cx2 of [0, 62]) { k.fillStyle = PAL.laranja; k.beginPath(); k.moveTo(cx2 - 1.3, 47); k.lineTo(cx2, 43.5); k.lineTo(cx2 + 1.3, 47); k.closePath(); k.fill(); ret(k, cx2 - 0.8, 45, 1.6, 0.5, '#fff'); }
    elipse(k, 64, 41, 2.4, 1.5, '#5a3d2a'); elipse(k, 64, 41, 1, 0.6, '#2b2018');
  }
}

// ================================================================== ASTRONAUTA ARTICULADO
/**
 * Colono de traje, com esqueleto 2D: capacete, tronco, braços e antebraços, mãos, coxas, pernas, botas e mochila.
 * dir4: 's' de frente, 'n' de costas, 'l' para a direita, 'o' para a esquerda (pela direção em que anda).
 * acao: 'anda' | 'parado' | 'trabalho' | 'escava' | 'tablet' | 'carga' | 'agacha' | 'conversa' | 'ceu'.
 * cores: { acento (cor do cadastro), acento2, traje (corpo do traje comprado), visor (cor do visor), luxo,
 *   especial (traje especial da loja, lib/trajes-pagos.json: { corpo, detalhe, calca, acessorios }) }.
 * detalhe: false = versão simplificada para quando o boneco é pequeno na tela (menos peças).
 * Âncora = os pés (y do chão). Altura ~ 14 px do mundo.
 */
const ESC_COLONO = 0.82;
function astronautaNovo(c, x, y, dir4, acao, fase, cores, detalhe, t) {
  if (LONGE) {
    const voltas = ((fase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const quadro = acao === 'anda' ? Math.floor(voltas / (Math.PI / 2)) : 0;
    const ac = acao === 'anda' || acao === 'carga' || acao === 'agacha' || acao === 'escava' ? acao : 'parado';
    const chave = `al|${dir4}|${ac}|${quadro}|${cores.acento}|${cores.acento2}|${cores.traje || ''}|${cores.luxo ? 1 : 0}|${cores.carga || ''}|${cores.especial ? cores.especial.corpo + cores.especial.acessorios : ''}`;
    desenharGuardado(c, x, y, chave, { x: -7, y: -16, w: 14, h: 18 }, 2, (q) => {
      q.save(); q.scale(ESC_COLONO, ESC_COLONO); astro(q, 0, 0, dir4, ac, quadro * Math.PI / 2 + Math.PI / 4, cores, false, 0); q.restore();
    });
    return;
  }
  c.save(); c.translate(x, y); c.scale(ESC_COLONO, ESC_COLONO); c.translate(-x, -y);   // ~12 px (dono 11/12: colonos um pouco maiores)
  astro(c, x, y, dir4, acao, fase, cores, detalhe, t);
  c.restore();
}
function astro(c, x, y, dir4, acao, fase, cores, detalhe, t) {
  // o TRAJE tem as cores escolhidas no cadastro (dono 11/12): roupa = tronco e braços, calça = pernas.
  // Traje comprado na loja (cores.traje) cobre tudo. Capacete e mochila ficam claros para dar contraste.
  const esp = cores.especial || null, tem = (a) => !!esp && (esp.acessorios || []).includes(a);
  const ac = esp ? esp.detalhe : cores.acento || PAL.laranja, ac2 = cores.acento2 || ac;
  const corpo = (esp && esp.corpo) || cores.traje || ac, corpoS = tom(corpo, 0.72);
  const calca = (esp && (esp.calca || esp.corpo)) || cores.traje || ac2, calcaS = tom(calca, 0.72);
  const cascoCor = esp ? (tem('meia-bola') ? null : esp.corpo) : cores.traje;
  const casco = cascoCor || PAL.branco, cascoS = cascoCor ? tom(cascoCor, 0.72) : PAL.brancoSombra;
  const junta = tom(corpo, 0.5), bota = '#454b5a', luva = '#dfe3ea';
  const visor = cores.luxo ? '#b98914' : tem('visor-largo') ? esp.corpo : tem('tempestade') ? '#2b1a52' : cores.visor || '#16213a';
  const lado = dir4 === 'l' || dir4 === 'o', d = dir4 === 'o' ? -1 : 1;
  const anda = acao === 'anda', agacha = acao === 'agacha' || acao === 'escava';
  const ph = fase;
  const bob = anda ? Math.abs(Math.sin(ph)) * 0.35 : Math.sin(t * 2 + x) * 0.12;
  const hipY = y - (agacha ? 4.2 : 5.6) + bob, ombY = hipY - 3.9, cabY = ombY - 2.6;
  sombraNova(c, x, y, 3.6, 1.1);

  // ---- pernas: posição dos pés
  const pes = [];
  for (const s of [-1, 1]) {
    let fx, fy;
    if (lado) {
      if (anda) { const q = ph + (s > 0 ? 0 : Math.PI); fx = x + d * Math.sin(q) * 2; fy = y - Math.max(0, Math.cos(q)) * 1.1; }
      else if (agacha) { fx = x + d * (s > 0 ? 1.8 : -1.2); fy = y; }
      else { fx = x + d * s * 0.5; fy = y; }
    } else {
      fx = x + s * 0.9;
      if (anda) { const q = ph + (s > 0 ? 0 : Math.PI); fy = y - Math.max(0, Math.sin(q)) * 1.2; fx += Math.cos(q) * 0.15; }
      else fy = y;
      if (agacha) fx = x + s * 1.9;
    }
    pes.push({ s, fx, fy });
  }
  const quadril = (s) => ({ x: x + (lado ? 0 : s * 0.85), y: hipY });
  const perna = (s, cor, larg) => {
    const p0 = quadril(s), pe = pes.find((p) => p.s === s);
    const j = lado ? ik(p0.x, p0.y, pe.fx, pe.fy - 0.6, 2.5, 2.5, d)
      : { x: (p0.x + pe.fx) / 2, y: (p0.y + pe.fy - 0.6) / 2 };   // de frente: perna reta (encurta quando levanta)
    linha(c, p0.x, p0.y, j.x, j.y, larg, cor); linha(c, j.x, j.y, pe.fx, pe.fy - 0.7, larg * 0.92, cor);
    if (detalhe) elipse(c, j.x, j.y, larg * 0.55, larg * 0.5, tom(calca, 0.5));   // joelheira
    // bota
    if (lado) arred(c, pe.fx - 1 + d * 0.35, pe.fy - 1.3, 2.2, 1.4, 0.5, bota);
    else arred(c, pe.fx - 0.95, pe.fy - 1.4, 1.9, 1.5, 0.5, bota);
  };
  // ---- braços: alvo da mão conforme a ação
  const ombro = (s) => ({ x: x + (lado ? d * s * -0.2 : s * 2.0), y: ombY + 0.3 });
  const mao = (s) => {
    const o = ombro(s);
    if (acao === 'carga') return { x: x + (lado ? d * 2.2 : s * 1.3), y: ombY - 0.2 };
    if (acao === 'tablet') return { x: x + (lado ? d * 2.6 : s * 0.9), y: ombY + 2.2 };
    if (acao === 'trabalho' && s > 0) { const g = Math.sin(t * 7 + x) ; return { x: x + (lado ? d * 2.8 : 2.4), y: ombY + 0.8 - g * 1.6 }; }
    if (acao === 'escava') { const g = Math.sin(t * 4 + x); return { x: x + (lado ? d * (2.2 + g) : s * 1.6), y: hipY + 1.2 + g * 0.8 }; }
    if (acao === 'agacha') return { x: x + (lado ? d * 2.8 : s * 2), y: y - 1 };
    if (acao === 'conversa' && s > 0) return { x: x + (lado ? d * 2.4 : 3), y: ombY - 0.4 + Math.sin(t * 3 + x) * 0.6 };
    if (acao === 'ceu' && s > 0) return { x: x + (lado ? d * 1.4 : 2.4), y: ombY - 3 };
    const sw = anda ? Math.sin(ph + (s > 0 ? Math.PI : 0)) * 1.6 : Math.sin(t * 1.4 + s) * 0.15;
    return lado ? { x: o.x + d * sw, y: o.y + 3.8 } : { x: o.x + s * 0.15, y: o.y + 3.8 - Math.abs(sw) * 0.3 };
  };
  const braco = (s, cor, larg) => {
    const o = ombro(s), m = mao(s);
    const reto = !lado && Math.hypot(m.x - o.x, m.y - o.y) > 3.6;   // de frente e com o braço caído: reto
    const j = reto ? { x: (o.x + m.x) / 2, y: (o.y + m.y) / 2 } : ik(o.x, o.y, m.x, m.y, 2.1, 2.1, lado ? -d : -s);
    linha(c, o.x, o.y, j.x, j.y, larg, cor); linha(c, j.x, j.y, m.x, m.y, larg * 0.9, cor);
    elipse(c, m.x, m.y, larg * 0.48, larg * 0.48, luva);
    return m;
  };
  const tronco = () => {
    // tronco em 2 tons (lado do sol mais claro) + painel do peito na cor do cadastro
    if (lado) {
      arred(c, x - 1.8, ombY - 0.5, 3.6, hipY - ombY + 1.5, 1.3, corpoS);
      arred(c, x - 1.8 + (d > 0 ? 0 : 1.2), ombY - 0.5, 2.4, hipY - ombY + 1.3, 1.2, corpo);
      if (detalhe && (!esp || tem('visor-largo'))) ret(c, x + d * 0.8 - 0.45, ombY + 1, 0.9, 1.4, '#e8ebf1');
    } else {
      arred(c, x - 2.3, ombY - 0.5, 4.6, hipY - ombY + 1.5, 1.4, corpoS);
      arred(c, x - 2.3, ombY - 0.5, 3.4, hipY - ombY + 1.3, 1.3, corpo);
      if (dir4 === 's' && (!esp || tem('visor-largo'))) { arred(c, x - 1.1, ombY + 0.7, 2.2, 1.7, 0.4, '#e8ebf1'); if (detalhe) { elipse(c, x - 0.5, ombY + 1.2, 0.25, 0.25, PAL.verde); elipse(c, x + 0.4, ombY + 1.2, 0.25, 0.25, Math.floor(t * 2 + x) % 2 ? PAL.vermelho : '#7a2030'); } }
    }
    ret(c, x - (lado ? 1.8 : 2.3), hipY - 0.3, lado ? 3.6 : 4.6, 0.7, junta);   // cinto
    if (esp) roupaEspecial();
  };
  // estampa do traje especial sobre o tronco (o recorte acompanha a largura de frente e de lado)
  const roupaEspecial = () => {
    const m = lado ? 1.7 : 2.2, y0 = ombY - 0.3, h = hipY - ombY;
    if (tem('blocos')) {   // terra em blocos, com a faixa de grama nos ombros
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i * 3 + j * 5) % 4 < 2) ret(c, x - m + i * m * 0.5, y0 + 1 + j * h * 0.26, m * 0.5, h * 0.26, (i + j) % 2 ? '#a8743f' : '#6f4a2c');
      ret(c, x - m, y0 - 0.1, m * 2, 0.8, esp.detalhe); for (let i = 0; i < 4; i++) if (i % 2 === 0) ret(c, x - m + i * m * 0.5, y0 + 0.7, m * 0.5, 0.5, esp.detalhe);
    }
    if (tem('chamas')) {   // camuflado do deserto e colete
      for (const [a, b, r] of [[-0.6, 0.2, 0.75], [0.5, 0.45, 0.85], [-0.2, 0.72, 0.7], [0.7, 0.9, 0.5]]) elipse(c, x + a * m, y0 + b * h, r, r * 0.6, a < 0 ? '#7d5a2a' : '#8f4a22');
      if (dir4 === 's') { arred(c, x - 1.3, y0 + 0.9, 2.6, 2, 0.35, '#3d3a30'); ret(c, x - 1, y0 + 1.5, 0.9, 1, '#5b5646'); ret(c, x + 0.15, y0 + 1.5, 0.9, 1, '#5b5646'); }
    }
    if (tem('meia-bola')) {   // jaqueta: gola vermelha, zíper e mangas de outra cor
      ret(c, x - m, y0, m * 2, 1.3, esp.detalhe); if (dir4 === 's') ret(c, x - 0.15, y0, 0.3, h, '#2a2f3a');
    }
    if (tem('tempestade')) {   // raio aceso no peito
      ret(c, x - m, hipY - 1.1, m * 2, 0.35, esp.detalhe);
      if (dir4 !== 'n') { elipse(c, x, y0 + 1.7, 1.5, 1.4, 'rgba(199,146,255,0.35)'); c.fillStyle = '#f0deff'; c.beginPath(); c.moveTo(x + 0.45, y0 + 0.5); c.lineTo(x - 0.75, y0 + 1.95); c.lineTo(x - 0.05, y0 + 1.95); c.lineTo(x - 0.4, y0 + 3.1); c.lineTo(x + 0.8, y0 + 1.5); c.lineTo(x + 0.1, y0 + 1.5); c.closePath(); c.fill(); }
    }
  };
  // capacete do traje especial, por cima do casco e em volta do visor
  const capaceteEspecial = (r) => {
    const vx = x + (lado ? d * 0.75 : 0);
    if (tem('blocos')) {   // capacete quadrado: grama em cima, terra nos lados
      const a = r + 0.15, b = 0.9; ret(c, x - a, cabY - a, a * 2, a * 2 - 0.3, '#8b5e38');
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 5 < 2) ret(c, x - a + i * a * 0.4, cabY - a + j * a * 0.38, a * 0.4, a * 0.38, (i + j) % 2 ? '#a4713f' : '#714a2b');
      ret(c, x - a - 0.15, cabY - a - 0.5, a * 2 + 0.3, 1.1, '#78cf57'); ret(c, x - a - 0.15, cabY - a + 0.2, a * 2 + 0.3, 0.4, '#5fb84a');
      for (let i = 0; i < 5; i += 2) ret(c, x - a + i * a * 0.4, cabY - a + 0.6, a * 0.4, 0.5, '#5fb84a');
      if (dir4 !== 'n') { const w = lado ? 2.3 : 3.2, vx0 = lado ? (d > 0 ? x + a - w : x - a) : x - w / 2; ret(c, vx0 - 0.2, cabY - 0.75, w + 0.4, 2.1, '#4a2f1c'); ret(c, vx0, cabY - 0.55, w, 1.7, '#16213a'); ret(c, vx0 + 0.25, cabY - 0.35, b, 0.45, 'rgba(190,225,255,0.8)'); }
    }
    if (tem('visor-largo') && dir4 !== 'n') {   // visor largo e claro
      const w = lado ? 1.75 : 2.05; arred(c, vx - w - 0.2, cabY - 1.05, w * 2 + 0.4, 2.2, 1.1, '#7a1a22'); arred(c, vx - w, cabY - 0.85, w * 2, 1.8, 0.9, '#5fa9d6'); arred(c, vx - w + 0.1, cabY - 0.8, w * 2 - 0.5, 1.2, 0.6, esp.detalhe); arred(c, vx - w * 0.6, cabY - 0.6, w * 0.8, 0.4, 0.2, '#ffffff');
    }
    if (tem('meia-bola')) {   // capacete em duas cores com faixa e botão
      c.fillStyle = esp.detalhe; c.beginPath(); c.arc(x, cabY, r + 0.05, Math.PI * 1.16, Math.PI * 1.84); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - 0.8, cabY - 1.5, 0.8, 0.35, -0.5, 0, 7); c.fill();
      if (dir4 !== 'n') { elipse(c, vx, cabY + 0.25, lado ? 1.25 : 1.75, 1.3, '#16213a'); elipse(c, vx - 0.5, cabY - 0.2, 0.6, 0.38, 'rgba(190,225,255,0.8)'); }
      ret(c, x - r, cabY - 1.2, r * 2, 0.42, '#22262f'); if (dir4 !== 'n') { const bx = x + (lado ? d * 1.3 : 0.95); arred(c, bx - 0.6, cabY - 1.5, 1.2, 0.9, 0.3, '#22262f'); arred(c, bx - 0.4, cabY - 1.3, 0.8, 0.5, 0.2, '#ffe9a8'); }   // lanterna de exploração
    }
    if (tem('chamas')) {   // capacete tático com óculos e chamas pintadas
      c.fillStyle = '#6b4a24'; c.beginPath(); c.arc(x, cabY - 0.2, r + 0.2, Math.PI, Math.PI * 2); c.closePath(); c.fill(); ret(c, x - r - 0.35, cabY - 0.45, r * 2 + 0.7, 0.5, '#4c3418');
      for (let i = -1; i <= 1; i++) { c.fillStyle = esp.detalhe; c.beginPath(); c.moveTo(x + i * 1.2 - 0.6, cabY - 0.45); c.quadraticCurveTo(x + i * 1.2 - 0.6, cabY - 1.4, x + i * 1.2 + 0.1, cabY - 2); c.quadraticCurveTo(x + i * 1.2 + 0.7, cabY - 1.2, x + i * 1.2 + 0.6, cabY - 0.45); c.closePath(); c.fill(); elipse(c, x + i * 1.2 + 0.05, cabY - 0.8, 0.25, 0.4, '#ffd84a'); }
    }
    if (tem('tempestade')) {   // cristas e contorno aceso no visor
      for (const s of lado ? [-d] : [-1, 1]) { c.fillStyle = esp.detalhe; c.beginPath(); c.moveTo(x + s * 1.5, cabY - 1.5); c.lineTo(x + s * 2.9, cabY - 2.9); c.lineTo(x + s * 2.2, cabY - 0.6); c.closePath(); c.fill(); }
      if (dir4 !== 'n') { c.strokeStyle = esp.detalhe; c.lineWidth = 0.3; c.beginPath(); c.ellipse(vx, cabY + 0.15, lado ? 1.25 : 1.75, 1.35, 0, 0, Math.PI * 2); c.stroke(); }
    }
  };
  // picareta nas costas (traje da tempestade): por trás do corpo, ou por cima quando está de costas
  const picareta = () => {
    const s = lado ? -d : 1, bx = x + (lado ? -d * 2.4 : 0);
    linha(c, bx - s * 2.6, hipY + 0.6, bx + s * 2.9, ombY - 2.9, 0.55, '#8a6a4a');
    c.strokeStyle = esp.detalhe; c.lineWidth = 0.85; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx + s * 0.6, ombY - 4.1); c.quadraticCurveTo(bx + s * 3.6, ombY - 4.2, bx + s * 4, ombY - 0.7); c.stroke();
  };
  const fogoNosPes = () => {
    for (const p of pes) for (let i = -1; i <= 1; i++) { const h = 1.3 + 0.5 * Math.sin(t * 9 + i * 2 + p.s); c.fillStyle = i ? 'rgba(255,122,47,0.85)' : 'rgba(255,206,84,0.95)'; c.beginPath(); c.moveTo(p.fx + i * 0.65 - 0.4, p.fy); c.quadraticCurveTo(p.fx + i * 0.65 - 0.35, p.fy - h * 0.6, p.fx + i * 0.65, p.fy - h); c.quadraticCurveTo(p.fx + i * 0.65 + 0.35, p.fy - h * 0.6, p.fx + i * 0.65 + 0.4, p.fy); c.closePath(); c.fill(); }
  };
  const mochila = () => {
    if (lado) { arred(c, x - d * 2.9 - (d > 0 ? 0 : 1.6), ombY - 0.6, 1.6, 4.6, 0.6, '#c6cbd6'); ret(c, x - d * 2.9 - (d > 0 ? 0 : 1.6), ombY - 0.6, 1.6, 0.6, PAL.metal); }
    else if (dir4 === 'n') {
      arred(c, x - 2, ombY - 0.8, 4, 4.8, 0.8, '#cdd2dc'); arred(c, x - 2, ombY - 0.8, 4, 1, 0.6, PAL.metal);
      if (detalhe) { ret(c, x - 1.2, ombY + 1.2, 2.4, 0.5, ac); elipse(c, x + 1.1, ombY + 2.8, 0.3, 0.3, PAL.verde); }
    } else { ret(c, x - 2.6, ombY - 0.4, 0.5, 2.6, '#9aa2b2'); ret(c, x + 2.1, ombY - 0.4, 0.5, 2.6, '#7d8597'); }   // de frente: só as alças
  };
  const capacete = () => {
    const r = 2.25;
    if (cores.cabeca) {   // sem capacete (lugar pressurizado): rosto, cabelo, olhos e a gola do traje
      const { pele, cabelo } = cores.cabeca;
      ret(c, x - 1.4, cabY + 1.9, 2.8, 0.7, ac);
      elipse(c, x, cabY + 0.2, 1.75, 1.95, pele); elipse(c, x + (lado ? -d * 0.4 : 0.4), cabY + 0.5, 1.2, 1.4, tom(pele, 0.9));
      elipse(c, x - 0.2, cabY - 0.1, 1.3, 1.5, pele);
      if (dir4 === 'n') elipse(c, x, cabY - 0.1, 1.8, 1.9, cabelo);
      else {
        c.fillStyle = cabelo; c.beginPath(); c.ellipse(x + (lado ? -d * 0.3 : 0), cabY - 0.5, 1.85, 1.5, 0, Math.PI * 0.95, Math.PI * 2.05); c.closePath(); c.fill();
        if (lado) { elipse(c, x + d * 0.9, cabY + 0.2, 0.22, 0.26, '#1b1530'); }
        else { elipse(c, x - 0.6, cabY + 0.25, 0.22, 0.26, '#1b1530'); elipse(c, x + 0.6, cabY + 0.25, 0.22, 0.26, '#1b1530'); }
        if (cores.sorri) { c.strokeStyle = '#7a3a2a'; c.lineWidth = 0.18; c.beginPath(); c.arc(x + (lado ? d * 0.6 : 0), cabY + 0.8, 0.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
      }
      return;
    }
    elipse(c, x, cabY, r, r * 0.98, casco);
    elipse(c, x + (lado ? -d * 0.35 : 0.35), cabY + 0.25, r * 0.85, r * 0.8, cascoS);   // lado da sombra
    elipse(c, x - 0.35, cabY - 0.3, r * 0.82, r * 0.78, casco);
    if (dir4 !== 'n') {
      const vx = x + (lado ? d * 0.75 : 0), vw = lado ? 1.25 : 1.75;
      elipse(c, vx, cabY + 0.15, vw, 1.35, visor);
      if (detalhe) elipse(c, vx - 0.5 * (lado ? -d : 1), cabY - 0.35, vw * 0.38, 0.42, 'rgba(190,225,255,0.75)');   // reflexo
      else elipse(c, vx - 0.4, cabY - 0.3, 0.45, 0.3, 'rgba(190,225,255,0.7)');
    }
    if (esp) capaceteEspecial(r);
    ret(c, x - 1.4, cabY + 1.9, 2.8, 0.7, ac);   // anel do pescoço na cor do cadastro
    if (cores.luxo) {   // Traje Espacial da loja: redoma de vidro com aro dourado, ombreiras e faixas
      if (!lado) for (const s of [-1, 1]) { elipse(c, x + s * 2.15, ombY + 0.1, 1.05, 0.75, '#d9a21f'); elipse(c, x + s * 2.15 - 0.2, ombY - 0.12, 0.6, 0.35, '#ffe08a'); }
      ret(c, x - (lado ? 1.8 : 2.3), hipY - 1.1, lado ? 3.6 : 4.6, 0.4, '#f2c230');
      elipse(c, x, cabY - 0.1, r + 0.75, r + 0.7, 'rgba(190,230,255,0.16)');
      c.strokeStyle = 'rgba(235,248,255,0.85)'; c.lineWidth = 0.26; c.beginPath(); c.ellipse(x, cabY - 0.1, r + 0.75, r + 0.7, 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 0.4; c.lineCap = 'round'; c.beginPath(); c.ellipse(x, cabY - 0.1, r + 0.25, r + 0.2, 0, Math.PI * 1.1, Math.PI * 1.38); c.stroke();
      arred(c, x - 2, cabY + 2.1, 4, 0.75, 0.35, '#e2ad2c'); ret(c, x - 1.6, cabY + 2.2, 1.6, 0.22, '#fff1b0');
    }
    if (detalhe && dir4 !== 's') {   // mangueira da mochila até o capacete
      c.strokeStyle = '#7c8396'; c.lineWidth = 0.4; c.beginPath();
      const sx = lado ? x - d * 2.2 : x + 1.4;
      c.moveTo(sx, ombY + 0.6); c.quadraticCurveTo(sx - (lado ? d : 0) * 0.6, cabY + 2.6, x + (lado ? -d * 1.2 : 0.8), cabY + 1.6); c.stroke();
    }
    if (detalhe) elipse(c, x + (lado ? -d * 1.4 : -1.6), cabY - 1.4, 0.3, 0.3, Math.floor(t * 1.5 + x) % 2 ? '#ffffff' : '#9aa2b2');   // lampião
  };
  // ordem das peças: o que fica atrás primeiro
  if (lado) {
    const farS = -1, nearS = 1;
    if (tem('tempestade')) picareta();
    braco(farS, corpoS, 1.05); perna(farS, calcaS, 1.3);
    mochila(); tronco(); perna(nearS, calca, 1.35);
    capacete(); braco(nearS, corpo, 1.15);
  } else if (dir4 === 'n') {
    perna(-1, calcaS, 1.3); perna(1, calcaS, 1.3); braco(-1, corpoS, 1.1); braco(1, corpoS, 1.1);
    tronco(); capacete(); mochila(); if (tem('tempestade')) picareta();
  } else {
    if (tem('tempestade')) picareta(); mochila(); perna(-1, calca, 1.3); perna(1, calcaS, 1.3); tronco(); capacete();
    braco(-1, corpo, 1.1); braco(1, corpoS, 1.1);
  }
  if (tem('chamas')) fogoNosPes();
  // o que tem na mão
  if (acao === 'carga') {
    const cx0 = x + (lado ? d * 2.6 : 0), cy0 = ombY - 1.6;
    arred(c, cx0 - 2, cy0 - 1.6, 4, 2.8, 0.4, '#a97a4a'); ret(c, cx0 - 2, cy0 - 1.6, 4, 0.7, '#c99a64'); ret(c, cx0 - 0.4, cy0 - 1.6, 0.8, 2.8, cores.carga || PAL.laranja);
  } else if (acao === 'tablet') {
    const tx = x + (lado ? d * 2.9 : 0), ty = ombY + 1.8;
    arred(c, tx - 1.3, ty - 0.9, 2.6, 1.8, 0.3, PAL.grafite); ret(c, tx - 1, ty - 0.6, 2, 1.2, Math.floor(t * 2 + x) % 2 ? '#3fd0c9' : '#8ff0ea');
  } else if (acao === 'trabalho') {
    const m = mao(1); linha(c, m.x, m.y, m.x + (lado ? d : 1) * 1.6, m.y - 1.2, 0.55, PAL.grafite);
    if (Math.floor(t * 8 + x) % 3 === 0) { elipse(c, m.x + (lado ? d : 1) * 2, m.y - 1.4, 0.7, 0.7, 'rgba(255,220,120,0.9)'); }
  } else if (acao === 'escava') {
    const m = mao(1); linha(c, m.x, m.y - 2.5, m.x + (lado ? d : 1) * 0.8, m.y + 1.5, 0.45, '#8a5a34'); elipse(c, m.x + (lado ? d : 1) * 0.9, m.y + 1.8, 0.9, 0.5, PAL.metal);
  }
}
function ik(ax, ay, bx, by, l1, l2, curva) {   // joelho/cotovelo entre (a) e (b)
  const dx = bx - ax, dy = by - ay, dist = Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 0.01);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
  const base = Math.atan2(dy, dx), s = curva >= 0 ? -1 : 1;
  return { x: ax + Math.cos(base + s * a) * l1, y: ay + Math.sin(base + s * a) * l1 };
}
/** Direção do boneco (4 lados) pelo movimento desde o último quadro; parado mantém a última. */
const direcoes = new Map();
function direcaoDe(chave, x, y, dirPadrao) {
  const ult = direcoes.get(chave);
  if (!ult) { const d0 = dirPadrao < 0 ? 'o' : 's'; direcoes.set(chave, { x, y, d4: d0 }); return d0; }
  const dx = x - ult.x, dy = y - ult.y;
  if (Math.hypot(dx, dy) < 1.5) return ult.d4;   // ainda não andou o bastante: mantém a direção
  // vira para o lado dominante; quase na diagonal, mantém a direção de antes (sem tremer entre duas)
  let d4 = ult.d4;
  if (Math.abs(dx) > Math.abs(dy) * 1.3) d4 = dx > 0 ? 'l' : 'o';
  else if (Math.abs(dy) > Math.abs(dx) * 1.3) d4 = dy > 0 ? 's' : 'n';
  direcoes.set(chave, { x, y, d4 });
  if (direcoes.size > 4000) direcoes.clear();
  return d4;
}
/** Ação do desenho pela situação do colono (lib/vida.ts) — sem inventar atividade. */
function acaoDoColono(s) {
  if (s.andando) return 'anda';
  if (s.carga) return 'carga';
  if (s.acao === 'escava') return 'escava';
  if (s.acao === 'agacha') return 'agacha';
  if (s.acao === 'faisca' || s.acao === 'reforma') return 'trabalho';
  if (s.acao === 'tablet') return 'tablet';
  if (s.acao === 'ceu') return 'ceu';
  if (s.tipo === 'praca' || s.tipo === 'visita' || s.tipo === 'recebe' || s.parceiro) return 'conversa';
  return 'parado';
}

// ================================================================== ROBÔS (peças mecânicas comuns)
/** Chapa de metal pintada: degradê de cima (luz) para baixo, fio de luz na borda de cima e contorno escuro. */
function chapa(c, x, y, w, h, r, cor) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, tom(cor, 1.18)); g.addColorStop(0.55, cor); g.addColorStop(1, tom(cor, 0.7));
  arred(c, x, y, w, h, r, g);
  ret(c, x + r * 0.6, y + 0.18, w - r * 1.2, 0.22, 'rgba(255,255,255,0.5)');
  contorno(c, x, y, w, h, r, 'rgba(28,30,38,0.6)', 0.22);
}
function parafusos(c, x0, x1, y, passo = 1.6) { for (let x = x0; x <= x1 + 0.01; x += passo) { elipse(c, x, y, 0.16, 0.16, 'rgba(30,32,40,0.6)'); elipse(c, x - 0.05, y - 0.05, 0.07, 0.07, 'rgba(255,255,255,0.5)'); } }
/** Roda com pneu de cravos (os cravos giram), aro, cubo e parafusos. */
function roda(c, x, y, r, giro) {
  elipse(c, x, y, r, r, '#23262e');
  for (let i = 0; i < 10; i++) { const a = giro + i * Math.PI / 5; elipse(c, x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93, r * 0.16, r * 0.16, '#3a3f4b'); }
  elipse(c, x, y, r * 0.66, r * 0.66, '#6d7587'); elipse(c, x - r * 0.08, y - r * 0.08, r * 0.55, r * 0.55, '#b5bcc9');
  for (let i = 0; i < 5; i++) { const a = giro + i * 1.2566; elipse(c, x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.07, r * 0.07, '#4a505e'); }
  elipse(c, x, y, r * 0.18, r * 0.18, '#3a3f4b');
}
function ledEstado(c, x, y, t, vel = 2) { const on = Math.floor(t * vel) % 2 === 0; if (on) elipse(c, x, y, 0.7, 0.7, 'rgba(86,214,138,0.35)'); elipse(c, x, y, 0.32, 0.32, on ? PAL.verde : '#1f5c35'); }
function farolRobo(c, x, y, d) { elipse(c, x, y, 0.55, 0.45, '#fff6c8'); c.save(); c.globalAlpha *= 0.18; poli(c, [[x, y - 0.4], [x + d * 5, y - 1.6], [x + d * 5, y + 1.6], [x, y + 0.4]], '#fff6c8'); c.restore(); }

// ================================================================== ROBÔ FORMIGA (6 rodas, articulado)
/** R-02 Formiga: rover de 6 rodas com suspensão de balancim (as rodas sobem e descem no terreno), convés de
 * células solares, gerador com aletas atrás, mastro com a cabeça de câmera estéreo que vira, braço de 2 juntas
 * com a ferramenta e luzes de estado. Âncora = centro do chão. */
function formigaNova(c, x, y, dir, t, o = {}) {
  const d = dir < 0 ? -1 : 1, anda = !!o.anda, giro = anda ? t * 9 * d : 0;
  c.save(); c.globalAlpha = o.vis ?? 1;
  sombraNova(c, x, y, 7.5, 1.6);
  const rodas = [-4.6, 0, 4.6];
  const sobe = (i) => anda ? Math.max(0, Math.sin(t * 6 + i * 2.1)) * 0.6 : 0;
  // balancins: barra principal (rocker) e o bogie das rodas de trás, com as juntas
  const yb = y - 3.6;
  linha(c, x - 4.6 * d, y - 1.4 - sobe(0), x + 0.4 * d, yb, 0.7, '#5d6575');
  linha(c, x + 0.4 * d, yb, x + 2.3 * d, y - 2.4, 0.7, '#5d6575');
  linha(c, x + 2.3 * d, y - 2.4, x, y - 1.4 - sobe(1), 0.6, '#5d6575'); linha(c, x + 2.3 * d, y - 2.4, x + 4.6 * d, y - 1.4 - sobe(2), 0.6, '#5d6575');
  elipse(c, x + 0.4 * d, yb, 0.55, 0.55, '#3a3f4b'); elipse(c, x + 2.3 * d, y - 2.4, 0.45, 0.45, '#3a3f4b');
  for (let i = 0; i < 3; i++) roda(c, x + rodas[i] * d, y - 1.3 - sobe(i), 1.3, giro + i);
  // chassi: caixa com convés solar em cima e a lateral em painéis
  const cy = y - 4.4 + (anda ? Math.sin(t * 12) * 0.12 : 0);
  chapa(c, x - 5.6, cy - 1.4, 11.2, 2.8, 0.6, '#c9ced8');
  for (const px of [-2.8, 0, 2.8]) ret(c, x + px, cy - 1.1, 0.18, 2.3, 'rgba(50,56,70,0.4)');
  ret(c, x - 5.6, cy + 0.6, 11.2, 0.5, PAL.amarelo); for (let i = 0; i < 6; i++) ret(c, x - 5.3 + i * 1.9, cy + 0.6, 0.8, 0.5, '#2a2d36');
  parafusos(c, x - 5, x + 5, cy - 0.7, 2);
  poli(c, [[x - 5.9, cy - 1.4], [x + 5.9, cy - 1.4], [x + 5.2, cy - 3.4], [x - 5.2, cy - 3.4]], '#c9ced8');   // moldura do convés
  const gs = c.createLinearGradient(x - 5, cy - 3.2, x + 3, cy - 1.6); gs.addColorStop(0, '#2d5f94'); gs.addColorStop(1, '#152f4f');
  poli(c, [[x - 5.4, cy - 1.6], [x + 5.4, cy - 1.6], [x + 4.8, cy - 3.2], [x - 4.8, cy - 3.2]], gs);
  c.strokeStyle = 'rgba(150,205,255,0.4)'; c.lineWidth = 0.12; c.beginPath();
  for (let i = 1; i < 8; i++) { c.moveTo(x - 5.4 + i * 1.35, cy - 1.6); c.lineTo(x - 4.8 + i * 1.2, cy - 3.2); }
  c.moveTo(x - 5.1, cy - 2.4); c.lineTo(x + 5.1, cy - 2.4); c.stroke();
  // gerador (RTG) com aletas atrás
  const gx = x - d * 6.4;
  chapa(c, gx - 1, cy - 2.8, 2, 3.4, 0.5, '#7d8597');
  for (let i = 0; i < 4; i++) ret(c, gx - 1.5, cy - 2.4 + i * 0.85, 3, 0.3, '#5d6575');
  // mastro com a cabeça de câmera estéreo que vira (procura algo / olha para a frente)
  const mx = x + d * 2.8, olha = anda ? d : Math.sin(t * 0.8 + x) > 0 ? 1 : -1;
  linha(c, mx, cy - 3, mx, cy - 7.6, 0.55, '#5d6575'); linha(c, mx + 0.15, cy - 3, mx + 0.15, cy - 7.6, 0.15, '#c3c9d4');
  ret(c, mx - 0.6, cy - 5.2, 1.2, 0.5, '#3a3f4b');
  chapa(c, mx - 1.7, cy - 9.3, 3.4, 1.9, 0.5, '#dfe3ea');
  elipse(c, mx + olha * 1.0, cy - 8.4, 0.55, 0.55, '#1b1e26'); elipse(c, mx + olha * 1.0, cy - 8.4, 0.3, 0.3, '#3a6ea8'); elipse(c, mx + olha * 0.9, cy - 8.5, 0.11, 0.11, '#bfe6ff');
  elipse(c, mx + olha * 0.1, cy - 8.4, 0.38, 0.38, '#1b1e26'); elipse(c, mx + olha * 0.1, cy - 8.4, 0.18, 0.18, '#7a2030');
  linha(c, mx - olha * 1, cy - 9.3, mx - olha * 1.4, cy - 11.4, 0.18, '#5d6575'); elipse(c, mx - olha * 1.4, cy - 11.5, 0.22, 0.22, PAL.vermelho);   // antena
  // braço de 2 juntas: trabalhando mexe a ferramenta, andando fica recolhido
  const bx0 = x + d * 5.4, by0 = cy - 0.2;
  const alvo = o.trabalhando ? { x: bx0 + d * (2.6 + Math.sin(t * 3) * 0.8), y: y - 0.6 } : { x: bx0 + d * 1.4, y: cy - 2.6 };
  const j = ik(bx0, by0, alvo.x, alvo.y, 2.2, 2, -d);
  linha(c, bx0, by0, j.x, j.y, 0.75, '#aeb5c2'); linha(c, j.x, j.y, alvo.x, alvo.y, 0.6, '#aeb5c2');
  linha(c, bx0, by0, j.x, j.y, 0.2, '#e8742a');   // cabo
  elipse(c, bx0, by0, 0.5, 0.5, '#3a3f4b'); elipse(c, j.x, j.y, 0.45, 0.45, '#3a3f4b');
  linha(c, alvo.x, alvo.y, alvo.x + d * 0.6, alvo.y + 0.5, 0.35, PAL.grafite); linha(c, alvo.x, alvo.y, alvo.x + d * 0.8, alvo.y - 0.1, 0.3, PAL.grafite);
  if (o.trabalhando && Math.floor(t * 8) % 2) elipse(c, alvo.x + d * 1, alvo.y + 0.4, 0.6, 0.6, 'rgba(255,220,120,0.9)');
  ledEstado(c, x - d * 4.8, cy - 0.6, t); farolRobo(c, x + d * 5.7, cy + 0.1, d);
  if (o.carregado) { arred(c, x - 2.2, cy - 5.6, 4.4, 2.6, 0.4, '#a97a4a'); ret(c, x - 2.2, cy - 5.6, 4.4, 0.6, '#c99a64'); contorno(c, x - 2.2, cy - 5.6, 4.4, 2.6, 0.4); }
  c.restore();
}


// ================================================================== PEÇAS DE CONSTRUÇÃO (mesma luz e escala em tudo)
const poli = (k, pts, cor) => { k.fillStyle = cor; k.beginPath(); pts.forEach(([a, b], i) => (i ? k.lineTo(a, b) : k.moveTo(a, b))); k.closePath(); k.fill(); };
/** Contorno fino e escuro em volta de uma forma arredondada (dá leitura de "peça" sem virar desenho de criança). */
function contorno(k, x, y, w, h, r, cor = 'rgba(38,42,54,0.5)', larg = 0.28) {
  k.strokeStyle = cor; k.lineWidth = larg; k.beginPath(); k.roundRect ? k.roundRect(x, y, w, h, r) : k.rect(x, y, w, h); k.stroke();
}
/** Bloco visto em 3/4: teto (x0, yTeto, w, prof) iluminado e a frente com altura `alt` embaixo dele.
 * Frente em painéis modulares (juntas com fio de luz, rebites, quinas reforçadas, rodapé) e teto em placas
 * com parapeito; `equip` põe no teto uma unidade de ar (ventoinha) e respiros. */
function bloco(k, x0, yTeto, w, prof, alt, teto = '#eef1f6', frente = '#cdd2da', r = 1.2, equip = true) {
  const yF = yTeto + prof - 0.5, hF = alt + 0.5;
  const gf = k.createLinearGradient(0, yF, 0, yF + hF);
  gf.addColorStop(0, tom(frente, 1.14)); gf.addColorStop(0.6, frente); gf.addColorStop(1, tom(frente, 0.76));
  arred(k, x0, yF, w, hF, r, gf);
  const passo = w > 30 ? 6 : w > 14 ? 5 : 4;
  for (let x = x0 + passo; x < x0 + w - 1; x += passo) {
    ret(k, x, yF + 0.7, 0.22, hF - 1.6, 'rgba(56,62,78,0.3)'); ret(k, x + 0.22, yF + 0.7, 0.16, hF - 1.6, 'rgba(255,255,255,0.22)');
  }
  if (alt > 7) ret(k, x0 + 0.6, yF + hF * 0.52, w - 1.2, 0.2, 'rgba(56,62,78,0.22)');
  for (let x = x0 + 1.3; x < x0 + w - 0.9; x += 2.3) elipse(k, x, yF + 1.05, 0.15, 0.15, 'rgba(60,66,82,0.6)');
  ret(k, x0 + 0.3, yF + hF - 2, w - 0.6, 1.6, '#3a3d45'); ret(k, x0 + 0.3, yF + hF - 2, w - 0.6, 0.25, '#6b6f78');   // saia grafite
  if (alt > 5) { ret(k, x0 + 0.3, yF + 2.1, w - 0.6, 0.75, PAL.laranja); ret(k, x0 + 0.3, yF + 2.85, w - 0.6, 0.2, '#9a4412'); }   // faixa laranja
  ret(k, x0, yF + 0.3, 0.6, hF - 0.8, tom(frente, 0.72)); ret(k, x0 + w - 0.6, yF + 0.3, 0.6, hF - 0.8, tom(frente, 0.58));   // quinas
  ret(k, x0, yTeto + prof + alt - 1, w, 1, 'rgba(60,40,30,0.3)');   // poeira no pé
  // teto em placas
  const g = k.createLinearGradient(x0, yTeto, x0 + w, yTeto + prof);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, teto);
  arred(k, x0, yTeto, w, prof, r, g);
  for (let x = x0 + 5; x < x0 + w - 2; x += 7) ret(k, x, yTeto + 0.7, 0.2, prof - 1.3, 'rgba(120,128,146,0.28)');
  if (prof > 5) ret(k, x0 + 0.8, yTeto + prof * 0.5, w - 1.6, 0.2, 'rgba(120,128,146,0.22)');
  ret(k, x0 + r, yTeto + 0.15, w - 2 * r, 0.3, 'rgba(255,255,255,0.85)');   // parapeito
  ret(k, x0 + r, yTeto + prof - 0.3, w - 2 * r, 0.55, 'rgba(60,66,82,0.4)');
  if (equip && w >= 10 && prof >= 3.5) {
    const ux = x0 + w - 5.2, uy = yTeto + prof * 0.28;
    arred(k, ux, uy + 0.5, 3.8, 2.2, 0.4, '#9aa2b2'); arred(k, ux, uy, 3.8, 1.6, 0.4, '#dfe3ea');   // unidade de ar
    elipse(k, ux + 1.9, uy + 0.8, 1.05, 0.55, '#4a505e'); linha(k, ux + 0.95, uy + 0.8, ux + 2.85, uy + 0.8, 0.12, '#9aa2b2'); linha(k, ux + 1.9, uy + 0.3, ux + 1.9, uy + 1.3, 0.12, '#9aa2b2');
    for (const vx of [x0 + 2.4, x0 + 4.4]) { ret(k, vx - 0.45, uy - 0.6, 0.9, 1.6, '#aeb5c2'); elipse(k, vx, uy - 0.6, 0.45, 0.2, '#5d6575'); }   // respiros
  }
  contorno(k, x0, yTeto, w, prof + alt, r, 'rgba(18,20,26,0.8)', 0.38);
}
function juntas(k, x0, y0, w, h, passo, cor = 'rgba(70,76,90,0.3)') { for (let x = x0 + passo; x < x0 + w - 0.5; x += passo) ret(k, x, y0, 0.25, h, cor); }
function tanqueV(k, cx, yBase, r, h, cor = '#e8ebf1', faixa = null) {
  const g = k.createLinearGradient(cx - r, 0, cx + r, 0);
  g.addColorStop(0, tom(cor, 1.08)); g.addColorStop(0.3, tom(cor, 1.15)); g.addColorStop(0.5, cor); g.addColorStop(1, tom(cor, 0.6));
  elipse(k, cx, yBase, r, r * 0.38, tom(cor, 0.55));
  k.fillStyle = g; k.fillRect(cx - r, yBase - h, 2 * r, h);
  for (let i = 1; i < 4 && h > 6; i++) ret(k, cx - r, yBase - h * i / 4, 2 * r, 0.22, 'rgba(60,66,82,0.28)');   // anéis soldados
  if (faixa) { k.fillStyle = faixa; k.fillRect(cx - r, yBase - h * 0.45, 2 * r, Math.max(0.6, h * 0.08)); }
  if (h > 8) { for (let yy = yBase - 1; yy > yBase - h + 1; yy -= 1.1) ret(k, cx + r * 0.55, yy, r * 0.28, 0.18, 'rgba(60,66,82,0.55)'); linha(k, cx + r * 0.55, yBase, cx + r * 0.55, yBase - h, 0.14, 'rgba(60,66,82,0.55)'); linha(k, cx + r * 0.83, yBase, cx + r * 0.83, yBase - h, 0.14, 'rgba(60,66,82,0.55)'); }   // escadinha
  elipse(k, cx, yBase - h, r, r * 0.38, tom(cor, 1.12));
  elipse(k, cx, yBase - h, r * 0.82, r * 0.29, tom(cor, 0.95));
  elipse(k, cx - r * 0.25, yBase - h - r * 0.05, r * 0.45, r * 0.13, 'rgba(255,255,255,0.55)');
  elipse(k, cx + r * 0.2, yBase - h, r * 0.18, r * 0.09, PAL.metalEsc);   // válvula do topo
  k.strokeStyle = 'rgba(38,42,54,0.45)'; k.lineWidth = 0.25; k.strokeRect(cx - r, yBase - h, 2 * r, h);
}
function esfera(k, cx, cy, r, cor) {
  const g = k.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r);
  g.addColorStop(0, tom(cor, 1.35)); g.addColorStop(0.55, cor); g.addColorStop(1, tom(cor, 0.55));
  k.fillStyle = g; k.beginPath(); k.arc(cx, cy, r, 0, Math.PI * 2); k.fill();
  k.strokeStyle = 'rgba(60,66,82,0.3)'; k.lineWidth = 0.2;   // costuras das chapas (meridianos e paralelos)
  for (const f of [-0.5, 0, 0.5]) { k.beginPath(); k.ellipse(cx, cy, r * Math.cos(Math.asin(f)), r * 0.25 * Math.cos(Math.asin(f)), 0, 0, Math.PI); k.stroke(); }
  for (const f of [0.35, 0.75]) { k.beginPath(); k.ellipse(cx, cy, r * f, r, 0, -Math.PI / 2, Math.PI / 2); k.stroke(); k.beginPath(); k.ellipse(cx, cy, r * f, r, 0, Math.PI / 2, Math.PI * 1.5); k.stroke(); }
  elipse(k, cx - r * 0.42, cy - r * 0.48, r * 0.22, r * 0.14, 'rgba(255,255,255,0.6)');
  k.strokeStyle = 'rgba(38,42,54,0.45)'; k.lineWidth = 0.28; k.beginPath(); k.arc(cx, cy, r, 0, Math.PI * 2); k.stroke();
}
/** Gomos alternados de uma cúpula (meridianos de verdade): pinta os gomos pares de `cor`. */
function gomosCupula(k, cx, yb, rx, ry, n, cor) {
  const mer = (u) => { const p = []; for (let i = 0; i <= 10; i++) { const v = i / 10; p.push([cx + u * rx * Math.sqrt(1 - v * v), yb - ry * v]); } return p; };
  k.fillStyle = cor;
  for (let i = 0; i < n; i += 2) {
    const u0 = Math.cos(Math.PI * (1 - i / n)), u1 = Math.cos(Math.PI * (1 - (i + 1) / n));
    const a = mer(u0), b = mer(u1).reverse();
    k.beginPath(); [...a, ...b].forEach(([px, py], j) => (j ? k.lineTo(px, py) : k.moveTo(px, py))); k.closePath(); k.fill();
  }
}
function domo(k, cx, yBase, rx, ry, cor, alfa = 1, gomos = false, corGomo = 'rgba(232,116,42,0.85)') {
  k.save(); k.globalAlpha = alfa;
  const g = k.createRadialGradient(cx - rx * 0.4, yBase - ry * 0.8, rx * 0.05, cx, yBase - ry * 0.3, rx * 1.1);
  g.addColorStop(0, tom(cor, 1.4)); g.addColorStop(0.6, cor); g.addColorStop(1, tom(cor, 0.6));
  k.fillStyle = g; k.beginPath(); k.ellipse(cx, yBase, rx, ry, 0, Math.PI, Math.PI * 2); k.closePath(); k.fill();
  k.save(); k.clip();   // gomos e anéis da cúpula
  if (gomos) {   // gomos alternados em laranja (modelo do dono) e um anel de janelas
    gomosCupula(k, cx, yBase, rx, ry, 8, corGomo);
    k.fillStyle = 'rgba(255,255,255,0.18)'; k.fillRect(cx - rx, yBase - ry, rx * 0.8, ry);
  }
  k.strokeStyle = 'rgba(70,78,96,0.28)'; k.lineWidth = 0.22;
  for (let i = 1; i < 8; i++) { const f = -1 + i / 4; k.beginPath(); k.ellipse(cx, yBase, Math.abs(rx * f) + 0.01, ry, 0, Math.PI, Math.PI * 2); k.stroke(); }
  for (const f of [0.35, 0.7]) { k.beginPath(); k.ellipse(cx, yBase - ry * f, rx * Math.sqrt(1 - f * f), ry * 0.2, 0, 0, Math.PI * 2); k.stroke(); }
  k.restore();
  k.strokeStyle = 'rgba(38,42,54,0.45)'; k.lineWidth = 0.28; k.beginPath(); k.ellipse(cx, yBase, rx, ry, 0, Math.PI, Math.PI * 2); k.stroke();
  k.restore();
  elipse(k, cx, yBase, rx, ry * 0.18, 'rgba(70,76,90,0.35)');
}
function painelSolar(k, x, y, w, h, haste = 2) {
  if (haste > 0) {   // estrutura: duas pernas e a trave de trás
    linha(k, x + w * 0.25, y + h, x + w * 0.25, y + h + haste, 0.45, PAL.metalEsc); linha(k, x + w * 0.75, y + h, x + w * 0.75, y + h + haste, 0.45, PAL.metalEsc);
    linha(k, x + w * 0.3, y + h * 0.3, x + w * 0.3, y + h + haste * 0.7, 0.3, '#4a505e'); linha(k, x + w * 0.7, y + h * 0.3, x + w * 0.7, y + h + haste * 0.7, 0.3, '#4a505e');
  }
  poli(k, [[x - 0.25, y + h + 0.25], [x + w + 0.25, y + h + 0.25], [x + w - 0.6, y - 0.2], [x + 0.6, y - 0.2]], '#c9ced8');   // moldura de alumínio
  const g = k.createLinearGradient(x, y, x + w * 0.6, y + h);
  g.addColorStop(0, '#2d5f94'); g.addColorStop(0.5, '#1d3f66'); g.addColorStop(1, '#152f4f');
  poli(k, [[x, y + h], [x + w, y + h], [x + w - 0.8, y], [x + 0.8, y]], g);
  k.strokeStyle = 'rgba(150,205,255,0.4)'; k.lineWidth = 0.15; k.beginPath();
  const nl = Math.max(3, Math.round(h / 1.6)), nc = Math.max(4, Math.round(w / 1.8));
  for (let i = 1; i < nl; i++) { const f = i / nl; k.moveTo(x + 0.8 * (1 - f) + 0.01, y + h * f); k.lineTo(x + w - 0.8 * (1 - f), y + h * f); }
  for (let i = 1; i < nc; i++) { const f = i / nc; k.moveTo(x + w * f, y + h); k.lineTo(x + 0.8 + (w - 1.6) * f, y); }
  k.stroke();
  poli(k, [[x + 0.9, y + 0.15], [x + w * 0.45, y + 0.15], [x + w * 0.3, y + h * 0.55], [x + 0.6, y + h * 0.55]], 'rgba(255,255,255,0.13)');   // reflexo do céu
  ret(k, x + w - 1.6, y + h + 0.3, 1.2, 0.6, '#3a3f4b');   // caixinha de junção
}
function tubo(k, pts, larg = 1, cor = PAL.metal) {
  k.lineJoin = 'round'; k.lineCap = 'round';
  k.strokeStyle = tom(cor, 0.55); k.lineWidth = larg; k.beginPath(); pts.forEach(([a, b], i) => (i ? k.lineTo(a, b) : k.moveTo(a, b))); k.stroke();
  k.strokeStyle = tom(cor, 1.25); k.lineWidth = larg * 0.35; k.beginPath(); pts.forEach(([a, b], i) => (i ? k.lineTo(a, b - larg * 0.2) : k.moveTo(a, b - larg * 0.2))); k.stroke();
  for (let i = 1; i < pts.length; i++) {   // flanges nas emendas e no meio dos trechos longos
    const [a, b] = pts[i - 1], [c2, d2] = pts[i], n = Math.max(1, Math.floor(Math.hypot(c2 - a, d2 - b) / 6));
    for (let j = 1; j <= n; j++) { const f = j / (n + 1), fx = a + (c2 - a) * f, fy = b + (d2 - b) * f, hor = Math.abs(c2 - a) > Math.abs(d2 - b);
      ret(k, fx - (hor ? 0.25 : larg * 0.7), fy - (hor ? larg * 0.7 : 0.25), hor ? 0.5 : larg * 1.4, hor ? larg * 1.4 : 0.5, tom(cor, 0.7)); }
  }
}
/** Porta de eclusa: batente com listras de atenção, folha com visor, teclado com luz e degrau. */
function porta(k, x, y, w, h, luz = false) {
  arred(k, x - 0.8, y - 0.8, w + 1.6, h + 0.8, 0.8, '#8e96a6');
  for (let i = 0; i < Math.floor(h / 1.2); i++) { ret(k, x - 0.75, y + i * 1.2, 0.5, 0.6, PAL.amarelo); ret(k, x + w + 0.25, y + i * 1.2 + 0.6, 0.5, 0.6, PAL.amarelo); }
  arred(k, x - 0.25, y - 0.25, w + 0.5, h + 0.25, 0.6, PAL.grafiteEsc);
  const g = k.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#5a6172'); g.addColorStop(1, '#3a3f4b');
  arred(k, x, y, w, h, 0.5, g);
  ret(k, x + w / 2 - 0.08, y + 0.3, 0.16, h - 0.3, 'rgba(20,22,28,0.6)');   // folha dupla
  arred(k, x + w * 0.2, y + h * 0.14, w * 0.6, h * 0.2, 0.3, luz ? 'rgba(255,207,122,0.9)' : 'rgba(110,160,210,0.6)');
  ret(k, x + w * 0.22, y + h * 0.15, w * 0.2, h * 0.06, 'rgba(255,255,255,0.45)');
  ret(k, x + w + 0.9, y + h * 0.4, 0.8, 1.1, '#2a2f3a'); elipse(k, x + w + 1.3, y + h * 0.4 + 0.35, 0.18, 0.18, luz ? PAL.verde : '#c0392b');   // teclado
  ret(k, x - 1, y + h, w + 2, 0.55, '#c3c9d4'); ret(k, x - 1, y + h + 0.55, w + 2, 0.25, 'rgba(40,30,25,0.45)');   // degrau
}
function janelas(k, x, y, n, passo, w, h, luz) {
  for (let i = 0; i < n; i++) {
    const xi = x + i * passo;
    if (luz) { k.globalAlpha = 0.25; elipse(k, xi + w / 2, y + h / 2, w * 0.9, h * 1.1, '#ffcf7a'); k.globalAlpha = 1; }
    arred(k, xi - 0.45, y - 0.45, w + 0.9, h + 0.9, 0.5, PAL.metalEsc);
    arred(k, xi - 0.2, y - 0.2, w + 0.4, h + 0.4, 0.4, '#c9ced8');
    const g = k.createLinearGradient(xi, y, xi, y + h);
    if (luz) { g.addColorStop(0, '#ffe7b0'); g.addColorStop(1, '#f5b85a'); } else { g.addColorStop(0, '#3d5f86'); g.addColorStop(1, PAL.vidro); }
    ret(k, xi, y, w, h, g);
    k.save(); k.beginPath(); k.rect(xi, y, w, h); k.clip();
    poli(k, [[xi + w * 0.1, y + h], [xi + w * 0.35, y + h], [xi + w * 0.75, y], [xi + w * 0.5, y]], luz ? 'rgba(255,250,230,0.45)' : 'rgba(170,215,250,0.35)');   // reflexo
    k.restore();
    ret(k, xi - 0.4, y + h + 0.45, w + 0.8, 0.35, 'rgba(255,255,255,0.6)');   // peitoril
  }
}
function rotulo(k, x, y, texto, tam = 2.6, cor = '#2b3140') { k.fillStyle = cor; k.font = `bold ${tam}px system-ui, sans-serif`; k.textAlign = 'left'; k.fillText(texto, x, y); }
function antena(k, x, yBase, alt) { linha(k, x, yBase, x, yBase - alt, 0.4, PAL.metalEsc); for (let i = 1; i < 3; i++) linha(k, x - 0.8, yBase - alt * i / 3, x + 0.8, yBase - alt * i / 3, 0.2, PAL.metalEsc); elipse(k, x, yBase - alt, 0.5, 0.5, PAL.vermelho); }
function parabolica(k, x, y, r, ang = -0.5) {
  linha(k, x, y + r * 0.2, x, y + r * 0.9, 0.5, PAL.metalEsc);   // pedestal
  k.fillStyle = '#9aa2b2'; k.beginPath(); k.ellipse(x + 0.2, y + 0.25, r, r * 0.52, ang, 0, Math.PI * 2); k.fill();
  k.fillStyle = '#eef1f5'; k.beginPath(); k.ellipse(x, y, r, r * 0.52, ang, 0, Math.PI * 2); k.fill();
  k.fillStyle = '#b9c0cd'; k.beginPath(); k.ellipse(x + r * 0.1, y + r * 0.08, r * 0.7, r * 0.32, ang, 0, Math.PI * 2); k.fill();
  k.strokeStyle = 'rgba(90,98,115,0.35)'; k.lineWidth = 0.15; k.beginPath(); k.ellipse(x + r * 0.05, y + r * 0.04, r * 0.85, r * 0.42, ang, 0, Math.PI * 2); k.stroke();
  linha(k, x - r * 0.5, y + r * 0.15, x + r * 0.5, y - r * 0.55, 0.2, PAL.metalEsc); linha(k, x + r * 0.6, y + r * 0.05, x + r * 0.5, y - r * 0.55, 0.2, PAL.metalEsc);
  elipse(k, x + r * 0.5, y - r * 0.58, 0.45, 0.35, PAL.grafite);   // receptor
}
/** Miudezas no chão em volta dos prédios: caixotes, tambores, bobina de cabo e cone. tipo 0..3. */
function miudeza(k, x, y, tipo) {
  if (tipo === 0) { arred(k, x - 1.6, y - 2.6, 3.2, 2.6, 0.3, '#a97a4a'); ret(k, x - 1.6, y - 2.6, 3.2, 0.7, '#c99a64'); linha(k, x - 1.4, y - 0.3, x + 1.4, y - 1.9, 0.2, '#7a5634'); contorno(k, x - 1.6, y - 2.6, 3.2, 2.6, 0.3); }
  else if (tipo === 1) { tanqueV(k, x, y, 1, 2.6, '#e8742a', '#3a3f4b'); }
  else if (tipo === 2) { elipse(k, x, y - 1.1, 1.5, 1.4, '#8a5a34'); elipse(k, x, y - 1.1, 1.1, 1, '#3a3f4b'); elipse(k, x, y - 1.1, 0.45, 0.4, '#c99a64'); }
  else { poli(k, [[x - 0.9, y], [x, y - 2.6], [x + 0.9, y]], PAL.laranja); ret(k, x - 0.55, y - 1.3, 1.1, 0.4, '#fff'); }
}
/** Plataforma de concreto escura onde cada prédio fica (modelo do dono 11/12): topo em placas com borda clara,
 * espessura na frente, faixa amarela tracejada, ralos e luzes nos cantos. Ocupa a área (0..W, 0..H). */
function plataforma(k, W, H, pouso = false, topo = 0.42) {   // topo: fração da área onde a plataforma começa (o prédio sobe atrás)
  const x = 0.5, y = 1.5 + (H - 3.2) * topo, w = W - 1, h = (H - 3.2) * (1 - topo), esp = 2.2;
  ret(k, x + 2, y + h + esp - 0.6, w, 2.2, 'rgba(30,10,5,0.32)');   // sombra no chão
  const gf = k.createLinearGradient(0, y + h - 1, 0, y + h + esp);
  gf.addColorStop(0, '#5d6068'); gf.addColorStop(1, '#2f3137');
  arred(k, x, y + h - 1, w, esp + 1, 0.8, gf);
  for (let xx = x + 6; xx < x + w - 2; xx += 8) ret(k, xx, y + h, 0.2, esp - 0.3, 'rgba(15,16,20,0.5)');
  const gt = k.createLinearGradient(x, y, x + w, y + h);
  gt.addColorStop(0, '#7b7f88'); gt.addColorStop(1, '#5f636c');
  arred(k, x, y, w, h, 1.4, gt);
  arred(k, x + 1.3, y + 1.3, w - 2.6, h - 2.6, 0.8, '#666a73');
  k.strokeStyle = 'rgba(40,42,50,0.35)'; k.lineWidth = 0.18; k.beginPath();
  for (let xx = x + 1.3 + 8; xx < x + w - 2; xx += 8) { k.moveTo(xx, y + 1.3); k.lineTo(xx, y + h - 1.3); }
  for (let yy = y + 1.3 + 8; yy < y + h - 2; yy += 8) { k.moveTo(x + 1.3, yy); k.lineTo(x + w - 1.3, yy); }
  k.stroke();
  for (let i = 0; i < 14; i++) { const px = x + 2 + hash2(W, i, 61) * (w - 4), py = y + 2 + hash2(H, i, 62) * (h - 4); elipse(k, px, py, 0.6 + hash2(i, W, 63) * 1.4, 0.4 + hash2(i, H, 64) * 0.8, 'rgba(160,90,60,0.18)'); }   // poeira marciana
  ret(k, x + 0.4, y + 0.3, w - 0.8, 0.35, 'rgba(255,255,255,0.4)');
  k.strokeStyle = 'rgba(242,194,48,0.85)'; k.lineWidth = 0.35; k.setLineDash([1.6, 1.1]);
  k.strokeRect(x + 2, y + 2, w - 4, h - 4); k.setLineDash([]);
  if (pouso) {   // marca de pouso: círculo amarelo com H
    const cx = W / 2, cy = y + h * 0.55;
    k.strokeStyle = 'rgba(242,194,48,0.9)'; k.lineWidth = 0.7; k.beginPath(); k.ellipse(cx, cy, w * 0.36, h * 0.34, 0, 0, Math.PI * 2); k.stroke();
  }
  k.strokeStyle = 'rgba(20,22,28,0.7)'; k.lineWidth = 0.3; k.beginPath(); k.roundRect ? k.roundRect(x, y, w, h + esp, 1.4) : k.rect(x, y, w, h + esp); k.stroke();
  for (const [lx, ly] of [[x + 1.2, y + 1.2], [x + w - 1.2, y + 1.2], [x + 1.2, y + h - 1.2], [x + w - 1.2, y + h - 1.2]]) {   // luzes dos cantos
    elipse(k, lx, ly, 1.6, 1.1, 'rgba(255,200,110,0.22)'); ret(k, lx - 0.3, ly - 2.2, 0.6, 2.2, '#3a3d45'); elipse(k, lx, ly - 2.3, 0.55, 0.45, '#ffd98a');
  }
}
function lajeConcreto(k, W, H) { plataforma(k, W, H); }

// ================================================================== PRÉDIOS DA COLÔNIA
/**
 * Prédio de uma obra da colônia (lib/colonia.json: tipo, x, y, w, h em casas), com o progresso REAL:
 * p = 0 só a demarcação; 0 < p < 1 sobe de baixo para cima com andaimes; p = 1 pronto. `energia`: janelas e
 * luzes acesas (fazenda solar pronta). `o.semPlataforma` (capa do site): só o prédio, sem a plataforma de concreto. Âncora = canto de cima à esquerda da área (igual ao desenho antigo).
 */
function predioNovo(c, o, p, energia, esc, t) {
  if (o.tipo === 'laboratorio' || o.slug === 'laboratorio') return laboratorioNovo(c, o.x * 16, o.y * 16, p, esc, t);
  const W = o.w * 16, H = o.h * 16, x = o.x * 16, y = o.y * 16;
  const fase = p >= 1 ? 1 : Math.round(p * 20) / 20;
  const pintar = PINTORES[o.tipo] || PINTORES.generico;
  const caixa = { x: -14, y: -70, w: W + 28, h: H + 84 };
  desenharGuardado(c, x, y, `pred|${o.tipo}|${W}x${H}|${fase}|${energia ? 1 : 0}${o.semPlataforma ? '|solto' : ''}`, caixa, esc, (k) => {
    if (fase > 0 && !o.semPlataforma) plataforma(k, W, H, false, o.tipo === 'solar' ? 0 : o.tipo === 'antena' ? 0.55 : 0.42);
    if (o.tipo !== 'solar') sombraElip(k, W / 2, H - 3, W / 2 - 2, 3.2);   // painéis no chão não fazem sombra de prédio
    if (fase <= 0) { demarcacaoNova(k, W, H); return; }
    const topo = fase >= 1 ? -200 : H - (H + 60) * Math.min(1, fase / 0.85);
    k.save(); k.beginPath(); k.rect(-40, topo, W + 80, 400); k.clip();
    pintar(k, W, H, energia);
    k.restore();
    if (fase < 1) andaimes(k, W, H, topo);
  });
  const viva = VIVOS[o.tipo];
  if (viva && p >= 1) viva(c, x, y, W, H, t, energia);
}
function demarcacaoNova(k, W, H) {
  k.strokeStyle = PAL.amarelo; k.lineWidth = 0.5; k.setLineDash([1.6, 1]);
  k.strokeRect(1, 4, W - 2, H - 6); k.setLineDash([]);
  for (const [a, b] of [[1, 4], [W - 1, 4], [1, H - 2], [W - 1, H - 2]]) { linha(k, a, b, a, b - 3, 0.5, PAL.laranja); }
}
function andaimes(k, W, H, topo) {
  const t0 = Math.max(topo - 2, -30);
  k.strokeStyle = '#d9a43a'; k.lineWidth = 0.55;
  for (let x = 4; x <= W - 4; x += 8) { k.beginPath(); k.moveTo(x, H - 3); k.lineTo(x, t0); k.stroke(); }
  for (let yy = H - 5; yy > t0; yy -= 7) { k.beginPath(); k.moveTo(4, yy); k.lineTo(W - 4, yy); k.stroke(); }
  k.strokeStyle = 'rgba(217,164,58,0.55)'; k.lineWidth = 0.3;
  for (let x = 4; x < W - 8; x += 8) for (let yy = H - 5; yy > t0 + 7; yy -= 7) { k.beginPath(); k.moveTo(x, yy); k.lineTo(x + 8, yy - 7); k.stroke(); }
  for (const cx of [-1, W + 1]) { poli(k, [[cx - 1.3, H + 1], [cx, H - 2.5], [cx + 1.3, H + 1]], PAL.laranja); ret(k, cx - 0.8, H - 1, 1.6, 0.5, '#fff'); }
}

const PINTORES = {
  // ---- fazenda solar: fileiras de painéis com moldura e pernas, passarela entre as fileiras, inversores e a calha de cabos
  solar(k, W, H) {
    for (let r = 0; r < 4; r++) {
      ret(k, 1, 15.4 + r * 17.5, W - 16, 1.4, 'rgba(70,40,28,0.18)');   // passarela batida
      for (let i = 0; i < 6; i++) painelSolar(k, 2 + i * 15.4, 6 + r * 17.5, 13, 7.5, 2.6);
      ret(k, 2, 16.6 + r * 17.5, 6 * 15.4 - 4, 0.45, '#3a3f4b');   // calha de cabos da fileira
    }
    ret(k, W - 13.5, 8, 0.45, H - 14, '#3a3f4b');
    for (const [i, yy] of [[0, H - 12], [1, H - 30]]) {
      bloco(k, W - 12, yy, 10, 4, 5, '#e6e9ef', '#9aa2b2', 0.8, false);
      ret(k, W - 10.5, yy + 5.5, 2, 1, i ? PAL.amarelo : PAL.verde); ret(k, W - 7.5, yy + 5, 4, 2.8, '#2a3140');
      for (let j = 0; j < 4; j++) ret(k, W - 7.2, yy + 5.4 + j * 0.6, 3.4, 0.2, '#5d6575');   // grade de ventilação
      poli(k, [[W - 11, yy + 8.6], [W - 9.6, yy + 6.6], [W - 8.2, yy + 8.6]], PAL.amarelo); ret(k, W - 9.75, yy + 7.3, 0.3, 0.8, '#222');   // aviso de alta tensão
    }
    tubo(k, [[W - 7, H - 2], [W - 7, H + 1], [-2, H + 1]], 0.6, PAL.grafite);
    miudeza(k, W - 3, H - 18, 2);
  },
  // ---- estufa: abóbada de vidro com nervuras sobre mureta de metal, canteiros com plantas de alturas diferentes,
  // tomates, luz de cultivo, irrigação, módulo de entrada, caixa d'água e o tubo de ar
  estufa(k, W, H, en) {
    const x0 = 4, x1 = W - 14, base = H - 4, alt = 22, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
    const gm = k.createLinearGradient(0, base - 3, 0, base); gm.addColorStop(0, '#c3c9d4'); gm.addColorStop(1, '#7d8597');
    arred(k, x0 - 0.8, base - 3, x1 - x0 + 1.6, 3.4, 0.6, gm);   // mureta
    for (let i = 0; i < 12; i++) elipse(k, x0 + 1 + i * ((x1 - x0 - 2) / 11), base - 1.5, 0.15, 0.15, '#4a505e');
    k.save(); k.beginPath(); k.ellipse(cx, base - alt * 0.45 - 3, rx, alt * 0.75, 0, Math.PI, Math.PI * 2); k.rect(x0, base - alt * 0.45 - 3, x1 - x0, alt * 0.45); k.clip();
    const fundo = k.createLinearGradient(0, base - alt * 1.3, 0, base); fundo.addColorStop(0, '#24442d'); fundo.addColorStop(1, '#3b6b45');
    k.fillStyle = fundo; k.fillRect(x0, base - alt * 1.3, x1 - x0, alt * 1.3);
    for (let r = 0; r < 4; r++) {
      const yy = base - 5 - r * 4.4;
      ret(k, x0 + 1.5, yy + 0.6, x1 - x0 - 3, 1, '#5a3d2a');   // canteiro de terra
      for (let i = 0; i < 14; i++) {
        const px = x0 + 2.5 + i * ((x1 - x0 - 5) / 13), hp = 1.4 + hash2(i, r, 7) * 1.8;
        elipse(k, px, yy - hp * 0.3, 1.25, hp * 0.6, r % 2 ? '#4fa63e' : '#6dbb52');
        elipse(k, px - 0.4, yy - hp * 0.5, 0.6, hp * 0.3, '#9bd77a');
        if (hash2(i, r, 3) > 0.7) elipse(k, px + 0.5, yy - hp * 0.2, 0.35, 0.35, '#e04f3f');   // tomate
      }
      ret(k, x0 + 1.5, yy - 2.6, x1 - x0 - 3, 0.18, 'rgba(180,220,255,0.5)');   // linha de irrigação
    }
    if (en) { k.fillStyle = 'rgba(220,120,255,0.2)'; k.fillRect(x0, base - alt * 1.3, x1 - x0, alt * 1.3); for (let i = 0; i < 3; i++) ret(k, x0 + 2, base - 21 + i * 4.5, x1 - x0 - 4, 0.35, 'rgba(255,170,255,0.7)'); }
    const vid = k.createLinearGradient(x0, base - alt * 1.2, x1, base); vid.addColorStop(0, 'rgba(225,245,255,0.6)'); vid.addColorStop(0.5, 'rgba(160,210,220,0.25)'); vid.addColorStop(1, 'rgba(110,170,180,0.4)');
    k.fillStyle = vid; k.fillRect(x0, base - alt * 1.3, x1 - x0, alt * 1.3);
    k.restore();
    const y0 = base - alt * 0.45 - 3;
    k.strokeStyle = 'rgba(240,244,250,0.95)'; k.lineWidth = 0.45;
    for (let i = 0; i <= 10; i++) { const xx = x0 + i * (x1 - x0) / 10; k.beginPath(); k.moveTo(xx, base - 3); k.lineTo(xx, y0); k.stroke(); }
    for (let i = 1; i < 10; i++) { const f = -1 + i / 5; k.beginPath(); k.ellipse(cx, y0, Math.abs(rx * f) + 0.01, alt * 0.75, 0, Math.PI, Math.PI * 2); k.stroke(); }
    for (let i = 1; i < 4; i++) { k.beginPath(); k.ellipse(cx, y0, rx, alt * 0.75 * (i / 4) + 0.01, 0, Math.PI, Math.PI * 2); k.stroke(); }
    k.lineWidth = 0.7; k.beginPath(); k.ellipse(cx, y0, rx, alt * 0.75, 0, Math.PI, Math.PI * 2); k.stroke();
    k.lineWidth = 0.6; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y0); k.stroke();
    elipse(k, cx - 10, base - alt * 0.95 - 3, 9, 1.8, 'rgba(255,255,255,0.4)');
    elipse(k, cx + 8, base - alt * 0.7 - 3, 4, 1, 'rgba(255,255,255,0.25)');
    k.strokeStyle = 'rgba(38,42,54,0.45)'; k.lineWidth = 0.3; k.beginPath(); k.ellipse(cx, y0, rx, alt * 0.75, 0, Math.PI, Math.PI * 2); k.stroke();
    tubo(k, [[cx, y0 - alt * 0.75], [cx, y0 - alt * 0.75 - 2]], 0.9); elipse(k, cx, y0 - alt * 0.75 - 2.4, 0.9, 0.4, '#dfe3ea');   // exaustor no topo
    bloco(k, x1 - 1, base - 16, 12, 6, 10); porta(k, x1 + 2.5, base - 8.5, 4.5, 8.2, en); rotulo(k, x1 + 0.6, base - 10.6, 'ESTUFA', 2);
    tanqueV(k, W - 3, base - 1, 2.5, 9, '#dfe6ee', '#3f8efc');
    tubo(k, [[W - 3, base - 6], [W - 5, base - 6], [W - 5, base - 3], [x1 - 1, base - 3]], 0.6, '#5b8fd6');
    miudeza(k, x0 + 2, base + 2.5, 0); miudeza(k, x0 + 6, base + 3, 0);
  },
  // ---- antena de comunicação: torre treliçada com escada e plataforma, a grande parabólica, ancoragens com estacas,
  // luz de aviação e a casinha de equipamentos com o cabo descendo
  antena(k, W, H) {
    const cx = W / 2, base = H - 8, alt = 58;
    for (const [a, b] of [[-15, 6], [15, 6], [-12, -4], [12, -4]]) {
      linha(k, cx, base - alt * 0.7, cx + a, base + b * 0.3, 0.2, 'rgba(60,60,70,0.6)');
      elipse(k, cx + a, base + b * 0.3, 0.9, 0.4, '#5d6575'); ret(k, cx + a - 0.25, base + b * 0.3 - 1, 0.5, 1, '#3a3f4b');
    }
    arred(k, cx - 6.5, base - 1.2, 13, 2.4, 0.4, '#9aa2b2');   // sapata de concreto
    k.strokeStyle = '#6d7587'; k.lineWidth = 0.8;
    k.beginPath(); k.moveTo(cx - 5, base); k.lineTo(cx - 1.4, base - alt); k.moveTo(cx + 5, base); k.lineTo(cx + 1.4, base - alt); k.stroke();
    k.strokeStyle = '#c3c9d4'; k.lineWidth = 0.25;
    k.beginPath(); k.moveTo(cx - 4.8, base); k.lineTo(cx - 1.2, base - alt); k.stroke();
    k.strokeStyle = '#7d8597'; k.lineWidth = 0.35;
    for (let i = 0; i < 12; i++) {
      const f0 = i / 12, f1 = (i + 1) / 12, w0 = 5 - 3.6 * f0, w1 = 5 - 3.6 * f1, y0 = base - alt * f0, y1 = base - alt * f1;
      k.beginPath(); k.moveTo(cx - w0, y0); k.lineTo(cx + w1, y1); k.moveTo(cx + w0, y0); k.lineTo(cx - w1, y1); k.moveTo(cx - w1, y1); k.lineTo(cx + w1, y1); k.stroke();
    }
    for (let yy = base - 1; yy > base - alt + 2; yy -= 1.3) ret(k, cx - 0.6, yy, 1.2, 0.18, '#4a505e');   // escada
    ret(k, cx - 0.65, base - alt, 0.15, alt, '#4a505e'); ret(k, cx + 0.5, base - alt, 0.15, alt, '#4a505e');
    for (const f of [0.45, 0.72]) { const ww = 5 - 3.6 * f + 2.4; ret(k, cx - ww, base - alt * f, ww * 2, 0.8, '#aeb5c2'); ret(k, cx - ww, base - alt * f - 1.4, ww * 2, 0.2, '#7d8597'); }   // plataformas com guarda-corpo
    parabolica(k, cx + 3, base - alt * 0.72, 7.5, -0.4);
    parabolica(k, cx - 3, base - alt * 0.45, 4, -2.6);
    for (const [px, py] of [[cx - 3.2, base - alt * 0.3], [cx + 2.8, base - alt * 0.86]]) { arred(k, px - 0.7, py - 2, 1.4, 4, 0.5, '#e3e7ee'); contorno(k, px - 0.7, py - 2, 1.4, 4, 0.5); }   // antenas de painel
    elipse(k, cx, base - alt - 0.6, 0.8, 0.8, PAL.vermelho);
    tubo(k, [[cx + 1, base - 2], [cx + 6, base - 2]], 0.6, PAL.grafite);
    bloco(k, cx + 6, base - 7, 12, 5, 7); porta(k, cx + 13, base - 4.5, 3.2, 6.2); ret(k, cx + 7.5, base - 1.6, 4, 0.9, PAL.laranja);
    for (let j = 0; j < 3; j++) ret(k, cx + 7.6, base - 4 + j * 0.7, 3.8, 0.3, '#5d6575');
    miudeza(k, cx - 9, base + 3, 2);
  },
  // ---- extrator de gelo: torre de perfuração com cabeçote e cabo, broca girando no poço, bomba, tanque com gelo,
  // esteira das pedras de gelo e o módulo de processamento
  gelo(k, W, H, en) {
    const base = H - 4;
    elipse(k, 13, base, 5, 1.6, '#4a2416'); elipse(k, 13, base - 0.2, 3.6, 1, '#2a120a');   // poço
    for (let i = 0; i < 6; i++) elipse(k, 9 + i * 1.6, base + 1 + (i % 2) * 0.6, 0.7, 0.45, '#cfefff');   // lascas de gelo
    k.strokeStyle = '#6d7587'; k.lineWidth = 0.8;
    k.beginPath(); k.moveTo(6, base); k.lineTo(13, base - 34); k.lineTo(20, base); k.stroke();
    k.strokeStyle = '#c3c9d4'; k.lineWidth = 0.25; k.beginPath(); k.moveTo(6.3, base); k.lineTo(13, base - 33.5); k.stroke();
    k.strokeStyle = '#7d8597'; k.lineWidth = 0.35;
    for (let i = 1; i < 6; i++) { const yy = base - i * 5.6, w2 = 7 - i * 1.15; k.beginPath(); k.moveTo(13 - w2, yy); k.lineTo(13 + w2, yy); k.moveTo(13 - w2, yy); k.lineTo(13 + w2 - 1.1, yy - 5.6); k.stroke(); }
    arred(k, 10.6, base - 36, 4.8, 3, 0.6, PAL.amarelo); ret(k, 10.6, base - 34, 4.8, 0.6, '#b8860b');   // cabeçote
    elipse(k, 13, base - 36.4, 1.2, 0.6, '#4a505e');
    ret(k, 12.4, base - 33, 1.2, 33, '#5d6575'); ret(k, 12.6, base - 33, 0.35, 33, '#9aa3b2');
    arred(k, 11, base - 9, 4, 3.4, 0.5, PAL.laranja); ret(k, 11, base - 9, 4, 0.7, '#ffa85a');   // motor
    for (let j = 0; j < 3; j++) ret(k, 11.4, base - 7.6 + j * 0.8, 3.2, 0.25, '#8a3f10');
    // bomba e tanque
    bloco(k, 19.5, base - 7, 5, 3, 4.5, '#e6e9ef', '#9aa2b2', 0.6, false); elipse(k, 22, base - 2.8, 1, 1, '#3a3f4b'); elipse(k, 22, base - 2.8, 0.5, 0.5, PAL.metal);
    tanqueV(k, 32, base - 1, 6, 17, '#e3eef6', '#5fb4e6');
    elipse(k, 32, base - 18, 5, 1.9, '#f4fbff'); for (let i = 0; i < 6; i++) elipse(k, 28.5 + i * 1.4, base - 18 + (i % 2) * 0.5, 0.8, 0.4, '#bfe6ff');
    for (let i = 0; i < 4; i++) ret(k, 27 + i * 3, base - 14, 0.4, 1.4 + (i % 2), 'rgba(230,248,255,0.9)');   // gelo escorrendo
    ret(k, 34.5, base - 12, 2.4, 1.6, '#2a3140'); ret(k, 34.8, base - 11.7, 1.8, 1, en ? '#3fd0c9' : '#28405c');   // medidor de nível
    // esteira das pedras de gelo até o processamento
    poli(k, [[37.5, base - 3], [43, base - 9], [44, base - 8.4], [38.5, base - 2.4]], '#3a3f4b');
    for (let i = 0; i < 4; i++) elipse(k, 39 + i * 1.3, base - 4.4 - i * 1.4, 0.55, 0.4, '#d6f2ff');
    bloco(k, 42, base - 16, 20, 7, 10); janelas(k, 44.5, base - 7, 3, 4.5, 2.6, 1.6, en); porta(k, 56, base - 8.2, 4, 8);
    rotulo(k, 43, base - 8.4, 'H₂O', 1.8, '#1f4f7a');
    tubo(k, [[14, base - 4], [19.5, base - 4]], 1.1); tubo(k, [[24.5, base - 4], [26, base - 4]], 1.1); tubo(k, [[38, base - 12], [42, base - 12]], 1.1, '#5b8fd6');
    miudeza(k, 3, base + 3, 1); miudeza(k, 5.6, base + 3.4, 1);
  },
  // ---- módulo de comando: base hexagonal em placas, torre de controle com vidro panorâmico e consoles,
  // mastro com bandeira, parabólica, radar (gira em VIVOS) e farol
  comando(k, W, H, en) {
    const base = H - 4, cx = W / 2;
    poli(k, [[4, base - 8], [10, base - 20], [W - 10, base - 20], [W - 4, base - 8]], '#eef1f6');
    poli(k, [[7, base - 9.5], [11, base - 18.5], [W - 11, base - 18.5], [W - 7, base - 9.5]], '#e2e6ed');
    for (let i = 1; i < 6; i++) { const f = i / 6; linha(k, 4 + (W - 8) * f, base - 8, 10 + (W - 20) * f, base - 20, 0.18, 'rgba(120,128,146,0.35)'); }
    const gf = k.createLinearGradient(0, base - 8, 0, base); gf.addColorStop(0, '#c9ced8'); gf.addColorStop(1, '#949cab');
    poli(k, [[4, base - 8], [W - 4, base - 8], [W - 4, base], [4, base]], gf);
    juntas(k, 4, base - 8, W - 8, 8, 6);
    ret(k, 4, base - 2.2, W - 8, 0.8, '#7d8597');
    for (let x = 5.2; x < W - 4.5; x += 2.3) elipse(k, x, base - 7.2, 0.15, 0.15, 'rgba(60,66,82,0.6)');
    janelas(k, 7, base - 6, 2, 5, 3, 2, en); janelas(k, W - 16, base - 6, 2, 5, 3, 2, en); porta(k, cx - 2.5, base - 7.5, 5, 7.5, en);
    bloco(k, cx - 8, base - 34, 16, 6, 12, '#eef1f6', '#a8afbd', 2, false);
    const gv = k.createLinearGradient(0, base - 26.5, 0, base - 22.5); gv.addColorStop(0, en ? '#c8f0ff' : '#3d5f86'); gv.addColorStop(1, en ? '#6fc8ee' : '#1c2f48');
    ret(k, cx - 7.4, base - 26.5, 14.8, 4, gv); ret(k, cx - 7.4, base - 26.5, 14.8, 0.8, 'rgba(255,255,255,0.45)');
    juntas(k, cx - 7.4, base - 26.5, 14.8, 4, 3.7, 'rgba(40,50,60,0.7)');
    for (let i = 0; i < 4; i++) ret(k, cx - 6.6 + i * 3.7, base - 23.6, 2, 0.7, en ? '#2a8f7a' : '#16223a');   // consoles atrás do vidro
    ret(k, cx - 8, base - 22.2, 16, 0.6, PAL.laranja);
    antena(k, cx + 5, base - 34, 12); parabolica(k, cx - 4, base - 36, 3.6);
    linha(k, W - 6, base - 8, W - 6, base - 24, 0.4, PAL.metal);   // mastro da bandeira
    // bandeira branca com o planeta Terra (dono 13/12)
    k.fillStyle = '#f7f9fc'; k.beginPath(); k.moveTo(W - 6, base - 24.2); k.quadraticCurveTo(W - 4, base - 25, W - 2.4, base - 24.2); k.quadraticCurveTo(W - 0.8, base - 23.4, W + 0.8, base - 24.2);
    k.lineTo(W + 0.8, base - 19.8); k.quadraticCurveTo(W - 0.8, base - 19, W - 2.4, base - 19.8); k.quadraticCurveTo(W - 4, base - 20.6, W - 6, base - 19.8); k.closePath(); k.fill();
    k.strokeStyle = 'rgba(60,68,84,0.55)'; k.lineWidth = 0.18; k.stroke();
    elipse(k, W - 2.6, base - 22, 1.6, 1.6, '#2f7fe0');
    k.save(); k.beginPath(); k.arc(W - 2.6, base - 22, 1.6, 0, Math.PI * 2); k.clip();
    elipse(k, W - 3.2, base - 22.6, 0.75, 0.6, '#4fbf62'); elipse(k, W - 2.9, base - 21.4, 0.4, 0.75, '#4fbf62'); elipse(k, W - 1.4, base - 22.2, 0.55, 0.9, '#4fbf62');
    ret(k, W - 4.4, base - 23.7, 3.6, 0.35, '#ffffff');
    k.restore();
    rotulo(k, 6, base - 10.5, 'COMANDO', 2.2);
    miudeza(k, 3, base + 3, 0);
  },
  // ---- gerador de oxigênio: duas esferas de armazenamento em pernas com travessas, escadinha e passarela,
  // o eletrolisador com telas e manômetros, válvulas e a tubulação com cores
  oxigenio(k, W, H, en) {
    const base = H - 4;
    for (const [cx, faixa] of [[11, '#3f8efc'], [W - 11, PAL.laranja]]) {
      for (const dx of [-6, -2, 2, 6]) linha(k, cx + dx * 0.8, base - 8, cx + dx, base, 0.7, PAL.metalEsc);
      linha(k, cx - 5.5, base - 3, cx + 5.5, base - 3, 0.35, PAL.metalEsc); linha(k, cx - 4.8, base - 3, cx + 1.6, base - 7.5, 0.25, PAL.metalEsc);
      for (const dx of [-6, -2, 2, 6]) elipse(k, cx + dx, base, 0.9, 0.35, '#3a3f4b');
      esfera(k, cx, base - 15, 9.5, '#e8ebf1');
      k.save(); k.beginPath(); k.arc(cx, base - 15, 9.5, 0, Math.PI * 2); k.clip(); ret(k, cx - 10, base - 16, 20, 1.6, faixa); k.restore();
      elipse(k, cx, base - 24.4, 1.4, 0.6, PAL.metalEsc); ret(k, cx - 0.3, base - 25.6, 0.6, 1.2, PAL.metal);   // válvula de alívio
      rotulo(k, cx - 1.6, base - 11, 'O₂', 2, '#2b3140');
    }
    bloco(k, 13, base - 12, W - 26, 5, 8, '#e6e9ef', '#9aa2b2', 1.2, false);
    ret(k, 16.5, base - 6.3, 5.6, 3.4, '#2a3140'); ret(k, 17, base - 6, 4.6, 2.8, en ? '#3fd0c9' : '#28405c');
    if (en) { linha(k, 17.3, base - 4.4, 18.4, base - 5.2, 0.2, '#e8fffb'); linha(k, 18.4, base - 5.2, 19.6, base - 4.6, 0.2, '#e8fffb'); linha(k, 19.6, base - 4.6, 21.2, base - 5.6, 0.2, '#e8fffb'); }
    for (let i = 0; i < 2; i++) { elipse(k, 24 + i * 2.4, base - 5, 0.9, 0.9, '#f4f6fa'); linha(k, 24 + i * 2.4, base - 5, 24.5 + i * 2.4, base - 5.6, 0.15, '#c0392b'); contorno(k, 23.1 + i * 2.4, base - 5.9, 1.8, 1.8, 0.9); }   // manômetros
    ret(k, 23.3, base - 3.2, 1.6, 0.7, PAL.verde); ret(k, 25.6, base - 3.2, 1.6, 0.7, PAL.amarelo);
    tubo(k, [[20, base - 12], [20, base - 15], [16, base - 15]], 1, '#5b8fd6'); tubo(k, [[W - 20, base - 12], [W - 20, base - 15], [W - 16, base - 15]], 1, '#e8a060');
    for (const vx of [20, W - 20]) { elipse(k, vx, base - 13.6, 0.9, 0.5, '#c0392b'); linha(k, vx - 0.9, base - 13.6, vx + 0.9, base - 13.6, 0.2, '#7a1f15'); }   // registros
    ret(k, W / 2 - 1, base - 20, 2, 8, PAL.metal); elipse(k, W / 2, base - 20, 1, 0.4, '#dfe3ea'); elipse(k, W / 2, base - 20, 0.6, 0.25, '#3a3f4b');
    miudeza(k, W / 2 - 4, base + 3, 1); miudeza(k, W / 2 - 1.6, base + 3.3, 1);
  },
  // ---- oficina: galpão com portão de enrolar (onde os robôs entram), painéis no teto, ponte rolante com gancho,
  // braço robótico na frente, prateleira de ferramentas, bancada com torno e caixotes
  oficina(k, W, H, en) {
    const base = H - 3;
    bloco(k, 3, base - 26, W - 6, 12, 14, '#e9ecf1', '#a9b0be', 1.2, false);
    painelSolar(k, 8, base - 25, 14, 5, 0); painelSolar(k, W - 22, base - 25, 14, 5, 0);
    for (const vx of [W / 2 - 3, W / 2, W / 2 + 3]) { ret(k, vx - 0.8, base - 23, 1.6, 2.4, '#aeb5c2'); elipse(k, vx, base - 23, 0.8, 0.35, '#5d6575'); }   // exaustores
    const pw = 16, px = W / 2 - pw / 2;
    arred(k, px - 1.2, base - 13.2, pw + 2.4, 13.2, 0.6, '#8e96a6');
    for (let i = 0; i < 10; i++) { ret(k, px - 1.15, base - 12.6 + i * 1.25, 0.6, 0.62, PAL.amarelo); ret(k, px + pw + 0.55, base - 12 + i * 1.25, 0.6, 0.62, PAL.amarelo); }
    const gp = k.createLinearGradient(0, base - 12.4, 0, base); gp.addColorStop(0, '#6b7284'); gp.addColorStop(1, '#4a505e');
    ret(k, px, base - 12.4, pw, 12.4, gp);
    for (let yy = base - 12; yy < base; yy += 1.1) { ret(k, px, yy, pw, 0.3, 'rgba(30,34,42,0.55)'); ret(k, px, yy + 0.3, pw, 0.15, 'rgba(255,255,255,0.12)'); }
    ret(k, px, base - 13.4, pw, 1.2, '#5d6575');   // caixa do rolo
    for (let i = 0; i < 6; i++) ret(k, px - 1 + i * (pw + 2) / 6, base - 0.2, (pw + 2) / 12, 0.6, PAL.grafiteEsc);
    elipse(k, px + pw + 2.2, base - 11, 0.5, 0.5, en ? '#ffb04a' : '#7a5020');   // giroflex
    janelas(k, 7, base - 10, 3, 6, 4, 2.4, en); janelas(k, W - 25, base - 10, 3, 6, 4, 2.4, en);
    rotulo(k, px + 1.5, base - 14.5, 'OFICINA', 2.4);
    // ponte rolante com o gancho
    linha(k, W - 6, base, W - 6, base - 30, 0.7, PAL.laranja); linha(k, W - 6, base - 30, W - 21, base - 30, 0.7, PAL.laranja);
    for (let xx = W - 20; xx < W - 6; xx += 1.6) linha(k, xx, base - 30, xx + 0.8, base - 29.2, 0.15, '#a8501a');
    linha(k, W - 6, base - 22, W - 12, base - 30, 0.35, PAL.laranja);
    arred(k, W - 19, base - 30.4, 2.2, 1.2, 0.3, '#3a3f4b'); linha(k, W - 18, base - 29.2, W - 18, base - 22, 0.2, PAL.grafite);
    k.strokeStyle = PAL.grafite; k.lineWidth = 0.3; k.beginPath(); k.arc(W - 18, base - 21.4, 0.6, -Math.PI * 0.1, Math.PI * 1.1); k.stroke();
    // braço robótico de solda na frente, à esquerda do portão
    const bx = px - 4.5, by = base + 1;
    elipse(k, bx, by, 1.6, 0.6, '#3a3f4b'); arred(k, bx - 0.9, by - 2, 1.8, 2, 0.4, PAL.amarelo);
    linha(k, bx, by - 2, bx - 1.5, by - 6, 0.8, PAL.amarelo); linha(k, bx - 1.5, by - 6, bx + 1.5, by - 8, 0.65, PAL.amarelo);
    elipse(k, bx - 1.5, by - 6, 0.5, 0.5, '#3a3f4b'); linha(k, bx + 1.5, by - 8, bx + 2.3, by - 7.2, 0.35, '#3a3f4b');
    // bancada com torno e prateleira de ferramentas
    bloco(k, 2, base + 0.5, 9, 2, 2.5, '#9a7a5a', '#6b4f38', 0.4, false);
    arred(k, 3, base - 0.4, 1.6, 1, 0.2, '#3f8efc'); ret(k, 6, base - 0.2, 2.4, 0.5, '#c9ced8');
    ret(k, W - 13, base - 9.5, 4.5, 6.5, '#5d6575'); for (let j = 0; j < 3; j++) ret(k, W - 13, base - 7.6 + j * 2, 4.5, 0.3, '#3a3f4b');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ret(k, W - 12.6 + i * 1.4, base - 8.8 + j * 2, 0.4, 1.1, ['#e04f5f', '#ffc83d', '#c9ced8'][(i + j) % 3]);
    miudeza(k, W - 3, base + 3, 0); miudeza(k, W - 6.2, base + 3.4, 0); miudeza(k, W - 4.5, base + 1.1, 0);
  },
  // ---- cantina: módulo com cúpula em gomos, janelão, toldo listrado com sanefa, cardápio luminoso,
  // mesas com guarda-sol, chaminé de exaustão com chapéu e caixas de mantimento
  cantina(k, W, H, en) {
    const base = H - 4;
    bloco(k, 4, base - 18, W - 8, 8, 10, '#eef1f6', '#b4bac7', 1.2, false);
    domo(k, W / 2, base - 18, (W - 12) / 2, 9, '#e9ecf2', 1, true);
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.15 + i * 0.17); elipse(k, W / 2 + Math.cos(a) * (W - 14) / 2 * 0.8, base - 18 + Math.sin(a) * 7, 0.7, 0.4, en ? '#ffe3a0' : '#9fb4cc'); }   // claraboias
    janelas(k, 8, base - 8, 1, 0, W / 2 - 10, 4, en); porta(k, W / 2 + 4, base - 8.5, 5, 8.5, en);
    for (let i = 0; i < 9; i++) { ret(k, 6 + i * 2.2, base - 10.6, 2.2, 1.6, i % 2 ? '#f4f6fa' : '#e8742a'); elipse(k, 7.1 + i * 2.2, base - 9, 1.1, 0.55, i % 2 ? '#f4f6fa' : '#e8742a'); }   // toldo com sanefa
    ret(k, 6, base - 10.9, 19.8, 0.4, 'rgba(60,40,30,0.35)');
    arred(k, W - 13, base - 7.6, 3.6, 2.6, 0.3, '#2a3140'); for (let j = 0; j < 3; j++) ret(k, W - 12.5, base - 7 + j * 0.7, 2.6 - j * 0.5, 0.3, en ? '#ffd690' : '#8a7a60');   // cardápio
    linha(k, W - 9, base - 22, W - 9, base - 32, 1.4, PAL.metalEsc); ret(k, W - 10.6, base - 33, 3.2, 0.7, '#5d6575'); ret(k, W - 10.2, base - 33.6, 2.4, 0.6, '#3a3f4b');
    rotulo(k, 7, base - 11.6, 'CANTINA', 2.2, '#fff');
    for (const [mx, cor] of [[9, '#e04f5f'], [21, '#3f8efc']]) {
      elipse(k, mx, base + 2.2, 2.4, 1, '#d6dbe4'); ret(k, mx - 0.3, base + 2.2, 0.6, 1.4, PAL.metalEsc);
      for (const s of [-1, 1]) { arred(k, mx + s * 3.2 - 0.6, base + 2, 1.2, 1.2, 0.3, '#9aa2b2'); }
      linha(k, mx, base + 2.2, mx, base - 3.4, 0.3, PAL.metalEsc);
      k.fillStyle = cor; k.beginPath(); k.moveTo(mx - 3.4, base - 2.6); k.quadraticCurveTo(mx, base - 5.4, mx + 3.4, base - 2.6); k.closePath(); k.fill();
      for (const s of [-1.7, 0, 1.7]) linha(k, mx, base - 4, mx + s * 1.9, base - 2.6, 0.12, 'rgba(255,255,255,0.6)');
    }
    miudeza(k, W - 3, base + 3, 0); miudeza(k, W - 2.6, base + 0.6, 0);
  },
  // ---- enfermaria: módulo branco com cruz no teto e na frente, baia de ambulância listrada, tanques de O₂ verdes,
  // antena de telemedicina e luz de emergência
  enfermaria(k, W, H, en) {
    const base = H - 4;
    bloco(k, 3, base - 24, W - 6, 12, 12, '#f4f6fa', '#c3c9d4', 1.2, false);
    elipse(k, W / 2, base - 18, 5.4, 3.6, '#ffffff'); contorno(k, W / 2 - 5.4, base - 21.6, 10.8, 7.2, 3.6, 'rgba(224,79,95,0.6)');
    ret(k, W / 2 - 1.3, base - 21.4, 2.6, 6.8, '#e04f5f'); ret(k, W / 2 - 3.9, base - 19.3, 7.8, 2.6, '#e04f5f');
    ret(k, 3, base - 12.6, W - 6, 2.3, '#e04f5f'); ret(k, 3, base - 10.3, W - 6, 0.3, '#a83040');
    janelas(k, 6, base - 9, 2, 5, 3, 2.4, en); porta(k, W - 15, base - 9.5, 8, 9.5, en);
    for (let i = 0; i < 6; i++) poli(k, [[W - 16 + i * 1.7, base + 3], [W - 15 + i * 1.7, base + 0.3], [W - 14.2 + i * 1.7, base + 0.3], [W - 15.2 + i * 1.7, base + 3]], i % 2 ? '#e04f5f' : '#f4f6fa');   // baia
    ret(k, 6, base - 3.6, 9, 1.2, '#e04f5f'); ret(k, 6, base - 2.4, 9, 0.4, '#a83040');
    for (const tx of [2.5, 4.7]) tanqueV(k, tx, base + 2.6, 0.9, 4.6, '#3fa36b', '#f4f6fa');
    antena(k, 8, base - 24, 6); parabolica(k, W - 7, base - 25, 2.4);
    elipse(k, W - 11, base - 15, 1.1, 0.9, '#8a2030');
    rotulo(k, 5.5, base - 10.8, 'ENFERMARIA', 1.9, '#fff');
  },
  // ---- abrigo antirradiação: casca coberta de regolito com sacos de areia em fileiras, respiros com chapéu,
  // sensor de radiação no mastro, entrada em zigue-zague reforçada e o símbolo de radiação
  abrigo(k, W, H) {
    const base = H - 4, cx = W / 2, rx = W / 2 - 2;
    k.fillStyle = '#9c5a3c'; k.beginPath(); k.ellipse(cx, base, rx, 20, 0, Math.PI, Math.PI * 2); k.closePath(); k.fill();
    k.save(); k.beginPath(); k.ellipse(cx, base, rx, 20, 0, Math.PI, Math.PI * 2); k.closePath(); k.clip();
    for (let r = 0; r < 9; r++) {   // fileiras de sacos (cada um com luz em cima e costura)
      const yy = base - 1.4 - r * 2.25, meia = rx * Math.sqrt(Math.max(0, 1 - Math.pow((base - yy) / 20, 2)));
      for (let xx = cx - meia - 2 + (r % 2) * 1.8; xx < cx + meia + 2; xx += 3.6) {
        const h0 = hash2(Math.round(xx), r, 9);
        arred(k, xx, yy - 2, 3.5, 2.2, 1, h0 < 0.5 ? '#a8664a' : '#9a5a3f');
        ret(k, xx + 0.5, yy - 1.9, 2.5, 0.5, 'rgba(255,210,170,0.35)');
        ret(k, xx + 3.2, yy - 1.8, 0.2, 1.8, 'rgba(60,25,12,0.35)');
      }
    }
    const g = k.createRadialGradient(cx - 10, base - 16, 2, cx, base - 6, W / 2);
    g.addColorStop(0, 'rgba(255,210,170,0.35)'); g.addColorStop(1, 'rgba(60,20,10,0.4)');
    k.fillStyle = g; k.fillRect(0, base - 22, W, 24);
    k.restore();
    k.strokeStyle = 'rgba(50,20,10,0.5)'; k.lineWidth = 0.3; k.beginPath(); k.ellipse(cx, base, rx, 20, 0, Math.PI, Math.PI * 2); k.stroke();
    for (const vx of [cx - 9, cx + 6]) { tubo(k, [[vx, base - 16], [vx, base - 21]], 1, '#aeb5c2'); arred(k, vx - 1.3, base - 22.2, 2.6, 0.9, 0.3, '#5d6575'); }   // respiros
    linha(k, cx + 13, base - 6, cx + 13, base - 26, 0.4, PAL.metalEsc); arred(k, cx + 12, base - 27.6, 2, 1.8, 0.4, '#e3e7ee'); elipse(k, cx + 13, base - 26.7, 0.4, 0.4, PAL.verde);   // sensor
    const gp = k.createLinearGradient(0, base - 10, 0, base); gp.addColorStop(0, '#c3c9d4'); gp.addColorStop(1, '#8e96a6');
    poli(k, [[cx - 8, base], [cx - 8, base - 10], [cx + 1.5, base - 10], [cx + 1.5, base - 4.5], [cx + 8, base - 4.5], [cx + 8, base]], gp);
    for (let x = cx - 7; x < cx + 8; x += 2.4) elipse(k, x, base - 0.8, 0.15, 0.15, 'rgba(60,66,82,0.6)');
    ret(k, cx + 1.5, base - 4.5, 6.5, 0.4, 'rgba(255,255,255,0.5)'); ret(k, cx - 8, base - 10, 9.5, 0.4, 'rgba(255,255,255,0.5)');
    porta(k, cx - 5.8, base - 7.8, 4.6, 7.8);
    elipse(k, cx + 12, base - 9, 2.3, 2.3, PAL.amarelo); k.fillStyle = '#222';
    for (let i = 0; i < 3; i++) { k.beginPath(); k.moveTo(cx + 12, base - 9); k.arc(cx + 12, base - 9, 1.9, i * 2.094 - 0.5, i * 2.094 + 0.5); k.closePath(); k.fill(); }
    elipse(k, cx + 12, base - 9, 0.45, 0.45, PAL.amarelo); elipse(k, cx + 12, base - 9, 0.3, 0.3, '#222');
    k.strokeStyle = '#222'; k.lineWidth = 0.2; k.beginPath(); k.arc(cx + 12, base - 9, 2.3, 0, Math.PI * 2); k.stroke();
    miudeza(k, cx - 13, base + 2.6, 0); miudeza(k, cx - 10.5, base + 3, 3);
  },
  // ---- gerador a gelo (ep. 20, votação do ep. 19): a esteira traz o gelo do Extrator (à direita) até o tanque de
  // derreter isolado (faixas laranja, serpentina acesa na janelinha), a pilha de placas do eletrolisador no meio
  // (cano azul de água entrando, cabos vermelho e preto) e os dois cilindros deitados de oxigênio à esquerda, com o
  // cano que sai para a colônia
  geloOx(k, W, H, en) {
    const base = H - 4;
    // esteira de gelo vindo do Extrator
    poli(k, [[W + 2, base - 6], [W - 9, base - 17], [W - 10.4, base - 15.8], [W + 0.6, base - 4.8]], '#3a3f4b');
    for (let i = 0; i < 5; i++) elipse(k, W - 1 - i * 2, base - 7.6 - i * 2, 0.75, 0.5, '#d6f2ff');
    // tanque de derreter (isolado, parede dupla)
    const tx = W - 13;
    tanqueV(k, tx, base - 1, 7.5, 20, '#eef1f6');
    for (const yy of [base - 6, base - 15]) ret(k, tx - 7.5, yy, 15, 1.2, PAL.laranja);
    poli(k, [[tx - 4.5, base - 23], [tx + 4.5, base - 23], [tx + 2.5, base - 20.5], [tx - 2.5, base - 20.5]], '#7d8597');   // funil
    for (let i = 0; i < 4; i++) elipse(k, tx - 2.4 + i * 1.6, base - 23.4 - (i % 2) * 0.5, 0.8, 0.5, '#cfefff');
    arred(k, tx - 2.6, base - 12.6, 5.2, 3.4, 0.8, '#2a3140');   // janelinha da serpentina
    ret(k, tx - 2, base - 11.8, 4, 1.9, en ? '#ff8a3d' : '#5a2c1a');
    if (en) for (let i = 0; i < 3; i++) linha(k, tx - 1.6 + i * 1.4, base - 11.6, tx - 1 + i * 1.4, base - 10.2, 0.25, '#ffd27a');
    rotulo(k, tx - 3.3, base - 16.6, 'H₂O', 1.7, '#1f4f7a');
    // eletrolisador: pilha de placas sobre a base, cabos e caixa de comando
    bloco(k, 21, base - 12, 17, 5, 7, '#e6e9ef', '#9aa2b2', 1, false);
    for (let i = 0; i < 9; i++) {
      const x = 22.4 + i * 1.6;
      ret(k, x, base - 23, 1.1, 11, i % 2 ? '#8fa1b8' : '#c9d3e0'); ret(k, x, base - 23, 1.1, 0.6, '#eef4fb');
    }
    ret(k, 21.6, base - 24, 15.4, 1.2, PAL.metalEsc); ret(k, 21.6, base - 13.2, 15.4, 1.2, PAL.metalEsc);   // tampas
    for (const yy of [base - 21, base - 15.5]) linha(k, 21.4, yy, 37.2, yy, 0.35, '#5d6575');   // tirantes
    linha(k, 22, base - 24.6, 20, base - 28, 0.45, '#c0392b'); linha(k, 36.4, base - 24.6, 38.6, base - 28, 0.45, '#22262e');   // cabos + e −
    arred(k, 24, base - 6.4, 6, 3.6, 0.5, '#2a3140'); ret(k, 24.5, base - 6, 5, 2.6, en ? '#3fd0c9' : '#28405c');
    if (en) for (let i = 0; i < 4; i++) elipse(k, 33 + (i % 2) * 1.6, base - 18 - i * 1.4, 0.35, 0.35, 'rgba(235,250,255,0.9)');   // bolhas
    rotulo(k, 31.4, base - 7.6, 'O₂ | H₂', 1.4, '#2b3140');
    tubo(k, [[tx - 7.5, base - 8], [37.6, base - 8]], 1, '#5b8fd6');   // água do tanque para as placas
    // dois cilindros deitados de oxigênio
    for (const [yy, fx] of [[base - 15, '#3f8efc'], [base - 7, '#3f8efc']]) {
      const g = k.createLinearGradient(0, yy - 3, 0, yy + 3); g.addColorStop(0, '#f8fafc'); g.addColorStop(0.5, '#dfe4ec'); g.addColorStop(1, '#9aa2b2');
      arred(k, 2.5, yy - 3, 16, 6, 3, g); ret(k, 6, yy - 3, 1.1, 6, fx); ret(k, 14, yy - 3, 1.1, 6, fx);
      for (const x of [5, 15]) { linha(k, x, yy + 3, x - 0.8, yy + 4.6, 0.5, PAL.metalEsc); }
      rotulo(k, 8.2, yy + 1, 'O₂', 1.8, '#2b3140');
    }
    tubo(k, [[21, base - 10], [18.5, base - 10]], 0.9, '#9fd4ff');
    tubo(k, [[2.5, base - 4], [-1, base - 4], [-1, base + 1]], 0.9, '#9fd4ff');   // o ar sai para a colônia
    elipse(k, 20.4, base - 10, 0.8, 0.45, '#c0392b');
    miudeza(k, 4, base + 3, 1); miudeza(k, W - 6, base + 3.2, 0);
  },
  generico(k, W, H, en) { const base = H - 4; bloco(k, 3, base - 18, W - 6, 8, 10); janelas(k, 6, base - 7, 3, 5, 3, 2, en); porta(k, W - 10, base - 8, 5, 8, en); miudeza(k, 3, base + 3, 0); },
};
const VIVOS = {
  comando(c, x, y, W, H, t) {   // radar girando no teto da base hexagonal e farol piscando no topo
    const rx = x + W - 13, ry = y + H - 4 - 20.5, a = t * 1.6;
    linha(c, rx, ry + 0.4, rx, ry - 1.4, 0.4, PAL.metalEsc);
    const dx = Math.cos(a) * 2.4, dy = Math.sin(a) * 0.7;
    linha(c, rx - dx, ry - 1.6 - dy, rx + dx, ry - 1.6 + dy, 0.7, '#dfe3ea'); elipse(c, rx, ry - 1.6, 0.4, 0.3, PAL.grafite);
    if (Math.floor(t * 1.3) % 2 === 0) elipse(c, x + W / 2 + 5, y + H - 4 - 46, 0.8, 0.8, PAL.vermelho);
  },
  antena(c, x, y, W, H, t) { if (Math.floor(t * 1.4) % 2 === 0) elipse(c, x + W / 2, y + H - 8 - 58, 0.9, 0.9, PAL.vermelho); },
  oxigenio(c, x, y, W, H, t) {   // vapor saindo do respiro
    for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; c.globalAlpha = 0.35 * (1 - q); elipse(c, x + W / 2 + q * 3, y + H - 24 - q * 10, 1.2 + q * 2, 1 + q * 1.5, '#ffffff'); }
    c.globalAlpha = 1;
  },
  cantina(c, x, y, W, H, t) {
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; c.globalAlpha = 0.3 * (1 - q); elipse(c, x + W - 9 + q * 2, y + H - 35 - q * 9, 1 + q * 2, 0.8 + q * 1.4, '#e8e2dc'); }
    c.globalAlpha = 1;
  },
  enfermaria(c, x, y, W, H, t) { if (Math.floor(t * 2) % 2) elipse(c, x + W - 11, y + H - 15, 0.8, 0.8, '#ff5a4f'); },
  gelo(c, x, y, W, H, t) { const s = Math.sin(t * 8) * 0.4; ret(c, x + 12.4, y + H - 4 - 30 + 18 + s, 1.2, 2, '#c9d2e0'); },
  solar(c, x, y, W, H, t) { const q = (t * 0.3) % 1; c.globalAlpha = 0.1; ret(c, x + 2 + q * (W - 20), y + 6, 4, H - 14, 'rgba(255,255,255,0.5)'); c.globalAlpha = 1; },
};

// ================================================================== MÓDULO DE POUSO (base 4x4)
/** O módulo de pouso que trouxe a equipe: cilindro grande com cúpula (azul depois da reforma do ep. 13), pernas
 * com sapatas, rampa até o chão, janelas que acendem com energia, antena e farol. Âncora = canto da área. */
function moduloPousoNovo(c, b, energia, azul, esc, t) {
  const W = b.w * 16, H = b.h * 16, x = b.x * 16, y = b.y * 16;
  const caixa = { x: -14, y: -58, w: W + 28, h: H + 72 };
  desenharGuardado(c, x, y, `base2|${energia ? 1 : 0}|${azul ? 1 : 0}`, caixa, esc, (k) => {
    const cx = W / 2, base = H - 6, corpo = azul ? '#3f7bff' : '#e8ebf1';
    plataforma(k, W, H, true, 0.3);
    sombraElip(k, cx, base + 2, 26, 7);
    for (const dx of [-21, 21, -12, 12]) { linha(k, cx + dx * 0.7, base - 14, cx + dx, base + (Math.abs(dx) > 15 ? 0 : 3), 1.1, PAL.metalEsc); elipse(k, cx + dx, base + (Math.abs(dx) > 15 ? 0.4 : 3.4), 2.6, 1, PAL.grafite); }
    const g = k.createLinearGradient(cx - 19, 0, cx + 19, 0);
    g.addColorStop(0, tom(corpo, 1.25)); g.addColorStop(0.45, corpo); g.addColorStop(1, tom(corpo, 0.55));
    k.fillStyle = g; k.fillRect(cx - 19, base - 34, 38, 22);
    elipse(k, cx, base - 12, 19, 5, tom(corpo, 0.5));
    k.fillStyle = g; k.fillRect(cx - 19, base - 34, 38, 22);
    ret(k, cx - 19, base - 17, 38, 2, azul ? '#e8ebf1' : PAL.laranja);
    juntas(k, cx - 19, base - 34, 38, 22, 6.3, 'rgba(20,30,60,0.25)');
    domo(k, cx, base - 34, 19, 14, '#eef1f6', 1, true, azul ? 'rgba(63,123,255,0.9)' : 'rgba(232,116,42,0.85)');
    // claraboia de vidro no topo (estilo do modelo): anel de metal, vidro com caixilhos e reflexo
    elipse(k, cx, base - 44.5, 8.2, 2.6, '#5d6575'); elipse(k, cx, base - 45, 7.6, 2.3, '#9aa2b2');
    k.save(); k.beginPath(); k.ellipse(cx, base - 45, 7, 5.2, 0, Math.PI, Math.PI * 2); k.closePath(); k.clip();
    const gv = k.createLinearGradient(0, base - 50, 0, base - 45); gv.addColorStop(0, energia ? '#bfefff' : '#6fa8d8'); gv.addColorStop(1, energia ? '#5fb4e6' : '#20324a');
    k.fillStyle = gv; k.fillRect(cx - 8, base - 51, 16, 7);
    if (energia) for (let i = 0; i < 4; i++) elipse(k, cx - 4.5 + i * 3, base - 45.6, 0.8, 0.6, '#5fb84a');   // plantas lá dentro
    k.restore();
    k.strokeStyle = 'rgba(235,240,248,0.9)'; k.lineWidth = 0.3; k.beginPath(); k.ellipse(cx, base - 45, 7, 5.2, 0, Math.PI, Math.PI * 2);
    for (const u of [-0.6, 0, 0.6]) { k.moveTo(cx + u * 7, base - 45); k.quadraticCurveTo(cx + u * 4, base - 49, cx, base - 50.2); }
    k.moveTo(cx - 6, base - 47.6); k.lineTo(cx + 6, base - 47.6); k.stroke();
    elipse(k, cx - 2.4, base - 48.2, 2, 0.7, 'rgba(255,255,255,0.45)');
    k.strokeStyle = 'rgba(18,20,26,0.75)'; k.lineWidth = 0.35; k.beginPath(); k.ellipse(cx, base - 45, 7, 5.2, 0, Math.PI, Math.PI * 2); k.stroke();
    // saia grafite e faixa na base do cilindro
    ret(k, cx - 19, base - 15.5, 38, 3.5, '#3a3d45'); ret(k, cx - 19, base - 15.5, 38, 0.3, '#6b6f78');
    janelas(k, cx - 14, base - 28, 4, 7.5, 4.5, 3.2, energia);
    k.fillStyle = '#c3c9d4'; poli(k, [[cx - 5, base - 14], [cx + 5, base - 14], [cx + 7, base + 6], [cx - 7, base + 6]], '#c3c9d4');
    for (let i = 0; i < 6; i++) ret(k, cx - 5 - i * 0.3, base - 12 + i * 3, 10 + i * 0.6, 0.4, 'rgba(70,76,90,0.4)');
    porta(k, cx - 4, base - 22, 8, 8.5, energia);
    linha(k, cx + 12, base - 41, cx + 12, base - 57, 0.5, PAL.metalEsc); for (let i = 1; i < 4; i++) linha(k, cx + 11, base - 41 - i * 4, cx + 13, base - 41 - i * 4, 0.2, PAL.metalEsc); parabolica(k, cx - 13, base - 40, 4.2);
    rotulo(k, cx + 6, base - 20, 'OMZ-1', 2.4, azul ? '#ffffff' : '#2b3140');
  });
  if (Math.floor(t * 1.5) % 2 === 0) elipse(c, x + W / 2 + 12, y + H - 6 - 57.4, 1, 1, PAL.vermelho);
}


// ================================================================== MURO DA COLÔNIA (modelo do dono 11/12)
/** Muro baixo de concreto em volta do miolo de prédios, com postes de luz e portões abertos onde passam as
 * avenidas. Retângulo (x0, y0)-(x1, y1) em px do mundo; `portao(lado, p)` diz se há passagem no ponto p do lado
 * ('n', 's', 'o', 'l'). Desenhado no chão, antes de quem anda (é baixo). `vis` = retângulo visível, para cortar. */
function muroNovo(c, x0, y0, x1, y1, portao, t, vis, aceso = null) {
  const dentro = (x, y) => x > vis.x0 - 20 && x < vis.x1 + 20 && y > vis.y0 - 20 && y < vis.y1 + 20;
  const lampada = (x, y) => {   // aceso(x, y) (opcional, vídeo): a luz acende aos poucos (0..1)
    const a = aceso ? aceso(x, y) : 1;
    if (a > 0) { c.globalAlpha = a; c.fillStyle = 'rgba(255,205,120,0.14)'; c.beginPath(); c.ellipse(x, y + 1.5, 6, 3.2, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    ret(c, x - 0.45, y - 7, 0.9, 7, '#34363c'); ret(c, x - 0.45, y - 7, 0.3, 7, '#6b6f78');
    ret(c, x - 1.2, y - 7.6, 2.4, 0.7, '#34363c');
    elipse(c, x, y - 7.1, 0.8, 0.5, '#8a8270');
    if (a > 0) { c.globalAlpha = a; elipse(c, x, y - 7, 1.9, 1.3, 'rgba(255,220,140,0.28)'); elipse(c, x, y - 7.1, 0.8, 0.5, '#fff0c2'); c.globalAlpha = 1; }
  };
  // muro na horizontal (norte e sul): face de frente com placas, topo claro, faixa amarela e os postes
  const horizontal = (y, lado) => {
    for (let x = x0; x < x1; x += 16) {
      if (portao(lado, x + 8) || !dentro(x + 8, y)) continue;
      ret(c, x + 1, y + 0.6, 16, 1.4, 'rgba(30,10,5,0.3)');
      const g = c.createLinearGradient(0, y - 3, 0, y + 0.6); g.addColorStop(0, '#9a9ea7'); g.addColorStop(1, '#5d6068');
      ret(c, x, y - 3, 16, 3.6, g);
      ret(c, x, y - 4, 16, 1.1, '#c3c7cf'); ret(c, x, y - 4, 16, 0.25, '#e8ebf1');
      ret(c, x, y - 1.6, 16, 0.5, 'rgba(242,194,48,0.85)');
      ret(c, x + 7.9, y - 3, 0.2, 3.6, 'rgba(30,32,38,0.45)');
      c.strokeStyle = 'rgba(18,20,26,0.6)'; c.lineWidth = 0.25; c.strokeRect(x, y - 4, 16, 4.6);
      if (Math.round((x - x0) / 16) % 2 === 0) lampada(x, y - 4);
    }
  };
  // muro na vertical (oeste e leste): visto de cima é só o topo, com a face lateral fina
  const vertical = (x, lado) => {
    for (let y = y0; y < y1; y += 16) {
      if (portao(lado, y + 8) || !dentro(x, y + 8)) continue;
      ret(c, x + 0.8, y + 1, 1.6, 16, 'rgba(30,10,5,0.25)');
      ret(c, x - 0.8, y - 3, 1.6, 16, '#c3c7cf'); ret(c, x - 0.8, y - 3, 0.4, 16, '#e8ebf1');
      ret(c, x + 0.8, y - 3, 0.8, 16, '#6b6f78');
      ret(c, x - 0.8, y + 12.4, 2.4, 0.6, 'rgba(30,32,38,0.5)');
      if (Math.round((y - y0) / 16) % 2 === 0) lampada(x, y);
    }
  };
  horizontal(y0, 'n'); vertical(x0, 'o'); vertical(x1, 'l'); horizontal(y1, 's');
  for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) if (dentro(px, py)) { arred(c, px - 1.6, py - 5.4, 3.2, 6, 0.4, '#8e929b'); ret(c, px - 1.6, py - 5.4, 3.2, 0.8, '#e8ebf1'); elipse(c, px, py - 6, 1, 0.7, '#ffd98a'); }
}

// ================================================================== TORRE DE VIGIA e PRAÇA
function torreVigiaNova(c, tv, esc, t) {
  const mx = tv.x * 16 + 8, base = tv.y * 16 + 14;
  for (let j = 0; j < 4; j++) {   // cones das câmeras girando, bem fracos no chão
    const a = t * 0.8 + j * Math.PI / 2;
    c.globalAlpha = 0.06; c.fillStyle = j % 2 ? '#ffc83d' : '#8fe6ff'; c.beginPath(); c.moveTo(mx, base); c.arc(mx, base, 70, a - 0.4, a + 0.4); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  const caixa = { x: -14, y: -50, w: 28, h: 58 };
  desenharGuardado(c, mx, base, 'torre', caixa, esc, (k) => {
    sombraElip(k, 0, 0, 7, 2);
    k.strokeStyle = '#7d8597'; k.lineWidth = 0.7;
    k.beginPath(); k.moveTo(-5, 0); k.lineTo(-2.5, -34); k.moveTo(5, 0); k.lineTo(2.5, -34); k.stroke();
    k.lineWidth = 0.3; for (let i = 0; i < 6; i++) { const y0 = -i * 5.6, y1 = y0 - 5.6, w0 = 5 - i * 0.42, w1 = 5 - (i + 1) * 0.42; k.beginPath(); k.moveTo(-w0, y0); k.lineTo(w1, y1); k.moveTo(w0, y0); k.lineTo(-w1, y1); k.stroke(); }
    bloco(k, -6, -44, 12, 4, 7, '#eef1f6', '#a8afbd', 1);
    ret(k, -5.4, -39.4, 10.8, 3, '#28405c'); ret(k, -5.4, -39.4, 10.8, 0.7, 'rgba(255,255,255,0.4)');
    antena(k, 4, -44, 5);
  });
  const ang = Math.sin(t * 0.8) * 0.8;
  elipse(c, mx + Math.cos(ang) * 4, base - 36, 0.9, 0.7, '#fff6c8');
}
/** Praça: piso de placas de pedra marciana, canteiros, bancos e postes de luz (no chão, antes de quem anda). */
function pracaNova(c, p, t) {
  const x0 = p.x * 16, y0 = p.y * 16, W = p.w * 16, H = p.h * 16;
  arred(c, x0 - 1, y0 - 1, W + 2, H + 2, 3, 'rgba(110,70,50,0.5)');
  for (let j = 0; j < H / 8; j++) for (let i = 0; i < W / 8; i++) {
    const h = hash2(i, j, 51);
    arred(c, x0 + i * 8 + 0.3, y0 + j * 8 + 0.3, 7.4, 7.4, 0.8, h < 0.33 ? '#c99877' : h < 0.66 ? '#d3a382' : '#bf8d6c');
  }
  for (const [bx, by] of [[x0 + 6, y0 + H - 7], [x0 + W - 18, y0 + H - 7]]) {
    arred(c, bx, by, 12, 2.2, 0.6, '#8a6a4e'); ret(c, bx + 1, by + 2.2, 1, 1.6, PAL.grafite); ret(c, bx + 10, by + 2.2, 1, 1.6, PAL.grafite);
  }
  for (const [lx, ly] of [[x0 + 2, y0 + 2], [x0 + W - 2, y0 + 2]]) { linha(c, lx, ly + 6, lx, ly - 6, 0.5, PAL.metalEsc); elipse(c, lx, ly - 6.4, 1, 0.8, '#fff4cf'); }
  for (const [cx, cy] of [[x0 + 8, y0 + 6], [x0 + W - 8, y0 + 6]]) { elipse(c, cx, cy, 4, 2.2, '#7a5236'); for (let i = 0; i < 5; i++) elipse(c, cx - 2.6 + i * 1.3, cy - 0.6, 1, 0.8, i % 2 ? '#5fb84a' : '#79c05a'); }
  // mastro e bandeira ao vento
  const mx = x0 + W / 2, my = y0 + H / 2;
  linha(c, mx, my, mx, my - 22, 0.5, PAL.metal);
  c.fillStyle = '#1f4f7a'; c.beginPath(); c.moveTo(mx, my - 22);
  for (let i = 0; i <= 10; i++) c.lineTo(mx + i, my - 22 + Math.sin(t * 4 + i * 0.6) * 0.7);
  for (let i = 10; i >= 0; i--) c.lineTo(mx + i, my - 16 + Math.sin(t * 4 + i * 0.6) * 0.7);
  c.closePath(); c.fill();
  elipse(c, mx + 4.5, my - 19 + Math.sin(t * 4 + 2.7) * 0.7, 1.8, 1.8, '#3fa36b');
}

// ================================================================== ROBÔS: TATU, ESPANADOR e RODINHA
/** R-01 Tatu: robô de carga em esteiras (os elos correm, rodas-guia e roda dentada), chassi amarelo com
 * frente inclinada, grade de ventilação e listras, caçamba de metal com nervuras, cabeça de sensores com
 * visor, antena e farol. */
function tatuNovo(c, x, y, dir, t, o = {}) {
  const d = dir < 0 ? -1 : 1, anda = !!o.anda;
  c.save(); c.globalAlpha = o.vis ?? 1;
  sombraNova(c, x, y, 7.4, 1.7);
  // esteira: cinta com elos que correm, roda dentada na frente, tensora atrás e rodas-guia
  arred(c, x - 7.2, y - 3.8, 14.4, 3.8, 1.9, '#1d2027');
  const desl = anda ? (t * 6 * d) % 1 : 0;
  for (let i = -1; i < 14; i++) { const xx = x - 6.8 + (i + desl) * 1.05; if (xx > x - 6.9 && xx < x + 6.6) { ret(c, xx, y - 3.75, 0.45, 0.5, '#4a505e'); ret(c, xx, y - 0.5, 0.45, 0.45, '#4a505e'); } }
  arred(c, x - 6.4, y - 3.2, 12.8, 2.6, 1.3, '#2a2d36');
  roda(c, x + d * 5.4, y - 1.9, 1.45, anda ? t * 6 * d : 0); roda(c, x - d * 5.4, y - 1.9, 1.3, anda ? t * 6 * d : 0);
  for (const rx of [-2.2, 0.4, 3]) roda(c, x + rx * d, y - 1.5, 0.95, anda ? t * 8 * d : 0);
  arred(c, x - 7, y - 4.4, 14, 0.8, 0.3, '#5d6575');   // para-lama
  // chassi amarelo com frente inclinada
  const cy = y - 4.2;
  const corpo = [[x - d * 6.6, cy], [x + d * 5.2, cy], [x + d * 6.8, cy - 2.2], [x + d * 6.2, cy - 4.4], [x - d * 6.6, cy - 4.4]];
  const g = c.createLinearGradient(0, cy - 4.4, 0, cy); g.addColorStop(0, '#ffd34d'); g.addColorStop(1, '#c9921c');
  poli(c, corpo, g); c.strokeStyle = 'rgba(28,30,38,0.6)'; c.lineWidth = 0.22; c.beginPath(); corpo.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.stroke();
  ret(c, x - 6.4, cy - 4.2, 12, 0.3, 'rgba(255,255,255,0.45)');
  for (let i = 0; i < 6; i++) poli(c, [[x - 6 + i * 1.6, cy - 0.2], [x - 5.2 + i * 1.6, cy - 0.2], [x - 4.6 + i * 1.6, cy - 1.1], [x - 5.4 + i * 1.6, cy - 1.1]], '#2a2d36');   // listras de atenção
  arred(c, x - d * 1 - 2, cy - 3.4, 4, 1.8, 0.3, '#3a3f4b'); for (let i = 0; i < 4; i++) ret(c, x - d * 1 - 1.7, cy - 3.2 + i * 0.42, 3.4, 0.18, '#7d8597');   // grade
  parafusos(c, x - 6, x + 4.5, cy - 3.9, 2.1);
  ret(c, x + d * 3.2 - 0.6, cy - 3.6, 1.2, 0.5, '#e04f5f'); rotulo(c, x - (d > 0 ? 5.8 : -3), cy - 2, 'R-01', 1.1, '#5a3d0a');
  // caçamba de metal com nervuras (abre para trás)
  const cx0 = x - d * 1.4 - 3.8;
  const gc = c.createLinearGradient(0, cy - 8.4, 0, cy - 4.4); gc.addColorStop(0, '#b5bcc9'); gc.addColorStop(1, '#6d7587');
  poli(c, [[cx0, cy - 4.4], [cx0 + 7.6, cy - 4.4], [cx0 + 8.2, cy - 8.2], [cx0 - 0.6, cy - 8.2]], gc);
  for (let i = 1; i < 5; i++) ret(c, cx0 - 0.4 + i * 1.75, cy - 8, 0.3, 3.5, 'rgba(40,44,56,0.35)');
  ret(c, cx0 - 0.6, cy - 8.4, 8.8, 0.5, '#dfe3ea'); contorno(c, cx0 - 0.6, cy - 8.4, 8.8, 4, 0.2);
  if (o.carregado) {
    arred(c, cx0 + 0.6, cy - 11, 3.4, 3, 0.3, '#a97a4a'); ret(c, cx0 + 0.6, cy - 11, 3.4, 0.6, '#c99a64'); contorno(c, cx0 + 0.6, cy - 11, 3.4, 3, 0.3);
    arred(c, cx0 + 4.2, cy - 10.2, 3, 2.2, 0.3, '#8a9aa8'); ret(c, cx0 + 4.2, cy - 10.2, 3, 0.5, '#b5c3cf'); ret(c, cx0 + 5.4, cy - 10.2, 0.6, 2.2, PAL.laranja);
  }
  // cabeça de sensores: caixa com visor, câmera, antena e farol
  const hx = x + d * 4.6;
  linha(c, hx, cy - 4.2, hx, cy - 5.6, 0.7, '#5d6575');
  chapa(c, hx - 2, cy - 8, 4, 2.6, 0.6, '#e3e7ee');
  arred(c, hx + (d > 0 ? -0.6 : -1.6), cy - 7.4, 2.2, 1.2, 0.4, '#1b1e26');
  ret(c, hx + (d > 0 ? -0.4 : -1.4), cy - 7.2, 1.8, 0.35, Math.floor(t * 3) % 3 ? '#7fd8ff' : '#3fd0c9');
  elipse(c, hx - d * 1.2, cy - 6.4, 0.32, 0.32, '#3a3f4b');
  linha(c, hx - d * 1.4, cy - 8, hx - d * 1.9, cy - 10.6, 0.16, '#5d6575'); elipse(c, hx - d * 1.9, cy - 10.7, 0.22, 0.22, PAL.vermelho);
  farolRobo(c, x + d * 6.7, cy - 1.6, d);
  ledEstado(c, x - d * 5.8, cy - 3.4, t);
  c.restore();
}
/** R-03 Espanador: limpa os painéis — corpo alto de cilindro em 2 rodas e rodízio, cabeça em cúpula com
 * visor, tanque d'água nas costas, braço telescópico em 3 estágios e o disco da escova girando (cerdas).
 * turbo (votação do ep. 16): faixa de alerta, soprador nas costas e sirene piscando quando trabalha. */
function espanadorNovo(c, x, y, dir, t, o = {}) {
  const d = dir < 0 ? -1 : 1, anda = !!o.anda, trab = !!o.trabalhando;
  c.save(); c.globalAlpha = o.vis ?? 1;
  sombraNova(c, x, y, 4.6, 1.2);
  // tanque d'água nas costas
  const tx = x - d * 3.4;
  const gt = c.createLinearGradient(tx - 1.2, 0, tx + 1.2, 0); gt.addColorStop(0, '#9fd2f5'); gt.addColorStop(1, '#4f8fc0');
  arred(c, tx - 1.2, y - 10.6, 2.4, 6.4, 1, gt); contorno(c, tx - 1.2, y - 10.6, 2.4, 6.4, 1);
  ret(c, tx - 1.2, y - 7.6, 2.4, 0.3, 'rgba(255,255,255,0.6)'); ret(c, tx - 0.4, y - 11.2, 0.8, 0.7, '#5d6575');
  if (o.turbo) { chapa(c, tx - d * 1.4 - 1, y - 10, 2, 4, 0.5, '#5d6575'); for (let i = 0; i < 3; i++) ret(c, tx - d * 1.4 - 0.8, y - 9.4 + i * 1.1, 1.6, 0.3, '#2a2d36'); }
  // rodas e rodízio
  roda(c, x - 2.3, y - 1.5, 1.5, anda ? t * 9 * d : 0); roda(c, x + 2.3, y - 1.5, 1.5, anda ? t * 9 * d : 0);
  elipse(c, x + d * 3.6, y - 0.6, 0.6, 0.6, '#23262e');
  // corpo cilíndrico em 2 tons, com anéis e painel de controle
  const g = c.createLinearGradient(x - 3, 0, x + 3, 0); g.addColorStop(0, '#f4f6fa'); g.addColorStop(0.4, '#e3e7ee'); g.addColorStop(1, '#9aa2b2');
  arred(c, x - 3, y - 11.2, 6, 9.4, 1.8, g); contorno(c, x - 3, y - 11.2, 6, 9.4, 1.8);
  for (const yy of [y - 8.4, y - 4.6]) ret(c, x - 2.9, yy, 5.8, 0.3, 'rgba(60,66,82,0.4)');
  ret(c, x - 3, y - 3.6, 6, 0.8, '#3f8efc');
  if (o.turbo) for (let i = 0; i < 4; i++) ret(c, x - 3 + i * 1.5, y - 4.4, 1.5, 0.8, i % 2 ? PAL.grafite : PAL.amarelo);
  arred(c, x + d * 0.4 - 1.1, y - 7.8, 2.2, 1.6, 0.3, '#2a2d36'); ret(c, x + d * 0.4 - 0.8, y - 7.5, 0.6, 0.4, PAL.verde); ret(c, x + d * 0.4 + 0.1, y - 7.5, 0.6, 0.4, PAL.amarelo);
  rotulo(c, x - 2.2, y - 5.2, 'R-03', 1, '#4a505e');
  // cabeça em cúpula com visor
  const gh = c.createRadialGradient(x - 1, y - 13, 0.3, x, y - 11.6, 3.2); gh.addColorStop(0, '#ffffff'); gh.addColorStop(1, '#aeb5c2');
  c.fillStyle = gh; c.beginPath(); c.ellipse(x, y - 11.2, 3, 2.6, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(28,30,38,0.6)'; c.lineWidth = 0.22; c.stroke();
  arred(c, x + d * 0.6 - 1.5, y - 12.8, 3, 1.3, 0.6, '#1b2840'); elipse(c, x + d * 1.1, y - 12.2, 0.45, 0.4, '#7fd8ff'); ret(c, x + d * 0.6 - 1.2, y - 12.6, 1.2, 0.25, 'rgba(255,255,255,0.4)');
  // braço telescópico em 3 estágios e o disco da escova
  const sob = trab ? Math.sin(t * 3) * 1.5 : 0, ax = x + d * (trab ? 7.2 : 4.4), ay = y - 9 + sob;
  const ox = x + d * 2.6, oy = y - 7.4;
  elipse(c, ox, oy, 0.65, 0.65, '#3a3f4b');
  for (let k2 = 0; k2 < 3; k2++) { const f0 = k2 / 3, f1 = (k2 + 1) / 3; linha(c, ox + (ax - ox) * f0, oy + (ay - oy) * f0, ox + (ax - ox) * f1, oy + (ay - oy) * f1, 0.8 - k2 * 0.17, ['#7d8597', '#9aa3b2', '#c3c9d4'][k2]); }
  elipse(c, ax, ay, 2, 1, '#2d5aa0'); elipse(c, ax, ay - 0.2, 1.7, 0.8, '#5b8fd6');
  const giro = trab ? t * 14 : 0;
  for (let i = 0; i < 10; i++) { const a = giro + i * Math.PI / 5; linha(c, ax + Math.cos(a) * 1.2, ay + 0.3 + Math.sin(a) * 0.5, ax + Math.cos(a) * 2.3, ay + 0.6 + Math.sin(a) * 0.9, 0.14, '#f2e6c8'); }
  elipse(c, ax, ay - 0.3, 0.5, 0.3, '#dfe3ea');
  if (trab) for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; c.globalAlpha = (o.vis ?? 1) * 0.4 * (1 - q); elipse(c, ax + d * q * 3, ay + 1.6 + q * 2, 0.6 + q, 0.5 + q, '#f2d6b8'); }
  c.globalAlpha = o.vis ?? 1;
  if (o.turbo && trab) { const on = Math.floor(t * 4) % 2; elipse(c, x, y - 14, 0.7, 0.6, on ? PAL.vermelho : '#ffb04a'); if (on) elipse(c, x, y - 14, 1.6, 1.2, 'rgba(255,90,79,0.3)'); }
  else ledEstado(c, x - d * 1.6, y - 13, t);
  c.restore();
}
/** R-04 Rodinha: varredor redondo e baixo — para-choque de borracha, tampa em 2 tons com costuras, domo do
 * sensor que gira, anel de LEDs, escovas laterais com cerdas girando e rastro de poeira quando trabalha. */
function rodinhaNovo(c, x, y, dir, t, o = {}) {
  const anda = !!o.anda, trab = !!o.trabalhando, d = dir < 0 ? -1 : 1;
  c.save(); c.globalAlpha = o.vis ?? 1;
  sombraNova(c, x, y, 4.4, 1.4);
  for (const s of [-1, 1]) {   // escovas laterais
    const bx = x + s * 3.5, by = y - 0.7, a = t * (trab || anda ? 14 : 0) * s;
    for (let i = 0; i < 6; i++) linha(c, bx, by, bx + Math.cos(a + i * 1.047) * 1.5, by + Math.sin(a + i * 1.047) * 0.65, 0.16, i % 2 ? '#8a6a4e' : '#b08a64');
    elipse(c, bx, by, 0.4, 0.25, '#3a3f4b');
  }
  elipse(c, x, y - 1.3, 4.1, 2.2, '#23262e');   // para-choque
  elipse(c, x, y - 1.9, 4, 2.2, '#5d6575');
  const g = c.createRadialGradient(x - 1.4, y - 3.4, 0.3, x, y - 2.4, 4.2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#dfe3ea'); g.addColorStop(1, '#9aa2b2');
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y - 2.5, 3.8, 2, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(28,30,38,0.55)'; c.lineWidth = 0.2; c.stroke();
  c.strokeStyle = 'rgba(80,88,104,0.35)'; c.lineWidth = 0.15; c.beginPath(); c.ellipse(x, y - 2.5, 2.6, 1.35, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x - 3.8, y - 2.5); c.lineTo(x - 2.6, y - 2.5); c.moveTo(x + 2.6, y - 2.5); c.lineTo(x + 3.8, y - 2.5); c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * (trab ? 3 : 0.6); const on = (i + Math.floor(t * 4)) % 8 < 2; elipse(c, x + Math.cos(a) * 3.15, y - 2.5 + Math.sin(a) * 1.65, 0.18, 0.12, on ? '#7fe8ff' : '#3a5a6e'); }   // anel de LEDs
  elipse(c, x + d * 0.3, y - 3.1, 1.1, 0.75, '#2a2d36'); elipse(c, x + d * 0.3, y - 3.3, 0.85, 0.5, '#3d4a5e');   // domo do sensor
  const a = t * 5; elipse(c, x + d * 0.3 + Math.cos(a) * 0.5, y - 3.3 + Math.sin(a) * 0.2, 0.2, 0.14, PAL.vermelho);
  elipse(c, x + d * 2.4, y - 2.3, 0.45, 0.3, '#1b2840'); elipse(c, x + d * 2.5, y - 2.35, 0.15, 0.1, '#bfe6ff');   // câmera da frente
  ledEstado(c, x - d * 2.2, y - 2.9, t);
  if (trab) for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; c.globalAlpha = (o.vis ?? 1) * 0.3 * (1 - q); elipse(c, x - d * (4 + q * 4), y - 0.5 - q, 0.8 + q, 0.5 + q * 0.6, '#e8c4a0'); }
  c.restore();
}

/** Cratera batizada por um colono: cratera grande com relevo, pedras na borda e o marco com a bandeirinha. */
function crateraBatizadaNova(c, px, py, r, id) {
  crateraNova(c, px, py, r);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9 + hash2(id, k, 3) * 0.5, d = r * 1.15 + hash2(id, k, 4) * 4;
    rochaNova(c, px + Math.cos(a) * d, py + Math.sin(a) * d * 0.62, 1 + hash2(id, k, 5) * 1.6, id + k);
  }
  const mx = px + r * 0.72, my = py - r * 0.5;
  elipse(c, mx + 0.5, my + 0.2, 2.2, 0.7, 'rgba(40,12,6,0.35)'); elipse(c, mx, my - 0.1, 1.4, 0.55, '#5d6575');
  linha(c, mx, my, mx, my - 11.4, 0.6, '#5d6575'); linha(c, mx - 0.1, my - 0.4, mx - 0.1, my - 11.2, 0.28, '#e8ebf1');
  c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(mx + 0.2, my - 11.2); c.quadraticCurveTo(mx + 2.6, my - 12.2, mx + 4, my - 10.9); c.quadraticCurveTo(mx + 5, my - 10.2, mx + 6.2, my - 10.7);
  c.lineTo(mx + 5.4, my - 9.2); c.lineTo(mx + 6.2, my - 7.6); c.quadraticCurveTo(mx + 4.6, my - 7, mx + 3.6, my - 7.8); c.quadraticCurveTo(mx + 2, my - 8.8, mx + 0.2, my - 7.7); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,60,10,0.6)'; c.lineWidth = 0.2; c.stroke();
  arred(c, mx - 2.6, my - 5.4, 5.2, 2.5, 0.35, '#23262d'); c.strokeStyle = PAL.laranja; c.lineWidth = 0.28; c.strokeRect(mx - 2.3, my - 5.1, 4.6, 1.9);
  ret(c, mx - 1.5, my - 4.5, 3, 0.28, '#ffe9c8'); ret(c, mx - 1, my - 3.9, 2, 0.28, '#ffe9c8');
}

// ================================================================== ITENS DA LOJA (modelos novos, dono 13/12/2026)
// O MESMO desenho serve ao mapa ao vivo, à loja e aos vídeos. O que fica parado é pintado uma vez e guardado na
// resolução em que aparece; só luzes, tecido, rodas e holograma são desenhados a cada quadro.
const TRACO = 'rgba(18,20,26,0.75)';
/** Resolução da peça guardada pela ampliação real do canvas (a loja mostra os objetos bem maiores que o mapa). */
function nitidez(c) { const m = c.getTransform(), z = Math.hypot(m.a, m.b); return z > 14 ? 22 : z > 7 ? 12 : faixaDoZoom(z); }
function grad(k, x0, y0, x1, y1, ...cores) { const g = k.createLinearGradient(x0, y0, x1, y1); cores.forEach((q, i) => g.addColorStop(i / (cores.length - 1), q)); return g; }
/** Superfície curva clara vista de frente: luz à esquerda, sombra à direita. */
const metalBranco = (k, x0, x1) => grad(k, x0, 0, x1, 0, '#d5dae3', '#ffffff', '#eceff4', '#c3c9d5', '#8f97a8');
const metalCinza = (k, x0, x1) => grad(k, x0, 0, x1, 0, '#7d8596', '#c3c9d5', '#8a92a2', '#4a505e');
function tracar(k, larg = 0.28) { k.strokeStyle = TRACO; k.lineWidth = larg; k.lineJoin = 'round'; k.stroke(); }
/** Retângulo arredondado só no traço. */
function moldura(k, x, y, w, h, r, larg) { k.beginPath(); k.roundRect(x, y, w, h, r); tracar(k, larg); }
/** Sapata redonda de concreto onde os itens do quintal são montados (topo em y). */
function sapata(k, x, y, rx, ry, h = 1.1) {
  elipse(k, x + rx * 0.16, y + h + ry * 0.2, rx * 1.08, ry * 1.08, PAL.sombra);
  k.fillStyle = grad(k, x - rx, 0, x + rx, 0, '#5d626d', '#3f434c', '#2a2d34');
  k.beginPath(); k.ellipse(x, y + h, rx, ry, 0, 0, Math.PI); k.lineTo(x - rx, y); k.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); k.closePath(); k.fill();
  elipse(k, x, y, rx, ry, grad(k, x - rx, y - ry, x + rx, y + ry, '#a4a9b4', '#7c818d', '#62666f'));
  k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); tracar(k, 0.22);
}

// ---------------------------------------------------------------- rover
/** Rover pressurizado de 6 rodas (as rodas sobem e descem no terreno), para-brisa panorâmico com o motorista de
 * capacete na cor dele, bagageiro, painel solar e poeira atrás. Pés das rodas em (x, y); dir = para onde vai. */
function roverNovo(c, x, y, dir, t, andando, motorista) {
  const d = dir < 0 ? -1 : 1, esc = nitidez(c);
  c.save(); c.translate(x, y); c.scale(d, 1);
  sombraElip(c, 0, 0.3, 13, 2.2);
  const alfa = c.globalAlpha;
  if (andando) for (let i = 0; i < 5; i++) {   // poeira saindo de trás
    const q = (t * 2 + i / 5) % 1; c.globalAlpha = alfa * 0.4 * (1 - q);
    elipse(c, -12 - q * 10, -1.6 - q * 4, 1.2 + q * 2.8, 1 + q * 1.8, '#e8b48c');
  }
  c.globalAlpha = alfa;
  const sac = andando ? Math.sin(t * 13) * 0.3 : 0, giro = andando ? t * 9 : 0.3;
  const RODAS = [[-8.4, 0], [0, 2], [8.4, 4]];
  for (const [rx, f] of RODAS) desenharRoda(c, rx + 1.7, -3.5 + (andando ? Math.sin(t * 11 + f + 1) * 0.25 : 0), 2.5, giro, true, esc);
  c.translate(0, sac);
  desenharGuardado(c, 0, 0, `rover2|${motorista || ''}`, { x: -15, y: -25, w: 30, h: 25 }, esc, (k) => corpoRover(k, motorista));
  elipse(c, -10.4, -23.3, 0.45, 0.45, Math.floor(t * 2) % 2 ? PAL.vermelho : '#7a1d1d');
  c.translate(0, -sac);
  for (const [rx, f] of RODAS) desenharRoda(c, rx, -2.8 + (andando ? Math.sin(t * 11 + f) * 0.3 : 0), 2.8, giro, false, esc);
  if (andando) { c.fillStyle = grad(c, 12, 0, 25, 0, 'rgba(255,244,207,0.38)', 'rgba(255,244,207,0)'); c.beginPath(); c.moveTo(12.4, -9.6); c.lineTo(25, -12.5); c.lineTo(25, -3); c.closePath(); c.fill(); }
  c.restore();
}
function desenharRoda(c, x, y, r, giro, longe, esc) {
  c.save(); c.translate(x, y); c.rotate(giro);
  desenharGuardado(c, 0, 0, `roda|${r}|${longe ? 1 : 0}`, { x: -r - 0.4, y: -r - 0.4, w: 2 * r + 0.8, h: 2 * r + 0.8 }, esc, (k) => {
    k.fillStyle = longe ? '#17191e' : '#24272e';
    for (let i = 0; i < 16; i++) { k.save(); k.rotate(i * Math.PI / 8); k.fillRect(-0.3, -r - 0.12, 0.6, 0.7); k.restore(); }   // garras da malha de aço
    elipse(k, 0, 0, r - 0.1, r - 0.1, longe ? '#1d2026' : '#30343d');
    if (longe) { elipse(k, 0, 0, r * 0.55, r * 0.55, '#33373f'); return; }
    elipse(k, 0, 0, r * 0.72, r * 0.72, '#1c1f25'); elipse(k, 0, 0, r * 0.64, r * 0.64, '#a6adbb');
    k.fillStyle = '#4a505e';
    for (let i = 0; i < 5; i++) { k.save(); k.rotate(i * Math.PI * 0.4); k.beginPath(); k.moveTo(-0.25, -0.6); k.lineTo(0.25, -0.6); k.lineTo(0.55, -r * 0.58); k.lineTo(-0.55, -r * 0.58); k.closePath(); k.fill(); k.restore(); }
    elipse(k, 0, 0, 0.62, 0.62, '#e8ebf1'); elipse(k, 0, 0, 0.3, 0.3, PAL.laranja);
  });
  c.restore();
}
function corpoRover(k, motorista) {
  // suspensão e assoalho
  for (const rx of [-8.4, 0, 8.4]) linha(k, rx, -3, rx * 0.72, -7, 0.9, '#4a505e');
  arred(k, -11, -8, 22.4, 2.4, 0.8, grad(k, 0, -8, 0, -5.6, '#4a505e', '#23262d'));
  // tanque de oxigênio atrás
  arred(k, -13.6, -13, 3, 6.2, 1.2, grad(k, -13.6, 0, -10.6, 0, '#7fa9d8', '#3d6ea8', '#274a74')); moldura(k, -13.6, -13, 3, 6.2, 1.2, 0.2); ret(k, -13.6, -10.4, 3, 0.5, '#e8ebf1');
  // casco pressurizado
  const casco = () => {
    k.beginPath(); k.moveTo(-11.6, -7.2); k.lineTo(-11.6, -14.4); k.quadraticCurveTo(-11.5, -17.6, -8.2, -17.8); k.lineTo(3, -17.8); k.quadraticCurveTo(5.4, -17.7, 7, -15.9);
    k.lineTo(11.2, -11.6); k.quadraticCurveTo(13, -10.6, 13, -8.8); k.quadraticCurveTo(13, -7, 11.6, -7); k.closePath();
  };
  casco(); k.fillStyle = grad(k, 0, -18, 0, -7, '#ffffff', '#f0f2f6', '#cdd3dd', '#9aa2b2'); k.fill();
  k.save(); casco(); k.clip();
  ret(k, -13, -10.6, 28, 1.2, PAL.laranja); ret(k, -13, -9.4, 28, 0.25, '#9a4412');
  ret(k, -13, -8.4, 28, 2, 'rgba(60,40,30,0.28)');   // poeira na barra
  ret(k, -11, -17.3, 14, 0.5, 'rgba(255,255,255,0.55)');
  k.restore(); casco(); tracar(k, 0.32);
  k.strokeStyle = 'rgba(80,88,104,0.45)'; k.lineWidth = 0.2; for (const sx of [-7.4, -1.1]) { k.beginPath(); k.moveTo(sx, -17.5); k.lineTo(sx, -10.7); k.stroke(); }
  // para-lamas
  for (const rx of [-8.4, 0, 8.4]) {
    k.fillStyle = '#2a2d35'; k.beginPath(); k.ellipse(rx, -4, 3.5, 3.6, 0, Math.PI, 0); k.closePath(); k.fill();
    k.strokeStyle = '#b4bac7'; k.lineWidth = 0.5; k.beginPath(); k.ellipse(rx, -4, 3.5, 3.6, 0, Math.PI * 1.04, Math.PI * 1.96); k.stroke();
  }
  // porta com visor e escotilha
  arred(k, -6.5, -16.4, 4.6, 8.4, 1.1, '#8a92a2'); arred(k, -6.1, -16, 3.8, 7.6, 0.9, grad(k, -6, 0, -2, 0, '#f4f6fa', '#c9cfda'));
  elipse(k, -4.2, -13.6, 1.35, 1.35, '#4a505e'); elipse(k, -4.2, -13.6, 1.02, 1.02, '#1d3550'); elipse(k, -4.5, -14, 0.4, 0.28, 'rgba(220,240,255,0.8)');
  ret(k, -3.3, -10.2, 0.8, 0.28, '#3a3f4b');
  elipse(k, -9.6, -13.6, 1.1, 1.1, '#4a505e'); elipse(k, -9.6, -13.6, 0.8, 0.8, '#1d3550'); elipse(k, -9.85, -13.9, 0.3, 0.22, 'rgba(220,240,255,0.8)');
  // para-brisa panorâmico e o motorista lá dentro
  const vidro = () => { k.beginPath(); k.moveTo(0.1, -16.8); k.lineTo(2.9, -16.8); k.quadraticCurveTo(4.8, -16.7, 6.1, -15.3); k.lineTo(9.8, -11.5); k.lineTo(0.9, -11.5); k.quadraticCurveTo(0.1, -11.5, 0.1, -12.2); k.closePath(); };
  vidro(); k.fillStyle = grad(k, 0, -17, 6, -11, '#36597e', '#1d3550', '#101d30'); k.fill();
  k.save(); vidro(); k.clip();
  if (motorista) {
    arred(k, 1.6, -13.2, 4.2, 3, 1, motorista); elipse(k, 3.8, -14, 1.75, 1.7, '#eef1f6'); elipse(k, 4.5, -13.9, 1.1, 1, '#14233a'); elipse(k, 4.7, -14.3, 0.4, 0.22, 'rgba(200,230,255,0.8)');
    linha(k, 5, -12.4, 6.8, -12.2, 0.6, motorista); linha(k, 6.9, -13, 7.5, -11.6, 0.35, '#8a92a2');
  }
  k.fillStyle = 'rgba(200,232,255,0.28)'; k.beginPath(); k.moveTo(0.6, -11); k.lineTo(3.2, -17); k.lineTo(4.4, -17); k.lineTo(1.9, -11); k.closePath(); k.fill();
  k.restore(); vidro(); tracar(k, 0.3);
  // teto: painel solar, caixa amarrada e barra de luz
  arred(k, -9.6, -19, 7, 0.7, 0.2, '#5d6575');
  k.fillStyle = grad(k, -10, -20.6, -3, -19, '#5f9be0', '#1f4f8a'); k.beginPath(); k.moveTo(-9.2, -20.4); k.lineTo(-3.6, -20.4); k.lineTo(-2.9, -19); k.lineTo(-9.9, -19); k.closePath(); k.fill(); tracar(k, 0.2);
  k.strokeStyle = 'rgba(210,230,255,0.55)'; k.lineWidth = 0.14; for (const sx of [-7.9, -6.4, -5]) { k.beginPath(); k.moveTo(sx, -20.4); k.lineTo(sx - 0.25, -19); k.stroke(); }
  arred(k, -1.9, -20.4, 2.6, 2.6, 0.3, '#b07a3c'); ret(k, -1.9, -20.4, 2.6, 0.5, '#d39a58'); ret(k, -0.9, -20.4, 0.5, 2.6, '#6b4724');
  arred(k, 2.2, -18.7, 2.6, 0.9, 0.35, '#3a3f4b'); for (const sx of [2.7, 3.5, 4.3]) elipse(k, sx, -18.3, 0.3, 0.3, '#ffe9a8');
  linha(k, -10.4, -17.2, -10.4, -23.2, 0.3, PAL.metalEsc);
  // para-choque e farol
  arred(k, 11.2, -7.4, 2.4, 1.4, 0.5, '#3a3f4b'); elipse(k, 12, -9.6, 0.95, 0.75, '#4a505e'); elipse(k, 12.2, -9.6, 0.7, 0.55, '#fff4cf');
}

// ---------------------------------------------------------------- foguete
/** Minifoguete na plataforma de lançamento: coifa laranja, faixa na cor do dono, escotilha, aletas, torre de serviço
 * com passarela, luzes piscando e vapor saindo do motor. Pés em (x, y). */
function fogueteNovo(c, x, y, t, cor) {
  desenharGuardado(c, x, y, `foguete2|${cor}`, { x: -11, y: -33, w: 23, h: 37 }, nitidez(c), (k) => {
    sapata(k, 0, -0.6, 8.6, 2.5, 1.3);
    k.strokeStyle = PAL.amarelo; k.lineWidth = 0.4; k.setLineDash([1.3, 0.9]); k.beginPath(); k.ellipse(0, -0.6, 7.3, 1.95, 0, 0, Math.PI * 2); k.stroke(); k.setLineDash([]);
    // torre treliçada e passarelas
    const tx = 5.4; ret(k, tx, -26, 0.5, 25, '#a6adbb'); ret(k, tx + 2, -26, 0.5, 25, '#5d6575');
    k.strokeStyle = '#8a92a2'; k.lineCap = 'butt'; k.lineWidth = 0.22;
    for (let q = -25.4; q < -2; q += 2.4) { k.beginPath(); k.moveTo(tx + 0.3, q); k.lineTo(tx + 2.2, q + 2.4); k.moveTo(tx + 0.3, q); k.lineTo(tx + 2.2, q); k.stroke(); }
    arred(k, tx - 0.5, -26.9, 3.5, 1, 0.3, '#4a505e');
    for (const py of [-20.2, -11]) { arred(k, 2, py, 4, 0.8, 0.2, PAL.laranja); ret(k, 2, py + 0.8, 4, 0.2, '#7a3a12'); }
    linha(k, 5.4, -15, 2.8, -13.4, 0.35, '#2a2d35');   // mangueira de combustível
    // motor e apoios
    k.fillStyle = grad(k, -2, 0, 2, 0, '#6d7484', '#3a3f4b', '#1b1d23'); k.beginPath(); k.moveTo(-1.3, -5.6); k.lineTo(1.3, -5.6); k.lineTo(2, -2.4); k.lineTo(-2, -2.4); k.closePath(); k.fill();
    elipse(k, 0, -2.4, 2, 0.5, '#15171c');
    for (const s of [-1, 1]) { linha(k, s * 2.8, -6, s * 4.6, -0.9, 0.5, '#5d6575'); elipse(k, s * 4.6, -0.7, 0.9, 0.35, '#3a3f4b'); }
    for (const s of [-1, 1]) {   // aletas
      k.fillStyle = s < 0 ? '#f0813f' : '#b34a1c'; k.beginPath(); k.moveTo(s * 2.6, -12.4); k.quadraticCurveTo(s * 5.3, -9.6, s * 5.5, -4.2); k.lineTo(s * 4.3, -4.9); k.quadraticCurveTo(s * 3.6, -5.8, s * 2.6, -5.8); k.closePath(); k.fill(); tracar(k, 0.24);
    }
    // corpo e coifa
    const corpo = () => {
      k.beginPath(); k.moveTo(-2.4, -5.2); k.quadraticCurveTo(-3.2, -8, -3.1, -20.4); k.quadraticCurveTo(-2.7, -27, 0, -31); k.quadraticCurveTo(2.7, -27, 3.1, -20.4); k.quadraticCurveTo(3.2, -8, 2.4, -5.2); k.quadraticCurveTo(0, -4.5, -2.4, -5.2); k.closePath();
    };
    corpo(); k.fillStyle = metalBranco(k, -3.2, 3.2); k.fill();
    k.save(); corpo(); k.clip();
    const faixa = (y0, h, q) => { k.fillStyle = q; k.beginPath(); k.moveTo(-4, y0); k.quadraticCurveTo(0, y0 + 0.9, 4, y0); k.lineTo(4, y0 + h); k.quadraticCurveTo(0, y0 + h + 0.9, -4, y0 + h); k.closePath(); k.fill(); };
    faixa(-34, 11, grad(k, -3, 0, 3, 0, '#e26a2a', '#ff9a5c', '#e8742a', '#9c3f14')); faixa(-22.9, 0.35, '#7a3a12');
    faixa(-14.6, 2.5, cor); faixa(-11.9, 0.45, cor); faixa(-7.4, 3.4, '#3a3f4b');
    ret(k, 1.5, -31, 2, 27, 'rgba(16,18,24,0.2)'); ret(k, -2, -30, 0.6, 24, 'rgba(255,255,255,0.35)');
    k.strokeStyle = 'rgba(80,88,104,0.4)'; k.lineWidth = 0.16; for (const yy of [-21.5, -16.2, -9.6]) { k.beginPath(); k.moveTo(-4, yy); k.quadraticCurveTo(0, yy + 0.9, 4, yy); k.stroke(); }
    k.restore(); corpo(); tracar(k, 0.3);
    // escotilha, porta e aleta da frente
    elipse(k, 0, -18.4, 1.5, 1.5, '#5d6575'); elipse(k, 0, -18.4, 1.12, 1.12, '#1d3550'); elipse(k, -0.3, -18.8, 0.5, 0.34, '#bfe6ff');
    arred(k, -0.8, -10.9, 1.6, 2.6, 0.5, '#8a92a2'); arred(k, -0.55, -10.6, 1.1, 2, 0.35, '#d9dde5');
    k.fillStyle = '#e8742a'; k.beginPath(); k.moveTo(-0.35, -8); k.lineTo(0.35, -8); k.lineTo(0.5, -2.8); k.lineTo(-0.5, -2.8); k.closePath(); k.fill(); tracar(k, 0.18);
    linha(k, 0, -31, 0, -32, 0.22, '#5d6575');
  });
  const liga = Math.floor(t * 1.5) % 2 === 0, alfa = c.globalAlpha;
  if (liga) { elipse(c, x, y - 32.2, 1, 1, 'rgba(255,90,79,0.3)'); elipse(c, x, y - 32.2, 0.45, 0.45, PAL.vermelho); }
  elipse(c, x + 7.2, y - 27.3, 0.4, 0.4, liga ? '#7a1d1d' : PAL.vermelho);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.5; elipse(c, x + Math.cos(a) * 8, y - 0.6 + Math.sin(a) * 2.2, 0.32, 0.24, (i + Math.floor(t * 3)) % 6 < 2 ? '#fff1b8' : '#8a6a30'); }   // balizas da plataforma
  for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4) % 1, s = i % 2 ? 1 : -1; c.globalAlpha = alfa * 0.34 * (1 - q); elipse(c, x + s * (1 + q * 5), y - 2 - q * 1.6, 0.9 + q * 2.2, 0.6 + q * 1.2, '#ffffff'); }
  c.globalAlpha = alfa;
}

// ---------------------------------------------------------------- outdoor
const linhasOutdoor = new Map();
/** Quebra o texto do comprador em até 3 linhas que caibam no holograma; null = comprido demais, então ele corre. */
function quebrarOutdoor(c, msg, largura) {
  let r = linhasOutdoor.get(msg); if (r !== undefined) return r;
  const palavras = msg.split(/\s+/).filter(Boolean); r = null;
  for (const [n, tam] of [[1, 5.4], [1, 4.4], [2, 4], [1, 3.6], [1, 3], [2, 3.2], [2, 2.7], [3, 2.5], [4, 2.15]]) {
    c.font = `bold ${tam}px system-ui, sans-serif`;
    const ls = []; let at = '';
    for (const p of palavras) { const j = at ? at + ' ' + p : p; if (c.measureText(j).width <= largura) at = j; else { if (at) ls.push(at); at = p; } }
    if (at) ls.push(at);
    if (ls.length <= n && ls.every((l) => c.measureText(l).width <= largura)) { r = { ls, tam }; break; }
  }
  if (linhasOutdoor.size > 300) linhasOutdoor.clear();
  linhasOutdoor.set(msg, r); return r;
}
/** Outdoor holográfico: base com projetores, dois mastros com suporte e o painel de luz com o texto do comprador. */
function outdoorNovo(c, x, y, t, texto) {
  desenharGuardado(c, x, y, 'outdoor2', { x: -14, y: -26, w: 29, h: 30 }, nitidez(c), (k) => {
    sombraElip(k, 0.5, 0.2, 11.4, 2);
    arred(k, -10, -2.2, 20, 2.8, 0.8, grad(k, 0, -2.2, 0, 0.6, '#5d6575', '#2a2d35')); moldura(k, -10, -2.2, 20, 2.8, 0.8, 0.24);
    poli(k, [[-9, -3.5], [9, -3.5], [10, -2.1], [-10, -2.1]], grad(k, 0, -3.6, 0, -2, '#c3c9d5', '#7d8596'));
    for (let i = 0; i < 10; i++) poli(k, [[-9.4 + i * 1.9, 0.2], [-8.5 + i * 1.9, 0.2], [-7.8 + i * 1.9, -0.7], [-8.7 + i * 1.9, -0.7]], i % 2 ? '#2a2d35' : PAL.amarelo);
    for (const s of [-1, 1]) {   // mastros, escoras e cantoneiras que seguram o painel
      const mx = s * 7.4, ex = s * 11.6;
      k.fillStyle = metalCinza(k, mx - 0.9, mx + 0.9); k.fillRect(mx - 0.8, -12, 1.6, 9.2); moldura(k, mx - 0.8, -12, 1.6, 9.2, 0.1, 0.2);
      ret(k, mx - 1.1, -7.6, 2.2, 0.8, PAL.laranja); linha(k, s * 6.6, -4, s * 4.4, -2.8, 0.6, '#5d6575'); arred(k, mx - 2, -11.6, 4, 1.4, 0.5, '#4a505e');
      arred(k, ex - 0.6, -22.4, 1.2, 11.8, 0.5, metalCinza(k, ex - 0.6, ex + 0.6)); moldura(k, ex - 0.6, -22.4, 1.2, 11.8, 0.5, 0.18);
      ret(k, ex - 0.2, -20.6, 0.4, 2.2, '#59e3dc'); ret(k, ex - 0.2, -14.2, 0.4, 2.2, '#59e3dc');
    }
    arred(k, -12.2, -23.3, 24.4, 1.4, 0.6, grad(k, 0, -23.3, 0, -21.9, '#d5dae3', '#7d8596')); moldura(k, -12.2, -23.3, 24.4, 1.4, 0.6, 0.22);
    for (const s of [-6.5, 0, 6.5]) { linha(k, s, -23.2, s, -24.6, 0.3, '#5d6575'); arred(k, s - 1, -25.2, 2, 0.8, 0.3, '#3a3f4b'); }   // refletores
    for (const s of [-4, 0, 4]) { elipse(k, s, -3, 1.4, 0.55, '#23262d'); elipse(k, s, -3.1, 1, 0.36, '#8ff5ee'); }   // projetores
  });
  const pisca = Math.floor(t * 6) % 41 === 0 ? 0.55 : 1;
  c.save();
  c.globalAlpha = 0.22 * pisca; poli(c, [[x - 4.6, y - 3.1], [x - 11, y - 11], [x + 11, y - 11], [x + 4.6, y - 3.1]], grad(c, 0, y - 3, 0, y - 11, '#59e3dc', 'rgba(89,227,220,0.1)'));
  c.globalAlpha = pisca;
  ret(c, x - 11, y - 22, 22, 11, grad(c, 0, y - 22, 0, y - 11, 'rgba(14,62,80,0.94)', 'rgba(8,38,54,0.94)'));
  c.fillStyle = 'rgba(120,240,232,0.08)'; for (let i = 0.4; i < 11; i += 1) c.fillRect(x - 11, y - 22 + i, 22, 0.35);
  const varre = (t * 2.2) % 14; if (varre < 10.2) ret(c, x - 11, y - 22 + varre, 22, 0.8, 'rgba(160,250,244,0.14)');   // linha de varredura
  c.strokeStyle = '#7af0e8'; c.lineWidth = 0.3; c.lineCap = 'butt';
  for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const px = x + sx * 10.3, py = y - 21.3 + sy * 9.6, v = sy ? -1 : 1; c.beginPath(); c.moveTo(px - sx * 2, py); c.lineTo(px, py); c.lineTo(px, py + v * 1.8); c.stroke(); }
  const msg = (texto || 'OPERAÇÃO MARTE ZERO').toUpperCase().trim(), q = quebrarOutdoor(c, msg, 19.4);
  c.textBaseline = 'middle'; c.fillStyle = '#f0fffe';
  if (q) { c.font = `bold ${q.tam}px system-ui, sans-serif`; c.textAlign = 'center'; q.ls.forEach((l, i) => c.fillText(l, x, y - 16.4 + (i - (q.ls.length - 1) / 2) * q.tam * 1.12)); }
  else { c.font = 'bold 3px system-ui, sans-serif'; const larg = c.measureText(msg).width; c.beginPath(); c.rect(x - 10, y - 21.6, 20, 10.2); c.clip(); c.textAlign = 'left'; c.fillText(msg, x + 10 - ((t * 6) % (larg + 22)), y - 16.4); }
  c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}

// ---------------------------------------------------------------- bandeira
/** Pintura do pano (w x h). `pais` = código da opção comprada; países com desenho próprio saem com ele, o resto em listras. */
function panoBandeira(k, w, h, cores, pais) {
  const hz = (...l) => l.forEach((q, i) => ret(k, 0, h * i / l.length, w, h / l.length + 0.05, q));
  const estrela = (cx, cy, r, q) => { k.fillStyle = q; k.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; k.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } k.closePath(); k.fill(); };
  const EM_PE = {   // listras verticais
    it: ['#009246', '#ffffff', '#ce2b37'], fr: ['#0055a4', '#ffffff', '#ef4135'], mx: ['#006847', '#ffffff', '#ce1126'], pe: ['#d91023', '#ffffff', '#d91023'],
    be: ['#1d1d1b', '#fdda24', '#ef3340'], ie: ['#169b62', '#ffffff', '#ff883e'], ng: ['#008751', '#ffffff', '#008751'], ro: ['#002b7f', '#fcd116', '#ce1126'],
  };
  if (EM_PE[pais]) { EM_PE[pais].forEach((q, i) => ret(k, w * i / 3, 0, w / 3 + 0.05, h, q)); return; }
  if (pais === 'br') {
    ret(k, 0, 0, w, h, '#169a44'); poli(k, [[w * 0.09, h / 2], [w / 2, h * 0.1], [w * 0.91, h / 2], [w / 2, h * 0.9]], '#f8dc1a');
    elipse(k, w / 2, h / 2, h * 0.25, h * 0.25, '#22408f'); k.save(); k.beginPath(); k.arc(w / 2, h / 2, h * 0.25, 0, 7); k.clip();
    k.strokeStyle = '#ffffff'; k.lineWidth = h * 0.05; k.beginPath(); k.arc(w * 0.44, h * 0.98, h * 0.52, -Math.PI * 0.75, -Math.PI * 0.1); k.stroke();
    for (const [a, b] of [[-0.1, 0.1], [0.06, 0.14], [-0.02, 0.18], [0.12, 0.06], [0.05, -0.13]]) elipse(k, w / 2 + a * h, h / 2 + b * h, h * 0.016, h * 0.016, '#ffffff');
    k.restore(); return;
  }
  if (pais === 'pt') {
    ret(k, 0, 0, w, h, '#da291c'); ret(k, 0, 0, w * 0.4, h, '#046a38'); elipse(k, w * 0.4, h / 2, h * 0.21, h * 0.21, '#ffe000');
    arred(k, w * 0.4 - h * 0.11, h * 0.37, h * 0.22, h * 0.26, h * 0.05, '#ffffff'); arred(k, w * 0.4 - h * 0.07, h * 0.41, h * 0.14, h * 0.17, h * 0.04, '#1f3f8a'); return;
  }
  if (pais === 'us') {
    for (let i = 0; i < 13; i++) ret(k, 0, h * i / 13, w, h / 13 + 0.02, i % 2 ? '#ffffff' : '#b22234');
    ret(k, 0, 0, w * 0.42, h * 7 / 13, '#3c3b6e'); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) elipse(k, w * (0.05 + i * 0.08), h * (0.08 + j * 0.125), h * 0.022, h * 0.022, '#ffffff'); return;
  }
  if (pais === 'jp') { ret(k, 0, 0, w, h, '#ffffff'); elipse(k, w / 2, h / 2, h * 0.3, h * 0.3, '#bc002d'); return; }
  if (pais === 'cl') { hz('#ffffff', '#d52b1e'); ret(k, 0, 0, w / 3, h / 2, '#0039a6'); estrela(w / 6, h / 4, h * 0.15, '#ffffff'); return; }
  if (pais === 'es') { ret(k, 0, 0, w, h, '#aa151b'); ret(k, 0, h / 4, w, h / 2, '#f1bf00'); return; }
  if (pais === 'co') { hz('#fcd116', '#fcd116', '#003893', '#ce1126'); return; }
  if (pais === 'ar') { hz('#74acdf', '#ffffff', '#74acdf'); elipse(k, w / 2, h / 2, h * 0.1, h * 0.1, '#f6b40e'); return; }
  if (pais === 'uy') { for (let i = 0; i < 9; i++) ret(k, 0, h * i / 9, w, h / 9 + 0.02, i % 2 ? '#0038a8' : '#ffffff'); ret(k, 0, 0, w * 0.38, h * 5 / 9, '#ffffff'); elipse(k, w * 0.19, h * 0.27, h * 0.15, h * 0.15, '#f6b40e'); return; }
  if (pais === 'ca') {
    ret(k, 0, 0, w, h, '#ffffff'); ret(k, 0, 0, w / 4, h, '#d80621'); ret(k, w * 0.75, 0, w / 4, h, '#d80621');
    poli(k, [[0, -0.3], [0.07, -0.16], [0.14, -0.19], [0.12, 0], [0.24, -0.06], [0.2, 0.06], [0.1, 0.16], [0.02, 0.15], [0.02, 0.28], [-0.02, 0.28], [-0.02, 0.15], [-0.1, 0.16], [-0.2, 0.06], [-0.24, -0.06], [-0.12, 0], [-0.14, -0.19], [-0.07, -0.16]].map(([a, b]) => [w / 2 + a * h, h / 2 + b * h]), '#d80621'); return;
  }
  if (pais === 'gb') {
    ret(k, 0, 0, w, h, '#012169'); k.save(); k.beginPath(); k.rect(0, 0, w, h); k.clip(); k.lineCap = 'butt';
    for (const [l, q] of [[0.2, '#ffffff'], [0.08, '#c8102e']]) { k.strokeStyle = q; k.lineWidth = h * l; k.beginPath(); k.moveTo(0, 0); k.lineTo(w, h); k.moveTo(w, 0); k.lineTo(0, h); k.stroke(); }
    ret(k, w / 2 - h * 0.17, 0, h * 0.34, h, '#ffffff'); ret(k, 0, h * 0.33, w, h * 0.34, '#ffffff'); ret(k, w / 2 - h * 0.1, 0, h * 0.2, h, '#c8102e'); ret(k, 0, h * 0.4, w, h * 0.2, '#c8102e'); k.restore(); return;
  }
  hz(...cores);
}
/** Bandeira no mastro, com o pano ondulando em dobras de luz e sombra. cores = listras (de cima para baixo);
 * `pais` = opção comprada, para os países com desenho próprio. Pé do mastro em (x, y). */
function bandeiraNova(c, x, y, t, cores, pais) {
  const esc = nitidez(c), W = 12.4, A = 8, TOPO = y - 23;
  desenharGuardado(c, x, y, 'mastro2', { x: -5, y: -26, w: 11, h: 30 }, esc, (k) => {
    sapata(k, 0, -0.4, 3.3, 1.15, 0.9); elipse(k, 0, -0.7, 1.5, 0.55, '#3a3f4b');
    for (const a of [0.4, 1.3, 2.2, 3.4, 4.6, 5.6]) elipse(k, Math.cos(a) * 2.4, -0.4 + Math.sin(a) * 0.8, 0.2, 0.14, '#33373f');
    ret(k, -0.45, -23.8, 0.9, 23.2, metalBranco(k, -0.5, 0.5)); moldura(k, -0.45, -23.8, 0.9, 23.2, 0.1, 0.16);
    ret(k, -0.75, -2.2, 1.5, 1.3, '#5d6575'); ret(k, -0.6, -9, 1.2, 0.5, PAL.laranja); linha(k, 0.65, -22.6, 0.65, -6, 0.12, '#e8e0d0'); arred(k, 0.35, -6.6, 0.9, 0.5, 0.2, '#4a505e');
    elipse(k, 0, -24.5, 0.95, 0.95, '#c8912a'); elipse(k, -0.2, -24.8, 0.55, 0.5, '#ffe08a');
  });
  const pano = guardado(`pano|${pais || ''}|${cores.join()}`, { x: 0, y: 0, w: W, h: A }, Math.max(4, esc), (k) => panoBandeira(k, W, A, cores, pais));
  const N = esc < 2 ? 8 : esc < 8 ? 26 : 62, pw = pano.width / N, l = W * 0.96 / N;
  const onda = (f) => (Math.sin(t * 4.2 - f * 5.2) * 1.15 + Math.sin(t * 6.1 - f * 8) * 0.25) * Math.pow(f, 0.8);
  for (let i = 0; i < N; i++) {
    const f = i / N, o = onda(f + 0.5 / N), x0 = x + 0.5 + f * W * 0.96;
    c.drawImage(pano, i * pw, 0, pw, pano.height, x0, TOPO + o, l + 0.06, A);
    const luz = Math.cos(t * 4.2 - f * 5.2) * Math.min(1, f * 3);
    ret(c, x0, TOPO + o, l + 0.02, A, luz > 0 ? `rgba(255,255,255,${(0.2 * luz).toFixed(3)})` : `rgba(10,12,30,${(-0.3 * luz).toFixed(3)})`);
  }
}

// ---------------------------------------------------------------- comércio
/** Quiosque de comércio: módulo pressurizado com toldo na cor do dono, balcão, prateleiras acesas, cardápio, fio de
 * luzes e caixote de colheita. Pés em (x, y). */
function comercioNovo(c, x, y, t, cor) {
  desenharGuardado(c, x, y, `comercio2|${cor}`, { x: -14, y: -24, w: 29, h: 28 }, nitidez(c), (k) => {
    sombraElip(k, 0.6, 0.2, 11, 2.1);
    arred(k, -9.6, -1.3, 19.2, 1.9, 0.5, grad(k, 0, -1.3, 0, 0.6, '#6d7484', '#2a2d35'));
    arred(k, -9, -14.6, 18, 13.6, 1.8, metalBranco(k, -9, 9)); moldura(k, -9, -14.6, 18, 13.6, 1.8, 0.3);
    // interior aceso com duas prateleiras
    arred(k, -7.2, -11.6, 14.4, 6.2, 0.5, grad(k, 0, -11.6, 0, -5.4, '#fff0c2', '#ffc46a', '#b9702c'));
    for (const py of [-8.6, -5.9]) ret(k, -7.2, py, 14.4, 0.35, '#7a4f22');
    const prod = ['#e04f5f', '#5fb84a', '#f4b400', '#3f8efc', '#e8742a', '#86c95c'];
    for (let i = 0; i < 8; i++) {
      const px = -6.3 + i * 1.8;
      if (i % 3 === 0) { arred(k, px - 0.5, -9.95, 1, 1.35, 0.25, prod[i % 6]); ret(k, px - 0.25, -10.25, 0.5, 0.35, '#e8ebf1'); } else if (i % 3 === 1) elipse(k, px, -9.15, 0.6, 0.55, prod[i % 6]); else arred(k, px - 0.6, -9.6, 1.2, 1, 0.15, prod[i % 6]);
    }
    for (let i = 0; i < 7; i++) elipse(k, -5.6 + i * 1.9, -6.45, 0.62, 0.55, prod[(i * 2 + 1) % 6]);
    k.strokeStyle = '#4a505e'; k.lineWidth = 0.45; k.beginPath(); k.roundRect(-7.2, -11.6, 14.4, 6.2, 0.5); k.stroke();
    // balcão de madeira
    arred(k, -8.2, -4.4, 16.4, 3.4, 0.3, grad(k, 0, -4.4, 0, -1, '#a9754a', '#6e4526')); for (let i = 1; i < 6; i++) ret(k, -8.2 + i * 2.73, -4.2, 0.18, 3.1, 'rgba(50,26,12,0.5)');
    arred(k, -9.4, -5.6, 18.8, 1.4, 0.4, grad(k, 0, -5.6, 0, -4.2, '#e2b27e', '#a8733f')); moldura(k, -9.4, -5.6, 18.8, 1.4, 0.4, 0.2);
    arred(k, 4.2, -7.2, 2, 1.7, 0.3, '#3a3f4b'); ret(k, 4.5, -6.9, 1.4, 0.7, '#8ff5ee'); arred(k, -5.8, -6.8, 1.1, 1.2, 0.25, '#f5f3ef'); elipse(k, -4.6, -6.2, 0.3, 0.35, '#f5f3ef');
    // toldo listrado com barrado ondulado
    const n = 9, L = 21.6, x0 = -L / 2;
    for (let i = 0; i < n; i++) {
      const a = x0 + 1.2 + i * (L - 2.4) / n, b = a + (L - 2.4) / n, a2 = x0 + i * L / n, b2 = a2 + L / n;
      k.fillStyle = i % 2 ? '#f6f3ec' : cor; k.beginPath(); k.moveTo(a, -15); k.lineTo(b, -15); k.lineTo(b2, -11.2); k.quadraticCurveTo((a2 + b2) / 2, -9.2, a2, -11.2); k.closePath(); k.fill();
      k.fillStyle = 'rgba(20,12,8,0.16)'; k.beginPath(); k.moveTo(a2, -11.9); k.lineTo(b2, -11.9); k.lineTo(b2, -11.2); k.quadraticCurveTo((a2 + b2) / 2, -9.2, a2, -11.2); k.closePath(); k.fill();
    }
    poli(k, [[x0 + 1.2, -15], [-x0 - 1.2, -15], [-x0, -11.2], [x0, -11.2]], grad(k, 0, -15, 0, -11, 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)'));
    k.beginPath(); k.moveTo(x0, -11.2); k.lineTo(x0 + 1.2, -15); k.lineTo(-x0 - 1.2, -15); k.lineTo(-x0, -11.2); tracar(k, 0.26);
    // teto: painel solar, exaustor e letreiro com a xícara
    arred(k, -8.6, -16.2, 17.2, 1.4, 0.5, grad(k, 0, -16.2, 0, -14.8, '#eef1f6', '#a6adbb')); moldura(k, -8.6, -16.2, 17.2, 1.4, 0.5, 0.2);
    poli(k, [[-7.8, -18], [-3.6, -18], [-3.1, -16.4], [-8.3, -16.4]], '#2a5f9e'); k.strokeStyle = 'rgba(210,230,255,0.6)'; k.lineWidth = 0.13; for (const sx of [-6.8, -5.7, -4.6]) { k.beginPath(); k.moveTo(sx, -18); k.lineTo(sx - 0.1, -16.4); k.stroke(); }
    arred(k, 5.6, -18.6, 2, 2.5, 0.4, metalCinza(k, 5.6, 7.6)); arred(k, 5.2, -19.1, 2.8, 0.8, 0.3, '#3a3f4b');
    linha(k, -1.2, -16, -1.2, -18, 0.35, '#5d6575'); linha(k, 3.2, -16, 3.2, -18, 0.35, '#5d6575');
    arred(k, -2.4, -22.4, 6.8, 4.6, 0.9, '#23262d'); k.strokeStyle = PAL.amarelo; k.lineWidth = 0.35; k.beginPath(); k.roundRect(-2.4, -22.4, 6.8, 4.6, 0.9); k.stroke();
    arred(k, -0.5, -20.7, 2.4, 1.9, 0.6, '#ffe1a0'); k.strokeStyle = '#ffe1a0'; k.lineWidth = 0.32; k.beginPath(); k.arc(2.1, -19.9, 0.55, -Math.PI / 2, Math.PI / 2); k.stroke();
    k.lineWidth = 0.2; for (const vx of [0.2, 1.2]) { k.beginPath(); k.moveTo(vx, -21); k.quadraticCurveTo(vx + 0.4, -21.4, vx, -21.8); k.stroke(); }
    // cavalete com o cardápio e caixote de colheita
    k.save(); k.translate(-11.6, 0.4); poli(k, [[-1.4, 0], [-1, -5], [1.3, -5], [1.8, 0]], '#8a5a34'); poli(k, [[-1, -0.8], [-0.7, -4.6], [1, -4.6], [1.35, -0.8]], '#23262d'); for (let i = 0; i < 4; i++) ret(k, -0.5, -4 + i * 0.75, i % 2 ? 1 : 1.3, 0.25, i ? '#d9d4c8' : PAL.amarelo); k.restore();
    for (let i = 0; i < 4; i++) elipse(k, 10.2 + i * 0.95, -2.9, 0.65, 0.6, i % 2 ? '#e04f3a' : '#5fb84a');
    arred(k, 9.6, -2.6, 4, 3, 0.25, '#a9754a'); for (const yy of [-1.8, -0.8]) ret(k, 9.6, yy, 4, 0.2, '#5f3a1e'); moldura(k, 9.6, -2.6, 4, 3, 0.25, 0.18);
  });
  for (let i = 0; i < 8; i++) {   // fio de luzes
    const f = i / 7, lx = x - 10 + f * 20, ly = y - 8.9 + Math.sin(f * Math.PI * 3) * 0.25, on = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.7);
    elipse(c, lx, ly, 0.85, 0.85, `rgba(255,214,130,${(0.28 * on).toFixed(3)})`); elipse(c, lx, ly, 0.34, 0.4, on > 0.4 ? '#fff0bf' : '#d9a850');
  }
  const alfa = c.globalAlpha;
  for (let i = 0; i < 2; i++) { const q = (t * 0.35 + i / 2) % 1; c.globalAlpha = alfa * 0.28 * (1 - q); elipse(c, x + 6.6 + q * 1.6, y - 19.6 - q * 4, 0.6 + q * 1.3, 0.5 + q, '#ffffff'); }
  c.globalAlpha = alfa;
}

// ---------------------------------------------------------------- monumento
/** Estátua dourada do colono (astronauta de braço erguido) num pedestal de pedra em degraus, com placa e refletores. */
function estatuaNova(c, x, y, seed, esc) {
  desenharGuardado(c, x, y, 'estatua2', { x: -11, y: -34, w: 23, h: 38 }, Math.max(esc || 1, nitidez(c)), (k) => {
    const degrau = (yy, rx, ry, h) => {
      k.fillStyle = grad(k, -rx, 0, rx, 0, '#b9ada1', '#e9e0d5', '#b3a699', '#74675c'); k.beginPath(); k.ellipse(0, yy + h, rx, ry, 0, 0, Math.PI); k.lineTo(-rx, yy); k.ellipse(0, yy, rx, ry, 0, Math.PI, 0, true); k.closePath(); k.fill(); tracar(k, 0.2);
      elipse(k, 0, yy, rx, ry, grad(k, -rx, 0, rx, 0, '#f4ece2', '#d8cdc1', '#a99c90')); k.beginPath(); k.ellipse(0, yy, rx, ry, 0, 0, Math.PI * 2); tracar(k, 0.16);
    };
    sombraElip(k, 1, 0.4, 8.6, 2.3);
    degrau(-1.6, 8, 2.1, 1.6); degrau(-3, 6.4, 1.7, 1.4); degrau(-8, 4.6, 1.25, 4.6);
    arred(k, -2.6, -6.2, 5.2, 2.4, 0.3, '#8a5c0c'); arred(k, -2.35, -5.95, 4.7, 1.9, 0.2, grad(k, -2, 0, 2.4, 0, '#ffe9a0', '#d79f2a', '#a8741a')); for (const yy of [-5.5, -4.8]) ret(k, -1.5, yy, 3, 0.25, '#7a500c');
    for (const s of [-1, 1]) {   // refletores no pé
      arred(k, s * 5.6 - 0.7, -3.4, 1.4, 1, 0.3, '#3a3f4b'); elipse(k, s * 5.4, -3.4, 0.55, 0.3, '#fff1c0');
      poli(k, [[s * 5.8, -3.4], [s * 4.9, -3.4], [s * -1, -18], [s * 4, -20]], grad(k, s * 5.4, -3.4, s * 1.5, -17, 'rgba(255,232,170,0.3)', 'rgba(255,232,170,0)'));
    }
    // o colono: mesmo esqueleto do mapa, banhado a ouro
    const E = 22, tmp = novoCanvas(16 * E, 20 * E), q = tmp.getContext('2d'); q.scale(E, E); q.translate(8, 19); q.scale(1.16, 1.16);
    astro(q, 0, 0, 's', 'ceu', 0, { acento: '#d6d6d6', acento2: '#b4b4b4' }, true, 0.2);
    const forma = novoCanvas(tmp.width, tmp.height); forma.getContext('2d').drawImage(tmp, 0, 0);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'multiply'; ret(q, 0, 0, tmp.width, tmp.height, '#ffc73d');
    q.globalCompositeOperation = 'screen'; ret(q, 0, 0, tmp.width, tmp.height, grad(q, 0, 0, tmp.width, tmp.height, '#b98420', '#5a3a08', '#1c0f00'));
    q.globalCompositeOperation = 'destination-in'; q.drawImage(forma, 0, 0);
    k.drawImage(tmp, -8, -27, 16, 20);
  });
}

// ---------------------------------------------------------------- caixa
/** Caixa de suprimentos (item genérico da loja): caixote metálico com cantoneiras e cintas na cor do dono. */
function caixaNova(c, x, y, cor) {
  desenharGuardado(c, x, y, `caixa2|${cor}`, { x: -7, y: -11, w: 15, h: 13 }, nitidez(c), (k) => {
    sombraElip(k, 0.6, 0, 5.4, 1.3);
    arred(k, -4.6, -6, 9.2, 6, 0.5, grad(k, 0, -6, 0, 0, '#d5dae3', '#8a92a2')); poli(k, [[-3.8, -8.6], [3.8, -8.6], [4.6, -5.8], [-4.6, -5.8]], '#eef1f6');
    ret(k, -2.9, -6, 1, 6, cor); ret(k, 1.9, -6, 1, 6, cor); poli(k, [[-2.5, -8.6], [-1.7, -8.6], [-1.9, -5.8], [-2.9, -5.8]], tom(cor, 1.25)); poli(k, [[1.7, -8.6], [2.5, -8.6], [2.9, -5.8], [1.9, -5.8]], tom(cor, 1.25));
    for (const [a, b] of [[-4.6, -6], [3.5, -6], [-4.6, -1.1], [3.5, -1.1]]) arred(k, a, b, 1.1, 1.1, 0.2, '#4a505e');
    arred(k, -1.2, -4.4, 2.4, 2, 0.3, '#3a3f4b'); rotulo(k, -0.95, -3.05, 'OMZ', 0.95, '#ffd98a');
    moldura(k, -4.6, -6, 9.2, 6, 0.5, 0.24); k.beginPath(); k.moveTo(-4.6, -5.8); k.lineTo(-3.8, -8.6); k.lineTo(3.8, -8.6); k.lineTo(4.6, -5.8); tracar(k, 0.24);
  });
}

// ================================================================== PETS (cachorro, gato e macaco) de capacete
const PELOS = {   // pelo, sombra do pelo, focinho e barriga
  cachorro: [['#eba758', '#9a5418', '#fff0d8'], ['#6a6488', '#2e2a45', '#f3eefe'], ['#b4bccf', '#6b7390', '#f7f9fd'], ['#f3eefe', '#8d7a6a', '#ffffff']],
  gato: [['#f0a04b', '#b8641c', '#fff3e0'], ['#4a4462', '#1f1b2e', '#f3eefe'], ['#a9aec2', '#5f6680', '#f3f5fb'], ['#f1e4cc', '#5a3f33', '#fffaf0']],
  macaco: [['#7a4d30', '#3e2416', '#f2c9a0'], ['#e8962c', '#a85c10', '#ffd9a0'], ['#8d8d9e', '#55556a', '#ecdccb']],
};
/** Pet do colono de traje: pelagem pelo dono (seed), colete branco e laranja com mochilinha de oxigênio, botinhas,
 * bolha de vidro em volta da cabeça e rabo da espécie. Mesmas poses de lib/pet.ts. Pés em (x, y). */
function petNovo(c, x, y, o) {
  const esp = PELOS[o.especie] ? o.especie : 'cachorro', L = PELOS[esp], [C, cs, w] = L[Math.abs(Math.floor(o.seed || 0)) % L.length];
  const d = o.dir < 0 ? -1 : 1, t = o.t, pose = o.pose, pulo = o.pulo || 0;
  const orelha = (hx, hy, frente) => {
    if (esp === 'gato') {
      const s = frente ? 1 : -1; poli(c, [[hx + s * 0.8 - 0.8, hy - 1], [hx + s * 0.8 - 0.1, hy - 3], [hx + s * 0.8 + 0.8, hy - 1]], frente ? C : cs);
      if (frente) poli(c, [[hx + 0.35, hy - 1.2], [hx + 0.72, hy - 2.4], [hx + 1.2, hy - 1.2]], '#e79a92');
    } else if (esp === 'macaco') { if (!frente) { elipse(c, hx - 1.8, hy - 0.15, 0.85, 0.95, cs); elipse(c, hx - 1.8, hy - 0.1, 0.5, 0.6, w); } }
    else if (frente) { c.fillStyle = cs; c.beginPath(); c.moveTo(hx - 1.3, hy - 1.4); c.quadraticCurveTo(hx - 2.5, hy - 0.6, hx - 1.9, hy + 1.2); c.quadraticCurveTo(hx - 0.9, hy + 1.2, hx - 0.5, hy - 1); c.closePath(); c.fill(); }
  };
  const cabeca = (hx, hy, dorme) => {
    orelha(hx, hy, false);
    elipse(c, hx, hy, 1.95, 1.75, cs); elipse(c, hx - 0.08, hy - 0.12, 1.8, 1.6, C); elipse(c, hx - 0.5, hy - 1, 0.9, 0.4, tom(C, 1.25));
    if (esp === 'macaco') { elipse(c, hx + 0.55, hy + 0.05, 1.25, 1.2, w); elipse(c, hx + 0.8, hy + 0.65, 1.05, 0.7, tom(w, 1.2)); }
    else if (esp === 'gato') { elipse(c, hx + 0.95, hy + 0.5, 0.85, 0.6, w); for (const s of [0, 0.35]) linha(c, hx + 0.9, hy + 0.5 + s, hx - 0.4, hy + 0.4 + s * 1.6, 0.1, 'rgba(255,255,255,0.65)'); for (const s of [-0.5, 0.1]) linha(c, hx + s, hy - 1.5, hx + s + 0.1, hy - 0.95, 0.28, cs); }
    else { elipse(c, hx + 1.35, hy + 0.5, 1.05, 0.72, w); elipse(c, hx + 0.45, hy - 0.45, 0.7, 0.68, w); }
    orelha(hx, hy, true);
    const ox = hx + (esp === 'macaco' ? 0.35 : 0.5), oy = hy - 0.25;
    if (dorme) linha(c, ox - 0.35, oy + 0.1, ox + 0.35, oy + 0.1, 0.24, '#151018');
    else {
      const pisca = Math.sin(t * 1.7 + (o.seed || 0)) > 0.985;
      for (const q of esp === 'macaco' ? [ox, ox + 0.95] : [ox]) { elipse(c, q, oy, 0.36, pisca ? 0.06 : 0.42, '#151018'); if (!pisca) elipse(c, q + 0.1, oy - 0.15, 0.13, 0.13, '#ffffff'); }
    }
    if (esp === 'macaco') { elipse(c, hx + 1.2, hy + 0.35, 0.16, 0.1, cs); c.strokeStyle = cs; c.lineWidth = 0.18; c.beginPath(); c.arc(hx + 0.9, hy + 0.65, 0.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    else if (esp === 'gato') elipse(c, hx + 1.5, hy + 0.22, 0.2, 0.16, '#d9737a');
    else { elipse(c, hx + 2.2, hy + 0.22, 0.34, 0.26, '#151018'); if (!dorme) elipse(c, hx + 1.5, hy + 1.2, 0.3, 0.35 + Math.abs(Math.sin(t * 8)) * 0.12, '#f07a86'); }
    // bolha de vidro com aro
    const bx = hx + 0.25, by = hy - 0.35;
    elipse(c, bx, by, 3, 2.95, 'rgba(200,235,255,0.14)');
    c.strokeStyle = 'rgba(235,248,255,0.8)'; c.lineWidth = 0.28; c.beginPath(); c.ellipse(bx, by, 3, 2.95, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.42; c.lineCap = 'round'; c.beginPath(); c.ellipse(bx, by, 2.4, 2.35, 0, Math.PI * 1.08, Math.PI * 1.36); c.stroke();
  };
  c.save(); c.translate(x, y); c.scale(d * 0.9, 0.9);
  sombraElip(c, 0, 0.2, 4 - pulo * 0.2, 0.95);
  c.translate(0, -pulo);
  const rabo = (caminho, larg) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [l, q] of [[larg + 0.35, cs], [larg, C]]) { c.strokeStyle = q; c.lineWidth = l; c.beginPath(); caminho(); c.stroke(); } };
  if (pose === 'dormindo') {
    const r = Math.sin(t * 1.6) * 0.1;
    elipse(c, -0.6, -1.6, 3.7, 1.95 + r, cs); elipse(c, -0.7, -1.8, 3.5, 1.75 + r, C); arred(c, -2.6, -3.5 - r, 3.2, 2.6, 1, '#eef1f6'); ret(c, -2.6, -2.4 - r, 3.2, 0.5, PAL.laranja);
    rabo(() => { c.moveTo(-4, -1); c.quadraticCurveTo(-3.6, 0.3, -0.6, -0.1); }, 0.75);
    cabeca(2.7, -1.9, true); c.restore(); return;
  }
  const corre = pose === 'correndo', anda = pose === 'andando' || corre;
  const ph = t * (corre ? 16 : 10), sent = pose === 'sentado' || pose === 'coco';
  const corpoY = (sent ? -3.2 : -3.7) + (anda ? Math.abs(Math.sin(ph)) * 0.25 : 0), inclina = sent ? -0.42 : pose === 'comendo' ? 0.15 : 0;
  if (esp === 'macaco') { const a = Math.sin(t * 1.8) * 0.4; rabo(() => { c.moveTo(-2.8, corpoY); c.bezierCurveTo(-7, corpoY + 0.6, -7 + a, corpoY - 5.4, -4.6 + a, corpoY - 5.2); c.quadraticCurveTo(-3.4 + a, corpoY - 4.6, -4.4 + a, corpoY - 3.8); }, 0.7); }
  else if (esp === 'gato') { const a = Math.sin(t * 2) * 0.9; rabo(() => { c.moveTo(-2.8, corpoY); c.bezierCurveTo(-5.8, corpoY, -3.6 + a, corpoY - 3.4, -5 + a, corpoY - 5); }, 0.75); }
  else { const a = Math.sin(t * (anda ? 14 : 9)) * 1.1; rabo(() => { c.moveTo(-2.8, corpoY - 0.4); c.quadraticCurveTo(-4.4, corpoY - 1, -4.5 + a * 0.6, corpoY - 3.2); }, 0.95); }
  // patas com botinha (as de lá mais escuras)
  for (const [px, fase, lado] of [[-1.4, Math.PI, 1], [2.3, 0, 1], [-1.9, 0, 0], [1.9, Math.PI, 0]]) {
    const sw = anda ? Math.sin(ph + fase) * (corre ? 1.5 : 0.95) : 0, sobe = anda ? Math.max(0, Math.cos(ph + fase)) * 0.6 : 0;
    let pe = { x: px + sw, y: -sobe };
    if (sent && px < 0) pe = { x: px + 1, y: -0.1 };
    if (pose === 'xixi' && px < 0 && lado) pe = { x: px - 1.8, y: corpoY + 0.4 };
    if (pose === 'cocando' && px > 0 && lado === 0) pe = { x: px + 0.6, y: corpoY - 2.6 + Math.sin(t * 20) * 0.4 };
    linha(c, px, corpoY + 0.6, pe.x, pe.y - 0.8, 1.1, lado ? cs : C); arred(c, pe.x - 0.65, pe.y - 1, 1.6, 1.05, 0.42, lado ? '#3a3f4b' : '#5d6575'); if (!lado) ret(c, pe.x - 0.6, pe.y - 1.05, 1.2, 0.28, PAL.laranja);
  }
  c.save(); c.translate(0, corpoY); c.rotate(inclina);
  elipse(c, 0, 0.1, 3.4, 1.95, cs); elipse(c, -0.1, -0.08, 3.25, 1.75, C); elipse(c, 0.3, 0.85, 2.2, 0.75, w);
  // colete, faixa, mochilinha e luz
  arred(c, -1.7, -2.05, 3.5, 3.6, 1.1, '#c3c9d5'); arred(c, -1.7, -2.05, 3.2, 3.1, 1.1, '#f4f6fa');
  ret(c, -1.7, -0.55, 3.5, 0.6, PAL.laranja); arred(c, -1.5, -3.1, 2.5, 1.3, 0.45, '#7d8596'); arred(c, -1.5, -3.1, 2.5, 0.5, 0.25, '#b4bac7'); elipse(c, 0.65, -2.35, 0.2, 0.2, Math.floor(t * 2) % 2 ? PAL.verde : '#1f5c35');
  arred(c, 1.6, -1.5, 1, 2, 0.45, '#3f8efc');   // coleira
  c.save(); c.translate(3.1, pose === 'comendo' ? 1 : -2.1); c.rotate(-inclina); cabeca(0, 0, false); c.restore();
  c.restore();
  c.restore();
}
function bolaNova(c, x, y, alt) { sombraElip(c, x, y, 1, 0.35); elipse(c, x, y - alt - 0.9, 0.9, 0.9, '#ffc83d'); elipse(c, x - 0.3, y - alt - 1.2, 0.35, 0.3, '#fff3b0'); }

// ================================================================== TRILHAS (terra batida com marcas de pneu)
/** Caminho de terra batida entre dois pontos (ou uma lista), com bordas suaves e as duas marcas de pneu. */
function trilhaNova(c, pts, larg = 9, alfa = 1) {
  c.save(); c.globalAlpha = alfa; c.lineCap = 'round'; c.lineJoin = 'round';
  const tra = (lw, cor, dx = 0) => { c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x + dx, p.y) : c.moveTo(p.x + dx, p.y))); c.stroke(); };
  tra(larg + 3, 'rgba(150,72,40,0.12)'); tra(larg, 'rgba(222,160,114,0.42)'); tra(larg * 0.6, 'rgba(230,172,128,0.25)');
  c.setLineDash([2.2, 0.8]);
  for (const lado of [-larg * 0.26, larg * 0.26]) {
    c.strokeStyle = 'rgba(110,52,30,0.28)'; c.lineWidth = 0.9; c.beginPath();
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)], dx = q.x - r.x, dy = q.y - r.y, n = Math.hypot(dx, dy) || 1;
      const X = p.x - dy / n * lado, Y = p.y + dx / n * lado; i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.stroke();
  }
  c.restore();
}

return { PAL, tom, faixaDoZoom, modoLonge, sombraNova, blocoTerrenoNovo, habitacaoNova, capsulaNova, laboratorioNovo, astronautaNovo, direcaoDe, acaoDoColono, formigaNova, predioNovo, moduloPousoNovo, muroNovo, torreVigiaNova, pracaNova, tatuNovo, espanadorNovo, rodinhaNovo, crateraBatizadaNova, roverNovo, fogueteNovo, outdoorNovo, bandeiraNova, comercioNovo, estatuaNova, caixaNova, petNovo, bolaNova, trilhaNova };
})();
