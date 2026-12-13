// Operação Marte Zero · imagens da loja no ESTILO NOVO (13/12/2026), 1080x1080, sem IA.
// Usa as MESMAS peças da arte nova do Mundo ao vivo (arte_nova.js = lib/arte-nova.ts), ampliadas: o que a pessoa
// compra na loja é exatamente o que aparece no mapa. Cenário de Marte suave (sem pixel), selo da marca no canto.
//
//   loja_nova.py chama: gerarLojaNova() → [{nome, url}]   (e gerarOutdoorVazioNovo())

(() => {
const W = 1080, CHAO = 690;
const tela = document.createElement('canvas'); tela.width = W; tela.height = W;
const c = tela.getContext('2d');
const FONTE = '"Bahnschrift", "Segoe UI", system-ui, sans-serif';
const LARANJA = '#f06a2c';

function hashN(i, s) { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }

// ------------------------------------------------------------------ cenário
function cenario(modo) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  const noite = modo === 'noite', alerta = modo === 'alerta';
  // céu
  const ceu = c.createLinearGradient(0, 0, 0, CHAO);
  if (noite) { ceu.addColorStop(0, '#07080f'); ceu.addColorStop(0.6, '#161a2b'); ceu.addColorStop(1, '#3a2a3a'); }
  else if (alerta) { ceu.addColorStop(0, '#2a0d0a'); ceu.addColorStop(0.55, '#8a2e16'); ceu.addColorStop(1, '#e0712f'); }
  else { ceu.addColorStop(0, '#1d2233'); ceu.addColorStop(0.45, '#5b4150'); ceu.addColorStop(0.8, '#c9795a'); ceu.addColorStop(1, '#eab08a'); }
  c.fillStyle = ceu; c.fillRect(0, 0, W, CHAO);
  // estrelas
  for (let i = 0; i < (noite ? 160 : alerta ? 30 : 60); i++) {
    const x = hashN(i, 1) * W, y = hashN(i, 2) * CHAO * (noite ? 0.85 : 0.5), r = 0.6 + hashN(i, 3) * 1.4;
    c.globalAlpha = (noite ? 0.9 : 0.55) * (0.4 + hashN(i, 4) * 0.6); c.fillStyle = '#fff';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  // sol (de dia) e Fobos
  if (!noite && !alerta) {
    const sx = 820, sy = 190, g = c.createRadialGradient(sx, sy, 0, sx, sy, 200);
    g.addColorStop(0, 'rgba(255,244,220,0.95)'); g.addColorStop(0.12, 'rgba(255,230,200,0.75)'); g.addColorStop(0.4, 'rgba(255,200,160,0.18)'); g.addColorStop(1, 'rgba(255,200,160,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, CHAO);
  }
  const fx = noite ? 860 : 190, fy = noite ? 170 : 150;
  const gf = c.createRadialGradient(fx - 6, fy - 6, 2, fx, fy, 26);
  gf.addColorStop(0, '#e9dccb'); gf.addColorStop(1, '#8a7a6c'); c.fillStyle = gf; c.beginPath(); c.arc(fx, fy, 24, 0, 7); c.fill();
  // morros ao longe (2 camadas)
  const morro = (base, amp, seed, cor) => {
    c.fillStyle = cor; c.beginPath(); c.moveTo(0, CHAO);
    for (let x = 0; x <= W; x += 12) {
      const y = base - amp * (0.5 + 0.35 * Math.sin(x / 140 + seed) + 0.2 * Math.sin(x / 47 + seed * 3) + (Math.sin(x / 260 + seed * 2) > 0.55 ? 0.6 : 0));
      c.lineTo(x, y);
    }
    c.lineTo(W, CHAO); c.closePath(); c.fill();
  };
  morro(CHAO - 40, 70, 1.3, noite ? '#251c2a' : alerta ? '#6b2412' : '#a8604a');
  morro(CHAO - 6, 44, 4.1, noite ? '#2e1f22' : alerta ? '#7c2c14' : '#9a4d34');
  // chão
  const chao = c.createLinearGradient(0, CHAO, 0, W);
  if (noite) { chao.addColorStop(0, '#4a2a22'); chao.addColorStop(1, '#22120e'); }
  else if (alerta) { chao.addColorStop(0, '#9c3d1c'); chao.addColorStop(1, '#4a180b'); }
  else { chao.addColorStop(0, '#c2673d'); chao.addColorStop(1, '#7d3519'); }
  c.fillStyle = chao; c.fillRect(0, CHAO, W, W - CHAO);
  // manchas, pedrinhas e marcas no chão (perspectiva: menores lá atrás)
  for (let i = 0; i < 70; i++) {
    const y = CHAO + Math.pow(hashN(i, 5), 1.6) * (W - CHAO), k = 0.3 + (y - CHAO) / (W - CHAO);
    const x = hashN(i, 6) * W, r = (6 + hashN(i, 7) * 26) * k;
    c.fillStyle = hashN(i, 8) > 0.5 ? 'rgba(255,190,150,0.08)' : 'rgba(60,20,8,0.12)';
    c.beginPath(); c.ellipse(x, y, r * 2.4, r * 0.7, 0, 0, 7); c.fill();
  }
  for (let i = 0; i < 46; i++) {
    const y = CHAO + 10 + Math.pow(hashN(i, 9), 1.3) * (W - CHAO - 10), k = 0.35 + (y - CHAO) / (W - CHAO);
    const x = hashN(i, 10) * W, r = (2 + hashN(i, 11) * 7) * k;
    c.fillStyle = 'rgba(40,12,6,0.35)'; c.beginPath(); c.ellipse(x + r * 0.4, y + r * 0.4, r * 1.2, r * 0.5, 0, 0, 7); c.fill();
    const g = c.createLinearGradient(x, y - r, x, y + r); g.addColorStop(0, noite ? '#7a5048' : '#d99a78'); g.addColorStop(1, noite ? '#3a2018' : '#7a3a20');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 1.1, r * 0.8, 0, 0, 7); c.fill();
  }
  // névoa de poeira no horizonte
  const nv = c.createLinearGradient(0, CHAO - 90, 0, CHAO + 60);
  nv.addColorStop(0, 'rgba(255,190,150,0)'); nv.addColorStop(0.6, noite ? 'rgba(120,80,90,0.18)' : 'rgba(255,200,160,0.28)'); nv.addColorStop(1, 'rgba(255,190,150,0)');
  c.fillStyle = nv; c.fillRect(0, CHAO - 90, W, 150);
}

function acabamento(modo) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  const v = c.createRadialGradient(540, 560, 360, 540, 560, 820);
  v.addColorStop(0, 'rgba(12,10,16,0)'); v.addColorStop(1, modo === 'noite' ? 'rgba(6,6,10,0.6)' : 'rgba(30,12,8,0.45)');
  c.fillStyle = v; c.fillRect(0, 0, W, W);
  // selo da marca
  c.font = `700 28px ${FONTE}`; const txt = 'OPERAÇÃO MARTE ZERO', lw = c.measureText(txt).width;
  c.fillStyle = 'rgba(18,20,25,0.82)'; c.beginPath(); c.roundRect(28, 28, lw + 64, 58, 29); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = LARANJA; c.beginPath(); c.arc(56, 57, 9, 0, 7); c.fill();
  c.fillStyle = '#eef1f5'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, 76, 58);
}

/** Desenha uma peça da arte nova ampliada k vezes, com (0,0) da peça em (px, py) na tela. */
function peca(px, py, k, desenhar) {
  c.save(); c.translate(px, py); c.scale(k, k); desenhar(c); c.restore();
}
/** Sombra de contato suave no chão. */
function sombraChao(x, y, rx, ry, a = 0.38) {
  const g = c.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(30,8,4,${a})`); g.addColorStop(1, 'rgba(30,8,4,0)');
  c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, rx, 0, 7); c.fill(); c.restore();
}
function texto(str, x, y, tam, cor, o = {}) {
  c.save(); c.font = `${o.peso || 700} ${tam}px ${FONTE}`; c.textAlign = o.alinhar || 'center'; c.textBaseline = 'middle';
  if (o.sombra !== false) { c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = tam * 0.35; c.shadowOffsetY = tam * 0.06; }
  if (o.brilho) { c.shadowColor = o.brilho; c.shadowBlur = tam * 0.7; c.shadowOffsetY = 0; }
  c.fillStyle = cor; c.fillText(str, x, y); c.restore();
}
function placa(x, y, w, h, linhas) {   // painel escuro com borda laranja (placa da colônia)
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2a2f38'); g.addColorStop(1, '#181b21');
  c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill();
  c.shadowColor = 'transparent'; c.strokeStyle = LARANJA; c.lineWidth = 4; c.stroke();
  c.fillStyle = LARANJA; c.fillRect(x + 24, y, w - 48, 6);
  for (const [px, py] of [[x + 16, y + 16], [x + w - 16, y + 16], [x + 16, y + h - 16], [x + w - 16, y + h - 16]]) {
    c.fillStyle = '#8a92a2'; c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill();
  }
  c.restore();
  linhas.forEach(([s, tam, cor], i) => texto(s, x + w / 2, y + h / 2 + (i - (linhas.length - 1) / 2) * tam * 1.15, tam, cor));
}
function brilhoEstrela(x, y, r, cor = '#fff6d8') {
  c.save(); c.globalAlpha = 0.9; c.fillStyle = cor;
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  c.restore();
}
function pedestal(x, y, w) {   // base redonda de exposição
  sombraChao(x + 10, y + 6, w * 0.7, w * 0.16, 0.5);
  const g = c.createLinearGradient(0, y - 30, 0, y + 20); g.addColorStop(0, '#4a505c'); g.addColorStop(1, '#1f2228');
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w / 2, w * 0.12, 0, 0, 7); c.fill();
  c.fillRect(x - w / 2, y - 26, w, 26);
  const t = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); t.addColorStop(0, '#5c6370'); t.addColorStop(0.5, '#8a92a2'); t.addColorStop(1, '#4a505c');
  c.fillStyle = t; c.beginPath(); c.ellipse(x, y - 26, w / 2, w * 0.12, 0, 0, 7); c.fill();
  c.strokeStyle = LARANJA; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 26, w / 2 - 14, w * 0.12 - 5, 0, 0, 7); c.stroke();
}
function astronauta(x, y, k, dir, acao, cores, t = 0.3) {
  peca(x, y, k, (q) => ARTE.astronautaNovo(q, 0, 0, dir, acao, 0, cores, true, t));
}

// ------------------------------------------------------------------ itens
const T = 0.37;   // instante fixo das animações (luzes, bandeira, vapor)
const ITENS = {
  'nomeie-sua-cratera': { desenhar() {
    peca(540, 800, 15, (q) => ARTE.crateraBatizadaNova(q, 0, 0, 16, 7));
    placa(300, 240, 480, 190, [['SEU NOME', 72, '#ffb547'], ['AQUI', 72, '#ffffff']]);
    c.fillStyle = '#8a92a2'; c.fillRect(530, 430, 20, 180);
    c.save(); c.fillStyle = '#4ed37a'; c.shadowColor = '#4ed37a'; c.shadowBlur = 30; c.beginPath(); c.roundRect(430, 930, 220, 74, 37); c.fill(); c.restore();
    texto('GRÁTIS', 540, 968, 46, '#0e2a18', { sombra: false });
  } },
  bandeira: { desenhar() {
    peca(250, 760, 20, (q) => ARTE.habitacaoNova(q, -9, -16, '#3f8efc', true, 20, T));
    sombraChao(700, 880, 120, 26);
    peca(640, 880, 34, (q) => ARTE.bandeiraNova(q, 0, 0, T, [LARANJA, '#f5f3ef', '#45d3c8']));
  } },
  'capsula-comercio': { desenhar() {
    peca(540, 860, 38, (q) => ARTE.comercioNovo(q, 0, 0, T, LARANJA));
    peca(220, 890, 22, (q) => ARTE.caixaNova(q, 0, 0, LARANJA));
    peca(860, 900, 20, (q) => ARTE.caixaNova(q, 0, 0, '#3f8efc'));
  } },
  'capsula-habitacional': { desenhar() {
    peca(540, 640, 16, (q) => ARTE.capsulaNova(q, -17, -11, 'classica', '#3f8efc', true, 16, T));
  } },
  'destaque-proximo-ep': { modo: 'noite', desenhar() {
    // palco com cortinas e holofotes
    const g = c.createLinearGradient(0, 760, 0, 900); g.addColorStop(0, '#3a3f4a'); g.addColorStop(1, '#16181d');
    c.fillStyle = g; c.beginPath(); c.roundRect(150, 800, 780, 110, 14); c.fill();
    c.fillStyle = '#5c6370'; c.beginPath(); c.ellipse(540, 800, 390, 40, 0, 0, 7); c.fill();
    c.strokeStyle = LARANJA; c.lineWidth = 4; c.beginPath(); c.ellipse(540, 800, 360, 32, 0, 0, 7); c.stroke();
    for (const [x0, x1] of [[120, 300], [960, 780]]) {
      const cg = c.createLinearGradient(Math.min(x0, x1), 0, Math.max(x0, x1), 0);
      cg.addColorStop(0, '#7a1420'); cg.addColorStop(0.5, '#c8323c'); cg.addColorStop(1, '#5a0e18');
      c.fillStyle = cg; c.beginPath(); c.moveTo(x0, 100); c.lineTo(x1, 100); c.quadraticCurveTo((x0 + x1) / 2 + (x1 > x0 ? -20 : 20), 500, x0 + (x1 - x0) * 0.25, 910); c.lineTo(x0, 910); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3;
      for (let i = 1; i < 5; i++) { const x = x0 + (x1 - x0) * i / 6; c.beginPath(); c.moveTo(x, 100); c.quadraticCurveTo(x, 500, x0 + (x - x0) * 0.4, 900); c.stroke(); }
    }
    for (const sx of [250, 830]) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const lg = c.createLinearGradient(sx, 120, 540, 800); lg.addColorStop(0, 'rgba(255,240,200,0.42)'); lg.addColorStop(1, 'rgba(255,240,200,0.03)');
      c.fillStyle = lg; c.beginPath(); c.moveTo(sx - 14, 110); c.lineTo(sx + 14, 110); c.lineTo(540 + 170, 810); c.lineTo(540 - 170, 810); c.closePath(); c.fill(); c.restore();
    }
    astronauta(540, 800, 30, 's', 'ceu', { acento: LARANJA, acento2: '#3f8efc' });
    placa(300, 140, 480, 200, [['DESTAQUE', 76, '#ffb547'], ['PRÓXIMO EP', 54, '#ffffff']]);
    for (const [x, y, r] of [[230, 420, 22], [860, 380, 18], [700, 560, 12], [380, 600, 14]]) brilhoEstrela(x, y, r);
  } },
  'eventos-furia-marte': { modo: 'alerta', desenhar() {
    // meteoros riscando o céu
    for (let i = 0; i < 6; i++) {
      const x = 300 + hashN(i, 20) * 760, y = 60 + hashN(i, 21) * 300, L = 120 + hashN(i, 22) * 120;
      const g = c.createLinearGradient(x - L, y - L * 0.45, x, y); g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(1, 'rgba(255,230,180,0.95)');
      c.strokeStyle = g; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - L, y - L * 0.45); c.lineTo(x, y); c.stroke();
      const b = c.createRadialGradient(x, y, 0, x, y, 22); b.addColorStop(0, '#fff6d8'); b.addColorStop(0.4, 'rgba(255,170,80,0.8)'); b.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = b; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill();
    }
    // parede de poeira vindo da esquerda
    const p = c.createLinearGradient(0, 0, 520, 0); p.addColorStop(0, 'rgba(200,110,60,0.85)'); p.addColorStop(1, 'rgba(200,110,60,0)');
    c.fillStyle = p; c.fillRect(0, 260, 520, 700);
    peca(700, 700, 18, (q) => ARTE.habitacaoNova(q, -9, -16, LARANJA, true, 18, T));
    // placa de alerta
    c.fillStyle = '#8a92a2'; c.fillRect(296, 560, 16, 330);
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 24;
    c.fillStyle = '#ffc83d'; c.beginPath(); c.moveTo(304, 360); c.lineTo(440, 600); c.lineTo(168, 600); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = '#1b1e24'; c.lineWidth = 10; c.lineJoin = 'round'; c.beginPath(); c.moveTo(304, 392); c.lineTo(414, 584); c.lineTo(194, 584); c.closePath(); c.stroke();
    texto('!', 304, 515, 120, '#1b1e24', { sombra: false });
    texto('FÚRIA DE MARTE', 540, 980, 64, '#ffffff', { brilho: '#ff7a2f' });
  } },
  'monumento-dourado': { desenhar() {
    peca(540, 900, 30, (q) => ARTE.estatuaNova(q, 0, 0, 3, 30));
    placa(390, 940, 300, 84, [['SEU NOME', 42, '#ffb547']]);
    for (const [x, y, r] of [[380, 330, 20], [720, 280, 26], [760, 560, 14]]) brilhoEstrela(x, y, r);
  } },
  'outdoor-holografico': { modo: 'noite', desenhar() {
    outdoor(' ');
    const r = window.OUTDOOR_TELA;
    texto('SEU TEXTO', (r.left + r.width / 2) * W, (r.top + r.height * 0.36) * W, 92, '#eafffd', { brilho: '#45d3c8' });
    texto('AQUI', (r.left + r.width / 2) * W, (r.top + r.height * 0.68) * W, 92, '#eafffd', { brilho: '#45d3c8' });
  } },
  'pet-do-colono': { desenhar() {
    peca(200, 840, 32, (q) => ARTE.petNovo(q, 0, 0, { especie: 'gato', seed: 0, dir: 1, t: T, pose: 'sentado' }));
    peca(520, 900, 38, (q) => ARTE.petNovo(q, 0, 0, { especie: 'cachorro', seed: 0, dir: 1, t: T, pose: 'parado' }));
    peca(880, 840, 32, (q) => ARTE.petNovo(q, 0, 0, { especie: 'macaco', seed: 1, dir: -1, t: T, pose: 'sentado' }));
    peca(720, 960, 30, (q) => ARTE.bolaNova(q, 0, 0, 0));
    for (const [x, y, s] of [[560, 520, 1], [620, 450, 0.7], [500, 470, 0.55]]) coracao(x, y, 36 * s);
  } },
  rover: { desenhar() {
    peca(540, 830, 30, (q) => ARTE.roverNovo(q, 0, 0, 1, T, false, LARANJA));
  } },
  'seu-foguete': { desenhar() {
    peca(540, 940, 28, (q) => ARTE.fogueteNovo(q, 0, 0, T, '#3f8efc'));
  } },
  'traje-espacial': { desenhar() {
    pedestal(540, 930, 360);
    astronauta(540, 905, 46, 's', 'ceu', { acento: '#eef1f6', acento2: '#eef1f6', luxo: true });
    for (const [x, y, r] of [[330, 340, 22], [760, 300, 26], [770, 600, 14]]) brilhoEstrela(x, y, r);
  } },
};
// trajes pagos: mesmos dados do site (lib/trajes-pagos.json) → mesmo traje que aparece no mapa
for (const tj of (window.TRAJES_PAGOS || [])) {
  ITENS[tj.slug] = { desenhar() {
    pedestal(540, 930, 360);
    const o = tj.traje, largo = (o.acessorios || []).includes('visor-largo');
    astronauta(540, 905, 46, 's', 'parado', { acento: o.corpo, acento2: o.calca || o.corpo, traje: o.corpo, visor: largo ? o.detalhe : undefined });
    acessorios(o);
    texto(tj.nome.toUpperCase(), 540, 990, 52, '#ffffff', { brilho: o.cor || LARANJA });
  } };
}

// acessórios dos trajes pagos (piscadela, nunca cópia): capacete em (540, 450) r≈88 na escala 46 do pedestal
function acessorios(o) {
  const ac = o.acessorios || [], HX = 540, HY = 452, HR = 86;
  if (ac.includes('blocos')) {   // tampo de grama em blocos sobre o capacete
    for (let i = 0; i < 6; i++) {
      const x = HX - 96 + i * 32, y = HY - HR - 20 + (i % 2) * 6;
      for (const [dy, top, lado] of [[0, '#7fd35a', '#4f9a34'], [30, '#9a6a40', '#6b4426']]) {
        c.fillStyle = lado; c.fillRect(x, y + dy, 32, 30); c.fillStyle = top; c.fillRect(x, y + dy, 32, 8);
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.strokeRect(x, y + dy, 32, 30);
      }
    }
  }
  if (ac.includes('meia-bola')) {   // metade de cima do capacete vermelha, faixa escura e botão
    c.save(); c.beginPath(); c.arc(HX, HY, HR + 2, 0, Math.PI * 2); c.clip();
    const g = c.createLinearGradient(HX - HR, HY - HR, HX + HR, HY); g.addColorStop(0, '#ff6a6a'); g.addColorStop(1, '#b8232e');
    c.fillStyle = g; c.fillRect(HX - HR - 4, HY - HR - 4, HR * 2 + 8, HR * 0.62);
    c.fillStyle = '#1b1e24'; c.fillRect(HX - HR - 4, HY - HR * 0.38 - 4, HR * 2 + 8, 12); c.restore();
    c.fillStyle = '#1b1e24'; c.beginPath(); c.arc(HX, HY - HR * 0.38 + 2, 18, 0, 7); c.fill();
    c.fillStyle = '#f5f3ef'; c.beginPath(); c.arc(HX, HY - HR * 0.38 + 2, 11, 0, 7); c.fill();
  }
  if (ac.includes('chamas')) {   // chamas subindo das botas
    for (const bx of [500, 580]) for (let i = 0; i < 4; i++) {
      const x = bx - 30 + i * 20, h = 46 + (i % 2) * 26;
      const g = c.createLinearGradient(0, 905, 0, 905 - h); g.addColorStop(0, '#ff7a2f'); g.addColorStop(1, 'rgba(255,216,74,0.2)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, 905); c.quadraticCurveTo(x - 6, 905 - h * 0.5, x, 905 - h); c.quadraticCurveTo(x + 6, 905 - h * 0.5, x + 10, 905); c.closePath(); c.fill();
    }
  }
  if (ac.includes('tempestade')) {   // redemoinho roxo brilhando no peito e raios
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#c792ff'; c.lineWidth = 5; c.shadowColor = '#c792ff'; c.shadowBlur = 20;
    c.beginPath(); for (let k = 0; k < 60; k++) { const a = k * 0.32, r = 4 + k * 0.9; c.lineTo(540 + Math.cos(a) * r, 640 + Math.sin(a) * r * 0.7); } c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(380, 300); c.lineTo(350, 360); c.lineTo(372, 360); c.lineTo(340, 430); c.stroke();
    c.beginPath(); c.moveTo(720, 280); c.lineTo(696, 330); c.lineTo(716, 330); c.lineTo(690, 390); c.stroke(); c.restore();
  }
}
function coracao(x, y, r) {
  c.save(); c.translate(x, y); c.fillStyle = '#ff6b8a'; c.shadowColor = '#ff6b8a'; c.shadowBlur = r;
  c.beginPath(); c.moveTo(0, r * 0.35); c.bezierCurveTo(-r, -r * 0.3, -r * 0.5, -r, 0, -r * 0.45); c.bezierCurveTo(r * 0.5, -r, r, -r * 0.3, 0, r * 0.35); c.fill(); c.restore();
}

// outdoor: a tela do holograma vai de x-11..x+11 e y-22..y-11 (unidades da arte nova). K e (OX, OY) fixos:
// o site escreve o texto do comprador por cima, nas mesmas % (OUTDOOR_TELA, gravado em app/globals.css).
const OK = 34, OX = 540, OY = 930;
function outdoor(txt) { peca(OX, OY, OK, (q) => ARTE.outdoorNovo(q, 0, 0, 0.11, txt)); }
window.OUTDOOR_TELA = { left: (OX - 11 * OK) / W, top: (OY - 22 * OK) / W, width: 22 * OK / W, height: 11 * OK / W };

function compor(nome, item) {
  ARTE.modoLonge(40);
  cenario(item.modo);
  item.desenhar();
  acabamento(item.modo);
  return { nome, url: tela.toDataURL('image/png') };
}

window.gerarLojaNova = function () {
  return Object.entries(ITENS).map(([slug, item]) => compor(`itens/${slug}.png`, item));
};
window.gerarOutdoorVazioNovo = function () {
  return [compor('itens/outdoor-holografico-vazio.png', { modo: 'noite', desenhar() { outdoor(' '); } })];
};
})();
