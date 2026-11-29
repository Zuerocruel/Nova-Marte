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

// ---------------------------------------------------------------- cenários (t = tempo, k = 0..1 no plano, p = parâmetros, kf = 0..1 na fala)
const CENAS = {
  radio(t, k, p, kf) {
    R(0, 0, PW, PH, '#120f1c');
    painel(70, 50, 340, 150, '#0a0812');
    const caiu = p.sinal === 0 || (p.sinal === 1 && kf > 0.72);
    for (let x = 0; x < 320; x += 2) {
      let a = caiu ? (hash(x, Math.floor(t * 30)) - 0.5) * 10 : Math.sin(x * 0.17 + t * 12) * Math.sin(x * 0.03 + t * 2) * 30 * (0.5 + 0.5 * hash(Math.floor(x / 10), Math.floor(t * 9)));
      if (!caiu && p.sinal === 1 && x / 320 > kf / 0.72) a *= 0.1;
      R(80 + x, 125 - Math.abs(a), 2, Math.abs(a) * 2 + 1, caiu ? '#6b6f86' : COR.ciano);
    }
    for (let i = 0; i < 5; i++) R(90 + i * 14, 66, 10, 6, caiu ? (i === 0 && Math.floor(t * 2) % 2 ? COR.alerta : '#2a2140') : COR.ok);
    for (let y = 214; y < 260; y += 6) for (let x = 120; x < 360; x += 6) R(x, y, 3, 3, '#2a2438');   // grade do alto-falante
    R(420, 60, 14, 130, '#2a2438'); R(424, 60 + (caiu ? 110 : 30 + Math.sin(t * 3) * 8), 6, 14, COR.ouro);
    rotulo('RÁDIO · BASE NOVA MARTE', 240, 34, '#c9ced9', 22);
    if (p.tx) { if (Math.floor(t * 3) % 2) circ(400, 66, 5, COR.alerta); rotulo('TRANSMITINDO · SEM RETORNO', 240, 160, COR.alerta, 24); }
    if (caiu) rotulo('SEM SINAL', 240, 160, COR.alerta, 34);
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
    R(vx - 18, vchao - 40, 36, 40, '#d8dbe6'); R(vx - 18, vchao - 30, 36, 4, PESSOA.vinny.faixa);
    R(vx - 14 + cab, vchao - 68, 28, 28, '#e4e6f0'); R(vx - 10 + cab, vchao - 62, 20, 16, '#2a3050');
    if (luz > 0.3) { R(vx - 6, vchao - 57, 3, 3, '#ffe0c0'); R(vx + 3, vchao - 57, 3, 3, '#ffe0c0'); R(vx - 4, vchao - 51, 8, 2, p.vinny === 'serio' ? '#ffe0c0' : '#ffe0c0'); }
    if (p.vinny !== 'serio' && luz > 0.3) R(vx - 3, vchao - 50, 6, 1, '#2a3050');
    R(60, 170, 90, 100, '#c9ced9'); R(60, 190, 90, 6, PESSOA.voce.faixa); R(70, 120, 70, 60, '#e4e6f0');
    if (p.caderno) { R(150, 200, 60, 40, '#e8dcc0'); for (let i = 0; i < 5; i++) R(156, 206 + i * 6, 30 + hash(i) * 20, 2, '#6b4a2e'); }
    // respiração congelando no visor
    for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; A((1 - q) * 0.4, () => R(vx + 10 + q * 14, vchao - 54 - q * 20, 3, 3, '#ffffff')); }
    A((1 - luz) * 0.7, () => R(0, 0, PW, PH, '#05040a'));
  },
  item(t, k, p, kf) {
    R(0, 0, PW, PH, '#0f0c17');
    for (let x = 0; x < PW; x += 20) R(x, 0, 1, PH, '#16121f');
    for (let y = 0; y < PH; y += 20) R(0, y, PW, 1, '#16121f');
    const n = p.n || 1, cols = Math.min(n, 7), lin = Math.ceil(n / cols), sx = PW / (cols + 1);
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
    R(0, 0, PW, PH, '#0f0c14');
    A(0.25, () => circ(240, 150, 110, '#ffe0a0'));
    R(200, 170, 80, 60, '#8a4a2a'); R(196, 166, 88, 8, '#a85a32'); R(206, 172, 68, 6, '#3a2418');
    A(0.25, () => { g.fillStyle = '#bff8ff'; g.beginPath(); g.ellipse(240, 166, 46, 70, 0, Math.PI, 0); g.fill(); });
    g.strokeStyle = '#bff8ff'; g.lineWidth = 1; g.beginPath(); g.ellipse(240, 166, 46, 70, 0, Math.PI, 0); g.stroke();
    const cresce = p.broto ? saida(kf * 1.4) : 0;
    if (cresce > 0) { seg({ x: 240, y: 172 }, { x: 240 + Math.sin(t) * 2, y: 172 - 34 * cresce }, 2, COR.ok); if (cresce > 0.6) { R(232, 172 - 34 * cresce, 7, 4, '#6be08a'); R(242, 168 - 34 * cresce, 7, 4, '#6be08a'); } }
    else R(236, 170, 8, 4, '#c9a24a');
    if (p.gota) { const q = (t * 0.7) % 1; R(240, 96 + q * 70, 2, 4, '#8fe6ff'); }
    rotulo('SEMENTE DE BATATA · LACRADA', 240, 40, '#c9ced9', 20);
  },
  chao(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#0c0a12');
    R(0, 70, PW, 10, '#3a3352');                                                    // piso da barraca
    for (let y = 80; y < PH; y += 2) { const c2 = y < 140 ? '#4a2c22' : y < 200 ? '#3a221c' : '#2a1814'; R(0, y, PW, 2, c2); }
    for (let i = 0; i < 70; i++) R(hash(i, 31) * PW, 84 + hash(i, 32) * (PH - 84), 2, 1, '#5e3a2a');
    if (p.tic) {
      const desde = t - c.inicio, q = (desde % 1.6) / 1.6;
      A(1 - q, () => { g.strokeStyle = '#ffc83d'; g.lineWidth = 2; g.beginPath(); g.arc(240, 240, 10 + q * 120, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
      if (p.corte) A(0.5 + 0.5 * Math.sin(t * 6), () => R(222, 246, 36, 3, '#c9ced9'));
    }
    rotulo(p.tic ? 'TIC' : '', 240, 40, COR.ouro, 40);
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
  },
  mapa(t, k, p, kf) {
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
    marcasZig(p.fim ? 0 : 0, p.fim ? 400 : PW, chao + 10, t, noite ? '#1a0e0a' : '#3a1c12', anda);
    if (p.roverLonge) { const rx = lerp(70, 20, k); g.save(); g.translate(rx, PH * 0.6); g.scale(0.25, 0.25); rover(0, 0, t, { reboque: true, dir: -1, anda: true }); g.restore(); A(0.6, () => R(rx + 2, PH * 0.6 - 6, 18, 6, '#9a7a5a')); }
    if (p.baliza) { barracaFora(lerp(150, 40, k), chao - 2, t); if (Math.floor(t / 1) % 2 === 0) { circ(lerp(186, 76, k), chao - 34, 3, '#ffe58a'); A(0.3, () => circ(lerp(186, 76, k), chao - 34, 10, '#ffe58a')); } seg({ x: lerp(186, 76, k), y: chao }, { x: lerp(186, 76, k), y: chao - 32 }, 1, '#9aa0b5'); }
    if (p.fim) { R(392, chao + 4, 34, 10, '#6b6f86'); R(394, chao + 4, 30, 2, '#9aa0b5'); }
    if (p.treno) { treno(150, chao, t); seg({ x: 182, y: chao - 6 }, { x: 214, y: chao - 18 }, 1, '#c9ced9'); }
    astronauta(p.treno ? 222 : 200, chao, t, { quem: 'voce', anda: !p.parado, esc: 1.15 });
    astronauta(p.treno ? 252 : 236, chao, t, { quem: 'vinny', anda: !p.parado, esc: 1.15, fase: 1.3 });
    vento(t, 20, 0.3);
  },
  dupla(t, k, p, kf) {
    // plano médio: os dois capacetes frente a frente (você à esquerda)
    const noite = !!p.noite;
    ceu(noite, 0.1, t); dunas(PH * 0.62, t, noite ? [COR.duna2, COR.duna] : ['#8a5a3a', '#6e4430']);
    const pula = p.riso ? Math.abs(Math.sin(t * 9)) * 3 : 0;
    capacete(150, 150, 2.1, PESSOA.voce.faixa, 1, t, { respira: true });
    capacete(330, 150 - pula, 2.1, PESSOA.vinny.faixa, -1, t + 1.3, { respira: true });
    if (noite) A(0.45, () => R(0, 0, PW, PH, '#05040a'));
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
    ceu(false, 0.05, t); dunas(PH * 0.55, t, ['#8a5a3a', '#6e4430']); R(0, PH * 0.8, PW, PH, '#7a4a30');
    const n = clamp((p.nivel ?? 0.4) + kf * 0.4);
    for (let i = 0; i < 70; i++) { const r = 10 + hash(i, 65) * 40; A(n * 0.35, () => circ(hash(i, 66) * PW, PH - hash(i, 67) * PH * n * 1.2, r, '#e6ecf2')); }
    if (p.nivel >= 1) for (let i = 0; i < 40; i++) { const x = hash(i, 68) * PW, y = hash(i, 69) * PH; seg({ x, y }, { x: x + 6, y: y + 6 }, 1, '#ffffff'); seg({ x: x + 6, y }, { x, y: y + 6 }, 1, '#ffffff'); }
    g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, PW, PH); g.ellipse(240, 140, 225, 125, 0, 0, Math.PI * 2); g.fill('evenodd');
    if (p.nivel >= 1) rotulo('À NOITE, CONGELA', 240, 40, '#bff8ff', 22);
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
    if (f >= 2) rotulo(f >= 3 ? 'VINDO PARA CÁ' : 'IGUAL À SUA BALIZA', lx, ly - 30, COR.ouro, 18);
    g.fillStyle = '#05040a'; R(90, 200, 36, 70, '#0a0810'); circ(108, 192, 16, '#0a0810'); R(360, 205, 34, 65, '#0a0810'); circ(377, 196, 15, '#0a0810');   // vocês dois de costas, em silhueta
    A(0.25, () => { circ(108, 192, 10, '#2a3050'); circ(377, 196, 9, '#2a3050'); });
  },
  pergunta(t, k, p, kf, c) {
    R(0, 0, PW, PH, '#07060c');
    const fimFala = c.palavras.length ? c.palavras[c.palavras.length - 1].f : c.inicio + 3;
    const mostra = clamp((t - fimFala + 0.3) / 0.6);
    POS.push(() => {
      ctx.globalAlpha = mostra;
      for (const [x, cor, txt] of [[W * 0.29, COR.ouro, p.a || 'SEGUIR AS MARCAS'], [W * 0.71, COR.ciano, p.b || 'ESPERAR O RESGATE']]) {
        ctx.fillStyle = '#14101f'; ctx.fillRect(x - 320, 380, 640, 220); ctx.fillStyle = cor; ctx.fillRect(x - 320, 380, 640, 8); ctx.fillRect(x - 320, 592, 640, 8);
        T(txt, x, 490, 36, cor, { maxW: 580 });
      }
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
const VISOR = new Set(['frente', 'dunas', 'caminhada', 'topo', 'partindo', 'marcas', 'traje', 'trilha', 'crista', 'porDoSol', 'medida', 'luzes']);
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
    const focos = FOCOS[c.cena] || FOCO_PADRAO, nomes = Object.keys(focos), ws = c.palavras || [];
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
  'dupla', 'baliza', 'treno', 'redemoinho', 'escotilha', 'noite', 'acampamento']);
const DENTRO = new Set(['barraca', 'item', 'semente', 'chao', 'filtro', 'vazamento', 'gravacao', 'roverPainel']);
const NOTURNO = new Set(['noite', 'escotilha', 'luzes']);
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
  const entra = clamp((t - c.plano_ini) / (capitulo ? 0.6 : 0.15)), sai = clamp((c.plano_fim - t) / 0.12);
  const escuro = 1 - Math.min(entra, t > LT.duracao - 2 ? clamp((LT.duracao - t) / 2) : 1, sai < 1 && c.plano_fim < LT.duracao - 0.1 ? Math.max(sai, 0.4) : 1);
  if (escuro > 0) { ctx.fillStyle = `rgba(0,0,0,${escuro})`; ctx.fillRect(0, 0, W, H); }
}
// thumb do YouTube: o cenário do instante t, sem legenda nem HUD, com o selo da parte e uma frase curta
function thumb(t, parte, frase) {
  const c = cenaEm(t);
  const k = clamp((t - c.plano_ini) / Math.max(0.1, c.plano_fim - c.plano_ini)), kf = clamp((t - c.inicio) / Math.max(0.1, c.fim - c.inicio));
  POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  (CENAS[c.cena] || CENAS.estatica)(t, k, c.p || {}, kf, c);
  ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(px, 0, 0, PW, PH, -W * 0.08, -H * 0.1, W * 1.16, H * 1.16);
  CAM = { vx: PW * 0.08 / 1.16, vy: PH * 0.1 / 1.16, vw: PW / 1.16, vh: PH / 1.16 };
  const vg = ctx.createRadialGradient(W * 0.62, H * 0.6, H * 0.2, W / 2, H / 2, H);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COR.ouro; ctx.fillRect(60, 60, 470, 130); ctx.fillStyle = '#05040a'; ctx.fillRect(72, 72, 446, 106);
  T('PARTE ' + parte, 295, 128, 58, COR.ouro, { borda: false });
  for (const f of POS) f();   // rótulos da cena (ex.: o 4 · 1 · 7 pintado na escotilha)
  const fundo = ctx.createLinearGradient(0, H - 360, 0, H); fundo.addColorStop(0, 'rgba(0,0,0,0)'); fundo.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = fundo; ctx.fillRect(0, H - 360, W, 360);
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
