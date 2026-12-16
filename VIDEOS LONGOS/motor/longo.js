// Expedição Norte · motor de imagem dos VÍDEOS LONGOS (16:9). Separado da fábrica dos Shorts.
// Cada quadro é função do tempo: desenhar(t) acha a fala do momento, desenha o cenário dela em pixel art
// (tela interna PW x PH ampliada 4x) e por cima, na resolução cheia, o relógio, os medidores e a legenda gigante.

const W = 1920, H = 1080, PW = 480, PH = 270, ESC = 4;
const FONTE = '"Press Start 2P", monospace';
const COR = { fundo: '#0b0914', noite: '#0e0b18', duna: '#3a2420', duna2: '#4a2c24', areia: '#6e4430', poeira: '#7a5236',
  ouro: '#ffc83d', ciano: '#3fd0c9', alerta: '#e04f5f', ok: '#4ed37a', branco: '#eef0f8', cinza: '#9aa0b5', escuro: '#2a2140' };

// ---- acentos das MAIÚSCULAS desenhados à mão (a Press Start 2P desenha mal Ã, Ô...), igual à fábrica
(function () {
  const P = CanvasRenderingContext2D.prototype;
  const MARCA = { '̃': [[1, -3], [2, -3], [5, -3], [0, -2], [3, -2], [4, -2]], '́': [[4, -3], [5, -3], [3, -2], [4, -2]],
    '̀': [[1, -3], [2, -3], [2, -2], [3, -2]], '̂': [[2, -3], [3, -3], [4, -3], [1, -2], [2, -2], [4, -2], [5, -2]] };
  const AC = /[ÃÕÂÊÎÔÛÁÉÍÓÚÀ]/;
  const env = (orig, modo) => function (str, x, y) {
    str = String(str);
    if (!AC.test(str) || !/Press Start 2P/.test(this.font)) return orig.apply(this, arguments);
    const tam = parseFloat((this.font.match(/([\d.]+)px/) || [0, 16])[1]);
    const ls = [...str].map((ch) => (AC.test(ch) ? { b: ch.normalize('NFD')[0], m: ch.normalize('NFD')[1] } : { b: ch, m: null }));
    const s = ls.map((l) => l.b).join(''), larg = this.measureText(s).width, passo = larg / Math.max(1, ls.length);
    const x0 = this.textAlign === 'center' ? x - larg / 2 : (this.textAlign === 'right' || this.textAlign === 'end') ? x - larg : x;
    const topo = y - this.measureText('H').actualBoundingBoxAscent, al = this.textAlign;
    this.textAlign = 'left'; orig.call(this, s, x0, y); this.textAlign = al;
    const u = tam / 8, bd = modo === 'stroke' ? this.lineWidth / 2 : 0, antes = this.fillStyle;
    if (modo === 'stroke') this.fillStyle = this.strokeStyle;
    ls.forEach((l, i) => { for (const [cx, cy] of MARCA[l.m] || []) this.fillRect(x0 + i * passo + cx * u - bd, topo + cy * u - bd, u + bd * 2, u + bd * 2); });
    this.fillStyle = antes;
  };
  if (!P.__acentosPT) { P.fillText = env(P.fillText, 'fill'); P.strokeText = env(P.strokeText, 'stroke'); P.__acentosPT = true; }
})();

const tela = document.getElementById('tela');
const ctx = tela.getContext('2d', { alpha: false });
const px = document.createElement('canvas'); px.width = PW; px.height = PH;
const g = px.getContext('2d');
ctx.imageSmoothingEnabled = false; g.imageSmoothingEnabled = false;
let LT = null;

// ---------------------------------------------------------------- utilidades
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const suave = (k) => (k = clamp(k), k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const saida = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const A = (a, f) => { const o = g.globalAlpha; g.globalAlpha = o * a; f(); g.globalAlpha = o; };
function seg(a, b, w, c) { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y))); for (let i = 0; i <= n; i++) R(a.x + (b.x - a.x) * i / n - w / 2, a.y + (b.y - a.y) * i / n - w / 2, w, w, c); }
function rr(x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), r); g.fill(); }
function circ(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
// texto na tela cheia (coordenadas 1920x1080)
function T(str, x, y, tam, cor, o = {}) {
  ctx.font = `${tam}px ${FONTE}`;
  let s = tam;
  while (o.maxW && ctx.measureText(str).width > o.maxW && s > 10) { s -= 2; ctx.font = `${s}px ${FONTE}`; }
  ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
  if (o.borda !== false) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, s * 0.32); ctx.strokeStyle = '#05040a'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = cor; ctx.fillText(str, x, y);
}
// rótulo escrito na ilustração (coordenadas da tela interna)
let CAM = { vx: 0, vy: 0, vw: PW, vh: PH };
function rotulo(str, x, y, cor = COR.ouro, tam = 22, al = 'center') {
  POS.push(() => {
    const X = (x - CAM.vx) / CAM.vw * W, Y = (y - CAM.vy) / CAM.vh * H, z = Math.sqrt(PW / CAM.vw);
    if (X < -400 || X > W + 400 || Y < 128 || Y > H - 150) return;   // nunca por cima do relógio nem da legenda
    T(str, X, Y, tam * Math.min(1.7, z), cor, { maxW: 900 * z, al });
  });
}
let POS = [];

// ---------------------------------------------------------------- peças comuns
function ceu(noite, poeira = 0, t = 0) {
  const gr = g.createLinearGradient(0, 0, 0, PH);
  if (noite) { gr.addColorStop(0, '#07060f'); gr.addColorStop(0.75, '#1c1222'); gr.addColorStop(1, '#2e1a1a'); }
  else { gr.addColorStop(0, '#5e3f2c'); gr.addColorStop(0.7, '#8a5c3c'); gr.addColorStop(1, '#6e4430'); }
  g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  if (noite) for (let i = 0; i < 90; i++) if (hash(i, 3) > poeira * 1.2) R(hash(i, 1) * PW, hash(i, 2) * PH * 0.6, 1, 1, i % 11 ? '#c9ced9' : '#8fe6ff');
  if (poeira > 0) A(poeira * 0.8, () => R(0, 0, PW, PH, noite ? '#3a2418' : '#7a5236'));
}
function dunas(base, t, cores = [COR.duna2, COR.duna], desloca = 0) {
  cores.forEach((cor, c) => {
    g.fillStyle = cor; g.beginPath(); g.moveTo(0, PH);
    for (let x = 0; x <= PW; x += 4) g.lineTo(x, base + c * 16 - Math.sin((x + desloca) * (0.012 + c * 0.01) + c * 2) * (16 - c * 5) - Math.sin((x + desloca) * 0.031) * 4);
    g.lineTo(PW, PH); g.fill();
  });
}
function vento(t, n, forca, cor = '#b98a62') {
  for (let i = 0; i < n; i++) {
    const v = 120 + hash(i, 4) * 200 * forca, x = PW - ((t * v + hash(i, 5) * PW * 2) % (PW + 60)), y = hash(i, 6) * PH;
    A(0.25 + hash(i, 7) * 0.5, () => R(x, y, 6 + forca * 14, 1, cor));
  }
}
// colono de traje (de lado): corpo do traje claro, faixa da cor da pessoa, visor escuro
const PESSOA = { voce: { faixa: '#ff8a3d' }, vinny: { faixa: '#4ed37a' } };   // 'vinny' = o parceiro de 'você' (troca nas partes pares)
function astronauta(x, chao, t, o = {}) {
  const d = o.dir || 1, e = o.esc || 1, anda = o.anda ? Math.sin(t * 9 + (o.fase || 0)) : 0, faixa = (PESSOA[o.quem] || PESSOA.voce).faixa;
  const s = (v) => v * e;
  seg({ x: x - s(2), y: chao - s(9) }, { x: x - s(2) + anda * s(3), y: chao }, s(3), '#c9ced9');
  seg({ x: x + s(2), y: chao - s(9) }, { x: x + s(2) - anda * s(3), y: chao }, s(3), '#d8dbe6');
  R(x - s(5), chao - s(20), s(10), s(12), '#e4e6f0'); R(x - s(5), chao - s(15), s(10), s(2), faixa);
  R(x - d * s(8), chao - s(19), s(3), s(9), '#9aa0b5');                                 // mochila
  const braco = o.braco ? o.braco : { x: x + d * s(4) - anda * s(3), y: chao - s(9) };
  seg({ x: x + d * s(3), y: chao - s(18) }, braco, s(2.5), '#d8dbe6');
  R(x - s(5), chao - s(29), s(10), s(9), '#eef0f8'); R(x + d * s(0.5) - s(2.5) + d * s(1), chao - s(27), s(5), s(5), '#2a3050');
  R(x + d * s(1.5), chao - s(26), s(1.5), s(1.5), '#8fe6ff');
  return { cab: { x, y: chao - s(29) }, mao: braco };
}
function rover(x, chao, t, o = {}) {   // rover da colônia de lado, com reboque opcional
  const d = o.dir || 1, anda = !!o.anda, giro = anda ? t * 6 : 0;
  if (o.reboque) {
    const rx = x - d * 46;
    seg({ x: rx + d * 18, y: chao - 8 }, { x: x - d * 20, y: chao - 8 }, 2, '#6b6f86');
    R(rx - 18, chao - 16, 36, 9, '#9aa0b5'); R(rx - 18, chao - 16, 36, 1, '#c9ced9');
    if (o.caixas) { R(rx - 14, chao - 23, 9, 7, '#b8913f'); R(rx - 3, chao - 22, 8, 6, '#b8913f'); }
    for (const wx of [rx - 11, rx + 11]) { circ(wx, chao - 4, 4, '#1b1530'); R(wx - 1, chao - 5, 2, 2, '#9aa0b5'); }
  }
  for (const wx of [x - 15, x, x + 15]) { circ(wx, chao - 5, 5, '#1b1530'); const a = giro + wx; R(wx + Math.cos(a) * 3 - 1, chao - 5 + Math.sin(a) * 3 - 1, 2, 2, '#6b6f86'); }
  R(x - 21, chao - 19, 42, 8, '#e4e6f0'); R(x - 21, chao - 13, 42, 2, '#9aa0b5'); R(x - 17, chao - 17, 9, 2, '#e2603b');
  R(x - 23, chao - 22, 30, 3, '#2c4fb8');
  R(x + d * 8 - 6, chao - 27, 12, 8, '#e4e6f0'); R(x + d * 8 - 4, chao - 25, 8, 4, COR.ciano);
  R(x + d * 2, chao - 38, 2, 16, '#9aa0b5'); R(x + d * 2 - 3, chao - 41, 8, 4, '#c9ced9');
  if (o.farol) A(0.35, () => { g.fillStyle = '#fff4c2'; g.beginPath(); g.moveTo(x + d * 21, chao - 15); g.lineTo(x + d * 120, chao - 30); g.lineTo(x + d * 120, chao + 4); g.fill(); });
  if (o.poeira) A(0.85, () => { R(x - 24, chao - 8, 48, 8, '#7a5236'); R(x - 20, chao - 22, 28, 3, '#7a5236'); });
}
function barracaFora(x, chao, t, tremor = 0) {
  const s = Math.sin(t * 13) * tremor * 2;
  g.fillStyle = '#d8dbe6'; g.beginPath(); g.ellipse(x + s, chao, 34, 26, 0, Math.PI, 0); g.fill();
  for (let i = 1; i < 4; i++) { g.strokeStyle = '#9aa0b5'; g.lineWidth = 1; g.beginPath(); g.ellipse(x + s, chao, 34 * i / 4, 26, 0, Math.PI, 0); g.stroke(); }
  R(x - 5 + s, chao - 14, 10, 8, '#ffe58a');
}
function treno(x, chao, t, o = {}) {   // o piso da barraca virado trenó, com a carga presa com fita
  R(x - 30, chao - 5, 60, 5, '#c9ced9'); R(x - 32, chao - 7, 4, 4, '#c9ced9');
  if (o.carga !== false) {
    R(x - 24, chao - 15, 7, 10, '#e4e6f0'); R(x - 24, chao - 15, 7, 2, COR.ciano);
    if (!o.semUm) { R(x - 15, chao - 15, 7, 10, '#e4e6f0'); R(x - 15, chao - 15, 7, 2, COR.ciano); }
    R(x - 5, chao - 12, 8, 7, '#2c6fb8'); R(x + 5, chao - 11, 8, 6, '#8a6a42');
    R(x + 16, chao - 13, 7, 8, '#8a4a2a'); A(0.4, () => R(x + 16, chao - 18, 7, 5, '#bff8ff')); R(x + 19, chao - 18, 1, 4, COR.ok);
    R(x - 26, chao - 9, 52, 1, '#9aa0b5');
  }
}
function marcasZig(x0, x1, y, t, cor = '#3a1c12', desloca = 0) {   // as duas linhas em zigue-zague no chão
  for (let x = x0; x < x1; x += 2) {
    const q = ((x + desloca) % 28 + 28) % 28, dy = q < 14 ? q / 14 : (28 - q) / 14;
    R(x, y + dy * 8, 2, 1, cor); R(x, y + 6 + dy * 8, 2, 1, cor);
  }
}
function capacete(x, y, e, faixa, d, t, o = {}) {   // capacete grande de perfil (plano médio)
  const s = (v) => v * e;
  R(x - s(26), y + s(22), s(52), s(40), '#d8dbe6'); R(x - s(26), y + s(34), s(52), s(5), faixa);
  circ(x, y, s(26), '#e4e6f0'); circ(x, y, s(24), '#eef0f8');
  g.fillStyle = '#1e2440'; g.beginPath(); g.ellipse(x + d * s(8), y + s(2), s(14), s(16), 0, 0, Math.PI * 2); g.fill();
  A(0.5, () => { g.fillStyle = '#8fe6ff'; g.beginPath(); g.ellipse(x + d * s(4), y - s(6), s(4), s(6), -0.5, 0, Math.PI * 2); g.fill(); });
  if (o.respira) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; A((1 - q) * 0.35, () => R(x + d * s(12), y + s(10) - q * s(14), s(2), s(2), '#ffffff')); }
}
function painel(x, y, w, h, cor = '#07060f') { R(x - 3, y - 3, w + 6, h + 6, '#3a3352'); R(x, y, w, h, cor); for (let yy = y; yy < y + h; yy += 3) A(0.05, () => R(x, yy, w, 1, '#ffffff')); }

// ---------------------------------------------------------------- peças da Parte 3 (debaixo da escotilha)
// luz somada (modo 'lighter'), brilho redondo, feixe da lanterna do capacete e o pulso de 7 s do lugar
function luz(f) { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = o; }
function brilho(x, y, r, cor, a) {
  if (!(a > 0.003) || !(r > 0)) return;
  luz(() => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); A(Math.min(1, a), () => { g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }); });
}
function feixe(x, y, ang, comp, abre, forca = 0.3) {
  luz(() => {
    const gr = g.createRadialGradient(x, y, 2, x, y, comp);
    gr.addColorStop(0, `rgba(255,244,200,${forca})`); gr.addColorStop(0.5, `rgba(255,244,200,${forca * 0.35})`); gr.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, comp, ang - abre, ang + abre); g.closePath(); g.fill();
  });
  brilho(x, y, 6, '#fff4c2', 0.9);
}
function girado(x, y, a, f) { g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); f(); g.restore(); }
// cabo esticado de a até b, contínuo, com uma vibração (barriga) no meio
function cabo(a, b, vib = 0, cor = '#eef0f8') { let ant = a; for (let i = 1; i <= 24; i++) { const u = i / 24, q = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * vib }; seg(ant, q, 1.6, cor); ant = q; } }
const onda7 = (t, t0 = 0) => Math.exp(-((((t - t0) % 7) + 7) % 7) * 1.6);

// colono de traje articulado (de lado, ou de costas com costas: true). Poses: parado, anda, sobe, cai, agacha,
// aponta, estende (mão em o.mao). Respira parado, balança andando, joelhos e cotovelos dobram. Devolve a lanterna.
function colono(x, chao, t, o = {}) {
  const e = o.esc || 1, d = o.dir || 1, s = (v) => v * e, faixa = (PESSOA[o.quem] || PESSOA.voce).faixa;
  const pose = o.pose || 'parado', f = o.fase || 0, ciclo = t * 5 + f;
  const anda = pose === 'anda', agacha = pose === 'agacha', sobe = pose === 'sobe', cai = pose === 'cai';
  const BR = '#e4e6f0', SO = '#a4a9bc', CL = '#f6f7fb';
  const bob = anda ? Math.abs(Math.sin(ciclo)) * s(1.1) : sobe ? Math.abs(Math.sin(ciclo * 0.6)) * s(0.8) : Math.sin(t * 1.7 + f) * s(0.35);
  const yQ = chao - s(13) + (agacha ? s(6) : 0) - bob, yO = yQ - s(12);
  if (o.costas) {
    // de costas (na escada): pernas e braços alternando, mochila grande, capacete visto por trás
    for (const lado of [-1, 1]) {
      const k = sobe ? Math.sin(ciclo * 0.6 + (lado > 0 ? 0 : Math.PI)) : cai ? Math.sin(t * 13 + lado) : 0;
      const pe = { x: x + lado * s(cai ? 6 : 3), y: chao - Math.max(0, k) * s(5) }, joelho = { x: x + lado * s(cai ? 6 : 3.5), y: (yQ + pe.y) / 2 - Math.max(0, k) * s(1.5) };
      seg({ x: x + lado * s(2.5), y: yQ }, joelho, s(4), BR); seg(joelho, pe, s(3.6), BR); R(pe.x - s(2.5), pe.y - s(2), s(5), s(2.4), '#6b6f86');
      const ombro = { x: x + lado * s(5.5), y: yO + s(1.5) };
      const mao = cai ? { x: ombro.x + lado * s(8), y: ombro.y - s(5) + Math.sin(t * 14 + lado) * s(2) } : { x: ombro.x + lado * s(1), y: ombro.y - s(8) + Math.sin(ciclo * 0.6 + (lado > 0 ? Math.PI : 0)) * s(4) };
      const cot = { x: (ombro.x + mao.x) / 2 + lado * s(2.5), y: (ombro.y + mao.y) / 2 + s(1) };
      seg(ombro, cot, s(3.4), BR); seg(cot, mao, s(3), BR); R(mao.x - s(1.8), mao.y - s(1.8), s(3.6), s(3.6), '#9aa0b5');
    }
    R(x - s(6), yO - s(1), s(12), yQ - yO + s(2), BR); R(x - s(6), yO + s(4), s(12), s(2), faixa);
    R(x - s(5), yO - s(2), s(10), s(13), '#b8bccb'); R(x - s(5), yO - s(2), s(10), s(1), CL); R(x - s(3.5), yO + s(1), s(7), s(5), '#8a8fa4');
    R(x + s(2), yO + s(8), s(1.5), s(1.5), Math.floor(t * 2 + f) % 2 ? '#4ed37a' : '#1e5a32');
    circ(x, yO - s(6), s(6.4), '#d8dbe6'); circ(x, yO - s(6.5), s(5.6), CL); R(x - s(4), yO - s(1.5), s(8), s(1.5), '#9aa0b5');
    const lamp = { x: x, y: yO - s(12) }; R(lamp.x - s(1.5), lamp.y, s(3), s(2), '#fff4c2');
    return { lamp, mao: null };
  }
  const perna = (lado, fundo) => {
    const fase = lado > 0 ? 0 : Math.PI, k = anda ? Math.sin(ciclo + fase) : 0, qx = x + d * lado * s(1.5), cor = fundo ? SO : BR;
    let pe, joelho;
    if (agacha) {
      if (fundo) { joelho = { x: qx - d * s(1), y: chao - s(1.5) }; pe = { x: qx - d * s(7), y: chao }; }
      else { joelho = { x: qx + d * s(6), y: yQ - s(2) }; pe = { x: qx + d * s(5), y: chao }; }
    } else if (o.pes) {   // pés presos em pontos dados (degraus): o joelho dobra para a frente
      pe = o.pes[lado > 0 ? 0 : 1];
      const dist = Math.hypot(pe.x - qx, pe.y - yQ), sobra = Math.max(0, s(13) - dist);
      joelho = { x: (qx + pe.x) / 2 + d * (s(1.2) + sobra * 0.8), y: (yQ + pe.y) / 2 - sobra * 0.3 };
    } else if (cai) { pe = { x: qx + lado * s(5), y: chao - s(3) + Math.sin(t * 12 + lado) * s(2) }; joelho = { x: (qx + pe.x) / 2, y: (yQ + pe.y) / 2 - s(1) }; }
    else {
      pe = { x: qx + d * k * s(5), y: chao - (anda ? Math.max(0, Math.cos(ciclo + fase)) * s(1.6) : 0) };
      joelho = { x: (qx + pe.x) / 2 + d * s(1.1) * (0.4 + Math.abs(k)), y: (yQ + pe.y) / 2 - Math.abs(k) * s(0.5) };
    }
    seg({ x: qx, y: yQ }, joelho, s(4.2), cor); seg(joelho, pe, s(3.8), cor);
    R(joelho.x - s(1.6), joelho.y - s(1.6), s(3.2), s(3.2), fundo ? '#7a7f96' : '#c4c8d6');
    R(pe.x - s(2.6) + d * s(0.9), pe.y - s(2.3), s(5.8), s(2.5), fundo ? '#4a4e64' : '#6b6f86');
  };
  const braco = (lado, fundo) => {
    const ombro = { x: x + d * s(lado > 0 ? 2 : -1.5), y: yO + s(1.5) }, cor = fundo ? SO : BR;
    let mao;
    if ((pose === 'estende' || agacha) && !fundo && o.mao) mao = o.mao;
    else if (pose === 'aponta' && !fundo) mao = { x: ombro.x + d * s(12), y: ombro.y - s(5) };
    else if (cai) mao = { x: ombro.x + lado * s(8), y: ombro.y - s(6) + Math.sin(t * 14 + lado) * s(2) };
    else { const sw = anda ? Math.sin(ciclo + (lado > 0 ? Math.PI : 0)) : Math.sin(t * 1.7 + f + lado) * 0.12; mao = { x: ombro.x + d * sw * s(5) + d * s(agacha ? 3 : 0), y: ombro.y + s(10.5) - (agacha ? s(2) : 0) }; }
    // cotovelo: dobra para baixo quando a mão está perto do ombro
    const dist = Math.hypot(mao.x - ombro.x, mao.y - ombro.y), falta = Math.max(0, s(12) - dist) * 0.7;
    const cot = { x: (ombro.x + mao.x) / 2 - d * falta * 0.3, y: (ombro.y + mao.y) / 2 + falta };
    seg(ombro, cot, s(3.6), cor); seg(cot, mao, s(3.2), cor);
    R(mao.x - s(1.9), mao.y - s(1.9), s(3.8), s(3.8), fundo ? '#6b6f86' : '#9aa0b5');
    return mao;
  };
  braco(-1, true); perna(-1, true);
  // mochila (atrás)
  const mx = d > 0 ? x - s(10) : x + s(5);
  R(mx, yO - s(2), s(5), s(14), '#b0b4c4'); R(mx, yO - s(2), s(5), s(1), CL);
  R(mx + s(1.5), yO + s(1), s(2), s(1.5), Math.floor(t * 2 + f) % 2 ? '#4ed37a' : '#1e5a32');
  perna(1, false);
  // tronco
  R(x - s(5.5), yO - s(1), s(11), yQ - yO + s(3), BR); R(x - s(5.5) + (d > 0 ? 0 : s(9)), yO - s(1), s(2), yQ - yO + s(3), SO);
  R(x - s(5.5), yO + s(4.5), s(11), s(2), faixa);
  R(x + d * s(1) - (d > 0 ? 0 : s(4)), yO + s(0.5), s(4), s(3), '#3a3352');
  for (let i = 0; i < 2; i++) R(x + d * s(1.5) - (d > 0 ? 0 : s(3)) + i * s(1.5), yO + s(1.3), s(1), s(1), Math.floor(t * 3 + i + f) % 3 ? COR.ciano : '#1e5a5a');
  const mao = braco(1, false);
  // capacete
  const hx = x + d * s(0.5), hy = yO - s(6.5) + (agacha ? s(0.5) : 0);
  R(x - s(3.5), yO - s(1.5), s(7), s(1.5), '#9aa0b5');
  circ(hx, hy, s(6.5), '#d8dbe6'); circ(hx - d * s(0.4), hy - s(0.4), s(5.9), CL);
  const vy = hy + (o.olha === 'cima' ? -s(1.6) : 0);
  g.fillStyle = '#161b36'; g.beginPath(); g.ellipse(hx + d * s(2.4), vy, s(3.8), s(4.3), 0, 0, Math.PI * 2); g.fill();
  A(0.55, () => { g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(hx + d * s(2.4), vy + s(1.2), s(3), s(2), 0, 0, Math.PI); g.fill(); });
  R(hx + d * s(1.6), vy - s(2.6), s(1.3), s(1.3), '#ffffff');
  seg({ x: hx - d * s(3), y: hy - s(5) }, { x: hx - d * s(5), y: hy - s(10) }, s(0.7), '#9aa0b5');
  const lamp = { x: hx + d * s(4.2), y: hy - s(4.6) };
  R(lamp.x - s(1.3), lamp.y - s(1), s(2.6), s(2), '#fff4c2');
  return { lamp, mao };
}

// o tubo de lava em perspectiva: seções que somem no escuro (paredes contínuas), veios correndo ao longo do túnel com
// um pulso de luz que vem do fundo até a câmera a cada 7 s, cristais no pé das paredes, marcas no chão, névoa e esporos
function tunel(t, o = {}) {
  const vx = o.vx ?? 300, vy = o.vy ?? 112, N = 15, ac = o.acende ?? 1, av = o.avanco || 0;
  const sc = (z) => 1 / (0.26 + Math.max(0.03, z) * 0.24);
  const q7 = ((((t - (o.t0 || 0)) % 7) + 7) % 7), frente = q7 / 2.4;
  const mix = (a, b, u) => `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;
  const ponto = (z, a, enc = 1) => { const s = sc(z); return { x: vx + Math.cos(a) * 230 * s * enc, y: vy + 95 * s - Math.sin(a) * 210 * s * enc, s }; };
  const ANG = [0.16, 0.42, 0.72, 1.08, 1.5, 1.98, 2.34, 2.66, 2.94];
  R(0, 0, PW, PH, '#030207');
  brilho(vx, vy + 14, 80, '#1f8f7a', 0.4 * ac);
  const base = Math.floor(av), fr = av - base;
  for (let i = N; i >= 0; i--) {
    const z = i - fr, z2 = z + 1, s = sc(z), s2 = sc(z2), id = i + base, neb = clamp(z / N), pos = 1 - clamp(z / N);
    const fy = vy + 95 * s, fy2 = vy + 95 * s2;
    const onda = Math.exp(-Math.pow((frente - pos) * 4, 2)), aceso = clamp((ac * 1.35 - z / N) * 4);
    g.fillStyle = mix([22, 16, 30], [4, 3, 9], neb);
    g.beginPath(); g.moveTo(vx - 230 * s, fy); g.lineTo(vx + 230 * s, fy); g.lineTo(vx + 230 * s2, fy2); g.lineTo(vx - 230 * s2, fy2); g.closePath(); g.fill();
    g.fillStyle = mix(id % 2 ? [32, 24, 44] : [27, 20, 37], [5, 4, 10], neb);
    g.beginPath(); g.ellipse(vx, fy, 230 * s, 210 * s, 0, Math.PI, 0); g.lineTo(vx + 230 * s2, fy2); g.ellipse(vx, fy2, 230 * s2, 210 * s2, 0, 0, Math.PI, true); g.closePath(); g.fill();
    g.strokeStyle = mix([70, 56, 92], [8, 6, 14], Math.min(1, neb * 1.2)); g.lineWidth = Math.max(1, 1.6 * s);
    g.beginPath(); g.ellipse(vx, fy, 230 * s, 210 * s, 0, Math.PI, 0); g.stroke();
    A(0.5 * (1 - neb), () => { g.strokeStyle = '#120d18'; g.lineWidth = Math.max(1, 3 * s); g.beginPath(); g.ellipse(vx, fy + 2 * s, 226 * s, 206 * s, 0, Math.PI, 0); g.stroke(); });
    for (let j = 0; j < 12; j++) { const P = ponto(z + hash(id, j + 20), hash(id, j) * Math.PI); A(0.55 * (1 - neb), () => R(P.x, P.y, 3 * P.s, 1.4 * P.s, j % 3 ? '#3a3150' : '#120d18')); }
    for (let v = 0; v < ANG.length; v++) {
      const P = ponto(z, ANG[v] + Math.sin(id * 1.3 + v) * 0.05), Q = ponto(z2, ANG[v] + Math.sin((id + 1) * 1.3 + v) * 0.05);
      const br = aceso * (0.2 + 0.8 * onda) * (1 - neb * 0.55), cor = v % 3 === 1 ? '#a77dff' : '#38e0bd';
      if (br > 0.02) { A(br, () => seg(P, Q, Math.max(1, 1.3 * P.s), cor)); if (onda > 0.35) brilho(P.x, P.y, 9 * P.s, cor, br * 0.45); }
    }
    for (const lado of [-1, 1]) {
      if (hash(id, lado + 5) < 0.3) continue;
      const x0 = vx + lado * 205 * s * (0.82 + hash(id, lado + 6) * 0.12), cor = hash(id, lado + 8) > 0.6 ? '#a77dff' : '#38e0bd';
      const br = aceso * (0.35 + 0.65 * onda) * (1 - neb * 0.4);
      for (let j = 0; j < 3; j++) {
        const h = (8 + hash(id, lado * 3 + j) * 22) * s, x = x0 + (j - 1) * 6 * s, incl = (j - 1) * 3 * s;
        const forma = () => { g.beginPath(); g.moveTo(x - 3 * s, fy); g.lineTo(x + incl, fy - h); g.lineTo(x + 3 * s, fy); g.closePath(); g.fill(); };
        g.fillStyle = mix([18, 34, 40], [5, 6, 12], neb); forma();
        A(br, () => { g.fillStyle = cor; forma(); }); A(br, () => R(x + incl * 0.5 - 0.5, fy - h * 0.8, 1, h * 0.6, '#e6fff9'));
      }
      brilho(x0, fy - 10 * s, 22 * s, cor, br * 0.4);
    }
    for (let u = 0; u < 1; u += 0.08) {   // as marcas em zigue-zague no chão, fugindo para o fundo
      const zz = z + u, ss = sc(zz), y = vy + 95 * ss, w = ((zz * 5) % 2 + 2) % 2, dz = w < 1 ? w : 2 - w;
      A(0.75 * (1 - neb), () => { R(vx + (-16 + dz * 9) * ss, y, Math.max(1, 1.6 * ss), 1, '#4f8a9a'); R(vx + (6 + dz * 9) * ss, y, Math.max(1, 1.6 * ss), 1, '#4f8a9a'); });
    }
  }
  for (let i = 0; i < 5; i++) A(0.07, () => { g.fillStyle = '#6fd8c0'; g.beginPath(); g.ellipse(((t * 6 * (1 + i * 0.3) + i * 97) % (PW + 240)) - 120, vy + 95 * sc(1.5 + i * 1.6) - 3, 130, 5 + i * 2, 0, 0, Math.PI * 2); g.fill(); });
  for (let i = 0; i < 60; i++) {
    const z = 0.5 + hash(i, 40) * N * 0.55, P = ponto(z, hash(i, 41) * Math.PI, hash(i, 42) * 0.95), sz = Math.max(1, P.s * 0.7);
    const y = P.y - ((t * 4 * P.s + hash(i, 43) * 60) % 60) + Math.sin(t * 0.6 + i) * 2;
    A((0.15 + 0.45 * ac) * (1 - z / N), () => R(P.x + Math.sin(t * 0.4 + i * 2) * 4 * P.s, y, sz, sz, '#bff8ee'));
  }
  return { vx, vy, sc };
}
function pedrasFrente() {
  g.fillStyle = '#010003';
  g.beginPath(); g.moveTo(0, PH); g.lineTo(0, 196); g.lineTo(14, 206); g.lineTo(26, 230); g.lineTo(46, 246); g.lineTo(60, PH); g.fill();
  g.beginPath(); g.moveTo(PW, PH); g.lineTo(PW, 186); g.lineTo(464, 200); g.lineTo(452, 226); g.lineTo(430, 250); g.lineTo(410, PH); g.fill();
}
// a câmara entalhada (a "base"): parede de hexágonos que acende com o tic, pilares com sulcos de luz, chão em
// perspectiva com três canais de luz que levam ao anel
function camara(t, o = {}) {
  const pul = o.pulso || 0;
  const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#030208'); gr.addColorStop(0.55, '#130e1c'); gr.addColorStop(1, '#09060f');
  g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  const r = o.perto ? 15 : 11;
  for (let row = 0; row < 20; row++) for (let col = 0; col < 30; col++) {
    const x = col * r * 1.75 + (row % 2) * r * 0.87, y = row * r * 1.5;
    if (y > PH + r || x > PW + r || (!o.perto && y > 216)) continue;
    const dist = Math.hypot(x - 240, y - 124) / 260, especial = hash(row, col) > 0.86;
    const on = o.apagada ? 0 : (especial ? 0.2 : 0.04) + pul * Math.exp(-dist * 2.5) * (especial ? 0.9 : 0.35);
    g.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.closePath();
    g.strokeStyle = '#231b2f'; g.lineWidth = 1; g.stroke();
    if (on > 0.03) { A(on * 0.5, () => { g.fillStyle = '#38e0bd'; g.fill(); }); }
    A(0.5, () => R(x - r * 0.5, y - r * 0.86, r, 1, '#2e2540'));
  }
  if (!o.perto) {
    for (const x of [30, 450]) {
      R(x - 20, 0, 40, 216, '#0c0913'); R(x - 20, 0, 3, 216, '#211a2c'); R(x + 17, 0, 3, 216, '#050308');
      for (let j = 0; j < 3; j++) A(o.apagada ? 0.04 : 0.25 + pul * 0.75, () => R(x - 8 + j * 7, 12, 2, 192, '#38e0bd'));
      brilho(x, 110, 34, '#38e0bd', o.apagada ? 0 : 0.08 + pul * 0.3);
    }
    g.fillStyle = '#0a0711'; g.fillRect(0, 214, PW, PH - 214); R(0, 214, PW, 1, '#2a2236');
    for (let kq = -8; kq <= 8; kq++) A(0.6, () => seg({ x: 240 + kq * 14, y: 215 }, { x: 240 + kq * 70, y: PH }, 1, '#1c1528'));
    for (let j = 1; j < 6; j++) { const y = 214 + j * j * 2.2; A(0.6, () => R(0, y, PW, 1, '#1c1528')); }
    for (const fim of [110, 240, 370]) {
      A(o.apagada ? 0.05 : 0.3 + pul * 0.5, () => seg({ x: 240, y: 216 }, { x: fim, y: PH }, 2, '#38e0bd'));
      if (!o.apagada && pul > 0.02) { const u = 1 - pul; brilho(lerp(240, fim, u), lerp(216, PH, u), 10 + u * 14, '#9ff5e2', pul); }
    }
  }
  for (let i = 0; i < 30; i++) { const q = (t * 0.03 + hash(i, 92)) % 1; A(0.35, () => R(hash(i, 93) * PW + Math.sin(t * 0.5 + i) * 6, PH - q * PH, 1, 1, '#9ff5e2')); }
}

// ---------------------------------------------------------------- peças da Parte 4
// a trinca no visor do parceiro com as voltas de fita prateada (e, se tiver, a ponta solta, o gelo e a bolsinha)
function trincaFita(x, y, e, t, o = {}) {
  const s = (v) => v * e;
  const pts = [[8, -22], [2, -10], [7, -2], [-4, 9], [0, 17]];
  for (let i = 1; i < pts.length; i++) seg({ x: x + s(pts[i - 1][0]), y: y + s(pts[i - 1][1]) }, { x: x + s(pts[i][0]), y: y + s(pts[i][1]) }, Math.max(1, s(0.6)), '#eef0f8');
  for (let v = 0; v < 3; v++) {
    const solta = o.solta && v === 1, lev = solta ? 0.5 + Math.sin(t * 18) * 0.25 : o.assenta && v === 1 ? 0.5 * (1 - clamp(o.assenta * 1.5)) : 0;
    g.save(); g.translate(x + s(2), y + s(-8 + v * 9)); g.rotate(-0.25 + v * 0.12);
    R(s(-16), s(-2), s(16), s(4), '#aeb4c4'); R(s(-16), s(-2), s(16), s(0.8), '#e4e6f0');
    g.rotate(-lev); R(0, s(-2), s(16), s(4), '#aeb4c4'); R(0, s(-2), s(16), s(0.8), '#e4e6f0');
    g.restore();
  }
  if (o.solta) for (let i = 0; i < 16; i++) { const q = (t * 2.2 + i / 16) % 1, a = -0.9 + hash(i, 61) * 0.8; A(1 - q, () => R(x + s(10) + Math.cos(a) * q * s(40), y + Math.sin(a) * q * s(40), Math.max(1, s(0.8)), Math.max(1, s(0.8)), '#ffffff')); }
  if (o.gelo) for (let i = 0; i < 40; i++) A(0.5 * (1 - (o.assenta || 0)), () => R(x + (hash(i, 62) - 0.5) * s(36), y + (hash(i, 63) - 0.5) * s(46), Math.max(1, s(0.7)), Math.max(1, s(0.7)), '#e8f8ff'));
  if (o.bolsa) { R(x - s(7), y - s(9), s(14), s(10), '#ff8a3d'); R(x - s(7), y - s(9), s(14), s(1.2), '#ffc27a'); brilho(x, y - s(4), s(16), '#ff8a3d', 0.35 + 0.15 * Math.sin(t * 3)); }
}
// os fios do jardim crescendo na parede sempre alguns metros à frente (fixos em profundidade, mesmo com vocês andando)
function fiosNaFrente(V, t, t0) {
  for (let i = 0; i < 26; i++) {
    const z = 2.4 + hash(i, 71) * 2.4, s = V.sc(z), lado = i % 2 ? 1 : -1, a = lado > 0 ? 0.2 + hash(i, 72) * 0.7 : Math.PI - 0.2 - hash(i, 72) * 0.7;
    const bx = V.vx + Math.cos(a) * 225 * s, by = V.vy + 95 * s - Math.sin(a) * 205 * s;
    const nx = -Math.cos(a), ny = Math.sin(a), h = (10 + hash(i, 73) * 14) * s * 0.5, on = 0.35 + 0.65 * onda7(t, t0 + hash(i, 74) * 0.8);
    let pa = { x: bx, y: by };
    for (let j = 1; j <= 6; j++) { const u = j / 6, pb = { x: bx + nx * h * u + Math.sin(t + i + u * 3) * s, y: by + ny * h * u - u * h * 0.4 }; A(on, () => seg(pa, pb, Math.max(1, s * 0.5), i % 3 ? '#38e0bd' : '#a77dff')); pa = pb; }
    brilho(pa.x, pa.y, 5 * s, '#38e0bd', on * 0.6);
  }
}
// gelo no tubo: crosta branca nas paredes perto e pingentes no arco
function geloTubo(V, t) {
  for (let i = 0; i < 70; i++) {
    const z = 0.3 + hash(i, 81) * 5, s = V.sc(z), a = hash(i, 82) * Math.PI;
    const x = V.vx + Math.cos(a) * 228 * s, y = V.vy + 95 * s - Math.sin(a) * 208 * s;
    A(0.55 * (1 - z / 6), () => R(x, y, 3 * s, 1.5 * s, '#cfeeff'));
    if (a > 1.1 && a < 2.0 && hash(i, 83) > 0.4) A(0.7 * (1 - z / 6), () => seg({ x, y }, { x, y: y + (4 + hash(i, 84) * 8) * s }, Math.max(1, s * 0.6), '#e8f8ff'));
  }
  luz(() => A(0.06, () => R(0, 0, PW, PH, '#4a7ab0')));
}

// ---------------------------------------------------------------- cenários (t = tempo, k = 0..1 no plano, p = parâmetros, kf = 0..1 na fala)
// ---------------------------------------------------------------- peças da Parte 6
// marca de bota na areia (ang = para onde aponta a ponta); o.v = talho em V na ponta (bota do Batata), o.remendo = fita na sola
function marcaBota(x, y, ang, e, o = {}) {
  g.save(); g.translate(x, y); g.scale(e, e * (o.plano ? 1 : 0.62)); g.rotate(ang);
  g.fillStyle = o.cor || '#0d0806';
  g.beginPath(); g.ellipse(4, 0, 6.5, 3.8, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(-5.5, 0, 4, 3.1, 0, 0, Math.PI * 2); g.fill(); g.fillRect(-5.5, -2.8, 10, 5.6);
  if (!o.cor) { g.fillStyle = '#2a1812'; for (let i = -6; i <= 8; i += 2.5) g.fillRect(i, -2.6, 0.9, 5.2); }
  if (o.v) { g.fillStyle = '#4f2a1c'; g.beginPath(); g.moveTo(11, -1.8); g.lineTo(7.5, 0); g.lineTo(11, 1.8); g.fill(); }
  if (o.remendo) { g.fillStyle = 'rgba(174,180,196,0.55)'; g.fillRect(-2, -2.6, 4.5, 5.2); }
  g.restore();
}
// a sola da sua bota vista de cima (mesmo contorno da marca), com a faixa da cor da pessoa
function solaBota(x, y, ang, e, faixa) {
  g.save(); g.translate(x, y); g.scale(e, e * 0.62); g.rotate(ang);
  g.fillStyle = '#6b6f86'; g.beginPath(); g.ellipse(4, 0, 6.8, 4.1, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(-5.5, 0, 4.3, 3.4, 0, 0, Math.PI * 2); g.fill(); g.fillRect(-5.5, -3.1, 10, 6.2);
  g.fillStyle = '#d8dbe6'; g.fillRect(-9, -3.6, 7, 7.2); g.fillStyle = faixa; g.fillRect(-11, -3.6, 2.4, 7.2);
  g.restore();
}
function chaveInglesa(x, y, ang, e) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(e, e);
  g.fillStyle = '#6b6f86'; g.fillRect(-16, -2, 22, 4); g.fillStyle = '#9aa0b5'; g.fillRect(-16, -2, 22, 1);
  g.fillStyle = '#8a8fa4'; g.fillRect(5, -6, 8, 12); g.fillStyle = '#07050a'; g.fillRect(9, -2, 5, 4);
  g.fillStyle = '#c9ced9'; g.fillRect(5, -6, 8, 1); g.fillStyle = '#4a4e64'; circ(-13, 0, 1.4, '#4a4e64');
  g.restore();
}
// a baliza do norte pisca no ritmo das batidas: 4 rápidas, 1, 7 rápidas, pausa (ciclo de 10 s)
const PISCA417 = [0, 0.35, 0.7, 1.05, 2.2, 3.4, 3.7, 4.0, 4.3, 4.6, 4.9, 5.2];
const pisca417 = (t) => { const q = ((t % 10) + 10) % 10; return PISCA417.some((b) => q >= b && q < b + 0.16) ? 1 : 0; };

// ---------------------------------------------------------------- o verme da areia (Parte 6 v4)
// corpo de anéis cinza-arroxeados, placas no dorso, um veio verde que acende a cada 7 s (o tique) e uma boca que abre
// em três placas com luz verde lá dentro. pts = pontos do corpo, da cabeça para a cauda; o que fica abaixo de 'chao' some
function verme(pts, RAIO, t, o = {}) {
  // pele de verme: gomos com volume (luz em cima, sombra embaixo), sulco entre gomos, poros e rugas, areia grudada,
  // brilho úmido e veios verdes que se ramificam e acendem no pulso de 7 s, correndo da cabeça à cauda
  const n = pts.length, on = onda7(t, o.t7 || 0), chao = o.chao ?? 9999;
  g.save(); g.beginPath(); g.rect(0, 0, PW, chao); g.clip();
  for (let i = n - 1; i >= 0; i--) {
    const P = pts[i], u = i / (n - 1), r = RAIO * (0.5 + 0.5 * Math.pow(1 - u, 0.6)) * (i === 0 ? 1.05 : 1);
    const prox = pts[Math.max(0, i - 1)], ang = i ? Math.atan2(prox.y - P.y, prox.x - P.x) : -Math.PI / 2;
    circ(P.x, P.y + r * 0.2, r * 1.03, '#100c16');                                        // sombra de contato
    const gr = g.createRadialGradient(P.x - r * 0.35, P.y - r * 0.4, r * 0.1, P.x, P.y, r);
    gr.addColorStop(0, i % 2 ? '#8a7e9e' : '#80749a'); gr.addColorStop(0.45, i % 2 ? '#574b6a' : '#4f4462'); gr.addColorStop(1, '#1d1727');
    g.fillStyle = gr; g.beginPath(); g.arc(P.x, P.y, r, 0, Math.PI * 2); g.fill();
    // sulco do gomo: uma meia-lua escura na borda virada para a cabeça, com um friso claro logo atrás
    A(0.7, () => { g.strokeStyle = '#140f1c'; g.lineWidth = Math.max(1, r * 0.13); g.beginPath(); g.arc(P.x, P.y, r * 0.93, ang - 1.25, ang + 1.25); g.stroke(); });
    A(0.35, () => { g.strokeStyle = '#a89cc0'; g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.arc(P.x, P.y, r * 0.8, ang - 1.0, ang + 1.0); g.stroke(); });
    // poros e rugas (sempre no mesmo lugar do gomo, não piscam)
    const np = Math.min(26, Math.floor(r * 0.7));
    for (let j = 0; j < np; j++) {
      const a = hash(i * 31 + j, 451) * Math.PI * 2, d = Math.sqrt(hash(i * 31 + j, 452)) * r * 0.85, x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
      const claro = y < P.y - r * 0.2 && x < P.x;
      A(0.5, () => R(x, y, Math.max(1, r * 0.05), Math.max(1, r * 0.05), claro ? '#9a8eb2' : '#2a2238'));
    }
    if (r > 8) for (let j = 0; j < 3; j++) { const a0 = ang + Math.PI + (hash(i, 461 + j) - 0.5) * 2; A(0.4, () => { g.strokeStyle = '#2e2640'; g.lineWidth = 1; g.beginPath(); g.arc(P.x, P.y, r * (0.45 + j * 0.13), a0 - 0.35, a0 + 0.35); g.stroke(); }); }
    // areia grudada na barriga
    for (let j = 0; j < 6; j++) { const a = Math.PI * (0.25 + hash(i, 471 + j) * 0.5), d = r * (0.6 + hash(i, 478 + j) * 0.3); A(0.6, () => R(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, Math.max(1, r * 0.07), Math.max(1, r * 0.05), j % 2 ? '#8a5a3a' : '#a8784e')); }
    // espinhos curtos no dorso
    if (i > 0 && i % 3 === 1) { const a = -Math.PI / 2 - 0.25; seg({ x: P.x + Math.cos(a) * r * 0.85, y: P.y + Math.sin(a) * r * 0.85 }, { x: P.x + Math.cos(a) * r * 1.3, y: P.y + Math.sin(a) * r * 1.3 }, Math.max(1, r * 0.18), '#6e6684'); R(P.x + Math.cos(a) * r * 1.28 - 1, P.y + Math.sin(a) * r * 1.28 - 1, 2, 2, '#b0a6c8'); }
    // veios: um tronco que atravessa o gomo e se divide em dois, acendendo quando o pulso passa
    const vv = 0.2 + 0.8 * Math.max(on, onda7(t + u * 0.9, o.t7 || 0) * 0.85);
    const v0 = { x: P.x - r * 0.15, y: P.y - r * 0.7 }, v1 = { x: P.x + r * 0.05, y: P.y - r * 0.15 }, b1 = { x: P.x + r * 0.45, y: P.y + r * 0.2 }, b2 = { x: P.x - r * 0.35, y: P.y + r * 0.3 };
    const lw = Math.max(1, r * 0.09);
    if (i > 0) A(vv, () => { seg(v0, v1, lw, '#38e0bd'); seg(v1, b1, Math.max(1, lw * 0.7), '#38e0bd'); seg(v1, b2, Math.max(1, lw * 0.6), '#2fbfa0'); });
    if (i > 0 && vv > 0.5 && r > 6) brilho(v1.x, v1.y, r * 0.9, '#38e0bd', (vv - 0.5) * 0.5);
    // brilho úmido
    A(0.28, () => { g.fillStyle = '#e8e2f6'; g.beginPath(); g.ellipse(P.x - r * 0.42, P.y - r * 0.5, r * 0.22, r * 0.1, -0.6, 0, Math.PI * 2); g.fill(); });
  }
  if (o.cabeca !== false) {   // a cabeça: ponta cega, sem olhos; a boca abre em três placas
    const H = pts[0], N2 = pts[1] || { x: H.x - 1, y: H.y }, a = Math.atan2(H.y - N2.y, H.x - N2.x), ab = clamp(o.boca || 0), r = RAIO * 1.05;
    const ponta = (k) => ({ x: H.x + Math.cos(a) * r * k, y: H.y + Math.sin(a) * r * k });
    brilho(ponta(1).x, ponta(1).y, r * 1.6, '#38e0bd', 0.15 + ab * 0.6 + on * 0.3);
    if (ab > 0.05) {   // a garganta: gengiva escura, anéis de dentes que vão diminuindo para dentro, luz verde no fundo
      const c0 = ponta(0.9);
      circ(c0.x, c0.y, r * 0.72 * ab, '#2a0f1c'); circ(c0.x, c0.y, r * 0.58 * ab, '#12060c'); circ(c0.x, c0.y, r * 0.3 * ab, '#061612');
      brilho(c0.x, c0.y, r * 0.5 * ab, '#38e0bd', 0.9);
      for (let anel = 0; anel < 3; anel++) {
        const rr = r * (0.66 - anel * 0.15) * ab, nd = 12 - anel * 3;
        for (let j = 0; j < nd; j++) { const b = j / nd * Math.PI * 2 + anel * 0.3; seg({ x: c0.x + Math.cos(b) * rr, y: c0.y + Math.sin(b) * rr }, { x: c0.x + Math.cos(b) * rr * 0.72, y: c0.y + Math.sin(b) * rr * 0.72 }, Math.max(1, r * (0.07 - anel * 0.015)), anel ? '#b8d8d0' : '#e8fbf6'); }
      }
    }
    for (let j = 0; j < 3; j++) {   // as três placas: chapa córnea com relevo, borda clara e nervuras
      const b = a + (j - 1) * 2.1, ab2 = 0.35 + ab * 1.1, p0 = ponta(0.6), q = { x: p0.x + Math.cos(b) * r * 0.25, y: p0.y + Math.sin(b) * r * 0.25 };
      const tip = { x: q.x + Math.cos(a + (j - 1) * ab2) * r * 0.95, y: q.y + Math.sin(a + (j - 1) * ab2) * r * 0.95 };
      const l1 = { x: q.x + Math.cos(b + 1.4) * r * 0.45, y: q.y + Math.sin(b + 1.4) * r * 0.45 }, l2 = { x: q.x + Math.cos(b - 1.4) * r * 0.45, y: q.y + Math.sin(b - 1.4) * r * 0.45 };
      const gp = g.createLinearGradient(l1.x, l1.y, l2.x, l2.y); gp.addColorStop(0, '#7e7398'); gp.addColorStop(0.5, '#5a4f70'); gp.addColorStop(1, '#2e2640');
      g.fillStyle = gp; g.beginPath(); g.moveTo(l1.x, l1.y); g.lineTo(tip.x, tip.y); g.lineTo(l2.x, l2.y); g.closePath(); g.fill();
      g.strokeStyle = '#a99fc4'; g.lineWidth = Math.max(1, r * 0.04); g.beginPath(); g.moveTo(l1.x, l1.y); g.lineTo(tip.x, tip.y); g.stroke();
      for (let k = 1; k <= 3; k++) { const f = k / 4; A(0.5, () => seg({ x: lerp(l1.x, l2.x, 0.5) * (1 - f) + tip.x * f - (l2.x - l1.x) * 0.3 * (1 - f), y: lerp(l1.y, l2.y, 0.5) * (1 - f) + tip.y * f - (l2.y - l1.y) * 0.3 * (1 - f) }, { x: lerp(l1.x, l2.x, 0.5) * (1 - f) + tip.x * f + (l2.x - l1.x) * 0.3 * (1 - f), y: lerp(l1.y, l2.y, 0.5) * (1 - f) + tip.y * f + (l2.y - l1.y) * 0.3 * (1 - f) }, 1, '#2a2238')); }
      seg(q, tip, Math.max(1, r * 0.06), '#8a80a8');
    }
  }
  g.restore();
}
// escalada de verdade na parede de trás da chaminé, vista de costas: mãos e pés presos em agarras de pedra fixas na rocha;
// um membro de cada vez sobe para a próxima agarra e o corpo só sobe quando as pernas empurram (nada flutua)
function escalador(x, cam, B0, tau, quem, o = {}) {
  const e = o.esc || 1.9, s = (v) => v * e, faixa = (PESSOA[quem] || PESSOA.voce).faixa;
  const BR = '#e4e6f0', SO = '#a4a9bc', CL = '#f6f7fb', STEP = s(5);
  const m = Math.floor(tau), fr = tau - m, ef = suave(clamp(fr / 0.8));
  const B = B0 - STEP * (m + ef);                             // altura do quadril no mundo
  const Y = (wy) => wy - cam;
  const agarra = (lado, membro, k) => {                       // k-ésima agarra deste membro (no mundo, fixa na rocha)
    const y = B0 - STEP * (k + 1) + (membro === 'mao' ? -s(19) : s(13));
    return { x: x + lado * (membro === 'mao' ? s(7.5) : s(6)) + (hash(k, lado > 0 ? 51 : 52) - 0.5) * s(2.5), y };
  };
  const membroEm = (lado, membro) => {                        // mão direita e pé esquerdo sobem juntos nos passos pares
    const par = (membro === 'mao') === (lado > 0) ? 0 : 1;
    const ultimo = m % 2 === par ? m : m - 1, move = m % 2 === par;
    const a = agarra(lado, membro, ultimo - 2), b = agarra(lado, membro, ultimo);
    if (!move) return { p: b, solto: 0 };
    const q = suave(clamp(fr / 0.7));
    return { p: { x: lerp(a.x, b.x, q) + lado * Math.sin(q * Math.PI) * s(3), y: lerp(a.y, b.y, q) }, solto: Math.sin(q * Math.PI) };
  };
  // as agarras desta faixa da parede (lascas e saliências da rocha)
  for (let k = m - 4; k < m + 3; k++) for (const lado of [-1, 1]) for (const mb of ['mao', 'pe']) {
    if ((k + (mb === 'mao' ? 0 : 1) + (lado > 0 ? 0 : 1)) % 2) continue;   // só as agarras que este membro usa
    const a = agarra(lado, mb, k), y = Y(a.y); if (y < -10 || y > PH + 10) continue;
    const w = s(2.2 + hash(k, 61 + lado) * 1.6), h = s(1.3 + hash(k, 63 + lado) * 0.8);
    g.fillStyle = '#08060c'; g.beginPath(); g.ellipse(a.x + s(0.4), y + h * 0.7, w, h * 0.8, 0, 0, Math.PI * 2); g.fill();      // sombra da saliência
    g.fillStyle = '#3e3450'; g.beginPath(); g.ellipse(a.x, y, w, h, hash(k, 65) * 0.6 - 0.3, 0, Math.PI * 2); g.fill();         // a pedra
    g.fillStyle = '#62567a'; g.beginPath(); g.ellipse(a.x - w * 0.25, y - h * 0.35, w * 0.55, h * 0.4, 0, 0, Math.PI * 2); g.fill();   // luz no topo
  }
  const yQ = Y(B), yO = yQ - s(12), pts = {};
  for (const lado of [-1, 1]) {                                // pernas: joelho aberto para o lado (empurrando a parede)
    const { p } = membroEm(lado, 'pe'), pe = { x: p.x, y: Y(p.y) }, qd = { x: x + lado * s(2.5), y: yQ };
    const dist = Math.hypot(pe.x - qd.x, pe.y - qd.y), sobra = Math.max(0, s(14) - dist);
    const joelho = { x: (qd.x + pe.x) / 2 + lado * (s(2) + sobra * 0.9), y: (qd.y + pe.y) / 2 - sobra * 0.2 };
    seg(qd, joelho, s(4), BR); seg(joelho, pe, s(3.6), BR); R(joelho.x - s(1.5), joelho.y - s(1.5), s(3), s(3), '#c4c8d6');
    R(pe.x - s(2.6), pe.y - s(1.6), s(5.2), s(2.6), '#6b6f86'); pts['pe' + lado] = pe;
  }
  R(x - s(6), yO - s(1), s(12), yQ - yO + s(2), BR); R(x - s(6), yO + s(4), s(12), s(2), faixa);   // tronco e mochila
  R(x - s(5), yO - s(2), s(10), s(13), '#b8bccb'); R(x - s(5), yO - s(2), s(10), s(1), CL); R(x - s(3.5), yO + s(1), s(7), s(5), '#8a8fa4');
  R(x + s(2), yO + s(8), s(1.5), s(1.5), Math.floor(tau) % 2 ? '#4ed37a' : '#1e5a32');
  for (const lado of [-1, 1]) {                                // braços: cotovelo para fora, luva fechada na agarra
    const { p, solto } = membroEm(lado, 'mao'), mao = { x: p.x, y: Y(p.y) }, ombro = { x: x + lado * s(5.5), y: yO + s(1.5) };
    const dist = Math.hypot(mao.x - ombro.x, mao.y - ombro.y), falta = Math.max(0, s(13) - dist);
    const cot = { x: (ombro.x + mao.x) / 2 + lado * (s(2) + falta * 0.8), y: (ombro.y + mao.y) / 2 + falta * 0.3 };
    seg(ombro, cot, s(3.4), BR); seg(cot, mao, s(3), BR);
    R(mao.x - s(2), mao.y - s(1.6) - solto * s(0.6), s(4), s(3.2), solto > 0.3 ? '#b4b9cc' : '#9aa0b5'); pts['mao' + lado] = mao;
  }
  const hy = yO - s(6) + (ef > 0 && ef < 1 ? -s(0.5) : 0);   // capacete visto por trás, antena e lanterna
  circ(x, hy, s(6.4), '#d8dbe6'); circ(x, hy - s(0.5), s(5.6), CL); R(x - s(4), yO - s(1.5), s(8), s(1.5), '#9aa0b5');
  seg({ x: x - s(3), y: hy - s(4) }, { x: x - s(4.5), y: hy - s(9) }, s(0.7), '#9aa0b5');
  const lamp = { x, y: hy - s(6) }; R(lamp.x - s(1.5), lamp.y, s(3), s(2), '#fff4c2');
  return { lamp, cintura: { x, y: yQ - s(2) }, B, ...pts };
}
// areia caindo do corpo e jorrando onde ele fura o chão
function jorro(x, y, forca, t, sem = 0, larg = 1) {
  for (let j = 0; j < 26; j++) {
    const q = (t * 1.5 + hash(j, 700 + sem)) % 1, lado = (hash(j, 701 + sem) - 0.5) * 2, v = 30 + 50 * hash(j, 702 + sem);
    const px = x + lado * (6 + 40 * q) * larg, py = y - (v * q - 70 * q * q) * forca, tam = 1.5 + 2.5 * hash(j, 703 + sem);
    A((1 - q) * 0.9, () => R(px, py, tam, tam, j % 3 ? '#8a5a3a' : j % 5 ? '#a8784e' : '#5a3a28'));
  }
  for (let j = 0; j < 4; j++) { const q = (t * 0.5 + j / 4) % 1; A(0.22 * (1 - q) * forca, () => { g.fillStyle = '#7a5236'; g.beginPath(); g.ellipse(x + (j - 1.5) * 10 * larg, y - 6 - q * 18, (10 + q * 26) * larg, 6 + q * 8, 0, 0, Math.PI * 2); g.fill(); }); }
}
function cortinaAreia(pts, RAIO, t, chao) {   // areia escorrendo do dorso que está fora do chão
  for (let i = 0; i < pts.length; i += 2) { const P = pts[i]; if (P.y > chao) continue; for (let j = 0; j < 3; j++) { const q = (t * 1.2 + hash(i * 3 + j, 711)) % 1; A(0.7 * (1 - q), () => R(P.x + (hash(i * 3 + j, 712) - 0.5) * RAIO * 1.4, P.y + RAIO * 0.6 + q * (chao - P.y), 1.5, 2 + q * 3, '#8a5a3a')); } }
}
const CENAS = {
  radio(t, k, p, kf) {
    R(0, 0, PW, PH, '#120f1c');
    painel(70, 50, 340, 150, '#0a0812');
    const caiu = p.desliga || p.sinal === 0 || (p.sinal === 1 && kf > 0.72);
    for (let x = 0; x < 320; x += 2) {
      let a = caiu ? (hash(x, Math.floor(t * 30)) - 0.5) * 10 : Math.sin(x * 0.17 + t * 12) * Math.sin(x * 0.03 + t * 2) * 30 * (0.5 + 0.5 * hash(Math.floor(x / 10), Math.floor(t * 9)));
      if (!caiu && p.sinal === 1 && x / 320 > kf / 0.72) a *= 0.1;
      R(80 + x, 125 - Math.abs(a), 2, Math.abs(a) * 2 + 1, caiu ? '#6b6f86' : COR.ciano);
    }
    for (let i = 0; i < 5; i++) R(90 + i * 14, 66, 10, 6, caiu ? (i === 0 && Math.floor(t * 2) % 2 ? COR.alerta : '#2a2140') : COR.ok);
    for (let y = 214; y < 260; y += 6) for (let x = 120; x < 360; x += 6) R(x, y, 3, 3, '#2a2438');   // grade do alto-falante
    R(420, 60, 14, 130, '#2a2438'); R(424, 60 + (caiu ? 110 : 30 + Math.sin(t * 3) * 8), 6, 14, COR.ouro);
    rotulo('RÁDIO · BASE MARTE ZERO', 240, 34, '#c9ced9', 22);
    if (p.tx) { if (Math.floor(t * 3) % 2) circ(400, 66, 5, COR.alerta); rotulo('TRANSMITINDO · SEM RETORNO', 240, 160, COR.alerta, 24); }
    if (p.desliga) { A(0.7, () => R(72, 52, 336, 146, '#050408')); rotulo('DESLIGADO', 240, 125, '#6b6f86', 30); circ(400, 66, 5, '#2a2140'); }
    else if (caiu) rotulo('SEM SINAL', 240, 160, COR.alerta, 34);
    if (p.mao) { g.fillStyle = '#9aa0b5'; g.beginPath(); g.ellipse(410 + Math.sin(t * 9) * 1.5, 240, 46, 30, -0.3, 0, Math.PI * 2); g.fill(); R(396, 214, 14, 22, '#c9ced9'); }
  },
  frente(t, k, p, kf) {
    ceu(true, k * 0.3, t);
    const muro = 0.2 + k * 0.7, topo = (x) => PH * (0.62 - muro * 0.55) - Math.sin(x * 0.05 + t * 0.8) * 6 - hash(Math.floor(x / 6), 9) * 5;
    g.fillStyle = '#4a2c1c'; g.beginPath(); g.moveTo(0, PH * 0.62);
    for (let x = 0; x <= PW; x += 6) g.lineTo(x, topo(x));
    g.lineTo(PW, PH * 0.62); g.fill();
    for (let i = 0; i < 26; i++) {   // rolos de poeira fervendo na crista da parede
      const x = (i * 19 + t * 9) % (PW + 30) - 15, r = 7 + hash(i, 12) * 9 + Math.sin(t * 2 + i) * 2;
      circ(x, topo(x) + 4, r, i % 2 ? '#5a3624' : '#4a2c1c');
    }
    A(0.4, () => R(0, PH * (0.62 - muro * 0.55), PW, 40, '#6e4430'));
    dunas(PH * 0.64, t);
    const chao = PH * 0.8;
    barracaFora(110, chao, t, k * 0.6); rover(310, chao, t, { reboque: true, dir: -1 });
    seg({ x: 190, y: chao }, { x: 190, y: chao - 50 }, 2, '#9aa0b5'); if (Math.floor(t * 2) % 2) R(188, chao - 54, 5, 5, COR.alerta);
    const bate = Math.abs(Math.sin(t * 6));   // você crava a estaca da barraca; o VinnY corre até a antena
    astronauta(156, chao, t, { quem: 'voce', dir: -1, braco: { x: 146, y: chao - 6 - bate * 9 } });
    R(144, chao - 4, 3, 5, '#c9ced9');
    const vai = clamp(k * 1.8);
    astronauta(lerp(262, 200, vai), chao, t, { quem: 'vinny', dir: -1, anda: vai < 1, braco: vai >= 1 ? { x: 192, y: chao - 30 } : null });
    vento(t, Math.floor(10 + k * 110), 0.25 + k * 0.8);
    const [mm, ss] = (p.timer || '38:00').split(':').map(Number), rest = Math.max(0, mm * 60 + ss - Math.floor(kf * 20));
    rotulo('TEMPESTADE EM ' + String(Math.floor(rest / 60)).padStart(2, '0') + ':' + String(rest % 60).padStart(2, '0'), PW - 120, 60, COR.alerta, 30);
  },
  roverPainel(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#0e0c16');
    const parte = !!p.partindo;
    painel(60, 40, 360, 190, parte ? '#1a0708' : '#060a0c');
    const linhas = ['ROVER · MODO AUTÔNOMO', 'BASE: SEM SINAL', 'ROTA GRAVADA: BASE · 45 KM'], desde = t - c.plano_ini;
    linhas.forEach((l, i) => {   // as linhas se digitam sozinhas, uma depois da outra
      const n = Math.floor((desde - i * 0.5) * 30);
      if (n > 0) rotulo(l.slice(0, n) + (n < l.length && Math.floor(t * 8) % 2 ? '_' : ''), 80, 64 + i * 22, i === 1 ? COR.alerta : '#8fe6ff', 18, 'left');
    });
    for (let i = 0; i < 6; i++) R(340 + i * 12, 50, 8, 4, hash(i, Math.floor(t * (2 + i))) > 0.5 ? (i === 1 ? COR.alerta : COR.ok) : '#14202a');
    // a rota gravada: do acampamento até a base, e o rover piscando no começo dela
    for (let x = 96; x < 384; x += 8) R(x, 219, 4, 2, x < 96 + (desde * 60) % 300 ? '#3fd0c9' : '#1c3a40');
    circ(92, 220, 4, COR.ouro); circ(388, 220, 4, COR.ciano);
    if (Math.floor(t * 3) % 2) R(88, 210, 8, 4, '#e4e6f0');
    let txt = p.contagem || '36:00:00';
    if (/^\d\d:\d\d:\d\d$/.test(txt) && txt !== '00:00:00') {
      const [h, m, s] = txt.split(':').map(Number), tot = Math.max(0, h * 3600 + m * 60 + s - Math.floor((t - c.inicio)));
      txt = [Math.floor(tot / 3600), Math.floor(tot / 60) % 60, tot % 60].map((v) => String(v).padStart(2, '0')).join(':');
    }
    const pisca = txt === 'VOLTA-CASA' ? Math.floor(t * 3) % 2 : 1;
    rotulo('VOLTA-CASA', 240, 150, parte ? COR.alerta : COR.ouro, 40);
    if (pisca && txt !== 'VOLTA-CASA') rotulo(txt, 240, 196, parte ? COR.alerta : '#ffffff', 46);
    if (txt === 'VOLTA-CASA' && pisca) rotulo('PARTINDO', 240, 196, COR.alerta, 46);
    if (parte) for (let i = 0; i < 6; i++) A(0.3, () => R(60, 40 + ((t * 80 + i * 32) % 190), 360, 2, COR.alerta));
    if (t % 3.1 < 0.12) { const y = 60 + hash(Math.floor(t / 3.1), 5) * 150; g.drawImage(px, 0, y, PW, 10, 7, y, PW, 10); A(0.5, () => R(60, y, 360, 1, '#ffffff')); }
  },
  gravacao(t, k, p, kf) {
    R(0, 0, PW, PH, '#100d18');
    painel(80, 40, 320, 130);
    rotulo('DIÁRIO DE BORDO · ROVER', 240, 62, '#c9ced9', 20);
    if (p.rec) {
      if (Math.floor(t * 2) % 2) circ(104, 86, 5, COR.alerta);
      rotulo('REC', 140, 86, COR.alerta, 18);
      for (let x = 0; x < 280; x += 3) { const a = Math.sin(x * 0.2 + t * 14) * 16 * hash(Math.floor(x / 7), Math.floor(t * 10)); R(100 + x, 130 - Math.abs(a), 2, Math.abs(a) * 2 + 1, x / 280 < kf ? COR.ciano : '#24414a'); }
    } else rotulo('PRONTO PARA GRAVAR', 240, 120, '#6b6f86', 22);
    // console com o botão; o braço do traje entra pela direita e a luva aperta (e segura enquanto grava)
    R(150, 196, 180, 50, '#3a3352'); R(150, 196, 180, 4, '#4a4466');
    circ(240, 218, 13, p.rec ? COR.alerta : '#6b2a30'); if (p.rec) A(0.4, () => circ(240, 218, 20, COR.alerta));
    const apoia = p.rec ? 1 : saida(kf * 1.4), lx = lerp(330, 246, apoia), ly = lerp(150, 206, apoia);
    seg({ x: PW + 20, y: 150 }, { x: lx + 18, y: ly - 4 }, 22, '#d8dbe6'); seg({ x: PW + 20, y: 150 }, { x: lx + 18, y: ly - 4 }, 4, '#ff8a3d');
    R(lx - 10, ly - 14, 30, 22, '#e4e6f0'); R(lx - 14, ly - 4, 10, 12, '#d8dbe6'); R(lx - 10, ly + 6, 30, 3, '#9aa0b5');
  },
  acampamento(t, k, p, kf) {
    const noite = p.noite !== 0, tp = p.tempestade || 0;
    ceu(noite, tp * 0.7, t); dunas(PH * 0.6, t);
    const chao = PH * 0.82;
    R(0, chao, PW, PH - chao, noite ? '#2e1c18' : '#5a3826');
    barracaFora(120, chao, t, tp);
    rover(330, chao, t, { reboque: true, dir: -1, poeira: tp > 0.7 });
    const ang = p.antena === 'descendo' ? lerp(0, Math.PI / 2 - 0.1, saida(kf)) : p.antena === 'deitada' ? Math.PI / 2 - 0.1 : 0;
    const base = { x: 190, y: chao };
    seg(base, { x: base.x + Math.sin(ang) * 60, y: base.y - Math.cos(ang) * 60 }, 2, '#9aa0b5');
    if (p.antena === 'descendo') { astronauta(205, chao, t, { quem: 'voce', dir: -1, braco: { x: base.x + Math.sin(ang) * 28, y: base.y - Math.cos(ang) * 28 } }); astronauta(150, chao, t, { quem: 'vinny', dir: 1, anda: true }); }
    vento(t, Math.floor(30 + tp * 140), 0.4 + tp);
    if (tp > 0.6) A(tp * 0.35, () => R(0, 0, PW, PH, '#5a3a26'));
  },
  barraca(t, k, p, kf) {
    const luz = p.luz ?? 1, tremor = Math.sin(t * 11) * 1.5;
    R(0, 0, PW, PH, '#120e18');
    g.fillStyle = '#2a2438'; g.beginPath(); g.ellipse(PW / 2 + tremor, PH, 260, 250, 0, Math.PI, 0); g.fill();
    for (let i = -3; i <= 3; i++) { g.strokeStyle = '#3a3352'; g.lineWidth = 2; g.beginPath(); g.ellipse(PW / 2 + tremor, PH, Math.abs(i) * 80 + 20, 250, 0, Math.PI, 0); g.stroke(); }
    // lanterna pendurada (balança com a tempestade)
    const lx = PW / 2 + Math.sin(t * 1.7) * 8, ly = 70;
    seg({ x: PW / 2, y: 22 }, { x: lx, y: ly }, 1, '#6b6f86'); R(lx - 5, ly, 10, 12, '#ffc83d');
    if (luz > 0) A(0.22 * luz, () => circ(lx, ly + 6, 120, '#ffe0a0'));
    if (p.alarme && Math.floor(t * 3) % 2) A(0.35, () => R(0, 0, PW, PH, COR.alerta));
    // VinnY sentado à direita, de frente; "você" à esquerda, de costas (só ombro e capacete)
    const vx = 330, vchao = 230, cab = Math.round(Math.sin(t * 0.7) * 2);
    for (let i = 0; i < 8; i++) { const q = (t * 0.35 + hash(i, 8)) % 1; A(0.5 * (1 - q), () => R(140 + hash(i, 9) * 220, 30 + q * 200, 1, 2, '#9a7a5a')); }
    R(vx + 18, vchao - 34 + Math.round(Math.sin(t * 1.3) * 3), 10, 8, '#e4e6f0');
    R(vx - 18, vchao - 40, 36, 40, '#d8dbe6'); R(vx - 18, vchao - 30, 36, 4, p.flash ? '#4ed37a' : PESSOA.vinny.faixa);
    R(vx - 14 + cab, vchao - 68, 28, 28, '#e4e6f0'); R(vx - 10 + cab, vchao - 62, 20, 16, '#2a3050');
    if (luz > 0.3) { R(vx - 6, vchao - 57, 3, 3, '#ffe0c0'); R(vx + 3, vchao - 57, 3, 3, '#ffe0c0'); R(vx - 4, vchao - 51, 8, 2, p.vinny === 'serio' ? '#ffe0c0' : '#ffe0c0'); }
    if (p.vinny !== 'serio' && luz > 0.3) R(vx - 3, vchao - 50, 6, 1, '#2a3050');
    R(60, 170, 90, 100, '#c9ced9'); R(60, 190, 90, 6, p.flash ? '#ff8a3d' : PESSOA.voce.faixa); R(70, 120, 70, 60, '#e4e6f0');
    if (p.caderno) { R(150, 200, 60, 40, '#e8dcc0'); for (let i = 0; i < 5; i++) R(156, 206 + i * 6, 30 + hash(i) * 20, 2, '#6b4a2e'); }
    // respiração congelando no visor
    for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; A((1 - q) * 0.4, () => R(vx + 10 + q * 14, vchao - 54 - q * 20, 3, 3, '#ffffff')); }
    A((1 - luz) * 0.7, () => R(0, 0, PW, PH, '#05040a'));
    if (p.flash) {   // lembrança: amarelado, granulado, com a data
      A(0.28, () => R(0, 0, PW, PH, '#7a5a2a'));
      for (let i = 0; i < 160; i++) A(0.18, () => R(hash(i, Math.floor(t * 12)) * PW, hash(i + 7, Math.floor(t * 12)) * PH, 1, 1, '#ffffff'));
      rotulo('SOL 11 · A PRIMEIRA NOITE', 240, 30, '#e8d8b0', 16);
    }
  },
  item(t, k, p, kf) {
    R(0, 0, PW, PH, '#0f0c17');
    for (let x = 0; x < PW; x += 20) R(x, 0, 1, PH, '#16121f');
    for (let y = 0; y < PH; y += 20) R(0, y, PW, 1, '#16121f');
    const n = p.n || 1, cols = Math.min(n, 7), lin = Math.ceil(n / cols), sx = PW / (cols + 1);
    if (p.item === 'cilindro' && n <= 2) {   // close nos cilindros: grandes, com o ponteiro e o ar que sobra
      brilho(240, 120, 200, '#2a4a6a', 0.35);
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 240 : 160 + i * 160, y = 126, sur = saida(clamp(kf * 3 - i * 0.4)); if (sur <= 0) continue;
        const nv = p.drena ? lerp(0.62, 0.12, saida(clamp(kf * 1.2))) : (p.nivel ?? 0.55);
        A(sur, () => {
          rr(x - 26, y - 62, 52, 132, 10, '#c9ced9'); rr(x - 22, y - 58, 44, 124, 8, '#e4e6f0');
          R(x - 22, y + 66 - 124 * nv, 44, 124 * nv, p.drena ? (Math.floor(t * 4) % 2 ? COR.alerta : '#7a2a30') : '#3fd0c9'); A(0.35, () => R(x - 22, y + 66 - 124 * nv, 44, 3, '#ffffff'));
          R(x - 16, y - 58, 6, 124, 'rgba(255,255,255,0.25)');
          R(x - 8, y - 78, 16, 18, '#6b6f86'); R(x - 14, y - 84, 28, 7, '#8a8fa4');
          circ(x + 30, y - 76, 13, '#3a3352'); circ(x + 30, y - 76, 11, '#eef0f8');
          const ang = Math.PI * (0.8 + 1.4 * (1 - nv)) + Math.sin(t * 9) * 0.03; seg({ x: x + 30, y: y - 76 }, { x: x + 30 + Math.cos(ang) * 9, y: y - 76 + Math.sin(ang) * 9 }, 1.5, COR.alerta);
          seg({ x: x + 8, y: y - 72 }, { x: x + 20, y: y - 74 }, 3, '#6b6f86');
          for (let j = 0; j < 24; j++) A(0.6, () => R(x - 24 + hash(j + i * 30, 431) * 48, y - 60 + hash(j + i * 30, 432) * 128, 2, 2, '#e8f8ff'));
        });
      }
      if (p.drena) { const q = (t * 2) % 1; for (let j = 0; j < 5; j++) A((1 - q) * 0.8, () => R(250 + j * 8, 40 - q * 30 - j * 4, 3, 3, '#e8f8ff')); }
      rotulo(p.rotulo || '', 240, 236, p.drena ? COR.alerta : COR.ouro, p.drena ? 46 : 32);
      return;
    }
    for (let i = 0; i < n; i++) {
      const sur = clamp(kf * 3 - i * (1.5 / n)), cx = sx * ((i % cols) + 1), cy = 120 + Math.floor(i / cols) * 60 - (lin - 1) * 30;
      if (sur <= 0) continue;
      A(sur, () => icone(p.item, cx, cy + (1 - saida(sur)) * 10, i, t));
    }
    rotulo(p.rotulo || '', 240, 228, COR.ouro, 34);
  },
  alcance(t, k, p, kf) {
    R(0, 0, PW, PH, '#120e10');
    for (let i = 0; i < 40; i++) R(hash(i, 21) * PW, hash(i, 22) * PH, 3, 1, '#2a1c1a');
    const acamp = { x: 240, y: 62 }, base = { x: 240, y: 62 + 160 }, r = 145;
    g.strokeStyle = COR.alerta; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.arc(acamp.x, acamp.y, r * saida(kf * 2), 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    seg(acamp, { x: base.x, y: lerp(acamp.y, base.y, saida(kf * 1.5)) }, 1, '#6b6f86');
    circ(acamp.x, acamp.y, 5, COR.ouro); circ(base.x, base.y, 6, COR.ciano);
    rotulo('VOCÊS', 290, 70, COR.ouro, 18); rotulo(p.base || 'BASE · 45 KM', 330, 214, COR.ciano, 18);
    rotulo(p.raio || 'ALCANCE DO RÁDIO · 40 KM', 240, 36, COR.alerta, 20);
  },
  semente(t, k, p, kf) {
    if (p.mochila) {   // Parte 6: a grade da saída de calor da mochila, o ar quente tremendo, o vasinho preso com fita
      R(0, 0, PW, PH, '#07060c');
      R(40, 16, 400, 250, '#b0b4c4'); R(40, 16, 400, 4, '#f6f7fb'); R(40, 16, 6, 250, '#8a8fa4');
      brilho(240, 120, 150, '#ff8a3d', 0.22 + 0.08 * Math.sin(t * 2));
      for (let y = 50; y < 190; y += 10) R(110, y, 260, 5, '#4a4e64');
      for (let i = 0; i < 9; i++) A(0.25, () => { for (let y = 40; y < 200; y += 4) R(126 + i * 28 + Math.sin(t * 4 + y * 0.12 + i) * 2, y, 2, 3, '#ffb070'); });
      R(400, 30, 8, 8, Math.floor(t * 2) % 2 ? COR.ok : '#1e5a32');
      R(205, 172, 70, 52, '#8a4a2a'); R(201, 168, 78, 8, '#a85a32');
      A(0.25, () => { g.fillStyle = '#bff8ff'; g.beginPath(); g.ellipse(240, 168, 40, 58, 0, Math.PI, 0); g.fill(); });
      seg({ x: 240, y: 168 }, { x: 246 + Math.sin(t) * 1, y: 146 }, 2, COR.ok); R(240, 142, 7, 4, '#6be08a'); R(249, 139, 7, 4, '#6be08a');
      R(186, 196, 108, 7, '#aeb4c4'); R(186, 196, 108, 2, '#e4e6f0');
      rotulo('SAÍDA DE CALOR DA MOCHILA', 240, 40, COR.ouro, 18);
      return;
    }
    if (p.caverna) {   // Parte 3: o vasinho no chão do túnel, com os fios brilhando atrás
      R(0, 0, PW, PH, '#05030a'); brilho(240, 120, 220, '#1f8f7a', 0.35 + 0.2 * onda7(t));
      for (let i = 0; i < 26; i++) { const x0 = hash(i, 70) * PW, h = 60 + hash(i, 71) * 110; let a = { x: x0, y: 236 }; for (let s2 = 1; s2 <= 8; s2++) { const b = { x: x0 + Math.sin(t * 0.8 + i + s2 * 0.4) * 3 * s2 / 8, y: 236 - h * s2 / 8 }; A(0.35, () => seg(a, b, 1, i % 3 ? '#38e0bd' : '#a77dff')); a = b; } brilho(a.x, a.y, 6, '#38e0bd', 0.5); }
      R(0, 228, PW, PH, '#0b0812');
    } else { R(0, 0, PW, PH, '#0f0c14'); A(0.25, () => circ(240, 150, 110, '#ffe0a0')); }
    R(200, 170, 80, 60, '#8a4a2a'); R(196, 166, 88, 8, '#a85a32'); R(206, 172, 68, 6, '#3a2418');
    A(0.25, () => { g.fillStyle = '#bff8ff'; g.beginPath(); g.ellipse(240, 166, 46, 70, 0, Math.PI, 0); g.fill(); });
    g.strokeStyle = '#bff8ff'; g.lineWidth = 1; g.beginPath(); g.ellipse(240, 166, 46, 70, 0, Math.PI, 0); g.stroke();
    if (p.aponta) luz(() => {   // Parte 5: a luz da claraboia caindo de cima, e o broto entortado na direção dela
      const gr = g.createLinearGradient(330, 0, 250, 170); gr.addColorStop(0, 'rgba(220,230,255,0.35)'); gr.addColorStop(1, 'rgba(220,230,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(300, 0); g.lineTo(360, 0); g.lineTo(270, 170); g.lineTo(230, 170); g.fill();
    });
    const cresce = p.virado || p.aponta ? 1 : p.broto ? saida(kf * 1.4) : 0, lean = p.aponta ? 14 + Math.sin(t * 0.5) * 0.6 : p.virado ? 8 + Math.sin(t * 0.5) : 0;
    if (cresce > 0) {
      const meio = { x: 240 + lean * 0.3 + Math.sin(t) * 1, y: 172 - 17 * cresce }, ponta = { x: 240 + lean + Math.sin(t) * 2, y: 172 - 34 * cresce };
      seg({ x: 240, y: 172 }, meio, 2, COR.ok); seg(meio, ponta, 2, COR.ok);
      if (cresce > 0.6) { R(ponta.x - 8, ponta.y, 7, 4, '#6be08a'); R(ponta.x + 2, ponta.y - 4, 7, 4, '#6be08a'); }
      if (p.gelo) brilho(ponta.x, ponta.y, 16, '#6be08a', 0.2 + 0.3 * onda7(t));
    }
    if (p.gelo) for (let i = 0; i < 70; i++) { const a = Math.PI + hash(i, 72) * Math.PI, r = 0.92 + hash(i, 73) * 0.1; A(0.5 + 0.3 * hash(i, 74), () => R(240 + Math.cos(a) * 46 * r, 166 + Math.sin(a) * 70 * r, 2, 2, '#e8f8ff')); }
    else R(236, 170, 8, 4, '#c9a24a');
    if (p.gota) { const q = (t * 0.7) % 1; R(240, 96 + q * 70, 2, 4, '#8fe6ff'); }
    rotulo('SEMENTE DE BATATA · LACRADA', 240, 40, '#c9ced9', 20);
  },
  chao(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#0c0a12');
    R(0, 70, PW, 10, '#3a3352');                                                    // piso da barraca
    for (let y = 80; y < PH; y += 2) { const c2 = y < 140 ? '#4a2c22' : y < 200 ? '#3a221c' : '#2a1814'; R(0, y, PW, 2, c2); }
    for (let i = 0; i < 70; i++) R(hash(i, 31) * PW, 84 + hash(i, 32) * (PH - 84), 2, 1, '#5e3a2a');
    if (p.tic && LT.parte >= 6) {
      // os dois sacos de dormir no piso, a lanterna fraca, e lá embaixo, no escuro, de onde vem o som
      for (const [bx2, cor] of [[170, PESSOA.voce.faixa], [300, PESSOA.vinny.faixa]]) { g.fillStyle = '#4a4466'; g.beginPath(); g.ellipse(bx2, 64, 52, 14, 0, Math.PI, 0); g.fill(); R(bx2 - 50, 60, 6, 4, cor); }
      brilho(240, 30, 90, '#ffcf80', 0.2);
      for (let i = 0; i < 4; i++) A(0.4, () => R(0, 110 + i * 40 + Math.sin(i) * 4, PW, 1, '#1a0e0a'));   // camadas
      const desde = t - c.inicio, q = (desde % 2.2) / 2.2, fonte = { x: 240, y: 252 };
      brilho(fonte.x, fonte.y, 30, '#ffc83d', 0.5 * Math.exp(-q * 6));
      for (let r = 0; r < 3; r++) { const qq = clamp(q * 1.4 - r * 0.12); A((1 - qq) * 0.9, () => { g.strokeStyle = '#ffc83d'; g.lineWidth = 2; g.beginPath(); g.ellipse(fonte.x, fonte.y, 12 + qq * 260, 8 + qq * 190, 0, Math.PI, Math.PI * 2); g.stroke(); }); }
      const chega = clamp((q - 0.55) * 5);   // a onda chega no piso: os grãos pulam e o piso treme
      for (let i = 0; i < 40; i++) { const x = hash(i, 433) * PW, pulo = Math.sin(chega * Math.PI) * (3 + hash(i, 434) * 6); R(x, 80 - pulo, 2, 2, '#8a5a3a'); }
      if (p.corte) A(0.5 + 0.5 * Math.sin(t * 6), () => R(222, 246, 36, 3, '#c9ced9'));
      A(0.18, () => R(0, 0, PW, PH, '#c9a24a'));   // tom de lembrança: a primeira noite
    } else if (p.tic) {
      const desde = t - c.inicio, q = (desde % 1.6) / 1.6;
      A(1 - q, () => { g.strokeStyle = '#ffc83d'; g.lineWidth = 2; g.beginPath(); g.arc(240, 240, 10 + q * 120, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
      if (p.corte) A(0.5 + 0.5 * Math.sin(t * 6), () => R(222, 246, 36, 3, '#c9ced9'));
    }
    rotulo(p.tic ? 'TIC' : '', 240, LT.parte >= 6 ? 160 : 40, COR.ouro, 40);
  },
  fato(t, k, p, kf) {
    R(0, 0, PW, PH, '#0d0b16');
    const f = p.fato;
    if (f === 'gps') {
      circ(130, 140, 34, '#2c4fb8'); R(116, 128, 18, 10, '#4ed37a');
      for (let i = 0; i < 8; i++) { const a = t * 0.5 + i * 0.8; R(130 + Math.cos(a) * 60 - 2, 140 + Math.sin(a) * 30 - 2, 4, 4, '#ffffff'); }
      circ(350, 140, 30, '#b5562b'); circ(340, 132, 5, '#8a3a1a');
      g.strokeStyle = '#3a3352'; g.setLineDash([4, 4]); g.beginPath(); g.ellipse(350, 140, 60, 30, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      rotulo('TERRA · 31 SATÉLITES GPS', 130, 210, '#8fe6ff', 18); rotulo('MARTE · 0', 350, 210, COR.alerta, 26);
    } else if (f === 'odometria') {
      const gx = 140; circ(gx, 150, 40, '#1b1530'); for (let i = 0; i < 8; i++) { const a = t * 2 + i * 0.785; seg({ x: gx, y: 150 }, { x: gx + Math.cos(a) * 36, y: 150 + Math.sin(a) * 36 }, 2, '#6b6f86'); }
      rotulo('VOLTAS: ' + String(41230 + Math.floor(t * 3)).padStart(6, '0'), 140, 214, COR.ouro, 18);
      circ(380, 60, 12, '#ffe58a'); seg({ x: 380, y: 76 }, { x: 330, y: 130 }, 1, '#ffe58a');
      g.strokeStyle = COR.ciano; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(250, 240); g.bezierCurveTo(300, 200, 280, 140, 420, 110); g.stroke(); g.setLineDash([]);
      rotulo('ROTA GRAVADA', 360, 230, COR.ciano, 18);
    } else if (f === 'pressao') {
      const barra = (x, h, cor, txt) => { R(x, 200 - h, 50, h, cor); rotulo(txt, x + 25, 214, '#c9ced9', 16); };
      barra(90, 160 * saida(kf * 2), '#2c4fb8', 'TERRA'); barra(180, Math.max(2, 1.6), COR.alerta, 'MARTE · 0,6%');
      R(330, 50, 14, 150, '#e4e6f0'); circ(337, 208, 14, COR.alerta); R(333, 120, 8, 88, COR.alerta);
      for (let i = 0; i < 6; i++) { const q = (t * 0.8 + i / 6) % 1; circ(337 + Math.sin(i * 3 + t * 4) * 6, 200 - q * 80, 2 + q * 2, '#ffd0d0'); }
      rotulo('37 °C = FERVE', 360, 40, COR.alerta, 22);
      if (p.frase) rotulo('A BARRACA TE PROTEGE DO VAZIO', 240, 20, COR.ouro, 20);
    } else if (f === 'poeira') {
      circ(140, 140, 50, '#3a2a22'); for (let i = 0; i < 40; i++) R(100 + hash(i, 41) * 80, 100 + hash(i, 42) * 80, 2, 2, '#c98a5e');
      circ(320, 140, 50, '#2a2622'); for (let i = 0; i < 300; i++) R(280 + hash(i, 43) * 80, 100 + hash(i, 44) * 80, 1, 1, '#e8b48c');
      rotulo('FARINHA', 140, 214, '#c9ced9', 18); rotulo('POEIRA DE MARTE', 320, 214, COR.ouro, 18);
      if (p.robo) { A(0.92, () => R(0, 0, PW, PH, '#0d0b16')); rover(240, 170, t, {}); A(saida(kf), () => { R(212, 150, 60, 24, '#7a5236'); vento(t, 60, 1); }); rotulo('OPPORTUNITY · NASA · 2018', 240, 214, COR.ouro, 22); }
    } else if (f === 'gravidade') {   // o mesmo tubo de lava: na Terra estreito, em Marte enorme (gravidade de 38%)
      const arco = (x, rx, ry, cor) => { g.strokeStyle = cor; g.lineWidth = 8; g.beginPath(); g.ellipse(x, 196, rx, ry, 0, Math.PI, 0); g.stroke(); };
      R(0, 196, PW, PH, '#1a1424');
      arco(120, 28 * saida(kf * 2), 24 * saida(kf * 2), '#2c6fb8'); arco(340, 110 * saida(kf * 1.5), 120 * saida(kf * 1.5), '#b5562b');
      astronauta(120, 196, t, { esc: 0.8 }); astronauta(340, 196, t, { esc: 0.8 });
      rotulo('TERRA', 120, 228, '#8fe6ff', 18); rotulo('MARTE · 38% DA GRAVIDADE', 340, 228, COR.ouro, 18);
    } else if (f === 'irmas') {     // as "Sete Irmãs": sete claraboias no vulcão Arsia Mons (Mars Odyssey, 2007)
      R(0, 0, PW, PH, '#2a1a14'); g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(20, 230); g.quadraticCurveTo(240, 40, 460, 230); g.fill();
      g.fillStyle = '#6e4430'; g.beginPath(); g.ellipse(240, 104, 50, 10, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 7; i++) if (kf * 9 > i) circ(150 + i * 30 + hash(i, 77) * 10, 150 + hash(i, 78) * 40, 4, '#05040a');
      rotulo('ARSIA MONS · 7 CLARABOIAS', 240, 40, COR.ouro, 20); rotulo('MARS ODYSSEY · NASA · 2007', 240, 236, '#c9ced9', 16);
    } else if (f === 'gelotubo') {   // tubo de lava em corte: o sol para na superfície, lá embaixo o gelo fica
      R(0, 0, PW, 80, '#2a1a14'); circ(60, 30, 16, '#ffe58a');
      for (let i = 0; i < 6; i++) { const x = 110 + i * 56; A(0.6, () => seg({ x: x - 24, y: 8 }, { x, y: 76 }, 1, '#ffe58a')); R(x - 3, 76, 6, 2, COR.alerta); }
      R(0, 80, PW, PH, '#4a2c24'); for (let i = 0; i < 80; i++) R(hash(i, 3) * PW, 84 + hash(i, 4) * 180, 3, 2, '#3a2018');
      g.fillStyle = '#0a0810'; g.beginPath(); g.ellipse(240, 176, 170, 50, 0, 0, Math.PI * 2); g.fill();
      R(80, 196, 320 * saida(kf * 1.5), 20, '#9fd8ff'); A(0.5, () => R(80, 196, 320 * saida(kf * 1.5), 3, '#ffffff'));
      for (let i = 0; i < 14; i++) { const x = 110 + i * 20, h = 6 + hash(i, 8) * 12; if (kf * 2 > i / 14) seg({ x, y: 130 + hash(i, 9) * 6 }, { x, y: 130 + h }, 2, '#cfeeff'); }
      rotulo('O SOL NÃO ENTRA', 300, 100, COR.ouro, 16); rotulo('TERRA · SÉCULOS   MARTE · MUITO MAIS', 240, 250, '#bff8ff', 14);
    } else if (f === 'fitafrio') {   // a mesma fita no calor e no frio
      R(0, 0, PW / 2, PH, '#1c1410'); R(PW / 2, 0, PW / 2, PH, '#0c1420');
      R(40, 130, 160, 30, '#6b6f86'); R(50, 138, 140, 12, '#aeb4c4'); rotulo('+20 °C · GRUDA', 120, 210, '#ffc27a', 18);
      R(280, 130, 160, 30, '#6b6f86'); const lev = saida(kf * 1.6) * 0.6;
      g.save(); g.translate(300, 144); g.rotate(-lev); R(0, -6, 130, 12, '#aeb4c4'); g.restore();
      for (let i = 0; i < 30; i++) A(0.7, () => R(280 + hash(i, 5) * 160, 120 + hash(i, 6) * 50, 2, 2, '#e8f8ff'));
      rotulo('−30 °C · NÃO GRUDA', 360, 210, '#8fe6ff', 18); rotulo('A COLA VIRA PLÁSTICO DURO', 240, 40, COR.ouro, 18);
    } else if (f === 'co2') {   // o traje: entra oxigênio, sai gás carbônico pelo filtro; o filtro enche
      astronauta(150, 220, t, { esc: 3.2 });
      for (let i = 0; i < 6; i++) { const q = ((t * 0.7 + i / 6) % 1); A(Math.sin(q * Math.PI), () => rotulo('O₂', lerp(60, 140, q), 96, '#8fe6ff', 12)); A(Math.sin(q * Math.PI), () => rotulo('CO₂', lerp(170, 300, q), 120 + Math.sin(q * 6) * 4, '#c9ced9', 12)); }
      painel(310, 70, 120, 110, '#07060f'); rotulo('FILTRO', 370, 90, '#c9ced9', 14); const ch = clamp(0.3 + kf * 0.9);
      R(330, 104, 80, 60, '#2a2140'); R(330, 164 - 60 * ch, 80, 60 * ch, ch > 0.85 ? COR.alerta : COR.ouro);
      rotulo(ch > 0.85 ? 'CHEIO' : 'ENCHENDO', 370, 190, ch > 0.85 ? COR.alerta : COR.ouro, 14);
      rotulo('APOLLO 13 · 1970', 240, 240, '#c9ced9', 16);
    } else if (f === 'sharad') {   // o radar em órbita manda ondas de rádio para dentro do chão e vê o gelo
      R(0, 0, PW, 120, '#05040c'); for (let i = 0; i < 60; i++) R(hash(i, 871) * PW, hash(i, 872) * 110, 1, 1, '#8a8aa0');
      const ox = lerp(60, 420, (t * 0.06) % 1); R(ox - 10, 30, 20, 8, '#c9ced9'); R(ox - 26, 32, 14, 4, '#2c4fb8'); R(ox + 12, 32, 14, 4, '#2c4fb8');
      for (let r = 0; r < 4; r++) { const q = ((t * 0.9 + r / 4) % 1); A(1 - q, () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 1; g.beginPath(); g.ellipse(ox, 40 + q * 170, 10 + q * 40, 4 + q * 8, 0, 0, Math.PI * 2); g.stroke(); }); }
      R(0, 120, PW, PH, '#5a3424'); R(0, 150, PW, 20, '#4a2c20'); R(0, 196, PW, 26, '#3a2218');
      R(120, 172, 260 * saida(kf * 1.4), 18, '#9fd8ff'); A(0.5, () => R(120, 172, 260 * saida(kf * 1.4), 3, '#ffffff'));
      rotulo('GELO', 250, 240, '#bff8ff', 16); rotulo('SHARAD · MRO · DESDE 2006', 240, 104, COR.ouro, 16);
    } else if (f === 'elefantes') {   // o elefante 'escuta' pelos pés: as vibrações do chão chegando de longe
      R(0, 0, PW, 190, '#2a1e14'); R(0, 190, PW, PH, '#4a3420');
      g.fillStyle = '#7a7268'; g.beginPath(); g.ellipse(150, 150, 56, 36, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(204, 128, 24, 22, 0, 0, Math.PI * 2); g.fill();
      R(212, 140, 10, 46, '#7a7268'); for (const lx of [110, 132, 168, 190]) R(lx, 176, 14, 18, '#6a6258'); circ(212, 122, 2, '#1b1530');
      for (let r = 0; r < 5; r++) { const q = ((t * 0.5 + r / 5) % 1), x = lerp(460, 200, q); A(0.7 * Math.sin(q * Math.PI), () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(x, 196, 8, 3, 0, 0, Math.PI * 2); g.stroke(); }); }
      rotulo('OUVE PELOS PÉS · KM DE DISTÂNCIA', 240, 40, COR.ouro, 16); rotulo('TOUPEIRA-DOURADA TAMBÉM', 330, 236, '#c9ced9', 13);
    } else if (f === 'apollo') {   // a mangueira de emergência das Apollo 15-17, ligando as mochilas de dois astronautas
      R(0, 0, PW, PH, '#0a0a12'); for (let i = 0; i < 60; i++) R(hash(i, 1) * PW, hash(i, 2) * 150, 1, 1, '#c9ced9');
      R(0, 200, PW, PH, '#6a6a72'); for (let i = 0; i < 30; i++) circ(hash(i, 3) * PW, 210 + hash(i, 4) * 50, 2 + hash(i, 5) * 5, '#55555c');
      astronauta(170, 200, t, { esc: 1.6 }); astronauta(310, 200, t, { esc: 1.6, dir: -1 });
      g.strokeStyle = '#e4e6f0'; g.lineWidth = 3; g.beginPath(); g.moveTo(156, 170); g.bezierCurveTo(200, 236, 280, 236, 324, 170); g.stroke();
      for (let i = 0; i < 5; i++) { const u = ((t * 0.4 + i / 5) % 1), x = lerp(156, 324, u), y = 170 + Math.sin(u * Math.PI) * 50; R(x - 1, y - 1, 3, 3, '#8fe6ff'); }
      rotulo('APOLLO 15 · 16 · 17 · NASA', 240, 36, COR.ouro, 20); rotulo('MANGUEIRA DE EMERGÊNCIA ENTRE DOIS TRAJES', 240, 252, '#c9ced9', 14);
    } else if (f === 'perclorato') {   // água pura congela; água com perclorato segue líquida perto de -70 °C
      R(0, 0, PW, PH, '#0b0d16');
      const pote = (x, cor) => { R(x - 50, 90, 100, 110, '#1a2030'); R(x - 46, 94, 92, 102, '#0b0d16'); R(x - 46, 120, 92, 76, cor); };
      pote(140, '#bfe6ff'); for (let i = 0; i < 8; i++) seg({ x: 100 + i * 11, y: 124 }, { x: 108 + i * 11, y: 190 }, 1, '#ffffff');
      pote(340, '#1e4a8a'); for (let i = 0; i < 4; i++) A(0.6, () => R(300 + ((t * 20 + i * 23) % 80), 122 + Math.sin(t * 3 + i) * 2, 10, 1, '#8fe6ff'));
      rotulo('ÁGUA PURA', 140, 66, '#c9ced9', 16); rotulo('CONGELA A 0 °C', 140, 222, '#bfe6ff', 16);
      rotulo('COM PERCLORATO', 340, 66, '#c9ced9', 16); rotulo('LÍQUIDA ATÉ ~−70 °C', 340, 222, COR.ouro, 16);
      rotulo('PHOENIX · NASA · 2008', 240, 254, '#9aa0b5', 14);
    } else if (f === 'armstrong') { // o limite de Armstrong: abaixo de ~62 hPa a água do corpo ferve a 37 °C
      R(120, 40, 40, 180, '#1a1424'); R(320, 40, 40, 180, '#1a1424');
      R(120, 214, 40, 6, COR.alerta); R(320, 220 - 180 * saida(kf * 1.5) * 0.62, 40, 180 * saida(kf * 1.5) * 0.62, '#5ef2d0');
      R(100, 108, 280, 2, COR.ouro); rotulo('LIMITE · 62 hPa', 240, 96, COR.ouro, 18);
      rotulo('LÁ FORA · 6', 140, 236, COR.alerta, 16); rotulo('AQUI · 62', 340, 236, '#5ef2d0', 16);
    } else if (f === 'oxigenio') {   // Parte 5: parado o corpo gasta pouco oxigênio; subindo escada, umas cinco vezes mais
      R(0, 0, PW, PH, '#0b0d16');
      const pulmao = (x, ritmo, cor) => { const r = 1 + 0.12 * Math.sin(t * ritmo); for (const l of [-1, 1]) { g.fillStyle = cor; g.beginPath(); g.ellipse(x + l * 20, 120, 17 * r, 34 * r, l * 0.15, 0, Math.PI * 2); g.fill(); } R(x - 2, 72, 4, 30, '#c9ced9'); };
      pulmao(130, 1.6, '#3a6a9a'); pulmao(350, 6.5, '#b5562b');
      astronauta(130, 214, t, { esc: 0.8 });
      for (let i = 0; i < 5; i++) R(310 + i * 16, 214 - i * 8, 16, 3, '#4a3e5c');
      colono(340, 198, t, { quem: 'voce', esc: 1.1, pose: 'anda' });
      const barra = (x, w, cor) => R(x - 60, 236, 120 * w, 8, cor);
      barra(130, 0.2, '#3a6a9a'); barra(350, saida(kf * 1.5), COR.alerta);
      rotulo('PARADO · ×1', 130, 46, '#8fe6ff', 18); rotulo('SUBINDO · ×5', 350, 46, COR.alerta, 18);
      rotulo('OXIGÊNIO QUE O CORPO GASTA', 240, 258, COR.ouro, 13);
    } else if (f === 'som') {   // Parte 5: o som some no ar fino de Marte, mas atravessa a rocha (Perseverance, 2022)
      R(0, 0, PW, PH, '#0b0d16');
      R(0, 150, PW, 120, '#2e2540'); for (let i = 0; i < 40; i++) A(0.5, () => R(hash(i, 81) * PW, 152 + hash(i, 82) * 110, 4, 1, '#4a3e5c'));
      const fonte = { x: 70, y: 150 };
      circ(fonte.x, fonte.y - 6, 8, COR.ouro);
      for (let i = 0; i < 5; i++) {   // no ar: ondas fracas que morrem cedo; na rocha: ondas fortes que vão longe
        const q = ((t * 0.6 + i / 5) % 1);
        A((1 - q) * (1 - q) * 0.8, () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 1; g.beginPath(); g.arc(fonte.x, fonte.y, 10 + q * 90, -Math.PI * 0.5, -0.05); g.stroke(); });
        A((1 - q) * 0.9, () => { g.strokeStyle = COR.ouro; g.lineWidth = 3; g.beginPath(); g.arc(fonte.x, fonte.y, 10 + q * 400, 0.02, Math.PI * 0.2); g.stroke(); });
      }
      rotulo('NO AR DE MARTE · SOME EM POUCOS METROS', 250, 40, '#8fe6ff', 13);
      rotulo('NA ROCHA · VAI LONGE', 300, 214, COR.ouro, 16);
      rotulo('PERSEVERANCE · NASA · 2022', 240, 254, '#9aa0b5', 13);
    } else if (f === 'fototropismo') {   // Parte 5: o lado da sombra cresce mais e o caule entorta para a luz
      R(0, 0, PW, PH, '#0b0d16');
      luz(() => { const gr = g.createLinearGradient(PW, 0, 200, 200); gr.addColorStop(0, 'rgba(255,236,170,0.5)'); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
      circ(450, 30, 16, '#ffe58a');
      const ent = saida(kf * 1.4);
      for (const [x, k2] of [[150, 0], [300, ent]]) {
        R(x - 30, 200, 60, 40, '#8a4a2a'); R(x - 34, 196, 68, 6, '#a85a32');
        let a = { x, y: 198 };
        for (let s2 = 1; s2 <= 10; s2++) { const b = { x: x + Math.pow(s2 / 10, 2) * 40 * k2, y: 198 - s2 * 10 + Math.pow(s2 / 10, 2) * 10 * k2 }; seg(a, b, 3, COR.ok); a = b; }
        R(a.x - 9, a.y - 2, 8, 5, '#6be08a'); R(a.x + 2, a.y - 6, 8, 5, '#6be08a');
        if (k2 > 0) for (let s2 = 2; s2 <= 8; s2 += 2) A(0.7, () => R(x - 6 + Math.pow(s2 / 10, 2) * 40 * k2, 198 - s2 * 10, 3, 3, '#ffc83d'));
      }
      rotulo('LUZ', 410, 52, COR.ouro, 16); rotulo('O LADO DA SOMBRA CRESCE MAIS', 240, 254, COR.ouro, 14);
      rotulo('FOTOTROPISMO', 240, 22, '#c9ced9', 18);
    } else if (f === 'terceiro') {   // Parte 5 (teoria do Batata nos comentários): hipóxia + síndrome do terceiro homem
      R(0, 0, PW, PH, '#0c0f1a');
      for (let i = 0; i < 90; i++) R(hash(i, 151) * PW, hash(i, 152) * 120, 1, 1, '#6a7090');
      g.fillStyle = '#2a3348'; g.beginPath(); g.moveTo(0, 190); g.lineTo(90, 150); g.lineTo(170, 176); g.lineTo(260, 130); g.lineTo(350, 168); g.lineTo(PW, 140); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
      R(0, 196, PW, PH, '#4a5670'); for (let i = 0; i < 50; i++) A(0.5, () => R(hash(i, 153) * PW, 200 + hash(i, 154) * 60, 5, 1, '#6a7894'));
      for (let i = 0; i < 70; i++) { const q = (t * 0.25 + hash(i, 155)) % 1; A(0.6, () => R((hash(i, 156) * PW + q * 120) % PW, q * PH, 1, 1, '#ffffff')); }   // neve de lado
      colono(150, 226, t, { quem: 'voce', esc: 1.6, pose: 'anda' }); colono(210, 226, t, { quem: 'vinny', esc: 1.6, pose: 'anda', fase: 1.7 });
      const quem = 0.18 + 0.14 * Math.sin(t * 2.3) + (Math.sin(t * 7.1) > 0.92 ? 0.25 : 0);   // o terceiro: aparece e some
      A(quem, () => colono(272, 226, t, { quem: 'voce', esc: 1.6, pose: 'anda', fase: 3.1 }));
      if (kf > 0.25) A(clamp((kf - 0.25) * 3), () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeRect(252, 160, 40, 72); g.setLineDash([]); rotulo('?', 272, 150, COR.ouro, 18); });
      rotulo('SÍNDROME DO TERCEIRO HOMEM', 240, 26, COR.ouro, 16);
      rotulo('POUCO AR + ISOLAMENTO = ALGUÉM A MAIS', 240, 48, '#c9ced9', 12);
      rotulo('SHACKLETON · 1916     SMYTHE · EVEREST · 1933', 240, 256, '#4a5270', 11);
    } else if (f === 'bussola') {   // Parte 6: a Terra tem campo magnético e a bússola acha o norte; Marte perdeu o dele
      const agulha = (x, y, a) => { circ(x, y, 20, '#3a3352'); circ(x, y, 17, '#0a0812'); seg({ x, y }, { x: x + Math.sin(a) * 14, y: y - Math.cos(a) * 14 }, 3, COR.alerta); seg({ x, y }, { x: x - Math.sin(a) * 12, y: y + Math.cos(a) * 12 }, 3, '#e4e6f0'); circ(x, y, 2.5, '#c9ced9'); };
      for (let i = 1; i <= 3; i++) A(0.35 + 0.15 * Math.sin(t * 2 + i), () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 1; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(130 + l * (16 + i * 12), 110, 16 + i * 12, 22 + i * 14, 0, 0, Math.PI * 2); g.stroke(); } });
      circ(130, 110, 34, '#2c6fb8'); R(114, 98, 20, 10, '#4ed37a'); R(132, 114, 14, 8, '#4ed37a');
      circ(350, 110, 32, '#b5562b'); circ(338, 100, 6, '#8a3a1a'); circ(360, 122, 4, '#8a3a1a');
      agulha(130, 196, Math.sin(t * 2) * 0.05); agulha(350, 196, t * 2.6 + Math.sin(t * 1.3) * 2);
      rotulo('TERRA · CAMPO MAGNÉTICO', 130, 234, '#8fe6ff', 13); rotulo('MARTE · PERDEU O SEU HÁ ~4 BI DE ANOS', 350, 234, COR.alerta, 12);
      rotulo('EM MARTE, A BÚSSOLA NÃO ACHA O NORTE', 240, 30, COR.ouro, 15);
    } else if (f === 'horizonte') {   // Parte 6: Marte é menor, o chão curva mais rápido e o horizonte fica mais perto
      const lado = (cx, Rr, cor, txt, x0) => {
        g.save(); g.beginPath(); g.rect(x0, 0, PW / 2, PH); g.clip();
        const topo = 170, cy = topo + Rr, h = 12, th = Math.acos(Rr / (Rr + h));
        g.fillStyle = cor; g.beginPath(); g.arc(cx, cy, Rr, 0, Math.PI * 2); g.fill();
        astronauta(cx, topo, t, { esc: 0.9 });
        const tp = { x: cx + Rr * Math.sin(th), y: cy - Rr * Math.cos(th) }, ol = { x: cx + 2, y: topo - h - 12 }, u = saida(clamp(kf * 1.6));
        g.strokeStyle = COR.ouro; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(ol.x, ol.y); g.lineTo(lerp(ol.x, tp.x, u), lerp(ol.y, tp.y, u)); g.stroke(); g.setLineDash([]);
        if (u > 0.95) { circ(tp.x, tp.y, 3, COR.ouro); brilho(tp.x, tp.y, 10, COR.ouro, 0.5); }
        g.restore();
        rotulo(txt, cx + 20, 228, cor === '#2c6fb8' ? '#8fe6ff' : COR.ouro, 15);
      };
      R(0, 0, PW, PH, '#0b0d16'); R(PW / 2, 0, 1, PH, '#2a2140');
      lado(90, 480, '#2c6fb8', 'TERRA · ~4,7 KM', 0); lado(320, 260, '#b5562b', 'MARTE · ~3,4 KM', PW / 2);
      rotulo('ATÉ ONDE O OLHO ALCANÇA, DE PÉ', 240, 30, '#c9ced9', 14);
    } else if (f === 'orvalho') {   // Parte 6: a respiração quente e úmida bate no vidro gelado e vira gelo na hora
      R(0, 0, 300, PH, '#1c1410'); R(300, 0, PW - 300, PH, '#05040c');
      for (let i = 0; i < 60; i++) R(304 + hash(i, 274) * 176, hash(i, 275) * 150, 1, 1, '#8a8aa0');
      g.fillStyle = '#140c0c'; g.beginPath(); g.moveTo(300, 190); g.quadraticCurveTo(390, 170, PW, 186); g.lineTo(PW, PH); g.lineTo(300, PH); g.fill();
      vento(t, 14, 0.6, '#3a3050');
      R(296, 30, 8, 210, '#9fd8ff'); A(0.5, () => R(296, 30, 2, 210, '#ffffff'));
      capacete(110, 140, 2.2, PESSOA.voce.faixa, 1, t, { respira: true });
      for (let i = 0; i < 14; i++) { const q = ((t * 0.45 + i / 14) % 1), y = 120 + hash(i, 271) * 60; A(0.8 * (1 - q * 0.3), () => R(lerp(150, 292, q), y + Math.sin(q * 6 + i) * 4, 3, 3, '#cfe8ff')); }
      const n = Math.min(60, Math.floor((t - (p._t0 ?? 0)) * 6 + kf * 40));
      for (let i = 0; i < n; i++) { const y = 36 + hash(i, 272) * 200, x = 290 - hash(i, 273) * 6; seg({ x: x - 3, y }, { x: x + 3, y }, 1, '#ffffff'); seg({ x, y: y - 3 }, { x, y: y + 3 }, 1, '#ffffff'); }
      rotulo('SEU AR · QUENTE E ÚMIDO', 150, 236, '#ffc27a', 13); rotulo('VIDRO · −80 °C LÁ FORA', 390, 236, '#8fe6ff', 13);
      if (Math.floor(t * 2) % 2) rotulo('AQUECEDOR DO VISOR · PAROU', 390, 60, COR.alerta, 12);
      rotulo('A ÁGUA VIRA GELO NO VIDRO', 240, 24, COR.ouro, 15);
    } else if (f === 'fobos') {   // Parte 6: Fobos dá a volta em Marte mais rápido do que Marte gira (7 h 39 min x 24 h 37 min)
      R(0, 0, PW, PH, '#05040c'); for (let i = 0; i < 120; i++) R(hash(i, 281) * PW, hash(i, 282) * PH, 1, 1, '#6a7090');
      const cx = 240, cy = 138, rot = t * 0.35, orb = t * 1.12;   // a lua volta ~3,2x mais rápido
      const fob = { x: cx + Math.cos(orb) * 120, y: cy + Math.sin(orb) * 34 }, frente = Math.sin(orb) > 0;
      const desenhaFobos = () => { g.fillStyle = '#c9b8a8'; g.beginPath(); g.ellipse(fob.x, fob.y, 7, 5, orb, 0, Math.PI * 2); g.fill(); };
      g.strokeStyle = '#3a3352'; g.setLineDash([3, 4]); g.beginPath(); g.ellipse(cx, cy, 120, 34, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      if (!frente) desenhaFobos();
      circ(cx, cy, 52, '#b5562b');
      for (let i = 0; i < 5; i++) { const a = rot + i * 1.3, s2 = Math.sin(a); if (Math.cos(a) > 0) A(Math.cos(a), () => circ(cx + s2 * 44, cy - 14 + i * 7, 4, '#8a3a1a')); }
      const mk = Math.sin(rot); if (Math.cos(rot) > 0) { R(cx + mk * 46 - 2, cy - 4, 4, 8, '#ffffff'); }   // um ponto no chão girando junto com Marte
      if (frente) desenhaFobos();
      rotulo('FOBOS · 1 VOLTA EM 7 H 39 MIN', 240, 28, COR.ouro, 14); rotulo('MARTE GIRA · 1 VEZ EM 24 H 37 MIN', 240, 216, '#c9ced9', 13);
      rotulo('NASCE NO OESTE · SE PÕE NO LESTE', 240, 248, '#38e0bd', 13);
    } else if (f === 'euforia') {   // Parte 6: com pouco oxigênio vem uma euforia perigosa (por isso pilotos treinam em câmara de altitude)
      R(0, 0, PW, PH, '#0b0d16');
      capacete(130, 120, 2.6, PESSOA.voce.faixa, 1, t, { respira: true });
      const barra = (y, v, cor, txt) => { painel(250, y, 190, 20, '#07060f'); R(254, y + 4, 182 * v, 12, cor); rotulo(txt, 345, y - 12, cor, 12); };
      barra(80, lerp(0.95, 0.62, saida(kf * 1.3)), COR.alerta, 'OXIGÊNIO NO SANGUE');
      barra(160, lerp(0.3, 0.97, saida(kf * 1.3)), COR.ok, 'SENSAÇÃO DE QUE ESTÁ TUDO BEM');
      rotulo('HIPÓXIA', 240, 24, COR.ouro, 18); rotulo('PILOTOS TREINAM EM CÂMARA DE ALTITUDE PARA RECONHECER', 240, 246, '#9aa0b5', 11);
    } else if (f === 'corrida_ar') {   // Parte 7: correndo, o corpo gasta várias vezes mais oxigênio que parado
      R(0, 0, PW, PH, '#0b0d16'); R(0, 196, PW, 2, '#2a2438');
      colono(120, 196, t, { quem: 'voce', esc: 2.2, pose: 'parado' }); colono(330 + Math.sin(t * 2) * 6, 196, t * 2.2, { quem: 'voce', esc: 2.2, pose: 'anda' });
      const barra = (x, v, cor) => { painel(x - 16, 40, 32, 110, '#07060f'); R(x - 12, 44 + 102 * (1 - v), 24, 102 * v, cor); };
      barra(170, lerp(0.9, 0.82, saida(kf)), '#3fd0c9'); barra(380, lerp(0.9, 0.25, saida(kf * 1.2)), COR.alerta);
      rotulo('PARADO', 120, 210, '#c9ced9', 14); rotulo('CORRENDO', 330, 210, COR.alerta, 14);
      rotulo('CORRER GASTA VÁRIAS VEZES MAIS O₂', 240, 220, COR.ouro, 13);
    } else if (f === 'algas') {   // Parte 7: as bolsas de gás das algas gigantes (pneumatocistos) têm oxigênio feito pela alga
      const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#1a5a8a'); gr.addColorStop(1, '#06182a'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
      for (let i = 0; i < 8; i++) A(0.15, () => seg({ x: 40 + i * 60, y: 0 }, { x: 10 + i * 60 + Math.sin(t + i) * 10, y: PH }, 6, '#9fd8ff'));
      for (let s2 = 0; s2 < 3; s2++) { const bx = 140 + s2 * 100; let ant = { x: bx, y: PH };
        for (let j = 1; j <= 10; j++) { const q = { x: bx + Math.sin(t * 0.8 + j * 0.6 + s2) * 10, y: PH - j * 24 }; seg(ant, q, 3, '#6a7a2a'); if (j % 2 === 0) { circ(q.x + 10, q.y, 7, '#8a9a3a'); circ(q.x + 8, q.y - 2, 3, '#c8d870'); const b = (t * 0.6 + j * 0.13 + s2) % 1; A(1 - b, () => circ(q.x + 10, q.y - 10 - b * 40, 2, '#e8f8ff')); } ant = q; } }
      rotulo('ALGA GIGANTE · BOLSAS DE GÁS', 240, 42, COR.ouro, 15); rotulo('O GÁS TEM OXIGÊNIO · FEITO PELA ALGA', 240, 220, '#e8f8ff', 12);
    } else if (f === 'mangueira') {   // Parte 7: no frio extremo, borracha e plástico endurecem e racham
      R(0, 0, PW, PH, '#0b0d16'); R(240, 0, 2, PH, '#2a2438');
      g.strokeStyle = '#3a3352'; g.lineWidth = 8; g.beginPath(); g.moveTo(40, 200); g.quadraticCurveTo(120, 40 + Math.sin(t * 2) * 20, 200, 200); g.stroke();
      g.strokeStyle = '#9fb4d8'; g.lineWidth = 8; g.beginPath(); g.moveTo(280, 200); g.quadraticCurveTo(360, 110, 440, 200); g.stroke();
      const ok = kf < 0.5; if (!ok) { seg({ x: 356, y: 146 }, { x: 366, y: 160 }, 2, COR.alerta); for (let i = 0; i < 10; i++) { const q = (t * 2 + i / 10) % 1; A(1 - q, () => R(361 + (hash(i, 961) - 0.5) * q * 60, 150 - q * 40, 2, 2, '#e8f8ff')); } }
      for (let i = 0; i < 30; i++) A(0.6, () => R(260 + hash(i, 962) * 200, hash(i, 963) * 220, 1, 1, '#e8f8ff'));
      rotulo('20 °C · DOBRA', 120, 220, '#ffc27a', 15); rotulo('−80 °C · RACHA', 360, 220, '#8fe6ff', 15);
    } else if (f === 'insight') {   // Parte 7: a sonda InSight (NASA, 2018-2022) registrou mais de 1.300 martemotos
      R(0, 0, PW, PH, '#1c1218'); R(0, 170, PW, PH - 170, '#5a3424'); for (let i = 0; i < 40; i++) R(hash(i, 971) * PW, 172 + hash(i, 972) * 90, 3, 1, '#3a2218');
      R(90, 140, 80, 18, '#c9ced9'); for (const dx of [-60, 60]) { R(130 + dx - 26, 136, 52, 4, '#2c4fb8'); } R(100, 158, 4, 12, '#8a8fa4'); R(156, 158, 4, 12, '#8a8fa4');
      g.fillStyle = '#e4e6f0'; g.beginPath(); g.arc(210, 170, 14, Math.PI, 0); g.fill();
      painel(250, 40, 200, 90, '#07060f'); let ant = { x: 254, y: 85 };
      for (let x = 0; x < 192; x += 2) { const u = (x / 192 + t * 0.15) % 1, ev = Math.exp(-Math.pow((u - 0.6) * 18, 2)), q = { x: 254 + x, y: 85 + Math.sin(x * 0.9 + t * 8) * (1 + ev * 30) }; seg(ant, q, 1, COR.ok); ant = q; }
      rotulo('INSIGHT · 2018–2022', 350, 42, COR.ouro, 13); rotulo('+1.300 MARTEMOTOS', 350, 148, COR.ok, 16);
      rotulo('NO AR FINO O SOM MORRE · PELO CHÃO VIAJA LONGE', 240, 220, '#c9ced9', 10);
    }
  },
  vazamento(t, k, p, kf) {
    R(0, 0, PW, PH, '#151020');
    R(0, 40, PW, 30, '#2a2438'); for (let x = 0; x < PW; x += 12) R(x, 54, 6, 2, '#4a4466');   // costura do teto
    const fx = 160, fy = 55;
    if (['furo', 'mao', 'fita', 'cai'].includes(p.fase)) { circ(fx, fy, 2, '#000'); for (let i = 0; i < 5; i++) { const q = (t * 2 + i / 5) % 1; A(1 - q, () => R(fx - 2 + Math.sin(i) * 4, fy + q * 30, 2, 4, '#c98a5e')); } }
    if (p.fase === 'fita' || p.fase === 'para') { const n = p.fase === 'para' ? 3 : Math.min(3, Math.floor(kf * 4)); for (let i = 0; i < n; i++) R(fx - 14 - i * 2, fy - 6 + i * 4, 28 + i * 4, 4, '#9aa0b5'); }
    if (p.fase === 'mao') { const gx = fx - 40 + suave(kf) * 40; R(gx - 14, 84, 28, 26, '#e4e6f0'); R(gx - 14, 104, 28, 6, '#ff8a3d'); for (let i = 0; i < 4; i++) R(gx - 14 + i * 7, 70, 6, 16, '#d8dbe6'); if (kf > 0.7) { circ(fx + 60, 150, 30, '#e4e6f0'); circ(fx + 60, 150, 22, '#2a3050'); R(fx + 52, 142, 4, 4, '#8fe6ff'); } }
    // manômetro
    const cx = 360, cy = 170, r = 56;
    circ(cx, cy, r + 4, '#3a3352'); circ(cx, cy, r, '#0a0812');
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.8 + i * Math.PI * 0.14; R(cx + Math.cos(a) * (r - 6) - 1, cy + Math.sin(a) * (r - 6) - 1, 2, 2, i > 6 ? COR.ok : '#c9ced9'); }
    const val = p.fase === 'cai' ? lerp(900, 860, kf) : p.fase === 'para' ? 840 : p.fase === 'fita' ? lerp(850, 841, kf) : lerp(860, 850, kf);
    const a = Math.PI * 0.8 + (val - 700) / 300 * Math.PI * 1.4;
    seg({ x: cx, y: cy }, { x: cx + Math.cos(a) * (r - 10), y: cy + Math.sin(a) * (r - 10) }, 2, p.fase === 'para' ? COR.ok : COR.alerta);
    rotulo(Math.round(val) + ' hPa', cx, cy + 34, p.fase === 'para' ? COR.ok : COR.alerta, 18);
    rotulo('PRESSÃO DA BARRACA', cx, 98, '#c9ced9', 16);
  },
  filtro(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#120e18');
    const bate = Math.max(0, Math.sin(t * 7)) * 8;
    R(150, 100 - bate, 60, 90, '#9aa0b5'); for (let y = 108; y < 182; y += 6) R(156, y - bate, 48, 3, '#6b6f86');
    if (bate > 6) for (let i = 0; i < 12; i++) A(0.6, () => R(150 + hash(i, Math.floor(t * 7)) * 60, 190 + hash(i + 3, Math.floor(t * 7)) * 30, 3, 3, '#c98a5e'));
    const vezes = 14 + Math.floor((t - c.plano_ini) / 2.2);
    rotulo('FILTRO · ×' + vezes, 180, 40, COR.ouro, 26);
    if (p.agenda) {
      painel(280, 60, 170, 150, '#0a0c10');
      ['06:00 COMER', '06:40 FILTRO', '07:20 FILTRO', '08:00 CONFERIR', '08:40 FILTRO'].forEach((l, i) => {
        rotulo(l, 365, 80 + i * 26, '#c9ced9', 14); if (kf * 5 > i) R(288, 76 + i * 26, 6, 6, COR.ok);
      });
    }
  },
  estatica(t, k, p, kf) {
    R(0, 0, PW, PH, '#0a0a0e');
    painel(70, 40, 340, 190, '#060608');
    const f = Math.floor(t * 24);
    for (let i = 0; i < 900; i++) R(72 + hash(i, f) * 336, 42 + hash(i + 900, f) * 186, 2, 1, hash(i, f + 1) > 0.5 ? '#5a5a66' : '#2a2a33');
    if (p.fantasma && Math.floor(t * 1.3) % 3 === 0) rotulo('...BATA...', 240, 135, 'rgba(143,230,255,0.55)', 30);
    if (p.texto && hash(Math.floor(t * 8), 5) > 0.25) rotulo(p.texto, 240 + (hash(f, 6) - 0.5) * 4, 135, 'rgba(143,230,255,0.75)', 18);
  },
  mapa(t, k, p, kf, c) {
    if (p._nova_vermes) return CENAS.mapaVermes(t, k, p, kf, c);
    if (p.pegadasNorte) {   // Parte 6: de cima: alguém saiu da luz e andou até a beira da claraboia
      R(0, 0, PW, PH, '#1a120e');
      for (let i = 0; i < 12; i++) { g.strokeStyle = '#2a1c16'; g.beginPath(); g.ellipse(hash(i, 51) * PW, hash(i, 52) * PH, 60, 20, hash(i, 53), 0, Math.PI * 2); g.stroke(); }
      const L = { x: 390, y: 48 }, Cb = { x: 120, y: 218 }, fimP = { x: 160, y: 206 };
      brilho(L.x, L.y, 24, '#38e0bd', 0.3 + 0.7 * onda7(t, c.plano_ini)); circ(L.x, L.y, 3, '#bff8ff');
      g.fillStyle = '#020104'; g.beginPath(); g.ellipse(Cb.x, Cb.y, 30, 12, 0, 0, Math.PI * 2); g.fill();
      R(fimP.x + 2, fimP.y - 8, 12, 7, '#e4e6f0'); R(fimP.x + 2, fimP.y - 6, 12, 2, '#4ed37a');
      const u = saida(clamp(kf * 1.3)), ang = Math.atan2(fimP.y - L.y, fimP.x - L.x);
      for (let i = 0; i < 26; i++) { const q = i / 26; if (q > u) break; const nx = -Math.sin(ang), ny = Math.cos(ang), s2 = i % 2 ? 3 : -3; marcaBota(lerp(L.x, fimP.x, q) + nx * s2, lerp(L.y, fimP.y, q) + ny * s2, ang, 0.7, { cor: COR.ouro, plano: true }); }
      rotulo('LUZ DO NORTE', L.x - 10, L.y + 26, '#38e0bd', 13); rotulo('CLARABOIA', Cb.x, Cb.y + 22, '#c9ced9', 13);
      if (u > 0.9) rotulo('ALGUÉM VEIO DE LÁ', 250, 120, COR.ouro, 16);
      return;
    }
    R(0, 0, PW, PH, '#1a120e');
    for (let i = 0; i < 12; i++) { g.strokeStyle = '#2a1c16'; g.beginPath(); g.ellipse(hash(i, 51) * PW, hash(i, 52) * PH, 60, 20, hash(i, 53), 0, Math.PI * 2); g.stroke(); }
    const apaga = p.apaga ? saida(kf) : 0;
    A(1 - apaga, () => { for (let i = 0; i < 10; i++) R(240 + i * 8, 240 - i * 16, 4, 2, COR.ouro); circ(240, 245, 5, COR.ciano); });
    rotulo('?', 330, 80, COR.alerta, 60 + apaga * 30);
    A(apaga * 0.6, () => R(0, 0, PW, PH, '#0b0914'));
  },
  planeta(t, k, p, kf, c) {
    // "deserto": vista de cima do deserto, a barraca é um pontinho e a câmera sobe; "planeta": Marte inteiro no escuro
    if (p.fase === 'deserto') {
      const z = lerp(1, 0.25, suave(kf)), cx = PW / 2, cy = PH / 2;
      R(0, 0, PW, PH, '#5e3a26');
      for (let i = 0; i < 160; i++) {
        const x = cx + (hash(i, 71) - 0.5) * PW * 3 * z, y = cy + (hash(i, 72) - 0.5) * PH * 3 * z, r = (6 + hash(i, 73) * 30) * z;
        g.fillStyle = i % 3 ? '#6e4430' : '#4a2c1c'; g.beginPath(); g.ellipse(x, y, r * 2.2, r, hash(i, 74), 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; A(0.4, () => R(cx + Math.cos(a) * 90 * z * 3 - 2, cy + Math.sin(a) * 50 * z * 3, 4 * z * 3, 2, '#3a2418')); }   // crateras
      circ(cx, cy, Math.max(1, 3 * z), '#e4e6f0');                                    // a barraca: um ponto
      A(0.5 + 0.5 * Math.sin(t * 3), () => circ(cx, cy, Math.max(2, 6 * z), 'rgba(255,200,61,0.25)'));
      return;
    }
    R(0, 0, PW, PH, '#04030a');
    for (let i = 0; i < 140; i++) R(hash(i, 81) * PW, hash(i, 82) * PH, 1, 1, i % 13 ? '#8a8aa0' : '#ffffff');
    const r = lerp(150, 92, saida(kf)), cx = PW / 2, cy = PH / 2 + 6;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
    R(cx - r, cy - r, r * 2, r * 2, '#b5562b');
    const giro = t * 4;
    for (let i = 0; i < 40; i++) {   // manchas escuras e crateras girando devagar
      const ox = ((hash(i, 91) * 600 + giro) % 600) - 300, oy = (hash(i, 92) - 0.5) * r * 2, rr = 4 + hash(i, 93) * 22;
      const x = cx + ox * (r / 300); if (Math.abs(x - cx) > r) continue;
      g.fillStyle = i % 4 ? '#8a3a1a' : '#d07a4a'; g.beginPath(); g.ellipse(x, cy + oy, rr * (1 - Math.abs(x - cx) / r * 0.6), rr * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    R(cx - r, cy - r, r * 2, r * 0.14, '#efe6e0');                                    // calota polar
    A(0.35, () => { g.fillStyle = '#c98a5e'; g.beginPath(); g.ellipse(cx + 20, cy - 10, r * 0.6, r * 0.3, 0.4, 0, Math.PI * 2); g.fill(); });   // a tempestade de poeira
    const sombra = g.createLinearGradient(cx - r, 0, cx + r, 0); sombra.addColorStop(0.55, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(0,0,0,0.85)');
    g.fillStyle = sombra; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.restore();
    A(0.25, () => { g.strokeStyle = '#e8b48c'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r + 2, 0, Math.PI * 2); g.stroke(); });
  },
  pulsos(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#070a08');
    painel(40, 50, 400, 150, '#020604');
    for (let x = 44; x < 436; x += 40) R(x, 52, 1, 146, '#0c2014');
    const mostra = p.n === 3 ? (p.some ? 1 - kf : 1) : 0;
    let x = 60; const y0 = 125;
    const alt = p.forte ? 60 : 30;
    if (p.n === 3) for (const grupo of [4, 1, 7]) { for (let i = 0; i < grupo; i++) { A(mostra, () => R(x, y0 - alt, 6, alt, p.forte ? '#8affb0' : COR.ok)); x += 12; } x += 30; }
    if (p.forte) rotulo('SINAL: FORTE · MAIS PERTO', 240, 40, COR.alerta, 20);
    A(0.8, () => R(44, y0, 392, 1, COR.ok));
    if (p.n === 0) for (let i = 0; i < 392; i += 2) R(44 + i, y0 - Math.abs(hash(i, Math.floor(t * 20)) - 0.5) * 10, 1, 2, '#2a6a3a');
    if (p.n === 3 && !p.some && !p.base) rotulo('4 · 1 · 7', 240, 214, COR.ok, 34);
    if (p.base) { rotulo('BASE: 3 TOQUES', 140, 214, COR.ciano, 18); rotulo('ISTO: 4 · 1 · 7', 340, 214, COR.alerta, 18); }
    if (p.some) A(saida(kf), () => R(0, 0, PW, PH, '#000'));
  },
  dunas(t, k, p, kf) {
    ceu(false, 0.1, t);
    circ(400, 50, 10, '#f0d8b0');
    const z = p.zoom ? 1 + kf * 0.3 : 1;
    dunas(PH * 0.55, t, ['#8a5a3a', '#6e4430'], 140);
    const chao = PH * 0.84;
    R(0, chao, PW, PH - chao, '#7a4a30');
    rover(240 + (z - 1) * 40, chao, t, { reboque: true, dir: -1, poeira: true });
    barracaFora(90, chao, t);
    rotulo('TRILHA: NENHUMA', 130, 46, COR.alerta, 18);
  },
  caminhada(t, k, p, kf) {
    if (p.noite) {   // Parte 6: de noite, ligados pelo cabo, seguindo as pegadas até a luz do norte
      ceu(true, 0.03, t); dunas(PH * 0.6, t, [COR.duna2, COR.duna], t * 8);
      const chao = PH * 0.8; R(0, chao, PW, PH - chao, '#2e1c18');
      for (let i = 0; i < 18; i++) { const x = ((i * 30 - t * 14) % (PW + 30) + PW + 30) % (PW + 30); marcaBota(x, chao + 8 + (i % 2 ? 3 : -2), Math.PI, 1); }
      brilho(455, PH * 0.6 - 4, 14, '#38e0bd', 0.15 + onda7(t) * 0.85);
      const V = colono(256, chao, t, { quem: 'voce', pose: 'anda', esc: 1.6 }), B = colono(200, chao, t, { quem: 'vinny', pose: 'anda', esc: 1.6, fase: 1.6 });
      if (p.cabo) { g.strokeStyle = '#c9ced9'; g.lineWidth = 1; g.beginPath(); g.moveTo(247, chao - 21); g.quadraticCurveTo(228, chao - 12, 209, chao - 21); g.stroke(); }
      feixe(V.lamp.x, V.lamp.y, 0.15, 150, 0.12, 0.15); feixe(B.lamp.x, B.lamp.y, 0.15, 130, 0.12, 0.12);
      vento(t, 25, 0.5, '#5a4040');
      if (p.rotulo) rotulo(p.rotulo, 240, 40, '#c9ced9', 16);
      return;
    }
    ceu(false, 0.05, t);
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(0, PH); g.lineTo(0, 220); g.quadraticCurveTo(300, 60, PW, 80); g.lineTo(PW, PH); g.fill();
    const y = (x) => { const q = x / PW; return (1 - q) * (1 - q) * 220 + 2 * (1 - q) * q * 60 + q * q * 80; };
    const xa = 120 + k * 160, xb = xa - 28;
    for (let x = 30; x < xb - 10; x += 9) R(x, y(x) - 1, 3, 2, '#5e3a2a');
    astronauta(xa, y(xa), t, { quem: 'voce', anda: true, esc: 1.2 }); astronauta(xb, y(xb), t, { quem: 'vinny', anda: true, esc: 1.2, fase: 1 });
    rotulo('600 M · TOPO DA DUNA', 360, 46, '#c9ced9', 18);
  },
  traje(t, k, p, kf) {
    R(0, 0, PW, PH, '#8a5a3a'); dunas(PH * 0.5, t, ['#7a4a30', '#6e4430']);
    A(0.55, () => R(0, 0, PW, PH, '#05040a'));
    g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 220, 120, 0, 0, Math.PI * 2); g.fill('evenodd');   // borda do visor
    const pct = p.pct || 12, alerta = Math.floor(t * 3) % 2;
    painel(150, 190, 180, 28, '#100608');
    R(154, 196, 172 * pct / 100, 16, alerta ? COR.alerta : '#7a2a30');
    rotulo('O2 DO TRAJE · ' + pct + '%', 240, 172, COR.alerta, 22);
    if (p.valvula) { circ(380, 110, 18, '#3a3352'); seg({ x: 380, y: 110 }, { x: 380 + Math.cos(t) * 14, y: 110 - 8 }, 3, COR.ouro); rotulo('VÁLVULA MEIO ABERTA', 380, 70, COR.ouro, 14); }
  },
  topo(t, k, p, kf) {
    ceu(false, 0.05, t);
    const olha = p.olha ? saida(kf) : 0, desce = olha * 80;
    dunas(PH * 0.5 - desce, t, ['#8a5a3a', '#6e4430'], 300);
    const chao = PH * 0.8 - desce;
    if (p.olha) { R(0, chao + 40, PW, PH, '#7a4a30'); rover(260, chao + 120, t, { reboque: true, dir: -1, farol: true }); barracaFora(150, chao + 120, t); }
    astronauta(70, PH - 6, t, { quem: 'vinny', esc: 1.8, dir: 1 });
  },
  partindo(t, k, p, kf) {
    ceu(false, 0.05, t); dunas(PH * 0.56, t, ['#8a5a3a', '#6e4430']);
    const chao = PH * 0.84;
    R(0, chao, PW, PH - chao, '#7a4a30');
    const longe = p.longe ? 1 : 0, rx = lerp(220, 420, k) + longe * 30;
    const esc = 1 - longe * 0.35 * kf;
    g.save(); g.translate(rx, chao); g.scale(esc, esc); rover(0, 0, t, { reboque: true, dir: 1, anda: true, caixas: true }); g.restore();
    for (let i = 0; i < 6; i++) { const q = (t * 2 + i / 6) % 1; A(0.5 * (1 - q), () => R(rx - 70 - q * 30, chao - 4 - q * 10, 4, 4, '#c98a5e')); }
    for (let x = 0; x < rx - 70; x += 6) R(x, chao + 2, 3, 1, '#5e3a2a');
    if (!p.longe) { astronauta(lerp(40, 120, k), chao, t, { quem: 'voce', anda: true, esc: 1.3 }); astronauta(lerp(10, 80, k), chao, t, { quem: 'vinny', anda: true, esc: 1.3, fase: 2 }); }
    else { astronauta(150, chao, t, { quem: 'voce', esc: 1.3 }); astronauta(120, chao, t, { quem: 'vinny', esc: 1.3 }); }
  },
  marcas(t, k, p, kf) {
    R(0, 0, PW, PH, '#7a4a30');
    for (let i = 0; i < 80; i++) R(hash(i, 61) * PW, hash(i, 62) * PH, 3, 2, '#6e4028');
    for (let i = 0; i < 9; i++) { const x = 40 + i * 50, y = 150 + (i % 2) * 30; R(x, y, 10, 18, '#5a3420'); R(x + 2, y + 2, 6, 3, '#4a2a18'); }   // pegadas
    const rev = p.revela ? (p.revela === 1 ? Math.max(saida(kf * 1.5), 0.3) : 0) : 0;
    if (rev > 0) for (let i = 0; i < 60 * rev; i++) { const x = i * 8, y = 165 + ((i % 2) ? -14 : 14); A(0.95, () => { R(x, y - 3, 6, 6, '#3a1c12'); R(x, y + 18, 6, 6, '#3a1c12'); }); }
    if (p.norte) { rotulo('NORTE', 430, 40, COR.ouro, 30); A(0.5 + 0.5 * Math.sin(t * 4), () => seg({ x: 380, y: 140 }, { x: 460, y: 70 }, 3, COR.ouro)); }
  },
  trilha(t, k, p, kf) {
    // vista de lado: vocês dois puxando o trenó para o norte (direita), seguindo as marcas; o mundo anda para trás
    const noite = !!p.noite, anda = p.parado ? 0 : t * 10;
    ceu(noite, p.poeira || 0.05, t); if (!noite) circ(380, 46, 9, '#f0d8b0');
    dunas(PH * 0.56, t, noite ? [COR.duna2, COR.duna] : ['#8a5a3a', '#6e4430'], anda * 0.3);
    const chao = PH * 0.8;
    R(0, chao, PW, PH - chao, noite ? '#2e1c18' : '#7a4a30');
    if (p.pegadas) { for (let i = 0; i < 18; i++) { const x = ((i * 28 - anda) % (PW + 28) + PW + 28) % (PW + 28); marcaBota(x, chao + 9 + (i % 2 ? 3 : -2), Math.PI, 0.9); } if (noite) brilho(462, PH * 0.56 - 2, 14, '#38e0bd', 0.2 + 0.8 * onda7(t)); }
    else marcasZig(p.fim ? 0 : 0, p.fim ? 400 : PW, chao + 10, t, noite ? '#1a0e0a' : '#3a1c12', anda);
    if (p.roverLonge) { const rx = lerp(70, 20, k); g.save(); g.translate(rx, PH * 0.6); g.scale(0.25, 0.25); rover(0, 0, t, { reboque: true, dir: -1, anda: true }); g.restore(); A(0.6, () => R(rx + 2, PH * 0.6 - 6, 18, 6, '#9a7a5a')); }
    if (p.baliza) { barracaFora(lerp(150, 40, k), chao - 2, t); if (Math.floor(t / 1) % 2 === 0) { circ(lerp(186, 76, k), chao - 34, 3, '#ffe58a'); A(0.3, () => circ(lerp(186, 76, k), chao - 34, 10, '#ffe58a')); } seg({ x: lerp(186, 76, k), y: chao }, { x: lerp(186, 76, k), y: chao - 32 }, 1, '#9aa0b5'); }
    if (p.fim) { R(392, chao + 4, 34, 10, '#6b6f86'); R(394, chao + 4, 30, 2, '#9aa0b5'); }
    if (p.treno) { treno(150, chao, t); seg({ x: 182, y: chao - 6 }, { x: 214, y: chao - 18 }, 1, '#c9ced9'); }
    astronauta(p.treno ? 222 : 200, chao, t, { quem: 'voce', anda: !p.parado, esc: 1.15 });
    astronauta(p.treno ? 252 : 236, chao, t, { quem: 'vinny', anda: !p.parado, esc: 1.15, fase: 1.3 });
    vento(t, 20, 0.3);
  },
  dupla(t, k, p, kf, c) {
    // plano médio: os dois capacetes frente a frente (você à esquerda)
    const noite = !!p.noite;
    if (p.caverna) { tunel(t, { acende: 0.55, vx: 240, vy: 92 }); A(0.45, () => R(0, 0, PW, PH, '#04030a')); }
    else { ceu(noite, 0.1, t); dunas(PH * 0.62, t, noite ? [COR.duna2, COR.duna] : ['#8a5a3a', '#6e4430']); }
    const pula = p.riso ? Math.abs(Math.sin(t * 9)) * 3 : 0, pulaVc = p.risoVoce || p.sorri ? Math.abs(Math.sin(t * 9)) * 3 : 0;
    if (p.deitado) { g.save(); g.translate(0, 34); }
    capacete(150, 150 - pulaVc, 2.1, PESSOA.voce.faixa, 1, t, { respira: true });
    capacete(330, 150 - pula, 2.1, PESSOA.vinny.faixa, -1, t + 1.3, { respira: true });
    if (p.trinca) trincaFita(313, 154 - pula, 1.0, t, { bolsa: p.fita2 });
    if (p.trincaVoce) trincaFita(167, 154 - pulaVc, 1.0, t, { bolsa: true });
    if (p.geloVinny) { const k2 = clamp((t - (p._t0 ?? 0)) * 0.2 + kf); for (let i = 0; i < 70; i++) { if (hash(i, 181) > k2) continue; const a = hash(i, 182) * Math.PI * 2, r = Math.sqrt(hash(i, 183)) * 15; A(0.5 + 0.4 * hash(i, 184), () => R(318 + Math.cos(a) * r, 152 - pula + Math.sin(a) * r * 1.15, 2, 2, '#e8f8ff')); } }
    if (p.caverna) { brilho(182, 112 - pulaVc, 12, '#fff4c2', 0.7); brilho(298, 112 - pula, 12, '#fff4c2', 0.7); }
    if (p.geloVoce) { const k2 = clamp(0.25 + kf * 0.6); for (let i = 0; i < 70; i++) { if (hash(i, 185) > k2) continue; const a = hash(i, 186) * Math.PI * 2, r = 9 + Math.sqrt(hash(i, 187)) * 7; A(0.5 + 0.4 * hash(i, 188), () => R(167 + Math.cos(a) * r, 154 - pulaVc + Math.sin(a) * r * 1.15, 2, 2, '#e8f8ff')); } }
    if (p.bolsaVoce) { R(160, 162 - pulaVc, 14, 10, '#ff8a3d'); R(160, 162 - pulaVc, 14, 1.2, '#ffc27a'); brilho(167, 167 - pulaVc, 16, '#ff8a3d', 0.35 + 0.15 * Math.sin(t * 3)); }
    if (p.olhar) feixe(300, 114 - pula, Math.PI + 0.1, 150, 0.12, 0.2);
    if (p.mede) { const on = onda7(t); brilho(432, 104, 12, '#38e0bd', 0.2 + 0.8 * on); R(392, 92, 16, 20, '#c9ced9'); R(397, 80, 6, 13, '#e4e6f0'); seg({ x: 330, y: 160 }, { x: 396, y: 108 }, 6, '#d8dbe6'); }
    if (p.noite && LT.parte >= 6) { const on = onda7(t); brilho(150 + 2.1 * 6, 150 - pulaVc - 8, 10, '#38e0bd', on * 0.7); brilho(330 - 2.1 * 6, 150 - pula - 8, 10, '#38e0bd', on * 0.7); }
    if (p.deitado) g.restore();
    if (noite) A(0.45, () => R(0, 0, PW, PH, '#05040a'));
    if (p.apresenta) {   // quem é quem: VOCÊ (VinnY) à esquerda, o Batata à direita
      const a = clamp((t - c.inicio - 0.2) / 0.5), b = clamp((t - c.inicio - 1.6) / 0.5);
      A(a, () => { g.strokeStyle = PESSOA.voce.faixa; g.lineWidth = 2; g.beginPath(); g.ellipse(150, 168, 66, 84, 0, 0, Math.PI * 2); g.stroke(); });
      if (a > 0.3) rotulo('VOCÊ · ' + (LT.parte % 2 ? 'BATATA' : 'VINNY'), 150, 84, PESSOA.voce.faixa, 26);
      if (b > 0.3) rotulo(LT.parte % 2 ? 'VINNY' : 'BATATA', 330, 84, PESSOA.vinny.faixa, 22);
    }
  },
  recarga(t, k, p, kf) {
    // a mangueira do cilindro no traje; os dois medidores (você e o parceiro)
    R(0, 0, PW, PH, '#2a1a14'); dunas(PH * 0.5, t, ['#5a3826', '#4a2c1c']);
    R(60, 90, 30, 110, '#e4e6f0'); R(60, 90, 30, 8, '#ffffff'); R(66, 78, 18, 14, '#6b6f86'); R(60, 150, 30, 12, COR.ciano);
    g.strokeStyle = '#1b1530'; g.lineWidth = 4; g.beginPath(); g.moveTo(84, 82); g.bezierCurveTo(160, 20, 200, 170, 250, 120); g.stroke();
    const flui = (t * 60) % 200; for (let i = 0; i < 4; i++) A(0.8, () => R(100 + ((flui + i * 50) % 150), 70 + Math.sin(((flui + i * 50) % 150) / 30) * 30, 3, 3, '#8fe6ff'));
    const barra = (x, rot, de, ate, cor) => {
      const v = lerp(de, ate, saida(kf)); painel(x, 60, 60, 150, '#07060f');
      R(x + 8, 60 + 142 - 134 * v / 100, 44, 134 * v / 100, v < 15 ? COR.alerta : cor);
      rotulo(rot, x + 30, 228, '#c9ced9', 16); rotulo(Math.round(v) + '%', x + 30, 44, v < 15 ? COR.alerta : '#ffffff', 22);
    };
    if (p.inverso) { barra(280, 'VOCÊ', 38, 9, PESSOA.voce.faixa); barra(380, 'PARCEIRO', 11, 60, PESSOA.vinny.faixa); }
    else if (p.ambos) { barra(280, 'VOCÊ', p.de, p.ate, PESSOA.voce.faixa); barra(380, 'PARCEIRO', p.de, p.ate, PESSOA.vinny.faixa); }
    else { barra(280, 'VOCÊ', p.voce ?? 38, p.voce ?? 38, PESSOA.voce.faixa); barra(380, 'PARCEIRO', p.de ?? 11, p.ate ?? 40, PESSOA.vinny.faixa); }
  },
  baliza(t, k, p, kf) {
    ceu(false, 0.1, t); dunas(PH * 0.58, t, ['#8a5a3a', '#6e4430']);
    const chao = PH * 0.82; R(0, chao, PW, PH - chao, '#7a4a30');
    barracaFora(170, chao, t);
    const crava = p.liga ? 1 : saida(kf * 1.5), bx = 260, topo = chao - 40 * crava;
    seg({ x: bx, y: chao + 4 }, { x: bx, y: topo }, 2, '#9aa0b5');
    astronauta(bx + 22, chao, t, { quem: 'voce', dir: -1, braco: { x: bx + 2, y: topo + 6 } });
    if (p.liga) { const on = Math.floor(t / 1) % 2 === 0; circ(bx, topo - 3, 4, on ? '#ffe58a' : '#6b5a2a'); if (on) A(0.35, () => circ(bx, topo - 3, 26, '#ffe58a')); rotulo('1 PISCADA A CADA 2 s', bx, topo - 36, COR.ouro, 18); }
  },
  treno(t, k, p, kf) {
    // de cima: o piso da barraca virando trenó
    R(0, 0, PW, PH, '#7a4a30'); for (let i = 0; i < 60; i++) R(hash(i, 61) * PW, hash(i, 62) * PH, 3, 2, '#6e4028');
    const f = p.fase || 0;
    R(130, 80, 220, 120, '#c9ced9'); R(130, 80, 220, 4, '#e4e6f0'); for (let x = 140; x < 350; x += 20) R(x, 84, 1, 116, '#aeb3c4');
    if (f >= 1) { g.strokeStyle = '#ffc83d'; g.lineWidth = 2; g.beginPath(); g.moveTo(350, 140); for (let i = 0; i < 40; i++) g.lineTo(350 + i * 3 * saida(f > 1 ? 1 : kf), 140 + Math.sin(i * 0.8) * 6); g.stroke(); rotulo('CABO · 30 M', 410, 116, COR.ouro, 16); }
    if (f >= 2) {
      const ap = f > 2 ? 1 : kf;
      [['cil', 160, 110], ['cil', 190, 110], ['agua', 230, 112], ['racao', 270, 118], ['vaso', 310, 120]].forEach(([q, x, y], i) => {
        if (ap * 6 < i) return;
        if (q === 'cil') { R(x - 9, y - 22, 18, 52, '#e4e6f0'); R(x - 9, y + 10, 18, 6, COR.ciano); }
        else if (q === 'agua') { R(x - 9, y - 18, 18, 40, '#2c6fb8'); }
        else if (q === 'racao') { R(x - 11, y - 12, 22, 28, '#8a6a42'); }
        else { R(x - 10, y, 20, 16, '#8a4a2a'); A(0.4, () => circ(x, y, 12, '#bff8ff')); R(x - 1, y - 8, 2, 8, COR.ok); }
      });
      if (ap > 0.8) for (let i = 0; i < 3; i++) R(140, 100 + i * 30, 200, 3, '#9aa0b5');
    }
    rotulo(f >= 2 ? 'TRENÓ · 2 CILINDROS · ÁGUA · RAÇÕES · SEMENTE' : 'PISO DA BARRACA', 240, 228, COR.ouro, 16);
  },
  medida(t, k, p, kf) {
    // close no chão: as marcas, a trena e os furos
    R(0, 0, PW, PH, '#7a4a30'); for (let i = 0; i < 90; i++) R(hash(i, 63) * PW, hash(i, 64) * PH, 3, 2, '#6e4028');
    for (let x = 0; x < PW; x += 3) { const q = (x % 120) / 120, dy = q < 0.5 ? q * 2 : 2 - q * 2; R(x, 110 + dy * 40, 3, 4, '#3a1c12'); R(x, 150 + dy * 40, 3, 4, '#3a1c12'); }
    if (p.regua) { R(40, 214, 400 * saida(kf * 1.5), 8, '#ffc83d'); for (let x = 40; x < 40 + 400 * saida(kf * 1.5); x += 20) R(x, 214, 1, 8, '#6b4a2e'); rotulo(p.regua, 240, 246, COR.ouro, 26); }
    if (p.zigue) { for (const x of [60, 180, 300, 420]) { A(0.5 + 0.5 * Math.sin(t * 4), () => R(x - 1, 96, 2, 110, COR.ok)); } rotulo('VIRA A CADA 7 M', 240, 60, COR.ok, 22); }
    if (p.furos) for (const [x, i] of [[120, 0], [240, 1], [360, 2]]) {
      const ap = clamp(kf * 3 - i); if (ap <= 0) continue;
      A(ap, () => { circ(x, 86, 9, '#5a3420'); circ(x, 86, 6, '#120806'); });
    }
    if (p.furos && kf > 0.5) rotulo('FUROS · 1 A CADA 7 M', 240, 40, COR.alerta, 20);
  },
  redemoinho(t, k, p, kf) {
    ceu(false, 0.15, t); dunas(PH * 0.62, t, ['#8a5a3a', '#6e4430'], 60);
    const chao = PH * 0.8; R(0, chao, PW, PH - chao, '#7a4a30');
    const x = lerp(60, 420, k);
    for (let i = 0; i < 4; i++) A(0.7, () => R(0, chao + 4 + i * 2, x, 2, '#4a2a18'));   // o rastro escuro que ele deixa
    for (let y = chao; y > 20; y -= 4) { const w = 6 + (chao - y) * 0.18, ox = Math.sin(y * 0.05 + t * 6) * (chao - y) * 0.04; A(0.55, () => R(x + ox - w / 2, y, w, 4, (y / 4) % 2 ? '#b98a62' : '#9a7a5a')); }
    rotulo(p.grande ? 'RASTROS VISTOS DA ÓRBITA' : 'REDEMOINHO DE POEIRA', 240, 40, COR.ouro, 22);
  },
  embacado(t, k, p, kf) {
    // de dentro do capacete: o mundo lá fora sumindo no vapor
    if (p.gelo !== undefined) {   // Parte 6: de noite, o gelo cresce da borda do visor para o meio; lá fora, a luz do norte
      ceu(true, 0.04, t); dunas(PH * 0.62, t, [COR.duna2, COR.duna], t * 6); R(0, PH * 0.8, PW, PH, '#2e1c18');
      const on = onda7(t); brilho(300, PH * 0.62 - 4, 16, '#38e0bd', 0.2 + on * 0.8);
      if (p.luva) { const lx = lerp(60, 420, (Math.sin(t * 2.2) + 1) / 2); A(0.85, () => { g.fillStyle = '#9aa0b5'; g.beginPath(); g.ellipse(lx, 150, 70, 46, -0.3, 0, Math.PI * 2); g.fill(); }); }
      const nv = clamp(p.gelo + kf * 0.08), buraco = p.furo ? 40 : 0;
      for (let i = 0; i < 1100; i++) {
        const a = hash(i, 211) * Math.PI * 2, r = Math.sqrt(hash(i, 212));
        if (r < 1 - nv * 1.02) continue;
        const x = 240 + Math.cos(a) * 228 * r, y = 140 + Math.sin(a) * 128 * r;
        if (buraco && Math.hypot(x - 240, (y - 140) * 1.4) < buraco) continue;
        A(0.32, () => circ(x, y, 6 + hash(i, 213) * 6, '#dfe9f2'));
        if (hash(i, 214) > 0.85) { seg({ x: x - 3, y }, { x: x + 3, y }, 1, '#ffffff'); seg({ x, y: y - 3 }, { x, y: y + 3 }, 1, '#ffffff'); }
      }
      if (nv >= 0.98 && !buraco) A(0.75, () => R(0, 0, PW, PH, '#e6eef5'));
      if (buraco) { g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.ellipse(240, 140, buraco, buraco / 1.4, 0, 0, Math.PI * 2); g.stroke(); brilho(240, 140 + buraco / 1.4 + 6, 26, '#ff8a3d', 0.45); R(226, 140 + buraco / 1.4 + 2, 28, 10, '#ff8a3d'); }
      g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 225, 125, 0, 0, Math.PI * 2); g.fill('evenodd');
      return;
    }
    if (p.trinca) { R(0, 0, PW, PH, '#05040a'); for (let i = 0; i < 10; i++) A(0.4 + 0.4 * Math.max(0, Math.sin(t * 0.9 + i)), () => R(60 + hash(i, 79) * 360, 20 + hash(i, 80) * 120, 3, 12, '#5ef2d0')); }
    else { ceu(false, 0.05, t); dunas(PH * 0.55, t, ['#8a5a3a', '#6e4430']); R(0, PH * 0.8, PW, PH, '#7a4a30'); }
    const n = clamp((p.nivel ?? 0.4) + kf * 0.4);
    for (let i = 0; i < 70; i++) { const r = 10 + hash(i, 65) * 40; A(n * 0.35, () => circ(hash(i, 66) * PW, PH - hash(i, 67) * PH * n * 1.2, r, '#e6ecf2')); }
    if (p.nivel >= 1) for (let i = 0; i < 40; i++) { const x = hash(i, 68) * PW, y = hash(i, 69) * PH; seg({ x, y }, { x: x + 6, y: y + 6 }, 1, '#ffffff'); seg({ x: x + 6, y }, { x, y: y + 6 }, 1, '#ffffff'); }
    g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 225, 125, 0, 0, Math.PI * 2); g.fill('evenodd');
    if (p.nivel >= 1) rotulo('À NOITE, CONGELA', 240, 40, '#bff8ff', 22);
    if (p.trinca) {   // a trinca no visor (de dentro) e, se tiver, as voltas de fita prateada por cima
      const pts = [[300, 40], [280, 70], [296, 92], [262, 128], [274, 150]];
      for (let i = 1; i < pts.length; i++) seg({ x: pts[i - 1][0], y: pts[i - 1][1] }, { x: pts[i][0], y: pts[i][1] }, 1.5, '#eef0f8');
      seg({ x: 280, y: 70 }, { x: 318, y: 84 }, 1, '#c9ced9'); seg({ x: 262, y: 128 }, { x: 236, y: 136 }, 1, '#c9ced9');
      const voltas = Math.min(3, p.fita ? Math.floor(kf * 4.2) : 0);
      for (let v = 0; v < voltas; v++) A(0.85, () => { g.save(); g.translate(282, 96); g.rotate(-0.5 + v * 0.35); R(-60, -6 + v * 4, 120, 10, '#aeb4c4'); R(-60, -6 + v * 4, 120, 2, '#e4e6f0'); g.restore(); });
      if (!p.fita) for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; A(1 - q, () => R(282 + q * 30, 96 - q * 20, 2, 2, '#ffffff')); }
    }
  },
  crista(t, k, p, kf) {
    // a encosta de uma duna alta: subir, o trenó escorrega, o cilindro rola, você desce atrás
    ceu(false, 0.1, t);
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(0, 70); g.lineTo(90, 60); g.lineTo(PW, 250); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    g.fillStyle = '#6e4430'; g.beginPath(); g.moveTo(90, 60); g.lineTo(PW, 250); g.lineTo(PW, 262); g.lineTo(90, 72); g.fill();
    const y = (x) => 60 + (x - 90) * (190 / 390);
    R(420, 238, 26, 14, '#4a3a34'); R(424, 236, 18, 4, '#5a4a44');   // a pedra lá embaixo
    const f = p.fase || 'sobe';
    if (f === 'sobe') { astronauta(60, 68, t, { quem: 'voce', anda: true }); astronauta(30, 72, t, { quem: 'vinny', anda: true }); treno(110, y(110) + 2, t); }
    if (f === 'escorrega') { const tx = lerp(110, 170, saida(kf)); astronauta(60, 68, t, { quem: 'voce', dir: 1, braco: { x: 70, y: 56 } }); seg({ x: 70, y: 56 }, { x: tx - 28, y: y(tx) - 6 }, 1, kf > 0.6 ? COR.alerta : '#c9ced9'); treno(tx, y(tx) + 2, t); astronauta(30, 72, t, { quem: 'vinny' }); }
    if (f === 'rola' || f === 'desce' || f === 'parou') {
      const cx = f === 'parou' ? 412 : lerp(170, 405, f === 'rola' ? saida(kf) : 1), ang = (f === 'parou' ? 0 : t * 12);
      g.save(); g.translate(cx, y(cx) - 6); g.rotate(ang); R(-9, -5, 18, 10, '#e4e6f0'); R(5, -5, 4, 10, COR.ciano); g.restore();
      treno(170, y(170) + 2, t, { semUm: true });
      if (f === 'rola') { astronauta(60, 68, t, { quem: 'voce' }); astronauta(30, 72, t, { quem: 'vinny' }); }
      else { const ax = f === 'parou' ? 392 : lerp(90, 380, saida(kf)); g.save(); g.translate(ax, y(ax)); g.rotate(0.45); astronauta(0, 0, t, { quem: 'voce', dir: 1, braco: f === 'parou' ? { x: 16, y: -14 } : null }); g.restore();
        for (let i = 0; i < 10; i++) { const q = (t * 1.5 + i / 10) % 1; A(0.6 * (1 - q), () => R(ax - q * 40, y(ax - q * 40) - 4 - q * 8, 3, 3, '#c98a5e')); }
        astronauta(30, 72, t, { quem: 'vinny' }); }
    }
  },
  porDoSol(t, k, p, kf) {
    // o pôr do sol azul: céu escuro cor de ferrugem, halo azul em volta do sol baixo
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#1a1220'); gr.addColorStop(0.6, '#5a3a2e'); gr.addColorStop(1, '#3a2418');
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    const sy = lerp(150, 175, k);
    const halo = g.createRadialGradient(240, sy, 4, 240, sy, 120); halo.addColorStop(0, 'rgba(170,215,255,0.95)'); halo.addColorStop(0.3, 'rgba(90,150,220,0.45)'); halo.addColorStop(1, 'rgba(60,90,160,0)');
    g.fillStyle = halo; g.fillRect(0, 0, PW, PH); circ(240, sy, 5, '#f4fbff');
    g.fillStyle = '#1a0f0c'; g.beginPath(); g.moveTo(0, 190); g.quadraticCurveTo(240, 165, PW, 195); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    astronauta(200, 178, t, { quem: 'voce', esc: 1.1 }); astronauta(228, 178, t, { quem: 'vinny', esc: 1.1 }); treno(160, 182, t);
    if (p.fato) rotulo('PÔR DO SOL EM MARTE: AZUL', 240, 44, '#bfe3ff', 22);
  },
  noite(t, k, p, kf) {
    R(0, 0, PW, PH, '#05040c');
    for (let i = 0; i < 160; i++) R(hash(i, 91) * PW, hash(i, 92) * PH * 0.7, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
    if (p.fobos) { const fx = lerp(40, 440, (t * 0.02) % 1); g.fillStyle = '#c9b8a8'; g.beginPath(); g.ellipse(fx, 60, 6, 4, 0.3, 0, Math.PI * 2); g.fill(); circ(fx - 2, 59, 1.5, '#8a7a6a'); rotulo('FOBOS', fx, 84, '#c9ced9', 14); }
    g.fillStyle = '#140c0c'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(240, 186, PW, 205); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    treno(240, 214, t, { carga: false });
    astronauta(226, 210, t, { quem: 'voce', dir: -1, esc: 1.2 }); astronauta(254, 210, t, { quem: 'vinny', dir: 1, esc: 1.2 });
    for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; A((1 - q) * 0.4, () => R(214 - q * 10, 180 - q * 16, 2, 2, '#ffffff')); A((1 - q) * 0.4, () => R(266 + q * 10, 180 - q * 16, 2, 2, '#ffffff')); }
    if (p.vibra && Math.floor(t * 8) % 2) A(0.25, () => R(0, 0, PW, PH, '#ffc83d'));
  },
  escotilha(t, k, p, kf, c) {
    // as marcas acabam numa escotilha redonda meio enterrada, com 4·1·7 pintado
    const f = p.fase || 've';
    R(0, 0, PW, PH, f === 've' ? '#3a2418' : '#5a3826');
    if (f === 've') {
      ceu(true, 0.1, t); dunas(PH * 0.55, t);
      R(0, PH * 0.78, PW, PH, '#4a2c1c'); marcasZig(0, 300, PH * 0.82, t, '#1a0e0a');
      g.fillStyle = '#6b6f86'; g.beginPath(); g.ellipse(340, PH * 0.84, 34, 9, 0, 0, Math.PI * 2); g.fill(); R(310, PH * 0.84, 60, 3, '#3a3352');
      return;
    }
    for (let i = 0; i < 60; i++) R(hash(i, 95) * PW, hash(i, 96) * PH, 3, 2, '#4a2c1c');
    const r = f === 'visor' ? 150 : 110;
    circ(240, 150, r + 8, '#3a3352'); circ(240, 150, r, '#6b6f86'); circ(240, 150, r - 14, '#5a5e74');
    for (let a = 0; a < 12; a++) circ(240 + Math.cos(a / 12 * Math.PI * 2) * (r - 6), 150 + Math.sin(a / 12 * Math.PI * 2) * (r - 6), 3, '#9aa0b5');
    g.fillStyle = '#7a4a30'; g.beginPath(); g.moveTo(0, 190); g.quadraticCurveTo(240, 220, PW, 180); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();   // areia cobrindo a metade
    rotulo('4 · 1 · 7', 240, 130, '#c9a24a', f === 'visor' ? 60 : 48);
    if (f === 'visor') { g.fillStyle = 'rgba(30,36,64,0.55)'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 200, 110, 0, 0, Math.PI * 2); g.fill('evenodd'); }
    if (p.tic) { const q = ((t - c.inicio) % 1.6) / 1.6; A(1 - q, () => { g.strokeStyle = '#ffc83d'; g.lineWidth = 2; g.beginPath(); g.arc(240, 150, 20 + q * 140, 0, Math.PI * 2); g.stroke(); }); }
  },
  luzes(t, k, p, kf) {
    // olhando para o sul, de noite: uma luz piscando no horizonte, igual à baliza... e vindo
    R(0, 0, PW, PH, '#05040c'); for (let i = 0; i < 120; i++) R(hash(i, 97) * PW, hash(i, 98) * PH * 0.55, 1, 1, '#8a8aa0');
    g.fillStyle = '#120a0a'; g.beginPath(); g.moveTo(0, 168); g.quadraticCurveTo(240, 160, PW, 170); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    const f = p.fase || 1, vem = f >= 3 ? kf : 0, lx = 250 - vem * 6, ly = 163 + vem * 3, on = Math.floor(t / 1) % 2 === 0;
    if (on) { circ(lx, ly, 1.5 + vem, '#ffe58a'); A(0.35, () => circ(lx, ly, 7 + vem * 3, '#ffe58a')); }
    if (f >= 2 && !p.mudo) rotulo(f >= 3 ? 'VINDO PARA CÁ' : 'IGUAL À SUA BALIZA', lx, ly - 30, COR.ouro, 18);
    g.fillStyle = '#05040a'; R(90, 200, 36, 70, '#0a0810'); circ(108, 192, 16, '#0a0810'); R(360, 205, 34, 65, '#0a0810'); circ(377, 196, 15, '#0a0810');   // vocês dois de costas, em silhueta
    A(0.25, () => { circ(108, 192, 10, '#2a3050'); circ(377, 196, 9, '#2a3050'); });
  },
  // ------------------------------------------------ Parte 3: debaixo da escotilha (o ambiente que não é de Marte)
  // (versão refinada: túnel em perspectiva, colonos articulados com lanterna, câmara entalhada do anel)
  abrindo(t, k, p, kf, c) {
    // de cima: a escotilha na areia, à noite, e os braços dos dois trajes girando a trava
    R(0, 0, PW, PH, '#24160f');
    for (let i = 0; i < 26; i++) { const y = i * 11 + Math.sin(i * 1.7) * 3; A(0.35, () => { g.strokeStyle = '#3a2418'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= PW; x += 12) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 3); g.stroke(); }); }
    for (let i = 0; i < 90; i++) R(hash(i, 95) * PW, hash(i, 96) * PH, 2, 1, i % 3 ? '#3a2418' : '#4a2c1c');
    const cx = 240, cy = 140, gira = p.gira ? suave(clamp(kf * 1.3)) * 1.25 : 0, aberta = !!p.aberta;
    // sombra e aro
    A(0.5, () => { g.fillStyle = '#0a0605'; g.beginPath(); g.ellipse(cx + 6, cy + 8, 122, 118, 0, 0, Math.PI * 2); g.fill(); });
    circ(cx, cy, 120, '#2a2438'); circ(cx, cy, 114, '#5a5e74'); circ(cx, cy, 108, '#3a3352');
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; circ(cx + Math.cos(an) * 111, cy + Math.sin(an) * 111, 2.5, '#9aa0b5'); R(cx + Math.cos(an) * 111 - 1, cy + Math.sin(an) * 111 - 1, 1, 1, '#eef0f8'); }
    if (aberta) {
      // o buraco: escuro fundo, e lá embaixo um brilho verde que não devia existir
      circ(cx, cy, 104, '#020104');
      for (let r = 100; r > 10; r -= 12) A(0.5, () => { g.strokeStyle = '#0c0a14'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); });
      for (let r = 98; r > 30; r -= 22) for (let j = 0; j < 4; j++) R(cx - 34 + j * 2, cy - r * 0.2, 1, 1, '#2a2438');
      brilho(cx, cy, 70, '#38e0bd', 0.22 + 0.12 * onda7(t, c.plano_ini));
      for (let i = 0; i < 6; i++) { const an = i * 1.05 + 0.3; A(0.35 + 0.4 * onda7(t, c.plano_ini), () => seg({ x: cx + Math.cos(an) * 24, y: cy + Math.sin(an) * 24 }, { x: cx + Math.cos(an) * 60, y: cy + Math.sin(an) * 60 }, 1, '#38e0bd')); }
    } else {
      circ(cx, cy, 104, '#5a5e74');
      for (let r = 100; r > 8; r -= 6) A(0.18, () => { g.strokeStyle = r % 12 ? '#6b6f86' : '#4a4e64'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); });
      A(0.4, () => { g.fillStyle = '#7a4a30'; g.beginPath(); g.ellipse(cx - 40, cy + 62, 60, 26, -0.3, 0, Math.PI * 2); g.fill(); });   // areia por cima
      rotulo('4 · 1 · 7', cx, cy - 52, '#c9a24a', 34);
      // a barra da trava (gira) e os dois braços segurando as pontas
      const ponta = (s) => ({ x: cx + Math.cos(gira) * 78 * s, y: cy + Math.sin(gira) * 78 * s });
      const a1 = ponta(-1), a2 = ponta(1);
      seg(a1, a2, 12, '#2a2438'); seg(a1, a2, 8, '#6b6f86'); seg({ x: a1.x, y: a1.y - 2 }, { x: a2.x, y: a2.y - 2 }, 2, '#9aa0b5');
      circ(cx, cy, 14, '#3a3352'); circ(cx, cy, 9, '#9aa0b5'); circ(cx - 2, cy - 2, 3, '#eef0f8');
      const treme = p.gira ? Math.sin(t * 40) * 0.8 : 0;
      for (const [mao, ombro, cor] of [[a1, { x: 90, y: PH + 30 }, PESSOA.voce.faixa], [a2, { x: 390, y: PH + 30 }, PESSOA.vinny.faixa]]) {
        const cot = { x: (mao.x + ombro.x) / 2 + (ombro.x < cx ? -22 : 22), y: (mao.y + ombro.y) / 2 + 20 };
        seg(ombro, cot, 26, '#9aa0b5'); seg(ombro, cot, 22, '#e4e6f0'); seg(cot, mao, 20, '#9aa0b5'); seg(cot, mao, 16, '#eef0f8');
        const pu = { x: lerp(cot.x, mao.x, 0.78), y: lerp(cot.y, mao.y, 0.78) }; seg({ x: pu.x - 2, y: pu.y - 6 }, { x: pu.x + 2, y: pu.y + 6 }, 5, cor);
        circ(mao.x + treme, mao.y, 11, '#6b6f86'); circ(mao.x + treme, mao.y - 1, 9, '#c9ced9'); R(mao.x - 6 + treme, mao.y - 8, 12, 3, '#9aa0b5');
      }
    }
    if (p.chia) for (let i = 0; i < 44; i++) {   // o bafo saindo: sobe e cresce na direção da câmera
      const q = (t * 0.55 + hash(i, 63)) % 1, an = hash(i, 64) * Math.PI * 2, d = q * 140;
      A((1 - q) * 0.55, () => circ(cx + Math.cos(an) * d, cy + Math.sin(an) * d * 0.8 - q * 30, 1 + q * 5, '#d8cbbf'));
    }
    A(0.32, () => R(0, 0, PW, PH, '#0a1030'));   // noite
    brilho(cx - 20, cy - 10, 160, '#fff4c2', 0.22);   // as lanternas dos capacetes em cima da tampa
  },
  descida(t, k, p, kf, c) {
    // o poço por dentro: pedra que passa para cima enquanto você desce, a escada e você subindo de costas para a gente
    const dt = t - c.plano_ini, desce = dt * (p.cai ? 150 : 15);
    R(0, 0, PW, PH, '#0a0810');
    const lin = 18, base = Math.floor(desce / lin);
    for (let j = -1; j < PH / lin + 2; j++) {
      const r = base + j, y = j * lin - (desce % lin);
      let x = -hash(r, 1) * 30;
      while (x < PW) { const w = 24 + hash(r, Math.floor(x)) * 40, sh = 14 + Math.floor(hash(r, x * 0.3) * 4); R(x + 1, y + 1, w - 2, lin - 2, `rgb(${sh + 6},${sh},${sh + 12})`); A(0.4, () => R(x + 1, y + 1, w - 2, 1, '#2a2438')); x += w; }
      if (p.veios && hash(r, 7) > 0.55) {   // fissura com veio que acende a cada 7 s
        const vx = 40 + hash(r, 8) * 400, on = 0.25 + 0.75 * onda7(t, c.plano_ini + hash(r, 9) * 0.6);
        A(on, () => { seg({ x: vx, y }, { x: vx + (hash(r, 10) - 0.5) * 20, y: y + lin }, 1.5, '#38e0bd'); }); brilho(vx, y + lin / 2, 14, '#38e0bd', on * 0.5);
      }
    }
    // sombra nas bordas (o poço é estreito)
    const sb = g.createLinearGradient(0, 0, PW, 0); sb.addColorStop(0, 'rgba(0,0,0,0.85)'); sb.addColorStop(0.3, 'rgba(0,0,0,0.1)'); sb.addColorStop(0.7, 'rgba(0,0,0,0.1)'); sb.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = sb; g.fillRect(0, 0, PW, PH);
    // escada
    R(206, 0, 5, PH, '#3a3352'); R(207, 0, 2, PH, '#6b6f86'); R(270, 0, 5, PH, '#3a3352'); R(271, 0, 2, PH, '#6b6f86');
    for (let y = -(desce % 26); y < PH + 26; y += 26) { R(206, y, 69, 4, '#4a4e64'); R(206, y, 69, 1, '#9aa0b5'); }
    if (p.cima) { brilho(240, -30, 90, '#8fa6ff', 0.35); A(0.8, () => { g.fillStyle = '#0a0a1a'; g.beginPath(); g.ellipse(240, -6, 60, 24, 0, 0, Math.PI * 2); g.fill(); }); for (let i = 0; i < 12; i++) R(200 + hash(i, 5) * 80, hash(i, 6) * 14, 1, 1, '#c9ced9'); }
    // você na escada (de costas, subindo para baixo); na queda, girando
    g.save();
    if (p.cai) { g.translate(240, 160); g.rotate(Math.sin(dt * 7) * 0.5 + dt * 2); g.translate(-240, -160); }
    const L = colono(240, 228, t, { quem: 'voce', esc: 2.5, pose: p.cai ? 'cai' : 'sobe', costas: true, fase: dt });
    g.restore();
    feixe(L.lamp.x, L.lamp.y, Math.PI / 2 + 0.25, 190, 0.32, 0.3);
    if (p.cai) for (let i = 0; i < 30; i++) A(0.4, () => R(hash(i, 50) * PW, ((hash(i, 51) * PH - t * 900) % PH + PH) % PH, 1, 26, '#c9ced9'));
    if (p.conta) rotulo(String(p.conta), 240, 40, COR.ouro, 30);
  },
  tubo(t, k, p, kf, c) {
    // o tubo de lava em perspectiva, com os dois em primeiro plano iluminando o fundo
    const ac = p.apaga ? 0.03 : p.acende ? clamp(kf * 1.5) : 1;
    const V = tunel(t, { acende: ac, t0: c.plano_ini, avanco: (t - c.plano_ini) * 0.06, vx: 300, vy: 112 });
    if (p.escala) {
      const s = V.sc(1.2), y0 = V.vy + 95 * s, topo = y0 - 210 * s - 14 * s, x = V.vx - 150 * s;
      for (let y = y0; y > topo; y -= 6) R(x, y - 3, 2, 3, COR.ouro);
      R(x - 4, topo, 10, 2, COR.ouro); R(x - 4, y0 - 2, 10, 2, COR.ouro); rotulo('80 m', x + 34, (y0 + topo) / 2, COR.ouro, 20);
    }
    if (p.gente !== false) {
      const anda = !p.apaga && !p.parado, dx = anda ? ((t - c.plano_ini) * 3) % 30 : 0;
      for (const [x, quem, f] of [[96 + dx, 'voce', 0], [138 + dx, 'vinny', 1.7]]) {
        const C = colono(x, 252, t, { quem, esc: 1.9, pose: anda ? 'anda' : 'parado', fase: f, olha: p.olha });
        const ang = Math.atan2(V.vy + 20 - C.lamp.y, V.vx - C.lamp.x) + Math.sin(t * 0.7 + f) * 0.08;
        feixe(C.lamp.x, C.lamp.y, ang, 260, 0.16, p.apaga ? 0.42 : 0.26);
      }
    }
    if (p.gelo) geloTubo(V, t);
    if (p.fios) fiosNaFrente(V, t, c.plano_ini);
    pedrasFrente(t);
  },
  jardim(t, k, p, kf, c) {
    // os fios: três camadas (fundo, meio, frente desfocada), pulso de luz subindo a cada 7 s, pontas que viram para a lanterna
    const V = tunel(t, { acende: 0.35, t0: c.plano_ini, vx: 240, vy: 96, avanco: 0 });
    const dt = t - c.plano_ini, vira = p.vira ? clamp(kf * 1.8) : 0;
    const angLuz = p.luz ? -0.32 + Math.sin(t * 0.8) * 0.4 : -0.2, lx = 60 + Math.cos(angLuz) * 300;
    const camada = (n, sem, y0, esc, alfa, larg) => {
      for (let i = 0; i < n; i++) {
        const x0 = hash(i, sem) * PW, h = (50 + hash(i, sem + 1) * 90) * esc, cor = i % 3 ? '#38e0bd' : '#a77dff';
        const curva = vira * clamp((lx - x0) / 260, -1, 1) * h * 0.35;
        let a = { x: x0, y: y0 + hash(i, sem + 2) * 8 * esc };
        const q = ((dt - hash(i, sem + 3) * 0.8) % 7 + 7) % 7 / 1.6;   // o pulso sobe do pé até a ponta
        for (let s = 1; s <= 10; s++) {
          const u = s / 10, b = { x: x0 + Math.sin(t * 0.9 + i + u * 3) * 5 * u * esc + curva * u * u, y: a.y - h / 10 };
          const luzN = Math.exp(-Math.pow((q - u) * 5, 2));
          A(alfa * (0.35 + 0.65 * luzN), () => seg(a, b, larg * (1.2 - u * 0.6), cor));
          if (s % 3 === 0) brilho(b.x, b.y, 5 * esc, cor, alfa * luzN * 0.8);
          a = b;
        }
        brilho(a.x, a.y, 9 * esc, cor, alfa * (0.4 + 0.6 * Math.exp(-Math.pow((q - 1) * 4, 2))));
        A(alfa, () => { circ(a.x, a.y, 2.2 * esc, '#e6fff9'); });
      }
    };
    camada(34, 81, 206, 0.55, 0.55, 1.2);
    R(0, 222, PW, PH, '#07050d');
    for (let i = 0; i < 30; i++) {   // bolhas saindo das frestas
      const q = (t * 0.18 + hash(i, 84)) % 1, x = 20 + hash(i, 85) * 440 + Math.sin(t * 2 + i) * 3;
      A((1 - q) * 0.6, () => { g.strokeStyle = '#c9fff2'; g.lineWidth = 1; g.beginPath(); g.arc(x, 236 - q * 200, 1.5 + q * 1.5, 0, Math.PI * 2); g.stroke(); });
    }
    camada(22, 91, 240, 0.9, 0.85, 1.6);
    // vocês dois no meio dos fios
    const B = colono(60, 258, t, { quem: 'voce', esc: 1.8, pose: 'parado' });
    feixe(B.lamp.x, B.lamp.y, angLuz, 300, 0.15, 0.3);
    if (p.gente) { const VN = colono(392, 258, t, { quem: 'vinny', esc: 1.8, dir: -1, pose: 'agacha', mao: { x: 356, y: 222 + Math.sin(t * 1.2) * 2 } }); feixe(VN.lamp.x, VN.lamp.y, Math.PI + 0.35, 140, 0.2, 0.22); }
    camada(6, 99, 300, 1.6, 0.35, 4);   // frente, desfocada
    for (let i = 0; i < 40; i++) { const q = (t * 0.04 + hash(i, 86)) % 1; A(0.5, () => R(hash(i, 87) * PW + Math.sin(t + i) * 8, PH - q * PH, 1, 1, '#c9fff2')); }
  },
  sensor(t, k, p, kf, c) {
    // o pulso do traje: a manga, a tela no pulso e os números subindo; no fundo, o brilho do túnel
    R(0, 0, PW, PH, '#04030a'); brilho(380, 60, 200, '#38e0bd', 0.18 + 0.15 * onda7(t, c.plano_ini));
    seg({ x: -20, y: 250 }, { x: PW + 20, y: 196 }, 90, '#c9ced9'); seg({ x: -20, y: 246 }, { x: PW + 20, y: 192 }, 80, '#e4e6f0');
    seg({ x: 40, y: 236 }, { x: 70, y: 233 }, 84, PESSOA.voce.faixa);
    painel(110, 34, 260, 156, '#04120f'); R(110, 34, 260, 14, '#0a2a22');
    for (let i = 0; i < 4; i++) R(118 + i * 9, 39, 5, 4, i === 0 && Math.floor(t * 2) % 2 ? COR.alerta : '#1e5a4a');
    const v = p.v || {}, sobe = clamp(kf * 1.4);
    const linhas = [['PRESSÃO', v.pressao], ['TEMP.', v.temp], ['O2 FORA', v.o2]].filter((l) => l[1]);
    linhas.forEach(([nome, val], i) => {
      const y = 70 + i * 40, [a, b, u] = val, num = lerp(a, b, sobe), dec = Math.abs(b) < 30 && b % 1 ? 1 : 0;
      R(124, y - 10, 232, 30, '#07201a'); R(124, y + 16, 232 * clamp(Math.abs(num) / Math.max(1, Math.abs(b) * 1.2)), 3, '#1e8a6a');
      rotulo(nome, 128, y + 5, '#7fe0c0', 16, 'left');
      rotulo(num.toFixed(dec).replace('.', ',') + ' ' + u, 350, y + 5, b !== a && sobe < 1 && Math.floor(t * 6) % 2 ? '#ffffff' : '#5ef2d0', 18, 'right');
    });
    if (p.alerta && Math.floor(t * 2) % 2) R(110, 30, 260, 4, COR.alerta);
    for (let y = 34; y < 190; y += 3) A(0.06, () => R(110, y, 260, 1, '#ffffff'));
  },
  anel(t, k, p, kf, c) {
    // a câmara entalhada: parede de hexágonos, pilares com sulcos de luz, canais no chão e o anel de três camadas
    const t0 = p.desde != null ? c.inicio : c.plano_ini, dt = t - t0, dir = p.contra ? -1 : 1;
    const passo = Math.floor(dt / 7), q = ((dt % 7) + 7) % 7, tic = p.para ? 0 : Math.exp(-q * 2.2);
    camara(t, { pulso: p.para ? 0 : tic, apagada: !!p.para });
    const cx = 240, cy = 124;
    // nicho escavado em volta do anel
    A(0.9, () => { g.fillStyle = '#050308'; g.beginPath(); g.arc(cx, cy, 118, 0, Math.PI * 2); g.fill(); });
    for (let r = 118; r > 104; r -= 3) A(0.5, () => { g.strokeStyle = r % 2 ? '#1a1424' : '#120e1a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); });
    // camada de fora: pedra com 24 dentes, gira um dente a cada tic
    const giro = p.para ? 0.3 : dir * (passo + saida(clamp(q / 0.35))) * (Math.PI * 2 / 24);
    circ(cx, cy, 100, '#2a2438'); circ(cx, cy, 94, '#3a3248');
    for (let d = 0; d < 24; d++) {
      const a = giro + d / 24 * Math.PI * 2, x = cx + Math.cos(a) * 97, y = cy + Math.sin(a) * 97;
      R(x - 4, y - 4, 8, 8, d % 6 === 0 ? '#38e0bd' : '#4a4058'); R(x - 4, y - 4, 8, 2, '#6a5e7a');
      if (d % 6 === 0) brilho(x, y, 10, '#38e0bd', 0.3 + tic * 0.7);
    }
    // camada do meio: glifos que giram devagar ao contrário
    circ(cx, cy, 86, '#191322'); circ(cx, cy, 72, '#120d1a');
    for (let i = 0; i < 36; i++) {
      const a = -dir * dt * 0.05 + i / 36 * Math.PI * 2, x = cx + Math.cos(a) * 79, y = cy + Math.sin(a) * 79, n = [4, 1, 7][i % 3];
      A(p.para ? 0.15 : 0.45 + tic * 0.5, () => { for (let j = 0; j < n; j += 2) R(x - 1 + j * 0.6, y - 2, 1, 4, i % 3 === 1 ? '#a77dff' : '#38e0bd'); });
    }
    // o miolo: um fundo que parece não ter fim
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 70); gr.addColorStop(0, p.para ? '#020103' : '#0b1f24'); gr.addColorStop(0.6, '#05060c'); gr.addColorStop(1, '#0a0812');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.fill();
    if (!p.para) for (let i = 0; i < 40; i++) {   // poeira de luz girando para dentro
      const u = ((dt * 0.12 * (1 + hash(i, 31)) + hash(i, 32)) % 1), a = dir * (u * 6 + hash(i, 33) * 6.28), r = 66 * (1 - u);
      A(u * 0.7, () => R(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, '#9ff5e2'));
    }
    // o 4 · 1 · 7 no centro
    for (let a = 0; a < 3; a++) { const n = [4, 1, 7][a]; for (let j = 0; j < n; j++) { const x = cx - 34 + a * 28, y = cy - 22 + j * 7; A(p.para ? 0.1 : 0.35 + tic * 0.65, () => R(x, y, 12, 4, '#5ef2d0')); } }
    brilho(cx, cy, 60, '#38e0bd', p.para ? 0 : 0.12 + tic * 0.4);
    if (tic > 0.05) A(tic * 0.6, () => { g.strokeStyle = '#5ef2d0'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 104 + (1 - tic) * 70, 0, Math.PI * 2); g.stroke(); });
    if (p.gente) {
      const toca = !!p.toca, mao = toca ? { x: lerp(120, 150, suave(clamp(kf * 2))), y: 176 } : null;
      const C = colono(toca ? 100 : 70, 264, t, { quem: 'voce', esc: 2.3, pose: toca ? 'estende' : 'parado', mao });
      feixe(C.lamp.x, C.lamp.y, Math.atan2(cy - C.lamp.y, cx - C.lamp.x), 240, 0.14, 0.24);
      if (toca && p.para) brilho(150, 176, 24, '#ffffff', 0.25 * Math.exp(-(t - c.inicio) * 2));
    }
    pedrasFrente(t);
  },
  desenho(t, k, p, kf, c) {
    // a parede lisa ao lado do anel: um painel entalhado, e o desenho gravado acende risco por risco
    camara(t, { pulso: 0, perto: true });
    R(36, 18, 408, 236, '#0a0810'); R(40, 22, 400, 228, '#1a1522'); R(40, 22, 400, 3, '#060409'); R(40, 22, 3, 228, '#060409'); R(40, 247, 400, 3, '#2e2738'); R(437, 22, 3, 228, '#2e2738');
    for (let i = 0; i < 160; i++) A(0.25, () => R(44 + hash(i, 88) * 392, 26 + hash(i, 89) * 220, 2, 1, '#241d2e'));
    const risca = p.revela2 ? clamp(kf * 1.6) : 1, cor = '#5ef2d0';
    const linha = (pts, corL) => {
      for (let i = 1; i < pts.length; i++) {
        const qq = clamp(risca * pts.length - i + 1); if (qq <= 0) continue;
        const b = { x: lerp(pts[i - 1].x, pts[i].x, qq), y: lerp(pts[i - 1].y, pts[i].y, qq) };
        luz(() => { A(0.25, () => seg(pts[i - 1], b, 5, corL)); }); seg(pts[i - 1], b, 2, corL);
      }
    };
    const aro = (x, y, r) => { const pts = []; for (let a = 0; a <= 24; a++) pts.push({ x: x + Math.cos(a / 24 * Math.PI * 2) * r, y: y + Math.sin(a / 24 * Math.PI * 2) * r }); linha(pts, cor); };
    aro(150, 190, 16); aro(190, 200, 12); aro(170, 160, 10);
    linha([{ x: 210, y: 170 }, { x: 236, y: 170 }, { x: 236, y: 188 }, { x: 210, y: 188 }, { x: 210, y: 170 }], cor);
    if (p.linha) {
      linha([{ x: 200, y: 160 }, { x: 240, y: 130 }, { x: 290, y: 110 }, { x: 330, y: 80 }, { x: 370, y: 60 }], '#ffc83d');
      if (Math.floor(t * 2) % 2) { circ(370, 60, 4, '#ffc83d'); brilho(370, 60, 18, '#ffc83d', 0.6); }
    }
    if (p.dois) { R(361, 50, 3, 7, PESSOA.voce.faixa); R(373, 50, 3, 7, PESSOA.vinny.faixa); brilho(368, 54, 14, '#ffffff', 0.25); }
    const lx = 240 + Math.sin(t * 0.6) * 60, ly = 140 + Math.cos(t * 0.45) * 30;
    luz(() => { const gr = g.createRadialGradient(lx, ly, 10, lx, ly, 150); gr.addColorStop(0, 'rgba(255,244,194,0.22)'); gr.addColorStop(1, 'rgba(255,244,194,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    for (let i = 0; i < 24; i++) { const q = (t * 0.05 + hash(i, 90)) % 1; A(0.4, () => R(hash(i, 91) * PW, q * PH, 1, 1, '#d8cbbf')); }
    if (p.rot) rotulo(p.rot, 240, 236, COR.ouro, 20);
  },
  tampa(t, k, p, kf, c) {
    // deitado no fundo do poço, olhando para cima: as paredes fogem para o círculo de estrelas, que fecha
    R(0, 0, PW, PH, '#020104');
    const cx = 240, cy = 118;
    const fecha = p.fecha ? suave(clamp((t - c.inicio - 0.3) / 3.5)) : p.fechada ? 1 : 0;
    // batidas 4·1·7 (mesmo desenho do som: começam 0,4 s depois do fim da voz)
    let bate = 0;
    if (p.bate) { let tk = c.fim_voz + 0.4; for (const n of [4, 1, 7]) { for (let i = 0; i < n; i++) { if (t >= tk) bate = Math.max(bate, Math.exp(-(t - tk) * 9)); tk += 0.32; } tk += 0.9; } }
    const sx = (hash(Math.floor(t * 30), 3) - 0.5) * 6 * bate, sy = (hash(Math.floor(t * 30), 4) - 0.5) * 6 * bate;
    for (let r = 14; r >= 1; r--) {
      const e = Math.pow(r / 14, 1.6), rr = 44 + e * 300, sh = 6 + Math.floor((1 - r / 14) * 10);
      circ(cx + sx * e, cy + sy * e, rr, r % 2 ? `rgb(${sh + 8},${sh + 4},${sh + 14})` : `rgb(${sh + 4},${sh + 2},${sh + 10})`);
      for (let i = 0; i < 10; i++) { const a = hash(r, i) * 6.28; A(0.5, () => R(cx + Math.cos(a) * rr * 0.96, cy + Math.sin(a) * rr * 0.96, 2 + e * 6, 1 + e * 3, '#2a2438')); }
      if (r % 3 === 0) { const a = hash(r, 20) * 6.28, on = 0.3 + 0.7 * onda7(t, c.plano_ini + r * 0.1); A(on * 0.7, () => R(cx + Math.cos(a) * rr * 0.98, cy + Math.sin(a) * rr * 0.98, 2 + e * 3, 2 + e * 3, '#38e0bd')); }
    }
    // a escada fugindo para o centro
    for (const lado of [-1, 1]) seg({ x: cx + lado * 120, y: PH + 20 }, { x: cx + lado * 8, y: cy + 30 }, 4, '#3a3352');
    for (let i = 0; i < 9; i++) { const u = i / 9, y = lerp(PH + 10, cy + 32, Math.pow(u, 0.7)), w = lerp(120, 8, Math.pow(u, 0.7)); R(cx - w, y, w * 2, Math.max(1, 4 * (1 - u)), '#4a4e64'); }
    // o céu: círculo de estrelas; a tampa desliza por cima
    circ(cx, cy, 40, '#0a0a1a'); for (let i = 0; i < 26; i++) { const a = hash(i, 89) * 6.28, d = hash(i, 90) * 38; R(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1, '#c9ced9'); }
    if (fecha > 0) { g.save(); g.beginPath(); g.arc(cx, cy, 41, 0, Math.PI * 2); g.clip(); circ(cx + lerp(-84, 0, fecha), cy, 42, '#3a3352'); circ(cx + lerp(-84, 0, fecha), cy, 36, '#4a4e64'); g.restore(); }
    if (bate > 0.02) {
      brilho(cx, cy, 60, '#ffc83d', bate * 0.35);
      A(bate, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 46 + (1 - bate) * 50, 0, Math.PI * 2); g.stroke(); });
    }
    if (p.bate || p.fechada) for (let i = 0; i < 30; i++) {   // poeira caindo da tampa, vindo na sua direção
      const q = ((t * 0.6 + hash(i, 61)) % 1), an = hash(i, 62) * 6.28, d = q * q * 260;
      A((1 - q) * 0.6, () => R(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 1 + q * 3, 1 + q * 3, '#8a7a6a'));
    }
    // a borda do seu capacete (você está deitado de costas)
    A(0.9, () => { g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(cx, cy + 10, 250, 150, 0, 0, Math.PI * 2); g.fill('evenodd'); });
  },
  // ---------------------------------------------------------------- Parte 4 (o túnel, o lago e a claraboia)
  ligados(t, k, p, kf, c) {
    // de lado: você (com o cilindro nas costas) e o parceiro, ligados pela mangueira; o relógio do ar no alto
    tunel(t, { acende: 0.45, vx: 240, vy: 84, t0: c.plano_ini }); A(0.5, () => R(0, 0, PW, PH, '#04030a'));
    R(0, 238, PW, PH, '#07050d');
    const V = colono(150, 250, t, { quem: 'voce', esc: 2.6, pose: 'parado' }), B = colono(330, 250, t, { quem: 'vinny', esc: 2.6, dir: -1, pose: 'parado', fase: 1.3 });
    const cx = 116, cy = 186;   // o cilindro preso na mochila
    R(cx - 9, cy - 34, 18, 52, '#e4e6f0'); R(cx - 9, cy - 34, 18, 3, '#ffffff'); R(cx - 4, cy - 42, 8, 8, '#6b6f86'); R(cx - 9, cy - 10, 18, 6, COR.ciano);
    g.strokeStyle = '#1b1530'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy - 42); g.bezierCurveTo(200, 110, 270, 250, 322, 196); g.stroke();
    g.strokeStyle = '#3a3352'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 6; i++) {
      const u = ((t * 0.5 + i / 6) % 1), a = 1 - u;
      const x = a * a * a * cx + 3 * a * a * u * 200 + 3 * a * u * u * 270 + u * u * u * 322, y = a * a * a * (cy - 42) + 3 * a * a * u * 110 + 3 * a * u * u * 250 + u * u * u * 196;
      R(x - 1, y - 1, 3, 3, '#8fe6ff');
    }
    feixe(V.lamp.x, V.lamp.y, 0, 160, 0.18, 0.2); feixe(B.lamp.x, B.lamp.y, Math.PI, 160, 0.18, 0.2);
    if (!p.ate && !p.para) { painel(150, 18, 180, 34, '#07060f'); rotulo(p.alerta || '', 240, 40, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff', 16); return; }
    const troca = p.para && kf > 0.45, txt = 'AR ATÉ ' + (troca ? p.para : p.ate);
    painel(170, 18, 140, 34, '#07060f'); rotulo(txt, 240, 40, troca ? (Math.floor(t * 4) % 2 ? COR.alerta : '#ffffff') : '#5ef2d0', 16);
    if (troca) rotulo(p.alerta || '−11 MIN', 240, 66, COR.alerta, 16);
  },
  fita(t, k, p, kf, c) {
    // close no capacete do parceiro: a trinca, as voltas de fita, o gelo, a luva por cima e a bolsinha térmica
    R(0, 0, PW, PH, '#04030a'); brilho(400, 60, 180, '#38e0bd', 0.12 + 0.12 * onda7(t, c.plano_ini));
    capacete(250, 120, 4.4, p.sua ? PESSOA.voce.faixa : PESSOA.vinny.faixa, -1, t);
    if (p.embaca) { const resp = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 0.55)), 2); A(0.45 + 0.45 * resp, () => { g.fillStyle = '#e6ecf2'; g.beginPath(); g.ellipse(215, 129, 58, 66, 0, 0, Math.PI * 2); g.fill(); }); }
    if (!p.semTrinca) trincaFita(215, 129, 2.1, t, { solta: p.solta, bolsa: p.bolsa && !p.descola, assenta: p.assenta ? kf : 0, gelo: p.gelo });
    else if (p.gelo) for (let i = 0; i < 160; i++) { const a = hash(i, 191) * Math.PI * 2, r = 28 + Math.sqrt(hash(i, 192)) * 34; A(0.6, () => R(215 + Math.cos(a) * r, 129 + Math.sin(a) * r * 1.1, 2, 2, '#e8f8ff')); }
    if (p.descola || (p.semTrinca && p.bolsa)) {
      const u = saida(clamp(kf * 1.5)), dy = p.descola ? -u * 70 : -(1 - u) * 70, dx = p.descola ? u * 40 : -(1 - u) * 40;
      A(p.descola ? 1 - u * 0.4 : 1, () => { R(200 + dx, 110 + dy, 30, 21, '#ff8a3d'); R(200 + dx, 110 + dy, 30, 3, '#ffc27a'); });
      brilho(215 + dx, 120 + dy, 34, '#ff8a3d', 0.35);
      if (p.semTrinca && u > 0.9) for (let v = 0; v < 2; v++) R(192, 112 + v * 14, 46, 4, '#aeb4c4');
    }
    if (p.estala) for (let i = 0; i < 3; i++) { const q = ((t * 1.3 + i / 3) % 1); A((1 - q) * 0.9, () => seg({ x: 226 + i * 6, y: 96 + i * 20 }, { x: 226 + i * 6 + q * 14, y: 96 + i * 20 - q * 6 }, 1, '#ffffff')); }
    if (p.mao) {   // a sua luva tapando a trinca
      const yy = 118 + Math.sin(t * 3) * 1.5;
      seg({ x: PW + 20, y: 250 }, { x: 290, y: yy + 30 }, 26, '#c9ced9'); seg({ x: PW + 20, y: 246 }, { x: 292, y: yy + 26 }, 20, '#e4e6f0');
      R(296, yy + 18, 30, 6, PESSOA.voce.faixa);
      g.fillStyle = '#9aa0b5'; g.beginPath(); g.ellipse(232, yy + 10, 42, 30, -0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b8bccb'; g.beginPath(); g.ellipse(228, yy + 6, 36, 24, -0.3, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) R(196 + i * 14, yy - 14 + i * 3, 10, 4, '#8a8fa4');
    }
  },
  inventario(t, k, p, kf, c) {
    // o que sobrou, no chão do túnel, sob a sua lanterna; os itens entram um a um
    R(0, 0, PW, PH, '#05040a'); brilho(240, 40, 220, '#38e0bd', 0.06 + 0.08 * onda7(t, c.plano_ini));
    g.fillStyle = '#120e1a'; g.fillRect(0, 110, PW, PH);
    for (let j = 0; j < 12; j++) { const y = 110 + j * j * 1.2; A(0.5, () => R(0, y, PW, 1, '#1a1424')); }
    for (let i = 0; i < 120; i++) A(0.5, () => R(hash(i, 11) * PW, 112 + hash(i, 12) * 158, 3, 1, '#241d2e'));
    luz(() => { const gr = g.createRadialGradient(240, 190, 10, 240, 190, 230); gr.addColorStop(0, 'rgba(255,244,200,0.28)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    const ITENS = ['LANTERNA', 'LANTERNA', '30 M DE CABO', '1/3 DE FITA', 'CADERNO', 'SEMENTE'];
    const n = p.n || 6, de = p.de || 0;
    for (let i = 0; i < n; i++) {
      const sur = i < de ? 1 : clamp(kf * (n - de) * 1.3 - (i - de)), x = 60 + i * 72, y = 176 - (1 - saida(sur)) * 12;
      if (sur <= 0) continue;
      A(sur, () => {
        g.save(); g.translate(x, y); g.scale(1.9, 1.9); g.translate(-x, -y);
        if (i < 2) { R(x - 14, y - 8, 28, 12, '#4a4e64'); R(x + 14, y - 10, 6, 16, '#9aa0b5'); brilho(x + 20, y - 2, 14, '#fff4c2', 0.6); }
        if (i === 2) for (let r = 6; r < 20; r += 4) { g.strokeStyle = '#e2603b'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 2, r, r * 0.55, 0, 0, Math.PI * 2); g.stroke(); }
        if (i === 3) { g.strokeStyle = '#aeb4c4'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 2, 10, 6, 0, 0, Math.PI * 2); g.stroke(); }
        if (i === 4) { R(x - 14, y - 12, 28, 20, '#8a6a42'); R(x - 14, y - 12, 4, 20, '#5a4024'); R(x - 8, y - 6, 18, 1, '#c9a24a'); }
        if (i === 5) { R(x - 10, y - 6, 20, 14, '#8a4a2a'); A(0.35, () => { g.fillStyle = '#bff8ff'; g.beginPath(); g.ellipse(x, y - 6, 11, 14, 0, Math.PI, 0); g.fill(); }); R(x - 12, y + 6, 24, 5, '#ff8a3d'); brilho(x, y + 8, 12, '#ff8a3d', 0.35); }
        g.restore();
        rotulo(ITENS[i], x, 226, i === 5 ? COR.ouro : '#c9ced9', 13);
      });
    }
  },
  escuro(t, k, p, kf, c) {
    // só a sua lanterna e o pulso da parede: a cada 7 s o túnel aparece inteiro e some de novo
    // na fala das sombras, o pulso vem logo depois de "no pulso seguinte" (e não quando o ciclo quiser)
    const pul = p.sombras ? Math.max(onda7(t, c.plano_ini), t > c.inicio + 1.4 ? Math.exp(-(t - c.inicio - 1.4) * 0.5) : 0) : onda7(t, c.plano_ini);
    tunel(t, { acende: 0.1 + 0.9 * pul, t0: c.plano_ini, vx: 260, vy: 104 });
    A(clamp(0.88 - pul * 0.7), () => R(0, 0, PW, PH, '#010003'));
    const ligada = p.apaga ? (kf < 0.55 ? Math.floor(t * 9) % 4 !== 0 : kf < 0.7 && Math.floor(t * 14) % 2 === 0) : false;
    const V = colono(150, 252, t, { quem: 'voce', esc: 2.0, pose: 'parado' }), B = colono(200, 254, t, { quem: 'vinny', esc: 2.0, pose: 'parado', fase: 1 });
    if (p.sombras) {   // no pulso, três sombras na parede da direita: as duas de vocês e uma terceira, mais alta, atrás
      const forte = clamp(pul * 1.6) * clamp((t - c.inicio) / 0.8);
      A(forte * 0.9, () => { const gr = g.createRadialGradient(376, 120, 10, 376, 120, 120); gr.addColorStop(0, '#5a8a80'); gr.addColorStop(1, 'rgba(20,40,40,0)'); g.fillStyle = gr; g.fillRect(250, 0, 240, 240); });
      const sombra = (x, h, inc) => A(forte * 0.85, () => { g.fillStyle = '#020104'; g.beginPath(); g.ellipse(x, 160 - h * 0.55, 9, 12, inc, 0, Math.PI * 2); g.fill(); g.fillRect(x - 11, 160 - h * 0.45, 22, h * 0.75); });
      sombra(330, 90, 0); sombra(372, 92, 0); sombra(420, 122, 0.15);
      A(forte * 0.5, () => R(410, 40, 22, 3, '#020104'));
    }
    const angV = p.vira ? lerp(-0.12, Math.PI + 0.2, suave(clamp(kf * 2.5))) : -0.12 + Math.sin(t * 0.6) * 0.25;
    feixe(V.lamp.x, V.lamp.y, angV, 280, 0.16, 0.34);
    if (ligada) feixe(B.lamp.x, B.lamp.y, -0.05, 260, 0.16, 0.3);
    pedrasFrente(t);
  },
  lago(t, k, p, kf, c) {
    // a câmara do lago: teto em arco, parede do fundo com veios, o lago preto que espelha tudo, as luzes 4·1·7 por baixo
    const t0 = c.plano_ini, pul = onda7(t, t0);
    R(0, 0, PW, PH, '#030207');
    g.fillStyle = '#0e0a16'; g.beginPath(); g.ellipse(240, 150, 300, 150, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 9; i++) { const a = 0.25 + i * 0.33, x = 240 + Math.cos(a) * 280, y = 150 - Math.sin(a) * 140; A(0.25 + 0.6 * pul, () => seg({ x, y }, { x: x + Math.sin(i) * 20, y: 150 }, 1.5, i % 3 ? '#38e0bd' : '#a77dff')); }
    for (let i = 0; i < 18; i++) {   // pingentes de pedra e gelo pendurados no teto, espelhados no lago
      const x = 20 + i * 26 + hash(i, 27) * 10, top = 150 - Math.sqrt(Math.max(0, 1 - Math.pow((x - 240) / 300, 2))) * 150, h = 10 + hash(i, 28) * 26;
      g.fillStyle = i % 3 ? '#1a1424' : '#2a3a4a'; g.beginPath(); g.moveTo(x - 4, top - 2); g.lineTo(x + 4, top - 2); g.lineTo(x, top + h); g.fill();
      if (i % 3 === 0) A(0.3 + 0.4 * pul, () => R(x, top + h - 2, 1, 2, '#cfeeff'));
    }
    R(0, 128, PW, 22, '#120e1a'); for (let i = 0; i < 40; i++) A(0.5, () => R(hash(i, 21) * PW, 130 + hash(i, 22) * 18, 4, 1, '#241d2e'));
    // a luz que cai lá do outro lado (a claraboia)
    luz(() => { const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, 'rgba(190,210,255,0)'); gr.addColorStop(1, 'rgba(190,210,255,0.18)'); g.fillStyle = gr; g.beginPath(); g.moveTo(392, 0); g.lineTo(408, 0); g.lineTo(426, 148); g.lineTo(380, 148); g.fill(); });
    // o lago: espelho com ondulação lenta
    g.fillStyle = '#020106'; g.fillRect(0, 150, PW, 92);
    for (let y = 152; y < 240; y += 3) { const d = (y - 150) / 90, off = Math.sin(t * 0.8 + y * 0.3) * 3 * d; A(0.25 * (1 - d) + 0.05, () => R(off, y, PW, 1, '#0c1020')); }
    for (let i = 0; i < 9; i++) { const a = 0.25 + i * 0.33, x = 240 + Math.cos(a) * 280; A((0.1 + 0.3 * pul) * 0.8, () => R(x + Math.sin(t + i) * 2, 154, 2, 40, i % 3 ? '#38e0bd' : '#a77dff')); }
    A(0.14, () => R(392, 152, 26, 60, '#bed2ff'));
    if (p.luzes) {   // 4 · 1 · 7 luzes debaixo da água, acendendo em grupos
      const q = ((t - t0) % 7 + 7) % 7, grupos = [[4, 150, 0], [1, 240, 1.6], [7, 330, 2.6]];
      const vem = p.vem ? suave(clamp((kf - 0.45) * 1.8)) : 0;   // quando a lanterna aponta, as luzes nadam até a margem
      for (const [n, gx, ini] of grupos) {
        const on = q > ini ? Math.exp(-(q - ini) * 0.9) : 0;
        for (let j = 0; j < n; j++) { const x = lerp(gx + (j - (n - 1) / 2) * 12, 140 + gx * 0.25 + j * 8, vem), y = lerp(196 + Math.sin(j * 2.1) * 6, 228, vem) + Math.sin(t * 3 + j) * vem * 2; brilho(x, y, 16, '#38e0bd', 0.15 + on * 0.75); A(0.4 + on * 0.6, () => R(x - 1, y - 1, 3, 2, '#9ff5e2')); }
      }
    }
    // a margem perto de vocês e as marcas entrando na água
    g.fillStyle = '#0d0a14'; g.beginPath(); g.moveTo(0, PH); g.lineTo(0, 236); g.quadraticCurveTo(240, 226, PW, 240); g.lineTo(PW, PH); g.fill();
    if (p.marcas) {
      for (let y = 266; y > 232; y -= 3) { const w = ((y / 6) % 2 + 2) % 2, dz = w < 1 ? w : 2 - w; R(250 + dz * 8, y, 2, 1, '#4f8a9a'); R(268 + dz * 8, y, 2, 1, '#4f8a9a'); }
      for (let y = 148; y > 132; y -= 2) { const w = ((y / 4) % 2 + 2) % 2, dz = w < 1 ? w : 2 - w; A(0.8, () => { R(372 + dz * 4, y, 1, 1, '#4f8a9a'); R(380 + dz * 4, y, 1, 1, '#4f8a9a'); }); }
      for (let i = 0; i < 3; i++) { const q = ((t * 0.3 + i / 3) % 1); A((1 - q) * 0.5, () => { g.strokeStyle = '#4f8a9a'; g.lineWidth = 1; g.beginPath(); g.ellipse(262, 236, 8 + q * 40, 2 + q * 6, 0, 0, Math.PI * 2); g.stroke(); }); }
    }
    if (!p.semVoces) {
      const V = colono(90, 262, t, { quem: 'voce', esc: 1.5, pose: 'parado' });
      colono(126, 264, t, { quem: 'vinny', esc: 1.5, pose: 'parado', fase: 1 });
      feixe(V.lamp.x, V.lamp.y, -0.18, 260, 0.14, 0.24);
    }
    for (let i = 0; i < 20; i++) { const q = (t * 0.05 + hash(i, 25)) % 1; A(0.35, () => R(hash(i, 26) * PW, 150 - q * 140, 1, 1, '#9ff5e2')); }
  },
  pedras(t, k, p, kf, c) {
    // a travessia: 12 pedras chatas sobre o lago, o pulso passando por elas; você na 7ª, o parceiro na 5ª
    const t0 = c.plano_ini, q = ((t - t0) % 7 + 7) % 7;
    R(0, 0, PW, PH, '#030207');
    luz(() => { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, 'rgba(190,210,255,0.02)'); gr.addColorStop(1, 'rgba(190,210,255,0.2)'); g.fillStyle = gr; g.beginPath(); g.moveTo(436, 0); g.lineTo(452, 0); g.lineTo(470, 150); g.lineTo(420, 150); g.fill(); });
    R(0, 110, PW, 40, '#0e0a16'); g.fillStyle = '#020106'; g.fillRect(0, 140, PW, PH);
    for (let y = 142; y < PH; y += 3) A(0.18, () => R(Math.sin(t * 0.7 + y * 0.2) * 3, y, PW, 1, '#0c1020'));
    const P = (i) => { const u = i / 11; return { x: lerp(40, 432, u), y: lerp(250, 156, u), s: lerp(1.6, 0.6, u) }; };
    const afunda = p.afunda || p.puxa;
    for (let i = 11; i >= 0; i--) {
      const S = P(i), on = Math.exp(-Math.pow((q * 1.8 - i * 0.3), 2) * 3), baixa = (1 - on) * 2 * S.s + (afunda && i === 7 ? 5 : 0);
      g.fillStyle = '#2a2236'; g.beginPath(); g.ellipse(S.x, S.y + baixa, 20 * S.s, 6 * S.s, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a3248'; g.beginPath(); g.ellipse(S.x, S.y - 1 * S.s + baixa, 18 * S.s, 5 * S.s, 0, 0, Math.PI * 2); g.fill();
      A(0.2 + on * 0.8, () => { g.strokeStyle = '#38e0bd'; g.lineWidth = 1; g.beginPath(); g.ellipse(S.x, S.y - 1 * S.s + baixa, 14 * S.s, 3.5 * S.s, 0, 0, Math.PI * 2); g.stroke(); });
      brilho(S.x, S.y + baixa, 18 * S.s, '#38e0bd', on * 0.45);
      A(0.25, () => R(S.x - 18 * S.s, S.y + 10 * S.s, 36 * S.s, 1, '#38e0bd'));
    }
    // onde cada um está
    let iv = 7, ib = 5, pulo = 0;
    if (p.pulam && !p.erra) { const u = (t - c.inicio) / 0.9; iv = Math.min(6, 2 + Math.floor(u)); ib = iv - 2; pulo = Math.sin((u % 1) * Math.PI); }
    if (p.salvo) { iv = 8; ib = 6; }
    const SV = P(iv), SB = P(ib), sink = afunda ? 6 : 0;
    colono(SB.x, SB.y - 2 * SB.s, t, { quem: 'vinny', esc: 1.5 * SB.s, pose: p.puxa ? 'estende' : p.pulam ? 'anda' : 'parado', mao: p.puxa ? { x: SB.x - 6 + Math.sin(t * 8) * 2, y: SB.y - 22 * SB.s } : null });
    const pose = p.erra ? 'parado' : afunda ? 'estende' : p.pulam ? 'anda' : p.salvo ? 'agacha' : 'parado';
    const V = colono(SV.x, SV.y - 2 * SV.s - pulo * 14 + sink, t, { quem: 'voce', esc: 1.5 * SV.s, pose, dir: p.erra ? -1 : 1, mao: afunda ? { x: SV.x - 14, y: SV.y - 24 * SV.s + sink } : p.salvo ? { x: SV.x + 6, y: SV.y - 4 } : null });
    feixe(V.lamp.x, V.lamp.y, p.erra ? Math.PI : -0.25, 160, 0.14, 0.2);
    if (afunda || p.salvo) {   // o cabo de você até ele
      const folga = p.puxa ? Math.sin(t * 8) * 2 : 8;
      g.strokeStyle = '#e2603b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(SB.x + 4, SB.y - 14 * SB.s); g.quadraticCurveTo((SB.x + SV.x) / 2, (SB.y + SV.y) / 2 - 8 + folga, SV.x - 4, SV.y - 12 * SV.s + sink); g.stroke();
    }
    if (afunda) {   // o líquido na canela e o gelo subindo pela bota
      for (let i = 0; i < 3; i++) { const qq = ((t * 0.8 + i / 3) % 1); A((1 - qq) * 0.6, () => { g.strokeStyle = '#9ff5e2'; g.lineWidth = 1; g.beginPath(); g.ellipse(SV.x, SV.y + 2, 6 + qq * 16, 2 + qq * 4, 0, 0, Math.PI * 2); g.stroke(); }); }
      for (let i = 0; i < 14; i++) A(0.8, () => R(SV.x - 6 + hash(i, 31) * 12, SV.y - 4 - hash(i, 32) * 6 * kf, 2, 2, '#e8f8ff'));
    }
    if (p.salvo) for (let i = 0; i < 10; i++) A(0.7, () => R(SV.x - 5 + hash(i, 33) * 10, SV.y - 3 - hash(i, 34) * 4, 2, 2, '#e8f8ff'));
  },
  claraboia(t, k, p, kf, c) {
    // o poço de luz: 80 m até as estrelas, degraus em espiral nas paredes, o cilindro em pé no chão; lá em cima, a luz
    if (p.perto) {   // close do cilindro: a etiqueta da colônia, o número de série e o ponteiro
      R(0, 0, PW, PH, '#06050c'); luz(() => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, 'rgba(200,215,255,0.25)'); gr.addColorStop(1, 'rgba(200,215,255,0.05)'); g.fillStyle = gr; g.fillRect(120, 0, 240, PH); });
      R(150, 40, 180, 240, '#d8dbe6'); R(150, 40, 14, 240, '#eef0f8'); R(312, 40, 18, 240, '#a4a9bc'); R(150, 130, 180, 14, COR.ciano);
      R(170, 70, 140, 50, '#f6f7fb'); rotulo('MARTE ZERO · O2', 240, 88, '#1e2440', 14); rotulo('SÉRIE C-02', 240, 108, COR.alerta, 14);
      for (let i = 0; i < 20; i++) A(0.6, () => R(150 + hash(i, 41) * 180, 150 + hash(i, 42) * 110, 3, 1, '#9aa0b5'));
      const gx = 300, gy = 210; circ(gx, gy, 32, '#3a3352'); circ(gx, gy, 28, '#f6f7fb');
      g.strokeStyle = COR.alerta; g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, 24, -Math.PI * 0.95, -Math.PI * 0.75); g.stroke();
      g.strokeStyle = COR.ok; g.beginPath(); g.arc(gx, gy, 24, -Math.PI * 0.25, -Math.PI * 0.05); g.stroke();
      const ang = p.cheio ? lerp(-Math.PI * 0.9, -Math.PI * 0.12, saida(kf * 2)) + Math.sin(t * 20) * 0.01 : -Math.PI * 0.9;
      seg({ x: gx, y: gy }, { x: gx + Math.cos(ang) * 22, y: gy + Math.sin(ang) * 22 }, 2, '#1e2440'); circ(gx, gy, 3, '#1e2440');
      if (p.cheio) rotulo('CHEIO', gx + 20, gy - 38, COR.ok, 12);
      if (p.bilhete) {   // uma volta de fita prateada com a hora escrita à mão (a letra do Batata)
        const ap = saida(clamp(kf * 2));
        R(150, 160, 180, 26, '#aeb4c4'); R(150, 160, 180, 3, '#e4e6f0');
        g.save(); g.beginPath(); g.rect(150, 160, 180 * ap, 26); g.clip();
        g.fillStyle = '#1a1424'; g.font = 'italic bold 20px serif'; g.textAlign = 'center'; g.save(); g.translate(236, 181); g.rotate(-0.04); g.fillText('23:31', 0, 0); g.restore();
        g.restore();
      }
      return;
    }
    R(0, 0, PW, PH, '#05040a');
    // as paredes do poço, que sobem estreitando até o círculo do céu
    g.fillStyle = '#100c18'; g.beginPath(); g.moveTo(60, PH); g.lineTo(200, 0); g.lineTo(280, 0); g.lineTo(420, PH); g.fill();
    for (let j = 0; j < 30; j++) { const u = j / 30, y = PH - u * PH, xl = lerp(60, 200, u), xr = lerp(420, 280, u); A(0.5, () => R(xl, y, xr - xl, 1, '#1a1424')); }
    // degraus entalhados em espiral (zigue-zague subindo pelas paredes)
    for (let j = 0; j < 22; j++) {
      const u = j / 22, y = PH - 30 - u * (PH - 40), xl = lerp(70, 205, u), xr = lerp(410, 275, u), w = lerp(26, 6, u);
      const x = j % 2 ? xl + w * 0.2 : xr - w * 1.2;
      R(x, y, w, Math.max(1, 4 * (1 - u)), '#2e2540'); A(0.6, () => R(x, y, w, 1, '#4a3e5c'));
    }
    // o céu
    circ(240, 4, 34, '#0a0d22'); for (let i = 0; i < 30; i++) { const a = hash(i, 51) * Math.PI, d = hash(i, 52) * 32; R(240 + Math.cos(a) * d, 4 + Math.sin(a) * d * 0.5, 1, 1, '#e4e6f0'); }
    // a coluna de luz
    luz(() => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, 'rgba(200,215,255,0.32)'); gr.addColorStop(1, 'rgba(200,215,255,0.1)'); g.fillStyle = gr; g.beginPath(); g.moveTo(214, 0); g.lineTo(266, 0); g.lineTo(300, 236); g.lineTo(180, 236); g.fill(); });
    for (let i = 0; i < 40; i++) { const q = (t * 0.04 + hash(i, 53)) % 1; A(0.5, () => R(lerp(214, 180, q) + hash(i, 54) * lerp(52, 120, q), q * 236, 1, 1, '#dfe8ff')); }
    R(0, 236, PW, PH, '#0b0812'); A(0.35, () => { g.fillStyle = '#c8d7ff'; g.beginPath(); g.ellipse(240, 240, 66, 8, 0, 0, Math.PI * 2); g.fill(); });
    // as batidas lá no alto (mesmo desenho do som) e a luz que acende
    let bate = 0;
    if (p.bate) { let tk = c.fim_voz + 0.3; for (const n of [4, 1, 7]) { for (let i = 0; i < n; i++) { if (t >= tk) bate = Math.max(bate, Math.exp(-(t - tk) * 9)); tk += 0.32; } tk += 0.9; } }
    if (p.bate || p.luz) for (let i = 0; i < 24; i++) { const q = ((t * 0.5 + hash(i, 55)) % 1); A((1 - q) * 0.5, () => R(232 + hash(i, 56) * 16, q * 220, 1, 3, '#8a7a6a')); }
    if (bate > 0.02) brilho(240, 6, 40, '#ffc83d', bate * 0.5);
    if (p.luz) {
      const a = clamp((t - c.inicio) / 1.2) * (0.85 + 0.15 * Math.sin(t * 2.2));
      brilho(250, 10, 34, '#fff1c8', a); A(a, () => circ(250, 10, 3, '#ffffff'));
      luz(() => { const gr = g.createLinearGradient(250, 10, 170, 220); gr.addColorStop(0, `rgba(255,241,200,${0.3 * a})`); gr.addColorStop(1, 'rgba(255,241,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(250, 10); g.lineTo(110, 236); g.lineTo(180, 236); g.fill(); });
    }
    if (p.cilindro) { const cx = 248, cy = 236; R(cx - 6, cy - 30, 12, 30, '#e4e6f0'); R(cx - 6, cy - 30, 12, 2, '#ffffff'); R(cx - 3, cy - 36, 6, 6, '#6b6f86'); R(cx - 6, cy - 14, 12, 4, COR.ciano); brilho(cx, cy - 16, 22, '#c8d7ff', 0.25); }
    const olha = p.luz || p.bate ? 'cima' : null;
    const V = colono(150, 250, t, { quem: 'voce', esc: 1.6, pose: 'parado', olha });
    colono(118, 252, t, { quem: 'vinny', esc: 1.6, pose: 'parado', fase: 1, olha });
    feixe(V.lamp.x, V.lamp.y, olha ? -1.0 : -0.2, 140, 0.14, 0.18);
    pedrasFrente(t);
  },
  // ------------------------------------------------ Parte 5: a subida pela claraboia, a borda e o traje vazio
  escada(t, k, p, kf, c) {
    // a escada entalhada na parede do poço, de lado: lajes subindo em diagonal na rocha, o poço escurecendo para baixo
    // até o lago (as luzes 4·1·7 lá no fundo) e vocês dois subindo degrau por degrau, ligados pelo cabo
    const a0 = p.alt ?? 0, alt = lerp(a0, p.ate ?? a0, suave(kf)), sobe = !p.senta && !p.pendura && !p.cai && !p.puxa && !p.parado;
    const ANDA = 16, SUB = 8, X0 = 40, Y0 = 214, IV = 10, IB = 15;   // degraus menores: o passo cabe na perna
    const u = sobe ? (t - c.plano_ini) * 0.9 : 0, fr = u % 1;               // passos dados neste plano
    const e = suave(clamp((fr - 0.4) / 0.6)), hop = (e - fr), ergue = Math.sin(e * Math.PI) * 3;   // o passo: parado na laje, depois sobe uma
    const pul = onda7(t, c.plano_ini), rolaY = (alt * 300 + u * SUB) % 40;
    // a parede de rocha: estratos, veios que acendem no pulso de 7 s, escurecendo para o fundo do poço
    R(0, 0, PW, PH, '#151020');
    for (let j = -1; j < 9; j++) { const y = j * 40 + rolaY; A(0.8, () => R(0, y, PW, 2, '#1e1830')); A(0.5, () => R(0, y + 14, PW, 1, '#0f0b18')); }
    for (let i = 0; i < 9; i++) { const x = 30 + i * 52, y0 = ((i * 67 + rolaY * 1.5) % 330) - 50; A(0.1 + 0.45 * pul, () => seg({ x, y: y0 }, { x: x + Math.sin(i * 1.7) * 14, y: y0 + 70 }, 1, i % 3 ? '#38e0bd' : '#a77dff')); }
    for (let i = 0; i < 40; i++) A(0.5, () => R(hash(i, 141) * PW, (hash(i, 142) * PH + rolaY * 2) % PH, 3, 2, '#211a2e'));
    luz(() => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, `rgba(200,215,255,${0.05 + 0.3 * clamp((alt - 0.6) / 0.4)})`); gr.addColorStop(0.5, 'rgba(200,215,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    { const gr = g.createLinearGradient(0, 120, 0, PH); gr.addColorStop(0, 'rgba(3,2,8,0)'); gr.addColorStop(1, 'rgba(3,2,8,0.85)'); g.fillStyle = gr; g.fillRect(0, 120, PW, 150); }
    const fundo = 1 - alt;   // lá embaixo, o lago: luzes cada vez menores
    for (const [n, gx, ini] of [[4, 60, 0], [1, 110, 1.6], [7, 160, 2.6]]) {
      const q = (((t - c.plano_ini) % 7) + 7) % 7, on = q > ini ? Math.exp(-(q - ini) * 0.9) : 0;
      for (let j = 0; j < n; j++) A(0.4 + 0.6 * fundo, () => { brilho(gx + j * 5 * fundo, 262, 6 + 6 * fundo, '#38e0bd', 0.1 + on * 0.6); R(gx + j * 5 * fundo, 261, 1, 1, '#9ff5e2'); });
    }
    // a escada: um bloco entalhado na rocha (não tábuas soltas): degraus com espelho, e embaixo deles a massa da pedra
    const U = sobe ? (t - c.plano_ini) * 0.75 : 0, q = U - Math.floor(U);      // degraus subidos neste plano
    const dx = (w) => X0 + (w - q) * ANDA, dy = (w) => Y0 - (w - q) * SUB;     // canto do degrau w na tela
    const quebrada = p.cai || p.pendura || p.puxa ? IB : -99;
    g.fillStyle = '#1d1729'; g.beginPath(); g.moveTo(dx(-4), dy(-4)); g.lineTo(dx(30), dy(30)); g.lineTo(dx(30), dy(30) + 22); g.lineTo(dx(-4), dy(-4) + 22); g.fill();   // a massa da escada
    for (let w = -4; w < 30; w++) {
      if (p.senta && w >= IV - 1 && w <= IB) continue;
      const x = dx(w), y = dy(w);
      if (w === quebrada) { A(0.9, () => { R(x, y + 4, 7, 8, '#2e2540'); R(x + ANDA - 5, y + 6, 5, 6, '#2e2540'); }); continue; }
      R(x, y, ANDA, SUB, '#2e2540');                       // o espelho (a parte de pé do degrau)
      R(x, y, ANDA, 3, '#5a4e6c'); A(0.6, () => R(x + 2, y - 1, ANDA - 4, 1, '#6a5e7c'));   // o piso iluminado
      A(0.5, () => R(x + ANDA - 2, y, 2, SUB, '#120e1a'));   // a sombra da quina
      if (hash(w + Math.floor(U), 171) > 0.6) A(0.4, () => R(x + 3 + hash(w, 172) * 8, y + 4, 4, 1, '#1a1424'));   // lascas
    }
    if (p.senta) { R(X0 + (IV - 1) * ANDA, Y0 - IV * SUB, (IB - IV + 2) * ANDA, 10, '#2e2540'); R(X0 + (IV - 1) * ANDA, Y0 - IV * SUB, (IB - IV + 2) * ANDA, 3, '#5a4e6c'); }
    // cada um sobe com o corpo deslizando e os pés pisando degrau por degrau: o pé de apoio fica no degrau (e desce
    // com ele), o outro levanta e pula um degrau para a frente
    const passo = (B0, fase) => {
      const uu = U + fase, n = Math.floor(uu), qq = uu - n, e2 = suave(clamp((qq - 0.15) / 0.7));
      const ponto = (w) => ({ x: dx(w) + ANDA * 0.5, y: dy(w) });
      const wp = n - Math.floor(U) + B0;   // degrau de apoio, no índice da tela
      const ap = ponto(wp), de = ponto(wp - 1), pa = ponto(wp + 1);
      const voa = { x: lerp(de.x, pa.x, e2), y: lerp(de.y, pa.y, e2) - Math.sin(e2 * Math.PI) * 9 };
      const corpo = X0 + (B0 + 0.6) * ANDA;   // o corpo vai à frente dos pés, inclinado na subida
      return { x: corpo, chao: Y0 - (B0 + 0.4) * SUB - Math.sin(e2 * Math.PI) * 1.2, pes: n % 2 ? [ap, voa] : [voa, ap] };
    };
    let V, B, bv, bb;
    if (p.senta) {
      const y = Y0 - IV * SUB;
      V = colono(X0 + (IV + 1) * ANDA, y, t, { quem: 'voce', esc: 2.0, pose: 'agacha' }); B = colono(X0 + (IB - 0.5) * ANDA, y, t, { quem: 'vinny', esc: 2.0, pose: 'agacha', dir: -1, fase: 1 });
    } else {
      const treme = p.beira ? Math.sin(t * 7) * 1.2 : 0;
      if (sobe) { const pv = passo(IV, 0); V = colono(pv.x, pv.chao, t, { quem: 'voce', esc: 2.0, pose: 'anda', pes: pv.pes }); bv = { x: pv.x - 2, y: pv.chao - 26 }; }
      else {
        const x = X0 + (IV + 0.5) * ANDA, y = Y0 - IV * SUB;
        V = colono(x + treme, y, t, { quem: 'voce', esc: 2.0, pose: p.beira ? 'agacha' : 'parado', mao: p.beira ? { x: x - 10, y: y - 4 } : null });
        bv = { x: x - 2, y: y - 26 };
      }
      const pb = { x: X0 + (IB + 0.5) * ANDA, y: Y0 - IB * SUB };
      let bx = pb.x, by = pb.y, poseB = 'parado';
      if (p.cai) { const q2 = clamp((t - c.inicio) / 0.9); bx = lerp(pb.x, 168, saida(q2)); by = lerp(pb.y, 222, q2 * q2); poseB = 'cai'; }
      if (p.pendura) { bx = 168 + Math.sin(t * 1.3) * 7; by = 222 + Math.sin(t * 2.1) * 2; poseB = 'cai'; }
      if (p.puxa) { const q2 = suave(kf), alvo = { x: X0 + (IV - 2.5) * ANDA, y: Y0 - (IV - 3) * SUB }; bx = lerp(168, alvo.x, q2); by = lerp(222, alvo.y, q2) + Math.sin(t * 2.2) * 2 * (1 - q2); poseB = q2 > 0.85 ? 'parado' : 'cai'; }   // sobe por baixo de você e agarra o degrau de trás
      if (p.cai || p.pendura) for (let i = 0; i < 12; i++) { const q2 = ((t - c.inicio) * 0.8 + hash(i, 63)) % 1; A(1 - q2, () => R(200 + hash(i, 64) * 70, 110 + q2 * 160, 2, 2, '#4a3e5c')); }
      if (sobe) { const pq = passo(IB, 0.5); B = colono(pq.x, pq.chao, t, { quem: 'vinny', esc: 2.0, pose: 'anda', fase: 1, pes: pq.pes }); bb = { x: pq.x - 2, y: pq.chao - 26 }; }
      else { B = colono(bx, by, t, { quem: 'vinny', esc: 2.0, pose: poseB, fase: 1 }); bb = { x: bx - 2, y: by - 26 }; }
    }
    if (bv && (p.cabo || p.cai || p.pendura || p.puxa)) {   // o cabo entre os cintos: frouxo subindo, esticado quando ele cai
      const tenso = p.pendura || p.puxa || p.cai;
      g.strokeStyle = '#e2603b'; g.lineWidth = tenso ? 2 : 1.5; g.beginPath(); g.moveTo(bv.x, bv.y);
      g.quadraticCurveTo((bv.x + bb.x) / 2, Math.max(bv.y, bb.y) + (tenso ? 0 : 26), bb.x, bb.y); g.stroke();
    }
    if (p.pendura || p.puxa) { const tr = Math.sin(t * 30) * 0.8; A(0.7, () => R(bv.x - 14 + tr, bv.y + 22, 30, 3, '#c9ced9')); }   // as botas cravadas na laje
    feixe(V.lamp.x, V.lamp.y, p.pendura || p.beira ? 1.1 : -0.55, 150, 0.2, 0.22);
    if (B) feixe(B.lamp.x, B.lamp.y, p.pendura ? -1.2 : -0.6, 120, 0.18, 0.18);
    rotulo('−' + Math.max(0, Math.round(80 * (1 - alt))) + ' M', 446, 236, COR.ciano, 14);
    for (let i = 0; i < 26; i++) { const q = (t * 0.05 + hash(i, 65)) % 1; A(0.35, () => R(hash(i, 66) * PW, q * PH, 1, 1, '#dfe8ff')); }
  },
  poco(t, k, p, kf, c) {
    // o poço inteiro visto de lado (80 m = 900 px de mundo): a escada em zigue-zague na parede do fundo, a rocha dos dois
    // lados e o lago lá embaixo. A imagem anda pelo poço: 'cai' (a laje quebra e ele despenca), 'estica' (o tranco do
    // cabo), 'pendura' (ele balançando no vazio), 'lago' (a câmera desce até o lago, a lanterna dele girando), 'luz' (o
    // caminho todo aceso, do lago até a boca)
    const HW = 880, LAGO = 800, LX = 150, RX = 330, LANCES = 7, dt = t - c.inicio, fase = p.fase || 'estica', dur = Math.max(1, c.fim - c.inicio);
    const caminho = (s) => { const v = clamp(s) * LANCES, i = Math.min(LANCES - 1, Math.floor(v)), q = v - i, ida = i % 2 === 0;
      return { x: lerp(ida ? LX + 12 : RX - 12, ida ? RX - 12 : LX + 12, q), y: 30 + (i + q) * (LAGO - 110) / LANCES, d: ida ? -1 : 1 }; };
    const SV = 0.2, SB = 0.184, PV = caminho(SV), PB = caminho(SB), E = 1.35;
    let sc = 84;
    if (fase === 'cai') sc = lerp(50, 92, saida(clamp(dt / 1.1)));
    if (fase === 'pendura') sc = 84;
    if (fase === 'lago') sc = lerp(84, HW - PH, suave(clamp((dt - 0.6) / (dur * 0.8))));
    if (fase === 'luz') sc = lerp(0, HW - PH, suave(clamp((dt - 0.3) / (dur * 0.85))));
    sc = Math.round(sc);
    const q7 = ((t - c.plano_ini) % 7 + 7) % 7, pul = onda7(t, c.plano_ini);
    R(0, 0, PW, PH, '#05040a');
    g.save(); g.translate(0, -sc);
    // a parede do fundo do poço (mais clara no alto, onde bate a luz das estrelas)
    { const gr = g.createLinearGradient(0, 0, 0, HW); gr.addColorStop(0, '#2a2140'); gr.addColorStop(0.35, '#171223'); gr.addColorStop(1, '#09070f'); g.fillStyle = gr; g.fillRect(LX - 10, -30, RX - LX + 20, HW + 60); }
    for (let y = 20; y < HW; y += 21) A(0.55, () => R(LX, y + (y * 7) % 5, RX - LX, 1, '#2e2440'));
    for (let i = 0; i < 90; i++) A(0.5, () => R(LX + hash(i, 201) * (RX - LX), hash(i, 202) * HW, 2 + hash(i, 206) * 3, 2, '#1b1527'));
    // o céu pela boca, lá no alto
    R(LX, -40, RX - LX, 44, '#0a0d22'); for (let i = 0; i < 26; i++) R(LX + hash(i, 203) * (RX - LX), -38 + hash(i, 204) * 40, 1, 1, '#e4e6f0');
    luz(() => { const gr = g.createLinearGradient(0, 0, 0, 340); gr.addColorStop(0, 'rgba(200,215,255,0.26)'); gr.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = gr; g.fillRect(LX, 0, RX - LX, 340); });
    // a escada: a massa de pedra embaixo de cada lance e os degraus (espelho + piso)
    for (let i = 0; i < LANCES; i++) {
      const a = caminho(i / LANCES + 1e-4), b = caminho((i + 1) / LANCES - 1e-4), sx = Math.sign(b.x - a.x);
      g.fillStyle = '#17111f'; g.beginPath(); g.moveTo(a.x - 6 * sx, a.y + 3); g.lineTo(b.x + 6 * sx, b.y + 3); g.lineTo(b.x + 6 * sx, b.y + 16); g.lineTo(a.x - 6 * sx, a.y + 16); g.fill();
      R(b.x - 12, b.y + 1, 24, 5, '#2e2540'); R(b.x - 12, b.y + 1, 24, 1, '#5a4e6c');   // o patamar da virada
    }
    const N = LANCES * 26, quebrou = fase !== 'luz' && !(fase === 'cai' && dt < 0.2);
    for (let j = 0; j <= N; j++) {
      const s = j / N; if (quebrou && Math.abs(s - SB) < 0.005) continue;
      const a = caminho(s);
      R(a.x - 4, a.y, 8, 5, '#3a3050'); R(a.x - 4, a.y, 8, 1, '#64587a'); A(0.7, () => R(a.x - 4, a.y + 5, 8, 2, '#0c0914'));
    }
    if (quebrou) { const a = caminho(SB); R(a.x - 4, a.y + 3, 3, 3, '#3a3050'); R(a.x + 2, a.y + 4, 2, 2, '#3a3050'); }   // o toco da laje
    // a câmara do lago, onde o poço abre
    g.fillStyle = '#05030b'; g.beginPath(); g.moveTo(LX - 10, 700); g.quadraticCurveTo(70, 735, 0, 748); g.lineTo(0, HW + 40); g.lineTo(PW, HW + 40); g.lineTo(PW, 748); g.quadraticCurveTo(410, 735, RX + 10, 700); g.fill();
    // a rocha dos dois lados, em primeiro plano, com a borda irregular e veios que acendem no pulso de 7 s
    for (const lado of [0, 1]) {
      R(lado ? RX + 4 : 0, -40, lado ? PW - RX : LX - 4, 750, '#0b0814');
      for (let y = -40; y < 705; y += 9) { const w = 3 + hash(y, 205 + lado) * 9; R(lado ? RX + 4 - w : LX - 4, y, w, 9, '#0b0814'); A(0.7, () => R(lado ? RX + 4 - w : LX - 5 + w, y, 1, 9, '#2a2140')); }
      for (let i = 0; i < 5; i++) { const x = lado ? RX + 30 + i * 28 : 20 + i * 26, y0 = 60 + i * 150 + lado * 70; A(0.12 + 0.45 * pul, () => seg({ x, y: y0 }, { x: x + Math.sin(i * 1.7) * 12, y: y0 + 80 }, 1, i % 3 ? '#38e0bd' : '#a77dff')); }
    }
    // o escuro que engole o fundo (menos quando o caminho acende)
    if (fase !== 'luz') { const gr = g.createLinearGradient(0, 280, 0, 760); gr.addColorStop(0, 'rgba(3,2,8,0)'); gr.addColorStop(1, 'rgba(3,2,8,0.78)'); g.fillStyle = gr; g.fillRect(0, 280, PW, 480); }
    else A(0.25, () => R(0, -40, PW, HW + 80, '#03020a'));
    // o lago: espelho preto, ondas lentas e as luzes 4·1·7 debaixo da água
    R(0, LAGO, PW, HW - LAGO + 40, '#020106');
    for (let y = LAGO + 2; y < HW + 10; y += 3) A(0.3, () => R(Math.sin(t * 0.8 + y * 0.3) * 3, y, PW, 1, '#0c1020'));
    for (const [n, gx, ini] of [[4, 170, 0], [1, 240, 1.6], [7, 310, 2.6]]) {
      const on = q7 > ini ? Math.exp(-(q7 - ini) * 0.9) : 0;
      for (let j = 0; j < n; j++) { const x = gx + (j - (n - 1) / 2) * 9, y = LAGO + 18 + Math.sin(j * 2.1) * 4; brilho(x, y, 20, '#38e0bd', 0.2 + on * 0.7); A(0.5 + on * 0.5, () => R(x - 1, y - 1, 3, 2, '#9ff5e2')); }
    }
    if (fase === 'lago' || fase === 'pendura') for (let i = 0; i < 3; i++) {   // as lascas da laje chegando na água
      const qq = ((t * 0.35 + i / 3) % 1), x = 236 + hash(i, 207) * 50;
      A((1 - qq) * 0.6, () => { g.strokeStyle = '#4f8a9a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, LAGO + 1, 4 + qq * 30, 1 + qq * 3, 0, 0, Math.PI * 2); g.stroke(); });
    }
    // o caminho aceso: luzes em cada degrau, acendendo do lago para cima, no ritmo 4·1·7
    if (fase === 'luz') {
      const frente = 1 - suave(clamp((dt - 0.2) / (dur * 0.75)));   // até onde já acendeu (1 = só o lago, 0 = até a boca)
      for (let j = 0; j <= N; j += 2) {
        const s = j / N; if (s < frente) continue;
        const gi = Math.floor(j / 2) % 12, ini = gi < 4 ? 0 : gi < 5 ? 1.6 : 2.6, on = q7 > ini ? Math.exp(-(q7 - ini) * 0.9) : 0, a = caminho(s);
        const nasce = clamp((s - frente) * 30);
        brilho(a.x, a.y - 1, 11, '#38e0bd', (0.25 + 0.6 * on) * nasce); A((0.6 + 0.4 * on) * nasce, () => R(a.x - 1, a.y - 1, 3, 1, '#bff8ff'));
      }
      // vocês dois lá em cima, debruçados na boca, com as lanternas para baixo
      for (const [x, quem] of [[226, 'voce'], [256, 'vinny']]) { circ(x, -2, 7, '#d8dbe6'); circ(x, -3, 6, '#f6f7fb'); R(x - 6, 2, 12, 3, PESSOA[quem].faixa); feixe(x, 6, Math.PI / 2, 260, 0.16, 0.18); }
    }
    // vocês dois (cai / estica / pendura / lago)
    if (fase !== 'luz') {
      const pend = { x: PV.x + 36 + Math.sin(t * 1.3) * 5, y: PV.y + 66 + Math.sin(t * 2.1) * 2 };   // pendurado no vazio, fora da escada
      let bx = pend.x, by = pend.y, poseB = 'cai', vx = PV.x + 7, poseV = 'agacha';
      if (fase === 'cai') {
        const q2 = clamp((dt - 0.2) / 0.75);
        bx = lerp(PB.x, pend.x, saida(q2)); by = lerp(PB.y, pend.y + 14, q2 * q2); poseB = q2 > 0 ? 'cai' : 'parado';
        vx = PV.x; poseV = q2 > 0.9 ? 'agacha' : 'parado';
      } else if (fase === 'estica') {
        const u = dt - 0.3;
        by = u < 0 ? lerp(pend.y - 24, pend.y, Math.pow(clamp(dt / 0.3), 2)) : pend.y + Math.exp(-u * 3) * Math.sin(u * 14) * 8;
        vx = PV.x + 7 * saida(clamp(u / 0.25));
      }
      const V = colono(vx, PV.y, t, { quem: 'voce', esc: E, pose: poseV, dir: 1, mao: poseV === 'agacha' ? { x: vx + 7, y: PV.y - 1 } : null });
      const B = colono(bx, by, t, { quem: 'vinny', esc: E, pose: poseB, fase: 1, dir: -1 });
      const cv = { x: vx + 1, y: PV.y - 13 * E }, cb = { x: bx, y: by - 15 * E }, frouxo = fase === 'cai' && dt < 0.8;
      g.strokeStyle = '#e2603b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cv.x, cv.y);
      g.quadraticCurveTo((cv.x + cb.x) / 2 + (frouxo ? 16 : 0), (cv.y + cb.y) / 2 + (frouxo ? 10 : 0), cb.x, cb.y); g.stroke();
      if (fase === 'cai' || fase === 'estica') for (let i = 0; i < 14; i++) {   // as lascas da laje caindo no vazio
        const u = dt - 0.15 - hash(i, 208) * 0.3; if (u < 0) continue;
        const x = PB.x - 4 + hash(i, 209) * 12 + (hash(i, 210) - 0.5) * 20 * u, y = PB.y + 2 + 220 * u * u;
        R(x, y, 2 + (i % 2), 2, '#4a3e5c');
      }
      feixe(V.lamp.x, V.lamp.y, 1.25, 150, 0.18, 0.22);
      const giro = fase === 'cai' ? t * 9 : fase === 'estica' ? 1.2 + Math.sin(t * 6) * 0.9 : t * 1.7;
      feixe(B.lamp.x, B.lamp.y, giro, fase === 'lago' ? 720 : 240, 0.12, fase === 'lago' ? 0.32 : 0.22);
      if (fase === 'lago') {
        const baixo = Math.pow(Math.max(0, Math.sin(giro)), 5);   // a cada volta da lanterna, o lago aparece
        luz(() => A(baixo, () => { g.fillStyle = 'rgba(255,244,200,0.3)'; g.beginPath(); g.ellipse(bx + Math.cos(giro) * 260, LAGO + 2, 46, 5, 0, 0, Math.PI * 2); g.fill(); }));
        g.strokeStyle = 'rgba(63,208,201,0.55)'; g.setLineDash([4, 5]); g.lineWidth = 1; g.beginPath(); g.moveTo(bx + 22, by + 4); g.lineTo(bx + 22, LAGO - 4); g.stroke(); g.setLineDash([]);
        rotulo('60 M', bx + 50, clamp((by + LAGO) / 2 - sc, 150, 215), COR.ciano, 22);
      }
    }
    for (let i = 0; i < 50; i++) { const y = (hash(i, 211) * HW + t * (8 + hash(i, 212) * 10)) % HW; A(0.3, () => R(LX + hash(i, 213) * (RX - LX), y, 1, 1, '#dfe8ff')); }   // poeira descendo no poço
    g.restore();
    const prof = Math.round((sc + PH / 2) / HW * 80);
    if (fase === 'lago' || fase === 'luz') rotulo('−' + prof + ' M', 446, 236, COR.ciano, 14);
  },
  saida(t, k, p, kf, c) {
    // em primeira pessoa, de dentro do capacete: a parede do poço desce na frente, a beira passa e aparece Marte de
    // noite (estrelas, dunas, Fobos, o vento levando poeira); as suas luvas agarram a beira; a fita e a trinca no
    // visor; o bafo embaça a parte de baixo; e à direita sobe o capacete do VinnY
    const dt = t - c.inicio, sobe = saida(clamp((dt - 0.3) / 2.4)), rimY = Math.round(lerp(-30, 214, sobe)), hz = rimY - 50;
    { const gr = g.createLinearGradient(0, hz - 170, 0, hz); gr.addColorStop(0, '#03020a'); gr.addColorStop(1, '#1c1126'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); }
    for (let i = 0; i < 240; i++) { const b = hash(i, 231), y = hz - 6 - hash(i, 233) * 240; if (y < rimY) A(0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + b) + i)), () => R(hash(i, 232) * PW, y, 1, 1, b > 0.9 ? '#ffffff' : '#8a8aa8')); }
    circ(402, hz - 120, 5, '#8a7a6a'); circ(401, hz - 121, 4, '#a89884');   // Fobos
    g.fillStyle = '#170d0c'; g.beginPath(); g.moveTo(0, hz + 6); for (let x = 0; x <= PW; x += 20) g.lineTo(x, hz - 4 + Math.sin(x * 0.02) * 7 + Math.sin(x * 0.05 + 1) * 3); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    g.fillStyle = '#21130e'; g.beginPath(); g.moveTo(0, hz + 22); for (let x = 0; x <= PW; x += 16) g.lineTo(x, hz + 16 + Math.sin(x * 0.03 + 2) * 5); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    for (let i = 0; i < 70; i++) A(0.5, () => R(hash(i, 234) * PW, hz + 24 + hash(i, 235) * 40, 3, 1, '#2e1a12'));
    // o VinnY subindo à direita, cortado pela beira
    const sobeB = saida(clamp((dt - 2.6) / 2.0));
    if (sobeB > 0) { g.save(); g.beginPath(); g.rect(0, 0, PW, rimY + 4); g.clip(); const B = colono(372, rimY + 62 - 38 * sobeB, t, { quem: 'vinny', esc: 3.0, pose: 'parado', dir: -1, fase: 1 }); g.restore(); brilho(B.lamp.x, B.lamp.y, 16, '#fff4c2', 0.7); }
    // a beira de pedra (geada pegando a luz das estrelas) e, abaixo dela, a parede de dentro do poço, bem perto
    const borda = (x) => rimY + hash(Math.floor(x / 12), 238) * 8 + Math.sin(x * 0.03) * 3;
    g.fillStyle = '#100a10'; g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 12) g.lineTo(x, borda(x)); g.lineTo(PW, PH); g.fill();
    for (let x = 0; x < PW; x += 12) { A(0.5, () => R(x, borda(x), 12, 1, '#a8b8d8')); A(0.25, () => R(x + 2, borda(x) + 2, 7, 1, '#6a7a9a')); }
    for (let j = 0; j < 14; j++) { const y = rimY + 12 + j * 18; if (y < PH) A(0.7, () => R(0, y, PW, 2, '#1c1424')); }
    for (let i = 0; i < 50; i++) { const y = rimY + 10 + hash(i, 239) * 300; if (y < PH) A(0.5, () => R(hash(i, 240) * PW, y, 4, 2, '#22192e')); }
    // as suas luvas: os braços vêm dos cantos de baixo e os dedos dobram por cima da beira
    const luva = (x, lado, a0) => {
      const u = saida(clamp((dt - a0) / 0.5)); if (u <= 0) return;
      const y = lerp(PH + 40, borda(x) - 6, u), bx = x + lado * 90;
      g.fillStyle = '#b8bdcb'; g.beginPath(); g.moveTo(x - 16, y + 14); g.lineTo(x + 16, y + 14); g.lineTo(bx + 34, PH + 10); g.lineTo(bx - 34, PH + 10); g.fill();
      A(0.6, () => seg({ x: x + lado * 8, y: y + 30 }, { x: bx + lado * 10, y: PH }, 3, '#9aa0b5'));
      rr(x - 18, y + 10, 36, 9, 3, '#7a7f96'); R(x - 18, y + 15, 36, 3, PESSOA.voce.faixa);
      rr(x - 17, y - 6, 34, 18, 6, '#d8dbe6'); for (let i = 0; i < 4; i++) { rr(x - 16 + i * 8, y - 12, 7, 12, 3, i % 2 ? '#c4c8d6' : '#e4e6f0'); R(x - 15 + i * 8, y - 3, 5, 1, '#9aa0b5'); }
      rr(x - lado * 20 - 4, y, 9, 12, 3, '#c4c8d6');   // o polegar
      if (u > 0.9) for (let i = 0; i < 6; i++) { const q = clamp((dt - a0 - 0.5) * 1.5 - hash(i, 241) * 0.3); A((1 - q) * 0.8, () => R(x - 12 + hash(i, 242) * 24, y + 6 + q * 50, 2, 2, '#4a3226')); }
    };
    luva(118, -1, 0.1); luva(352, 1, 0.45);
    vento(t, 70, 1.0, '#8a6a5a');
    // o visor por dentro: o bafo embaçando embaixo, a trinca e a fita no canto de cima à esquerda
    const bafo = 0.18 + 0.14 * Math.max(0, Math.sin(t * 2.4));
    { const gr = g.createRadialGradient(240, PH + 30, 10, 240, PH + 30, 170); gr.addColorStop(0, `rgba(230,236,248,${bafo})`); gr.addColorStop(1, 'rgba(230,236,248,0)'); g.fillStyle = gr; g.fillRect(0, 80, PW, PH); }
    A(0.55, () => { for (const [ax, ay, bx2, by2] of [[60, 40, 140, 22], [60, 40, 128, 74], [60, 40, 30, 110], [60, 40, 96, 0]]) seg({ x: ax, y: ay }, { x: bx2, y: by2 }, 1, '#dfe8ff'); });
    g.save(); g.translate(60, 40); g.rotate(-0.6); A(0.85, () => R(-46, -9, 92, 18, '#8a8fa0')); A(0.5, () => R(-46, -9, 92, 3, '#c4c8d6')); g.restore();
    if (dt > 3.4) rotulo('−80 °C', 150, 150, COR.ciano, 18);
  },
  degrau(t, k, p, kf, c) {
    // close numa laje entalhada: a poeira, a pegada da sola com o logo da Operação Marte Zero descendo, a sua bota do lado; a laje que trinca
    if (p.luva) {   // close: a luva espalmada na parede de rocha; as batidas chegam pela pedra (4·1·7), a luva treme e a poeira cai
      R(0, 0, PW, PH, '#120d1c');
      for (let j = 0; j < 13; j++) { const y = j * 22 + 4; A(0.8, () => R(0, y, PW, 2, '#1c1529')); A(0.6, () => R(0, y + 9, PW, 1, '#0a0711')); }
      for (let i = 0; i < 110; i++) A(0.6, () => R(hash(i, 221) * PW, hash(i, 222) * PH, 2 + hash(i, 223) * 5, 2, i % 3 ? '#1a1426' : '#271f36'));
      let bate = 0, tk = c.inicio + 0.6; const conta = [];
      if (p.vibra) for (const m of [4, 1, 7]) { let n = 0; for (let i = 0; i < m; i++) { if (t >= tk) { bate = Math.max(bate, Math.exp(-(t - tk) * 7)); n++; } tk += 0.32; } conta.push([m, n]); tk += 0.9; }
      const pul = onda7(t, c.plano_ini);
      for (let i = 0; i < 7; i++) A(0.1 + 0.3 * pul + 0.5 * bate, () => seg({ x: 20 + i * 72, y: hash(i, 224) * 60 }, { x: 40 + i * 72 + Math.sin(i) * 20, y: 150 + hash(i, 225) * 110 }, 1, i % 2 ? '#38e0bd' : '#a77dff'));
      const tr = (hash(Math.floor(t * 40), 226) - 0.5) * 3 * bate, gx = 240 + tr, gy = 150;
      g.save(); g.translate(gx, gy); g.scale(0.78, 0.78); g.translate(-gx, -gy);
      A(0.55, () => { g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(gx + 8, gy + 4, 66, 64, 0, 0, Math.PI * 2); g.fill(); });   // a sombra da mão na pedra
      // o antebraço descendo para fora do quadro, com as dobras do tecido
      g.fillStyle = '#c4c9d6'; g.beginPath(); g.moveTo(gx - 32, gy + 44); g.lineTo(gx + 32, gy + 44); g.lineTo(gx + 52, PH + 80); g.lineTo(gx - 40, PH + 80); g.fill();
      g.fillStyle = '#a4a9bc'; g.beginPath(); g.moveTo(gx + 22, gy + 44); g.lineTo(gx + 32, gy + 44); g.lineTo(gx + 52, PH + 80); g.lineTo(gx + 36, PH + 80); g.fill();
      for (let i = 0; i < 4; i++) A(0.6, () => seg({ x: gx - 26, y: gy + 70 + i * 22 }, { x: gx + 24, y: gy + 62 + i * 22 }, 2, '#aeb3c4'));
      // o punho: anel de metal e a faixa laranja
      rr(gx - 36, gy + 34, 72, 16, 4, '#7a7f96'); R(gx - 34, gy + 35, 68, 3, '#b8bccb'); R(gx - 36, gy + 44, 72, 4, PESSOA.voce.faixa);
      // a palma
      rr(gx - 32, gy - 26, 64, 66, 16, '#cfd3de'); rr(gx - 28, gy - 22, 24, 56, 10, '#e6e8f0'); R(gx + 20, gy - 16, 10, 50, '#b4b9c8');
      rr(gx - 18, gy + 4, 36, 22, 5, '#b8bccb'); for (const [ox, oy] of [[-14, 8], [14, 8], [-14, 22], [14, 22]]) R(gx + ox - 1, gy + oy - 1, 2, 2, '#7a7f96');   // o reforço da palma
      // os dedos abertos, encostados na pedra (com as juntas e a ponta emborrachada)
      for (const [ox, len, ang] of [[-24, 42, -0.16], [-8, 52, -0.05], [8, 50, 0.05], [23, 40, 0.17]]) {
        g.save(); g.translate(gx + ox, gy - 20); g.rotate(ang);
        A(0.5, () => rr(-5, -len + 2, 14, len + 4, 6, '#05030a'));   // a sombra do dedo
        rr(-7, -len, 14, len + 6, 6, '#d8dbe6'); R(3, -len + 5, 3, len - 4, '#b4b9c8'); R(-5, -len + 4, 3, len - 8, '#eef0f8');
        R(-6, -len * 0.62, 12, 1, '#9aa0b5'); R(-6, -len * 0.3, 12, 1, '#9aa0b5'); rr(-6, -len, 12, 6, 4, '#8a8fa4');
        g.restore();
      }
      g.save(); g.translate(gx - 30, gy + 16); g.rotate(-0.95); rr(-7, -36, 14, 40, 6, '#cfd3de'); R(3, -32, 3, 30, '#b4b9c8'); R(-6, -20, 12, 1, '#9aa0b5'); rr(-6, -36, 12, 6, 4, '#8a8fa4'); g.restore();   // o polegar
      g.restore();
      if (p.vibra) {
        for (let r = 0; r < 3; r++) A(bate * (1 - r / 3), () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(gx, gy - 6, 78 + r * 26 + (1 - bate) * 26, 70 + r * 24 + (1 - bate) * 24, 0, 0, Math.PI * 2); g.stroke(); });
        for (let i = 0; i < 18; i++) { const qq = ((t * 0.9 + hash(i, 227)) % 1); A(bate * 0.9 + 0.1, () => R(gx - 110 + hash(i, 228) * 220, gy - 90 + hash(i, 229) * 60 + qq * 120, 2, 2, '#5a4e6c')); }   // poeira que solta da parede
        // a contagem que a luva sente: 4 · 1 · 7
        let x = 172;
        conta.forEach(([m, n], gi) => { for (let i = 0; i < m; i++) { const on = i < n; R(x, 40, 6, 6, on ? COR.ouro : '#2a2238'); if (on) brilho(x + 3, 43, 8, '#ffc83d', 0.3); x += 9; } x += gi < 2 ? 12 : 0; });
      }
      luz(() => { const gr = g.createRadialGradient(150, 60, 10, 200, 120, 260); gr.addColorStop(0, 'rgba(255,244,200,0.2)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
      return;
    }
    R(0, 0, PW, PH, '#07050d');
    for (let j = 0; j < 14; j++) A(0.6, () => R(0, j * 10, PW, 1, '#140f1e'));
    const pul = onda7(t, c.plano_ini);
    for (let i = 0; i < 5; i++) A(0.15 + 0.4 * pul, () => seg({ x: 40 + i * 100, y: 0 }, { x: 60 + i * 100, y: 116 }, 1, i % 2 ? '#38e0bd' : '#a77dff'));
    const cai = p.quebra ? clamp((kf - 0.55) * 3) : 0;
    g.save(); if (cai) { g.translate(240, 150); g.rotate(cai * 0.18); g.translate(-240, -150 + cai * 30); }
    g.fillStyle = '#3a3050'; g.beginPath(); g.moveTo(20, 150); g.lineTo(460, 150); g.lineTo(430, 118); g.lineTo(50, 118); g.fill();
    R(20, 150, 440, 34, '#2e2540'); R(20, 184, 440, 4, '#0a0812');
    for (let i = 0; i < 140; i++) A(0.5, () => R(50 + hash(i, 71) * 380, 120 + hash(i, 72) * 28, 2, 1, '#5a4e6c'));   // poeira
    if (p.quebra) {   // a trinca que corre pela laje
      const n = Math.floor(clamp(kf * 1.8) * 12); let a = { x: 300, y: 118 };
      for (let i = 0; i < n; i++) { const b = { x: 300 - i * 7 + Math.sin(i * 2.3) * 6, y: 118 + i * 5.5 }; seg(a, b, 2, '#05040a'); a = b; }
    }
    g.restore();
    if (cai) for (let i = 0; i < 16; i++) A(1 - cai * 0.5, () => R(200 + hash(i, 73) * 120, 190 + cai * 60 * hash(i, 74) + (t * 40 % 20), 3, 3, '#3a3048'));
    if (p.pegada) {   // a sola de um traje da Operação Marte Zero, com a ponta para a câmera (descendo)
      const x0 = 190, y0 = 134;
      A(0.85, () => { g.fillStyle = '#1e1828'; g.beginPath(); g.ellipse(x0, y0, 15, 9, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x0 - 24, y0 - 2, 9, 6, 0, 0, Math.PI * 2); g.fill(); R(x0 - 22, y0 - 5, 16, 8, '#1e1828'); });
      for (let i = 0; i < 6; i++) A(0.7, () => R(x0 - 6 + i * 4, y0 - 6, 2, 12, '#2c2438'));
      A(0.9, () => { R(x0 - 29, y0 - 3, 3, 6, '#5a4e6c'); R(x0 - 25, y0 - 3, 1, 6, '#5a4e6c'); R(x0 - 23, y0 - 3, 3, 6, '#5a4e6c'); });   // o logo no calcanhar
      if (p.perto) rotulo('OMZ', x0 - 24, y0 - 22, COR.ouro, 12);
    }
    if (p.bota) {   // a sua perna vem do alto do quadro e a bota pousa do lado da pegada (vista de cima, como ela)
      const x0 = 268, y0 = lerp(96, 134, saida(clamp(kf * 1.6)));
      A(0.5, () => { g.fillStyle = '#05040a'; g.beginPath(); g.ellipse(x0 - 8, 140, 26, 7, 0, 0, Math.PI * 2); g.fill(); });   // a sombra na poeira
      R(x0 - 22, 0, 30, y0 - 6, '#d8dbe6'); R(x0 - 22, 0, 6, y0 - 6, '#b8bccb'); R(x0 - 22, y0 - 26, 30, 6, PESSOA.voce.faixa);
      R(x0 - 24, y0 - 14, 34, 8, '#9aa0b5');
      g.fillStyle = '#6b6f86'; g.beginPath(); g.ellipse(x0, y0, 17, 10, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x0 - 26, y0 - 2, 10, 7, 0, 0, Math.PI * 2); g.fill(); R(x0 - 26, y0 - 6, 20, 10, '#6b6f86');
      g.fillStyle = '#05040a'; g.beginPath(); g.moveTo(x0 + 13, y0 - 5); g.lineTo(x0 + 18, y0); g.lineTo(x0 + 13, y0 + 5); g.fill();   // o talho em V na ponta
      if (kf > 0.6) A(clamp((kf - 0.6) * 3), () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeRect(150, 118, 145, 30); g.setLineDash([]); rotulo('MESMO TALHO', 222, 106, COR.ouro, 12); });
    }
    if (p.cabo) {   // o cabo enrolado na laje; a ponta sobe até o nó no seu cinto (o traje entra pela direita do quadro)
      for (let r2 = 0; r2 < 5; r2++) { g.strokeStyle = r2 % 2 ? '#c24a2a' : '#e2603b'; g.lineWidth = 3; g.beginPath(); g.ellipse(140, 138, 40 - r2 * 6, 11 - r2 * 1.6, 0, 0, Math.PI * 2); g.stroke(); }
      const sob = saida(clamp(kf * 1.5)), nx = 330, ny = 86;
      R(300, 0, 180, 118, '#e4e6f0'); R(300, 0, 8, 118, '#c4c8d6'); R(300, 112, 180, 6, '#a4a9bc');   // o tronco do traje
      R(300, 74, 180, 18, '#4a4e64'); R(300, 74, 180, 3, '#6b6f86'); R(300, 96, 180, 6, PESSOA.voce.faixa);   // o cinto
      R(nx - 10, 70, 20, 26, '#9aa0b5'); R(nx - 6, 74, 12, 18, '#6b6f86');   // a fivela
      g.strokeStyle = '#e2603b'; g.lineWidth = 3; g.beginPath(); g.moveTo(176, 136); g.bezierCurveTo(230, 132, 270, 120 - 10 * sob, nx, ny); g.stroke();
      circ(nx, ny, 7, '#e2603b'); circ(nx, ny, 3, '#a2402b');   // o nó
      R(380, 92, 12, 40, '#2a2438'); R(382, 92, 8, 4, '#6b6f86');   // a bainha da faca no cinto
      rotulo('30 M DE CABO', 140, 168, COR.ouro, 14);
    }
    if (p.faca) {   // close: a luva segura a faca, a lâmina encostada no cabo esticado; ao soltar, a faca cai no escuro
      g.strokeStyle = '#e2603b'; g.lineWidth = 5; g.beginPath(); g.moveTo(PW, 30); g.lineTo(40, 250); g.stroke();
      g.strokeStyle = '#a2402b'; g.lineWidth = 1; g.beginPath(); g.moveTo(PW, 33); g.lineTo(40, 253); g.stroke();
      const tr = Math.sin(t * 22) * 1.2, solta = p.solta ? saida(clamp((kf - 0.35) * 1.8)) : 0;
      const kx = 262 + tr + solta * 50, ky = 128 + solta * 140;
      g.save(); g.translate(kx, ky); g.rotate(-0.48 + solta * 2.2);   // a faca: cabo escuro, guarda, lâmina com fio
      R(-44, -6, 40, 12, '#2a2438'); for (let i = 0; i < 4; i++) R(-40 + i * 9, -6, 2, 12, '#3a3352');
      R(-6, -9, 5, 18, '#6b6f86');
      g.fillStyle = '#dfe3ee'; g.beginPath(); g.moveTo(-1, -6); g.lineTo(52, -6); g.lineTo(64, 0); g.lineTo(52, 6); g.lineTo(-1, 6); g.fill();
      R(-1, 4, 53, 2, '#ffffff');
      g.restore();
      // a luva: o braço vem de baixo; o punho fechado em volta do cabo da faca (dedos atravessados); abre ao soltar
      const px = 262 + tr, py = 128;
      seg({ x: px - 30, y: py + 14 }, { x: 120, y: PH + 20 }, 30, '#d8dbe6'); seg({ x: px - 34, y: py + 18 }, { x: 128, y: PH + 20 }, 4, '#b8bccb');
      g.save(); g.translate(px, py); g.rotate(-0.48);
      R(-50, -4, 10, 24, PESSOA.voce.faixa);   // o punho do traje
      R(-42, -14 - solta * 6, 38, 28 + solta * 4, '#c4c8d6');
      for (let i = 0; i < 4; i++) R(-40 + i * 9, -15 - solta * 10, 8, solta > 0.3 ? 10 : 30, i % 2 ? '#aeb3c4' : '#d8dbe6');   // os dedos
      R(-46, -18, 12, 9, '#aeb3c4');   // o polegar por cima
      g.restore();
    }
    luz(() => { const gr = g.createRadialGradient(230, 140, 10, 230, 140, 220); gr.addColorStop(0, 'rgba(255,244,200,0.22)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
  },
  caderno(t, k, p, kf, c) {
    // o caderno do Batata aberto na luva, sob a lanterna: a sua letra anotando; na página de trás, um aviso que já estava lá
    R(0, 0, PW, PH, '#05040a');
    const pul = onda7(t, c.plano_ini);
    for (let i = 0; i < 6; i++) A(0.12 + 0.3 * pul, () => seg({ x: 20 + i * 90, y: 0 }, { x: 40 + i * 90, y: PH }, 1, i % 2 ? '#38e0bd' : '#a77dff'));
    const treme = Math.sin(t * 9) * 0.6;
    R(96, 190 + treme, 70, 60, '#b8bccb'); R(314, 190 - treme, 70, 60, '#b8bccb'); R(92, 236, 78, 10, PESSOA.voce.faixa); R(310, 236, 78, 10, PESSOA.voce.faixa);   // as luvas
    const dp = t - c.plano_ini, vira = p.vira ? clamp(dp / 1.4) : 0, verso = vira >= 1 || !!p.direto;
    R(116, 34 + treme, 248, 204, '#cfc3a4');
    R(120, 38 + treme, 240, 196, verso ? '#e2d6b6' : '#e9dfc4');
    for (let y = 58; y < 230; y += 14) A(0.6, () => R(124, y + treme, 232, 1, '#9fb4d8'));
    R(146, 38 + treme, 1, 196, '#d88a8a');
    g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    if (!verso) {
      const linhas = p.linhas || [], quantas = p.vira ? linhas.length : Math.min(linhas.length, dp * 0.9 + 0.2);
      g.font = 'italic bold 13px serif'; g.fillStyle = '#23305a';
      linhas.forEach((l, i) => { if (i < quantas) { const parcial = i + 1 > quantas ? l.slice(0, Math.floor((quantas - i) * l.length)) : l; g.fillText(parcial, 152, (linhas.length > 4 ? 58 : 70) + i * (linhas.length > 4 ? 20 : 28) + treme); } });
      if (vira > 0) {   // a folha virando
        const w = 240 * (1 - vira);
        R(360 - w, 38 + treme, w, 196, '#d8ccac'); A(0.4, () => R(360 - w, 38 + treme, 3, 196, '#8a7a5a'));
      }
    } else {
      const aviso = p.aviso || '', u = clamp((dp - (p.direto ? 0.3 : 1.8)) / 2.2), n = Math.floor(u * aviso.length);
      g.font = 'italic bold 22px serif'; g.fillStyle = '#1f3a8a';
      const palavras = aviso.slice(0, n).split(' '), l1 = palavras.slice(0, 3).join(' '), l2 = palavras.slice(3).join(' ');
      g.fillText(l1, 156, 112 + treme); g.fillText(l2, 156, 150 + treme);
      if (p.letra && u >= 1) { g.font = 'italic 12px serif'; g.fillStyle = '#23305a'; g.fillText(typeof p.letra === 'string' ? p.letra : '(a sua letra)', typeof p.letra === 'string' ? 214 : 250, 200 + treme); }
    }
    g.restore();
    luz(() => { const gr = g.createRadialGradient(240, 130, 10, 240, 130, 200); gr.addColorStop(0, 'rgba(255,244,200,0.1)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
  },
  borda(t, k, p, kf, c) {
    // a superfície de novo, de noite: a boca da claraboia, o vento, e a dez passos um traje sentado com a lanterna acesa
    R(0, 0, PW, PH, '#05040c');
    for (let i = 0; i < 180; i++) R(hash(i, 101) * PW, hash(i, 102) * 150, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
    g.fillStyle = '#1a0f0c'; g.beginPath(); g.moveTo(0, 160); g.quadraticCurveTo(240, 150, PW, 162); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    for (let i = 0; i < 50; i++) A(0.5, () => R(hash(i, 103) * PW, 165 + hash(i, 104) * 100, 3, 1, '#2a1812'));
    if (p.luzNorte) {   // lá longe, no norte: uma luz que pisca a cada 7 s
      const on = onda7(t, c.plano_ini);
      brilho(392, 157, p.perto ? 44 : 18, '#38e0bd', 0.15 + on * 0.8); A(0.4 + on * 0.6, () => R(391, 156, 3, 2, '#bff8ff'));
    }
    if (p.marcas && LT.parte >= 6) for (let i = 0; i < 14; i++) {   // duas trilhas de pegadas do traje até o horizonte
      const u = i / 14, e = lerp(1.5, 0.25, Math.pow(u, 0.6));
      for (const [lado, o] of [[-1, { v: true }], [1, {}]]) { const x = lerp(318 + lado * 12, 392 + lado * 2, Math.pow(u, 0.7)) + (i % 2 ? 3 : -3) * e, y = lerp(238, 160, Math.pow(u, 0.7)); marcaBota(x, y, -Math.PI / 2 - 0.5, e, o); }
    }
    else if (p.marcas) for (let s2 = 0; s2 < 40; s2++) {   // do traje até o horizonte, as duas linhas em zigue-zague
      const u = s2 / 40, x = lerp(310, 390, Math.pow(u, 0.7)), y = lerp(232, 160, Math.pow(u, 0.7)), w = lerp(10, 1, u), dz = (s2 % 2 ? 1 : -1) * w * 0.5;
      A(1 - u * 0.6, () => { R(x - w + dz, y, Math.max(1, w * 0.5), 1, '#4f2a1c'); R(x + w + dz, y, Math.max(1, w * 0.5), 1, '#4f2a1c'); });
    }
    g.fillStyle = '#020104'; g.beginPath(); g.ellipse(120, 236, 120, 26, 0, 0, Math.PI * 2); g.fill();   // a boca da claraboia
    if (p.pegadaV) {   // no começo das marcas, uma pegada com o talho em V da sua bota
      const x0 = 336, y0 = 222, ac = clamp((t - c.inicio - 1.0) / 1.5);
      A(0.9, () => { g.fillStyle = '#0d0806'; g.beginPath(); g.ellipse(x0, y0, 9, 4, -0.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x0 - 12, y0 + 6, 6, 3, -0.5, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = '#4f2a1c'; g.beginPath(); g.moveTo(x0 + 6, y0 - 4); g.lineTo(x0 + 11, y0 - 3); g.lineTo(x0 + 8, y0 + 1); g.fill();
      A(ac, () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 2]); g.lineWidth = 1; g.strokeRect(x0 - 22, y0 - 10, 38, 22); g.setLineDash([]); });
      if (ac > 0.5) rotulo('TALHO EM V', x0 - 3, y0 - 18, COR.ouro, 12);
    }
    A(0.3, () => { g.fillStyle = '#c8d7ff'; g.beginPath(); g.ellipse(120, 238, 70, 10, 0, 0, Math.PI * 2); g.fill(); });
    if (p.buracoLuz) {   // lá de baixo, por onde vocês vieram, sobe luz onde antes só tinha escuro
      const a = clamp((t - c.inicio - 0.8) / 2.5) * (0.85 + 0.15 * onda7(t, c.plano_ini));
      brilho(120, 236, 90, '#38e0bd', 0.55 * a); A(a, () => { g.fillStyle = '#9ff5e2'; g.beginPath(); g.ellipse(120, 237, 80, 14, 0, 0, Math.PI * 2); g.fill(); });
      luz(() => { const gr = g.createLinearGradient(0, 236, 0, 60); gr.addColorStop(0, `rgba(120,240,210,${0.35 * a})`); gr.addColorStop(1, 'rgba(120,240,210,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(40, 236); g.lineTo(200, 236); g.lineTo(170, 60); g.lineTo(70, 60); g.fill(); });
    }
    R(0, 258, PW, PH, '#1a0f0c');
    const tx = 300, ty = 226;
    if (p.semPegadas) {   // as suas pegadas vindo da boca; em volta do traje, a poeira lisa, sem marca nenhuma
      for (let i = 0; i < 9; i++) { const u = i / 9, x = lerp(150, 270, u), y = lerp(244, 234, u) + (i % 2 ? 3 : -3); A(0.8, () => { g.fillStyle = '#0d0806'; g.beginPath(); g.ellipse(x, y, 5, 2, 0, 0, Math.PI * 2); g.fill(); }); }
      A(0.7 + 0.25 * Math.sin(t * 3), () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 2]); g.lineWidth = 2; g.beginPath(); g.ellipse(tx, ty + 2, 30, 8, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); });
      rotulo('NENHUMA PEGADA', tx, ty + 26, COR.ouro, 13);
    }
    let T2 = null;
    if (p.caido) girado(300, 236, -Math.PI / 2, () => { colono(300, 236, 0, { quem: LT.parte % 2 ? 'vinny' : 'voce', esc: 1.6, pose: 'parado' }); });   // o traje vazio caído de lado
    if (p.traje) T2 = colono(tx, ty + 6, t * 0.02, { quem: LT.parte % 2 ? 'vinny' : 'voce', esc: 1.7, pose: 'agacha', dir: -1, fase: 2 });   // sentado de lado, imóvel
    if (T2) { const m = { x: tx - 16, y: ty - 2 }; R(m.x - 2, m.y - 9, 3, 12, '#6b6f86'); R(m.x - 5, m.y - 11, 9, 3, '#6b6f86'); }   // a chave inglesa encostada na luva
    if (p.luz || p.traje) {
      const a = p.chega ? clamp((t - c.inicio - 1.5) / 1) : 1;
      const lp = T2 ? T2.lamp : { x: tx - 6, y: ty - 30 }; brilho(lp.x, lp.y, 18, '#fff1c8', 0.8 * a);
      luz(() => { const gr = g.createLinearGradient(lp.x, lp.y, 120, 220); gr.addColorStop(0, `rgba(255,241,200,${0.3 * a})`); gr.addColorStop(1, 'rgba(255,241,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(lp.x, lp.y); g.lineTo(40, 236); g.lineTo(180, 250); g.fill(); });
    }
    const sobe = p.chega ? saida(clamp(kf * 1.6)) : 1;   // vocês saindo de dentro da boca
    g.save(); g.beginPath(); g.rect(0, 0, PW, 236); g.clip();
    const V = colono(110, 262 - 30 * sobe, t, { quem: 'voce', esc: 1.7, pose: 'parado', olha: p.chega ? 'cima' : null });
    colono(146, 266 - 30 * sobe, t, { quem: 'vinny', esc: 1.7, pose: 'parado', fase: 1 });
    g.restore();
    feixe(V.lamp.x, V.lamp.y, p.traje ? -0.15 : -0.5, 160, 0.14, 0.18);
    vento(t, 40, 0.8, '#7a5a4a');
  },
  trajeVazio(t, k, p, kf, c) {
    // o traje que tomba leve: o visor escuro por dentro, a faixa verde e o nome no peito, o relógio parado no pulso
    R(0, 0, PW, PH, '#05040c'); for (let i = 0; i < 80; i++) R(hash(i, 111) * PW, hash(i, 112) * 90, 1, 1, '#8a8aa0');
    R(0, 196, PW, PH, '#1f120d'); for (let i = 0; i < 60; i++) A(0.6, () => R(hash(i, 113) * PW, 198 + hash(i, 114) * 72, 4, 1, '#2e1a12'));
    const af = p.afunda, tc = t - c.inicio, on7 = onda7(t, c.inicio + 2.8);
    if (af === 'buraco') {   // onde estava o traje: um funil na areia e, lá no fundo, a luz verde de 7 em 7 s
      g.fillStyle = '#0a0604'; g.beginPath(); g.ellipse(250, 214, 96, 26, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#140c08', '#0e0806', '#080504', '#050302', '#030201'][i]; g.beginPath(); g.ellipse(250, 214 + i * 2, 96 - i * 18, 26 - i * 5, 0, 0, Math.PI * 2); g.fill(); }
      luz(() => { g.fillStyle = 'rgba(255,236,190,0.16)'; g.beginPath(); g.ellipse(250, 212, 150, 44, 0, 0, Math.PI * 2); g.fill(); });
      g.strokeStyle = '#8a5a3a'; g.lineWidth = 2; g.beginPath(); g.ellipse(250, 213, 97, 27, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      brilho(250, 222, 90, '#38e0bd', 0.3 + 0.9 * on7); A(0.4 + 0.6 * on7, () => R(244, 219, 12, 4, '#bff8ff'));
      for (let i = 0; i < 26; i++) { const q = (t * 0.5 + i / 26) % 1, a = hash(i, 118) * Math.PI * 2; A(0.7 * (1 - q), () => R(250 + Math.cos(a) * 92 * (1 - q * 0.8), 214 + Math.sin(a) * 24 * (1 - q * 0.8) + q * 6, 2, 2, '#6e4430')); }
      marcaBota(130, 236, 0.2, 1.6); marcaBota(380, 240, -0.1, 1.6, { v: true });
      feixe(30, 30, 0.62, 300, 0.12, 0.3); feixe(460, 40, 2.62, 300, 0.1, 0.24); vento(t, 30, 0.7, '#7a5a4a'); return;
    }
    let jx = 0, dy = 0;
    if (af === 'treme') jx = (hash(Math.floor(t * 30), 501) - 0.5) * 4 * clamp(tc / 1.2);
    if (af === 'puxa') { const q = clamp((tc - 0.3) / 2.0); dy = 190 * q * q; jx = (hash(Math.floor(t * 30), 502) - 0.5) * 5 * (1 - q); }
    if (af) {
      brilho(255, 200, 80, '#38e0bd', (af === 'puxa' ? 0.5 : 0.15) + 0.5 * onda7(t, c.inicio + 0.4));
      g.strokeStyle = '#4a2c1e'; g.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const q = (tc * 0.9 + i / 4) % 1; A(1 - q, () => { g.beginPath(); g.ellipse(255, 200, 60 + q * 170, 8 + q * 20, 0, 0, Math.PI * 2); g.stroke(); }); }
      g.save(); g.beginPath(); g.rect(0, 0, PW, 199); g.clip(); g.translate(jx, dy);
    }
    const ang = p.tomba ? -0.4 * saida(clamp((kf - 0.25) * 2.4)) - (kf > 0.25 && kf < 0.7 ? Math.sin((kf - 0.25) * 30) * 0.03 * (0.7 - kf) : 0) : -0.4;
    const pr = (x, y) => { const dx = x - 250, dy = y - 196; return { x: 250 + Math.cos(ang) * dx - Math.sin(ang) * dy, y: 196 + Math.sin(ang) * dx + Math.cos(ang) * dy }; };
    g.save(); g.translate(250, 196); g.rotate(ang); g.translate(-250, -196);
    R(190, 104, 26, 72, '#b8bccb');   // mochila
    R(210, 96, 90, 100, '#e4e6f0'); R(210, 96, 90, 5, '#f6f7fb'); R(288, 96, 12, 100, '#a4a9bc');
    R(210, 140, 90, 12, '#4ed37a');
    seg({ x: 296, y: 110 }, { x: 350, y: 168 }, 16, '#e4e6f0');   // o braço
    circ(255, 70, 34, '#d8dbe6'); circ(253, 68, 30, '#f6f7fb');   // o capacete
    g.fillStyle = '#0a0c1c'; g.beginPath(); g.ellipse(260, 74, 21, 23, 0, 0, Math.PI * 2); g.fill();
    if (p.visor) {   // a sua lanterna entra no visor: só o forro, ninguém
      luz(() => { const gr = g.createRadialGradient(260, 74, 2, 260, 74, 22); gr.addColorStop(0, 'rgba(255,244,200,0.4)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(236, 50, 48, 48); });
      for (let i = 0; i < 4; i++) A(0.5, () => R(248 + i * 7, 88, 5, 3, '#2a2e48'));
    }
    if (p.gelo) for (let i = 0; i < 46; i++) { const a = hash(i, 115) * Math.PI * 2, r = Math.sqrt(hash(i, 116)) * 19; A(0.5 + 0.4 * hash(i, 117), () => R(260 + Math.cos(a) * r, 74 + Math.sin(a) * r * 1.1, 2, 2, '#e8f8ff')); }
    A(0.35, () => R(246, 58, 8, 4, '#ffffff'));
    if (p.nome) { R(220, 116, 70, 18, '#f6f7fb'); R(220, 116, 70, 2, '#ffffff'); }   // a plaquinha no peito
    if (p.hora) { R(330, 156, 52, 30, '#3a3352'); R(333, 159, 46, 24, '#07060f'); }
    g.restore();
    if (p.nome) { const q = pr(255, 125); rotulo('VINNY', q.x, q.y, '#1e2440', 34); }
    if (p.hora) { const q = pr(356, 171); rotulo('02:24', q.x, q.y, Math.floor(t * 1.6) % 2 ? '#7a2a2a' : COR.alerta, 26); }
    if (af) {
      g.restore();
      if (af === 'puxa') {   // o funil: a areia escorrendo para dentro e espirrando para cima
        const q = clamp((tc - 0.3) / 2.0);
        g.fillStyle = '#0a0604'; g.beginPath(); g.ellipse(255, 202, 40 + q * 60, 6 + q * 14, 0, 0, Math.PI * 2); g.fill();
        for (let j = 0; j < 40; j++) { const u = (t * 1.6 + j / 40) % 1, lado = hash(j, 503) - 0.5; A((1 - u) * 0.9, () => R(255 + lado * (80 + q * 120) * (1 - u * 0.5), 200 - u * (50 + 40 * hash(j, 504)) + u * u * 50, 3, 3, j % 3 ? '#8a5a3a' : '#5a3a28')); }
        if (q > 0.9) brilho(255, 205, 120, '#38e0bd', (1 - q) * 8);
        if (p.boca && q > 0.55) { const z = clamp((q - 0.55) / 0.45); g.save(); g.beginPath(); g.ellipse(255, 202, 40 + q * 60, 6 + q * 14, 0, 0, Math.PI * 2); g.clip(); for (let j = 0; j < 14; j++) { const b = j / 14 * Math.PI * 2; seg({ x: 255 + Math.cos(b) * 70 * z, y: 206 + Math.sin(b) * 16 * z }, { x: 255 + Math.cos(b) * 40 * z, y: 206 + Math.sin(b) * 9 * z }, 2, '#d8f8f0'); } brilho(255, 206, 50 * z, '#38e0bd', 0.9 * z); g.restore(); }
      } else for (let j = 0; j < 24; j++) { const u = (t * 2.2 + j / 24) % 1; A(1 - u, () => R(170 + hash(j, 505) * 180, 198 - Math.sin(u * Math.PI) * 8, 2, 2, '#8a5a3a')); }
    }
    vento(t, 30, 0.7, '#7a5a4a');
    feixe(30, 30, 0.55, 260, 0.2, 0.16);   // a sua lanterna
  },
  // ---------------------------------------------------------------- Parte 6 (você = VinnY, as pegadas que vêm do norte)
  pegadas(t, k, p, kf, c) {
    // close no chão de noite, sob a lanterna: a trilha sobe a tela rumo ao norte. As pegadas SEMPRE têm a ponta
    // virada para a câmera (vieram do norte); só no 'seta: volta' isso é apontado.
    R(0, 0, PW, PH, '#120a08');
    for (let i = 0; i < 160; i++) A(0.7, () => R(hash(i, 201) * PW, hash(i, 202) * PH, 3, 1, i % 3 ? '#24140e' : '#2e1a12'));
    luz(() => { const gr = g.createRadialGradient(240, 190, 10, 240, 190, 240); gr.addColorStop(0, 'rgba(255,236,190,0.3)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    const passo = (i, lado, tx) => { const u = i / 10, e = lerp(2.6, 0.6, u); return { x: 240 + tx * lerp(1, 0.3, u) + lado * 7 * e, y: lerp(196, 34, Math.pow(u, 0.85)), e }; };
    const trilhas = p.par ? [[-80, { v: true }], [80, { remendo: true }]] : [[0, { remendo: true }]];
    const angP = p.frente ? -Math.PI / 2 : Math.PI / 2;
    trilhas.forEach(([tx, o], j) => { for (let i = 9; i >= 0; i--) { const q = passo(i + j * 0.5, i % 2 ? 1 : -1, tx); marcaBota(q.x, q.y, angP, q.e, o); } });
    if (p.frente) {   // frescas: grãos ainda escorrendo para dentro das marcas da frente
      for (let i = 6; i <= 9; i++) { const q = passo(i, i % 2 ? 1 : -1, 0); for (let j = 0; j < 4; j++) { const u = ((t * 1.5 + j / 4 + i * 0.3) % 1); A(1 - u, () => R(q.x + (hash(i, j) - 0.5) * 10 * q.e, q.y - 6 * q.e + u * 6 * q.e, 1, 1, '#c08a5a')); } }
      rotulo(p.tres ? '3 PASSOS · PARA · 3 PASSOS' : 'FRESCAS · PARA O SUL', 240, 18, COR.ouro, 14);
      if (p.tres) for (let i = 0; i < 3; i++) { const q = passo(3 + i, i % 2 ? 1 : -1, 0); A(0.5 + 0.5 * Math.sin(t * 5 + i), () => { g.strokeStyle = COR.ouro; g.lineWidth = 1; g.beginPath(); g.ellipse(q.x, q.y, 11 * q.e, 8 * q.e, 0, 0, Math.PI * 2); g.stroke(); }); }
    }
    const perto = passo(0, -1, p.par ? 80 : 0);
    if (p.par) {   // a outra trilha: do seu tamanho
      const a = clamp((t - c.inicio - 0.8) / 1.2);
      A(a, () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 2]); g.lineWidth = 1; g.strokeRect(perto.x - 20, perto.y - 22, 40, 44); g.setLineDash([]); });
      if (a > 0.5) rotulo('DO SEU TAMANHO', perto.x, perto.y - 32, COR.ouro, 13);
      const b = passo(0, -1, -80); rotulo('TALHO EM V', b.x, b.y - 32, '#c9ced9', 11);
    }
    if (p.encaixa) {   // a sua bota descendo em cima da pegada: encaixa
      const u = saida(clamp(kf * 1.8)), esc = lerp(1.3, 1, u);
      A(0.35 * u, () => marcaBota(perto.x + 3, perto.y + 3, Math.PI / 2, perto.e * esc, { cor: '#000000' }));
      solaBota(perto.x, perto.y - (1 - u) * 40, Math.PI / 2, perto.e * esc, PESSOA.voce.faixa);
      if (u > 0.97) { const f = clamp((t - c.inicio - 1.6) / 0.6); A(f * (0.6 + 0.4 * Math.sin(t * 6)), () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(perto.x, perto.y, 24, 30, 0, 0, Math.PI * 2); g.stroke(); }); if (f > 0.5) rotulo(p.remendo ? 'REMENDO · SOL 12' : 'ENCAIXA', perto.x + 70, perto.y - 20, COR.ouro, 15); }
    }
    if (p.seta === 'volta') {   // as pegadas vêm do norte: acendem uma a uma, de lá para cá
      const tr = p.par ? 80 : 0, cic = ((t - c.plano_ini) * 1.6) % 13;
      for (let i = 9; i >= 0; i--) { const at = Math.exp(-Math.pow(cic - (9 - i), 2) * 1.2); if (at < 0.02) continue; const q = passo(i, i % 2 ? 1 : -1, tr); A(at, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(q.x, q.y, 10 * q.e, 7 * q.e, 0, 0, Math.PI * 2); g.stroke(); }); brilho(q.x, q.y, 14 * q.e, '#ffc83d', at * 0.6); }
    }
    if (p.seta === 'volta') {
      const q = (t * 0.6) % 1;
      for (let i = 0; i < 8; i++) { const u = ((i / 8 + q) % 1), y = lerp(40, 236, u); A(Math.sin(u * Math.PI), () => { R(330 - 1, y, 3, 8, COR.ouro); R(326, y + 6, 11, 2, COR.ouro); R(328, y + 8, 7, 2, COR.ouro); }); }
      rotulo('NORTE', 330, 26, '#38e0bd', 14); rotulo('VÊM DE LÁ', 400, 140, COR.ouro, 16);
      const a = clamp((t - c.inicio - 0.6) / 1);
      if (a > 0) { rotulo('CALCANHAR', perto.x - 60, perto.y - 20, '#c9ced9', 12); rotulo('PONTA', perto.x - 60, perto.y + 20, '#c9ced9', 12); }
    }
    if (p.furo) {   // vendo pelo buraco no gelo do visor
      g.fillStyle = '#d8e4ee'; g.beginPath(); g.rect(0, 0, PW, PH); g.arc(240, 160, 62, 0, Math.PI * 2); g.fill('evenodd');
      for (let i = 0; i < 260; i++) { const a = hash(i, 205) * Math.PI * 2, r = 62 + hash(i, 206) * 14; A(0.7, () => R(240 + Math.cos(a) * r, 160 + Math.sin(a) * r, 2, 2, '#ffffff')); }
      brilho(240, 228, 40, '#ff8a3d', 0.3);
    }
    vento(t, 18, 0.4, '#5a3a2a');
  },
  chave(t, k, p, kf, c) {
    // a chave inglesa do traje vazio: você pega da luva dele; depois olha; depois entende o que ela pode ser
    R(0, 0, PW, PH, '#07050a'); for (let i = 0; i < 60; i++) R(hash(i, 221) * PW, hash(i, 222) * 90, 1, 1, '#8a8aa0');
    R(0, 150, PW, PH, '#1f120d'); for (let i = 0; i < 90; i++) A(0.6, () => R(hash(i, 223) * PW, 152 + hash(i, 224) * 118, 4, 1, '#2e1a12'));
    luz(() => { const gr = g.createRadialGradient(260, 190, 10, 260, 190, 200); gr.addColorStop(0, 'rgba(255,236,190,0.28)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    const braco = (mx, my) => { seg({ x: -30, y: 300 }, { x: mx - 20, y: my + 24 }, 30, '#c9ced9'); seg({ x: -30, y: 296 }, { x: mx - 18, y: my + 20 }, 24, '#e4e6f0'); R(mx - 44, my + 10, 22, 26, PESSOA.voce.faixa); g.fillStyle = '#9aa0b5'; g.beginPath(); g.ellipse(mx, my, 26, 20, -0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = '#b8bccb'; g.beginPath(); g.ellipse(mx - 2, my - 3, 21, 15, -0.3, 0, Math.PI * 2); g.fill(); };
    if (p.bate) {   // a luva sobe e desce com a chave: o primeiro tique
      const tb = c.fim - 0.25, d = t - tb, sob = d < 0 ? saida(clamp((t - c.inicio) / 1.5)) * (1 - clamp(-d < 0.35 ? (0.35 + d) / 0.35 : 0)) : 0;
      const my = 170 - sob * 34;
      if (d >= 0) { const q = clamp(d / 0.9); A(1 - q, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(300, 236, 10 + q * 120, 4 + q * 30, 0, Math.PI, Math.PI * 2); g.stroke(); }); for (let i = 0; i < 8; i++) A(1 - q, () => R(300 + (hash(i, 225) - 0.5) * 60 * q, 230 - hash(i, 226) * 30 * q, 2, 2, '#9a6a4a')); rotulo('TIC', 300, 120, COR.ouro, 34); }
      chaveInglesa(296, my + 30 + (d >= 0 ? 22 : 0), 1.25, 2.0); braco(270, my + (d >= 0 ? 22 : 0));
      return;
    }
    if (p.olha) {   // a chave na sua luva, perto do visor: o brilho da lanterna correndo pelo metal
      chaveInglesa(250, 130, -0.5 + Math.sin(t * 0.8) * 0.06, 4.2);
      const q = (t * 0.35) % 1; luz(() => A(0.5, () => { g.save(); g.translate(250, 130); g.rotate(-0.5); R(-60 + q * 140, -8, 6, 16, '#fff4c2'); g.restore(); }));
      braco(200, 170); return;
    }
    // pegando: a luva do traje vazio no chão, a chave encostada nela; a sua luva vem e leva
    const gx = 340, gy = 206;
    seg({ x: PW + 30, y: 150 }, { x: gx + 24, y: gy - 6 }, 26, '#d8dbe6'); R(gx + 10, gy - 22, 22, 26, '#4ed37a');
    g.fillStyle = '#a4a9bc'; g.beginPath(); g.ellipse(gx, gy, 24, 15, 0.2, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) R(gx - 26 + i * 2, gy - 6 + i * 4, 10, 4, '#8a8fa4');
    for (let i = 0; i < 26; i++) A(0.6, () => R(gx - 20 + hash(i, 227) * 40, gy - 14 + hash(i, 228) * 10, 2, 2, '#e8f8ff'));   // geada na luva dele
    const vai = saida(clamp(kf * 2)), volta = saida(clamp((kf - 0.55) * 2.5));
    const mx = lerp(lerp(120, 290, vai), 170, volta), my = lerp(lerp(120, 196, vai), 140, volta);
    if (volta > 0) chaveInglesa(mx + 16, my + 8, -0.3, 2.2); else chaveInglesa(gx - 46, gy - 4, -1.2, 2.2);
    braco(mx, my);
  },
  fobos(t, k, p, kf, c) {
    // céu de Marte de noite: Fobos nasce no OESTE (esquerda) e corre para o LESTE; vocês dois andando lá embaixo
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#05040c'); gr.addColorStop(0.7, '#141022'); gr.addColorStop(1, '#2a1818'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 200; i++) R(hash(i, 231) * PW, hash(i, 232) * 190, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
    const u = clamp((t - c.plano_ini) * 0.022 + (p.cruza ? 0.32 : 0.06)), ang = Math.PI * (1 - u), fx = 240 + Math.cos(ang) * 210, fy = 200 - Math.sin(ang) * 150;
    if (p.cruza) { g.strokeStyle = '#4a4466'; g.setLineDash([3, 5]); g.lineWidth = 1; g.beginPath(); g.ellipse(240, 200, 210, 150, 0, Math.PI, Math.PI * 2); g.stroke(); g.setLineDash([]); rotulo('OESTE', 40, 180, '#c9ced9', 14); rotulo('LESTE', 440, 180, '#c9ced9', 14); }
    brilho(fx, fy, 26, '#c9b8a8', 0.25);
    g.save(); g.translate(fx, fy); g.rotate(0.4 + u);
    g.fillStyle = '#9a8a7a'; g.beginPath(); g.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d8c8b8'; g.beginPath(); g.ellipse(-2, -1, 8, 5, 0, 0, Math.PI * 2); g.fill();
    circ(3, 1, 2.2, '#8a7a6a'); circ(-4, -2, 1.2, '#8a7a6a'); g.restore();
    rotulo('FOBOS', fx, fy + 22, '#c9ced9', 13);
    g.fillStyle = '#140c0c'; g.beginPath(); g.moveTo(0, 214); for (let x = 0; x <= PW; x += 8) g.lineTo(x, 214 - Math.sin(x * 0.02 + 1) * 6); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    for (let i = 0; i < 14; i++) { const x = ((i * 36 - t * 10) % (PW + 36) + PW + 36) % (PW + 36); marcaBota(x, 238 + (i % 2 ? 3 : -2), Math.PI, 0.8, { cor: '#070403' }); }
    const V = colono(260, 236, t, { quem: 'voce', pose: 'anda', esc: 1.3 }), B = colono(214, 236, t, { quem: 'vinny', pose: 'anda', esc: 1.3, fase: 1.6 });
    g.strokeStyle = '#c9ced9'; g.lineWidth = 1; g.beginPath(); g.moveTo(252, 220); g.quadraticCurveTo(237, 228, 222, 220); g.stroke();
    feixe(V.lamp.x, V.lamp.y, 0.2, 120, 0.12, 0.14); feixe(B.lamp.x, B.lamp.y, 0.2, 120, 0.12, 0.14);
    vento(t, 20, 0.4, '#5a4040');
  },
  corrida(t, k, p, kf, c) {
    // você dispara para a luz: câmera de lado acompanhando, chão passando rápido, o cabo esticado vibrando e o Batata
    // arrastado atrás, de calcanhar fincado, levantando poeira
    ceu(true, 0.03, t); const desl = t * 210, chao = 228;
    dunas(PH * 0.52, t, [COR.duna2, COR.duna], desl * 0.15);
    R(0, chao, PW, PH - chao, '#2e1c18'); R(0, chao, PW, 2, '#4a2c22');
    for (let i = 0; i < 26; i++) { const x = ((i * 23 - desl) % (PW + 23) + PW + 23) % (PW + 23); R(x, chao + 6 + (i % 4) * 9, 8 + (i % 3) * 4, 1, '#1a0e0a'); }
    for (let i = 0; i < 10; i++) { const x = ((i * 54 - desl) % (PW + 54) + PW + 54) % (PW + 54); marcaBota(x, chao + 12 + (i % 2 ? 4 : -2), Math.PI, 1.3); }
    for (let i = 0; i < 30; i++) { const x = ((hash(i, 401) * PW * 2 - t * 520) % (PW + 80) + PW + 80) % (PW + 80) - 40; A(0.18 + 0.2 * hash(i, 402), () => R(x, 30 + hash(i, 403) * 190, 22 + hash(i, 404) * 30, 1, '#c9a888')); }   // linhas de velocidade
    const on = onda7(t); brilho(PW + 10, 120, 90, '#38e0bd', 0.15 + on * 0.6);   // a luz do norte, logo ali na frente
    const girado = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); f(); g.restore(); };
    const vx = 330 + Math.sin(t * 2.2) * 8, bx = 150 + Math.sin(t * 3.1) * 5;
    // o Batata: tronco para trás, braço esticado segurando o cabo, os pés derrapando
    let B;
    girado(bx, chao, -0.32, () => { B = colono(bx, chao, t * 0.6, { quem: 'vinny', pose: 'estende', esc: 2.4, dir: 1, mao: { x: bx + 30, y: chao - 44 }, fase: 2 }); });
    for (let i = 0; i < 16; i++) { const q = (t * 3 + i / 16) % 1; A(0.7 * (1 - q), () => R(bx + 10 - q * 70 + hash(i, 405) * 6, chao - 3 - q * 26 - hash(i, 406) * 10 * q, 3 + q * 3, 3 + q * 3, '#8a5a3a')); }
    // você: inclinado para a frente, passada longa e rápida; um calor estranho em volta (a euforia)
    let V;
    girado(vx, chao, 0.24, () => { V = colono(vx, chao, t * 2.4, { quem: 'voce', pose: 'anda', esc: 2.4, dir: 1 }); });
    brilho(vx, chao - 40, 70, '#ffb050', 0.12 + 0.1 * Math.sin(t * 5));
    for (let i = 0; i < 10; i++) { const q = (t * 2.6 + i / 10) % 1; A(0.6 * (1 - q), () => R(vx - 10 - q * 80, chao - 2 - q * 16 + hash(i, 241) * 4, 3, 3, '#9a6a4a')); }
    // o cabo: reto, tenso, tremendo
    const a = { x: B.mao.x, y: B.mao.y }, b = { x: vx - 10, y: chao - 40 };
    cabo(a, b, Math.sin(t * 60) * 1.5);
    feixe(V.lamp.x, V.lamp.y, 0.15, 200, 0.12, 0.18); feixe(B.lamp.x, B.lamp.y, -0.1, 150, 0.12, 0.12);
    vento(t, 60, 1.4, '#7a5a4a');
  },
  vala(t, k, p, kf, c) {
    // corte de lado: o planalto à esquerda, a vala à direita (sem fundo à vista). 'cai': a beira desmorona, você gira no
    // ar e o cabo dá o tranco que arrasta o Batata até a beira; 'pendura': você balança contra a parede, a lanterna
    // apontando para um escuro sem fim; 'puxa': ele te puxa em três puxões, um palmo de cada vez
    const topo = 120, E = 252, ANC = { x: E + 3, y: topo + 1 }, L = 96;
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#05040c'); gr.addColorStop(0.45, '#140f20'); gr.addColorStop(1, '#000000');
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 140; i++) R(hash(i, 411) * PW, hash(i, 412) * 110, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
    // a parede do outro lado, quase sumindo no escuro
    g.fillStyle = '#120a0a'; g.beginPath(); g.moveTo(PW, topo - 6); g.lineTo(430, topo - 4); for (let y = topo; y < PH; y += 12) g.lineTo(424 + hash(y, 413) * 12, y); g.lineTo(PW, PH); g.fill();
    A(0.8, () => { const gv = g.createLinearGradient(0, topo + 20, 0, PH); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gv; g.fillRect(E, topo, PW - E, PH - topo); });
    // o planalto e a parede de cá, com saliências
    g.fillStyle = '#2a1a14'; g.beginPath(); g.moveTo(0, topo); g.lineTo(E, topo);
    for (let y = topo; y <= PH; y += 10) g.lineTo(E + 4 + Math.sin(y * 0.21) * 4 + hash(y, 414) * 5, y);
    g.lineTo(0, PH); g.fill();
    R(0, topo, E, 2, '#4a2c22');
    for (let i = 0; i < 70; i++) A(0.5, () => R(hash(i, 251) * E, topo + 6 + hash(i, 252) * 150, 4 + hash(i, 415) * 6, 1, '#3a2218'));
    for (let y = topo + 30; y < PH; y += 34) R(E - 6 + hash(y, 416) * 6, y, 12, 3, '#3a2620');   // saliências
    const pend = (a, len) => ({ x: ANC.x + Math.sin(a) * len, y: ANC.y + Math.cos(a) * len });
    const girado = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); f(); g.restore(); };
    const pedras = (n, ini, sem) => { for (let i = 0; i < n; i++) { const d = t - ini - hash(i, sem) * 1.2; if (d < 0) continue; const y = topo + 5 + 60 * d * d, x = E + 6 + hash(i, sem + 1) * 26 + d * 8; if (y > PH) continue; A(clamp(1 - (y - topo) / 160), () => R(x, y, 2 + hash(i, sem + 2) * 3, 2 + hash(i, sem + 3) * 2, '#5a3a2a')); } };
    const fase = p.puxa ? 'puxa' : p.pendura ? 'pendura' : 'cai';
    let V, B, preso, bx;
    if (fase === 'cai') {
      const corre = clamp(kf / 0.32), cai = clamp((kf - 0.32) / 0.56), tranco = clamp((kf - 0.88) / 0.12);
      // a beira cede: um bloco se solta e despenca
      const bl = clamp((kf - 0.28) / 0.72);
      g.save(); g.translate(E - 10, topo + 12 + 150 * bl * bl); g.rotate(bl * 1.4);
      g.fillStyle = '#3a2218'; g.beginPath(); g.moveTo(-14, -12); g.lineTo(14, -12); g.lineTo(10, 10); g.lineTo(-10, 8); g.fill(); g.restore();
      if (kf < 0.3) { g.strokeStyle = '#120a08'; g.lineWidth = 1; g.beginPath(); g.moveTo(E - 22, topo); g.lineTo(E - 18, topo + 8 * clamp(kf / 0.28)); g.lineTo(E - 24, topo + 16 * clamp(kf / 0.28)); g.stroke(); }
      R(E - 24, topo, 26, 14 * clamp((kf - 0.28) * 8), '#05040a');   // o buraco que ficou na beira
      pedras(14, c.inicio + 0.6, 417);
      // você: chega correndo, o pé some, gira no ar
      if (cai <= 0) { const x = lerp(170, E - 12, saida(corre)); V = colono(x, topo, t * 2.4, { quem: 'voce', pose: 'anda', esc: 1.6 }); }
      else {
        const q = saida(cai), x = lerp(E - 8, ANC.x + 20, q), y = lerp(topo, ANC.y + L - 6, q * q), ang = q * 2.6;
        girado(x, y - 22, ang, () => { V = colono(x, y, t * 3, { quem: 'voce', pose: 'cai', esc: 1.6 }); });
        if (tranco > 0) { brilho(ANC.x, ANC.y, 30, '#ffffff', 1 - tranco); A(1 - tranco, () => R(ANC.x - 6, ANC.y - 2, 12, 4, '#ffffff')); }
      }
      // o Batata: vem atrás, é arrancado para a frente e cai de joelhos perto da beira
      bx = lerp(lerp(90, 150, corre), 214, saida(clamp((kf - 0.86) / 0.14)));
      B = tranco > 0 ? colono(bx, topo, t, { quem: 'vinny', pose: 'agacha', esc: 1.6, mao: { x: bx + 18, y: topo - 14 } })
        : colono(bx, topo, t * 2, { quem: 'vinny', pose: 'anda', esc: 1.6, fase: 2 });
      if (tranco > 0) for (let i = 0; i < 18; i++) { const q = clamp(tranco * 1.5 - hash(i, 418) * 0.3); A(1 - q, () => R(bx - 10 + (hash(i, 419) - 0.3) * 60 * q, topo - 2 - hash(i, 420) * 26 * q, 3, 3, '#8a5a3a')); }
      preso = V.mao || { x: ANC.x + 20, y: ANC.y + 40 };
      const mb = tranco > 0 ? { x: bx + 18, y: topo - 14 } : { x: bx + 8, y: topo - 20 };
      g.strokeStyle = '#e4e6f0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mb.x, mb.y);
      const vc = { x: V ? (cai > 0 ? lerp(E - 8, ANC.x + 20, saida(cai)) : lerp(170, E - 12, saida(corre))) : 0, y: 0 };
      if (tranco > 0 || cai > 0.95) { g.lineTo(ANC.x, ANC.y); g.lineTo(ANC.x + 20, ANC.y + L - 40); }
      else g.quadraticCurveTo((mb.x + vc.x) / 2, topo + 14, vc.x - 6, cai > 0 ? lerp(topo - 24, ANC.y + L - 40, saida(cai) ** 2) : topo - 24);
      g.stroke();
      feixe(V.lamp.x, V.lamp.y, cai > 0 ? 0.6 + saida(cai) * 2.6 : 0.1, 170, 0.13, 0.2);
      feixe(B.lamp.x, B.lamp.y, 0.3, 140, 0.13, 0.14);
      return;
    }
    // pendurado / sendo puxado
    const d0 = t - c.inicio;
    let len = L, ang;
    if (fase === 'pendura') {
      const quique = Math.exp(-d0 * 3.2) * Math.sin(d0 * 16) * 9;   // o tranco: o corpo quica no cabo
      len = L + quique; ang = 0.2 + 0.16 * Math.sin(d0 * 1.5) * Math.exp(-d0 * 0.12);
    } else {   // três puxões: um palmo, mais um, mais um
      const passo = (a) => saida(clamp((kf - a) / 0.2));
      const sobe = (passo(0.08) + passo(0.42) + passo(0.74)) / 3;
      len = lerp(L, 34, sobe); ang = lerp(0.18, 0.1, sobe) + 0.03 * Math.sin(d0 * 2);
    }
    const P = pend(ang, len);
    // pedrinhas soltas pelos pés, caindo no escuro
    for (let i = 0; i < 10; i++) { const per = 1.6 + hash(i, 421) * 1.4, dd = ((d0 + hash(i, 422) * per) % per); const y = P.y + 4 + 70 * dd * dd; if (y < PH) A(clamp(1 - dd / per), () => R(P.x - 4 + hash(i, 423) * 10, y, 2, 2, '#5a3a2a')); }
    girado(P.x, P.y - 24, -ang * 0.8, () => { V = colono(P.x, P.y + 20, t * (fase === 'puxa' ? 1.4 : 0.9), { quem: 'voce', pose: fase === 'puxa' ? 'sobe' : 'cai', esc: 1.6, olha: 'cima' }); });
    // a sua lanterna aponta para baixo: o feixe some no escuro sem achar o fundo
    feixe(V.lamp.x, V.lamp.y, Math.PI / 2 + 0.25 * Math.sin(t * 0.9), 220, 0.12, 0.16);
    for (let i = 0; i < 16; i++) { const yy = V.lamp.y + 20 + ((hash(i, 424) * 200 + t * 14) % 200); A(0.25 * (1 - (yy - V.lamp.y) / 230), () => R(V.lamp.x - 14 + hash(i, 425) * 28 + Math.sin(t + i) * 3, yy, 1, 1, '#fff4c2')); }
    // o Batata de joelhos na beira, inclinado para trás, as duas mãos no cabo
    const puxao = fase === 'puxa' ? Math.max(0, ...[0.08, 0.42, 0.74].map((a) => Math.sin(clamp((kf - a) / 0.2) * Math.PI))) : 0;
    bx = 208 - puxao * 10;
    girado(bx, topo, -0.22 - puxao * 0.25, () => { B = colono(bx, topo, t, { quem: 'vinny', pose: 'agacha', esc: 1.6, mao: { x: bx + 20 - puxao * 8, y: topo - 15 } }); });
    for (let i = 0; i < 6; i++) R(bx - 40 - i * 12, topo - 1, 8, 1, '#1a0e0a');   // o rastro de joelho no chão
    const mb = B.mao || { x: bx + 20, y: topo - 15 };
    const vib = (fase === 'pendura' ? Math.exp(-d0 * 1.5) * 2 : 0.6) * Math.sin(t * 55);
    seg(mb, { x: mb.x - 14, y: mb.y + 6 }, 1.5, '#e4e6f0');   // a sobra enrolada no braço
    cabo(mb, ANC, vib);
    const cint = { x: P.x, y: P.y - 6 };
    cabo(ANC, cint, vib);
    A(0.5 + 0.5 * Math.sin(t * 20), () => R(ANC.x - 3, ANC.y - 1, 6, 3, '#ffffff'));   // o cabo raspando na beira
    if (fase === 'puxa') for (let i = 0; i < 8; i++) { const q = (t * 1.7 + i / 8) % 1; A(1 - q, () => R(ANC.x + hash(i, 256) * 6, ANC.y + q * 50, 2, 2, '#5a3a2a')); }
    feixe(B.lamp.x, B.lamp.y, 0.9, 150, 0.13, 0.15);
  },
  barracaNorte(t, k, p, kf, c) {
    // a luz do norte: uma baliza piscando 4·1·7 e, do lado dela, a barraca de vocês, inteira, acesa por dentro
    R(0, 0, PW, PH, '#05040c'); for (let i = 0; i < 180; i++) R(hash(i, 261) * PW, hash(i, 262) * 130, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
    const on = pisca417(t - c.plano_ini);
    if (p.topo) {   // do alto da última duna: lá embaixo, só a luz
      g.fillStyle = '#120a08'; g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(240, 120, PW, 150); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
      g.fillStyle = '#1e120e'; g.beginPath(); g.moveTo(0, 230); g.quadraticCurveTo(160, 196, 300, 240); g.lineTo(300, PH); g.lineTo(0, PH); g.fill();
      brilho(330, 168, 40, '#38e0bd', 0.15 + on * 0.85); A(0.3 + on * 0.7, () => R(329, 167, 3, 3, '#bff8ff'));
      const V = colono(120, 226, t, { quem: 'voce', esc: 1.8, pose: 'parado' }); colono(170, 232, t, { quem: 'vinny', esc: 1.8, pose: 'parado', fase: 1 });
      feixe(V.lamp.x, V.lamp.y, 0.35, 200, 0.12, 0.12); vento(t, 30, 0.6, '#5a4040'); return;
    }
    if (p.soBaliza) {   // close na baliza: grande, no meio, a luz batendo na areia a cada piscada
      g.fillStyle = '#1a100c'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(240, 186, PW, 202); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
      for (let i = 0; i < 60; i++) A(0.5, () => R(hash(i, 263) * PW, 204 + hash(i, 264) * 70, 4, 1, '#2a1812'));
      const cx = 240, topoB = 92;
      A(on, () => { g.fillStyle = 'rgba(56,224,189,0.35)'; g.beginPath(); g.ellipse(cx, 236, 150, 24, 0, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = '#0d0806'; g.beginPath(); g.ellipse(cx, 238, 22, 5, 0, 0, Math.PI * 2); g.fill();
      seg({ x: cx, y: 238 }, { x: cx, y: topoB + 14 }, 5, '#9aa0b5'); R(cx - 2, topoB + 14, 2, 224 - topoB, '#c9ced9');
      R(cx - 12, topoB, 24, 16, '#6b6f86'); R(cx - 12, topoB, 24, 2, '#9aa0b5'); R(cx - 9, topoB + 6, 18, 3, '#e2603b');
      R(cx - 16, 150, 32, 10, '#e4e6f0'); rotulo('OMZ', cx, 155, '#1e2440', 9);
      circ(cx, topoB - 8, 10, on ? '#c8fff6' : '#1e4a4a'); if (on) { brilho(cx, topoB - 8, 120, '#38e0bd', 1); brilho(cx, topoB - 8, 30, '#ffffff', 0.8); }
      if (p.compara) {
        const caixa = (x, txt, aceso, cor) => { R(x - 74, 36, 148, 96, '#0d0b16'); R(x - 74, 36, 148, 2, cor); seg({ x, y: 120 }, { x, y: 76 }, 3, '#9aa0b5'); circ(x, 70, 6, aceso ? cor : '#2a2a2a'); if (aceso) brilho(x, 70, 30, cor, 0.8); rotulo(txt, x, 150, cor, 22); };
        A(0.85, () => R(0, 0, PW, PH, '#05040c'));
        caixa(120, 'SUL · A CADA 2 s', Math.floor(t) % 2 === 0, '#ffe58a'); caixa(360, 'NORTE · 4 · 1 · 7', on, '#38e0bd');
        rotulo('27 KM', 240, 84, '#c9ced9', 20); seg({ x: 200, y: 96 }, { x: 280, y: 96 }, 1, '#6b6f86');
      } else rotulo('4 · 1 · 7', cx, 44, '#38e0bd', 22);
      vento(t, 26, 0.5, '#5a4040');
      return;
    }
    g.fillStyle = '#1a100c'; g.beginPath(); g.moveTo(0, 168); g.quadraticCurveTo(240, 150, PW, 170); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    for (let i = 0; i < 60; i++) A(0.5, () => R(hash(i, 263) * PW, 172 + hash(i, 264) * 100, 4, 1, '#2a1812'));
    const tx = 240, ty = 222, bx = 362, by = 218;
    if (!p.soBaliza) {
      const dim = p.quieto ? 0.45 + 0.1 * Math.sin(t * 2) : 1, luzDentro = 0.85 * dim;
      brilho(tx, ty - 30, 120, '#ffcf80', 0.25 * luzDentro);
      g.fillStyle = '#c8b694'; g.beginPath(); g.ellipse(tx, ty, 74, 58, 0, Math.PI, 0); g.fill();
      A(luzDentro, () => { const gl = g.createRadialGradient(tx, ty - 26, 4, tx, ty - 20, 70); gl.addColorStop(0, '#ffe8b0'); gl.addColorStop(1, 'rgba(232,200,140,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(tx, ty, 74, 58, 0, Math.PI, 0); g.fill(); });
      for (let i = 1; i < 4; i++) { g.strokeStyle = '#8a7a5e'; g.lineWidth = 1; g.beginPath(); g.ellipse(tx, ty, 74 * i / 4, 58, 0, Math.PI, 0); g.stroke(); }
      R(tx - 70, ty - 2, 140, 3, '#6a5a44');
      // o remendo de fita na costura do teto (o furo do sol 12)
      for (let i = 0; i < 3; i++) R(tx - 30 - i * 2, ty - 50 + i * 3, 22 + i * 3, 3, '#9aa0b5');
      if (p.remendo) { A(0.6 + 0.4 * Math.sin(t * 4), () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 2]); g.strokeRect(tx - 40, ty - 58, 46, 20); g.setLineDash([]); }); rotulo('REMENDO · SOL 12', tx - 20, ty - 72, COR.ouro, 13); }
      if (p.sombras) {   // duas sombras sentadas na lona, a lanterna entre elas
        const sombra = (sx, fala, alt) => { A(0.55 * dim, () => { const bob = fala ? Math.abs(Math.sin(t * 7)) * 1.5 : 0; g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(sx, ty - 14 - alt * 0.4, 13, 16 + alt * 0.4, 0, 0, Math.PI * 2); g.fill(); circ(sx, ty - 36 - alt - bob, 9, '#3a2418'); }); };
        const lev = p.levanta ? saida(clamp(kf * 1.4)) : 0;
        sombra(tx - 28, p.fala === 'batata', 0);
        sombra(lerp(tx + 30, tx + 6, lev), p.fala === 'vinny', lev * 16);
        A(0.8 * dim, () => R(tx - 2, ty - 46, 4, 6, '#fff4c2'));
        if (p.levanta && kf > 0.75) { const z = clamp((kf - 0.75) * 4); R(tx - 1, ty - 40 * z, 2, 40 * z, '#fff8d8'); brilho(tx, ty - 20, 18 * z, '#fff4c2', 0.6 * z); }
      }
      if (p.piso) { const a = clamp((t - c.inicio - 0.8) / 1); R(tx - 74, ty, 148, 6, '#3a3352'); R(tx - 74, ty, 148, 1, '#9aa0b5'); A(a, () => { g.strokeStyle = COR.ouro; g.setLineDash([3, 2]); g.strokeRect(tx - 80, ty - 4, 160, 14); g.setLineDash([]); }); if (a > 0.5) rotulo('PISO · INTEIRO', tx, ty + 26, COR.ouro, 14); }
      if (p.surge) A(clamp(1 - (t - c.inicio - 0.6) * 0.7), () => R(0, 0, PW, PH, '#05040c'));
    }
    // a baliza: a mesma das duas que vocês trouxeram, piscando no ritmo das batidas
    seg({ x: bx, y: by + 4 }, { x: bx, y: by - 36 }, 2, '#9aa0b5'); R(bx - 4, by - 42, 8, 6, '#6b6f86');
    circ(bx, by - 44, 4, on ? '#bff8ff' : '#1e4a4a'); if (on) brilho(bx, by - 44, 40, '#38e0bd', 0.9);
    if (p.compara) {
      const caixa = (x, txt, aceso, cor) => { R(x - 70, 20, 140, 70, '#0d0b16'); R(x - 70, 20, 140, 2, cor); seg({ x, y: 80 }, { x, y: 50 }, 2, '#9aa0b5'); circ(x, 46, 4, aceso ? cor : '#2a2a2a'); if (aceso) brilho(x, 46, 20, cor, 0.7); rotulo(txt, x, 108, cor, 17); };
      caixa(120, 'SUL · A CADA 2 s', Math.floor(t) % 2 === 0, '#ffe58a'); caixa(360, 'NORTE · 4 · 1 · 7', on, '#38e0bd');
    }
    // vocês dois, de costas, olhando
    const V = colono(70, 300, t, { quem: 'voce', esc: 2.4, costas: true }); colono(130, 306, t, { quem: 'vinny', esc: 2.4, costas: true, fase: 1 });
    feixe(V.lamp.x, V.lamp.y, p.piso ? 0.2 : -0.3, 220, 0.1, p.piso ? 0.22 : 0.1);
    vento(t, 26, 0.5, '#5a4040');
  },
  // ---------------------------------------------------------------- Parte 6 r2: a coisa debaixo da areia
  perseguicao(t, k, p, kf, c) {
    const fase = p.fase || 'longe', tc = t - c.inicio, on7 = onda7(t, c.inicio + 0.6);
    // um monte de areia que anda por baixo do chão: lombada com rachaduras verdes, areia espirrando na cabeça
    const cabeca = (x, y, e, forca) => {
      brilho(x, y, 26 * e + 8, '#38e0bd', (0.12 + 0.7 * on7) * forca);
      for (let j = 0; j < 22; j++) {
        const q = (t * 1.9 + j / 22) % 1, lado = hash(j, 611) - 0.5;
        A((1 - q) * 0.85, () => R(x + lado * 22 * e * (0.4 + q), y - (q * 26 - q * q * 20) * e * (0.6 + forca), (2 + hash(j, 612) * 2) * e, (2 + hash(j, 612) * 2) * e, j % 3 ? '#8a5a3a' : '#5a3a28'));
      }
      for (let j = 0; j < 5; j++) { const a = -Math.PI * (0.15 + 0.7 * hash(j, 613)); A(0.35 + 0.65 * on7, () => seg({ x, y }, { x: x + Math.cos(a) * 16 * e, y: y - Math.sin(a) * -4 * e + 2 * e }, Math.max(1, e), '#38e0bd')); }
    };
    if (fase === 'longe' || fase === 'levanta') {
      // olhando para trás, para o sul, pela trilha de pegadas: lá na trilha, a areia se mexe sozinha
      ceu(true, 0.04, t); dunas(146, t, ['#24150f', '#1a0f0b'], 40);
      R(0, 168, PW, PH - 168, '#1a0f0b'); for (let i = 0; i < 70; i++) A(0.5, () => R(hash(i, 601) * PW, 170 + hash(i, 602) * 100, 3 + hash(i, 603) * 5, 1, '#2a1812'));
      const trilha = (u) => { const w = 1 - u, v = Math.pow(w, 1.25); return { x: 240 + v * 36 + Math.sin(u * 5) * 14 * w, y: 152 + 132 * v, e: 0.16 + 1.7 * v }; };
      const perto = p.perto, u0 = fase === 'longe' ? lerp(0.84, 0.77, kf) : perto ? lerp(0.46, 0.22, saida(kf)) : lerp(0.7, 0.46, kf);
      const forca = fase === 'longe' ? 0.7 : 1;
      for (let i = 0; i < 44; i++) {   // as pegadas (as que a coisa já passou por cima ficam desmanchadas)
        const u = i / 44 * 0.97, P = trilha(u), lado = i % 2 ? 1 : -1, apagada = u > u0 + 0.01;
        A(apagada ? 0.18 : 0.9, () => marcaBota(P.x + lado * 5 * P.e, P.y, -Math.PI / 2 + lado * 0.08, P.e * 0.9));
      }
      for (let i = 14; i >= 0; i--) {   // a lombada: mais alta na cabeça, baixando para trás
        const u = u0 + 0.2 * (fase === 'longe' ? 0.35 : 1) * i / 14; if (u > 0.985) continue;
        const P = trilha(u), alt = (1 - i / 14) * forca, r = 13 * P.e + 2, h = (4 + 9 * alt) * P.e + 1.5;
        g.fillStyle = i ? '#3a2418' : '#5a3a26'; g.beginPath(); g.ellipse(P.x, P.y + 1, r, h, 0, Math.PI, 0); g.fill();
        g.strokeStyle = '#7a4e34'; g.lineWidth = Math.max(1, P.e); g.beginPath(); g.ellipse(P.x, P.y + 1, r, h, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        A(0.4 * alt, () => R(P.x - r * 0.6, P.y - h * 0.8, r * 1.2, Math.max(1, P.e * 0.6), '#7a5236'));
        if (i % 3 === 1) A((0.2 + 0.8 * on7) * alt, () => R(P.x - r * 0.3, P.y - h * 0.4, r * 0.6, Math.max(1, P.e * 0.5), '#38e0bd'));
      }
      const H = trilha(u0), arco = [];
      for (let i = 0; i <= 16; i++) { const P = trilha(u0 + i * 0.009), lev = Math.sin(Math.PI * i / 16) * (0.8 + 0.2 * Math.sin(t * 3)); arco.push({ x: P.x, y: P.y - lev * 26 * P.e * forca + 2 * P.e }); }
      verme(arco, 7 * H.e * (0.8 + 0.4 * forca), t, { t7: c.inicio + 0.6, cabeca: false });
      cortinaAreia(arco, 7 * H.e, t, H.y);
      const T2 = trilha(u0 + 16 * 0.009); jorro(H.x, H.y, 0.5 * forca, t, 1, H.e * 0.6); jorro(T2.x, T2.y, 0.3 * forca, t, 7, T2.e * 0.5);
      // vocês dois de costas, as lanternas procurando a cabeça do monte
      const V = colono(64, 300, t, { quem: 'voce', esc: 2.4, costas: true }), B = colono(416, 306, t, { quem: 'vinny', esc: 2.4, costas: true, fase: 1 });
      for (const L of [V, B]) feixe(L.lamp.x, L.lamp.y, Math.atan2(H.y - L.lamp.y, H.x - L.lamp.x), 240, 0.1, fase === 'longe' ? 0.08 : 0.16);
      vento(t, 30, 0.6, '#5a4040');
      return;
    }
    if (fase === 'corre') {
      // de lado, correndo para a barraca: o chão rasga logo atrás das suas botas
      ceu(true, 0.03, t); const desl = t * 230, chao = 232;
      dunas(PH * 0.53, t, [COR.duna2, COR.duna], desl * 0.15);
      R(0, chao, PW, PH - chao, '#2e1c18'); R(0, chao, PW, 2, '#4a2c22');
      for (let i = 0; i < 26; i++) { const x = ((i * 23 - desl) % (PW + 23) + PW + 23) % (PW + 23); R(x, chao + 6 + (i % 4) * 9, 8 + (i % 3) * 4, 1, '#1a0e0a'); }
      for (let i = 0; i < 30; i++) { const x = ((hash(i, 621) * PW * 2 - t * 560) % (PW + 80) + PW + 80) % (PW + 80) - 40; A(0.15 + 0.2 * hash(i, 622), () => R(x, 30 + hash(i, 623) * 190, 22 + hash(i, 624) * 30, 1, '#c9a888')); }
      // a barraca chegando pela direita, acesa por dentro, a baliza piscando
      const tx = lerp(PW + 90, 418, saida(clamp(kf * 1.15))), on = pisca417(t);
      brilho(tx, chao - 22, 70, '#ffcf80', 0.25); g.fillStyle = '#c8b694'; g.beginPath(); g.ellipse(tx, chao, 46, 38, 0, Math.PI, 0); g.fill();
      A(0.7, () => { g.fillStyle = '#ffe8b0'; g.beginPath(); g.ellipse(tx, chao, 30, 26, 0, Math.PI, 0); g.fill(); });
      seg({ x: tx + 58, y: chao }, { x: tx + 58, y: chao - 30 }, 2, '#9aa0b5'); circ(tx + 58, chao - 33, 3, on ? '#bff8ff' : '#1e4a4a'); if (on) brilho(tx + 58, chao - 33, 30, '#38e0bd', 0.9);
      // vocês: o Batata na frente puxando o cabo, você logo atrás
      const bx = 300 + Math.sin(t * 2.6) * 6, vx = 222 + Math.sin(t * 2.1 + 1) * 8;
      let B, V;
      girado(bx, chao, 0.22, () => { B = colono(bx, chao, t * 2.5, { quem: 'vinny', pose: 'anda', esc: 2.4, dir: 1, fase: 2 }); });
      girado(vx, chao, 0.28, () => { V = colono(vx, chao, t * 2.7, { quem: 'voce', pose: 'anda', esc: 2.4, dir: 1 }); });
      cabo({ x: bx - 8, y: chao - 40 }, { x: vx + 8, y: chao - 40 }, Math.sin(t * 40) * 1.2);
      feixe(V.lamp.x, V.lamp.y, 0.1, 200, 0.12, 0.15); feixe(B.lamp.x, B.lamp.y, 0.05, 200, 0.12, 0.15);
      // o rasgo: uma onda de areia vindo da esquerda, a cabeça encostando nos seus calcanhares
      const hx = vx - 34 + Math.sin(t * 3.3) * 10;
      for (let x = -10; x < hx; x += 3) {
        const u = clamp((x + 10) / (hx + 10)), h = 4 + 16 * Math.pow(u, 3) + Math.sin(x * 0.3 + t * 20) * 1.5;
        R(x, chao - h, 3, h + 3, u > 0.9 ? '#6a4430' : '#4a2c1e');
        if (x % 9 < 3) A((0.2 + 0.8 * on7) * u, () => R(x, chao - h * 0.5, 2, 2, '#38e0bd'));
      }
      const corpo = [];
      for (let i = 0; i < 26; i++) corpo.push({ x: hx + 6 - i * 8, y: chao - 30 - Math.sin(i * 0.33 - t * 6) * 9 + Math.pow(i / 25, 2) * 80 + Math.sin(t * 5) * 3 });
      verme(corpo, 15, t, { chao: chao + 1, t7: c.inicio + 0.6, boca: 0.55 + 0.3 * Math.sin(t * 4) });
      cortinaAreia(corpo, 15, t, chao); jorro(hx - 120, chao, 1, t, 2, 1.6); jorro(hx, chao, 0.7, t, 4, 1.2);
      for (let i = 0; i < 18; i++) { const q = (t * 3 + i / 18) % 1; A(0.7 * (1 - q), () => R(vx - 8 - q * 60, chao - 2 - q * 18 + hash(i, 625) * 4, 3, 3, '#9a6a4a')); }
      vento(t, 60, 1.4, '#7a5a4a');
      return;
    }
    if (fase === 'ziper') {
      // de joelhos na frente do zíper: a lona enorme, acesa por dentro, a sombra lá dentro, a areia ainda caindo
      R(0, 0, PW, PH, '#05040c'); for (let i = 0; i < 60; i++) R(hash(i, 631) * PW, hash(i, 632) * 60, 1, 1, '#8a8aa0');
      const tx = 300, ty = 262;
      brilho(tx, 170, 200, '#ffcf80', 0.25);
      g.fillStyle = '#c8b694'; g.beginPath(); g.ellipse(tx, ty, 190, 210, 0, Math.PI, 0); g.fill();
      A(0.85, () => { const gl = g.createRadialGradient(tx, 160, 6, tx, 170, 170); gl.addColorStop(0, '#ffe8b0'); gl.addColorStop(1, 'rgba(232,200,140,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(tx, ty, 190, 210, 0, Math.PI, 0); g.fill(); });
      for (let i = 1; i < 4; i++) { g.strokeStyle = '#8a7a5e'; g.lineWidth = 1; g.beginPath(); g.ellipse(tx, ty, 190 * i / 4, 210, 0, Math.PI, 0); g.stroke(); }
      A(0.5, () => { g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(tx + 70, 214, 26, 40, 0, 0, Math.PI * 2); g.fill(); circ(tx + 70, 160, 18, '#3a2418'); });   // uma sombra, sentada
      for (let y = 70; y < ty; y += 4) R(tx - 2, y, 4, 2, '#6a5a44'); R(tx - 5, 150, 10, 16, '#9aa0b5');   // o zíper e o puxador
      R(0, ty - 4, PW, PH - ty + 4, '#1a100c');
      const cai = 1 - saida(clamp(tc * 2.5)), chao = 268 - cai * 26;
      const V = colono(190, chao, t, { quem: 'voce', pose: 'agacha', esc: 2.8, dir: 1, mao: { x: lerp(196, 236, saida(clamp((tc - 0.8) / 1.6))), y: lerp(226, 196, saida(clamp((tc - 0.8) / 1.6))) } });
      colono(96, chao + 4, t, { quem: 'vinny', pose: 'agacha', esc: 2.6, dir: 1, fase: 1 });
      if (tc < 1.4) for (let i = 0; i < 30; i++) { const q = clamp(tc / 1.4), a = hash(i, 633) * Math.PI; A(0.7 * (1 - q), () => R(120 + Math.cos(a) * 90 * q * hash(i, 634), 262 - Math.sin(a) * 40 * q, 3, 3, '#8a5a3a')); }
      feixe(V.lamp.x, V.lamp.y, -0.3, 120, 0.1, 0.12);
      return;
    }
    // 'para': a barraca, vocês no zíper e, aqui atrás, a três metros, o monte parado, pulsando
    CENAS.barracaNorte(t, k, { sombras: true, levanta: true }, 1, c);
    const mx = 392, my = 272, r = 104;
    brilho(mx, my - 30, 130, '#38e0bd', 0.18 + 0.5 * on7);
    g.fillStyle = '#4a2c1e'; g.beginPath(); g.ellipse(mx, my, r, 54, 0, Math.PI, 0); g.fill();
    g.strokeStyle = '#9a6a4a'; g.lineWidth = 2; g.beginPath(); g.ellipse(mx, my, r, 54, 0, Math.PI * 1.02, Math.PI * 1.6); g.stroke();
    g.fillStyle = '#5a3a26'; g.beginPath(); g.ellipse(mx + 6, my, r * 0.8, 44, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + 0.76 * i / 8); A(0.15 + 0.85 * on7, () => seg({ x: mx + Math.cos(a) * 30, y: my - Math.sin(a) * 12 }, { x: mx + Math.cos(a) * r * 0.75, y: my - Math.sin(a) * 34 }, 2, '#38e0bd')); }
    brilho(mx, my - 20, 90, '#38e0bd', 0.1 + 0.6 * on7);
    for (let i = 0; i < 14; i++) { const q = (t * 0.6 + i / 14) % 1, a = Math.PI * hash(i, 641); A(0.6 * (1 - q), () => R(mx + Math.cos(a) * r * 0.7, my - Math.sin(a) * 36 + q * 30, 2, 2, '#6a4430')); }   // a areia escorrendo
    A(0.5 * on7, () => { g.strokeStyle = '#38e0bd'; g.lineWidth = 1; for (let i = 1; i <= 2; i++) { const rr2 = 30 + (1 - on7) * 120 * i; g.beginPath(); g.ellipse(mx - 90, 262, rr2, rr2 * 0.18, 0, 0, Math.PI * 2); g.stroke(); } });
  },
  // ---------------------------------------------------------------- Parte 6 v4: o verme
  verme(t, k, p, kf, c) {
    const fase = p.fase, tc = t - c.inicio, t7 = c.inicio + 0.8;
    // céu com Fobos, dunas de lado, chão iluminado pela lua
    const fobos = () => { ceu(true, 0.03, t); brilho(380, 46, 50, '#c9b8a0', 0.18); g.fillStyle = '#b8a890'; g.beginPath(); g.ellipse(380, 46, 9, 6, 0.4, 0, Math.PI * 2); g.fill(); circ(377, 44, 2, '#8a7a66'); circ(383, 48, 1.5, '#8a7a66'); };
    if (fase === 'onda' || fase === 'dorso') {
      fobos(); const chao = 206;
      dunas(150, t, ['#2a1912', '#22140f'], 20);
      // a duna do lado: o chão com uma onda que passa por baixo
      const bx = fase === 'onda' ? lerp(470, 120, kf) : 9999, amp = fase === 'onda' ? 9 : 0;
      g.fillStyle = '#3a2418'; g.beginPath(); g.moveTo(0, PH);
      for (let x = 0; x <= PW; x += 3) g.lineTo(x, chao - 18 * Math.sin(x * 0.012 + 1) - amp * Math.exp(-((x - bx) ** 2) / 900) + Math.sin(x * 0.05) * 1.5);
      g.lineTo(PW, PH); g.fill();
      for (let i = 0; i < 80; i++) A(0.5, () => R(hash(i, 721) * PW, chao + 4 + hash(i, 722) * 60, 3 + hash(i, 723) * 4, 1, '#4a2e20'));
      if (fase === 'onda') {   // a onda: grãos pulando em cima, um rastro que se fecha atrás
        for (let j = 0; j < 30; j++) { const q = (t * 2 + j / 30) % 1, x = bx + (hash(j, 724) - 0.3) * 50; A(0.8 * (1 - q), () => R(x, chao - 18 * Math.sin(x * 0.012 + 1) - 9 - Math.sin(q * Math.PI) * 10, 2, 2, '#a8784e')); }
        for (let x = bx; x < Math.min(PW, bx + 200); x += 6) A(0.5 * (1 - (x - bx) / 200), () => R(x, chao - 18 * Math.sin(x * 0.012 + 1) + 2, 4, 1, '#1e120c'));
        brilho(bx, chao - 4, 40, '#38e0bd', 0.1 + 0.5 * onda7(t, t7));
      } else {   // o dorso arqueando para fora e voltando, como uma baleia; com p.afunda ele vai embora
        const fim = p.afunda ? saida(clamp(kf * 0.85)) : 0, cx = 250 - fim * 40, cy = chao + 46, RR = 96;
        const th0 = (p.afunda ? 0.6 + fim * 2.4 : -0.6 + saida(clamp(p.ja ? 1 : kf * 1.4)) * 1.4) + t * 0.12, pts = [];   // p.ja: já fora da areia (flash da abertura v2)
        for (let i = 0; i < 26; i++) { const th = th0 - i * 0.13; pts.push({ x: cx + Math.cos(Math.PI - th) * RR, y: cy - Math.sin(Math.PI - th) * RR * 0.95 }); }
        const lin = (x) => chao - 18 * Math.sin(x * 0.012 + 1);
        verme(pts, 15, t, { chao: lin(cx) + 2, t7, cabeca: false });
        cortinaAreia(pts, 15, t, lin(cx));
        for (const P of [pts[0], pts[pts.length - 1]]) if (Math.abs(P.y - lin(P.x)) < 30) jorro(P.x, lin(P.x), 1, t, P === pts[0] ? 0 : 5);
      }
      // vocês dois, pequenos, parados, as lanternas na areia
      const V = colono(70, 236, t, { quem: 'voce', esc: 1.6, pose: 'parado', dir: 1 }), B = colono(104, 240, t, { quem: 'vinny', esc: 1.6, pose: 'parado', dir: 1, fase: 1 });
      feixe(V.lamp.x, V.lamp.y, -0.05, 260, 0.1, 0.12); feixe(B.lamp.x, B.lamp.y, 0.0, 240, 0.1, 0.1);
      cabo({ x: V.mao.x, y: V.mao.y }, { x: B.mao.x, y: B.mao.y }, 4);
      vento(t, 26, 0.5, '#5a4040');
      return;
    }
    // 'cabeca': atrás de vocês, no zíper da barraca, o verme ergue a cabeça e abre a boca
    CENAS.barracaNorte(t, k, { sombras: true, levanta: true }, 1, c);
    const sobe = saida(clamp(tc / 2.6)), chao = 268, base = 410, pts = [];
    for (let i = 0; i < 22; i++) { const u = i / 21; pts.push({ x: base - 70 * Math.pow(1 - u, 2) * sobe + Math.sin(t * 1.3 + u * 4) * 4 * (1 - u), y: chao + 30 - (1 - u) * 190 * sobe }); }
    brilho(pts[0].x, pts[0].y, 90, '#38e0bd', 0.15 + 0.4 * onda7(t, t7));
    verme(pts, 22, t, { chao, t7, boca: clamp((tc - 3.2) / 2.2) });
    cortinaAreia(pts, 22, t, chao); jorro(base + 2, chao, 0.8 * (1 - sobe * 0.5), t, 3, 1.4);
  },
  // ================================================================ Parte 8 ("O rádio que chama")
  portaVerme(t, k, p, kf, c) {
    // a chaminé em corte, de lado: no fundo, o anel de pedra (a porta da Parte 3) abre e um verme do tamanho do túnel sobe atrás de vocês
    const fase = p.fase || 'base', dt = t - c.plano_ini, pul = onda7(t, c.plano_ini);
    const X1 = 168, X2 = 312, PORTA = 1070, TOPO = 0;           // paredes da chaminé e altura da porta (mundo)
    const ks = suave(clamp(kf));
    let cam = 880, esc = null, cab = null, boca = 0, abre = 0, treme = 0;
    // esc = como os dois sobem: B0 (quadril no mundo no início do plano), ritmo (s por movimento), segue (câmera acompanha)
    if (fase === 'base') { cam = 880; abre = 0; }
    if (fase === 'abre') { cam = 880; abre = suave(clamp(kf * 1.3)); treme = abre; }
    if (fase === 'sai') { abre = 1; cam = lerp(880, 800, ks); esc = { B0: 955, ritmo: 0.9 }; boca = clamp((kf - 0.55) * 2.5); treme = 1; }
    if (fase === 'corre') { abre = 1; esc = { B0: 790, ritmo: 0.3, segue: 70 }; boca = p.boca ?? 0.5; treme = 1; }
    if (fase === 'topo') { abre = 1; cam = -80; esc = kf < 0.45 ? { B0: 132, ritmo: 0.36 } : null;
      const vem = clamp(kf * 2.2), vai = clamp((kf - 0.5) * 2.2); cab = lerp(lerp(260, 165, vem), 460, saida(vai)); boca = (1 - vai) * 0.9; treme = 1 - vai; }
    const ESTEP = 1.9 * 5, dtE = fase === 'corre' ? dt : t - c.inicio, tauV = esc ? dtE / esc.ritmo : 0, Bv = esc ? esc.B0 - ESTEP * (Math.floor(tauV) + suave(clamp((tauV % 1) / 0.8))) : 0;
    if (esc && esc.segue) cam = Bv - esc.segue;
    if (fase === 'sai') cab = lerp(PORTA + 30, cam + 235, suave(clamp(kf * 1.15)));
    if (fase === 'corre') cab = Bv + lerp(p.longe ?? 190, p.perto ?? 120, ks);
    const sh = treme ? (hash(Math.floor(t * 26), 5) - 0.5) * 4 * treme : 0, Y = (wy) => wy - cam;
    g.save(); g.translate(sh, 0);
    // céu (só no topo) e a rocha dos dois lados, com estratos e veios que acendem no pulso
    R(-10, 0, PW + 20, PH, '#0c0914');
    if (Y(TOPO) > 0) { g.save(); g.beginPath(); g.rect(-10, 0, PW + 20, Y(TOPO)); g.clip(); ceu(true, 0.03, t); g.restore(); }
    const rocha = Math.max(0, Y(TOPO));
    for (const [x0, x1] of [[-10, X1], [X2, PW + 10]]) {
      R(x0, rocha, x1 - x0, PH, '#1c1626');
      for (let j = Math.floor(cam / 26) - 1; j < cam / 26 + 12; j++) { const y = Y(j * 26); if (y < rocha) continue; A(0.7, () => R(x0, y, x1 - x0, 2, j % 3 ? '#251e32' : '#141020')); }
      for (let i = 0; i < 7; i++) { const wy = Math.floor(cam / 120) * 120 + i * 60 + hash(i, x0 + 300) * 40, x = lerp(x0 + 8, x1 - 8, hash(i, x0 + 301)); if (Y(wy) < rocha) continue; A(0.15 + 0.5 * pul, () => seg({ x, y: Y(wy) }, { x: x + 10, y: Y(wy) + 40 }, 1, '#38e0bd')); }
    }
    R(X1, rocha, X2 - X1, PH, '#0a0710');                         // o fundo da chaminé (parede de trás)
    for (let j = Math.floor(cam / 18); j < cam / 18 + 17; j++) { const y = Y(j * 18); if (y >= rocha) A(0.5, () => R(X1, y, X2 - X1, 1, '#120d1a')); }
    R(X1 - 4, rocha, 4, PH, '#2e2540'); R(X2, rocha, 4, PH, '#2e2540');   // as bordas da parede, iluminadas
    if (Y(TOPO) > 0) { R(-10, Y(TOPO) - 2, X1 + 10, 4, '#3a2418'); R(X2, Y(TOPO) - 2, PW, 4, '#3a2418'); }
    // a porta: o anel de pedra na base, girando um dente a cada 7 s; abre como uma íris, as camadas recuando
    const py = Y(PORTA), px = 240;
    if (py > -140 && py < PH + 140) {
      const passo = Math.floor(dt / 7), q = ((dt % 7) + 7) % 7, tic = Math.exp(-q * 2.2), giro = (passo + saida(clamp(q / 0.35))) * (Math.PI / 12) + abre * 3;
      R(X1, py + 64, X2 - X1, 200, '#140f1c');                     // o chão da chaminé
      circ(px, py, 70, '#050308');
      const rOut = 62 + abre * 22;
      for (let d = 0; d < 24; d++) { const a = giro + d / 24 * Math.PI * 2, x = px + Math.cos(a) * rOut, y = py + Math.sin(a) * rOut * 0.96; R(x - 4, y - 4, 8, 8, d % 6 === 0 ? '#38e0bd' : '#4a4058'); if (d % 6 === 0) brilho(x, y, 10, '#38e0bd', 0.3 + tic * 0.7 + abre * 0.4); }
      const miolo = 52 * (1 - abre);                                // as placas da íris
      for (let j = 0; j < 6; j++) {
        const a = -giro * 0.6 + j / 6 * Math.PI * 2, r0 = 54, w = 0.62;
        g.fillStyle = j % 2 ? '#2a2438' : '#332c44'; g.beginPath(); g.moveTo(px + Math.cos(a) * miolo * 0.2, py + Math.sin(a) * miolo * 0.2);
        g.lineTo(px + Math.cos(a - w) * r0, py + Math.sin(a - w) * r0); g.lineTo(px + Math.cos(a + w) * r0, py + Math.sin(a + w) * r0); g.closePath();
        if (abre < 1) { g.save(); g.beginPath(); g.arc(px, py, r0, 0, Math.PI * 2); g.arc(px, py, 52 * abre, 0, Math.PI * 2, true); g.clip(); g.fill(); g.restore(); }
      }
      if (abre < 0.98) for (let a = 0; a < 3; a++) { const n = [4, 1, 7][a]; for (let j = 0; j < n; j++) A((0.35 + tic * 0.65) * (1 - abre), () => R(px - 30 + a * 24, py - 20 + j * 6, 10, 3, '#5ef2d0')); }
      if (abre > 0) { const gr = g.createRadialGradient(px, py, 2, px, py, 52 * abre); gr.addColorStop(0, '#000000'); gr.addColorStop(1, '#061612'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, 52 * abre, 0, Math.PI * 2); g.fill(); brilho(px, py, 80, '#38e0bd', 0.25 * abre + 0.3 * pul * abre); }
      brilho(px, py, 70, '#38e0bd', 0.1 + tic * 0.35);
      if (fase === 'abre') for (let j = 0; j < 30; j++) { const qq = (t * 0.8 + hash(j, 611)) % 1; A(0.7 * (1 - qq), () => R(px + (hash(j, 612) - 0.5) * 140, py - 70 + qq * 140, 2, 2, '#6a5040')); }
    }
    // o verme: sai da porta e sobe pela chaminé, ocupando ela inteira
    if (cab != null) {
      const RA = 64, pts = [];
      for (let i = 0; i < 34; i++) { const wy = cab + i * 26; if (wy > PORTA) { pts.push({ x: px, y: Y(PORTA) }); break; } pts.push({ x: px + Math.sin(t * 2 + i * 0.5) * 4 * (i > 0 ? 1 : 0.3), y: Y(wy) }); }
      if (pts.length < 2) pts.push({ x: px, y: pts[0].y + 10 });
      verme(pts, RA, t, { t7: c.plano_ini, boca });
      for (let j = 0; j < 24; j++) { const qq = (t * 1.6 + hash(j, 621)) % 1; A(0.7 * (1 - qq), () => R(lerp(X1, X2, hash(j, 622)), pts[0].y - 60 - qq * 120, 2, 3, '#7a5236')); }   // pedrinhas caindo
    }
    // vocês dois, escalando a parede de trás (agarras na rocha), presos pela mangueira
    if (fase === 'topo' && kf >= 0.45) {   // lá em cima: agachados na borda, um de cada lado, olhando para baixo
      const V = colono(140, Y(TOPO) + 1, t, { quem: 'voce', esc: 1.9, pose: 'agacha', dir: 1 }), B = colono(340, Y(TOPO) + 1, t, { quem: 'vinny', esc: 1.9, pose: 'agacha', dir: -1, fase: 1 });
      cabo(V.mao, B.mao, 3);
      feixe(V.lamp.x, V.lamp.y, Math.PI / 2 - 0.6, 220, 0.12, 0.2); feixe(B.lamp.x, B.lamp.y, Math.PI / 2 + 0.6, 220, 0.12, 0.2);
    } else if (esc) {
      const Bt = escalador(270, cam, esc.B0 + 30, tauV + 1, 'vinny'), Vt = escalador(212, cam, esc.B0, tauV, 'voce');
      cabo(Vt.cintura, Bt.cintura, 3, '#cfd6e6');
      feixe(Vt.lamp.x, Vt.lamp.y, -Math.PI / 2, 120, 0.08, 0.12); feixe(Bt.lamp.x, Bt.lamp.y, -Math.PI / 2, 120, 0.08, 0.12);
    }
    g.restore();
    { const gr = g.createLinearGradient(0, PH - 70, 0, PH); gr.addColorStop(0, 'rgba(3,2,8,0)'); gr.addColorStop(1, 'rgba(3,2,8,0.5)'); g.fillStyle = gr; g.fillRect(0, PH - 70, PW, 70); }
  },
  gotas(t, k, p, kf, c) {
    // de dentro do capacete do VinnY: o hálito condensa e escorre em gotas; a semente pisca no pulso e marca a contagem
    const fora = (c.relogio || '') >= 'SOL 15 · 02:41', dt = t - c.plano_ini, n = p.n || 1;
    const sx = p.vibra ? (hash(Math.floor(t * 30), 3) - 0.5) * 6 : 0, sy = p.vibra ? (hash(Math.floor(t * 30), 4) - 0.5) * 4 : 0;
    g.save(); g.translate(sx, sy);
    if (fora) { ceu(true, 0.03, t); dunas(PH * 0.6, t, ['#2a1912', '#22140f'], 10); R(0, PH * 0.78, PW, PH, '#1c110c'); brilho(410, PH * 0.6 - 6, 10, '#e04f5f', 0.3 + 0.5 * (Math.floor(t * 1.3) % 2)); }
    else { tunel(t, { acende: 0.4, vx: 240, vy: 120, t0: c.plano_ini }); A(0.35, () => R(0, 0, PW, PH, '#04030a')); }
    // embaçado subindo da borda de baixo (mais gota = mais vapor)
    const nv = clamp(0.15 + n * 0.11 + kf * 0.03);
    for (let i = 0; i < 260; i++) { const x = hash(i, 811) * PW, y = PH - hash(i, 812) * PH * nv; A(0.18, () => circ(x, y, 8 + hash(i, 813) * 10, '#dfe6ee')); }
    if (p.borrado) A(0.35, () => { g.save(); g.translate(7, 3); g.globalCompositeOperation = 'lighter'; R(0, 0, PW, PH, 'rgba(120,90,110,0.12)'); g.restore(); });
    // as gotas: nascem no alto do visor e escorrem; quantas por pulso = n
    const on = onda7(t, c.plano_ini), ciclo = (((dt % 7) + 7) % 7) / 7;
    for (let j = 0; j < n; j++) {
      const x0 = 120 + hash(j, 821) * 240, nasce = j / Math.max(1, n) * 0.6, q = clamp((ciclo - nasce) / 0.5);
      if (q <= 0) continue;
      const y = lerp(40 + hash(j, 822) * 30, 230, q * q);
      for (let r = 0; r < 14; r++) A(0.25 * (1 - r / 14), () => R(x0 - 1, y - r * 3, 2, 3, '#e8f4ff'));   // o rastro
      A(0.9, () => { circ(x0, y, 4, '#cfe6f6'); circ(x0 - 1, y - 1, 1.5, '#ffffff'); });
    }
    // a semente no canto: pisca junto com o pulso
    brilho(70, 220, 20, '#38e0bd', 0.15 + 0.7 * on); R(62, 224, 16, 12, '#6e4430'); R(69, 210, 2, 14, '#4ed37a'); R(64, 210, 6, 3, '#4ed37a'); R(71, 208, 6, 3, '#4ed37a');
    g.restore();
    // a moldura do visor
    g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 225, 125, 0, 0, Math.PI * 2); g.fill('evenodd');
    // a contagem (o que o VinnY faz de cabeça)
    painel(330, 22, 130, 40, '#07060f');
    const cor = n >= 5 ? COR.alerta : n >= 3 ? COR.ouro : '#5ef2d0';
    rotulo(`${n} GOTA${n > 1 ? 'S' : ''} / PULSO`, 395, 46, (n >= 5 && Math.floor(t * 4) % 2) ? '#ffffff' : cor, 16);
    if (p.regua) {   // a régua: 1 ok, 3 dor de cabeça, 5 a conta falha
      painel(20, 22, 190, 62, '#07060f');
      [['1 · TUDO BEM', '#5ef2d0'], ['3 · DOR DE CABEÇA', COR.ouro], ['5 · A CONTA FALHA', COR.alerta]].forEach(([s, cc], i) => A(clamp(kf * 3 - i * 0.6), () => rotulo(s, 115, 38 + i * 18, cc, 11)));
    }
    if (p.filtro) { painel(20, 22, 150, 40, '#07060f'); rotulo('FILTRO CO₂', 95, 36, '#c9ced9', 11); R(34, 48, 122, 6, '#2a2140'); R(34, 48, 122 * (0.55 - kf * 0.1), 6, COR.ouro); }
    if (p.conta) for (let i = 0; i < 6; i++) A(clamp(kf * 6 - i), () => R(40 + i * 10, 40, 3, 16, '#e4e6f0'));
    if (p.vibra) for (let r = 0; r < 3; r++) { const q = ((t * 2 + r / 3) % 1); A(1 - q, () => { g.strokeStyle = COR.alerta; g.lineWidth = 2; g.beginPath(); g.ellipse(240, 140, 120 + q * 110, 70 + q * 60, 0, 0, Math.PI * 2); g.stroke(); }); }
  },
  radioFesta(t, k, p, kf, c) {
    // de noite, longe no sul: as cúpulas da colônia com as luzes da festa, a torre piscando vermelha e o sonar;
    // embaixo, o rádio do traje tocando a música (o equalizador pula) e o brinde
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#05040c'); gr.addColorStop(0.62, '#1a1224'); gr.addColorStop(1, '#2a1818'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 160; i++) R(hash(i, 841) * PW, hash(i, 842) * 140, 1, 1, i % 7 ? '#8a8aa0' : '#ffffff');
    const hz = p.longe ? 150 : 158, cx = p.longe ? 300 : 240, esc = p.longe ? 0.6 : 1;
    g.fillStyle = '#170d0c'; g.beginPath(); g.moveTo(0, hz + 8); for (let x = 0; x <= PW; x += 20) g.lineTo(x, hz + Math.sin(x * 0.02) * 5); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    // a colônia: cúpulas, janelas acesas, a torre
    for (let i = -3; i <= 3; i++) { const x = cx + i * 22 * esc, w = (10 + (i % 2 ? 0 : 6)) * esc; g.fillStyle = '#c9ced9'; g.beginPath(); g.ellipse(x, hz + 2, w, w * 0.7, 0, Math.PI, 0); g.fill(); for (let j = -1; j <= 1; j++) A(0.6 + 0.4 * Math.sin(t * 3 + i + j), () => R(x + j * 4 * esc - 1, hz - 3 * esc, 2, 2, '#ffd98a')); }
    brilho(cx, hz - 4, 70 * esc, '#ffb060', 0.22 + 0.08 * Math.sin(t * 4));
    const tx = cx + 86 * esc; seg({ x: tx, y: hz }, { x: tx, y: hz - 40 * esc }, 2, '#6b6f86'); const pisca = Math.floor(t * 1.3) % 2; brilho(tx, hz - 42 * esc, 14, '#e04f5f', pisca ? 0.8 : 0.15); circ(tx, hz - 42 * esc, 2, pisca ? '#ff6a6a' : '#5a2020');
    for (let r = 0; r < 3; r++) { const q = ((t * 0.6 + r / 3) % 1); A(0.5 * (1 - q), () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 1; g.beginPath(); g.arc(tx, hz - 42 * esc, 10 + q * 140, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }); }
    // notas da música subindo da colônia
    for (let i = 0; i < 8; i++) { const q = ((t * 0.35 + i / 8) % 1); A(Math.sin(q * Math.PI) * 0.9, () => rotulo('♪', cx + (hash(i, 843) - 0.5) * 140 * esc + Math.sin(t * 2 + i) * 6, hz - 10 - q * 90, ['#ffc83d', '#ff8fa0', '#8fe6ff'][i % 3], 14)); }
    if (p.brinde) for (let i = 0; i < 30; i++) { const q = ((t * 0.5 + hash(i, 844)) % 1); A(1 - q, () => R(cx + (hash(i, 845) - 0.5) * 160 * esc, hz - 70 + q * 60, 2, 3, ['#ffc83d', '#ff5a6e', '#3f8efc', '#4ed37a'][i % 4])); }
    if (p.longe) {   // vocês dois em primeiro plano, de costas, olhando para o sul
      const V = colono(90, 252, t, { quem: 'voce', esc: 2.4, pose: 'parado', dir: 1 }), B = colono(140, 254, t, { quem: 'vinny', esc: 2.4, pose: 'parado', dir: 1, fase: 1 });
      cabo({ x: V.mao.x, y: V.mao.y }, { x: B.mao.x, y: B.mao.y }, 3, '#3a3352');
    }
    // o rádio: o equalizador da música
    painel(150, 206, 180, 48, '#07060f');
    for (let i = 0; i < 22; i++) { const h = 4 + Math.abs(Math.sin(t * (5 + i * 0.7) + i * 1.3)) * 30 * (0.5 + 0.5 * hash(i, Math.floor(t * 6))); R(158 + i * 8, 248 - h, 5, h, i % 5 === 0 ? '#ffc83d' : '#5ef2d0'); }
    rotulo(p.brinde ? '♪ UM BRINDE! · 52 ♪' : '♪ FESTA NA COLÔNIA ♪', 240, 196, p.brinde ? COR.ouro : '#ffd98a', 13);
    vento(t, 14, 0.3, '#5a4040');
  },
  mapaVermes(t, k, p, kf, c) {
    // de cima: a planície de noite; vocês (com o rádio) no norte, a colônia e a torre no sul, os montes de areia
    // andando: viram para a torre (vira), voltam para vocês (vem) ou a planície inteira indo para a festa (colonia)
    R(0, 0, PW, PH, '#160f0c');
    for (let i = 0; i < 14; i++) { g.strokeStyle = '#1c130d'; g.beginPath(); g.ellipse(hash(i, 851) * PW, hash(i, 852) * PH, 60, 18, hash(i, 853), 0, Math.PI * 2); g.stroke(); }
    const VOC = { x: 130, y: 60 }, COL = { x: 330, y: 222 }, TOR = { x: 372, y: 206 };
    // a colônia
    for (let i = 0; i < 7; i++) circ(COL.x - 36 + i * 12, COL.y + (i % 2) * 6, 5, '#c9ced9');
    brilho(COL.x, COL.y, 40, '#ffb060', 0.25); rotulo('COLÔNIA · 52', COL.x - 10, COL.y + 30, '#ffd98a', 14);
    const pisca = Math.floor(t * 1.3) % 2; circ(TOR.x, TOR.y, 3, pisca ? '#ff6a6a' : '#5a2020'); brilho(TOR.x, TOR.y, 12, '#e04f5f', pisca ? 0.7 : 0.1);
    for (let r = 0; r < 3; r++) { const q = ((t * 0.5 + r / 3) % 1); A(0.45 * (1 - q), () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 1; g.beginPath(); g.arc(TOR.x, TOR.y, 8 + q * 120, 0, Math.PI * 2); g.stroke(); }); }
    // vocês e o rádio
    circ(VOC.x, VOC.y, 3, '#ff8a3d'); circ(VOC.x + 6, VOC.y + 2, 3, '#4ed37a'); rotulo('VOCÊS', VOC.x, VOC.y - 12, COR.ouro, 11);
    const ligado = p.vem;
    if (ligado) for (let r = 0; r < 3; r++) { const q = ((t * 0.8 + r / 3) % 1); A(0.6 * (1 - q), () => { g.strokeStyle = COR.alerta; g.lineWidth = 1; g.beginPath(); g.arc(VOC.x, VOC.y, 6 + q * 90, 0, Math.PI * 2); g.stroke(); }); }
    rotulo(ligado ? 'RÁDIO LIGADO' : 'RÁDIO DESLIGADO', VOC.x, VOC.y + 20, ligado ? COR.alerta : '#9aa0b5', 13);
    // um monte de areia: a trilha (grãos) e a cabeça (o monte), andando para o alvo
    const monte = (x, y, ang, a = 1) => {
      for (let j = 0; j < 10; j++) A(a * 0.5 * (1 - j / 10), () => R(x - Math.cos(ang) * j * 5 - 1, y - Math.sin(ang) * j * 5 - 1, 3, 3, '#a8784e'));
      A(a, () => { g.fillStyle = '#c08a5a'; g.beginPath(); g.ellipse(x, y, 6, 4, ang, 0, Math.PI * 2); g.fill(); });
      brilho(x, y, 10, '#38e0bd', a * 0.2 * (0.4 + onda7(t, c.plano_ini)));
    };
    if (p.colonia) {   // dezenas de montes, em filas, todos para a torre
      for (let i = 0; i < 26; i++) {
        const x0 = hash(i, 861) * PW, y0 = hash(i, 862) * 160, q = (((t - c.plano_ini) * 0.04 + hash(i, 863)) % 1);
        const x = lerp(x0, TOR.x, q * 0.8), y = lerp(y0, TOR.y, q * 0.8), ang = Math.atan2(TOR.y - y0, TOR.x - x0);
        monte(x, y, ang, clamp(q * 5) * clamp((1 - q) * 5));
      }
      rotulo('A PLANÍCIE INTEIRA', 150, 150, COR.alerta, 16);
      return;
    }
    // três montes: começam entre vocês e a torre; 'vira' = andam para a torre; 'vem' = para vocês
    const alvo = ligado ? VOC : TOR, u = saida(clamp(kf * 1.1));
    for (let i = 0; i < 3; i++) {
      const x0 = 190 + i * 40, y0 = 110 + (i % 2) * 24;
      const x = lerp(x0, lerp(x0, alvo.x, 0.6), u), y = lerp(y0, lerp(y0, alvo.y, 0.6), u), ang = Math.atan2(alvo.y - y0, alvo.x - x0);
      monte(x, y, ang);
    }
    rotulo(ligado ? 'VÊM PARA VOCÊS' : 'VIRAM PARA A TORRE', 240, 250, ligado ? COR.alerta : '#8fe6ff', 14);
  },
  // ================================================================ Parte 8 v2: uma ação própria para cada fala
  // (no lugar da dupla parada na caverna, que se repetia 23 vezes). Em parte par: quem 'voce' = VinnY, 'vinny' = Batata.
  acao(t, k, p, kf, c) {
    const a = p.a, dt = t - c.plano_ini, on = onda7(t, c.plano_ini), VF = PESSOA.voce.faixa, BF = PESSOA.vinny.faixa;
    const falando = c.voz && c.voz !== 'narrador';
    const fundo = (lugar) => {
      if (lugar === 'noite') {
        const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#04030a'); gr.addColorStop(0.6, '#161024'); gr.addColorStop(1, '#22140f'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
        for (let i = 0; i < 140; i++) R(hash(i, 901) * PW, hash(i, 902) * 150, 1, 1, i % 8 ? '#77779a' : '#ffffff');
        g.fillStyle = '#170d0c'; g.beginPath(); g.moveTo(0, 176); for (let x = 0; x <= PW; x += 20) g.lineTo(x, 170 + Math.sin(x * 0.02) * 5); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
        const pisca = Math.floor(t * 1.3) % 2; brilho(420, 160, 10, '#e04f5f', pisca ? 0.6 : 0.1); for (let i = 0; i < 5; i++) R(380 + i * 6, 166, 2, 2, '#ffd98a');
      } else if (lugar === 'chamine') {
        R(0, 0, PW, PH, '#120d1a');
        for (let j = 0; j < 9; j++) { const y = ((j * 34 + dt * 6) % 300) - 20; A(0.7, () => R(0, y, PW, 2, '#1e1830')); }
        for (let i = 0; i < 7; i++) A(0.1 + 0.4 * on, () => seg({ x: 30 + i * 70, y: 0 }, { x: 40 + i * 70 + Math.sin(i) * 20, y: PH }, 1, i % 2 ? '#38e0bd' : '#a77dff'));
        const gr = g.createLinearGradient(0, 120, 0, PH); gr.addColorStop(0, 'rgba(3,2,8,0)'); gr.addColorStop(1, 'rgba(3,2,8,0.8)'); g.fillStyle = gr; g.fillRect(0, 120, PW, 150);
      } else { tunel(t, { acende: 0.4, vx: 240, vy: 100, t0: c.plano_ini }); A(0.3, () => R(0, 0, PW, PH, '#04030a')); }
    };
    const fala = (x, y, cor) => { if (!falando) return; for (let r = 0; r < 3; r++) { const q = ((t * 1.4 + r / 3) % 1); A(0.6 * (1 - q), () => { g.strokeStyle = cor; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6 + q * 24, -0.6, 0.6); g.stroke(); }); } };
    const luva = (x, y, ang = 0, cor = '#9aa0b5', esc = 1) => { g.save(); g.translate(x, y); g.rotate(ang); g.scale(esc, esc); g.fillStyle = cor; g.beginPath(); g.ellipse(0, 0, 26, 18, 0, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(20, -12 + i * 8, 12, 4, 0, 0, Math.PI * 2); g.fill(); } R(-40, -10, 18, 20, '#c9ced9'); g.restore(); };
    const medidor = (x, y, r, val, cor, txt) => { circ(x, y, r + 4, '#3a3352'); circ(x, y, r, '#07060f'); for (let i = 0; i <= 10; i++) { const an = Math.PI * (0.8 + i * 0.14); R(x + Math.cos(an) * (r - 5) - 1, y + Math.sin(an) * (r - 5) - 1, 2, 2, i < 3 ? COR.alerta : '#6b6f86'); } const an = Math.PI * (0.8 + clamp(val) * 1.4); seg({ x, y }, { x: x + Math.cos(an) * (r - 8), y: y + Math.sin(an) * (r - 8) }, 2, cor); circ(x, y, 3, cor); if (txt) rotulo(txt, x, y + r + 16, cor, 21); };
    if (a === 'bifurca') {   // a bifurcação da Parte 7: os dois viram para a direita, para o sul, atrás do ping
      fundo('tunel'); R(0, 0, PW, PH, 'rgba(0,0,0,0)');
      g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(150, 120, 46, 56, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(340, 120, 46, 56, 0, 0, Math.PI * 2); g.fill();
      A(0.3 + 0.6 * on, () => brilho(150, 120, 40, '#38e0bd', 0.4)); rotulo('NORTE', 150, 196, '#38e0bd', 22); rotulo('SUL', 340, 196, '#8fe6ff', 22);
      for (let r = 0; r < 3; r++) { const q = ((t * 0.5 + r / 3) % 1); A(0.6 * (1 - q), () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 2; g.beginPath(); g.arc(340, 120, 10 + q * 60, 0, Math.PI * 2); g.stroke(); }); }
      const u = p.vira ? suave(clamp(kf * 1.3)) : 0, x0 = lerp(220, 320, u);
      const V = colono(x0 - 16, 250, t, { quem: 'voce', esc: 3, pose: u > 0 && u < 1 ? 'anda' : 'parado', dir: 1 }), B = colono(x0 + 22, 254, t, { quem: 'vinny', esc: 3, pose: u > 0 && u < 1 ? 'anda' : 'parado', dir: 1, fase: 1 });
      feixe(V.lamp.x, V.lamp.y, -0.35, 200, 0.12, 0.25); feixe(B.lamp.x, B.lamp.y, -0.3, 200, 0.12, 0.25);
      if (p.vira) { const q = (t * 0.8) % 1; for (let i = 0; i < 4; i++) A(Math.sin(((q + i / 4) % 1) * Math.PI), () => rotulo('›', lerp(250, 330, (q + i / 4) % 1), 214, COR.ouro, 35)); }
      return;
    }
    if (a === 'doisAr') {   // catorze minutos em cada traje e a mangueira trincada que só enche um de cada vez
      fundo('tunel'); A(0.5, () => R(0, 0, PW, PH, '#04030a'));
      medidor(120, 110, 50, 0.32, '#5ef2d0', 'VINNY · 14 MIN'); medidor(360, 110, 50, 0.32, '#5ef2d0', 'BATATA · 14 MIN');
      g.strokeStyle = '#3a3352'; g.lineWidth = 6; g.beginPath(); g.moveTo(170, 200); g.bezierCurveTo(220, 250, 260, 250, 310, 200); g.stroke();
      const lado = Math.floor(dt / 3.5) % 2;
      for (let i = 0; i < 6; i++) { const q = ((t * 0.7 + i / 6) % 1), u = lado ? q : 1 - q, x = lerp(170, 310, u), y = 200 + Math.sin(u * Math.PI) * 38; R(x - 1, y - 1, 3, 3, '#8fe6ff'); }
      for (let i = 0; i < 8; i++) { const q = ((t * 1.3 + i / 8) % 1); A(1 - q, () => R(240 + (hash(i, 911) - 0.5) * 8, 228 - q * 30, 2, 2, '#ffffff')); }
      seg({ x: 234, y: 222 }, { x: 246, y: 236 }, 2, '#eef0f8'); rotulo('TRINCA', 240, 258, COR.alerta, 21);
      rotulo(lado ? '→ ENCHE O BATATA' : '← ENCHE O VINNY', 240, 36, COR.ouro, 24);
      return;
    }
    if (a === 'luzNoPe') {   // o VinnY aponta a lanterna para a bota do Batata; do lado, a pegada igual
      fundo('tunel'); R(0, 230, PW, PH, '#0c0812');
      const V = colono(110, 252, t, { quem: 'voce', esc: 4, pose: 'aponta', dir: 1 }), B = colono(300, 252, t, { quem: 'vinny', esc: 4, dir: -1, fase: 1 });
      feixe(V.lamp.x, V.lamp.y, 0.45, 260, 0.1, 0.4); brilho(330, 250, 40, '#fff4c2', 0.3);
      marcaBota(400, 254, 0, 1.6, { remendo: true }); const pul = 0.5 + 0.5 * Math.sin(t * 5);
      A(pul, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(400, 254, 26, 10, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(305, 252, 26, 10, 0, 0, Math.PI * 2); g.stroke(); });
      rotulo('=', 352, 246, COR.ouro, 38); fala(V.lamp.x + 10, V.lamp.y + 16, VF);
      return;
    }
    if (a === 'olhaTras') {   // os dois viram para trás; as lanternas varrem o túnel vazio; a cada pulso, poeira cai lá no fundo
      fundo('tunel'); A(0.4, () => R(0, 0, PW, PH, '#04030a'));
      const V = colono(380, 254, t, { quem: 'voce', esc: 3.6, dir: -1 }), B = colono(430, 258, t, { quem: 'vinny', esc: 3.6, dir: -1, fase: 1 });
      feixe(V.lamp.x, V.lamp.y, Math.PI + Math.sin(t * 0.9) * 0.25, 320, 0.1, 0.3); feixe(B.lamp.x, B.lamp.y, Math.PI + Math.sin(t * 0.9 + 1) * 0.25, 300, 0.1, 0.25);
      const q = ((dt % 7) + 7) % 7; if (q < 1.2) for (let i = 0; i < 16; i++) A(1 - q / 1.2, () => R(60 + hash(i, 921) * 50, 120 + q * 60 + hash(i, 922) * 30, 2, 2, '#a8784e'));
      fala(V.lamp.x - 6, V.lamp.y + 16, VF);
      return;
    }
    if (a === 'pergunta' || a === 'seEncaram') {   // os capacetes de perto, um virado para o outro; a onda do intercom de quem fala
      fundo(p.lugar || 'tunel'); A(0.35, () => R(0, 0, PW, PH, '#04030a'));
      const perto = a === 'seEncaram' ? lerp(0, 30, suave(clamp(kf * 1.5))) : 0;
      capacete(120 + perto, 120, 2.2, BF, 1, t, { respira: true }); capacete(360 - perto, 120, 2.2, VF, -1, t, { respira: true });
      const fx = c.voz === 'batata' ? 160 + perto : 320 - perto;
      for (let i = 0; i < 24; i++) { const x = 180 + perto + i * (120 - 2 * perto) / 24, amp = falando ? Math.abs(Math.sin(t * 14 + i)) * 10 * (0.5 + hash(i, Math.floor(t * 10))) : 1; R(x, 120 - amp, 3, amp * 2 + 1, '#5ef2d0'); }
      fala(fx, 110, c.voz === 'batata' ? BF : VF);
      return;
    }
    if (a === 'riso') {   // o VinnY ri dentro do capacete: o capacete sacode e o bafo embaça o visor
      fundo('tunel'); A(0.4, () => R(0, 0, PW, PH, '#04030a'));
      const sac = Math.abs(Math.sin(t * 11)) * 4 * (falando ? 1 : 0.2);
      capacete(240, 120 - sac, 3, VF, 1, t, { respira: true });
      for (let i = 0; i < 18; i++) { const q = ((t * 0.6 + i / 18) % 1); A(0.25 * (1 - q), () => circ(270 + hash(i, 931) * 40, 150 - q * 40, 6 + q * 8, '#e6ecf2')); }
      capacete(70, 190, 1.4, BF, 1, t);
      return;
    }
    if (a === 'aponta') {   // o Batata aponta para o visor do VinnY: conta
      fundo('tunel'); R(0, 236, PW, PH, '#0c0812');
      const B = colono(150, 256, t, { quem: 'vinny', esc: 4.4, pose: 'aponta', dir: 1 }), V = colono(330, 256, t, { quem: 'voce', esc: 4.4, dir: -1, fase: 1 });
      const bate = Math.abs(Math.sin(t * 6)) * 3; R(B.mao.x + bate - 2, B.mao.y - 2, 5, 5, '#c9ced9');
      fala(B.lamp.x + 12, B.lamp.y + 16, BF);
      return;
    }
    if (a === 'compara') {   // a fita do cilindro do lado da manga do Batata: a mesma letra
      R(0, 0, PW, PH, '#0d0b16');
      painel(40, 60, 190, 110, '#e8e0c8'); rotulo('SOBE NO PULSO', 135, 116, '#3a2a1a', 26); rotulo('FITA DO CILINDRO', 135, 190, '#c9ced9', 19);
      R(260, 60, 190, 110, '#d8dbe6'); R(260, 60, 190, 8, BF);
      for (let i = 0; i < 12; i++) { R(276 + i * 14, 84, 2, 22, '#3a2a1a'); if (i % 7 === 6) { circ(277 + i * 14, 80, 4, '#3a2a1a'); circ(277 + i * 14, 80, 2, '#d8dbe6'); } }
      rotulo('MANGA DO BATATA', 355, 190, '#c9ced9', 19);
      const u = suave(clamp(kf * 1.6)); A(u, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.ellipse(135, 116, 80, 20, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(355, 92, 70, 20, 0, 0, Math.PI * 2); g.stroke(); });
      if (u > 0.9) rotulo('MESMA LETRA', 240, 230, COR.ouro, 29);
      return;
    }
    if (a === 'fitaMao') {   // a luva do Batata segurando a fita, tremendo
      fundo('tunel'); A(0.5, () => R(0, 0, PW, PH, '#04030a'));
      const tr = Math.sin(t * 22) * 1.5; luva(200 + tr, 170, -0.2, '#9aa0b5', 1.6);
      g.save(); g.translate(270 + tr, 140); g.rotate(-0.15); R(-10, -14, 170, 28, '#e8e0c8'); g.restore(); rotulo('SOBE NO PULSO', 350 + tr, 128, '#3a2a1a', 22);
      fala(120, 80, BF);
      return;
    }
    if (a === 'encaixa') {   // o bocal do cilindro entrando no regulador do peito do VinnY: gira, encaixa, o ponteiro pula
      R(0, 0, PW, PH, '#0b0914'); R(40, 40, 240, 200, '#e4e6f0'); R(40, 140, 240, 14, VF);
      circ(160, 100, 34, '#3a3352'); circ(160, 100, 26, '#07060f');
      const u = suave(clamp(kf * 1.5)), cx = lerp(420, 220, u);
      R(cx, 84, 200, 32, '#e4e6f0'); R(cx, 84, 200, 4, '#ffffff'); R(cx - 14, 92, 16, 16, '#6b6f86'); rotulo('O2', cx + 100, 104, COR.ciano, 26);
      for (let i = 0; i < 3; i++) { const an = t * 6 * (1 - u) + i * 2.1; seg({ x: cx - 6, y: 100 }, { x: cx - 6 + Math.cos(an) * 8, y: 100 + Math.sin(an) * 8 }, 2, '#9aa0b5'); }
      if (u > 0.98) { const f = clamp((dt - 1.2) * 2); brilho(214, 100, 30, '#ffffff', 0.6 * (1 - f)); medidor(160, 200, 30, 0.1 + f * 0.7, '#5ef2d0', 'CLIQUE'); } else medidor(160, 200, 30, 0.1, COR.alerta, '');
      luva(cx + 120, 140, 0.3, '#9aa0b5', 1.1);
      return;
    }
    if (a === 'olhaBaixo') {   // de cima, olhando para dentro da chaminé: anéis de pedra afunilando, as lanternas descendo, a luz verde no fundo
      R(0, 0, PW, PH, '#05040a');
      for (let i = 9; i >= 0; i--) { const r = 20 + i * 24; g.fillStyle = i % 2 ? '#1a1424' : '#140f1c'; g.beginPath(); g.ellipse(240 + Math.sin(i) * 4, 140, r * 1.6, r, 0, 0, Math.PI * 2); g.fill(); }
      circ(240, 140, 14, '#020104'); brilho(240, 140, 24, '#38e0bd', 0.1 + 0.6 * on);
      luz(() => { for (const dx of [-30, 30]) { g.fillStyle = 'rgba(255,240,200,0.12)'; g.beginPath(); g.moveTo(240 + dx * 5, 270); g.lineTo(240 + dx * 0.4 - 8, 140); g.lineTo(240 + dx * 0.4 + 8, 140); g.fill(); } });
      luva(80, 250, -0.6, '#9aa0b5', 1.2); luva(400, 250, 0.6 + Math.PI, '#9aa0b5', 1.2);
      fala(240, 40, BF);
      return;
    }
    if (a === 'semAr') {   // o ponteiro do Batata caindo; a mangueira dobrada na quina
      fundo('chamine');
      medidor(140, 120, 56, lerp(0.5, 0.08, clamp(kf * 1.4)), Math.floor(t * 4) % 2 ? COR.alerta : '#ffffff', 'BATATA');
      g.strokeStyle = '#3a3352'; g.lineWidth = 8; g.beginPath(); g.moveTo(240, 40); g.lineTo(330, 140); g.lineTo(250, 250); g.stroke();
      R(318, 120, 40, 40, '#2a2238'); seg({ x: 326, y: 136 }, { x: 336, y: 146 }, 2, COR.alerta);
      luva(300, 210, 0.8, '#9aa0b5', 1.1); fala(140, 40, BF);
      return;
    }
    if (a === 'maos') {   // duas luvas agarrando a pedra, subindo alternado; pedrinhas caindo para o escuro
      fundo('chamine');
      const s1 = Math.sin(t * 1.3), s2 = Math.sin(t * 1.3 + Math.PI);
      luva(160, 120 + s1 * 18, -1.4, '#9aa0b5', 1.3); luva(320, 120 + s2 * 18, -1.7, '#9aa0b5', 1.3);
      for (let i = 0; i < 6; i++) { const q = ((t * 0.6 + i / 6) % 1); A(1 - q, () => R(220 + hash(i, 941) * 60, 170 + q * 120, 2, 2, '#6e4430')); }
      fala(240, 30, BF);
      return;
    }
    if (a === 'grita') {   // o VinnY aperta o botão do rádio no capacete e grita; os anéis vermelhos saem dele, a festa ao longe
      fundo('noite');
      const sac = falando ? Math.sin(t * 18) * 2 : 0; capacete(200, 120 + sac, 2.6, VF, 1, t, { respira: true });
      luva(150, 112, -0.4, '#9aa0b5', 0.9);
      for (let r = 0; r < 4; r++) { const q = ((t * 1.1 + r / 4) % 1); A(0.7 * (1 - q), () => { g.strokeStyle = COR.alerta; g.lineWidth = 2; g.beginPath(); g.arc(200, 70, 20 + q * 220, 0, Math.PI * 2); g.stroke(); }); }
      rotulo('TRANSMITINDO', 200, 30, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff', 22);
      return;
    }
    if (a === 'desliga' || a === 'ligaDeNovo' || a === 'hesita') {   // o pulso do VinnY com o botão do rádio, de perto
      fundo('noite'); A(0.4, () => R(0, 0, PW, PH, '#04030a'));
      R(60, 150, 300, 70, '#e4e6f0'); R(60, 150, 300, 8, VF); painel(200, 168, 110, 40, '#07060f');
      const ligado = a === 'ligaDeNovo' ? kf > 0.35 : a === 'desliga' ? kf < 0.4 : false;
      circ(240, 188, 12, ligado ? COR.alerta : '#2a2140'); if (ligado) brilho(240, 188, 26, COR.alerta, 0.6); rotulo(ligado ? 'RÁDIO ON' : 'RÁDIO OFF', 290, 192, ligado ? COR.alerta : '#9aa0b5', 18);
      if (a === 'desliga') { const u = suave(clamp(kf * 2)); luva(lerp(460, 300, u), lerp(80, 150, u), 2.6, '#a4a9bc', 1.2); luva(250, lerp(120, 170, clamp(kf * 3)), 1.3, '#9aa0b5', 0.8); fala(420, 60, BF); }
      else if (a === 'ligaDeNovo') { luva(244, lerp(120, 170, clamp(kf * 3)), 1.3, '#9aa0b5', 0.8); if (ligado) for (let r = 0; r < 3; r++) { const q = ((t + r / 3) % 1); A(0.6 * (1 - q), () => { g.strokeStyle = COR.alerta; g.beginPath(); g.arc(240, 188, 14 + q * 120, 0, Math.PI * 2); g.stroke(); }); } fala(420, 60, BF); }
      else { const tr = Math.sin(t * 20) * 2; luva(246 + tr, 128 + Math.sin(t * 1.2) * 6, 1.3, '#9aa0b5', 0.8); fala(100, 60, VF); }
      return;
    }
    if (a === 'antena' || a === 'intercom') {   // a antena do rádio tremendo fora do pulso × o cabinho do intercom, quieto
      fundo('noite'); A(0.35, () => R(0, 0, PW, PH, '#04030a'));
      capacete(150, 130, 2.2, VF, 1, t); capacete(350, 130, 2.2, BF, -1, t);
      const vib = Math.sin(t * 31) * 4;
      seg({ x: 110, y: 90 }, { x: 96 + vib, y: 30 }, 3, '#9aa0b5'); circ(96 + vib, 28, 4, a === 'antena' ? COR.alerta : '#3a3352');
      if (a === 'antena') { for (let r = 0; r < 3; r++) { const q = ((t * 1.5 + r / 3) % 1); A(0.6 * (1 - q), () => { g.strokeStyle = COR.alerta; g.beginPath(); g.arc(96, 28, 8 + q * 60, 0, Math.PI * 2); g.stroke(); }); } rotulo('FORA DO PULSO', 96, 230, COR.alerta, 22); fala(330, 120, BF); }
      else { g.strokeStyle = '#3a3352'; g.lineWidth = 3; g.beginPath(); g.moveTo(170, 190); g.quadraticCurveTo(250, 240, 330, 190); g.stroke(); for (let i = 0; i < 5; i++) { const q = ((t * 0.6 + i / 5) % 1); circ(lerp(170, 330, q), 190 + Math.sin(q * Math.PI) * 25, 2, '#5ef2d0'); } rotulo('INTERCOM · 1 M · QUIETO', 250, 250, '#5ef2d0', 21); fala(330, 120, BF); }
      return;
    }
    if (a === 'horizonte') {   // os dois de costas; lá longe, a colônia; a distância pontilhada
      fundo('noite');
      g.setLineDash([4, 6]); g.strokeStyle = COR.ouro; g.lineWidth = 1; g.beginPath(); g.moveTo(170, 200); g.lineTo(395, 166); g.stroke(); g.setLineDash([]);
      rotulo('4 KM', 290, 168, COR.ouro, 22); rotulo('NO PULSO: 1 HORA', 290, 236, '#c9ced9', 21);
      colono(140, 262, t, { quem: 'voce', esc: 3.4, costas: true }); colono(200, 264, t, { quem: 'vinny', esc: 3.4, costas: true, fase: 1 });
      fala(140, 160, VF);
      return;
    }
    if (a === 'reflexo') {   // o visor do VinnY de perto: no reflexo, a boca da chaminé com a luz verde piscando
      fundo('noite'); A(0.5, () => R(0, 0, PW, PH, '#04030a'));
      circ(240, 140, 118, '#d8dbe6'); circ(240, 140, 110, '#eef0f8');
      g.fillStyle = '#161b36'; g.beginPath(); g.ellipse(250, 146, 84, 90, 0, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.ellipse(250, 146, 84, 90, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#050310'; g.beginPath(); g.ellipse(270, 190, 40, 14, 0, 0, Math.PI * 2); g.fill(); brilho(270, 190, 30, '#38e0bd', 0.15 + 0.7 * on);
      A(0.4, () => { g.fillStyle = '#8fe6ff'; g.beginPath(); g.ellipse(214, 100, 12, 22, -0.5, 0, Math.PI * 2); g.fill(); });
      g.restore(); R(150, 236, 180, 20, VF);
      return;
    }
    if (a === 'inclina' || a === 'puxa' || a === 'vozAtras') {   // a boca da chaminé no chão, a luz verde; o VinnY chega perto, o Batata puxa
      fundo('noite');
      g.fillStyle = '#030208'; g.beginPath(); g.ellipse(360, 232, 60, 18, 0, 0, Math.PI * 2); g.fill(); brilho(360, 232, 50, '#38e0bd', 0.1 + 0.6 * on);
      const recua = a === 'puxa' ? suave(clamp(kf * 1.4)) * 90 : 0;
      if (a === 'vozAtras') { const V = colono(180, 258, t, { quem: 'voce', esc: 3.4, dir: -1 }); for (let r = 0; r < 3; r++) { const q = ((dt % 7) / 7 + r / 3) % 1; A(0.5 * (1 - q), () => { g.strokeStyle = '#38e0bd'; g.lineWidth = 2; g.beginPath(); g.arc(360, 226, 10 + q * 190, Math.PI, Math.PI * 1.6); g.stroke(); }); } colono(130, 260, t, { quem: 'vinny', esc: 3.4, dir: -1, fase: 1 }); return; }
      const V = colono(300 - recua, 258, t, { quem: 'voce', esc: 3.4, pose: a === 'inclina' ? 'agacha' : 'parado', dir: 1, mao: { x: 330, y: 236 } });
      if (a === 'puxa') { const B = colono(240 - recua, 260, t, { quem: 'vinny', esc: 3.4, pose: 'estende', dir: 1, fase: 1, mao: { x: 290 - recua, y: 222 } }); fala(B.lamp.x + 8, B.lamp.y + 14, BF); }
      else { colono(150, 260, t, { quem: 'vinny', esc: 3.4, dir: 1, fase: 1 }); fala(V.lamp.x + 8, V.lamp.y + 14, VF); }
      return;
    }
    if (a === 'medidor') {   // o Batata mostra o pulso: ar 28 min, filtro ~20, colônia 4 km = 1 hora no pulso
      fundo('noite'); A(0.45, () => R(0, 0, PW, PH, '#04030a'));
      R(50, 110, 380, 90, '#e4e6f0'); R(50, 110, 380, 8, BF); painel(90, 126, 300, 62, '#07060f');
      rotulo('AR 28 MIN', 165, 150, '#5ef2d0', 22); rotulo('FILTRO ~20', 315, 150, Math.floor(t * 3) % 2 ? COR.alerta : COR.ouro, 22);
      R(110, 168, 260, 8, '#2a2140'); R(110, 168, 260 * clamp(0.3 + 0.7 * suave(clamp(kf))) , 8, COR.ouro); rotulo('COLÔNIA: 1 H', 240, 230, '#c9ced9', 22);
      fala(240, 70, BF);
      return;
    }
    if (a === 'ondaVoz') {   // a voz da chaminé numa linha do tempo: uma palavra a cada 7 s, junto com as marcas do pulso
      R(0, 0, PW, PH, '#07060f'); painel(30, 90, 420, 90, '#05040a');
      const vel = 40, x0 = 440 - (dt * vel) % (7 * vel);
      for (let i = -1; i < 4; i++) { const x = x0 - i * 7 * vel; if (x < 30 || x > 450) continue; seg({ x, y: 96 }, { x, y: 174 }, 1, '#38e0bd'); for (let j = 0; j < 14; j++) { const amp = 6 + hash(j, i + 50) * 20; R(x + 2 + j * 3, 135 - amp, 2, amp * 2, '#8fe6ff'); } }
      rotulo('PULSO 7 S', 240, 76, '#38e0bd', 22); rotulo('UMA PALAVRA POR PULSO', 240, 212, COR.ouro, 24);
      return;
    }
    if (a === 'luzVerde') {   // o fundo da chaminé visto de perto: a luz verde acende a cada palavra
      R(0, 0, PW, PH, '#030208');
      for (let i = 0; i < 6; i++) { const r = 200 - i * 30; g.fillStyle = i % 2 ? '#0c0814' : '#08060f'; g.beginPath(); g.ellipse(240, 150, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); g.fill(); }
      const pal = c.voz === 'vega' ? 0.6 + 0.4 * Math.sin(t * 9) : on; brilho(240, 160, 70, '#38e0bd', 0.1 + 0.8 * pal); circ(240, 160, 6, pal > 0.5 ? '#bff8ff' : '#1e5a4a');
      for (let i = 0; i < 20; i++) A(0.3 * pal, () => R(240 + (hash(i, 951) - 0.5) * 140, 160 + (hash(i, 952) - 0.5) * 80, 2, 2, '#5ef2d0'));
      return;
    }
    CENAS.estatica(t, k, p, kf, c);
  },
  // ================================================================ Parte 7 ("Pisa no pulso")
  manga(t, k, p, kf, c) {
    // close na manga do traje do Batata: riscos de lápis em grupos de 7 (6 em pé + 1 cortando), um por pulso de 7 s
    R(0, 0, PW, PH, '#06050b');
    const pul = onda7(t, c.plano_ini);
    brilho(240, 20, 260, '#38e0bd', 0.08 + 0.25 * pul);
    const N = p.riscos || 1, treme = p.borrado ? Math.sin(t * 13) * 1.2 : Math.sin(t * 3) * 0.4;
    girado(240, 150, -0.06, () => {
      R(20, 92 + treme, 420, 116, '#8a8fa4'); R(20, 92 + treme, 420, 8, '#b8bccb'); R(20, 196 + treme, 420, 12, '#6b6f86');
      luz(() => { const gl = g.createRadialGradient(270, 150, 10, 270, 150, 220); gl.addColorStop(0, 'rgba(255,244,200,0.28)'); gl.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gl; g.fillRect(20, 92, 420, 116); });
      for (let x = 60; x < 420; x += 70) A(0.35, () => R(x, 100 + treme, 2, 96, '#a4a9bc'));   // costuras do tecido
      R(392, 92 + treme, 18, 116, PESSOA.voce.faixa); R(410, 86 + treme, 70, 128, '#9aa0b5'); R(410, 86 + treme, 70, 6, '#b8bccb');
      const grupos = Math.ceil(N / 7), mostra = Math.min(grupos, 8), g0 = grupos - mostra, novo = kf < 0.6 ? clamp(kf / 0.45) : 1;
      for (let gi = 0; gi < mostra; gi++) {
        const gg = g0 + gi, x0 = 330 - (mostra - 1 - gi) * 44, nNoGrupo = Math.min(7, N - gg * 7);
        for (let j = 0; j < nNoGrupo; j++) {
          const ultimo = gg * 7 + j === N - 1, len = ultimo ? novo : 1, cor = ultimo ? '#0e0e24' : '#1c1c38';
          const borra = p.borrado && gg * 7 + j >= N - 2;
          const a = j < 6 ? { x: x0 + j * 5 + hash(gg, j) * 2, y: 116 + treme } : { x: x0 - 3, y: 150 + treme };
          const b = j < 6 ? { x: a.x + 1 + hash(j, gg) * 2, y: 116 + 50 * len + treme } : { x: x0 - 3 + 34 * len, y: 126 + treme };
          if (borra) A(0.35, () => seg({ x: a.x + 3, y: a.y + 2 }, { x: b.x + 4, y: b.y + 3 }, 3, '#4a4a68'));
          seg(a, b, 2.4, cor);
          if (j === 6 && len >= 1) { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); g.arc(b.x + 3, b.y - 2, 3.2, 0, Math.PI * 2); g.stroke(); }   // o lacinho: mania do Batata
          if (ultimo && kf < 0.7) { R(b.x - 1, b.y - 12, 3, 12, '#e8c25a'); R(b.x - 1, b.y - 2, 3, 3, '#3a2a1a'); R(b.x - 8, b.y - 20, 16, 12, '#9aa0b5'); }
        }
      }
      if (g0 > 0) rotulo(`+${g0 * 7}`, 330 - mostra * 44, 140, '#c9ced9', 12);
    });
    if (p.duvida) { if (Math.floor(t * 3) % 2) rotulo(`${N}? ${N + 1}?`, 240, 54, COR.alerta, 30); }
    else rotulo(p.limite ? `RISCO ${N} DE ${p.limite}` : `RISCO ${N}`, 240, 48, COR.ouro, 30);
    if (p.laco) A(0.6 + 0.4 * Math.sin(t * 5), () => rotulo('O LACINHO', 240, 80, COR.alerta, 20));
    const falta = p.limite ? p.limite - N : 0;
    rotulo(p.compara ? '77 PULSOS = 9 MIN DE AR' : p.limite ? `1 RISCO = 7 s · FALTAM ${falta} = ${Math.round(falta * 7 / 60)} MIN DE AR` : `${N} × 7 s`, 240, 222, p.compara || (p.limite && falta < 50) ? COR.alerta : '#c9ced9', p.limite ? 20 : 15);
  },
  toca(t, k, p, kf, c) {
    // o túnel cavado pelo verme: anéis lisos em perspectiva, bolsas verdes que acendem a cada 7 s, tremor fora do compasso
    const dt = t - c.plano_ini, tr = p.treme ? (hash(Math.floor(t * 24), 3) - 0.5) * 3 * (0.5 + 0.5 * Math.sin(t * 2.3)) : 0;
    const vx = 240 + tr + (p.pendura ? Math.sin(t * 1.3) * 6 : 0), vy = p.pendura ? 150 : 118, N = 14;
    const sc = (z) => 1 / (0.3 + Math.max(0.05, z) * 0.26), pul = onda7(t, c.plano_ini);
    const av = (p.vem || p.passo || p.pendura || p.divide) ? 0 : dt * 0.25, fr = av % 1;
    R(0, 0, PW, PH, '#020104');
    const fim = p.divide ? 4 : N;
    for (let i = 0; i <= fim; i++) {
      const z = i - fr, s = sc(z), neb = clamp(z / N), rx = 210 * s, ry = 190 * s;
      const cor = (a, b2) => `rgb(${Math.round(lerp(a[0], 4, neb))},${Math.round(lerp(a[1], 3, neb))},${Math.round(lerp(a[2], 8, neb))})`;
      g.fillStyle = cor(i % 2 ? [42, 34, 52] : [36, 29, 46]); g.beginPath(); g.ellipse(vx, vy, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = cor([74, 62, 92]); g.lineWidth = Math.max(1, 2.2 * s); g.beginPath(); g.ellipse(vx, vy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
      A(0.4 * (1 - neb), () => { g.strokeStyle = '#120d18'; g.lineWidth = Math.max(1, 4 * s); g.beginPath(); g.ellipse(vx, vy + 3 * s, rx * 0.97, ry * 0.97, 0, 0.2, Math.PI - 0.2); g.stroke(); });
    }
    if (p.divide) {   // a bifurcação: sul à direita (o ping), norte à esquerda (as bolsas mais fortes, os pulsos)
      const s = sc(4), y = vy + 20 * s;
      for (const [x, cor, nome, forte] of [[vx - 56 * s, '#38e0bd', 'NORTE', p.norte ? 1 : 0.5], [vx + 56 * s, '#8fe6ff', 'SUL', 0.5]]) {
        g.fillStyle = '#000000'; g.beginPath(); g.ellipse(x, y, 40 * s, 52 * s, 0, 0, Math.PI * 2); g.fill();
        brilho(x, y, 70 * s, cor, (nome === 'NORTE' ? 0.15 + forte * 0.5 * pul : 0.2));
        if (nome === 'SUL') for (let j = 0; j < 3; j++) { const q = ((t * 0.35 + j / 3) % 1); A(1 - q, () => { g.strokeStyle = cor; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6 + q * 36 * s, 0, Math.PI * 2); g.stroke(); }); }
        rotulo(nome, x, y + 66 * s, cor, 18);
      }
    } else brilho(vx, vy, 40, '#38e0bd', 0.08 + 0.2 * pul);
    if (p.bolsas || p.pulsa || p.treme || p.vem) for (let i = 0; i < 40; i++) {   // as bolsas nas paredes, de longe para perto
      const z = N * 0.85 - (i / 40) * N * 0.8 - fr, s = sc(z); if (z < 0.2 || (p.divide && z > 4)) continue;
      const a = hash(i, 901) * Math.PI * 2, x = vx + Math.cos(a) * 200 * s * 0.92, y = vy + Math.sin(a) * 180 * s * 0.92;
      const apagada = (p.treme && hash(i, 902) < 0.3) || (p.apagadas && hash(i, 903) < 0.4);
      const on = apagada ? 0.05 : 0.25 + 0.75 * onda7(t, c.plano_ini + z * 0.08), r = (8 + hash(i, 904) * 6) * s;
      circ(x, y, r, apagada ? '#10241c' : '#164a38'); A(on, () => circ(x - r * 0.2, y - r * 0.2, r * 0.75, '#38e0bd'));
      if (on > 0.4) brilho(x, y, r * 2.4, '#38e0bd', on * 0.35);
      A(0.6, () => seg({ x: x - r * 0.5, y }, { x: x + r * 0.4, y: y - r * 0.3 }, Math.max(1, s * 0.6), '#0b2a20'));
    }
    if (p.vem) {   // a parede ondula: um anel inchado vindo do fundo até vocês, fora do compasso
      const q = (dt * 0.33) % 1, z = N * (1 - q), s = sc(z);
      A(0.8, () => { g.strokeStyle = '#6e5a82'; g.lineWidth = Math.max(2, 10 * s); g.beginPath(); g.ellipse(vx, vy, 205 * s, 186 * s, 0, 0, Math.PI * 2); g.stroke(); });
      for (let j = 0; j < 20; j++) { const a = hash(j, 911) * Math.PI * 2; A(0.6, () => R(vx + Math.cos(a) * 200 * s, vy + Math.sin(a) * 180 * s, 2 * s + 1, 2 * s + 1, '#8a5a3a')); }
    }
    if (p.treme) for (let j = 0; j < 40; j++) { const q = (t * 0.9 + hash(j, 921)) % 1; A(0.6 * (1 - q), () => R(hash(j, 922) * PW, q * PH, 1.5, 3, '#6a5040')); }
    if (p.passo) {   // alguma coisa no fundo do túnel, andando no compasso (só se mexe quando as bolsas acendem)
      const q7 = ((dt % 7) + 7) % 7, n = Math.floor(dt / 7), anda = q7 < 1.2, zz = Math.max(1.8, 4.5 - (n + Math.min(1, q7 / 1.2)) * 0.5), s = sc(zz);
      const sx = vx + 10 * s, sy = vy + 150 * s;
      brilho(sx, sy - 40 * s, 90 * s, '#38e0bd', 0.25 + 0.45 * pul); for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2; circ(vx + Math.cos(a) * 160 * s, vy + Math.sin(a) * 140 * s, 7 * s, '#164a38'); A(0.3 + 0.7 * pul, () => circ(vx + Math.cos(a) * 160 * s, vy + Math.sin(a) * 140 * s, 5 * s, '#38e0bd')); }
      const pa = anda ? Math.sin(q7 / 1.2 * Math.PI * 2) : 0, bob2 = anda ? Math.abs(pa) * 2 * s : 0;
      const silh = (cor) => {   // capacete, mochila, braços e pernas que andam: a forma de um traje
        const yb = sy - bob2;
        g.fillStyle = cor;
        g.beginPath(); g.arc(sx, yb - 50 * s, 10 * s, 0, Math.PI * 2); g.fill();                        // capacete
        R(sx - 3 * s, yb - 66 * s, 1.5 * s, 7 * s, cor);                                               // antena
        R(sx - 15 * s, yb - 42 * s, 9 * s, 20 * s, cor);                                               // mochila
        R(sx - 9 * s, yb - 40 * s, 18 * s, 24 * s, cor);                                               // tronco
        for (const [lado, ph] of [[-1, 1], [1, -1]]) {
          g.save(); g.translate(sx + lado * 9 * s, yb - 38 * s); g.rotate(pa * ph * 0.35); R(-2.5 * s, 0, 5 * s, 18 * s, cor); g.restore();   // braços
          g.save(); g.translate(sx + lado * 4 * s, yb - 17 * s); g.rotate(-pa * ph * 0.45); R(-3.5 * s, 0, 7 * s, 18 * s, cor); R(-3.5 * s, 16 * s, 9 * s, 3 * s, cor); g.restore();   // pernas e botas
        }
      };
      if (p.sombra) luz(() => A(0.35 + 0.4 * pul, () => { g.save(); g.translate(0, 0); g.shadowColor = '#38e0bd'; g.shadowBlur = 8 * s; silh('#0b3a2c'); g.restore(); }));
      A(0.96, () => silh('#000000'));
    }
    const chao = vy + 172 * sc(0.6);
    if (p.pendura) {   // pendurados de cabeça para baixo pelo cabo preso numa pedra do teto
      seg({ x: 240, y: 0 }, { x: 205, y: 70 }, 1.6, '#eef0f8'); seg({ x: 240, y: 0 }, { x: 280, y: 78 }, 1.6, '#eef0f8');
      for (const [x, y, quem, f] of [[205, 70, 'voce', 0], [280, 78, 'vinny', 1.4]]) {
        girado(x, y + 30, Math.PI + Math.sin(t * 1.4 + f) * 0.12, () => { const C = colono(x, y + 58, t, { quem, esc: 2.1, pose: 'cai', fase: f }); feixe(C.lamp.x, C.lamp.y, Math.PI / 2, 120, 0.2, 0.25); });
      }
    } else {
      for (const [x, quem, f, d] of [[110, 'voce', 0, 1], [370, 'vinny', 1.7, -1]]) {
        const C = colono(x, Math.min(PH - 4, chao), t, { quem, esc: p.passo || p.divide ? 2.4 : 2.0, dir: d, pose: av ? 'anda' : 'parado', fase: f });
        feixe(C.lamp.x, C.lamp.y, Math.atan2(vy - C.lamp.y, vx - C.lamp.x), 240, 0.15, 0.24);
      }
    }
  },
  bolsa(t, k, p, kf, c) {
    // close na parede: a bolsa verde do tamanho de uma cabeça; a agulha da mangueira de recarga, o gás indo para o traje
    const dt = t - c.plano_ini, pul = onda7(t, c.plano_ini);
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#120d1a'); gr.addColorStop(1, '#07050c'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let y = 10; y < PH; y += 22) A(0.5, () => { g.strokeStyle = '#2a2236'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(240, y + 14, PW, y); g.stroke(); });
    const cx = 270, cy = 128, murcha = p.apaga ? saida(kf * 1.4) * 0.45 : p.fura ? clamp((dt - 1.2) / 6) * 0.25 : 0, r = 62 * (1 - murcha);
    const on = p.apaga ? (1 - saida(kf * 1.6)) * (0.3 + 0.7 * pul) : 0.3 + 0.7 * pul;
    circ(cx, cy, r + 4, '#0b2a20'); circ(cx, cy, r, '#164a38');
    A(on, () => circ(cx - r * 0.15, cy - r * 0.15, r * 0.82, '#2fbf95')); A(on * 0.8, () => circ(cx - r * 0.3, cy - r * 0.35, r * 0.25, '#bff8ee'));
    brilho(cx, cy, r * 2.2, '#38e0bd', on * 0.45);
    for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + 0.3; A(0.7, () => seg({ x: cx + Math.cos(a) * r * 0.2, y: cy + Math.sin(a) * r * 0.2 }, { x: cx + Math.cos(a) * r * 0.95, y: cy + Math.sin(a) * r * 0.95 }, 1.2, '#0e3a2a')); }
    if (murcha > 0.1) for (let j = 0; j < 6; j++) A(0.6, () => seg({ x: cx - r * 0.7 + j * r * 0.25, y: cy - r * 0.6 }, { x: cx - r * 0.6 + j * r * 0.25, y: cy + r * 0.6 }, 1, '#0b2a20'));
    if (p.agulha || p.fura || p.trinca) {
      const entra = p.fura ? saida(clamp(kf / 0.35)) : p.trinca ? 1 : 0, tip = { x: lerp(180, cx - r + 8, entra), y: cy + 6 };
      g.strokeStyle = '#1b1530'; g.lineWidth = 7; g.beginPath(); g.moveTo(-10, 250); g.bezierCurveTo(60, 250, 90, 160, tip.x - 30, tip.y); g.stroke();
      g.strokeStyle = '#3a3352'; g.lineWidth = 4; g.stroke();
      R(tip.x - 34, tip.y - 4, 24, 8, '#8a8fa4'); seg({ x: tip.x - 10, y: tip.y }, tip, 2, '#e4e6f0');
      if (p.fura || p.trinca) for (let i = 0; i < 7; i++) {   // o gás indo pela mangueira até o traje
        const u = 1 - ((dt * 0.7 + i / 7) % 1), a = 1 - u;
        const x = a * a * a * -10 + 3 * a * a * u * 60 + 3 * a * u * u * 90 + u * u * u * (tip.x - 30), y = a * a * a * 250 + 3 * a * a * u * 250 + 3 * a * u * u * 160 + u * u * u * tip.y;
        if (entra > 0.9) A(0.9, () => R(x - 1, y - 1, 3, 3, '#9ff5e2'));
      }
      if (p.trinca) {   // a mangueira trinca no frio: estala e espirra
        const tx = 70, ty = 238; seg({ x: tx - 4, y: ty - 6 }, { x: tx + 3, y: ty + 5 }, 1.5, COR.alerta);
        for (let i = 0; i < 18; i++) { const q = (t * 2.5 + i / 18) % 1, a = -1.4 + hash(i, 931) * 0.8; A(1 - q, () => R(tx + Math.cos(a) * q * 50, ty + Math.sin(a) * q * 50, 2, 2, '#e8f8ff')); }
        if (Math.floor(t * 3) % 2) rotulo('MANGUEIRA TRINCOU', 150, 40, COR.alerta, 18);
      }
    }
    if (p.fura && dt > 1.2) rotulo('O₂ ↑', 400, 40, COR.ok, 26);
    if (p.apaga && kf > 0.5) rotulo('APAGOU', cx, 214, '#8a8fa4', 18);
  },
  teste(t, k, p, kf, c) {
    // de lado: o Batata ajoelhado bate a lanterna na rocha. Fora do pulso: a areia responde e vem; no pulso: nada
    const dt = t - c.plano_ini, pul = onda7(t, c.plano_ini), chao = 206;
    R(0, 0, PW, PH, '#05040a');
    g.fillStyle = '#1c1626'; g.beginPath(); g.ellipse(240, chao, 300, 190, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 18; i++) { const x = 20 + i * 26, y = chao - 150 - Math.sin(i / 17 * Math.PI) * 30 + 40; const on = 0.2 + 0.8 * onda7(t, c.plano_ini + i * 0.02); circ(x, y, 6, '#164a38'); A(on, () => circ(x - 1, y - 1, 4, '#38e0bd')); brilho(x, y, 16, '#38e0bd', on * 0.3); }
    R(0, chao, PW, PH - chao, '#120d18'); R(0, chao, PW, 2, '#3a3050');
    const pulso = p.bate === 'pulso', q7 = ((dt % 7) + 7) % 7;
    const tBate = pulso ? (q7 < 0.25 ? 1 : 0) : (kf > 0.28 && kf < 0.36 ? 1 : 0), bateu = pulso ? dt > 0.3 && q7 < 2.5 : kf > 0.3;
    const mao = { x: 196, y: chao - 4 - (tBate ? 0 : 10 + Math.abs(Math.sin(t * 3)) * 6) };
    colono(110, chao, t, { quem: 'vinny', esc: 2.0, pose: 'parado', fase: 1.2 });
    const C = colono(170, chao, t, { quem: 'voce', esc: 2.0, pose: 'agacha', mao });
    R(mao.x - 3, mao.y - 2, 10, 5, '#c9ced9'); brilho(mao.x + 8, mao.y, 10, '#fff4c2', 0.6);
    if (bateu) {
      const desde = pulso ? q7 : (kf - 0.3) * 8, cor = pulso ? '#38e0bd' : COR.alerta;
      for (let j = 0; j < 3; j++) { const rr2 = (desde * 70 + j * 30) % 200; A(clamp(1 - rr2 / 200), () => { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); g.ellipse(200, chao + 4, rr2, rr2 * 0.18, 0, 0, Math.PI * 2); g.stroke(); }); }
    }
    // o verme debaixo do chão: fora do pulso, vira e vem; no pulso, passa reto
    const hx = pulso ? 300 + dt * 18 : (kf > 0.32 ? 470 - (kf - 0.32) * 380 : 470), dir = pulso ? -1 : 1;
    const pts = []; for (let i = 0; i < 12; i++) pts.push({ x: hx + i * 10 * dir, y: chao + 10 - Math.sin(i / 11 * Math.PI) * 15 });
    verme(pts, 9, t, { chao, cabeca: false, t7: c.plano_ini }); jorro(hx + 50 * dir, chao, 0.5, t, 3, 1.3);
    painel(150, 18, 180, 22, '#07060f'); R(154, 24, 172 * (q7 / 7), 10, '#1e5a4a'); R(154 + 172 * 0.0, 22, 3, 14, '#38e0bd');
    rotulo('PULSO · 7 s', 240, 54, '#5ef2d0', 13);
    if (bateu) rotulo(pulso ? 'NO PULSO · NADA' : 'FORA DO PULSO · ELE VEM', 240, 220, pulso ? COR.ok : COR.alerta, 20);
  },
  passoPulso(t, k, p, kf, c) {
    // de lado, no túnel: três passos curtos enquanto as bolsas estão acesas; parados no escuro. 'erra': o seu pé desce antes da luz
    const dt = t - c.plano_ini, q7 = ((dt % 7) + 7) % 7, n = Math.floor(dt / 7), chao = 214;
    const erro = p.erra && kf > 0.4, aceso = q7 < 2.2;
    const tr = erro ? (hash(Math.floor(t * 24), 5) - 0.5) * 4 : 0;
    g.save(); g.translate(tr, 0);
    R(-10, 0, PW + 20, PH, '#04030a');
    g.fillStyle = '#1a1424'; g.beginPath(); g.moveTo(-10, chao); g.quadraticCurveTo(240, -60, PW + 10, chao); g.fill();
    for (let i = 0; i < 16; i++) { const x = 10 + i * 31, y = 70 + Math.abs(i - 7.5) * 7; const on = aceso ? 0.3 + 0.7 * onda7(t, c.plano_ini) : 0.06; circ(x, y, 7, '#164a38'); A(on, () => circ(x - 1, y - 1, 5, '#38e0bd')); brilho(x, y, 18, '#38e0bd', on * 0.35); }
    R(-10, chao, PW + 20, PH - chao, '#0e0a14'); R(-10, chao, PW + 20, 2, '#3a3050');
    const andou = (n * 2.2 + Math.min(q7, 2.2)) * 11, base = 90 + (andou % 160);
    const pB = base + 70, pV = base;
    seg({ x: pV + 6, y: chao - 30 }, { x: pB - 6, y: chao - 30 }, 1.6, '#eef0f8');
    const CV = colono(pV, chao, t, { quem: 'vinny', esc: 2.1, pose: aceso ? 'anda' : 'parado', fase: 1.5 });
    const CB = colono(pB, chao, t, { quem: 'voce', esc: 2.1, pose: aceso || erro ? 'anda' : 'parado' });
    feixe(CB.lamp.x, CB.lamp.y, 0.15, 160, 0.16, 0.22); feixe(CV.lamp.x, CV.lamp.y, 0.15, 120, 0.16, 0.16);
    if (erro) for (let j = 0; j < 3; j++) { const rr2 = ((t - c.plano_ini) * 90 + j * 40) % 240; A(clamp(1 - rr2 / 240), () => { g.strokeStyle = COR.alerta; g.lineWidth = 2; g.beginPath(); g.ellipse(pB + 8, chao + 3, rr2, rr2 * 0.16, 0, 0, Math.PI * 2); g.stroke(); }); }
    g.restore();
    painel(150, 18, 180, 22, '#07060f'); R(154, 24, 172 * Math.min(1, q7 / 7), 10, aceso ? '#2fbf95' : '#2a2438'); R(154, 22, 172 * 2.2 / 7, 2, '#38e0bd');
    if (erro) { if (Math.floor(t * 4) % 2) rotulo('FORA DO PULSO!', 240, 60, COR.alerta, 26); }
    else rotulo(aceso ? 'LUZ · 3 PASSOS' : 'ESCURO · PARADOS', 240, 60, aceso ? '#5ef2d0' : '#8a8fa4', 18);
  },
  sonar(t, k, p, kf, c) {
    // o intercom pega um ping grave do sul: não bate no pulso de 7 s (os vermes); bate quando quer (máquina da colônia)
    const dt = t - c.plano_ini;
    R(0, 0, PW, PH, '#04060b');
    const cx = 240, cy = 262;
    for (let r = 40; r <= 240; r += 40) A(0.5, () => { g.strokeStyle = '#123040'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke(); });
    for (let a = 0; a <= 6; a++) A(0.4, () => seg({ x: cx, y: cy }, { x: cx + Math.cos(Math.PI + a * Math.PI / 6) * 240, y: cy + Math.sin(Math.PI + a * Math.PI / 6) * 240 }, 1, '#123040'));
    const PINGS = [0.4, 3.1, 4.6, 8.9, 10.2, 13.8, 17.5, 19.1, 23.6, 26.0];
    for (const pt of PINGS) { const d = ((dt % 28) + 28) % 28 - pt; if (d < 0 || d > 3.2) continue; const r = d * 80;
      A(clamp(1 - d / 3.2), () => { g.strokeStyle = '#8fe6ff'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy + 40, r, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); });
      if (d < 0.4) brilho(cx, PH, 80, '#8fe6ff', 0.6); }
    for (let i = 0; i < 6; i++) { const on = onda7(t + i * 0.0, c.plano_ini) ; A(0.2 + 0.6 * on, () => circ(120 + i * 48, 120, 3, '#38e0bd')); }
    rotulo('PULSO DOS VERMES · SEMPRE 7 s', 240, 100, '#38e0bd', 12);
    // o intercom: a linha do sinal
    painel(40, 20, 400, 46, '#07060f');
    for (let x = 0; x < 392; x += 2) { const d = ((dt % 28) + 28) % 28, perto = PINGS.some((pt) => Math.abs(d - pt - x / 392 * 0.6) < 0.25); const a = perto ? Math.sin(x * 0.4) * 16 : (hash(x, Math.floor(t * 20)) - 0.5) * 3; R(44 + x, 43 - Math.abs(a), 2, Math.abs(a) * 2 + 1, perto ? '#8fe6ff' : '#3a3352'); }
    rotulo('PING · SUL · IRREGULAR', 240, 170, '#8fe6ff', 20);
    if (p.mapa) { painel(352, 120, 112, 96, '#07060f'); seg({ x: 408, y: 136 }, { x: 400, y: 206 }, 2, '#3a3352'); circ(408, 140, 3, COR.ouro); rotulo('VOCÊS', 408, 128, COR.ouro, 9); for (let j = 0; j < 3; j++) A(0.6, () => R(396 - j, 180 + j * 8, 9 + j * 2, 2, '#8fe6ff')); rotulo('↓ SUL', 408, 212, '#8fe6ff', 10); }
  },
  paredeRiscos(t, k, p, kf, c) {
    // riscos de lápis na rocha do túnel, em grupos de 7, iguais aos da sua manga. 77. O último ainda solta poeira
    const dt = t - c.plano_ini, e = p.perto || p.ultimo ? 1.5 : 1;
    R(0, 0, PW, PH, '#0c0912');
    for (let i = 0; i < 260; i++) A(0.5, () => R(hash(i, 941) * PW, hash(i, 942) * PH, 2 + hash(i, 943) * 6, 1, i % 3 ? '#1c1626' : '#241c30'));
    const lx = 240 + Math.sin(t * 0.6) * 30, ly = 130 + Math.cos(t * 0.5) * 12;
    luz(() => { const gr = g.createRadialGradient(lx, ly, 10, lx, ly, 230); gr.addColorStop(0, 'rgba(255,244,200,0.22)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); });
    g.save(); g.translate(240, 135); g.scale(e, e); g.translate(-240, -135);
    if (p.ultimo) g.translate(-120, -28);
    if (p.laco) { g.translate(240, 135); g.scale(1.6, 1.6); g.translate(-240, -135); g.translate(30, 25); }
    const conta = p.conta ? Math.floor(clamp(kf * 1.25) * 11 + 0.0001) : 11;
    for (let gi = 0; gi < 11; gi++) {
      const linha = gi < 6 ? 0 : 1, col = linha ? gi - 6 : gi, x0 = 60 + col * 62 + (linha ? 31 : 0), y0 = 70 + linha * 86;
      const real = gi < conta;
      for (let j = 0; j < 7; j++) {
        const a = j < 6 ? { x: x0 + j * 7 + hash(gi, j) * 2, y: y0 } : { x: x0 - 4, y: y0 + 34 }, b = j < 6 ? { x: a.x + 2, y: y0 + 54 + hash(j, gi) * 4 } : { x: x0 + 44, y: y0 + 14 };
        seg(a, b, 2, real ? '#9a96a8' : '#4a4658');
        if (j === 6) { g.strokeStyle = real ? '#9a96a8' : '#4a4658'; g.lineWidth = 2; g.beginPath(); g.arc(b.x + 3, b.y - 2, 3.5, 0, Math.PI * 2); g.stroke();
          if (p.laco && gi === 2) A(0.6 + 0.4 * Math.sin(t * 5), () => { g.strokeStyle = COR.alerta; g.lineWidth = 1.5; g.beginPath(); g.arc(b.x + 3, b.y - 2, 12, 0, Math.PI * 2); g.stroke(); }); }
        if (gi === 10 && j === 6 && p.ultimo) {
          A(0.6 + 0.4 * Math.sin(t * 5), () => { g.strokeStyle = COR.alerta; g.lineWidth = 2; g.beginPath(); g.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, 32, 18, 0, 0, Math.PI * 2); g.stroke(); });
          if (p.poeira) for (let i = 0; i < 16; i++) { const q = (dt * 0.8 + hash(i, 951)) % 1, u = hash(i, 952); A(1 - q, () => R(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + q * 60, 1.5, 1.5, '#c9b8a8')); }
        }
      }
      if (p.conta && gi < conta && gi === conta - 1) rotulo(String((gi + 1) * 7), x0 + 18, y0 - 12, COR.ouro, 14);
    }
    g.restore();
    if (p.laco) rotulo('A SUA LETRA', 240, 64, COR.alerta, 28);
    else if (!p.ultimo) rotulo(p.conta ? String(conta * 7) : '77', 420, 220, COR.ouro, p.conta ? 30 : 22);
  },
  queda(t, k, p, kf, c) {
    // a queda de verdade, em 3 planos: 'funil' (corte de lado: a areia afunda num redemoinho e engole os dois),
    // 'cai' (dentro do poço: as paredes passam subindo, os dois girando, o céu virando um ponto lá em cima),
    // 'tranco' (o cabo enrosca numa pedra: tranco seco, quique, e os dois ficam pendurados de cabeça para baixo)
    const dt = t - c.plano_ini, fase = p.fase || 'funil';
    const corpo = (x, y, a, quem, f, esc = 1.9) => {   // colono girado em torno do meio do corpo; devolve a lanterna no mundo
      let L = null; girado(x, y, a, () => { const C = colono(x, y + 15 * esc, t, { quem, esc, pose: 'cai', fase: f }); L = C.lamp; });
      const dx = L.x - x, dy = L.y - y; return { x: x + dx * Math.cos(a) - dy * Math.sin(a), y: y + dx * Math.sin(a) + dy * Math.cos(a), a };
    };
    if (fase === 'funil') {
      kf = p.ini != null ? lerp(p.ini, p.fim, kf) : kf;   // a fala do funil pode vir em dois pedaços: a animação continua
      const gr = g.createLinearGradient(0, 0, 0, 110); gr.addColorStop(0, "#05040c"); gr.addColorStop(1, "#1a1220"); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
      for (let i = 0; i < 120; i++) R(hash(i, 731) * PW, hash(i, 732) * 96, 1, 1, i % 9 ? '#8a8aa0' : '#ffffff');
      const S = 104, cx = 240, ab = saida(clamp(kf / 0.55)), prof = 112 * ab, larg = 40 + 160 * ab;
      const yS = (x) => S + prof * Math.pow(Math.max(0, 1 - Math.abs(x - cx) / larg), 1.15);
      // camadas de areia por baixo
      g.fillStyle = '#3a2418'; g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 4) g.lineTo(x, yS(x)); g.lineTo(PW, PH); g.fill();
      for (let j = 1; j < 6; j++) { g.strokeStyle = j % 2 ? '#4a2e1e' : '#2e1c12'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= PW; x += 4) { const y = yS(x) + j * 18; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      R(0, S - 1, PW, 1, '#6a4430'); for (let x = 0; x <= PW; x += 4) R(x, yS(x) - 1, 4, 2, '#7a5238');
      // o buraco no fundo do funil e a areia escorrendo para dentro dele
      const bur = clamp((kf - 0.2) / 0.3); if (bur > 0) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx, S + prof - 2, 22 * bur, 8 * bur, 0, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 90; i++) {
        const q = ((dt * (0.5 + hash(i, 741) * 0.6) + hash(i, 742)) % 1), lado = i % 2 ? 1 : -1, x = cx + lado * larg * (1 - q) * (0.2 + 0.8 * hash(i, 743));
        if (ab < 0.05) continue; A(0.8 * ab, () => R(x, yS(x) - 2 - hash(i, 744) * 3, 2, 1, '#a57250'));
      }
      for (let i = 0; i < 30; i++) { const q = ((dt * 1.3 + hash(i, 745)) % 1); if (bur > 0) A(0.7 * (1 - q), () => R(cx - 14 + hash(i, 746) * 28, S + prof + q * 60, 1.5, 3, '#a57250')); }
      // os dois escorregando pela rampa, cada vez mais tortos, até sumirem no buraco
      const esc = clamp((kf - 0.15) / 0.65), some = clamp((kf - 0.72) / 0.28);
      const pos = [['voce', 150, -1, 0], ['vinny', 330, 1, 1.3]].map(([quem, x0, l, f]) => {
        const x = lerp(x0, cx + l * 8, esc * esc), y = yS(x) - 28 + some * some * 120, a = l * (esc * 0.9 + some * 2.4) + Math.sin(t * 6 + f) * 0.08 * esc;
        return { quem, x, y, a, f };
      });
      const L = pos.map(P => corpo(P.x, P.y, P.a, P.quem, P.f));
      cabo({ x: pos[0].x + 6, y: pos[0].y + 4 }, { x: pos[1].x - 6, y: pos[1].y + 4 }, 8 + 6 * Math.sin(t * 5));
      L.forEach(l => feixe(l.x, l.y, l.a - Math.PI / 2 + 0.6, 140, 0.18, 0.22));
      if (some > 0) { g.fillStyle = '#3a2418'; g.fillRect(0, S + prof + 6, PW, PH); }   // a areia da frente esconde o que já caiu
      for (let i = 0; i < 40; i++) { const q = ((dt * 0.8 + hash(i, 747)) % 1); A(0.5 * (1 - q) * ab, () => R(cx + (hash(i, 748) - 0.5) * larg * 1.6, S - q * 50, 2, 2, '#8a6048')); }   // poeira subindo
      return;
    }
    // dentro do poço: as paredes de rocha passam subindo (a câmera cai junto com eles)
    const vel = fase === 'cai' ? 260 : 260 * Math.max(0, 1 - clamp(dt / 0.35)), sobe = fase === 'cai' ? dt * 260 : 260 * 0.175;
    R(0, 0, PW, PH, '#020104');
    const ceuR = fase === 'cai' ? Math.max(4, 60 / (1 + dt * 1.2)) : 4;
    brilho(240, 10, ceuR * 2, '#4a3a6a', 0.5); A(0.9, () => { g.fillStyle = '#1a1430'; g.beginPath(); g.ellipse(240, 6, ceuR * 1.6, ceuR * 0.5, 0, 0, Math.PI * 2); g.fill(); });
    for (const [x0, x1, sem] of [[0, 110, 751], [370, PW, 761]]) {
      g.fillStyle = '#1c1220'; g.fillRect(x0, 0, x1 - x0, PH);
      for (let i = 0; i < 60; i++) {
        const y = ((hash(i, sem) * 600 - sobe) % 600 + 600) % 600 - 160, w = 8 + hash(i, sem + 1) * 40, x = x0 === 0 ? x1 - w * hash(i, sem + 2) - 4 : x0 + w * hash(i, sem + 2) * 0.5;
        R(x, y, w, 3 + hash(i, sem + 3) * 4, i % 3 ? '#2c1e2a' : '#3a2632');
        if (vel > 120) A(0.35, () => R(x, y + 4, w * 0.6, vel * 0.08, '#2a1c28'));   // borrão da velocidade
      }
      const borda = x0 === 0 ? x1 : x0; for (let y = 0; y < PH; y += 6) R(borda - 2 + Math.sin((y + sobe) * 0.09) * 3, y, 4, 6, '#3e2a36');
    }
    for (let i = 0; i < 70; i++) {   // a areia que cai junto, um pouco mais devagar que eles: na tela, sobe
      const y = ((hash(i, 771) * 400 - dt * vel * 0.4) % 300 + 300) % 300 - 15; A(0.6, () => R(120 + hash(i, 772) * 240, y, 1.5, 2 + vel * 0.02, '#8a6048'));
    }
    if (fase === 'cai') {
      const P = [['voce', 200, 0, 3.1], ['vinny', 285, 1.6, -2.4]].map(([quem, x0, f, w]) => ({ quem, f, x: x0 + Math.sin(t * 1.7 + f) * 18, y: 140 + Math.cos(t * 2.1 + f) * 14, a: t * w + f }));
      const L = P.map(Q => corpo(Q.x, Q.y, Q.a, Q.quem, Q.f));
      cabo({ x: P[0].x, y: P[0].y }, { x: P[1].x, y: P[1].y }, 14 * Math.sin(t * 7));
      L.forEach(l => feixe(l.x, l.y, l.a - Math.PI / 2, 150, 0.16, 0.25));
      for (let i = 0; i < 18; i++) { const y = ((hash(i, 781) * 300 - dt * 520) % 300 + 300) % 300; A(0.25, () => R(130 + hash(i, 782) * 220, y, 1, 18, '#cfc3e0')); }   // riscos de vento
      return;
    }
    // tranco: a pedra sobe e para; o cabo engancha nela; quique amortecido; viram de cabeça para baixo e balançam
    const pedraY = lerp(PH + 30, 78, saida(clamp(dt / 0.35)));
    g.fillStyle = '#3a2632'; g.beginPath(); g.moveTo(104, pedraY - 16); g.lineTo(190, pedraY - 6); g.lineTo(210, pedraY + 4); g.lineTo(186, pedraY + 12); g.lineTo(104, pedraY + 22); g.fill(); R(104, pedraY - 16, 86, 3, "#5a3e4c"); R(150, pedraY + 4, 30, 2, "#24161e");
    const gancho = { x: 198, y: pedraY + 2 }, preso = dt > 0.35, dq = Math.max(0, dt - 0.35);
    const quique = preso ? Math.exp(-dq * 3.2) * Math.sin(dq * 16) * 22 : 0, vira = saida(clamp(dq / 0.8));
    if (preso && dq < 0.25) { const tr = (hash(Math.floor(t * 30), 5) - 0.5) * 8 * (1 - dq / 0.25); g.translate(tr, tr * 0.6); }   // a tela treme no tranco
    if (preso && dq < 0.5) for (let i = 0; i < 16; i++) { const a = hash(i, 791) * Math.PI * 2, r = 4 + dq * 60 * hash(i, 792); A(1 - dq * 2, () => R(gancho.x + Math.cos(a) * r, gancho.y + Math.sin(a) * r, 2, 2, '#8a6048')); }
    const P = [['voce', 205, 0, 70], ['vinny', 285, 1.4, 80]].map(([quem, x0, f, comp]) => {
      const bal = preso ? Math.sin(t * 1.4 + f) * 0.14 * (0.4 + 0.6 * vira) : 0;
      const x = preso ? gancho.x + Math.sin(bal + (x0 - 240) * 0.006) * comp + (x0 - gancho.x) * 0.15 : x0, y = preso ? gancho.y + comp + quique : 150;
      return { quem, f, x, y, a: preso ? lerp(t * 2.6 + f, Math.PI, vira) + bal : t * 2.6 + f };
    });
    const L = P.map(Q => corpo(Q.x, Q.y, Q.a, Q.quem, Q.f));
    if (preso) P.forEach(Q => cabo(gancho, { x: Q.x, y: Q.y - 16 * Math.cos(Q.a) }, 0));
    else cabo({ x: P[0].x, y: P[0].y }, { x: P[1].x, y: P[1].y }, 10 * Math.sin(t * 7));
    L.forEach(l => feixe(l.x, l.y, l.a - Math.PI / 2, 150, 0.16, 0.25));
    if (preso && dq < 0.6) rotulo('TRANCO!', 300, 60, '#ffd166', 22);
  },
  pergunta(t, k, p, kf, c) {
    const fimFala = c.palavras.length ? c.palavras[c.palavras.length - 1].f : c.inicio + 3;
    let mostra = clamp((t - fimFala + 0.3) / 0.6), mostraA = mostra, mostraB = mostra;
    if (LT.parte >= 6) {
      CENAS.barracaNorte(t, k, { sombras: true, levanta: true }, 1, c); A(0.6, () => R(0, 0, PW, PH, '#05040a'));
      const ou = c.palavras.find((w) => /^ou$/i.test(w.p.replace(/[^\wà-ú]/gi, '')));
      mostraA = clamp((t - c.inicio - 0.3) / 0.5); mostraB = ou ? clamp((t - ou.i) / 0.5) : mostra; mostra = mostraB;
    } else R(0, 0, PW, PH, '#07060c');
    POS.push(() => {
      for (const [x, cor, txt, al] of [[W * 0.29, COR.ouro, p.a || 'SEGUIR AS MARCAS', mostraA], [W * 0.71, COR.ciano, p.b || 'ESPERAR O RESGATE', mostraB]]) {
        ctx.globalAlpha = al;
        ctx.fillStyle = '#14101f'; ctx.fillRect(x - 320, 380, 640, 220); ctx.fillStyle = cor; ctx.fillRect(x - 320, 380, 640, 8); ctx.fillRect(x - 320, 592, 640, 8);
        T(txt, x, 490, 36, cor, { maxW: 580 });
      }
      ctx.globalAlpha = mostra;
      T('OU', W / 2, 490, 44, '#ffffff');
      ctx.globalAlpha = clamp((t - fimFala - 1.2) / 0.8);
      T('EXPEDIÇÃO NORTE · PARTE ' + LT.parte, W / 2, 820, 34, '#9aa0b5');
      ctx.globalAlpha = 1;
    });
  },
};

function icone(tipo, x, y, i, t) {
  if (tipo === 'cilindro') { R(x - 9, y - 30, 18, 52, '#e4e6f0'); R(x - 9, y - 30, 18, 4, '#ffffff'); R(x - 4, y - 38, 8, 8, '#6b6f86'); R(x - 9, y - 8, 18, 8, COR.ciano); }
  else if (tipo === 'agua') { R(x - 8, y - 22, 16, 36, '#2c6fb8'); R(x - 4, y - 28, 8, 6, '#9aa0b5'); R(x - 6, y - 8, 12, 6, '#8fe6ff'); }
  else if (tipo === 'racao') { R(x - 10, y - 14, 20, 26, '#8a6a42'); R(x - 10, y - 14, 20, 4, '#b8913f'); }
  else if (tipo === 'bateria') { R(x - 30, y - 20, 60, 40, '#2a2140'); R(x - 26, y - 16, 52 * (0.75 - 0.15 * Math.sin(t * 0.3)), 32, COR.ok); R(x + 30, y - 6, 6, 12, '#6b6f86'); }
  else if (tipo === 'diversos') {
    if (i === 0) { R(x - 14, y - 14, 28, 24, '#b8913f'); R(x - 14, y - 6, 28, 2, '#6b4a2e'); }
    if (i === 1) { for (let r = 6; r < 18; r += 4) { g.strokeStyle = '#e2603b'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); } }
    if (i === 2) { R(x - 2, y - 20, 4, 34, '#9aa0b5'); if (Math.floor(t * 2) % 2) R(x - 4, y - 26, 8, 8, COR.alerta); }
    if (i === 3) { circ(x, y, 14, '#9aa0b5'); circ(x, y, 6, '#0f0c17'); }
  }
}

// ---------------------------------------------------------------- tela cheia: relógio, medidores e legenda
function hud(c) {
  if (c.cena === 'pergunta') return;
  ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(40, 36, 470, 74); ctx.fillStyle = COR.ouro; ctx.fillRect(40, 36, 8, 74);
  T(c.relogio || '', 70, 74, 30, '#ffffff', { al: 'left', borda: false });
  if (LT.parte >= 6) {   // etiqueta fixa: quem é "você" nesta parte (troca a cada parte)
    const quem = LT.parte % 2 ? 'BATATA' : 'VINNY';
    ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(40, 118, 470, 62); ctx.fillStyle = PESSOA.voce.faixa; ctx.fillRect(40, 118, 8, 62);
    T('VOCÊ É O ' + quem, 70, 150, 26, PESSOA.voce.faixa, { al: 'left', borda: false });
  }
  const h = c.hud || {};
  ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(W - 700, 36, 660, 74);
  T('O2 ' + (h.o2 || '—'), W - 672, 74, 20, COR.ciano, { al: 'left', borda: false });
  T((h.temp != null ? h.temp + '°C' : ''), W - 380, 74, 20, '#c9ced9', { al: 'left', borda: false });
  const s = h.sinal ?? 0;
  T(s ? 'SINAL OK' : 'SEM SINAL', W - 64, 74, 20, s ? COR.ok : COR.alerta, { al: 'right', borda: false });
}
function legenda(c, t) {
  const ws = c.palavras || [];
  if (!ws.length || (c.mix ?? 1) < 0.5) return;
  // blocos de até 3 palavras; quebra também na pontuação
  const blocos = []; let atual = [];
  ws.forEach((w, i) => { atual.push(w); if (atual.length >= 3 || /[.,!?:]$/.test(w.p) || i === ws.length - 1) { blocos.push(atual); atual = []; } });
  const b = blocos.find((bl, i) => t >= bl[0].i - 0.05 && t < (blocos[i + 1] ? blocos[i + 1][0].i - 0.05 : bl[bl.length - 1].f + 0.5));
  if (!b) return;
  const txt = b.map((w) => w.p).join(' ').toUpperCase().replace(/^[.…]+|[.,…]+$/g, '');   // sem reticências soltas na legenda
  const fino = LT.ritmo === 'tenso', tom = c.tom || [];
  const baixo = fino && tom.some((m) => SUSSURRO.test(m)), corre = fino && tom.some((m) => CORRE.test(m));
  const pulo = fino ? 1 + 0.07 * (1 - saida(clamp((t - b[0].i) / 0.14))) : 1;
  const q = Math.floor(t * 20), tremeX = corre ? (hash(q, 41) - 0.5) * 6 : 0, tremeY = corre ? (hash(q, 42) - 0.5) * 4 : 0;
  const tam = (baixo ? 50 : corre ? 64 : 60) * pulo;
  // fala de personagem entre aspas: rádio em ciano, conversa direta (intercom do traje) em cor de quem fala
  const COR_FALA = { vinny: '#b8f27a', batata: '#ffb86b', batata_p1: '#ffb86b', vega: '#8fe6ff', vega_p1: '#8fe6ff' };
  const personagem = c.voz && !['narrador', 'callum'].includes(c.voz);
  T(personagem ? `“${txt}”` : txt, W / 2 + tremeX, H - 92 + tremeY, tam, c.radio ? '#8fe6ff' : personagem ? (COR_FALA[c.voz] || '#ffe28a') : baixo ? '#d3d7e4' : '#ffffff', { maxW: W - 200 });
}

// visor do capacete (você está de traje): borda escura arredondada, reflexo que corre devagar e o vapor da
// respiração que embaça a parte de baixo a cada expiração
const VISOR = new Set(['frente', 'dunas', 'caminhada', 'topo', 'partindo', 'marcas', 'traje', 'trilha', 'crista', 'porDoSol', 'medida', 'luzes',
  'abrindo', 'descida', 'tubo', 'jardim', 'anel', 'tampa', 'fita', 'inventario', 'escuro', 'lago', 'pedras', 'claraboia',
  'escada', 'degrau', 'borda', 'trajeVazio', 'caderno', 'poco', 'saida']);
function visor(t, c) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,3,8,0.92)';
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.ellipse(W / 2, H / 2 + 20, W * 0.56, H * 0.6, 0, 0, Math.PI * 2); ctx.fill('evenodd');
  const r = ctx.createLinearGradient(0, 0, W, H);
  const q = (t * 0.05) % 1;
  r.addColorStop(Math.max(0, q - 0.05), 'rgba(255,255,255,0)'); r.addColorStop(q, 'rgba(255,255,255,0.06)'); r.addColorStop(Math.min(1, q + 0.05), 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  const resp = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * (c.cena === 'traje' ? 0.55 : 0.3))), 3);
  const nv = ctx.createRadialGradient(W / 2, H + 80, 50, W / 2, H + 80, 620);
  nv.addColorStop(0, `rgba(220,230,240,${0.22 * resp})`); nv.addColorStop(1, 'rgba(220,230,240,0)');
  ctx.fillStyle = nv; ctx.fillRect(0, H - 600, W, 600);
  ctx.restore();
}

// ---------------------------------------------------------------- câmera e tomadas
// Cada cenário tem enquadramentos ("focos"): [x, y, zoom, ...palavras que puxam este foco] em coordenadas da tela
// interna. Cada fala é cortada em tomadas de ~2-4 s (nas pausas da frase) e cada tomada escolhe um foco:
// a 1ª de um cenário novo é o plano geral; as outras vão para o que a fala está dizendo, ou alternam.
// No roteiro, "cam": ["muro", "acamp"] força os focos de cada tomada da fala, na ordem.
const FOCOS = {
  acao: { geral: [240, 135, 1] },
  portaVerme: { geral: [240, 135, 1] },   // as ações da Parte 8 já vêm enquadradas: sem zoom automático
  gotas: { geral: [240, 135, 1], gota: [260, 130, 1.6, 'gota', 'gotas', 'escorre', 'visor'], conta: [330, 80, 1.5, 'quantas', 'seis'], semente: [70, 220, 2.6, 'semente', 'pisca'] },
  radioFesta: { geral: [240, 135, 1], colonia: [240, 150, 2.2, 'colônia', 'festa', 'morangos', 'brinde', 'cinquenta'], radio: [240, 200, 1.4, 'música', 'copos'] },
  mapaVermes: { geral: [240, 135, 1], voces: [200, 100, 1.5, 'vocês'], torre: [300, 180, 1.5, 'torre', 'festa'] },
  radio: { geral: [240, 135, 1], onda: [240, 125, 1.9, 'chiado', 'voz', 'sinal', 'palavra', 'some'], luzes: [150, 72, 2.8, 'luz'], falante: [240, 232, 2.2, 'som', 'escuta'], nivel: [420, 125, 2.4] },
  frente: { geral: [240, 135, 1], muro: [300, 92, 1.8, 'parede', 'tempestade', 'estrelas', 'poeira', 'horizonte', 'marrom', 'engole'], acamp: [150, 190, 2.4, 'barraca', 'prender', 'entrar', 'estaca'],
    antena: [195, 175, 2.6, 'antena', 'baixar', 'vinny'], rover: [310, 195, 2.3, 'rover'], timer: [362, 62, 2.4, 'minutos', 'painel', 'trinta'] },
  roverPainel: { geral: [240, 135, 1], volta: [240, 152, 2.2, 'volta-casa', 'sozinho', 'volta'], contador: [240, 196, 2.5, 'horas', 'trinta', 'seis', 'tempo'],
    status: [175, 86, 2.3, 'base', 'ouvir', 'sinal', 'linha', 'acende'], rota: [240, 216, 2.2, 'rota', 'gravada', 'caminho', 'perguntar'] },
  gravacao: { geral: [240, 135, 1], tela: [240, 100, 1.9, 'diário', 'grava', 'perdemos', 'tempestade', 'trilha', 'perigoso'], botao: [250, 212, 2.6, 'aponta', 'bate', 'aperta', 'botão', 'rápido', 'gravador'] },
  acampamento: { geral: [240, 135, 1], barraca: [125, 200, 2.4, 'lona', 'barraca', 'zíper', 'estala'], antena: [200, 190, 2.4, 'antena', 'desce'], rover: [330, 200, 2.2, 'rover'], ceu: [240, 70, 1.6, 'vento', 'poeira', 'céu', 'dia', 'chá'] },
  barraca: { geral: [240, 135, 1], vinny: [330, 175, 2.3, 'vinny', 'ele', 'piada', 'sorri', 'olha'], voce: [110, 180, 2.0, 'você', 'seu', 'sua', 'mão'],
    lanterna: [240, 85, 2.4, 'lanterna', 'luz', 'escuro', 'acesa'], caderno: [180, 220, 2.6, 'caderno', 'conta', 'anota', 'número'] },
  item: { geral: [240, 135, 1], itens: [240, 122, 1.5], rotulo: [240, 214, 2.0, 'kg', 'litros', 'sóis', 'sol', 'por', 'quilos'] },
  alcance: { geral: [240, 135, 1], voces: [240, 66, 2.2, 'vocês', 'acampamento'], base: [240, 218, 2.2, 'base', 'quilômetros', 'km', 'casa'], raio: [240, 140, 1.4, 'alcance', 'rádio', 'quarenta'] },
  semente: { geral: [240, 135, 1], vaso: [240, 175, 2.0, 'vaso', 'semente', 'batata', 'lacrada'], broto: [240, 145, 2.8, 'broto', 'cresce', 'folha', 'gota', 'água'] },
  chao: { geral: [240, 135, 1], tic: [240, 228, 2.4, 'tic', 'som', 'areia', 'debaixo', 'sete'], piso: [240, 100, 1.8, 'chão', 'piso'] },
  fato: { geral: [240, 135, 1], esq: [135, 150, 1.9, 'terra', 'farinha', 'voltas', 'rodas', 'satélites'], dir: [345, 140, 1.9, 'marte', 'poeira', 'sol', 'zero', 'opportunity'], topo: [240, 50, 2.2] },
  vazamento: { geral: [240, 135, 1], furo: [160, 62, 2.8, 'furo', 'fita', 'buraco', 'teto', 'costura', 'chia'], manometro: [360, 165, 2.2, 'pressão', 'ponteiro', 'cai', 'hectopascal'], mao: [150, 95, 2.2, 'mão', 'luva', 'faca', 'cinto'] },
  filtro: { geral: [240, 135, 1], filtro: [180, 145, 2.1, 'filtro', 'bate', 'sacode', 'poeira'], agenda: [365, 135, 2.0, 'agenda', 'horas', 'rotina', 'novo'] },
  estatica: { geral: [240, 135, 1], tela: [240, 135, 1.6], centro: [240, 135, 2.6, 'voz', 'vega', 'batata', 'nome'] },
  mapa: { geral: [240, 135, 1], trilha: [270, 200, 2.0, 'trilha', 'rota', 'pegadas'], duvida: [330, 85, 2.4, 'onde', 'ninguém', 'sabe'] },
  planeta: { geral: [240, 135, 1], leve: [240, 140, 1.25] },
  pulsos: { geral: [240, 135, 1], sinal: [180, 110, 2.0, 'quatro', 'um', 'sete', 'pulsos', 'toques'], legenda: [240, 212, 2.2, 'base', 'isto', 'três'] },
  dunas: { geral: [240, 135, 1], rover: [240, 205, 2.4, 'rover', 'poeira', 'rodas'], barraca: [95, 210, 2.6, 'barraca'], trilha: [140, 52, 2.4, 'trilha', 'nenhuma', 'apagou'] },
  caminhada: { geral: [240, 135, 1], duo: [200, 150, 1.6, 'vocês', 'sobe', 'passo', 'duna', 'vinny'], topo: [380, 72, 2.2, 'topo', 'metros', 'seiscentos'] },
  traje: { geral: [240, 135, 1], o2: [240, 190, 2.3, 'oxigênio', 'por cento', 'alarme', 'traje', 'doze'], valvula: [380, 100, 2.6, 'válvula'] },
  topo: { geral: [240, 135, 1], vinny: [80, 220, 2.2, 'vinny'], vale: [220, 205, 1.8, 'rover', 'barraca', 'lá', 'embaixo', 'farol'] },
  partindo: { geral: [240, 135, 1], rover: [330, 200, 2.0, 'rover', 'vai', 'embora', 'parte', 'rodas', 'reboque'], voces: [100, 210, 2.4, 'você', 'vinny', 'corre', 'grita', 'mão'] },
  marcas: { geral: [240, 135, 1], pegadas: [200, 168, 2.0, 'pegadas', 'suas', 'nossas'], zigue: [300, 168, 2.4, 'marcas', 'zigue', 'frescas', 'não são'], norte: [420, 62, 2.4, 'norte'] },
  pergunta: { geral: [240, 135, 1] },
  trilha: { geral: [240, 135, 1], dupla: [236, 190, 2.2, 'vocês', 'puxam', 'andam', 'trenó'], marcas: [300, 222, 2.4, 'marcas', 'linhas', 'norte', 'trilha'], fundo: [80, 160, 2.0, 'rover', 'barraca', 'trás', 'sul', 'baliza'], placa: [400, 216, 2.6, 'placa', 'metal', 'acabam'] },
  dupla: { geral: [240, 135, 1], voce: [150, 150, 1.8, 'você', 'seu'], parceiro: [330, 150, 1.8, 'batata', 'ele', 'dele'] },
  recarga: { geral: [240, 135, 1], cilindro: [90, 130, 2.0, 'cilindro', 'mangueira'], medidores: [330, 135, 1.9, 'por cento', 'ponteiro', 'traje', 'sessenta', 'nove', 'onze'] },
  baliza: { geral: [240, 135, 1], luz: [260, 160, 2.4, 'luz', 'piscada', 'pisca', 'liga'], barraca: [175, 200, 2.0, 'barraca'] },
  treno: { geral: [240, 135, 1], carga: [240, 140, 1.3, 'cilindros', 'água', 'rações', 'vasinho', 'semente'], cabo: [400, 135, 2.2, 'cabo', 'amarra'] },
  medida: { geral: [240, 135, 1], trena: [240, 225, 2.2, 'centímetros', 'metros', 'passos'], furo: [240, 86, 2.6, 'furos', 'moeda', 'fundos', 'redondos'], zigue: [180, 140, 1.7, 'vira', 'curva', 'sete'] },
  redemoinho: { geral: [240, 135, 1], coluna: [300, 120, 1.7, 'redemoinhos', 'prédios'], rastro: [160, 225, 2.2, 'rastros', 'chão', 'órbita'] },
  embacado: { geral: [240, 135, 1], baixo: [240, 200, 1.8, 'vapor', 'embaça'] },
  crista: { geral: [240, 135, 1], topo: [80, 70, 2.3, 'sobe', 'trenó', 'cabo', 'luva'], meio: [240, 150, 1.7, 'rola', 'cilindro', 'desce', 'areia'], pedra: [410, 235, 2.4, 'pedra', 'parou', 'joelho'] },
  porDoSol: { geral: [240, 135, 1], sol: [240, 155, 2.2, 'azul', 'sol', 'luz'], voces: [210, 175, 2.4, 'vocês', 'alto', 'duna'] },
  noite: { geral: [240, 135, 1], ceu: [240, 70, 1.6, 'fobos', 'lua', 'céu', 'oeste'], dupla: [240, 200, 2.4, 'costas', 'calor', 'dormem', 'acorda', 'capacete'] },
  escotilha: { geral: [240, 135, 1], numero: [240, 135, 1.6, 'quatro', 'sete', 'tinta', 'pintado'], borda: [330, 160, 2.2, 'metal', 'redonda', 'visor'] },
  luzes: { geral: [240, 135, 1], luz: [250, 160, 2.8, 'luz', 'piscando', 'baliza', 'vindo', 'mexendo'], voces: [240, 210, 1.6, 'vocês', 'trás'] },
  // Parte 3
  abrindo: { geral: [240, 135, 1], trava: [240, 150, 1.8, 'trava', 'gira', 'força', 'tampa'], luvas: [240, 165, 2.4, 'luva', 'mãos', 'vinny', 'conta'], boca: [240, 120, 1.6, 'chia', 'sobe', 'pressão', 'bafo', 'escuro'] },
  descida: { geral: [240, 135, 1], degrau: [240, 170, 1.9, 'degrau', 'degraus', 'escada', 'desce', 'conta'], veio: [150, 120, 2.0, 'parede', 'veio', 'luz', 'acende', 'verde'], numero: [240, 70, 1.7, 'quatro', 'um', 'sete', 'quarenta', 'trinta'] },
  tubo: { geral: [240, 135, 1], arco: [300, 64, 1.6, 'teto', 'arco', 'metros', 'tamanho', 'catedral', 'gravidade'], voces: [150, 180, 1.7, 'vocês', 'vinny', 'você', 'parado', 'caderno'], chao: [290, 160, 1.5, 'marcas', 'chão', 'zigue', 'saem'], fundo: [300, 118, 2.3, 'escuro', 'fundo', 'túnel', 'some'] },
  jardim: { geral: [240, 135, 1], fios: [220, 170, 1.7, 'fios', 'filamentos', 'crescem', 'mexem', 'vento'], ponta: [250, 120, 2.2, 'ponta', 'pontas', 'brilha', 'vira', 'luz'], bolhas: [240, 170, 2.0, 'bolhas', 'sobem', 'respira', 'gás', 'ar'], vinny: [380, 222, 2.4, 'vinny', 'ele', 'mão', 'luva'] },
  sensor: { geral: [240, 135, 1], tela: [240, 110, 1.7], numero: [300, 110, 2.4, 'oxigênio', 'pressão', 'graus', 'hectopascal', 'por cento', 'sobe'] },
  anel: { geral: [240, 135, 1], dentes: [240, 60, 2.0, 'dente', 'gira', 'tic', 'sete', 'segundos', 'contrário'], centro: [240, 124, 2.3, 'quatro', 'um', 'código', 'brilha', 'riscos'], voce: [120, 205, 2.2, 'você', 'luva', 'encosta'] },
  desenho: { geral: [240, 135, 1], domos: [180, 180, 2.4, 'domos', 'colônia', 'base', 'casa', 'círculos'], linha: [300, 100, 2.0, 'linha', 'norte', 'trilha', 'rota'], ponto: [368, 60, 3.0, 'ponto', 'vocês', 'dois', 'aqui'] },
  tampa: { geral: [240, 135, 1], boca: [240, 135, 2.0, 'tampa', 'fecha', 'estrelas', 'escotilha', 'batidas', 'bate'] },
  // Parte 4
  ligados: { geral: [240, 135, 1], cilindro: [125, 160, 2.2, 'cilindro', 'costas'], mangueira: [230, 170, 1.7, 'mangueira', 'traje'], relogio: [240, 46, 2.6, 'ar', 'minutos', 'onze', 'vinte'], dupla: [240, 170, 1.4, 'dois', 'vocês'] },
  fita: { geral: [240, 135, 1], trinca: [215, 129, 2.0, 'trinca', 'fita', 'cola', 'bolsinha', 'assobio'], batata: [250, 125, 1.3, 'batata', 'ele', 'mão', 'luva'] },
  inventario: { geral: [240, 135, 1], vaso: [420, 190, 2.2, 'vasinho', 'semente', 'bolsinha'], lanternas: [96, 190, 2.0, 'lanternas'], cabo: [204, 190, 2.0, 'cabo', 'fita'] },
  escuro: { geral: [240, 135, 1], sombras: [372, 130, 1.7, 'sombras', 'dois'], voces: [175, 210, 2.0, 'batata', 'lanterna', 'apaga'], fundo: [270, 120, 1.6, 'parede', 'pulso', 'sete'] },
  lago: { geral: [240, 135, 1], agua: [240, 196, 1.7, 'preto', 'liso', 'parado', 'água'], fundoLago: [240, 196, 2.1, 'luzes', 'grupos', 'quatro', 'sete'], marcas: [262, 240, 2.4, 'marcas', 'entram'], outro: [380, 140, 2.4, 'outro', 'lado', 'saem'], voces: [108, 230, 2.4, 'vocês'] },
  pedras: { geral: [240, 135, 1], luzLonge: [440, 110, 2.2, 'luz', 'cima', 'fraca'], pedra: [200, 220, 2.0, 'pedra', 'pedras', 'acende', 'afunda'], dupla: [250, 195, 1.8, 'batata', 'pula', 'cabo', 'puxa'], voce: [288, 178, 2.4, 'você', 'olha', 'sétima'], bota: [288, 190, 3.2, 'bota', 'canela', 'congela', 'solta'] },
  claraboia: { geral: [240, 135, 1], bilhete: [240, 172, 2.4, 'fita', 'escrito', 'mão', 'hora'], etiqueta: [240, 96, 2.0, 'etiqueta', 'série', 'número', 'nova'], ceu: [240, 36, 2.4, 'estrelas', 'alto', 'luz', 'bate', 'cima'], degraus: [130, 130, 1.8, 'degraus', 'espiral', 'parede'], cilindro: [244, 214, 2.8, 'cilindro', 'oxigênio', 'chão'], ponteiro: [300, 200, 2.6, 'ponteiro', 'cheio'], voces: [134, 222, 2.4, 'vocês', 'batata'] },
  // Parte 5
  escada: { geral: [240, 135, 1], voce: [210, 108, 2.0, 'você', 'seu', 'sua', 'ombros', 'botas', 'crava', 'conta'], vinny: [282, 70, 2.0, 'vinny', 'ele', 'dele'],
    baixo: [192, 182, 1.2, 'pendurado', 'cai', 'cabo', 'vazio', 'beirada', 'puxa', 'palmo', 'luva'], ceu: [330, 50, 1.8, 'luz', 'cima', 'último', 'alto', 'batidas'],
    parede: [300, 140, 1.5, 'degrau', 'laje', 'parede', 'escada', 'mesa'], prof: [150, 212, 1.6, 'metros', 'oitenta', 'lago', 'fundo', 'abaixo'] },
  degrau: { geral: [240, 135, 1], pegada: [184, 134, 2.3, 'pegada', 'sola', 'logo', 'calcanhar', 'descendo'], bota: [236, 112, 1.6, 'bota', 'tamanho', 'desgaste', 'ponta'],
    trinca: [280, 150, 1.8, 'estala', 'quebra', 'degrau'], faca: [250, 140, 1.6, 'faca', 'lâmina', 'corta', 'solta'], luva: [240, 135, 1.0, 'luva', 'parede', 'pedra', 'sente', 'encostado'], cabo: [250, 110, 1.5, 'cabo', 'cinto', 'ponta', 'amarra'] },
  caderno: { geral: [240, 135, 1], pagina: [240, 110, 1.7, 'anota', 'caderno', 'letra', 'página', 'escrita', 'vira'], aviso: [250, 130, 2.0, 'ombro', 'toca', 'não', 'dele'] },
  borda: { geral: [240, 135, 1], buraco: [120, 200, 1.7, 'cabeça', 'fora', 'último', 'boca', 'trás', 'embaixo'], traje: [298, 192, 2.2, 'traje', 'sentado', 'costas', 'chave', 'lanterna', 'ombro', 'capacete', 'passos'],
    ceu: [240, 70, 1.5, 'estrelas', 'vento', 'marte', 'frio'], norte: [388, 160, 2.3, 'horizonte', 'pisca', 'norte', 'sete', 'longe'], marcas: [340, 206, 1.8, 'marcas', 'zigue'] },
  poco: { geral: [240, 135, 1], duo: [276, 122, 1.4], voce: [262, 106, 1.6] },
  saida: { geral: [240, 135, 1] },
  // Parte 6
  pegadas: { geral: [240, 135, 1], perto: [240, 180, 1.8, 'bota', 'pegada', 'encaixa', 'calcanhar', 'remendo', 'sola', 'fita', 'desgaste'], longe: [240, 80, 1.6, 'norte', 'luz', 'longe'], trilhas: [240, 170, 1.3, 'trilhas', 'duas', 'outra', 'tamanho', 'pegadas'] },
  chave: { geral: [240, 135, 1], chave: [270, 170, 1.8, 'chave', 'inglesa', 'luva'], mao: [220, 160, 1.5, 'bater', 'areia', 'tique', 'você'] },
  fobos: { geral: [240, 135, 1], lua: [240, 100, 1.5, 'lua', 'fobos', 'oeste', 'torta', 'rápida', 'paradoxo'], dupla: [238, 214, 1.8, 'vocês', 'cabo', 'pegada', 'andam'] },
  corrida: { geral: [240, 135, 1], voce: [320, 170, 1.7, 'você', 'corre', 'alegria'], cabo: [240, 170, 1.4, 'cabo', 'estica', 'batata'] },
  vala: { geral: [240, 135, 1], voce: [285, 190, 1.7, 'você', 'pendurado', 'parede', 'chão', 'pé', 'vala'], batata: [235, 140, 1.5, 'batata', 'segura', 'braços', 'puxa', 'palmo'] },
  barracaNorte: { geral: [240, 140, 1.05], barraca: [250, 182, 1.5, 'barraca', 'lona', 'sombras', 'lanterna', 'dentro', 'voz', 'zíper', 'sentadas', 'quieto'], baliza: [310, 175, 1.5, 'baliza', 'pisca', 'luz'],
    teto: [228, 176, 2.2, 'remendo', 'fita', 'costura', 'teto'], piso: [240, 228, 2.0, 'piso', 'inteiro', 'base'] },
  barracaNorte_soBaliza: { geral: [240, 135, 1], baliza: [240, 120, 1.6, 'baliza', 'pisca', 'quatro', 'sete', 'cravada'], chao: [240, 200, 1.6, 'areia', 'igual', 'sul'] },
  barracaNorte_compara: { geral: [240, 135, 1] },
  barracaNorte_topo: { geral: [240, 135, 1], luz: [320, 168, 1.8, 'luz', 'embaixo'], voces: [150, 190, 1.7, 'vocês', 'duna', 'sobem'] },
  barracaNorte_sombras: { geral: [240, 160, 1.05], sombras: [240, 185, 1.9, 'sombras', 'sentadas', 'voz', 'conta', 'levanta', 'zíper', 'piada', 'quieto', 'alguém', 'lanterna', 'dentro'],
    voces: [165, 190, 1.5, 'você', 'sua', 'seu', 'lembra', 'braço', 'luva', 'boca'], barraca: [250, 175, 1.4, 'barraca', 'lona', 'noite'] },
  caminhada_noite: { geral: [240, 135, 1], duo: [228, 185, 1.7, 'vocês', 'cabo', 'andam', 'cinto', 'gancho', 'vasinho'], luz: [330, 160, 1.4, 'norte', 'luz', 'pisca'], pes: [235, 222, 2.1, 'pé', 'pegada', 'bota', 'sabe', 'corre'] },
  perseguicao_longe: { geral: [240, 150, 1.1], longe: [255, 158, 2.0, 'longe', 'areia', 'mexe', 'sozinha'] },
  perseguicao_levanta: { geral: [240, 150, 1], monte: [255, 185, 1.6, 'linha', 'rápida', 'comprida', 'engoliu', 'seguiu'], pegadas: [250, 230, 1.5, 'pegadas', 'quilômetros'] },
  perseguicao_corre: { geral: [240, 140, 1], botas: [215, 200, 1.7, 'rasga', 'botas', 'atrás'], frente: [330, 180, 1.5, 'correm', 'ar', 'despenca'] },
  perseguicao_ziper: { geral: [240, 150, 1], ziper: [260, 170, 1.6, 'zíper', 'joelhos'] },
  perseguicao_para: { geral: [240, 160, 1], monte: [360, 225, 1.6, 'areia', 'para', 'três', 'metros', 'esperando'], barraca: [250, 185, 1.6, 'barraca'] },
  verme_onda: { geral: [240, 150, 1], duna: [250, 180, 1.5, 'duna', 'onda', 'mexe', 'baixo'], voces: [100, 205, 1.8, 'fobos', 'luz'] },
  verme_dorso: { geral: [240, 145, 1], dorso: [250, 150, 1.5, 'lisa', 'anéis', 'veios', 'verdes', 'acendem', 'verme', 'rover'], voces: [110, 200, 1.6, 'afunda', 'barulho'] },
  verme_cabeca: { geral: [270, 150, 1], cabeca: [360, 110, 1.6, 'cabeça', 'olhos', 'boca', 'três', 'virada'] },
  trajeVazio_treme: { geral: [240, 135, 1], areia: [255, 185, 1.7, 'areia', 'tremer', 'debaixo'], traje: [250, 120, 1.5, 'cilindro', 'traje'] },
  trajeVazio_puxa: { geral: [245, 150, 1.05], funil: [255, 190, 1.6, 'afunda', 'baixo', 'puxado', 'esperando', 'leve'] },
  trajeVazio_buraco: { geral: [240, 150, 1], fundo: [250, 214, 2.0, 'fundo', 'luz', 'verde', 'pisca', 'sete'], buraco: [250, 200, 1.5, 'buraco', 'onde'] },
  trajeVazio: { geral: [240, 135, 1], visor: [212, 82, 2.0, 'visor', 'ninguém', 'escuro', 'dentro', 'vazio'], nome: [227, 128, 2.2, 'peito', 'faixa', 'nome', 'verde', 'vinny'],
    pulso: [330, 124, 2.3, 'pulso', 'relógio', 'hora', 'duas', 'parado'] },
  // Parte 7
  manga: { geral: [240, 135, 1], riscos: [290, 140, 1.6, 'risco', 'riscos', 'lápis', 'manga', 'conta', 'número'], luva: [400, 150, 1.8, 'luva', 'frio', 'escorrega'] },
  toca: { geral: [240, 135, 1], fundo: [240, 118, 1.8, 'fundo', 'longe', 'vem', 'tremor', 'treme', 'acorda', 'parede', 'passo', 'alguma'], voces: [240, 200, 1.5, 'vocês', 'cabo', 'pendurados', 'lanterna'] },
  toca_divide: { geral: [240, 130, 1], norte: [200, 128, 1.6, 'norte', 'esquerda', 'bolsas', 'ninho', 'pulsos', 'riscos'], sul: [280, 128, 1.6, 'sul', 'direita', 'ping', 'colônia', 'casa', 'superfície'] },
  toca_passo: { geral: [240, 165, 1.1], sombra: [240, 196, 1.7, 'passo', 'alguma', 'tremor', 'vinte', 'atrás', 'perto', 'outro', 'parados'] },
  queda: { geral: [240, 135, 1] },
  toca_pendura: { geral: [240, 135, 1], voces: [240, 100, 1.5, 'cabo', 'pendurados', 'cabeça'] },
  bolsa: { geral: [240, 135, 1], bolsa: [270, 128, 1.5, 'bolsa', 'verde', 'murcha', 'apaga', 'pulsar'], agulha: [180, 150, 1.6, 'agulha', 'mangueira', 'enfia', 'ponteiro'] },
  teste: { geral: [240, 135, 1], mao: [200, 190, 1.8, 'lanterna', 'bate', 'rocha', 'batida'], verme: [360, 200, 1.6, 'tremor', 'responde', 'vem', 'reto', 'passa'] },
  passoPulso: { geral: [240, 135, 1], pes: [230, 200, 1.6, 'passo', 'passos', 'pé', 'desce'], luz: [240, 80, 1.5, 'luz', 'bolsas', 'acesas'] },
  sonar: { geral: [240, 135, 1], ping: [240, 200, 1.5, 'ping', 'sul', 'grave', 'sonar', 'máquina'], linha: [240, 44, 1.8, 'intercom', 'som'] },
  paredeRiscos: { geral: [240, 135, 1], riscos: [240, 120, 1.4, 'riscos', 'grupos', 'conta', 'sete', 'setenta'] },
};
const FOCO_PADRAO = { geral: [240, 135, 1], esq: [165, 135, 1.6], dir: [315, 135, 1.6], centro: [240, 135, 2.0] };
const TENSO = /^(urgent|tense|scared|breathless|shaky|panicked|alarmed|shouting|firm)/i;
const MOVS = ['in', 'deriva', 'out', 'in', 'deriva'];
const SUSSURRO = /^(whisper|quiet|soft|uneasy|scared|nervous|hushed)/i;
const CORRE = /^(urgent|panick|breathless|shouting|desperate)/i;

function prepararTomadas(lt) {
  let prev = null, recentes = [];
  for (const c of lt.cenas) {
    if (c.inicio === c.plano_ini) { prev = null; recentes = []; }   // cenário novo: zera a memória de focos
    const vv = Object.values(c.p || {}).find((v) => typeof v === 'string' && FOCOS[c.cena + '_' + v]);
    const vk = Object.keys(c.p || {}).find((q) => c.p[q] && FOCOS[c.cena + '_' + q]);
    const focos = (vv && FOCOS[c.cena + '_' + vv]) || (vk && FOCOS[c.cena + '_' + vk]) || FOCOS[c.cena] || FOCO_PADRAO, nomes = Object.keys(focos), ws = c.palavras || [];
    const cortes = [c.inicio];
    let ult = c.inicio;
    if (c.cena !== 'pergunta') for (let i = 1; i < ws.length; i++) {
      const tc = ws[i].i - 0.1, desde = tc - ult, ant = ws[i - 1].p;
      const [pf, pv, pm] = lt.ritmo === 'tenso' && tc > 60 ? [2.2, 3.4, 5.0] : [1.6, 2.8, 4.2];   // ritmo tenso: tomadas mais longas (o 1º minuto segue cortando rápido)
      const ok = (/[.!?…:]["”]?$/.test(ant) && desde >= pf) || (/[,;—]$/.test(ant) && desde >= pv) || desde >= pm;
      if (ok && c.fim - tc >= 1.5) { cortes.push(tc); ult = tc; }
    }
    const tenso = (c.tom || []).some((m) => TENSO.test(m));
    c.tomadas = cortes.map((ini, j) => {
      const fim = j + 1 < cortes.length ? cortes[j + 1] : c.fim;
      const txt = ' ' + ws.filter((w) => w.i >= ini - 0.05 && w.i < fim).map((w) => w.p.toLowerCase()).join(' ') + ' ';
      let nome = c.cam && c.cam[j] && focos[c.cam[j]] ? c.cam[j] : null;
      if (!nome && j === 0 && c.inicio === c.plano_ini) nome = 'geral';
      if (!nome) {
        let melhor = null, pts = 0;
        for (const n of nomes) { const hits = focos[n].slice(3).filter((kw) => txt.includes(kw)).length; if (hits > pts && n !== prev) { melhor = n; pts = hits; } }
        nome = melhor || nomes.find((n) => n !== prev && !recentes.includes(n) && n !== 'geral') || nomes.find((n) => n !== prev) || 'geral';
      }
      prev = nome; recentes = [nome, ...recentes].slice(0, 2);
      const f = focos[nome], i = Math.floor(hash(ini * 7.3, 3) * MOVS.length);
      const baixo = (c.tom || []).some((m) => SUSSURRO.test(m));
      const z = lt.ritmo === 'tenso' ? Math.min(f[2], 2.3) : f[2];   // zoom de pixel art acima de ~2.3x vira bloco borrado
      return { ini, fim, nome, x: f[0], y: f[1], z, mov: c.cena === 'pergunta' ? 'fixo' : ((tenso || baixo) && z > 1.2 ? 'in' : MOVS[i]),
        dx: (14 + hash(ini, 4) * 16) * (lt.ritmo === 'tenso' ? 0.6 : 1), tenso, baixo };
    });
  }
}
function camera(c, t) {
  const ts = c.tomadas || [{ ini: c.inicio, fim: c.fim, x: 240, y: 135, z: 1, mov: 'in', dx: 0 }];
  let tm = ts[0];
  for (const s of ts) if (s.ini <= t) tm = s;
  const u = clamp((t - tm.ini) / Math.max(0.1, tm.fim - tm.ini)), m = suave(u);
  let z = tm.mov === 'fixo' ? 1 : tm.z * (tm.mov === 'in' ? lerp(1, tm.tenso ? 1.16 : tm.baixo ? 1.14 : 1.1, tm.baixo ? u : m) : tm.mov === 'out' ? lerp(1.1, 1, m) : 1.05);
  z = Math.max(z, 1.035);
  let cx = tm.x + (tm.mov === 'deriva' ? lerp(-1, 1, m) * tm.dx / Math.sqrt(tm.z) : 0), cy = tm.y;
  const vw = PW / z, vh = PH / z;
  cx = clamp(cx, vw / 2, PW - vw / 2); cy = clamp(cy, vh / 2, PH - vh / 2);
  return { vx: cx - vw / 2, vy: cy - vh / 2, vw, vh, tm };
}

// ---------------------------------------------------------------- acabamento de cinema (por cima da pixel art)
const FORA = new Set(['frente', 'dunas', 'caminhada', 'topo', 'partindo', 'marcas', 'trilha', 'crista', 'porDoSol', 'medida', 'luzes',
  'dupla', 'baliza', 'treno', 'redemoinho', 'escotilha', 'noite', 'acampamento', 'abrindo', 'borda', 'trajeVazio', 'saida', 'perseguicao', 'verme']);
const DENTRO = new Set(['barraca', 'item', 'semente', 'chao', 'filtro', 'vazamento', 'gravacao', 'roverPainel']);
const NOTURNO = new Set(['noite', 'escotilha', 'luzes', 'abrindo', 'borda', 'trajeVazio', 'saida']);
const TOM_CLIMA = { tensao: ['#ff5a2a', 0.2], misterio: ['#2f8fb5', 0.24], calma: ['#ffc27a', 0.13] };
// batida de coração (o mesmo desenho da trilha de tensão): tum-tum a cada 0,86 s
const coracao = (t) => { const q = t % 0.86; return Math.exp(-9 * q) + (q > 0.25 ? 0.7 * Math.exp(-9 * (q - 0.25)) : 0); };
const GRAO = [0, 1, 2].map((n) => {
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270;
  const cg = cv.getContext('2d'), im = cg.createImageData(480, 270);
  for (let i = 0; i < im.data.length; i += 4) { const v = hash(i, n + 9) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  cg.putImageData(im, 0, 0); return cv;
});
function acabamento(c, t, cam) {
  if (LT.ritmo !== 'tenso') return;
  const cl = TOM_CLIMA[c.clima];
  ctx.save(); ctx.globalCompositeOperation = 'soft-light';
  if (cl) { ctx.globalAlpha = cl[1]; ctx.fillStyle = cl[0]; ctx.fillRect(0, 0, W, H); }
  if (NOTURNO.has(c.cena)) { ctx.globalAlpha = 0.28; ctx.fillStyle = '#2a4aa0'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  // poeira no ar em primeiro plano, com paralaxe da câmera (fora: o vento leva; dentro: flutua devagar)
  const fora = FORA.has(c.cena), dentro = DENTRO.has(c.cena);
  if (!fora && !dentro) return;
  const n = fora ? (NOTURNO.has(c.cena) ? 18 : 34) : 22, ox = cam.vx / PW * W, oy = cam.vy / PH * H;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const prof = 0.4 + hash(i, 21) * 1.2, v = fora ? 40 + 90 * prof : 6 + 10 * prof;
    let x = (hash(i, 22) * W * 1.4 - t * v - ox * prof * 0.5) % (W * 1.4); if (x < 0) x += W * 1.4; x -= W * 0.2;
    let y = (hash(i, 23) * H + Math.sin(t * (0.4 + hash(i, 24)) + i) * 30 * prof + (dentro ? -t * 4 * prof : 0) - oy * prof * 0.5) % H; if (y < 0) y += H;
    const r = 1.5 + prof * 3.2, a = (0.12 + 0.25 * hash(i, 25)) * (dentro ? 0.8 : 1);
    ctx.fillStyle = NOTURNO.has(c.cena) ? '#9fb6e8' : '#f2c39a';
    ctx.globalAlpha = a * 0.45; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function vinheta(c, t) {
  const fino = LT.ritmo === 'tenso';
  const pulso = fino && c.clima === 'tensao' ? 0.12 * coracao(t) : 0;
  const forte = fino ? (c.clima === 'misterio' ? 0.72 : c.clima === 'tensao' ? 0.7 : 0.62) : 0.6;
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * (fino ? 0.3 - pulso : 0.35), W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.9, forte + pulso)})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (fino) {   // grão de filme
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.07;
    const q = Math.floor(t * 24), dx = hash(q, 31) * 40;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(GRAO[q % 3], -dx, -dx, W + 40, H + 40); ctx.imageSmoothingEnabled = false;
    ctx.restore();
  }
}
// título do capítulo: entra datilografado no alto do quadro nos 4 primeiros segundos de cada bloco
function titulo(t) {
  if (LT.ritmo !== 'tenso') return;
  const cp = (LT.capitulos || []).filter((x) => x.t <= t).pop();
  if (!cp || t - cp.t > 4.2) return;
  if (LT.abertura_v2 && cp === LT.capitulos[0]) return;   // abertura v2: o flash não tem título de capítulo por cima
  const u = t - cp.t, nome = cp.nome.split('—').pop().trim(), n = LT.capitulos.indexOf(cp) + 1;
  const a = clamp(u / 0.4) * clamp((4.2 - u) / 0.6), letras = Math.floor(clamp((u - 0.25) / 1.0) * nome.length);
  ctx.save(); ctx.globalAlpha = a;
  T('CAPÍTULO ' + n, W / 2, 178, 20, COR.ciano, { borda: false });
  ctx.fillStyle = COR.ouro; const lw = 40 + 520 * saida(clamp(u / 0.9)); ctx.fillRect(W / 2 - lw / 2, 200, lw, 3);
  T(nome.slice(0, Math.max(0, letras)), W / 2, 240, 40, '#ffffff');
  ctx.restore();
}

// ---------------------------------------------------------------- quadro
function cenaEm(t) {
  const cs = LT.cenas;
  let lo = 0, hi = cs.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cs[m].inicio <= t) lo = m; else hi = m - 1; }
  return cs[lo];
}
function desenhar(t) {
  const c = cenaEm(t);
  const k = clamp((t - c.plano_ini) / Math.max(0.1, c.plano_fim - c.plano_ini));
  const kf = clamp((t - c.inicio) / Math.max(0.1, c.fim - c.inicio));
  POS = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  (CENAS[c.cena] || CENAS.estatica)(t, k, c.p || {}, kf, c);
  // câmera: a tomada do momento (enquadramento + movimento); corte seco entre tomadas, respiro de preto entre cenários
  const cam = camera(c, t);
  const p = c.p || {}, f = Math.floor(t * 24);
  const tremor = (c.cena === 'acampamento' ? (p.tempestade || 0) * 10 : 0) + (p.alarme || c.cena === 'traje' ? 5 : 0)
    + (c.cena === 'poco' && p.fase === 'cai' ? 9 * clamp((t - c.inicio - 0.15) * 3) : 0)
    + (c.cena === 'poco' && p.fase === 'estica' && t > c.inicio + 0.3 ? 22 * Math.exp(-(t - c.inicio - 0.3) * 3.5) : 0)
    + (c.cena === 'vala' && !p.pendura && !p.puxa ? 18 * Math.exp(-Math.max(0, t - (c.inicio + 0.88 * (c.fim - c.inicio))) * 5) * (t > c.inicio + 0.88 * (c.fim - c.inicio) ? 1 : 0) : 0)
    + (c.cena === 'vala' && p.pendura ? 14 * Math.exp(-(t - c.inicio) * 4) : 0) + (c.cena === 'corrida' ? 4 : 0)
    + (c.cena === 'verme' && p.fase === 'dorso' && !p.afunda ? 5 : 0) + (c.cena === 'verme' && p.fase === 'cabeca' ? 6 * clamp(1 - (t - c.inicio) / 3) : 0)
    + (c.cena === 'perseguicao' ? ({ corre: 6, levanta: 3, ziper: 10 * Math.exp(-(t - c.inicio) * 4) }[p.fase] || 0) : 0)
    + (c.cena === 'trajeVazio' && p.afunda === 'puxa' ? 7 * clamp(1 - (t - c.inicio) / 3) : c.cena === 'trajeVazio' && p.afunda === 'treme' ? 2 : 0)
    + (c.cena === 'roverPainel' && p.partindo ? 6 : 0) + (c.cena === 'partindo' && !p.longe ? 8 : 0) + (c.cena === 'barraca' ? 2 : 0);
  const mao = cam.tm.tenso ? 3 : 0;   // câmera na mão nas falas tensas
  const sx = (hash(f, 1) - 0.5) * tremor + Math.sin(t * 2.3) * mao, sy = (hash(f, 2) - 0.5) * tremor + Math.sin(t * 1.7 + 1) * mao;
  CAM = { vx: cam.vx - sx / W * cam.vw, vy: cam.vy - sy / H * cam.vh, vw: cam.vw, vh: cam.vh };
  ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(px, cam.vx, cam.vy, cam.vw, cam.vh, sx - 8, sy - 8, W + 16, H + 16);
  acabamento(c, t, cam);
  if (VISOR.has(c.cena)) visor(t, c);
  vinheta(c, t);
  for (const f of POS) f();
  hud(c);
  titulo(t);
  legenda(c, t);
  const capitulo = LT.ritmo === 'tenso' && CAPS.has(c.plano_ini);   // começo de capítulo: abre do preto mais devagar
  const flash = LT.abertura_v2 && c === LT.cenas[0];   // abertura v2: o 1º quadro já é a cena, sem subir do preto
  const entra = flash ? 1 : clamp((t - c.plano_ini) / (capitulo ? 0.6 : 0.15)), sai = clamp((c.plano_fim - t) / 0.12);
  const escuro = 1 - Math.min(entra, t > LT.duracao - 2 ? clamp((LT.duracao - t) / 2) : 1, sai < 1 && c.plano_fim < LT.duracao - 0.1 ? Math.max(sai, 0.4) : 1);
  if (escuro > 0) { ctx.fillStyle = `rgba(0,0,0,${escuro})`; ctx.fillRect(0, 0, W, H); }
}
// thumb do YouTube: o cenário do instante t, sem legenda nem HUD, com o selo da parte e uma frase curta
// thumbs desenhadas à mão (estilo "clique": um foco grande, contraste alto, círculo + seta, 2-3 palavras),
// sem enganar: tudo o que aparece acontece na parte
const THUMBS = {
  6(frase) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; POS = [];
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#040310'); gr.addColorStop(0.62, '#1a1030'); gr.addColorStop(1, '#2a1410'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 220; i++) R(hash(i, 301) * PW, hash(i, 302) * 170, 1, 1, i % 7 ? '#9a9ab8' : '#ffffff');
    g.fillStyle = '#1e120e'; g.beginPath(); g.moveTo(0, 196); g.quadraticCurveTo(260, 176, PW, 192); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    // a barraca acesa por dentro, grande
    const tx = 300, ty = 236;
    brilho(tx, ty - 50, 210, '#ffb050', 0.55);
    g.fillStyle = '#f0dcae'; g.beginPath(); g.ellipse(tx, ty, 118, 98, 0, Math.PI, 0); g.fill();
    const gl = g.createRadialGradient(tx, ty - 40, 6, tx, ty - 30, 120); gl.addColorStop(0, '#fff6d8'); gl.addColorStop(1, 'rgba(240,200,130,0)');
    g.fillStyle = gl; g.beginPath(); g.ellipse(tx, ty, 118, 98, 0, Math.PI, 0); g.fill();
    for (let i = 1; i < 4; i++) { g.strokeStyle = '#a08860'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(tx, ty, 118 * i / 4, 98, 0, Math.PI, 0); g.stroke(); }
    for (let i = 0; i < 3; i++) R(tx - 54 - i * 2, ty - 86 + i * 4, 30 + i * 4, 4, '#8a90a8');   // o remendo
    R(tx - 116, ty - 2, 232, 6, '#3a3352');
    // as sombras: uma sentada, outra DE PÉ vindo para o zíper
    g.fillStyle = 'rgba(40,20,12,0.82)';
    g.beginPath(); g.ellipse(tx - 52, ty - 24, 18, 24, 0, 0, Math.PI * 2); g.fill(); circ(tx - 52, ty - 56, 12, 'rgba(40,20,12,0.82)');
    g.beginPath(); g.ellipse(tx + 14, ty - 36, 16, 33, 0, 0, Math.PI * 2); g.fill(); circ(tx + 14, ty - 76, 12, 'rgba(40,20,12,0.82)');
    seg({ x: tx + 2, y: ty - 58 }, { x: tx - 6, y: ty - 34 }, 6, 'rgba(40,20,12,0.82)');   // o braço indo para o zíper
    R(tx - 9, ty - 60, 2, 58, '#fffbe8'); brilho(tx - 8, ty - 30, 26, '#fff4c2', 0.8);   // o zíper abrindo
    // a baliza 4·1·7
    seg({ x: 440, y: ty + 4 }, { x: 440, y: ty - 46 }, 3, '#9aa0b5'); circ(440, ty - 50, 5, '#c8fff6'); brilho(440, ty - 50, 60, '#38e0bd', 1);
    // você (VinnY) em primeiro plano: o capacete enorme, gelo na borda do visor, a barraca refletida
    capacete(84, 186, 3.6, '#4ed37a', 1, 0);
    for (let i = 0; i < 120; i++) { const a = hash(i, 303) * Math.PI * 2, r = 0.78 + hash(i, 304) * 0.22; A(0.85, () => R(84 + 3.6 * 8 + Math.cos(a) * 3.6 * 14 * r, 186 + 3.6 * 2 + Math.sin(a) * 3.6 * 16 * r, 2, 2, '#eaf8ff')); }
    brilho(84 + 3.6 * 11, 186 - 6, 20, '#ffb050', 0.9); R(84 + 3.6 * 11 - 4, 186 - 8, 8, 4, '#ffe0a0');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(px, 0, 0, PW, PH, 0, 0, W, H);
    const vg = ctx.createRadialGradient(W * 0.6, H * 0.6, H * 0.25, W / 2, H / 2, H * 1.05);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // círculo vermelho na sombra de pé + seta saindo do texto
    const sx = (tx + 12) * ESC, sy = (ty - 50) * ESC;
    ctx.save(); ctx.strokeStyle = '#ff2b3a'; ctx.lineWidth = 16; ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.ellipse(sx, sy, 140, 190, -0.08, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 18; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1560, 380); ctx.quadraticCurveTo(1500, 520, sx + 150, sy - 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 150, sy - 40); ctx.lineTo(sx + 200, sy - 100); ctx.moveTo(sx + 150, sy - 40); ctx.lineTo(sx + 230, sy - 20); ctx.stroke();
    ctx.restore();
    const linhas = (frase || 'SOMOS NÓS?!').split('|');
    linhas.forEach((l, i) => T(l, 1420, 150 + i * 160, 140, i ? '#ffffff' : COR.ouro, { maxW: 900 }));
    ctx.fillStyle = COR.ouro; ctx.fillRect(60, 60, 380, 110); ctx.fillStyle = '#05040a'; ctx.fillRect(70, 70, 360, 90);
    T('PARTE 6', 250, 117, 50, COR.ouro, { borda: false });
    T('EXPEDIÇÃO NORTE', W / 2 + 300, H - 70, 46, COR.ciano, { maxW: W * 0.6 });
    return tela.toDataURL('image/png');
  },
  // Parte 9: as duas Vegas lado a lado, com as ordens opostas à mostra, e um "?" vermelho entre elas
  9(frase, t) {
    const c = cenaEm(t);
    const k = clamp((t - c.plano_ini) / Math.max(0.1, c.plano_fim - c.plano_ini)), kf = clamp((t - c.inicio) / Math.max(0.1, c.fim - c.inicio));
    POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    (CENAS[c.cena] || CENAS.estatica)(t, k, c.p || {}, kf, c);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(px, 0, 0, PW, PH, 0, 0, W, H);
    CAM = { vx: 0, vy: 0, vw: PW, vh: PH };
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    for (const f of POS) f();
    const fundo = ctx.createLinearGradient(0, H - 300, 0, H); fundo.addColorStop(0, 'rgba(0,0,0,0)'); fundo.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = fundo; ctx.fillRect(0, H - 300, W, 300);
    // o "?" vermelho em cima da linha que separa as duas
    ctx.save(); ctx.shadowColor = '#000'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#ff2b3a'; ctx.beginPath(); ctx.arc(W / 2, 470, 120, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    T('?', W / 2, 478, 190, '#ffffff');
    const [l1, l2] = (frase || 'UMA NÃO É|HUMANA').split('|');
    T(l1, W / 2, H - 175, 120, COR.ouro, { maxW: W * 0.9 });
    if (l2) T(l2, W / 2, H - 70, 70, '#ffffff', { maxW: W * 0.9 });
    ctx.fillStyle = COR.ouro; ctx.fillRect(60, 60, 470, 130); ctx.fillStyle = '#05040a'; ctx.fillRect(72, 72, 446, 106);
    T('PARTE 9', 295, 128, 58, COR.ouro, { borda: false });
    return tela.toDataURL('image/png');
  },
};
function thumb(t, parte, frase) {
  let sobe = 0, zoom = 1.16;   // "FRASE~300,1.4" = sobe o quadro 300 px e aproxima 1,4x (sujeito baixo no quadro)
  if (frase.includes('~')) { const [f0, aj] = frase.split('~'); frase = f0; const [a1, a2] = aj.split(',').map(Number); sobe = a1 || 0; zoom = a2 || zoom; }
  if (frase.startsWith('@')) frase = frase.slice(1);   // "@FRASE" = thumb do quadro t, mesmo com arte própria
  else if (THUMBS[parte]) return THUMBS[parte](frase, t);
  const c = cenaEm(t);
  const k = clamp((t - c.plano_ini) / Math.max(0.1, c.plano_fim - c.plano_ini)), kf = clamp((t - c.inicio) / Math.max(0.1, c.fim - c.inicio));
  POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  (CENAS[c.cena] || CENAS.estatica)(t, k, c.p || {}, kf, c);
  ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
  const ox = -W * (zoom - 1) / 2, oy = -H * (zoom - 1) / 2 - sobe;
  ctx.drawImage(px, 0, 0, PW, PH, ox, oy, W * zoom, H * zoom);
  CAM = { vx: -ox / W * PW / zoom, vy: -oy / H * PH / zoom, vw: PW / zoom, vh: PH / zoom };
  const vg = ctx.createRadialGradient(W * 0.62, H * 0.6, H * 0.2, W / 2, H / 2, H);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COR.ouro; ctx.fillRect(60, 60, 470, 130); ctx.fillStyle = '#05040a'; ctx.fillRect(72, 72, 446, 106);
  T('PARTE ' + parte, 295, 128, 58, COR.ouro, { borda: false });
  for (const f of POS) f();   // rótulos da cena (ex.: o 4 · 1 · 7 pintado na escotilha)
  const fundo = ctx.createLinearGradient(0, H - 360, 0, H); fundo.addColorStop(0, 'rgba(0,0,0,0)'); fundo.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = fundo; ctx.fillRect(0, H - 360, W, 360);
  const [txt, alvo] = frase.split('#');
  if (alvo) {   // "FRASE|LINHA 2#x,y": texto em linhas à esquerda, círculo e seta vermelhos no ponto x,y (tela 1920x1080)
    const [ax, ay] = alvo.split(',').map(Number);
    ctx.save(); ctx.strokeStyle = '#ff2b3a'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.ellipse(ax, ay, 170, 170, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(900, 420); ctx.quadraticCurveTo(ax - 300, ay + 120, ax - 185, ay + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 185, ay + 10); ctx.lineTo(ax - 260, ay - 40); ctx.moveTo(ax - 185, ay + 10); ctx.lineTo(ax - 250, ay + 75); ctx.stroke();
    ctx.restore();
    txt.split('|').forEach((l, i) => T(l, 470, 330 + i * 170, 150, i ? '#ffffff' : COR.ouro, { maxW: 860 }));
    T('EXPEDIÇÃO NORTE', W / 2, H - 80, 50, COR.ciano, { maxW: W * 0.7 });
    return tela.toDataURL('image/png');
  }
  T(frase, W / 2, H - 200, 130, '#ffffff', { maxW: W * 0.8 });
  T('EXPEDIÇÃO NORTE', W / 2, H - 80, 50, COR.ciano, { maxW: W * 0.7 });
  return tela.toDataURL('image/png');
}
function quadro(i) { desenhar(i / LT.fps); return tela.toDataURL('image/jpeg', 0.9); }
let CAPS = new Set();
function carregar(lt) {
  LT = lt; prepararTomadas(lt);
  CAPS = new Set(lt.cenas.filter((c, i) => i && c.bloco !== lt.cenas[i - 1].bloco).map((c) => c.plano_ini));
  if (lt.parte % 2 === 0) { PESSOA.voce.faixa = '#4ed37a'; PESSOA.vinny.faixa = '#ff8a3d'; }
  return { quadros: Math.ceil(lt.duracao * lt.fps), tomadas: lt.cenas.map((c) => c.tomadas.map((s) => [+s.ini.toFixed(2), +s.fim.toFixed(2), s.nome])) };
}

window.desenhar = desenhar; window.quadro = quadro; window.thumb = thumb; window.carregar = carregar;
document.fonts.load(`20px ${FONTE}`).then(() => { window.pronto = true; }, () => { window.pronto = true; });
