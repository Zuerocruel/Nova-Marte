// Operação Marte Zero · TOMADAS: cortes cinematográficos no meio do episódio (carregado DEPOIS do diretor.js).
//
// O episódio deixa de ser só o mapa visto de cima: em momentos-chave a câmera CORTA para cenas vistas de lado,
// em pixel art grande (tela interna TW x TH ampliada 4x), e volta para o mapa.
//   problema → close no MONITOR da colônia (a leitura piorando) → SALA com alarme vermelho girando
//   solução  → o herói grande, de lado, consertando o OBJETO do problema → CLOSE do objeto ficando verde
//   missão   → a OBRA vista de lado, subindo, com soldador no topo e o rover passando
// O objeto, a sala, a ferramenta e o enquadramento mudam com o tipo do problema e variam entre episódios.
// A narração (texto grande) continua por cima de tudo.

const TW = 270, TH = 480, TE = 4;
const tcv = document.createElement('canvas'); tcv.width = TW; tcv.height = TH;
const tx = tcv.getContext('2d');
tx.imageSmoothingEnabled = false;
let TOMADAS = [];

const R = (x, y, w, h, c) => { tx.fillStyle = c; tx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const hashT = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const variante = (n, sal = 0) => Math.floor(hashT(EP.numero * 7 + sal, n) * n);

// leitura que aparece no monitor, por tipo de problema
const LEITURAS = {
  oxigenio: { rot: 'CO2 NO AR', un: '%', de: 0.4, para: 4.8, ruim: 'ALERTA: AR PESADO' },
  agua: { rot: 'PRESSÃO DA ÁGUA', un: ' BAR', de: 3.2, para: 0.3, ruim: 'ALERTA: VAZAMENTO' },
  manutencao: { rot: 'CARGA DO SISTEMA', un: '%', de: 96, para: 12, ruim: 'FALHA NO EQUIPAMENTO' },
  clima: { rot: 'VENTO LÁ FORA', un: ' KM/H', de: 20, para: 140, ruim: 'TEMPESTADE CHEGANDO' },
  saude: { rot: 'SINAIS VITAIS', un: ' BPM', de: 72, para: 128, ruim: 'ATENÇÃO MÉDICA' },
  ataque: { rot: 'MOVIMENTO NO SENSOR', un: '', de: 0, para: 37, ruim: 'INVASORES!' },
  descoberta: { rot: 'SINAL DESCONHECIDO', un: ' HZ', de: 0, para: 412, ruim: 'O QUE É ISSO?' },
};
const leitura = () => LEITURAS[(EP.problema || {}).categoria] || LEITURAS.manutencao;

// ------------------------------------------------------------------ cenário: sala vista de lado
const PAREDES = [['#3a3f5c', '#30344d'], ['#4a3f5c', '#3c3350'], ['#2f4552', '#273a45']];
function sala(t, o = {}) {
  const [pa, pb] = PAREDES[variante(3, 1)], chao = TH * 0.57, noite = !!o.noite;
  R(0, 0, TW, chao, pa);
  for (let x = 0; x < TW; x += 54) { R(x, 0, 2, chao, pb); for (let y = 10; y < chao; y += 40) { R(x + 6, y, 2, 2, '#5b6282'); R(x + 46, y, 2, 2, '#5b6282'); } }   // chapas rebitadas
  R(0, 26, TW, 4, pb);
  if (o.janela !== false) {   // janela com Marte lá fora
    const jx = variante(2, 2) ? 24 : TW - 104, jy = 50, jw = 80, jh = 62;
    R(jx - 4, jy - 4, jw + 8, jh + 8, '#1b1530');
    const g = tx.createLinearGradient(0, jy, 0, jy + jh);
    if (noite) { g.addColorStop(0, '#0d0a1c'); g.addColorStop(1, '#3a2342'); } else { g.addColorStop(0, '#c97a52'); g.addColorStop(1, '#efc49a'); }
    tx.fillStyle = g; tx.fillRect(jx, jy, jw, jh);
    if (noite) for (let i = 0; i < 12; i++) R(jx + hashT(i, 4) * jw, jy + hashT(i, 5) * jh * 0.6, 1, 1, '#ffffff');
    tx.fillStyle = noite ? '#2a1a30' : '#b85a37';
    tx.beginPath(); tx.moveTo(jx, jy + jh);
    for (let x = 0; x <= jw; x += 4) tx.lineTo(jx + x, jy + jh * 0.7 - Math.sin(x * 0.08 + 1) * 6 - Math.sin(x * 0.21) * 3);
    tx.lineTo(jx + jw, jy + jh); tx.fill();
    R(jx + jw / 2 - 1, jy, 2, jh, '#1b1530');
  }
  // chão de ladrilho + rodapé
  R(0, chao, TW, TH - chao, '#262a3d');
  for (let y = chao; y < TH; y += 18) for (let x = (y / 18) % 2 ? 0 : 18; x < TW; x += 36) R(x, y, 18, 18, '#2c3047');
  R(0, chao - 4, TW, 4, '#1b1530');
  // luz do teto
  R(TW / 2 - 30, 0, 60, 6, o.vermelho ? '#7a2a2a' : '#c9ced9');
  if (!o.vermelho) {
    const g = tx.createLinearGradient(0, 6, 0, chao);
    g.addColorStop(0, 'rgba(255,246,208,0.18)'); g.addColorStop(1, 'rgba(255,246,208,0)');
    tx.fillStyle = g; tx.beginPath(); tx.moveTo(TW / 2 - 30, 6); tx.lineTo(TW / 2 + 30, 6); tx.lineTo(TW / 2 + 90, chao); tx.lineTo(TW / 2 - 90, chao); tx.fill();
  }
  return chao;
}
// ------------------------------------------------------------------ objetos do problema (ok: 0 quebrado → 1 consertado)
function objeto(cat, cx, base, esc, t, ok) {
  const S = (x, y, w, h, c) => R(cx + x * esc, base - y * esc - h * esc, w * esc, h * esc, c);
  const bom = ok > 0.85, piscaRuim = Math.floor(t * 4) % 2;
  if (cat === 'oxigenio') {   // purificador de CO2 com 3 cartuchos e manômetro
    S(-14, 0, 28, 30, '#9aa0b5'); S(-13, 1, 26, 28, '#c9ced9'); S(-14, 30, 28, 3, '#6b6f86');
    for (let i = 0; i < 3; i++) { const limpo = ok > (i + 1) / 3.2; S(-11 + i * 8, 6, 6, 18, limpo ? '#eef0f8' : '#6b4a2e'); S(-11 + i * 8, 20, 6, 2, limpo ? COR.agua : '#3a2a1a'); }
    S(-4, 34, 8, 8, '#1b1530'); S(-3, 35, 6, 6, bom ? COR.ok : (piscaRuim ? COR.alerta : '#7a2a2a'));
    for (let i = 0; i < 8; i++) {   // ar: marrom e pesado → bolhas limpas
      const q = (t * 0.5 + i / 8) % 1;
      tx.globalAlpha = (1 - q) * 0.8;
      S(-16 + (i * 5) % 32 + Math.sin(t + i) * 2, 34 + q * 30, 2, 2, ok > 0.5 ? '#bff8ff' : '#8a6a52');
    }
    tx.globalAlpha = 1;
  } else if (cat === 'agua') {   // cano com rachadura e manômetro
    S(-34, 10, 68, 8, '#9aa0b5'); S(-34, 16, 68, 2, '#c9ced9'); S(-36, 6, 4, 16, '#6b6f86'); S(32, 6, 4, 16, '#6b6f86');
    if (ok < 0.6) { S(-2, 12, 4, 4, '#1b1530'); for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; S(-1, 9 - q * 9, 2, 2, COR.agua); } }
    else S(-6, 9, 12, 10, '#e2603b');                                                                       // remendo
    S(10, 18, 10, 10, '#1b1530'); S(11, 19, 8, 8, '#eef0f8');
    const a = lerp(-2.2, 0.6, ok) + (bom ? 0 : Math.sin(t * 9) * 0.1);
    tx.strokeStyle = COR.alerta; tx.lineWidth = 1.5; tx.beginPath(); tx.moveTo(cx + 15 * esc, base - 23 * esc); tx.lineTo(cx + 15 * esc + Math.cos(a) * 3.5 * esc, base - 23 * esc + Math.sin(a) * 3.5 * esc); tx.stroke();
  } else if (cat === 'saude') {   // maca + monitor cardíaco
    S(-30, 8, 50, 4, '#eef0f8'); S(-28, 0, 3, 8, '#6b6f86'); S(16, 0, 3, 8, '#6b6f86'); S(-30, 12, 12, 4, '#c9ced9');
    S(24, 14, 18, 14, '#1b1530'); S(25, 15, 16, 12, '#0f2a1f');
    tx.strokeStyle = bom ? COR.ok : COR.alerta; tx.lineWidth = 1; tx.beginPath();
    for (let x = 0; x < 16; x++) { const k = (x + t * 20) % 16, y = Math.abs(k - 8) < 1 ? (bom ? 4 : 5) : 0; tx.lineTo(cx + (25 + x) * esc, base - (21 + y) * esc); }
    tx.stroke();
  } else if (cat === 'clima') {   // painel/janela coberto de poeira ou gelo sendo limpo
    S(-28, 6, 56, 34, '#6b6f86'); S(-26, 8, 52, 30, '#22357a');
    for (let i = 0; i < 4; i++) S(-26 + i * 13, 8, 1, 30, '#4766c8');
    const sujo = 1 - ok;
    tx.globalAlpha = sujo; S(-26, 8, 52, 30, EP.estacao && EP.estacao.id === 'inverno' ? '#dff3ff' : '#c98a5e'); tx.globalAlpha = 1;
    S(-2, 0, 4, 6, '#6b6f86');
  } else if (cat === 'ataque') {   // armadilha de luz + bichinho
    S(-10, 0, 20, 6, '#3a2f63'); S(-2, 6, 4, 14, '#9aa0b5');
    if (ok > 0.5) { tx.globalAlpha = 0.5; S(-14, 20, 28, 10, '#fff4c2'); tx.globalAlpha = 1; }
    const fuga = ok * 60;
    for (let i = 0; i < 3; i++) S(14 + fuga + i * 8, 1 + Math.abs(Math.sin(t * 12 + i)) * 2, 6, 3, '#8f4129');
  } else if (cat === 'descoberta') {   // microscópio com amostra brilhando
    S(-12, 0, 24, 4, '#6b6f86'); S(-4, 4, 6, 22, '#c9ced9'); S(-8, 24, 14, 6, '#9aa0b5'); S(-10, 12, 20, 2, '#6b6f86');
    S(-3, 14, 6, 3, '#8fe6ff');
    tx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 5); S(-8, 12, 16, 8, '#8fe6ff'); tx.globalAlpha = 1;
  } else {   // manutenção: banco de baterias com barras de carga
    S(-30, 0, 60, 34, '#3a2f63'); S(-28, 2, 56, 30, '#2a2140');
    for (let i = 0; i < 4; i++) {
      S(-25 + i * 14, 5, 10, 24, '#1b1530');
      const n = Math.round(lerp(1, 6, ok));
      for (let j = 0; j < 6; j++) S(-24 + i * 14, 6 + j * 4, 8, 3, j < n ? (bom ? COR.ok : (n < 3 ? COR.alerta : COR.ouro)) : '#2a2140');
    }
    S(-6, 34, 12, 4, '#9aa0b5');
  }
}

// ------------------------------------------------------------------ cada tomada
function tomadaMonitor(t, k) {   // close no monitor: a leitura piorando, gráfico subindo, texto de alerta piscando
  const L = leitura(), q = saida(clamp(k / 0.8));
  R(0, 0, TW, TH, '#141225');
  R(20, 80, TW - 40, 210, '#c9ced9'); R(26, 86, TW - 52, 198, '#0a1a14');
  for (let y = 86; y < 284; y += 3) R(26, y, TW - 52, 1, '#0d2219');                                         // linhas da tela
  tx.strokeStyle = q > 0.6 ? COR.alerta : COR.ok; tx.lineWidth = 2; tx.beginPath();
  for (let i = 0; i <= 40; i++) {   // gráfico
    const kk = i / 40; if (kk > q) break;
    const v = lerp(0.1, 0.85, Math.pow(kk, 2)) + Math.sin(i * 1.7) * 0.03;
    tx.lineTo(34 + kk * (TW - 68), 270 - v * 110);
  }
  tx.stroke();
  R(TW / 2 - 40, 290, 80, 18, '#9aa0b5'); R(TW / 2 - 70, 308, 140, 6, '#6b6f86');
  R(40, 330, TW - 80, 40, '#2a2140'); for (let i = 0; i < 24; i++) R(46 + (i % 12) * 15, 336 + Math.floor(i / 12) * 14, 12, 10, '#3a2f63');   // teclado
  if (Math.floor(t * 2) % 2) R(TW - 46, 92, 8, 8, COR.alerta);
  return () => {   // texto por cima, na resolução cheia
    const v = lerp(L.de, L.para, q);
    texto(`● REC ${String(Math.floor(t)).padStart(2, '0')}:${String(Math.floor((t % 1) * 60)).padStart(2, '0')}`, 140, 372, 24, COR.alerta, { alinhar: 'left', contorno: false });
    texto(L.rot, W / 2, 440, 34, '#8fffc0', { contorno: false });
    texto(`${v.toFixed(Math.abs(L.para) < 10 ? 1 : 0).replace('.', ',')}${L.un}`, W / 2, 520, 72, q > 0.6 ? COR.alerta : '#8fffc0', { contorno: false });
    if (q > 0.7 && Math.floor(t * 3) % 2) texto(L.ruim, W / 2, 640, 30, COR.alerta, { contorno: false });
  };
}

// ------------------------------------------------------------------ ATOR: colono articulado (de lado), nas cores dele
// Corpo montado peça a peça em pixels (cabeça, tronco, mochila, braços com cotovelo, pernas com joelho, botas),
// com as cores tiradas do sprite do próprio colono (pele, cabelo/chapéu, roupa, calça). Os braços usam IK de dois
// ossos: a mão vai até o ponto que a ação pede (a peça, o cano, a bateria) e o cotovelo dobra sozinho.
const FUNDADOR_PAL = {
  vega: { pele: '#e0ac7e', cabelo: '#eef0f8', roupa: '#e2603b', calca: '#a83d22', chapeu: true },
  lia: { pele: '#e0ac7e', cabelo: '#9b59b6', roupa: '#00b8a9', calca: '#00796b', chapeu: false },
};
function paletaDe(seed) {
  const g = gerarSprite(seed);
  return { pele: g[3][3] || '#e0ac7e', cabelo: g[1][4] || '#5a3825', roupa: g[7][4] || '#3f8efc', calca: g[9][4] || '#3a2f63', chapeu: !!g[0][4] };
}
function pessoaT(c) { return { nome: c.nome, pal: paletaDe(c.seed) }; }
function heroiDaTomada() {
  const p = EP.problema || {};
  const c = p.heroi_codigo && colonoPorCodigo.get(p.heroi_codigo);
  if (c) return pessoaT(c);
  const f = EP.mundo.fundadores.find((x) => p.heroi && (x.curto === p.heroi || x.nome === p.heroi)) || EP.mundo.fundadores[0];
  return { nome: f.curto || f.nome, pal: FUNDADOR_PAL[f.id] || FUNDADOR_PAL.vega };
}
function colonoQualquer(i) {
  const cs = EP.mundo.colonos.filter((c) => !c.ausente);   // quem está na expedição não aparece na colônia
  if (!cs.length) return heroiDaTomada();
  return pessoaT(cs[(EP.numero * 3 + i * 5) % cs.length]);
}
const escurece = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(v * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

function seg(a, b, w, cor) {   // "osso" pixelado de a até b (carimbos quadrados, sem borrar)
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
  for (let i = 0; i <= n; i++) R(a.x + (b.x - a.x) * (i / n) - w / 2, a.y + (b.y - a.y) * (i / n) - w / 2, w, w, cor);
}
function ik(o, alvo, L1, L2, dobra) {   // cotovelo/joelho para a mão/pé chegar no alvo
  let dx = alvo.x - o.x, dy = alvo.y - o.y, d = Math.hypot(dx, dy);
  const max = L1 + L2 - 0.01;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const ang = a + dobra * b;
  const meio = { x: o.x + Math.cos(ang) * L1, y: o.y + Math.sin(ang) * L1 };
  return { meio, fim: { x: o.x + dx, y: o.y + dy } };
}

/**
 * Desenha o colono de lado. P: { x, chao, dir (1 olha p/ direita), pulo, agacha (0..1), anda (fase ou null),
 * maoF / maoT (alvo absoluto da mão da frente / de trás ou null), cabeca (inclinação em px), susto, alegre, fala }
 * Devolve as mãos e a cabeça (para pôr ferramenta e etiqueta).
 */
// traje espacial em todo mundo a partir do ep. da reforma (marco dos 50, dono 11/12): ninguém anda de roupinha em Marte
const COM_TRAJE = () => typeof PREDIOS !== 'undefined' && EP.numero >= PREDIOS.GRAFICO_25D_DESDE;
function ator(pal0, P, t, E = 3) {
  const traje = COM_TRAJE();
  // no traje: o corpo é branco igual para todos; a cor da pessoa vai no peito, nos ombros, no anel do capacete e nos joelhos
  const pal = traje ? { ...pal0, roupa: '#eef0f7', calca: '#e4e7f2', acento: pal0.roupa, acento2: pal0.calca } : pal0;
  const d = P.dir || 1, ag = P.agacha || 0;
  const quadril = { x: P.x, y: P.chao - (8 - ag * 3.6) * E - (P.pulo || 0) };
  const resp = Math.round(Math.sin(t * 2.2 + P.x) * 0.6);
  const ombro = { x: P.x + d * (ag * 1.2) * E, y: quadril.y - 6.4 * E + resp };
  const pernas = [];
  for (const s of [-1, 1]) {   // s = 1: perna da frente
    let pe;
    if (P.anda != null) {
      const ph = P.anda + (s > 0 ? 0 : Math.PI), passo = Math.sin(ph);
      pe = { x: quadril.x + d * passo * 3 * E, y: P.chao - Math.max(0, Math.cos(ph)) * 1.6 * E - (P.pulo || 0) };
    } else if (ag > 0.3) pe = s > 0 ? { x: quadril.x + d * 3.4 * E, y: P.chao } : { x: quadril.x - d * 2.6 * E, y: P.chao };
    else pe = { x: quadril.x + d * s * 0.9 * E, y: P.chao - (P.pulo || 0) };
    const j = ik(quadril, pe, 4 * E, 4 * E, s > 0 ? -d : -d);
    pernas.push({ s, j, pe });
  }
  const braco = (alvo, frente) => {
    const sw = P.anda != null ? Math.sin(P.anda + (frente ? Math.PI : 0)) * 2.2 * E : Math.sin(t * 1.6 + (frente ? 0 : 1)) * 0.4 * E;
    const a = alvo || { x: ombro.x + sw * d, y: ombro.y + 6.6 * E };
    return ik({ x: ombro.x + (frente ? d * 0.6 * E : -d * 0.6 * E), y: ombro.y }, a, 3.5 * E, 3.5 * E, d);
  };
  const bT = braco(P.maoT, false), bF = braco(P.maoF, true);
  const roupaEsc = escurece(pal.roupa, 0.72), calcaEsc = escurece(pal.calca, 0.7);
  // sombra
  tx.globalAlpha = 0.3; R(P.x - 5 * E, P.chao - 1, 10 * E, 2, '#000'); tx.globalAlpha = 1;
  // braço e perna de trás (mais escuros)
  seg({ x: ombro.x - d * 0.6 * E, y: ombro.y }, bT.meio, 1.8 * E, roupaEsc); seg(bT.meio, bT.fim, 1.6 * E, roupaEsc);
  R(bT.fim.x - 0.9 * E, bT.fim.y - 0.9 * E, 1.8 * E, 1.8 * E, '#9aa0b5');
  const pT = pernas[0];
  seg(quadril, pT.j.meio, 2 * E, calcaEsc); seg(pT.j.meio, pT.j.fim, 1.9 * E, calcaEsc);
  R(pT.j.fim.x - d * 0.6 * E - 1.1 * E, pT.j.fim.y - 1.2 * E, 2.6 * E, 1.3 * E, '#2a2140');
  // mochila de oxigênio
  R(ombro.x - d * 4.2 * E - (d < 0 ? -1.6 * E : 0), ombro.y + 0.6 * E, 1.6 * E, 4.6 * E, '#9aa0b5');
  R(ombro.x - d * 4.2 * E - (d < 0 ? -1.6 * E : 0), ombro.y + 0.6 * E, 1.6 * E, 0.8 * E, '#c9ced9');
  // tronco
  const tx0 = Math.min(ombro.x, quadril.x) - 2.8 * E;
  tx.fillStyle = pal.roupa;
  tx.beginPath(); tx.moveTo(ombro.x - 2.8 * E, ombro.y); tx.lineTo(ombro.x + 2.8 * E, ombro.y); tx.lineTo(quadril.x + 2.6 * E, quadril.y); tx.lineTo(quadril.x - 2.6 * E, quadril.y); tx.fill();
  R(quadril.x - 2.6 * E, quadril.y - 1 * E, 5.2 * E, 1 * E, '#2a2140');                                      // cinto
  R(quadril.x + d * 0.4 * E, quadril.y - 1 * E, 1 * E, 1 * E, '#ffc83d');                                    // fivela
  if (traje) {   // painel do peito na cor da pessoa, com as luzinhas do traje, e faixa no ombro
    R(ombro.x + d * 0.2 * E - 1.4 * E, ombro.y + 1.2 * E, 2.8 * E, 2 * E, pal.acento);
    R(ombro.x + d * 0.2 * E - 1 * E, ombro.y + 1.6 * E, 0.6 * E, 0.6 * E, '#4ed37a');
    R(ombro.x + d * 0.2 * E + 0.2 * E, ombro.y + 1.6 * E, 0.6 * E, 0.6 * E, Math.floor(t * 2 + P.x) % 2 ? '#ff5a5a' : '#7a2030');
    tx.globalAlpha = 0.35; R(ombro.x + d * 1.6 * E, ombro.y, 1.2 * E, 6 * E, '#9aa0c0'); tx.globalAlpha = 1;   // lado na sombra
  } else R(ombro.x + d * 0.8 * E - 0.6 * E, ombro.y + 1.4 * E, 1.4 * E, 1 * E, '#eef0f8');                    // emblema
  void tx0;
  // perna da frente
  const pF = pernas[1];
  seg(quadril, pF.j.meio, 2.1 * E, pal.calca); seg(pF.j.meio, pF.j.fim, 2 * E, pal.calca);
  R(pF.j.fim.x - d * 0.6 * E - 1.1 * E, pF.j.fim.y - 1.2 * E, 2.7 * E, 1.3 * E, traje ? '#3b3f55' : '#3a2f63');
  if (traje) R(pF.j.meio.x - 1 * E, pF.j.meio.y - 0.8 * E, 2 * E, 1.6 * E, pal.acento2);                        // joelheira
  // cabeça
  const cab = { x: ombro.x + d * 0.4 * E + (P.cabeca || 0) * d * 0.3, y: ombro.y - 6.6 * E + (P.cabeca || 0) * 0.4 };
  const cc = { x: cab.x, y: cab.y + 3 * E }, rc = 5 * E;   // centro e raio do capacete
  if (traje) {   // casco do capacete atrás da cabeça
    tx.fillStyle = '#d9dceb'; tx.beginPath(); tx.arc(cc.x, cc.y, rc, 0, Math.PI * 2); tx.fill();
    tx.fillStyle = '#1d2c5c'; tx.beginPath(); tx.arc(cc.x + d * 0.6 * E, cc.y + 0.2 * E, rc - 1 * E, 0, Math.PI * 2); tx.fill();
  }
  R(cab.x - 3.2 * E, cab.y, 6.4 * E, 6 * E, pal.pele);
  if (pal.chapeu && !traje) { R(cab.x - 3.4 * E, cab.y - 0.8 * E, 6.8 * E, 2 * E, pal.cabelo); R(cab.x - 3.6 * E + d * 1.6 * E, cab.y + 0.8 * E, 5.2 * E, 0.8 * E, pal.cabelo); }
  else { R(cab.x - 3.2 * E, cab.y - 0.6 * E, 6.4 * E, 1.8 * E, pal.cabelo); R(cab.x - d * 3.2 * E - (d > 0 ? 0 : -1.2 * E), cab.y, 1.2 * E, 3.6 * E, pal.cabelo); }
  const pisca = (t + P.x * 0.13) % 3.1 < 0.12;
  const olhoX = cab.x + d * 1.4 * E - 0.5 * E, olhoY = cab.y + 2.4 * E;
  if (P.susto) { R(olhoX - 0.2 * E, olhoY - 0.4 * E, 1.4 * E, 1.6 * E, '#ffffff'); R(olhoX + 0.2 * E, olhoY, 0.8 * E, 0.8 * E, '#1b1530'); R(cab.x + d * 1.6 * E - 0.6 * E, cab.y + 4.4 * E, 1.4 * E, 1.2 * E, '#1b1530'); }
  else {
    R(olhoX, olhoY + (pisca ? 0.5 * E : 0), 1 * E, pisca ? 0.3 * E : 1 * E, '#1b1530');
    if (P.alegre) R(cab.x + d * 1 * E - 0.8 * E, cab.y + 4.4 * E, 2 * E, 0.6 * E, '#1b1530');
  }
  R(cab.x - d * 0.6 * E - 0.5 * E, cab.y + 2.6 * E, 1 * E, 1.4 * E, escurece(pal.pele, 0.85));               // orelha
  if (traje) {   // vidro do capacete por cima do rosto: reflexo, aro branco iluminado do lado do sol e anel na cor da pessoa
    tx.globalAlpha = 0.18; tx.fillStyle = '#9fd8ff'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.6 * E, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
    tx.lineWidth = 1.1 * E;
    tx.strokeStyle = '#eef0f7'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.5 * E, Math.PI * 0.55, Math.PI * 1.75); tx.stroke();
    tx.strokeStyle = '#a9adc2'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.5 * E, Math.PI * 1.75, Math.PI * 2.55); tx.stroke();
    tx.globalAlpha = 0.85; tx.strokeStyle = '#ffffff'; tx.lineWidth = 0.7 * E;
    tx.beginPath(); tx.arc(cc.x, cc.y, rc - 2 * E, Math.PI * 1.1, Math.PI * 1.4); tx.stroke(); tx.globalAlpha = 1;
    R(cc.x - 3.4 * E, cc.y + rc - 1.4 * E, 6.8 * E, 1.4 * E, pal.acento);                                    // anel do pescoço
  }
  // braço da frente por cima de tudo
  seg({ x: ombro.x + d * 0.6 * E, y: ombro.y }, bF.meio, 1.9 * E, pal.roupa); seg(bF.meio, bF.fim, 1.7 * E, pal.roupa);
  R(bF.fim.x - 1 * E, bF.fim.y - 1 * E, 2 * E, 2 * E, traje ? escurece(pal.acento, 0.8) : '#c9ced9');        // luva
  return { maoF: bF.fim, cotF: bF.meio, maoT: bT.fim, cab: { x: cab.x, y: cab.y } };
}

// ator DE FRENTE para a câmera (correio, dono 17/12: quem responde olha para o público). Só do quadril para cima, que a
// mesa cobre as pernas. Simétrico: dois braços, dois olhos, capacete inteiro, painel do peito no meio.
function atorFrente(pal0, P, t, E = 3) {
  const traje = COM_TRAJE();
  const pal = traje ? { ...pal0, roupa: '#eef0f7', calca: '#e4e7f2', acento: pal0.roupa, acento2: pal0.calca } : pal0;
  const quadril = { x: P.x, y: P.chao - 8 * E - (P.pulo || 0) };
  const resp = Math.round(Math.sin(t * 2.2 + P.x) * 0.6);
  const ombro = { x: P.x, y: quadril.y - 6.4 * E + resp };
  const roupaEsc = escurece(pal.roupa, 0.78);
  // pernas (dono 17/12: "estão flutuando, não têm pernas"): duas pernas de frente, do quadril até o chão, com a
  // joelheira e a bota; a mesa cobre a parte de baixo, mas o começo delas aparece embaixo do cinto
  const calcaEsc = escurece(pal.calca, 0.75);
  for (const lado of [-1, 1]) {
    const lx = quadril.x + lado * 1.5 * E;
    R(lx - 1.1 * E, quadril.y - 0.6 * E, 2.2 * E, P.chao - quadril.y, lado < 0 ? pal.calca : calcaEsc);
    if (traje) R(lx - 1.1 * E, quadril.y + 3.4 * E, 2.2 * E, 1.4 * E, pal.acento2);
    R(lx - 1.4 * E, P.chao - 1.3 * E, 2.8 * E, 1.3 * E, traje ? '#3b3f55' : '#3a2f63');
  }
  // mochila aparecendo dos dois lados, atrás do tronco
  R(ombro.x - 3.9 * E, ombro.y + 0.4 * E, 7.8 * E, 5 * E, '#9aa0b5');
  // tronco (um pouco mais largo de frente)
  tx.fillStyle = pal.roupa;
  tx.beginPath(); tx.moveTo(ombro.x - 3.4 * E, ombro.y); tx.lineTo(ombro.x + 3.4 * E, ombro.y); tx.lineTo(quadril.x + 2.8 * E, quadril.y); tx.lineTo(quadril.x - 2.8 * E, quadril.y); tx.fill();
  tx.globalAlpha = 0.3; R(ombro.x + 1.8 * E, ombro.y, 1.4 * E, 6.4 * E, '#9aa0c0'); tx.globalAlpha = 1;   // lado na sombra (sol à esquerda)
  R(quadril.x - 2.8 * E, quadril.y - 1 * E, 5.6 * E, 1 * E, '#2a2140'); R(quadril.x - 0.5 * E, quadril.y - 1 * E, 1 * E, 1 * E, '#ffc83d');
  if (traje) {
    R(ombro.x - 1.5 * E, ombro.y + 1.2 * E, 3 * E, 2.1 * E, pal.acento);
    R(ombro.x - 1.1 * E, ombro.y + 1.6 * E, 0.6 * E, 0.6 * E, '#4ed37a');
    R(ombro.x + 0.4 * E, ombro.y + 1.6 * E, 0.6 * E, 0.6 * E, Math.floor(t * 2 + P.x) % 2 ? '#ff5a5a' : '#7a2030');
  } else R(ombro.x - 0.7 * E, ombro.y + 1.4 * E, 1.4 * E, 1 * E, '#eef0f8');
  // braços: um de cada lado; alvo opcional (maoE / maoD), senão caídos e balançando de leve
  const braco = (lado, alvo) => {
    const o = { x: ombro.x + lado * 3 * E, y: ombro.y + 0.4 * E };
    const a = alvo || { x: o.x + lado * 0.8 * E + Math.sin(t * 1.6 + lado) * 0.3 * E, y: o.y + 6.6 * E };
    const b = ik(o, a, 3.5 * E, 3.5 * E, lado);
    seg(o, b.meio, 1.9 * E, lado < 0 ? pal.roupa : roupaEsc); seg(b.meio, b.fim, 1.7 * E, lado < 0 ? pal.roupa : roupaEsc);
    R(b.fim.x - 1 * E, b.fim.y - 1 * E, 2 * E, 2 * E, traje ? escurece(pal.acento, 0.8) : '#c9ced9');
    return b;
  };
  const bE = braco(-1, P.maoE), bD = braco(1, P.maoD);
  // cabeça de frente: capacete inteiro, rosto no meio, dois olhos, boca
  const cab = { x: ombro.x, y: ombro.y - 6.6 * E + (P.cabeca || 0) * 0.4 };
  const cc = { x: cab.x, y: cab.y + 3 * E }, rc = 5 * E;
  if (traje) {
    tx.fillStyle = '#d9dceb'; tx.beginPath(); tx.arc(cc.x, cc.y, rc, 0, Math.PI * 2); tx.fill();
    tx.fillStyle = '#1d2c5c'; tx.beginPath(); tx.arc(cc.x, cc.y + 0.2 * E, rc - 1 * E, 0, Math.PI * 2); tx.fill();
  }
  R(cab.x - 3.2 * E, cab.y, 6.4 * E, 6 * E, pal.pele);
  if (pal.chapeu && !traje) R(cab.x - 3.4 * E, cab.y - 0.8 * E, 6.8 * E, 2 * E, pal.cabelo);
  else { R(cab.x - 3.2 * E, cab.y - 0.6 * E, 6.4 * E, 1.8 * E, pal.cabelo); R(cab.x - 3.2 * E, cab.y, 0.9 * E, 2.4 * E, pal.cabelo); R(cab.x + 2.3 * E, cab.y, 0.9 * E, 2.4 * E, pal.cabelo); }
  const pisca = (t + P.x * 0.13) % 3.1 < 0.12;
  for (const lx of [-1.6, 0.6]) R(cab.x + lx * E, cab.y + 2.4 * E + (pisca ? 0.5 * E : 0), 1 * E, pisca ? 0.3 * E : 1 * E, '#1b1530');
  const boca = P.fala ? Math.abs(Math.sin(t * 12)) : 0;
  if (P.fala) R(cab.x - 0.8 * E, cab.y + 4.2 * E, 1.6 * E, (0.4 + boca * 0.8) * E, '#1b1530');
  else if (P.alegre) R(cab.x - 1 * E, cab.y + 4.4 * E, 2 * E, 0.6 * E, '#1b1530');
  tx.globalAlpha = 0.5; R(cab.x - 2.4 * E, cab.y + 3.6 * E, 0.8 * E, 0.6 * E, '#ff8fa3'); R(cab.x + 1.6 * E, cab.y + 3.6 * E, 0.8 * E, 0.6 * E, '#ff8fa3'); tx.globalAlpha = 1;
  if (traje) {
    tx.globalAlpha = 0.18; tx.fillStyle = '#9fd8ff'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.6 * E, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
    tx.lineWidth = 1.1 * E;
    tx.strokeStyle = '#eef0f7'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.5 * E, Math.PI * 0.55, Math.PI * 1.75); tx.stroke();
    tx.strokeStyle = '#a9adc2'; tx.beginPath(); tx.arc(cc.x, cc.y, rc - 0.5 * E, Math.PI * 1.75, Math.PI * 2.55); tx.stroke();
    tx.globalAlpha = 0.85; tx.strokeStyle = '#ffffff'; tx.lineWidth = 0.7 * E;
    tx.beginPath(); tx.arc(cc.x, cc.y, rc - 2 * E, Math.PI * 1.1, Math.PI * 1.4); tx.stroke(); tx.globalAlpha = 1;
    R(cc.x - 3.4 * E, cc.y + rc - 1.4 * E, 6.8 * E, 1.4 * E, pal.acento);
  }
  return { maoE: bE.fim, maoD: bD.fim, cab: { x: cab.x, y: cab.y } };
}

// ferramenta na mão (alinhada com o antebraço)
function ferramentaT(tipo, mao, cot, t, E = 3) {
  const dx = mao.x - cot.x, dy = mao.y - cot.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const P = (k, j = 0) => ({ x: mao.x + ux * k * E - uy * j * E, y: mao.y + uy * k * E + ux * j * E });
  if (tipo === 'macarico') {
    seg(P(0), P(4), 1.4 * E, '#4a4466'); seg(P(4), P(5), 1 * E, '#9aa0b5');
    const ch = P(6.2 + Math.sin(t * 40) * 0.4);
    tx.globalCompositeOperation = 'lighter';
    const g = tx.createRadialGradient(ch.x, ch.y, 0, ch.x, ch.y, 9 * E);
    g.addColorStop(0, 'rgba(190,240,255,0.9)'); g.addColorStop(1, 'rgba(120,180,255,0)');
    tx.fillStyle = g; tx.fillRect(ch.x - 9 * E, ch.y - 9 * E, 18 * E, 18 * E);
    tx.globalCompositeOperation = 'source-over';
    R(ch.x - 1, ch.y - 1, 3, 3, '#ffffff');
    const f = Math.floor(t * 14);
    for (let i = 0; i < 8; i++) { const q = hashT(i, f); R(ch.x + (q - 0.5) * 14 * E, ch.y + hashT(i + 3, f) * 8 * E, 2, 2, i % 2 ? COR.ouro : '#ffffff'); }
  } else if (tipo === 'chave') {
    seg(P(-0.5), P(4), 1.1 * E, '#c9ced9'); R(P(4.4).x - 1.2 * E, P(4.4).y - 1.2 * E, 2.4 * E, 2.4 * E, '#9aa0b5'); R(P(4.4).x - 0.4 * E, P(4.4).y - 0.4 * E, 0.8 * E, 0.8 * E, '#2a2140');
  } else if (tipo === 'cartucho' || tipo === 'cartuchoSujo') {
    const c = tipo === 'cartucho' ? '#eef0f8' : '#6b4a2e';
    R(mao.x - 1.2 * E, mao.y - 4.5 * E, 2.4 * E, 6 * E, c); R(mao.x - 1.2 * E, mao.y - 3.5 * E, 2.4 * E, 0.7 * E, tipo === 'cartucho' ? COR.agua : '#3a2a1a');
    if (tipo === 'cartuchoSujo') for (let i = 0; i < 3; i++) { const q = (t * 1.2 + i / 3) % 1; tx.globalAlpha = 1 - q; R(mao.x + (i - 1) * 3, mao.y - 5 * E - q * 18, 2, 2, '#8a6a52'); tx.globalAlpha = 1; }
  } else if (tipo === 'escova') {
    seg(P(0), P(4), 1 * E, '#6b4a2e'); seg(P(4, -1.6), P(4, 1.6), 1.4 * E, '#ffc83d');
  } else if (tipo === 'scanner' || tipo === 'tablet') {
    R(mao.x - 2 * E, mao.y - 3 * E, 4 * E, 3 * E, '#1b1530'); R(mao.x - 1.6 * E, mao.y - 2.6 * E, 3.2 * E, 2.2 * E, COR.agua);
    if (tipo === 'scanner') { tx.globalAlpha = 0.35; tx.fillStyle = COR.agua; tx.beginPath(); tx.moveTo(mao.x + 2 * E, mao.y - 1.5 * E); tx.lineTo(mao.x + 18 * E, mao.y + 6 * E); tx.lineTo(mao.x + 18 * E, mao.y + 14 * E); tx.fill(); tx.globalAlpha = 1; }
  } else if (tipo === 'lanterna') {
    seg(P(0), P(3), 1.4 * E, '#4a4466');
    tx.globalAlpha = 0.3; tx.fillStyle = '#fff4c2'; const a = P(3), b = P(40, -10), c = P(40, 10);
    tx.beginPath(); tx.moveTo(a.x, a.y); tx.lineTo(b.x, b.y); tx.lineTo(c.x, c.y); tx.fill(); tx.globalAlpha = 1;
  } else if (tipo === 'viga') {
    seg(P(-14, -1), P(10, -1), 1.6 * E, '#e2603b');
    for (let k = -12; k < 10; k += 6) seg(P(k, -1), P(k + 3, -1), 1.6 * E, '#eef0f8');
  }
}
function exclamacao(x, y, t, E = 3) {
  if (Math.floor(t * 6) % 2) return;
  R(x - 0.8 * E, y - 7 * E, 1.6 * E, 4.4 * E, COR.alerta); R(x - 0.8 * E, y - 1.8 * E, 1.6 * E, 1.6 * E, COR.alerta);
}
function etiquetaT(nome, cab, E = 3) { return () => texto(nome.toUpperCase(), cab.x * TE, (cab.y - 3 * E) * TE, 30, '#ffffff', { maxW: 520 }); }

// alvos de trabalho de cada objeto (em unidades do desenho do objeto, relativas a cx/base)
const ALVOS = {
  oxigenio: (i) => ({ x: -8 + i * 8, y: 26 }), agua: () => ({ x: 0, y: 14 }), manutencao: (i) => ({ x: -20 + i * 14, y: 22 }),
  clima: (k) => ({ x: -22 + k * 44, y: 12 + Math.abs(Math.sin(k * 9)) * 20 }), saude: (k) => ({ x: -22 + k * 30, y: 16 }),
  ataque: () => ({ x: 0, y: 24 }), descoberta: () => ({ x: 4, y: 16 }),
};

// ------------------------------------------------------------------ tomadas com atores
function tomadaAlarme(t, k) {   // lendo o tablet → alarme → susto (pula, "!") → corre até o equipamento
  const chao = sala(t, { vermelho: true, noite: variante(2, 3) === 1 });
  const a = t * 5;
  tx.globalCompositeOperation = 'lighter';
  for (const lado of [0, Math.PI]) {
    const ang = a + lado, x2 = TW / 2 + Math.cos(ang) * 400, y2 = 8 + Math.abs(Math.sin(ang)) * 300;
    const g = tx.createLinearGradient(TW / 2, 8, x2, y2);
    g.addColorStop(0, 'rgba(255,60,60,0.5)'); g.addColorStop(1, 'rgba(255,60,60,0)');
    tx.fillStyle = g; tx.beginPath(); tx.moveTo(TW / 2, 8); tx.lineTo(x2 - 60, y2); tx.lineTo(x2 + 60, y2); tx.fill();
  }
  tx.globalCompositeOperation = 'source-over';
  R(TW / 2 - 8, 6, 16, 10, Math.floor(t * 5) % 2 ? '#ff4d4d' : '#c03030');
  const cat = (EP.problema || {}).categoria, ox = TW * 0.76;
  objeto(cat, ox, chao + 2, 3, t, 0);
  const c = colonoQualquer(0), E = 4.6;
  let P;
  if (k < 0.3) P = { x: TW * 0.3, chao: chao + 2, dir: -1, maoF: { x: TW * 0.3 - 20, y: chao - 62 }, maoT: { x: TW * 0.3 - 16, y: chao - 60 }, cabeca: 4 };
  else if (k < 0.48) { const q = (k - 0.3) / 0.18; P = { x: TW * 0.3, chao: chao + 2, dir: q > 0.3 ? 1 : -1, pulo: Math.sin(clamp(q / 0.6) * Math.PI) * 26, susto: true, maoF: { x: TW * 0.3 + 14, y: chao - 150 }, maoT: { x: TW * 0.3 - 22, y: chao - 146 } }; }
  else { const q = clamp((k - 0.48) / 0.32); P = { x: lerp(TW * 0.3, ox - 70, suave(q)), chao: chao + 2, dir: 1, anda: q < 1 ? t * 16 : null, susto: q < 1, agacha: q >= 1 ? 0.5 : 0, maoF: q >= 1 ? { x: ox - 40, y: chao - 56 } : null }; }
  const r = ator(c.pal, P, t, E);
  if (k < 0.3) ferramentaT('tablet', r.maoF, r.cotF, t, E);
  if (k >= 0.3 && k < 0.6) exclamacao(r.cab.x, r.cab.y, t, E);
  tx.globalAlpha = 0.16 + 0.1 * Math.sin(t * 10); R(0, 0, TW, TH, '#ff2020'); tx.globalAlpha = 1;
  return etiquetaT(c.nome, r.cab, E);
}

function tomadaConserto(t, k) {   // entra andando → olha → trabalha com a ferramenta na peça → comemora
  const cat = (EP.problema || {}).categoria, fora = cat === 'clima' || cat === 'ataque';
  let chao;
  if (fora) {
    const g = tx.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, '#b0704f'); g.addColorStop(0.55, '#e8a678'); g.addColorStop(1, '#b85a37');
    tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
    for (let c = 0; c < 2; c++) {
      tx.fillStyle = c ? '#a24c30' : '#c4643c'; tx.beginPath(); tx.moveTo(0, TH);
      for (let x = 0; x <= TW; x += 6) tx.lineTo(x, TH * (c ? 0.52 : 0.47) - Math.sin(x * 0.03 + c * 2 + t * 0.05) * 14);
      tx.lineTo(TW, TH); tx.fill();
    }
    chao = TH * 0.6;
    R(0, chao, TW, TH - chao, '#a24c30');
    for (let i = 0; i < 20; i++) R(hashT(i, 9) * TW, chao + hashT(i, 8) * (TH - chao), 3, 2, '#8f4129');
  } else chao = sala(t, { noite: variante(2, 4) === 1 });
  const h = heroiDaTomada(), E = 5, oe = 3.6, ox = TW * 0.74, ob = chao + 2;
  const trab = clamp((k - 0.26) / 0.56), ok = trab;
  objeto(cat, ox, ob, oe, t, ok);
  const ferr = { oxigenio: 'cartucho', agua: 'macarico', manutencao: 'chave', clima: 'escova', saude: 'scanner', ataque: 'lanterna', descoberta: 'chave' }[cat] || 'chave';
  const baixo = cat === 'agua' || cat === 'manutencao';
  const alvoObj = (a) => ({ x: ox + a.x * oe, y: ob - a.y * oe });
  // onde ele para: perto da primeira peça, a um braço de distância
  const a0 = alvoObj((ALVOS[cat] || ALVOS.manutencao)(0));
  const xParada = Math.min(a0.x - 40, ox - 62);
  let P, ferramenta = null;
  if (k < 0.16) { const q = k / 0.16; P = { x: lerp(-20, xParada, suave(q)), chao, dir: 1, anda: t * 12 }; }
  else if (k < 0.26) { const q = (k - 0.16) / 0.1; P = { x: xParada, chao, dir: 1, agacha: baixo ? suave(q) * 0.8 : 0, cabeca: 3, maoF: { x: xParada + 14, y: chao - 112 + q * 10 } }; }
  else if (k < 0.84) {
    const q = trab;
    let alvo;
    if (cat === 'oxigenio') {   // 3 ciclos: tira o cartucho sujo, pega o novo na cintura, encaixa
      const ciclo = Math.min(2, Math.floor(q * 3)), f = q * 3 - ciclo, slot = alvoObj(ALVOS.oxigenio(ciclo));
      if (f < 0.35) { alvo = { x: slot.x, y: lerp(slot.y, slot.y - 24, f / 0.35) }; ferramenta = 'cartuchoSujo'; }
      else if (f < 0.6) { alvo = { x: lerp(slot.x, xParada + 8, (f - 0.35) / 0.25), y: chao - 70 }; ferramenta = (f - 0.35) / 0.25 > 0.5 ? 'cartucho' : 'cartuchoSujo'; }
      else { alvo = { x: lerp(xParada + 8, slot.x, (f - 0.6) / 0.4), y: lerp(chao - 70, slot.y, (f - 0.6) / 0.4) }; ferramenta = 'cartucho'; }
    } else if (cat === 'manutencao') {   // aperta parafuso por parafuso, a chave vai e volta
      const i = Math.min(3, Math.floor(q * 4)), p0 = alvoObj(ALVOS.manutencao(i));
      alvo = { x: p0.x + Math.sin(t * 10) * 8, y: p0.y + Math.cos(t * 10) * 8 }; ferramenta = 'chave';
    } else if (cat === 'clima' || cat === 'saude') { alvo = alvoObj(ALVOS[cat]((Math.sin(t * 3) + 1) / 2)); ferramenta = ferr; }
    else { const p0 = alvoObj((ALVOS[cat] || ALVOS.agua)(0)); alvo = { x: p0.x - 6 + Math.sin(t * 6) * 2, y: p0.y + Math.cos(t * 6) * 2 }; ferramenta = ferr; }
    P = { x: xParada, chao, dir: 1, agacha: baixo ? 0.8 : 0, cabeca: 3, maoF: alvo, maoT: { x: xParada + 26, y: (baixo ? chao - 50 : chao - 86) } };
  } else {   // passo atrás + comemora (soco no ar e pulinho)
    const q = (k - 0.84) / 0.16;
    P = { x: xParada - suave(clamp(q / 0.3)) * 16, chao, dir: 1, pulo: q > 0.3 ? Math.abs(Math.sin((q - 0.3) * 12)) * 14 : 0, alegre: true,
          maoF: { x: xParada - 4, y: chao - 172 - Math.sin(q * 20) * 10 }, maoT: { x: xParada - 30, y: chao - 84 } };
  }
  const r = ator(h.pal, P, t, E);
  if (ferramenta) ferramentaT(ferramenta, r.maoF, r.cotF, t, E);
  const nome = etiquetaT(h.nome, r.cab, E);
  return () => {
    nome();
    const y = 300;
    ret(W / 2 - 260, y, 520, 26, '#1b1530'); ret(W / 2 - 254, y + 6, 508 * ok, 14, ok > 0.95 ? COR.ok : COR.ouro);
    texto(ok > 0.95 ? 'RESOLVIDO!' : 'CONSERTANDO...', W / 2, y - 30, 30, ok > 0.95 ? COR.ok : COR.ouro);
  };
}

function tomadaObjeto(t, k) {   // close do objeto ficando verde, com brilho de "OK"
  R(0, 0, TW, TH, '#141225');
  const g = tx.createRadialGradient(TW / 2, TH * 0.5, 10, TW / 2, TH * 0.5, 220);
  g.addColorStop(0, k > 0.5 ? 'rgba(78,211,122,0.35)' : 'rgba(255,77,77,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  const zoom = 3.4 + k * 0.5;
  objeto((EP.problema || {}).categoria, TW / 2, TH * 0.56, zoom, t, clamp(0.6 + k * 0.6));
  return () => {
    if (k > 0.4) {
      const s = 1 + (1 - saida(clamp((k - 0.4) / 0.2))) * 0.6;
      texto('OK!', W / 2, 330, Math.round(120 * s), COR.ok);
    }
  };
}

// obra vista de lado: céu, dunas, o prédio subindo em fileiras, andaime, soldador no topo, rover passando
const COR_OBRA = { comando: ['#e4e6f0', '#2c4fb8'], estufa: ['#8fe6ff', '#eef0f8'], antena: ['#e2603b', '#eef0f8'], gelo: ['#9aa0b5', '#3fd0c9'], oxigenio: ['#eef0f8', '#3fd0c9'],
  oficina: ['#9aa0b5', '#ffc83d'], cantina: ['#f4b46b', '#e89a55'], enfermaria: ['#eef0f8', '#e04f5f'], abrigo: ['#a0613f', '#5e2c1b'], laboratorio: ['#e4e6f0', '#8fe6ff'] };
function tomadaObra(t, k, cena) {
  const o = EP.mundo.obras.find((x) => x.slug === EP.missao_obra) || {};
  const [p0, p1] = cena.progresso || [0, 1];
  const p = lerp(p0, p1, clamp(k / 0.85));
  const g = tx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, '#d98a5c'); g.addColorStop(0.5, '#f2b98a'); g.addColorStop(1, '#c4643c');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  R(40 + t * 2, 50, 6, 6, '#fff3d6');                                                                         // sol pequeno de Marte
  for (let c = 0; c < 3; c++) {
    tx.fillStyle = ['#d9895c', '#c4643c', '#a24c30'][c]; tx.beginPath(); tx.moveTo(0, TH);
    for (let x = 0; x <= TW; x += 5) tx.lineTo(x, TH * (0.5 + c * 0.06) - Math.sin(x * (0.02 + c * 0.01) + c * 3 - t * 0.02 * (c + 1)) * (16 - c * 4));
    tx.lineTo(TW, TH); tx.fill();
  }
  const chao = TH * 0.64, [ca, cb] = COR_OBRA[o.tipo] || ['#c9ced9', '#e2603b'];
  R(0, chao, TW, TH - chao, '#8f4129');
  const bw = 150, bh = o.tipo === 'antena' ? 230 : 150, bx = TW / 2 - bw / 2, topo = chao - bh * p;
  // andaime
  for (const x of [bx - 10, bx + bw + 6]) R(x, chao - bh - 6, 4, bh + 6, '#ffc83d');
  for (let y = chao - 20; y > chao - bh - 6; y -= 30) R(bx - 10, y, bw + 20, 2, '#e0a920');
  if (o.tipo === 'antena') {   // torre treliçada subindo
    for (let y = chao; y > topo; y -= 6) {
      const w = lerp(90, 30, (chao - y) / bh), c = Math.floor((chao - y) / 38) % 2 ? cb : ca;
      R(TW / 2 - w / 2, y - 3, 4, 6, c); R(TW / 2 + w / 2 - 4, y - 3, 4, 6, c);
      if (Math.floor(y / 6) % 3 === 0) R(TW / 2 - w / 2, y - 1, w, 2, '#c9ced9');
    }
    if (p > 0.95) { tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.ellipse(TW / 2, chao - bh - 10, 40, 14, -0.3, 0, Math.PI); tx.fill(); }
  } else if (o.tipo === 'gelo') {   // Extrator: torre da broca treliçada subindo + tanque ao lado
    const tw = 70, tq = { x: bx - 4, w: 56 }, alt = bh * 1.3 * p;
    for (let y = 0; y < alt; y += 6) { const w = lerp(tw, 18, y / (bh * 1.3)); R(TW / 2 + 30 - w / 2, chao - y - 3, 3, 6, '#9aa0b5'); R(TW / 2 + 30 + w / 2 - 3, chao - y - 3, 3, 6, '#9aa0b5'); if (y % 18 === 0) R(TW / 2 + 30 - w / 2, chao - y, w, 2, '#6b6f86'); }
    const th = Math.min(1, p * 1.4) * 90;
    R(tq.x, chao - th, tq.w, th, '#c9ced9'); R(tq.x + 4, chao - th, 6, th, '#eef0f8');
    if (th > 20) R(tq.x + 20, chao - th + 10, 16, th - 16, '#3fd0c9');
  } else if (o.tipo === 'comando') {   // Módulo de Comando: paredes, janelas e a cúpula do telescópio no fim
    R(bx, topo, bw, chao - topo, ca); R(bx, topo, bw, 8, cb);
    for (let y = chao - 30; y > topo + 12; y -= 30) for (let x = bx + 14; x < bx + bw - 20; x += 28) R(x, y, 16, 12, '#8fe6ff');
    if (p > 0.8) { const q = (p - 0.8) / 0.2; tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(bx + bw - 40, topo, 30 * q, Math.PI, 0); tx.fill(); }
  } else {   // prédio subindo em fileiras (paredes e janelas)
    R(bx, topo, bw, chao - topo, ca);
    for (let y = chao - 24; y > topo + 6; y -= 30) for (let x = bx + 12; x < bx + bw - 20; x += 26) R(x, y, 14, 12, cb);
    R(bx, topo, bw, 4, '#ffffff55');
  }
  // soldador ajoelhado no topo, guiando o maçarico na emenda; outro colono traz uma viga no ombro
  const sd = colonoQualquer(1), E2 = 2;
  const sx = TW / 2 + (o.tipo === 'antena' ? 30 : 44), emenda = { x: TW / 2 + (o.tipo === 'antena' ? 12 : 22) + Math.sin(t * 2.4) * 4, y: topo - 2 };
  const rs = ator(sd.pal, { x: sx, chao: topo + 1, dir: -1, agacha: 0.8, cabeca: 4, maoF: emenda, maoT: { x: sx - 8, y: topo - 10 } }, t, E2);
  ferramentaT('macarico', rs.maoF, rs.cotF, t, E2);
  const cg = colonoQualquer(2), q = ((t * 0.12) % 1);
  const cxg = lerp(-30, TW + 30, q);
  const rc = ator(cg.pal, { x: cxg, chao, dir: 1, anda: t * 10, maoF: { x: cxg + 6, y: chao - 40 }, maoT: { x: cxg - 4, y: chao - 41 } }, t, 2.6);
  ferramentaT('viga', { x: rc.cab.x + 4, y: rc.cab.y + 18 }, { x: rc.cab.x - 6, y: rc.cab.y + 18 }, t, 2.6);
  // rover passando na frente
  const rx = ((t * 40) % (TW + 140)) - 70;
  roverT(rx, chao, t, { anda: true, s: 0.8 });   // o mesmo rover da tomada das dunas (rodas redondas girando)
  return () => {
    texto(`${Math.round(p * 100)}%`, W / 2, (chao - bh) * TE - 80, 60, COR.ouro);
  };
}

// ================================================================== tomadas de história (ep. 6 em diante)
// Redemoinho (problema → alerta no telescópio → corrida → abrigo), rover mapeando as dunas, câmera do rover
// nas marcas de pneu, colonos curiosos no telão e a fundação da próxima obra. TREMOR sacode a tomada inteira.
let TREMOR = 0;
const chaoDuna = (x, base = TH * 0.64) => base - Math.sin(x * 0.018 + 0.6) * 16 - Math.sin(x * 0.047) * 5;
function ceuT(escuro = 0, poeira = 0) {
  const g = tx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, '#c9805a'); g.addColorStop(0.55, '#f0b88c'); g.addColorStop(1, '#c4643c');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  if (escuro > 0) { tx.globalAlpha = escuro; R(0, 0, TW, TH, '#4a2418'); tx.globalAlpha = 1; }
  if (poeira > 0) { tx.globalAlpha = poeira; R(0, 0, TW, TH * 0.6, '#c98a5e'); tx.globalAlpha = 1; }
}
function dunasLonge(t, y0 = 0.5, cores = ['#d9895c', '#c4643c']) {
  cores.forEach((cor, c) => {
    tx.fillStyle = cor; tx.beginPath(); tx.moveTo(0, TH);
    for (let x = 0; x <= TW; x += 5) tx.lineTo(x, TH * (y0 + c * 0.05) - Math.sin(x * (0.02 + c * 0.012) + c * 3 + t * 0.01) * (14 - c * 4));
    tx.lineTo(TW, TH); tx.fill();
  });
}
function chaoT(chao, cor = '#a24c30', pedras = '#8f4129') {
  R(0, chao, TW, TH - chao, cor);
  for (let i = 0; i < 26; i++) R(hashT(i, 9) * TW, chao + 4 + hashT(i, 8) * (TH - chao - 4), 3 + (i % 3), 2, pedras);
}
function vento(t, n, forca, cor = '#e8b48c') {   // riscos de poeira voando para a esquerda
  for (let i = 0; i < n; i++) {
    const q = ((t * (0.7 + hashT(i, 21)) * forca + hashT(i, 22)) % 1);
    tx.globalAlpha = 0.25 + 0.5 * hashT(i, 23);
    R(TW + 20 - q * (TW + 80), hashT(i, 24) * TH * 0.9, 6 + hashT(i, 25) * 14 * forca, 1.5, cor);
  }
  tx.globalAlpha = 1;
}
function bolha(txt, x, y, q, cor = '#ffffff', tam = 54) {   // "?" ou "!" que surge com um pulo (q = k desde que surgiu)
  if (q < 0) return;
  const s = 1 + (1 - saida(clamp(q / 0.06))) * 0.8;
  texto(txt, x * TE, y * TE, Math.round(tam * s), cor);
}

// ---- 1. PROBLEMA: o redemoinho no horizonte, crescendo; os colonos lá fora param o que fazem e ficam olhando
function tomadaRedemoinho(t, k) {
  TREMOR = k * 1.2;
  ceuT(k * 0.35, k * 0.2);
  dunasLonge(t, 0.5);
  funilEm(tx, lerp(TW * 0.74, TW * 0.58, k), TH * 0.53, TH * 0.53 - 6, lerp(80, 150, k), t);
  dunasLonge(t, 0.56, ['#b85a37']);
  const chao = TH * 0.66;
  chaoT(chao);
  vento(t, Math.round(10 + k * 40), 0.6 + k * 1.4);
  // painel solar onde um colono trabalhava
  R(TW * 0.5, chao - 34, 46, 24, '#6b6f86'); R(TW * 0.5 + 2, chao - 32, 42, 20, '#22357a'); R(TW * 0.5 + 21, chao - 10, 4, 10, '#6b6f86');
  const c0 = colonoQualquer(0), c1 = colonoQualquer(1), c2 = colonoQualquer(2), E = 3.6;
  const olha = (t0) => k > t0;
  // c0 vinha carregando uma caixa e para
  const x0 = lerp(-10, TW * 0.3, suave(clamp(k / 0.3)));
  const r0 = ator(c0.pal, { x: x0, chao, dir: 1, anda: k < 0.3 ? t * 12 : null, cabeca: olha(0.3) ? -3 : 0,
    maoF: { x: x0 + 12, y: chao - 64 }, maoT: { x: x0 + 2, y: chao - 64 } }, t, E);
  R(x0 - 4, chao - 78, 22, 14, '#c99a1f'); R(x0 - 4, chao - 78, 22, 3, '#e0b84a');
  // c1 consertava o painel, levanta e se assusta
  const em_pe = olha(0.42);
  const r1 = ator(c1.pal, { x: TW * 0.46, chao, dir: 1, agacha: em_pe ? 0 : 0.8, susto: olha(0.55), cabeca: em_pe ? -2 : 3,
    maoF: em_pe ? null : { x: TW * 0.5 + 6, y: chao - 22 + Math.sin(t * 9) * 2 } }, t, E);
  if (!em_pe) ferramentaT('chave', r1.maoF, r1.cotF, t, E);
  // c2 aponta para o redemoinho
  const r2 = ator(c2.pal, { x: TW * 0.14, chao, dir: 1, cabeca: -2,
    maoF: olha(0.6) ? { x: TW * 0.14 + 40, y: chao - 120 } : null }, t, E);
  if (olha(0.62)) exclamacao(r1.cab.x, r1.cab.y, t, E);
  return () => {
    bolha('?', r0.cab.x + 4, r0.cab.y - 8, k - 0.32);
    bolha('!', r2.cab.x, r2.cab.y - 10, k - 0.62, COR.alerta);
    const dist = lerp(6, 1.5, k);
    texto(`DISTÂNCIA ${dist.toFixed(1).replace('.', ',')} KM`, W / 2, 300, 40, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff');
    texto('VENTO 140 KM/H', W / 2, 360, 26, COR.areia, { contorno: true });
  };
}

// ---- 2. SOLUÇÃO a: o herói vê pelo telescópio (visor redondo), leva um susto e dá o alerta (sirene + ondas da voz)
function tomadaAlertaHeroi(t, k) {
  TREMOR = 0.4 + k * 0.6;
  ceuT(0.3, 0.15);
  dunasLonge(t, 0.48);
  funilEm(tx, TW * 0.74, TH * 0.52, TH * 0.52 - 6, 140, t);
  const chao = TH * 0.64;
  chaoT(chao, '#a8553a');
  vento(t, 30, 1.2);
  const h = heroiDaTomada(), E = 4.4, hx = TW * 0.34;
  // telescópio no tripé, apontado para o redemoinho
  const ocular = { x: hx + 24, y: chao - 104 }, boca = { x: hx + 66, y: chao - 124 };
  seg({ x: hx + 40, y: chao - 112 }, { x: hx + 26, y: chao }, 3, '#4a4466'); seg({ x: hx + 40, y: chao - 112 }, { x: hx + 56, y: chao }, 3, '#4a4466');
  seg(ocular, boca, 8, '#c9ced9'); seg(boca, { x: boca.x + 3, y: boca.y - 1.5 }, 10, '#9aa0b5');
  let P;
  if (k < 0.38) P = { x: hx, chao, dir: 1, cabeca: 4, maoF: { x: hx + 34, y: chao - 108 }, maoT: { x: hx + 28, y: chao - 104 } };
  else if (k < 0.52) { const q = (k - 0.38) / 0.14; P = { x: hx - q * 10, chao, dir: 1, susto: true, pulo: Math.sin(q * Math.PI) * 22, maoF: { x: hx + 20, y: chao - 150 }, maoT: { x: hx - 20, y: chao - 146 } }; }
  else { const a = Math.sin(t * 12); P = { x: hx - 10, chao, dir: -1, susto: true, maoF: { x: hx - 34 + a * 6, y: chao - 170 + a * 8 }, maoT: { x: hx + 14 - a * 6, y: chao - 170 - a * 8 } }; }
  const r = ator(h.pal, P, t, E);
  // sirene no poste (gira e acende a partir do alerta)
  const sx = TW * 0.08;
  R(sx, chao - 150, 4, 150, '#6b6f86'); R(sx - 6, chao - 162, 16, 12, k > 0.52 && Math.floor(t * 6) % 2 ? '#ff4d4d' : '#7a2a2a');
  if (k > 0.52) {
    tx.globalCompositeOperation = 'lighter';
    const ang = t * 6, g = tx.createRadialGradient(sx + 2, chao - 156, 0, sx + 2, chao - 156, 120);
    g.addColorStop(0, 'rgba(255,60,60,0.55)'); g.addColorStop(1, 'rgba(255,60,60,0)');
    tx.fillStyle = g; tx.beginPath(); tx.moveTo(sx + 2, chao - 156);
    tx.arc(sx + 2, chao - 156, 160, ang - 0.35, ang + 0.35); tx.fill();
    tx.globalCompositeOperation = 'source-over';
    tx.strokeStyle = '#fff3d6'; tx.lineWidth = 2;   // ondas do grito
    for (let i = 0; i < 3; i++) { const q = (t * 1.8 + i / 3) % 1; tx.globalAlpha = 1 - q; tx.beginPath(); tx.arc(r.cab.x - 14, r.cab.y + 16, 10 + q * 40, Math.PI * 0.7, Math.PI * 1.3); tx.stroke(); }
    tx.globalAlpha = 1;
  }
  if (k >= 0.38 && k < 0.6) exclamacao(r.cab.x, r.cab.y, t, E);
  // visor do telescópio: o redemoinho de perto
  if (k < 0.42) {
    const vx = TW * 0.7, vy = TH * 0.2, vr = 56;
    tx.save(); tx.beginPath(); tx.arc(vx, vy, vr, 0, Math.PI * 2); tx.clip();
    R(vx - vr, vy - vr, vr * 2, vr * 2, '#b8754f');
    funilEm(tx, vx - 6, vy + vr + 30, 260, 120, t);
    tx.strokeStyle = 'rgba(20,10,10,0.6)'; tx.lineWidth = 1; tx.beginPath(); tx.moveTo(vx - vr, vy); tx.lineTo(vx + vr, vy); tx.moveTo(vx, vy - vr); tx.lineTo(vx, vy + vr); tx.stroke();
    tx.restore();
    tx.strokeStyle = '#1b1530'; tx.lineWidth = 6; tx.beginPath(); tx.arc(vx, vy, vr, 0, Math.PI * 2); tx.stroke();
  }
  const nome = etiquetaT(h.nome, r.cab, E);
  return () => {
    nome();
    if (k > 0.52 && Math.floor(t * 4) % 2) texto('TODOS PARA DENTRO!', W / 2, 330, 48, COR.alerta);
  };
}

// ---- 3. SOLUÇÃO b: todo mundo correndo para o módulo, o herói segurando a porta; o redemoinho chega e engole a cena
function tomadaCorrida(t, k) {
  TREMOR = 1 + k * 2.5;
  ceuT(0.35 + k * 0.2, 0.2 + k * 0.3);
  dunasLonge(t, 0.46);
  funilEm(tx, lerp(TW * 0.98, TW * 0.72, k), TH * 0.66, TH * 0.66 - 6, lerp(180, 280, k), t);
  const chao = TH * 0.66;
  chaoT(chao, '#a8553a');
  // módulo (de lado) com a porta
  const mx = 6, mw = 104, porta = mx + 70;
  tx.fillStyle = '#6b6f86'; tx.beginPath(); tx.ellipse(mx + mw / 2, chao, mw / 2 + 2, 78, 0, Math.PI, 0); tx.fill();
  tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.ellipse(mx + mw / 2, chao, mw / 2 - 2, 74, 0, Math.PI, 0); tx.fill();
  R(mx + 4, chao - 40, mw - 8, 6, '#e2603b');
  for (const dx of [16, 38]) R(mx + dx, chao - 62, 12, 10, '#ffe58a');
  R(porta - 2, chao - 56, 30, 56, '#3a2f63');
  const fecha = clamp((k - 0.82) / 0.12);
  R(porta, chao - 54, 26, 54, '#1b1530');                                       // vão escuro
  R(porta, chao - 54, 26 * fecha, 54, '#9aa0b5'); if (fecha > 0) R(porta + 26 * fecha - 2, chao - 54, 2, 54, '#c9ced9');
  // colonos correndo da direita para a porta, um atrás do outro
  const E = 3.4, chegou = [];
  for (let i = 0; i < 4; i++) {
    const q = clamp((k - i * 0.1) / 0.55);
    if (q >= 1) { chegou.push(i); continue; }
    const c = colonoQualquer(i + 3), x = lerp(TW + 30 + i * 18, porta + 12, q);
    if (q > 0) ator(c.pal, { x, chao, dir: -1, anda: t * 20 + i, susto: true }, t, E);
    else ator(c.pal, { x: TW + 40, chao, dir: -1 }, t, E);
  }
  // o herói na porta acenando, entra por último
  const h = heroiDaTomada(), hq = clamp((k - 0.72) / 0.1), a = Math.sin(t * 12);
  let rh = null;
  if (hq < 1) rh = ator(h.pal, { x: lerp(porta + 44, porta + 12, hq), chao, dir: hq > 0 ? -1 : 1, susto: true, anda: hq > 0 ? t * 18 : null,
    maoF: hq > 0 ? null : { x: porta + 20 + a * 4, y: chao - 120 - a * 6 }, maoT: hq > 0 ? null : { x: porta + 62, y: chao - 120 } }, t, 4);
  vento(t, 60, 1.6 + k);
  // poeira engolindo tudo no fim
  tx.globalAlpha = clamp((k - 0.78) / 0.22) * 0.75; R(0, 0, TW, TH, '#b8754f'); tx.globalAlpha = 1;
  return () => {
    if (rh) etiquetaT(h.nome, rh.cab, 4)();
    if (fecha >= 1) texto('PORTA FECHADA', W / 2, 330, 40, COR.ok);
  };
}

// ---- 4. SOLUÇÃO c: dentro do abrigo — a janela marrom de poeira, tudo tremendo, luz piscando; depois a calma
function tomadaAbrigo(t, k) {
  const tempestade = k < 0.62 ? 1 : 1 - clamp((k - 0.62) / 0.25);
  TREMOR = tempestade * 2.4;
  const chao = sala(t, {});
  const jx = variante(2, 2) ? 24 : TW - 104, jy = 50, jw = 80, jh = 62;   // a mesma janela que sala() desenhou
  if (tempestade > 0) {
    tx.globalAlpha = tempestade; R(jx, jy, jw, jh, '#9a5a3a'); tx.globalAlpha = 1;
    tx.save(); tx.beginPath(); tx.rect(jx, jy, jw, jh); tx.clip();
    for (let i = 0; i < 40; i++) {
      const q = (t * (1.5 + hashT(i, 31)) + hashT(i, 32)) % 1;
      tx.globalAlpha = tempestade * 0.8; R(jx + jw - q * (jw + 30), jy + hashT(i, 33) * jh, 8 + hashT(i, 34) * 10, 1.5, i % 3 ? '#e8b48c' : '#6b4a2e');
    }
    if (Math.floor(t * 2) % 3 === 0) { tx.globalAlpha = tempestade; R(jx + jw - ((t * 3) % 1) * (jw + 20), jy + 20, 6, 5, '#6b6f86'); }   // pedra voando
    tx.restore(); tx.globalAlpha = 1;
  }
  // poeirinha caindo do teto quando treme
  for (let i = 0; i < 10; i++) { const q = (t * 0.9 + hashT(i, 41)) % 1; tx.globalAlpha = tempestade * (1 - q); R(30 + hashT(i, 42) * (TW - 60), 30 + q * (chao - 30), 1.5, 1.5, '#c98a5e'); }
  tx.globalAlpha = 1;
  // colonos agachados juntos, olhando a janela
  const E = 3.6;
  const rs = [0, 1, 2].map((i) => {
    const c = colonoQualquer(i + 3), x = TW * (0.2 + i * 0.17);
    const olhaJanela = (jx < TW / 2 ? -1 : 1);
    return ator(c.pal, { x, chao: chao + 4, dir: i === 1 ? -olhaJanela : olhaJanela, agacha: tempestade > 0.3 ? 0.7 : 0.1,
      susto: tempestade > 0.5 && Math.floor(t * 2 + i) % 3 === 0, alegre: tempestade < 0.2, cabeca: tempestade > 0.3 ? 2 : -1,
      maoF: tempestade < 0.2 && i === 1 ? { x: x - 6, y: chao - 150 } : null }, t, E);
  });
  // o herói de pé com o tablet, contando o vento
  const h = heroiDaTomada(), hx = TW * 0.78;
  const rh = ator(h.pal, { x: hx, chao: chao + 4, dir: -1, cabeca: 3, alegre: tempestade < 0.2, maoF: { x: hx - 16, y: chao - 70 }, maoT: { x: hx - 10, y: chao - 66 } }, t, 4);
  ferramentaT('tablet', rh.maoF, rh.cotF, t, 4);
  // luz piscando
  if (tempestade > 0.3 && hashT(Math.floor(t * 9), 5) < 0.3) { tx.globalAlpha = 0.45; R(0, 0, TW, TH, '#0a0818'); tx.globalAlpha = 1; }
  const vento_ = Math.round(lerp(140, 10, clamp((k - 0.55) / 0.35)));
  return () => {
    etiquetaT(h.nome, rh.cab, 4)();
    if (tempestade > 0.9) bolha('?', rs[0].cab.x, rs[0].cab.y - 10, k - 0.18);
    texto(`VENTO ${vento_} KM/H`, W / 2, 300, 40, vento_ > 60 ? COR.alerta : COR.ok);
    if (tempestade < 0.15) texto('PASSOU!', W / 2, 380, 60, COR.ok);
  };
}

// ---- rover (de lado, pixel art): 6 rodas (3 à vista) redondas com garras e raios girando, suspensão
// rocker-bogie ligando as rodas ao chassi, deck de painéis solares, caixa de instrumentos, mastro com câmera e antena
function roverT(x, chao, t, o = {}) {
  const s = o.s || 1.5, ang = clamp(o.ang || 0, -0.22, 0.22);
  tx.save(); tx.translate(Math.round(x), Math.round(chao)); tx.rotate(ang); tx.scale(s, s);
  const b = o.anda ? Math.round(Math.sin(t * 14) * 0.6) : 0;
  const F = (x2, y2, w, h, c) => { tx.fillStyle = c; tx.fillRect(Math.round(x2), Math.round(y2), w, h); };
  const L = (x1, y1, x2, y2, w, c) => { tx.strokeStyle = c; tx.lineWidth = w; tx.lineCap = 'square'; tx.beginPath(); tx.moveTo(x1, y1); tx.lineTo(x2, y2); tx.stroke(); };
  const giro = o.anda ? t * 7 : 0, R0 = 9, rodas = [-27, -1, 25];
  // suspensão (atrás das rodas): rocker do pivô do chassi até a roda de trás e até o bogie; bogie nas 2 da frente
  const piv = [-6, -25 + b], bog = [12, -16];
  L(piv[0], piv[1], rodas[0], -R0, 3, '#6b6f86'); L(piv[0], piv[1], bog[0], bog[1], 3, '#6b6f86');
  L(bog[0], bog[1], rodas[1], -R0, 3, '#6b6f86'); L(bog[0], bog[1], rodas[2], -R0, 3, '#6b6f86');
  F(piv[0] - 2, piv[1] - 2, 4, 4, '#c9ced9'); F(bog[0] - 2, bog[1] - 2, 4, 4, '#c9ced9');
  for (const wx of rodas) {   // roda: pneu escuro redondo, garras na borda, aro claro e raios girando
    tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(wx, -R0, R0, 0, Math.PI * 2); tx.fill();
    for (let q = 0; q < 10; q++) { const a = giro + q * Math.PI / 5; F(wx + Math.cos(a) * (R0 - 0.5) - 1, -R0 + Math.sin(a) * (R0 - 0.5) - 1, 2, 2, '#4a4466'); }
    tx.fillStyle = '#9aa0b5'; tx.beginPath(); tx.arc(wx, -R0, 5.5, 0, Math.PI * 2); tx.fill();
    for (let q = 0; q < 3; q++) { const a = giro + q * Math.PI * 2 / 3; L(wx, -R0, wx + Math.cos(a) * 5, -R0 + Math.sin(a) * 5, 1.5, '#6b6f86'); }
    F(wx - 1.5, -R0 - 1.5, 3, 3, '#eef0f8');
  }
  // chassi (caixa branca com faixa e sombra embaixo), apoiado na suspensão
  F(-36, -36 + b, 70, 11, '#eef0f8'); F(-36, -27 + b, 70, 3, '#9aa0b5'); F(-36, -36 + b, 70, 2, '#ffffff');
  F(-30, -33 + b, 14, 3, '#e2603b'); F(-13, -33 + b, 3, 3, '#e2603b'); F(22, -33 + b, 8, 4, '#2a2140');
  // deck de painéis solares em cima do chassi
  F(-38, -40 + b, 50, 4, '#2c4fb8'); for (let i = 0; i < 5; i++) F(-37 + i * 10, -39 + b, 8, 2, '#4a6ff0');
  // caixa de instrumentos na frente, com a janelinha do sensor
  F(14, -48 + b, 20, 12, '#eef0f8'); F(17, -45 + b, 13, 6, '#3fd0c9'); F(18, -44 + b, 4, 2, '#bff8ff');
  // mastro com a cabeça da câmera (o lidar gira dentro) e a antena com luz piscando
  F(5, -66 + b, 3, 26, '#9aa0b5'); F(-1, -72 + b, 15, 7, '#c9ced9'); F(10, -70 + b, 3, 3, '#2a2140');
  F(5 + Math.round(Math.cos(t * 4) * 4), -71 + b, 3, 3, '#3fd0c9');
  F(-30, -62 + b, 1, 22, '#6b6f86'); F(-33, -63 + b, 7, 2, '#9aa0b5'); if (Math.floor(t * 3) % 2) F(-31, -66 + b, 3, 3, '#ff4d4d');
  if (o.farol) F(34, -44 + b, 3, 4, '#fff4c2');
  tx.restore();
  // ponta do lidar (na cabeça do mastro), já com a rotação e a escala do rover
  const lx = 12 * s, ly = (-70 + b) * s, c = Math.cos(ang), sn = Math.sin(ang);
  return { lidar: { x: x + lx * c - ly * sn, y: chao + lx * sn + ly * c } };
}

// ---- 5. RESULTADO a: o rover atravessando as dunas e mapeando (feixe do lidar varrendo a areia)
function tomadaRover(t, k) {
  TREMOR = 0;
  ceuT();
  R(40 + t * 2, 46, 6, 6, '#fff3d6');
  dunasLonge(t, 0.42, ['#e3a571', '#d8955f']);
  // chão de duna (areia clara com ondinhas)
  tx.fillStyle = '#e3a571'; tx.beginPath(); tx.moveTo(0, TH);
  for (let x = 0; x <= TW; x += 3) tx.lineTo(x, chaoDuna(x)); tx.lineTo(TW, TH); tx.fill();
  for (let i = 0; i < 40; i++) { const x = hashT(i, 51) * TW, y = chaoDuna(x) + 8 + hashT(i, 52) * (TH - chaoDuna(x) - 8); R(x, y, 8, 1.5, '#f2c08e'); }
  const xr = lerp(-70, TW * 0.62, suave(clamp(k / 0.96)));
  for (let x = -60; x < xr - 50; x += 7) R(x, chaoDuna(x) + 1, 4, 2, '#b4683f');   // trilha do próprio rover
  for (let i = 0; i < 12; i++) {   // poeira levantando atrás
    const q = (t * 2 + i / 12) % 1, x = xr - 60 - q * 50;
    tx.globalAlpha = (1 - q) * 0.6 * (k < 0.96 ? 1 : 0); R(x, chaoDuna(x) - 6 - q * 16, 4 + q * 6, 3 + q * 4, '#f2c08e');
  }
  tx.globalAlpha = 1;
  const ang = Math.atan2(chaoDuna(xr + 20) - chaoDuna(xr - 20), 40);
  const ro = roverT(xr, chaoDuna(xr), t, { ang, anda: k < 0.96, s: 1.5 });
  // feixe do lidar varrendo o chão à frente
  const alvo = xr + 40 + Math.sin(t * 2.5) * 50;
  tx.globalAlpha = 0.28; tx.fillStyle = '#3fd0c9'; tx.beginPath(); tx.moveTo(ro.lidar.x, ro.lidar.y);
  tx.lineTo(alvo - 14, chaoDuna(alvo - 14)); tx.lineTo(alvo + 14, chaoDuna(alvo + 14)); tx.fill(); tx.globalAlpha = 1;
  R(alvo - 14, chaoDuna(alvo) - 1, 28, 2, '#bff8ff');
  return () => {
    texto('ROVER MAPEANDO AS DUNAS', W / 2, 280, 34, COR.agua, { maxW: W - 140 });
    ret(200, 330, W - 400, 22, '#1b1530'); ret(204, 334, (W - 408) * clamp(k * 1.05), 14, COR.agua);
    texto(`${Math.round(clamp(k * 1.05) * 100)}%`, W / 2, 380, 30, '#ffffff');
  };
}

// ---- 6. RESULTADO b: câmera do rover olhando para baixo — a trilha dele para, e cruzando a frente uma trilha
// LARGA, com sulcos em V, que não é nossa. O scanner trava nela, a imagem dá "glitch", algo pisca ao longe.
function areiaDeCima(oy) {
  for (let y = 0; y < TH; y += 4) for (let x = 0; x < TW; x += 4) {
    const wy = y - oy, o = Math.sin(x * 0.045 + Math.sin(wy * 0.02) * 2.2 + wy * 0.09);
    R(x, y, 4, 4, o > 0.8 ? '#e6aa76' : o < -0.7 ? '#cf8c58' : '#d99a64');
  }
}
function tomadaMarcas(t, k) {
  TREMOR = 0;
  const oy = suave(clamp(k / 0.35)) * 50;
  areiaDeCima(oy);
  // trilha do nosso rover (estreita) vindo de baixo e parando
  const para = TH * 0.72 + oy;
  for (const x of [TW * 0.34, TW * 0.66]) for (let y = TH + 10; y > para; y -= 8) { R(x - 5, y, 10, 4, '#b4683f'); R(x - 5, y, 10, 1, '#f2c08e'); }
  // trilha desconhecida: duas esteiras largas com V, na diagonal
  const A = { x: -40, y: TH * 0.66 + oy }, B = { x: TW + 40, y: TH * 0.12 + oy };
  const dl = Math.hypot(B.x - A.x, B.y - A.y), u = { x: (B.x - A.x) / dl, y: (B.y - A.y) / dl }, n = { x: -u.y, y: u.x };
  for (const lado of [-1, 1]) {
    for (let sd = 0; sd < dl; sd += 3) { const c = { x: A.x + u.x * sd + n.x * lado * 34, y: A.y + u.y * sd + n.y * lado * 34 }; R(c.x - 13 * Math.abs(n.x) - 2, c.y - 13 * Math.abs(n.y) - 2, 26 * Math.abs(n.x) + 4, 26 * Math.abs(n.y) + 4, '#9a5434'); }
    for (let sd = 0; sd < dl; sd += 10) {
      const c = { x: A.x + u.x * sd + n.x * lado * 34, y: A.y + u.y * sd + n.y * lado * 34 };
      for (const j of [-1, 1]) seg({ x: c.x + n.x * j * 11 - u.x * 6, y: c.y + n.y * j * 11 - u.y * 6 }, c, 3, '#4a2014');
    }
  }
  // scanner: linha varrendo e depois a mira travada no meio da trilha
  if (k > 0.28 && k < 0.5) { const y = lerp(0, TH, (k - 0.28) / 0.22); tx.globalAlpha = 0.6; R(0, y, TW, 2, '#3fd0c9'); tx.globalAlpha = 0.12; R(0, y - 30, TW, 30, '#3fd0c9'); tx.globalAlpha = 1; }
  const M = { x: A.x + u.x * dl * 0.5, y: A.y + u.y * dl * 0.5 };
  if (k > 0.48 && Math.floor(t * 4) % 4) {
    const s = 60 - saida(clamp((k - 0.48) / 0.12)) * 18;
    tx.strokeStyle = '#ff4d4d'; tx.lineWidth = 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      tx.beginPath(); tx.moveTo(M.x + sx * s, M.y + sy * (s - 12)); tx.lineTo(M.x + sx * s, M.y + sy * s); tx.lineTo(M.x + sx * (s - 12), M.y + sy * s); tx.stroke();
    }
  }
  // ao longe (onde a trilha some): uma luz piscando
  if (k > 0.72 && Math.floor(t * 2.5) % 2) { tx.globalCompositeOperation = 'lighter'; const g = tx.createRadialGradient(TW * 0.86, 30 + oy * 0.2, 0, TW * 0.86, 30 + oy * 0.2, 16); g.addColorStop(0, 'rgba(255,240,200,0.9)'); g.addColorStop(1, 'rgba(255,240,200,0)'); tx.fillStyle = g; tx.fillRect(TW * 0.86 - 16, 14 + oy * 0.2, 32, 32); tx.globalCompositeOperation = 'source-over'; }
  // cara de câmera: linhas, cantos, vinheta escura
  for (let y = 0; y < TH; y += 3) { tx.globalAlpha = 0.1; R(0, y, TW, 1, '#000'); }
  tx.globalAlpha = 0.35; R(0, 0, TW, 18, '#000'); R(0, TH - 18, TW, 18, '#000'); tx.globalAlpha = 1;
  // glitch: faixas deslocadas
  const gl = (k > 0.62 && k < 0.68) || (k > 0.86 && hashT(Math.floor(t * 12), 7) < 0.5);
  if (gl) for (let i = 0; i < 6; i++) { const y = Math.floor(hashT(i, Math.floor(t * 20)) * TH), h = 4 + hashT(i, 3) * 18; tx.drawImage(tcv, 0, y, TW, h, (hashT(i, Math.floor(t * 20) + 1) - 0.5) * 30, y, TW, h); }
  return () => {
    texto(`● CAM ROVER-01   ${String(Math.floor(t)).padStart(3, '0')}`, 90, 120, 24, COR.alerta, { alinhar: 'left', contorno: false });
    if (k > 0.5) {
      texto('PNEU DESCONHECIDO', W / 2, 300, 46, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff');
      texto('NÃO É DO NOSSO ROVER', W / 2, 360, 28, '#ffffff');
    }
    if (k > 0.6) texto('LARGURA: 2X A NOSSA', M.x * TE, (M.y + 72) * TE, 22, COR.areia);
  };
}

// ---- 7. RESULTADO c: a colônia em volta do telão com o mapa novo — chegam, olham, apontam, "?" na cabeça
function tomadaCuriosos(t, k) {
  TREMOR = 0;
  const chao = sala(t, { janela: false });
  tx.globalAlpha = 0.4; R(0, 0, TW, TH, '#0a0818'); tx.globalAlpha = 1;   // luz baixa, o telão ilumina
  const sx = 34, sy = 40, sw = TW - 68, sh = 150;
  R(sx - 6, sy - 6, sw + 12, sh + 12, '#1b1530');
  tx.save(); tx.beginPath(); tx.rect(sx, sy, sw, sh); tx.clip();
  for (let y = sy; y < sy + sh; y += 3) for (let x = sx; x < sx + sw; x += 3) { const o = Math.sin(x * 0.08 + y * 0.18 + Math.sin(y * 0.05) * 2); R(x, y, 3, 3, o > 0.5 ? '#e3a571' : o < -0.5 ? '#c87b4d' : '#d8955f'); }
  const zz = 1 + k * 0.5, mc = { x: sx + sw * 0.5, y: sy + sh * 0.5 };   // o telão dá zoom na trilha
  const P = (x, y) => ({ x: mc.x + (x - mc.x) * zz, y: mc.y + (y - mc.y) * zz });
  for (let i = 0; i < 26; i++) { const a = P(sx + 20 + (i % 13) * 13, sy + sh - 20 - Math.floor(i / 13) * 40); R(a.x, a.y, 4, 2, '#3fd0c9'); }
  const A = P(sx - 10, sy + sh * 0.85), B = P(sx + sw + 10, sy + sh * 0.1);
  for (const lado of [-1, 1]) for (let q = 0; q <= 1; q += 0.025) { const x = lerp(A.x, B.x, q), y = lerp(A.y, B.y, q) + lado * 6 * zz; R(x, y, 3, 3, '#e04f5f'); }
  tx.restore();
  for (let y = sy; y < sy + sh; y += 3) { tx.globalAlpha = 0.12; R(sx, y, sw, 1, '#000'); } tx.globalAlpha = 1;
  if (k > 0.7 && Math.floor(t * 4) % 2) { tx.strokeStyle = '#ff4d4d'; tx.lineWidth = 3; tx.strokeRect(sx - 3, sy - 3, sw + 6, sh + 6); }
  // brilho do telão no chão
  tx.globalCompositeOperation = 'lighter';
  const g = tx.createLinearGradient(0, sy + sh, 0, chao + 80);
  g.addColorStop(0, 'rgba(255,190,140,0.22)'); g.addColorStop(1, 'rgba(255,190,140,0)');
  tx.fillStyle = g; tx.fillRect(sx, sy + sh, sw, chao + 80 - sy - sh); tx.globalCompositeOperation = 'source-over';
  // quatro colonos: dois já olhando, dois chegando
  const E = 3.6, base = chao + 30, rs = [];
  const pos = [TW * 0.18, TW * 0.4, TW * 0.6, TW * 0.82];
  for (let i = 0; i < 4; i++) {
    const c = colonoQualquer(i + 6), vem = i === 0 || i === 3, q = vem ? clamp(k / 0.3) : 1;
    const x = vem ? lerp(i === 0 ? -30 : TW + 30, pos[i], suave(q)) : pos[i];
    const dir = x < TW / 2 ? 1 : -1;
    const aponta = i === 1 && k > 0.35;
    rs.push(ator(c.pal, { x, chao: base, dir, anda: q < 1 ? t * 12 : null, cabeca: -3, susto: k > 0.72 && k < 0.82,
      maoF: aponta ? { x: x + 30, y: sy + sh * 0.7 } : (i === 2 && k > 0.5 ? { x: x - 4, y: base - 88 } : null) }, t, E));
  }
  return () => {
    rs.forEach((r, i) => bolha('?', r.cab.x + 4, r.cab.y - 10, k - 0.3 - i * 0.1));
    texto('DUNAS DO NORTE · TRILHA DESCONHECIDA', W / 2, (sy + sh + 22) * TE, 20, COR.areia, { maxW: W - 120 });
  };
}

// ---- 8. FUNDAÇÃO da próxima obra (corte de lado): escavadeira abre a vala → colonos armam a malha → caminhão concreta
function tomadaFundacao(t, k) {
  TREMOR = k < 0.38 ? 0.5 : 0;
  ceuT();
  dunasLonge(t, 0.44);
  const chao = TH * 0.58;
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let y = chao + 30; y < TH; y += 34) R(0, y, TW, 2, '#8f4129');   // camadas do solo
  const kd = clamp(k / 0.38), km = clamp((k - 0.38) / 0.24), kc = clamp((k - 0.62) / 0.33);
  const px0 = TW * 0.28, px1 = TW * 0.7, fundo = 50 * saida(kd), larg = (px1 - px0) * (0.35 + 0.65 * saida(kd)), cx = (px0 + px1) / 2;
  const a0 = cx - larg / 2, a1 = cx + larg / 2;
  R(a0, chao, larg, fundo, '#3a1a10'); R(a0, chao, 3, fundo, '#5a2a18'); R(a1 - 3, chao, 3, fundo, '#5a2a18');
  // monte de terra (cresce com a escavação)
  tx.fillStyle = '#8f4129'; tx.beginPath(); tx.moveTo(TW * 0.74, chao); tx.lineTo(TW * 0.8, chao - 30 * kd); tx.lineTo(TW * 0.88, chao); tx.fill();
  // fôrmas + malha de aço
  if (km > 0) {
    R(a0 - 2, chao - 8, 4, fundo + 8, '#c99a1f'); R(a1 - 2, chao - 8, 4, fundo + 8, '#c99a1f');
    const n = Math.floor(km * 14);
    for (let i = 0; i < Math.min(n, 9); i++) R(a0 + 6 + i * (larg - 12) / 8, chao + 8, 2, fundo - 12, '#e2603b');
    for (let j = 0; j < Math.max(0, n - 9); j++) R(a0 + 4, chao + 12 + j * 9, larg - 8, 2, '#e2603b');
  }
  // concreto subindo
  if (kc > 0) {
    const nivel = fundo * saida(kc);
    R(a0 + 2, chao + fundo - nivel, larg - 4, nivel, '#9aa0b5');
    R(a0 + 2, chao + fundo - nivel, larg - 4, 2, '#c9ced9');
    for (let i = 0; i < 5; i++) R(a0 + 8 + hashT(i, 61) * (larg - 20), chao + fundo - nivel + 3, 6, 1, '#b9bdcc');
  }
  // escavadeira à direita: esteira, cabine e braço com IK (cava → levanta → despeja no monte)
  const ex = TW * 0.9, sai = clamp((k - 0.4) / 0.15);
  const exx = ex + sai * 60;
  R(exx - 24, chao - 12, 48, 12, '#2a2140'); for (let i = 0; i < 6; i++) R(exx - 22 + i * 8, chao - 10, 4, 8, '#4a4466');
  R(exx - 20, chao - 36, 36, 24, '#ffc83d'); R(exx - 2, chao - 34, 14, 12, '#8fe6ff'); R(exx - 20, chao - 38, 36, 3, '#e0a920');
  const ombro = { x: exx - 18, y: chao - 30 };
  let alvo;
  if (kd < 1) {
    const c = (t * 0.55) % 1;
    const dentro = { x: lerp(a1 - 14, a0 + 20, ((t * 0.55) / 1 | 0) % 3 / 2), y: chao + fundo - 6 };
    const alto = { x: ombro.x - 40, y: chao - 70 }, monte = { x: TW * 0.8, y: chao - 36 * kd - 10 };
    alvo = c < 0.35 ? { x: lerp(alto.x, dentro.x, c / 0.35), y: lerp(alto.y, dentro.y, c / 0.35) }
      : c < 0.6 ? { x: lerp(dentro.x, alto.x, (c - 0.35) / 0.25), y: lerp(dentro.y, alto.y, (c - 0.35) / 0.25) }
      : { x: lerp(alto.x, monte.x, (c - 0.6) / 0.4), y: lerp(alto.y, monte.y, (c - 0.6) / 0.4) };
    if (c > 0.85) for (let i = 0; i < 4; i++) R(monte.x - 4 + i * 3, monte.y + 6 + ((t * 30 + i * 5) % 14), 3, 3, '#8f4129');
  } else alvo = { x: ombro.x - 30, y: chao - 14 };
  const j = ik(ombro, alvo, 44, 40, 1);
  seg(ombro, j.meio, 6, '#ffc83d'); seg(j.meio, j.fim, 5, '#e0a920');
  R(j.fim.x - 7, j.fim.y - 3, 14, 10, '#6b6f86'); R(j.fim.x - 7, j.fim.y + 6, 14, 2, '#c9ced9');
  // caminhão betoneira chegando pela esquerda, balão girando e bica despejando
  if (k > 0.55) {
    const bx = lerp(-110, a0 - 74, suave(clamp((k - 0.55) / 0.08)));
    R(bx, chao - 30, 92, 18, '#6b6f86');
    for (const wx of [bx + 12, bx + 70, bx + 84]) { R(wx - 7, chao - 14, 14, 14, '#2a2140'); R(wx - 3, chao - 10, 6, 6, '#9aa0b5'); }
    R(bx, chao - 56, 24, 26, '#e2603b'); R(bx + 4, chao - 52, 14, 10, '#8fe6ff');
    tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.ellipse(bx + 58, chao - 46, 32, 17, -0.15, 0, Math.PI * 2); tx.fill();
    for (let i = 0; i < 4; i++) { const q = ((t * 0.8 + i / 4) % 1); R(bx + 30 + q * 56, chao - 60 + Math.sin(q * Math.PI) * 4, 3, 28 * Math.sin(q * Math.PI) + 2, '#e2603b'); }
    const bica = { x: bx + 92, y: chao - 34 }, ponta = { x: a0 + 24, y: chao - 6 };
    seg(bica, ponta, 4, '#9aa0b5');
    if (kc > 0 && kc < 1) for (let i = 0; i < 8; i++) { const q = (t * 3 + i / 8) % 1; R(ponta.x - 2 + Math.sin(i) * 2, ponta.y + q * (fundo - fundo * saida(kc) + 6), 4, 4, '#b9bdcc'); }
  }
  // colonos: sinaleiro (escavação), dois armando a malha dentro da vala, um nivelando o concreto
  const E = 3;
  const c0 = colonoQualquer(0), c1 = colonoQualquer(1), c2 = colonoQualquer(2);
  if (k < 0.38) {
    const a = Math.sin(t * 5);
    ator(c0.pal, { x: TW * 0.16, chao, dir: 1, maoF: { x: TW * 0.16 + 8 + a * 6, y: chao - 92 }, maoT: { x: TW * 0.16 - 12, y: chao - 60 } }, t, E);
  } else if (k < 0.64) {
    const rr = ator(c1.pal, { x: a0 + larg * 0.3, chao: chao + fundo, dir: 1, agacha: 0.7, maoF: { x: a0 + larg * 0.3 + 16 + Math.sin(t * 6) * 4, y: chao + fundo - 26 } }, t, E);
    ator(c2.pal, { x: a0 + larg * 0.72, chao: chao + fundo, dir: -1, agacha: 0.5, maoF: { x: a0 + larg * 0.6, y: chao + 14 }, maoT: { x: a0 + larg * 0.62, y: chao + 16 } }, t, E);
    void rr;
    // um terceiro desce com feixe de vergalhão no ombro
    const q = clamp((k - 0.38) / 0.24), x = lerp(-20, a0 - 10, q);
    const rv = ator(c0.pal, { x, chao, dir: 1, anda: q < 1 ? t * 12 : null, maoF: { x: x + 8, y: chao - 70 }, maoT: { x: x - 4, y: chao - 70 } }, t, E);
    seg({ x: rv.cab.x - 30, y: rv.cab.y + 18 }, { x: rv.cab.x + 30, y: rv.cab.y + 18 }, 2.5, '#e2603b');
  } else {
    const x = a0 + larg * (0.55 + Math.sin(t * 2) * 0.12), nivelY = chao + fundo - fundo * saida(kc);
    const rr = ator(c1.pal, { x: Math.min(x, a1 - 16), chao: Math.max(chao, nivelY), dir: -1, maoF: { x: x - 24, y: Math.max(chao, nivelY) - 8 }, maoT: { x: x - 10, y: Math.max(chao, nivelY) - 50 } }, t, E);
    seg(rr.maoT, { x: x - 30, y: Math.max(chao, nivelY) - 2 }, 2, '#6b4a2e'); R(x - 40, Math.max(chao, nivelY) - 3, 16, 3, '#9aa0b5');
  }
  const etapa = k < 0.38 ? 'ESCAVAÇÃO' : k < 0.62 ? 'MALHA DE AÇO' : k < 0.96 ? 'CONCRETAGEM' : 'FUNDAÇÃO PRONTA!';
  const obra = (FUND && FUND.c.obra_nome) || 'PRÓXIMA OBRA';
  const pct = Math.round(lerp(0, ((FUND && FUND.c.progresso) || [0, 0.15])[1] * 100, k));
  return () => {
    texto(obra.toUpperCase(), W / 2, 270, 40, COR.agua, { maxW: W - 120 });
    texto(etapa, W / 2, 336, 34, k >= 0.96 ? COR.ok : COR.ouro);
    ret(200, 380, W - 400, 22, '#1b1530'); ret(204, 384, (W - 408) * k, 14, k >= 0.96 ? COR.ok : COR.marte);
    texto(`${pct}%`, W / 2, 432, 30, '#ffffff');
  };
}

// ---- CORREIO DA COLÔNIA: estúdio da rádio. O comentário aparece no telão (rede, @autor, texto); enquanto o
// narrador lê, Vega e Lia olham o telão curiosos; quando um deles responde, ele fala animado (pula, gesticula,
// notinhas e corações saindo) e o outro ri junto. No fim da resposta, chuva de confete.
const COR_REDE = { youtube: ['#ff3d3d', 'YOUTUBE'], instagram: ['#e1306c', 'INSTAGRAM'], tiktok: ['#25f4ee', 'TIKTOK'] };
function tomadaCorreio(t, k, cena) {
  TREMOR = 0;
  const atual = (typeof cenaEm === 'function' && cenaEm(t)) || cena;
  const c = (atual && atual.correio) || cena.correio || {};
  const resposta = c.fase === 'resposta';
  const kc = atual ? clamp((t - atual.inicio) / Math.max(0.5, atual.fim - atual.inicio)) : k;
  const chao = sala(t, { janela: false });
  tx.globalAlpha = 0.25; R(0, 0, TW, TH, '#1a0f2e'); tx.globalAlpha = 1;
  // placa NO AR piscando
  const noAr = Math.floor(t * 2) % 2 === 0;
  R(TW / 2 - 34, 12, 68, 16, '#1b1530'); R(TW / 2 - 32, 14, 64, 12, noAr ? '#e04f5f' : '#7a2a2a');
  // telão do comentário
  const [corRede] = COR_REDE[c.rede] || ['#9b59b6'];
  const sx = 16, sy = 36, sw = TW - 32, sh = 150;
  R(sx - 5, sy - 5, sw + 10, sh + 10, '#1b1530'); R(sx, sy, sw, sh, '#f3eefe'); R(sx, sy, sw, 6, corRede);
  const entra = saida(clamp(kc / 0.2));
  if (!resposta) { tx.globalAlpha = 1 - entra; R(sx, sy + 6, sw, sh - 6, '#f3eefe'); tx.globalAlpha = 1; }
  // mesa da rádio (tampo na altura da cintura; a frente cobre as pernas depois)
  const tampo = Math.round(TH * 0.63), mesa = tampo + 30;   // mesa = onde ficam os pés (escondidos)
  // Vega (esquerda) e Lia (direita) atrás da mesa
  const E = 5, quem = c.quem;
  const pose = (id, x, dir) => {
    const fala = resposta && quem === id, ri = resposta && quem !== id && Math.sin(t * 3) > 0.2;
    const a = Math.sin(t * 9), pul = fala ? Math.abs(Math.sin(t * 7)) * 10 : ri ? Math.abs(Math.sin(t * 11)) * 4 : 0;
    // de frente para a câmera (dono 17/12): quem fala gesticula com uma mão e apoia a outra na mesa; quem ouve ri
    const P = { x, chao: mesa + 2, pulo: pul, alegre: resposta || kc > 0.7, fala, cabeca: resposta ? 0 : -2,
      maoE: fala ? { x: x - 30 - a * 6, y: tampo - 64 - a * 14 } : (ri ? { x: x - 14, y: tampo - 30 } : { x: x - 18, y: tampo - 2 }),
      maoD: { x: x + 18, y: tampo - 2 } };
    void dir;
    return { r: atorFrente(FUNDADOR_PAL[id], P, t, E), fala };
  };
  const v = pose('vega', TW * 0.26, 1), l = pose('lia', TW * 0.74, -1);
  R(8, tampo, TW - 16, 6, '#8a5a30'); R(8, tampo + 6, TW - 16, TH - tampo, '#5a3a20');   // tampo + frente da mesa (cobre as pernas)
  for (let x = 30; x < TW - 30; x += 54) R(x, tampo + 16, 30, 3, '#6b4a2e');
  for (const [mx, d] of [[TW * 0.26 + 26, -1], [TW * 0.74 + 26, -1]]) {   // microfones na mesa, virados para cada um
    R(mx - 1, tampo - 22, 3, 22, '#4a4466'); R(mx - 6 + d * 2, tampo - 34, 12, 13, '#2a2140'); R(mx - 5 + d * 2, tampo - 33, 10, 4, '#6b6f86');
  }
  if (Math.floor(t * 2) % 2) R(TW / 2 - 3, tampo + 26, 6, 6, '#e04f5f');   // luz de gravação
  // notinhas e corações saindo de quem fala
  const falante = v.fala ? v.r : l.fala ? l.r : null;
  if (falante) for (let i = 0; i < 6; i++) {
    const q = (t * 0.7 + i / 6) % 1, x = falante.cab.x + Math.sin(i * 2.3 + t * 2) * 18, y = falante.cab.y - 6 - q * 70;
    tx.globalAlpha = 1 - q;
    if (i % 2) { R(x, y, 3, 3, '#ff8fa3'); R(x + 3, y, 3, 3, '#ff8fa3'); R(x - 1, y + 2, 9, 3, '#ff8fa3'); R(x + 1, y + 5, 5, 2, '#ff8fa3'); }
    else { R(x, y, 2, 8, '#ffd84a'); R(x - 3, y + 6, 5, 4, '#ffd84a'); }
  }
  tx.globalAlpha = 1;
  // confete no fim da resposta
  if (resposta && kc > 0.72) for (let i = 0; i < 36; i++) {
    const q = clamp((kc - 0.72) / 0.28), x = hashT(i, 81) * TW, y = -10 + q * (TH * 0.8) * (0.6 + hashT(i, 82) * 0.6);
    R(x + Math.sin(t * 6 + i) * 6, y, 3, 2, ['#ffd84a', '#3fd0c9', '#e04f5f', '#4ed37a', '#9b59b6'][i % 5]);
  }
  return () => {
    // título e telão em pixels da tela (texto nítido)
    texto('CORREIO DA COLÔNIA', W / 2, 78, 26, noAr ? '#ffffff' : COR.areia, { contorno: false });
    const [cor, nomeRede] = COR_REDE[c.rede] || ['#9b59b6', ''];
    const x0 = sx * TE + 26, y0 = sy * TE + 52;
    ctx.save(); ctx.globalAlpha = resposta ? 1 : entra;
    texto(nomeRede, x0, y0, 26, cor, { alinhar: 'left', contorno: false });
    texto(`@${c.autor || ''}`, x0, y0 + 50, 40, '#1b1530', { alinhar: 'left', contorno: false, maxW: sw * TE - 60 });
    // texto do comentário quebrado em linhas
    ctx.font = `32px ${FONTE}`;
    const maxW = sw * TE - 60, palavras = String(c.texto || '').split(/\s+/), linhas = [];
    let lin = '';
    for (const p of palavras) { const tenta = lin ? `${lin} ${p}` : p; if (ctx.measureText(tenta).width > maxW && lin) { linhas.push(lin); lin = p; } else lin = tenta; }
    if (lin) linhas.push(lin);
    linhas.slice(0, 6).forEach((l, i) => texto(l, x0, y0 + 112 + i * 48, 32, '#3a2f63', { alinhar: 'left', contorno: false, maxW }));
    ctx.restore();
    etiquetaT('Vega', v.r.cab, E)(); etiquetaT('Lia', l.r.cab, E)();
  };
}

// ------------------------------------------------------------------ TOMADAS EXCLUSIVAS DOS CORTES (Instagram/TikTok)
// Só entram quando EP.curto existe: o vídeo curto não recicla o episódio do YouTube. Cortes de 1,5–3 s, câmera
// colada no assunto: o rosto do herói no alarme, a máquina soltando faísca, o herói correndo pelo corredor,
// a broca da obra furando o chão e os novos colonos chegando pela crista da duna contra o sol.

// 1. close no ROSTO do herói: luz vermelha girando, olho que corre de um lado para o outro e arregala, gota de suor
function curtoRosto(t, k, cena) {
  const h = heroiDaTomada(), pal = h.pal, fim = cena && cena.tipo === 'youtube', feliz = fim && EP.curto === 'instagram';
  R(0, 0, TW, TH, '#120c1c');
  const susto = !feliz && k > 0.35;
  TREMOR = susto ? 0.5 : 0.15;
  // cabeça gigante (ocupa a tela): pele, cabelo/chapéu, orelha, sombra do lado
  const x0 = 38, x1 = TW - 38, y0 = 110, y1 = 430;
  R(x0, y0, x1 - x0, y1 - y0, pal.pele);
  R(x0, y0, 22, y1 - y0, escurece(pal.pele, 0.82));
  R(x0, y0 - 18, x1 - x0, 64, pal.cabelo); R(x0 - 8, y0 + 30, 20, 110, pal.cabelo);
  if (pal.chapeu) R(x0 - 14, y0 + 34, x1 - x0 + 28, 14, escurece(pal.cabelo, 0.8));
  R(x1 - 10, y0 + 120, 18, 44, escurece(pal.pele, 0.85));
  // olhos: correm (procurando o alarme) e depois arregalam
  const olha = susto ? 0 : Math.sign(Math.sin(t * 5)) * 7, arregala = susto ? 1 : 0;
  for (const ox of [TW * 0.36, TW * 0.64]) {
    const w = 34 + arregala * 6, hh = 24 + arregala * 14;
    R(ox - w / 2, 230 - hh / 2, w, hh, '#ffffff');
    R(ox - 7 + olha, 230 - 7, 14, 14, '#1b1530'); R(ox - 3 + olha, 230 - 5, 4, 4, '#ffffff');
    R(ox - w / 2 - 2, 230 - hh / 2 - 16 - arregala * 10, w + 4, 6, escurece(pal.cabelo, 0.9));   // sobrancelha sobe
  }
  // boca: reta → "O" de susto
  if (feliz) { R(TW / 2 - 30, 346, 60, 8, '#1b1530'); R(TW / 2 - 36, 338, 8, 8, '#1b1530'); R(TW / 2 + 28, 338, 8, 8, '#1b1530'); }
  else if (susto) { R(TW / 2 - 13, 340, 26, 30, '#1b1530'); R(TW / 2 - 9, 360, 18, 8, '#7a2a2a'); }
  else R(TW / 2 - 20, 352, 40, 5, '#1b1530');
  // gota de suor escorrendo
  if (!feliz && k > 0.45) { const q = ((k - 0.45) * 2.2) % 1; R(x1 - 46, 170 + q * 120, 8, 12, '#bff8ff'); R(x1 - 44, 166 + q * 120, 4, 4, '#bff8ff'); }
  // luz de alarme girando por cima (ou a luz fria do "e agora?" no fim)
  tx.globalCompositeOperation = 'lighter';
  const ang = t * 4, cx = TW / 2 + Math.cos(ang) * 160, g = tx.createRadialGradient(cx, 160, 10, cx, 160, 260);
  g.addColorStop(0, fim ? 'rgba(120,180,255,0.35)' : 'rgba(255,50,50,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  tx.globalCompositeOperation = 'source-over';
  tx.globalAlpha = 0.3; R(0, 0, TW, 60, '#000'); R(0, TH - 50, TW, 50, '#000'); tx.globalAlpha = 1;
  return () => {
    texto(h.nome.toUpperCase(), W / 2, 230, 64, '#ffffff', { maxW: W - 120 });
    if (feliz) {   // botão de play do YouTube desenhado (sem logo): retângulo vermelho com triângulo branco
      const s = 1 + Math.sin(t * 6) * 0.05, bw = 260 * s, bh = 180 * s, py = 1600, bx = W / 2 - bw / 2, by = py - bh / 2;
      ret(bx, by, bw, bh, '#ff3b3b'); ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.moveTo(W / 2 - 40 * s, py - 50 * s); ctx.lineTo(W / 2 + 55 * s, py); ctx.lineTo(W / 2 - 40 * s, py + 50 * s); ctx.fill();
    } else if (fim) { if (Math.floor(t * 2) % 2) texto('?', W / 2 + 330, 560, 200, COR.ouro); }
    else if (susto && Math.floor(t * 4) % 2) texto('!', W / 2 + 330, 520, 160, COR.alerta);
  };
}

// 2. MACRO na máquina do problema: faíscas estourando, fumaça, luz piscando, câmera passando devagar
function curtoFaisca(t, k) {
  const cat = (EP.problema || {}).categoria, L = leitura();
  R(0, 0, TW, TH, '#0e0a18');
  const esc = 7.2, cx = TW / 2 + lerp(30, -30, k), base = TH * 0.86;
  objeto(cat, cx, base, esc, t, 0);
  const pf = { x: cx + 6 * esc, y: base - 26 * esc };   // de onde sai a faísca
  const fase = (t * 1.3) % 1, estouro = fase < 0.22;
  TREMOR = estouro ? 1.2 : 0.2;
  if (estouro) {
    tx.globalCompositeOperation = 'lighter';
    const g = tx.createRadialGradient(pf.x, pf.y, 0, pf.x, pf.y, 90);
    g.addColorStop(0, 'rgba(255,240,190,0.9)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    tx.fillStyle = g; tx.fillRect(pf.x - 90, pf.y - 90, 180, 180);
    tx.globalCompositeOperation = 'source-over';
    const f = Math.floor(t * 1.3);
    for (let i = 0; i < 26; i++) {
      const a = hashT(i, f) * Math.PI * 2, v = 30 + hashT(i + 9, f) * 90, q = fase / 0.22;
      R(pf.x + Math.cos(a) * v * q, pf.y + Math.sin(a) * v * q + 40 * q * q, 3, 3, i % 3 ? COR.ouro : '#ffffff');
    }
  }
  for (let i = 0; i < 7; i++) {   // fumaça subindo
    const q = (t * 0.35 + i / 7) % 1;
    tx.globalAlpha = (1 - q) * 0.45; tx.fillStyle = '#4a4466';
    tx.beginPath(); tx.arc(pf.x + Math.sin(t + i * 2) * 14, pf.y - q * 200, 10 + q * 30, 0, 7); tx.fill();
  }
  tx.globalAlpha = 0.12 + (Math.floor(t * 6) % 2) * 0.12; R(0, 0, TW, TH, '#ff2020'); tx.globalAlpha = 1;
  return () => { if (Math.floor(t * 3) % 3) texto(L.ruim, W / 2, 330, 44, COR.alerta, { maxW: W - 100 }); };
}

// 3. o herói CORRENDO pelo corredor da base: paredes passando rápido, lâmpadas vermelhas, riscos de velocidade
function curtoCorredor(t, k) {
  const h = heroiDaTomada(), chao = TH * 0.66, vel = 260, off = t * vel;
  R(0, 0, TW, chao, '#2b2f45');
  for (let x = -((off) % 60); x < TW; x += 60) {   // chapas e portas passando
    R(x, 40, 3, chao - 40, '#1f2234');
    if (Math.floor((x + off) / 60) % 3 === 0) { R(x + 14, chao - 150, 34, 150, '#1b1530'); R(x + 18, chao - 146, 26, 142, '#3a2f63'); R(x + 38, chao - 80, 4, 8, COR.ouro); }
  }
  for (let x = -((off * 0.5) % 120); x < TW; x += 120) {   // lâmpadas de alarme no teto
    const on = Math.floor(t * 6) % 2;
    R(x + 50, 30, 20, 10, on ? '#ff4d4d' : '#7a2a2a');
    if (on) { tx.globalAlpha = 0.25; tx.fillStyle = '#ff3030'; tx.beginPath(); tx.moveTo(x + 50, 40); tx.lineTo(x + 70, 40); tx.lineTo(x + 120, chao); tx.lineTo(x, chao); tx.fill(); tx.globalAlpha = 1; }
  }
  R(0, chao, TW, TH - chao, '#1d2031');
  for (let x = -((off * 1.4) % 40); x < TW; x += 40) R(x, chao + 6, 22, 3, '#2c3047');
  // riscos de velocidade
  for (let i = 0; i < 14; i++) { const y = 60 + hashT(i, 3) * (TH - 100), x = TW - ((t * 900 + hashT(i, 4) * TW) % (TW + 80)); tx.globalAlpha = 0.35; R(x, y, 40 + hashT(i, 5) * 50, 2, '#ffffff'); }
  tx.globalAlpha = 1;
  TREMOR = 0.7;
  const r = ator(h.pal, { x: TW * 0.42, chao, dir: 1, anda: t * 24, susto: true, cabeca: -2 }, t, 5.4);
  return etiquetaT(h.nome, r.cab, 5.4);
}

// 4. a BROCA da obra: torre de perfuração, broca girando e descendo pelo regolito até o gelo, pedras voando
function curtoBroca(t, k, cena) {
  const o = EP.mundo.obras.find((x) => x.slug === EP.missao_obra) || {}, [p0, p1] = (cena && cena.progresso) || [0, 1];
  const g = tx.createLinearGradient(0, 0, 0, TH * 0.42);
  g.addColorStop(0, '#d98a5c'); g.addColorStop(1, '#f2b98a'); tx.fillStyle = g; tx.fillRect(0, 0, TW, TH * 0.42);
  const sup = TH * 0.42;
  R(0, sup, TW, 70, '#a24c30'); R(0, sup + 70, TW, 90, '#8f4129'); R(0, sup + 160, TW, TH - sup - 160, '#9fd8e8');   // regolito → rocha → gelo
  for (let i = 0; i < 40; i++) R(hashT(i, 1) * TW, sup + hashT(i, 2) * 160, 5, 3, i % 2 ? '#7a3520' : '#b85a37');
  for (let i = 0; i < 16; i++) R(hashT(i, 3) * TW, sup + 170 + hashT(i, 4) * (TH - sup - 180), 8, 2, '#e8f8ff');
  const fundo = sup + lerp(20, 230, saida(clamp(k / 0.85))), bx = TW / 2;
  R(bx - 22, sup - 150, 6, 150, '#ffc83d'); R(bx + 16, sup - 150, 6, 150, '#ffc83d');   // torre
  for (let y = sup - 140; y < sup; y += 22) { R(bx - 18, y, 36, 3, '#e0a920'); }
  R(bx - 30, sup - 160, 60, 14, '#e2603b'); R(bx - 6, sup - 146, 12, fundo - sup + 146 - 30, '#9aa0b5');   // haste
  R(bx - 26, sup - 6, 52, 10, '#4a4466');
  // broca: espiral girando (listras inclinadas que sobem)
  tx.save(); tx.beginPath(); tx.moveTo(bx - 16, fundo - 40); tx.lineTo(bx + 16, fundo - 40); tx.lineTo(bx, fundo); tx.closePath(); tx.clip();
  R(bx - 16, fundo - 40, 32, 40, '#c9ced9');
  for (let i = -3; i < 6; i++) { const y = fundo - 40 + ((i * 10 + t * 60) % 50); R(bx - 16, y, 32, 4, '#6b6f86'); }
  tx.restore();
  R(bx - 18, fundo - 40, 36, 2, '#1b1530');
  // pedaços voando para fora do buraco (rocha ou gelo, conforme a profundidade)
  const gelo = fundo > sup + 160;
  for (let i = 0; i < 18; i++) {
    const q = (t * 1.8 + i / 18) % 1, lado = i % 2 ? 1 : -1, x = bx + lado * (20 + q * 90 * hashT(i, 7)), y = sup - Math.sin(q * Math.PI) * 70 * hashT(i, 8);
    R(x, y, 4, 4, gelo && i % 3 ? '#e8f8ff' : '#7a3520');
  }
  TREMOR = 0.6;
  const c = colonoQualquer(1), r = ator(c.pal, { x: TW * 0.18, chao: sup, dir: 1, maoF: { x: TW * 0.18 + 22, y: sup - 66 }, maoT: { x: TW * 0.18 + 18, y: sup - 62 } }, t, 3.2);
  ferramentaT('tablet', r.maoF, r.cotF, t, 3.2);
  const p = Math.round(lerp(p0, p1, clamp(k / 0.85)) * 100);
  return () => {
    texto((o.nome || 'OBRA').toUpperCase(), W / 2, 250, 40, '#ffffff', { maxW: W - 100 });
    texto(`${p}%`, W / 2, 380, 120, p >= 100 ? COR.ok : COR.ouro);
    if (gelo && Math.floor(t * 3) % 2) texto('GELO!', W / 2, 1560, 70, '#bff8ff');
  };
}

// 5. CHEGADA: os novos colonos atravessam a crista da duna em silhueta, contra um sol enorme; o nome aparece em cima
function curtoChegada(t, k, cena) {
  const g = tx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, '#3a2342'); g.addColorStop(0.5, '#c4643c'); g.addColorStop(1, '#2a1a30');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  tx.globalCompositeOperation = 'lighter';
  const sol = tx.createRadialGradient(TW / 2, TH * 0.5, 10, TW / 2, TH * 0.5, 200);
  sol.addColorStop(0, 'rgba(255,240,200,1)'); sol.addColorStop(0.25, 'rgba(255,200,140,0.7)'); sol.addColorStop(1, 'rgba(0,0,0,0)');
  tx.fillStyle = sol; tx.fillRect(0, 0, TW, TH);
  tx.globalCompositeOperation = 'source-over';
  const crista = (x) => TH * 0.56 - Math.sin(x * 0.012 + 1) * 18;
  tx.fillStyle = '#1e1226'; tx.beginPath(); tx.moveTo(0, TH);
  for (let x = 0; x <= TW; x += 4) tx.lineTo(x, crista(x)); tx.lineTo(TW, TH); tx.fill();
  const quem = ((cena && cena.focos) || []).map((f) => {
    const [tipo, id] = f.alvo.split(':');
    if (tipo === 'colono') { const c = colonoPorCodigo.get(id); return c ? { nome: c.nome, seed: c.seed, and: false } : null; }
    if (tipo === 'andarilho') { const a = (EP.mundo.andarilhos || []).find((x) => x.handle === f.alvo.slice(10)); return a ? { nome: '@' + (a.nome || a.handle), seed: a.seed, and: true, rede: a.rede } : null; }
    return null;
  }).filter(Boolean).slice(0, 4);
  if (!quem.length) quem.push({ nome: heroiDaTomada().nome, seed: 1, and: false });
  const sil = { pele: '#1b1530', cabelo: '#120c1c', roupa: '#1b1530', calca: '#120c1c', chapeu: false };
  const tags = [];
  quem.forEach((q, i) => {
    const x = lerp(-30 - i * 46, TW * 0.64 - i * 52, saida(clamp(k * 1.1)));
    const r = ator(sil, { x, chao: crista(x) + 2, dir: 1, anda: t * 10 + i }, t, 4);
    if (q.and) R(x - 26, crista(x) - 70, 10, 22, '#1b1530');   // mochila de quem chegou pelos comentários
    tags.push({ q, cab: r.cab, i });
  });
  return () => {
    texto('CHEGOU GENTE NOVA', W / 2, 300, 44, COR.ouro);
    for (const { q, cab, i } of tags) {
      if (k < 0.15 + i * 0.12) continue;
      texto(q.nome, cab.x * TE, (cab.y - 16) * TE, 30, '#ffffff', { maxW: 520 });
      if (q.rede && COR_ORIGEM[q.rede]) ret(cab.x * TE - 8, (cab.y - 8) * TE, 16, 16, COR_ORIGEM[q.rede]);
    }
  };
}

function prepararTomadasCurtas() {
  // cada fala ganha a animação do que ela conta (pedido do dono): ventania → lona rasgando; amarra/fecha → lona presa
  // e persianas; obra chegando a 100% → a obra terminando; tanque enche/ligou → inauguração; chegou → câmara de ar
  const add = (ini, fim, tipo, cena) => { if (fim - ini > 0.8) TOMADAS.push({ ini, fim, tipo, cena }); };
  for (const c of EP.cenas) {
    const a = c.inicio, d = c.fim - a;
    if (c.tipo === 'problema') {
      if (ehVentania()) { add(a, a + d * 0.3, 'cRosto', c); add(a + d * 0.3, c.fim, 'ventania', c); }
      else { add(a, a + d * 0.42, 'cRosto', c); add(a + d * 0.42, c.fim, 'cFaisca', c); }
    } else if (c.tipo === 'solucao') {
      if (ehVentania()) { const f = palavraEm(c, /^fecha/i, a + 1) ?? a + d * 0.6; add(a, f - 0.1, 'amarraLona', c); add(f - 0.1, c.fim, 'persiana', c); }
      else { add(a, a + d * 0.55, 'cCorredor', c); add(a + d * 0.55, c.fim, 'objeto', c); }
    } else if (c.tipo === 'boas_vindas') add(a, c.fim, 'boasVindas', c);
    else if (c.tipo === 'andarilhos') add(a, c.fim, 'cChegada', c);
    else if (c.tipo === 'missao' && (c.tomadas || []).length) for (const [i0, i1, tipo] of trechosDasEtapas(c, true)) add(i0, i1, tipo, c);
    else if (c.tipo === 'missao') add(a, c.fim, c.acao === 'ligar' ? 'inauguracao' : ((c.progresso || [0, 0])[1] >= 1 ? 'obra' : 'cBroca'), c);
    else if (c.tipo === 'youtube') add(a, c.fim, 'cRosto', c);   // fim: TikTok no suspense (?), Instagram sorrindo com o play
  }
}

// ---- TikTok: linguagem de CÂMERA DE SEGURANÇA (diferente do corte do Instagram, mesmo episódio)
function cctvFiltro(t, ver = 0.55) {   // verde-acinzentado, linhas, chiado, vinheta e o carimbo da câmera
  tx.globalCompositeOperation = 'multiply'; tx.globalAlpha = ver; R(0, 0, TW, TH, '#7fae8f'); tx.globalAlpha = 1;
  tx.globalCompositeOperation = 'source-over';
  for (let y = (Math.floor(t * 40) % 3); y < TH; y += 3) { tx.globalAlpha = 0.18; R(0, y, TW, 1, '#000'); }
  const f = Math.floor(t * 20);
  for (let i = 0; i < 90; i++) { tx.globalAlpha = 0.25; R(hashT(i, f) * TW, hashT(i + 5, f) * TH, 1, 1, '#ffffff'); }
  if (hashT(f, 7) > 0.85) { tx.globalAlpha = 0.25; R(0, hashT(f, 8) * TH, TW, 6 + hashT(f, 9) * 10, '#ffffff'); }   // linha de interferência
  tx.globalAlpha = 1;
}
function cctvCarimbo(t, cam) {   // texto da câmera, na resolução cheia
  return () => {
    if (Math.floor(t * 2) % 2) { ret(80, 150, 22, 22, '#ff3b3b'); }
    texto('REC', 120, 172, 30, '#ffffff', { alinhar: 'left', contorno: false });
    texto(cam, W - 80, 172, 26, '#ffffff', { alinhar: 'right', contorno: false });
    const s = Math.floor(t * 30) % 1800, hh = String(3 + Math.floor(s / 600)).padStart(2, '0'), mm = String(Math.floor(s / 30) % 60).padStart(2, '0');
    texto(`SOL ${String(EP.numero).padStart(3, '0')}  ${hh}:${mm}:${String(Math.floor(s % 30 * 2)).padStart(2, '0')}`, 80, 1780, 26, '#ffffff', { alinhar: 'left', contorno: false });
  };
}

// 1. câmera de vigilância na sala da máquina: as luzes da máquina apagam uma a uma, alarme, o herói entra correndo
function ttCCTV(t, k) {
  const chao = sala(t, { vermelho: k > 0.35, janela: false });
  const cat = (EP.problema || {}).categoria, ox = TW * 0.62;
  objeto(cat, ox, chao + 2, 3.4, t, 0);
  for (let i = 0; i < 4; i++) {   // painel de luzinhas ao lado: apagando
    const viva = k < 0.1 + i * 0.07;
    R(TW * 0.12, 120 + i * 26, 18, 14, viva ? '#4ed37a' : (Math.floor(t * 5 + i) % 2 ? COR.alerta : '#3a1a1a'));
  }
  if (k > 0.35) { tx.globalAlpha = 0.2 + 0.12 * Math.sin(t * 12); R(0, 0, TW, TH, '#ff2020'); tx.globalAlpha = 1; }
  let r = null;
  const h = heroiDaTomada();
  if (k > 0.55) { const q = clamp((k - 0.55) / 0.3); r = ator(h.pal, { x: lerp(-30, ox - 70, suave(q)), chao: chao + 2, dir: 1, anda: q < 1 ? t * 20 : null, susto: true, agacha: q >= 1 ? 0.5 : 0 }, t, 4); }
  cctvFiltro(t);
  const carimbo = cctvCarimbo(t, 'CAM 03 · SALA DO AR');
  return () => { carimbo(); if (r) etiquetaT(h.nome, r.cab, 4)(); if (k > 0.35 && k < 0.6 && Math.floor(t * 3) % 2) texto('FALHA DETECTADA', W / 2, 330, 44, COR.alerta); };
}

// 2. câmara de ar: a porta abre com vapor, quem veio dos comentários entra de mochila, o scanner passa e o crachá sai
function ttCracha(t, k, cena) {
  const quem = ((cena && cena.focos) || []).map((f) => {
    const [tipo, id] = f.alvo.split(':');
    if (tipo === 'andarilho') { const a = (EP.mundo.andarilhos || []).find((x) => x.handle === f.alvo.slice(10)); return a && { nome: '@' + (a.nome || a.handle), seed: a.seed, rede: a.rede, and: true }; }
    if (tipo === 'colono') { const c = colonoPorCodigo.get(id); return c && { nome: c.nome, seed: c.seed, and: false }; }
    return null;
  }).filter(Boolean);
  const q0 = quem.length ? quem[Math.min(quem.length - 1, Math.floor(k * quem.length))] : { nome: heroiDaTomada().nome, seed: 1 };
  const kk = quem.length ? (k * quem.length) % 1 : k;
  const chao = sala(t, { janela: false });
  // porta da câmara de ar (abre em duas folhas) com a luz de fora
  const px = TW * 0.5, abre = suave(clamp(kk / 0.22)) * 46;
  R(px - 60, chao - 190, 120, 190, '#1b1530'); R(px - 50, chao - 180, 100, 180, '#d98a5c');
  R(px - 50, chao - 180, 50 - abre, 180, '#9aa0b5'); R(px + abre, chao - 180, 50 - abre, 180, '#9aa0b5');
  R(px - 64, chao - 200, 128, 12, Math.floor(t * 3) % 2 ? '#ffc83d' : '#e0a920');
  for (let i = 0; i < 10; i++) { const q = (t * 0.6 + i / 10) % 1; tx.globalAlpha = (1 - q) * 0.5 * clamp(kk / 0.3); tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(px + (hashT(i, 2) - 0.5) * 120 * q, chao - 20 - q * 120, 8 + q * 22, 0, 7); tx.fill(); }
  tx.globalAlpha = 1;
  const anda = clamp((kk - 0.18) / 0.32), x = lerp(px, TW * 0.36, suave(anda));
  const r = ator(paletaDe(q0.seed), { x, chao: chao + 2, dir: -1, anda: anda < 1 ? t * 12 : null, alegre: anda >= 1 }, t, 4.4);
  if (q0.and) R(x + 14, chao - 96, 14, 30, '#8a5a34');   // mochila
  if (kk > 0.5 && kk < 0.75) {   // feixe do scanner descendo pelo corpo
    const y = lerp(chao - 150, chao, (kk - 0.5) / 0.25);
    tx.globalAlpha = 0.7; R(x - 40, y, 80, 3, '#3fd0c9'); tx.globalAlpha = 0.2; R(x - 40, y - 14, 80, 14, '#3fd0c9'); tx.globalAlpha = 1;
  }
  cctvFiltro(t, 0.35);
  const carimbo = cctvCarimbo(t, 'CAM 01 · ENTRADA');
  return () => {
    carimbo();
    if (kk > 0.72) {   // crachá saindo da impressora
      const s = saida(clamp((kk - 0.72) / 0.12)), y = 1640 - s * 120;
      ret(W / 2 - 300, y, 600, 230, '#eef0f8'); ret(W / 2 - 300, y, 600, 46, '#e2603b');
      texto('CRACHÁ DE COLONO', W / 2, y + 34, 28, '#ffffff', { contorno: false });
      texto(q0.nome, W / 2, y + 120, 40, '#1b1530', { contorno: false, maxW: 540 });
      if (q0.rede && COR_ORIGEM[q0.rede]) ret(W / 2 - 270, y + 150, 26, 26, COR_ORIGEM[q0.rede]);
      texto(q0.and ? 'ANDARILHO · SEM CASA (AINDA)' : 'COLONO', W / 2 + 20, y + 180, 22, '#6b6f86', { contorno: false, maxW: 480 });
    } else if (kk > 0.5) texto('ESCANEANDO...', W / 2, 330, 40, COR.agua);
  };
}

// 3. TIMELAPSE da obra: câmera fixa no horizonte, o céu gira dia → noite → dia e a construção sobe em blocos
function ttTimelapse(t, k, cena) {
  const o = EP.mundo.obras.find((x) => x.slug === EP.missao_obra) || {}, [p0, p1] = (cena && cena.progresso) || [0, 1];
  const p = lerp(p0, p1, clamp(k / 0.9)), ciclo = (k * 2.2) % 1, noite = Math.max(0, Math.sin(ciclo * Math.PI * 2));
  const g = tx.createLinearGradient(0, 0, 0, TH * 0.6);
  g.addColorStop(0, `rgb(${Math.round(lerp(217, 14, noite))},${Math.round(lerp(138, 10, noite))},${Math.round(lerp(92, 30, noite))})`);
  g.addColorStop(1, `rgb(${Math.round(lerp(242, 58, noite))},${Math.round(lerp(185, 35, noite))},${Math.round(lerp(138, 66, noite))})`);
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  if (noite > 0.3) for (let i = 0; i < 40; i++) { tx.globalAlpha = noite; R(hashT(i, 1) * TW, hashT(i, 2) * TH * 0.5, 1, 1, '#ffffff'); }
  tx.globalAlpha = 1;
  const sa = ciclo * Math.PI * 2; R(TW / 2 + Math.cos(sa) * 150, TH * 0.5 + Math.sin(sa) * 170, 8, 8, '#fff3d6');   // sol riscando o céu
  const chao = TH * 0.62;
  tx.fillStyle = noite > 0.5 ? '#2a1a30' : '#a24c30'; tx.fillRect(0, chao, TW, TH - chao);
  const [ca, cb] = COR_OBRA[o.tipo] || ['#c9ced9', '#e2603b'];
  const blocos = Math.round(p * 12), bx = TW / 2 - 50;
  for (let i = 0; i < blocos; i++) { const lin = Math.floor(i / 3), col = i % 3; R(bx + col * 34, chao - 22 - lin * 22, 32, 20, lin % 2 ? cb : ca); R(bx + col * 34, chao - 22 - lin * 22, 32, 3, '#ffffff33'); }
  if (blocos < 12) { const lin = Math.floor(blocos / 3); R(bx - 8, chao - 30 - lin * 22, 3, 30 + lin * 22, '#ffc83d'); R(bx - 8, chao - 30 - lin * 22, 120, 3, '#ffc83d'); }   // guindaste
  if (noite > 0.4) for (let i = 0; i < blocos; i += 2) R(bx + (i % 3) * 34 + 12, chao - 14 - Math.floor(i / 3) * 22, 6, 5, '#ffe58a');   // janelas acesas
  for (let i = 0; i < 6; i++) { const x = (hashT(i, 4) * TW + t * 160 * (i % 2 ? 1 : -1)) % TW; R((x + TW) % TW, chao - 10, 4, 10, '#1b1530'); }   // colonos passando rápido (borrão)
  cctvFiltro(t, 0.15);
  const carimbo = cctvCarimbo(t, 'CAM 07 · TIMELAPSE');
  return () => {
    carimbo();
    texto((o.nome || 'OBRA').toUpperCase(), W / 2, 300, 40, '#ffffff', { maxW: W - 100 });
    texto(`${Math.round(p * 100)}%`, W / 2, 420, 110, COR.ouro);
    texto('▶▶ x1000', W - 80, 230, 26, '#ffffff', { alinhar: 'right', contorno: false });
  };
}

// 4. fim: a câmera trava no herói, a imagem se desfaz em chiado e cai o sinal
function ttSinal(t, k) {
  const chao = sala(t, { vermelho: true, janela: false }), h = heroiDaTomada();
  const congela = k > 0.35 ? 0.35 : k;   // a imagem trava
  ator(h.pal, { x: TW * 0.5, chao: chao + 2, dir: -1, susto: true, cabeca: 3, maoF: { x: TW * 0.5 - 30, y: chao - 120 }, maoT: { x: TW * 0.5 + 24, y: chao - 116 } }, congela * 10, 5);
  tx.globalAlpha = 0.2; R(0, 0, TW, TH, '#ff2020'); tx.globalAlpha = 1;
  cctvFiltro(t);
  const ruido = clamp((k - 0.4) / 0.35);
  if (ruido > 0) {
    const f = Math.floor(t * 24);
    for (let y = 0; y < TH; y += 4) for (let x = 0; x < TW; x += 4) if (hashT(x * 3 + y, f) < ruido) R(x, y, 4, 4, hashT(x + y * 7, f + 1) > 0.5 ? '#d0d0d0' : '#202020');
    for (let i = 0; i < 4; i++) { tx.globalAlpha = ruido * 0.5; R(0, hashT(i, f) * TH, TW, 4 + hashT(i + 2, f) * 18, '#ffffff'); }
    tx.globalAlpha = 1;
  }
  if (k > 0.78) R(0, 0, TW, TH, '#0a0a12');
  const carimbo = cctvCarimbo(t, 'CAM 03 · SALA DO AR');
  return () => {
    if (k <= 0.78) carimbo();
    if (k > 0.35 && k <= 0.78 && Math.floor(t * 4) % 2) texto('IMAGEM CONGELADA', W / 2, 330, 36, COR.alerta);
    if (k > 0.78) { texto('SINAL PERDIDO', W / 2, 640, 60, '#ffffff'); texto('CONTINUA NO YOUTUBE', W / 2, 1560, 34, COR.ouro); }
  };
}

function prepararTomadasTikTok() {
  const add = (ini, fim, tipo, cena) => { if (fim - ini > 0.8) TOMADAS.push({ ini, fim, tipo, cena }); };
  for (const c of EP.cenas) {
    const a = c.inicio, d = c.fim - a;
    if (c.tipo === 'problema') { if (ehVentania()) { add(a, a + d * 0.35, 'tCCTV', c); add(a + d * 0.35, c.fim, 'tVentania', c); } else add(a, c.fim, 'tCCTV', c); }
    else if (c.tipo === 'boas_vindas' || c.tipo === 'andarilhos') add(a, c.fim, 'tCracha', c);
    else if (c.tipo === 'missao' && (c.tomadas || []).length) for (const [i0, i1, tipo] of trechosDasEtapas(c, true)) add(i0, i1, 'cctv:' + tipo, c);
    else if (c.tipo === 'missao') add(a, c.fim, c.acao === 'ligar' ? 'tInauguracao' : 'tTimelapse', c);
    else if (c.tipo === 'youtube') add(a, c.fim, 'tSinal', c);
    else if (c.tipo === 'solucao') {
      if (ehVentania()) { const f = palavraEm(c, /^fecha/i, a + 1) ?? a + d * 0.6; add(a, f - 0.1, 'tAmarra', c); add(f - 0.1, c.fim, 'tPersiana', c); }
      else { add(a, a + d * 0.55, 'cCorredor', c); add(a + d * 0.55, c.fim, 'objeto', c); }
    }
  }
}

// ------------------------------------------------------------------ roteiro dos cortes
// ================================================================== tomadas novas (refino do ep. 8, pedido do dono)
// Cenas que antes ficavam só no mapa ganham corte próprio: a chegada de quem entrou, o batismo da cratera, o
// resultado da votação do telescópio, a inauguração da obra e a assembleia da votação nova.
function pessoaDoCodigo(cod, i = 0) { const c = cod && colonoPorCodigo.get(cod); return c ? pessoaT(c) : colonoQualquer(i); }

// ---- BOAS-VINDAS: a câmara de ar abre (luz vermelha → verde, vapor da pressurização) e quem chegou entra;
// a Comandante Vega recebe acenando
function tomadaBoasVindas(t, k, cena) {
  TREMOR = 0;
  const chao = sala(t, { janela: false });
  const pw = 74, ph = 136, px = TW - pw - 22, py = chao - ph;
  R(px - 10, py - 10, pw + 20, ph + 10, '#1b1530'); R(px - 6, py - 6, pw + 12, ph + 6, '#6b6f86');
  const g = tx.createLinearGradient(0, py, 0, chao); g.addColorStop(0, '#f0b88c'); g.addColorStop(1, '#c4643c');
  tx.fillStyle = g; tx.fillRect(px, py, pw, ph);
  tx.fillStyle = '#b85a37'; tx.beginPath(); tx.moveTo(px, chao);
  for (let x = 0; x <= pw; x += 4) tx.lineTo(px + x, chao - 26 - Math.sin(x * 0.09) * 6); tx.lineTo(px + pw, chao); tx.fill();
  const abre = suave(clamp((k - 0.06) / 0.22)), folha = ph * (1 - abre);
  R(px, py, pw, folha, '#9aa0b5');
  for (let y = py + 10; y < py + folha - 4; y += 18) R(px, y, pw, 2, '#6b6f86');
  if (folha > 8) R(px + pw / 2 - 8, py + folha - 10, 16, 5, '#ffc83d');
  R(px + pw / 2 - 5, py - 22, 10, 7, abre > 0.97 ? COR.ok : (Math.floor(t * 4) % 2 ? COR.alerta : '#7a2a2a'));
  if (abre > 0.02 && k < 0.6) for (let i = 0; i < 16; i++) {   // vapor saindo da câmara
    const q = (t * 0.9 + i / 16) % 1;
    tx.globalAlpha = (1 - q) * 0.45 * (1 - clamp((k - 0.4) / 0.2));
    R(px + hashT(i, 3) * pw - q * 60, chao - 8 - q * 70 - hashT(i, 4) * 50, 6 + q * 12, 4 + q * 8, '#eef0f8');
  }
  tx.globalAlpha = 1;
  const novos = (cena.colonos || []).map((c) => colonoPorCodigo.get(c)).filter(Boolean).slice(0, 4).map(pessoaT);
  if (!novos.length) novos.push(colonoQualquer(0));
  const rs = [], passo = novos.length > 3 ? 34 : 40;
  novos.forEach((p, i) => {
    const q = clamp((k - 0.26 - i * 0.12) / 0.38);
    if (q <= 0) return;
    const x = lerp(px + pw / 2, TW * 0.56 - i * passo, suave(q)), parado = q >= 1;
    rs.push({ p, i, r: ator(p.pal, { x, chao, dir: -1, anda: parado ? null : t * 11, alegre: parado,
      maoF: parado && i === 0 ? { x: x - 20, y: chao - 92 + Math.sin(t * 9) * 6 } : null }, t, 3.2) });
  });
  const xv = TW * 0.17;
  ator(FUNDADOR_PAL.vega, { x: xv, chao, dir: 1, alegre: k > 0.45, maoF: k > 0.45 ? { x: xv + 22, y: chao - 92 + Math.sin(t * 9 + 1) * 6 } : null }, t, 3.2);
  return () => {
    texto('GENTE NOVA NA COLÔNIA', W / 2, 220, 42, COR.ouro, { maxW: W - 140 });
    // nomes em degraus (um mais alto que o outro) para não embolarem quando entram juntos
    for (const { p, r, i } of rs) {
      const y = (r.cab.y - 12) * TE - i * 44;
      texto(p.nome, r.cab.x * TE, y, 28, '#ffffff', { maxW: 300 });
    }
  };
}

// ---- CRATERA: quem batizou chega na borda com a placa, crava o poste a marteladas e a placa ganha o nome
function tomadaCratera(t, k, cena) {
  TREMOR = 0;
  ceuT(); R(40 + t * 2, 46, 6, 6, '#fff3d6'); dunasLonge(t, 0.42);
  const chao = TH * 0.6;
  const cr = (EP.mundo.crateras || []).find((c) => (cena.crateras || []).includes(c.id)) || { nome: 'Cratera', codigo: null };
  chaoT(chao);
  const cx = TW * 0.72, rx = 66, fundo = 60;
  for (const lado of [-1, 1]) {   // bordas levantadas
    tx.fillStyle = '#c46c44'; tx.beginPath(); tx.ellipse(cx + lado * rx, chao, 26, 13, 0, Math.PI, 0); tx.fill();
    tx.fillStyle = '#d98a5c'; tx.beginPath(); tx.ellipse(cx + lado * rx - 4, chao - 2, 16, 8, 0, Math.PI, Math.PI * 1.6); tx.fill();
  }
  tx.save(); tx.beginPath(); tx.rect(0, chao, TW, TH); tx.clip();
  tx.fillStyle = '#6b2f1d'; tx.beginPath(); tx.ellipse(cx, chao, rx, fundo, 0, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#8f4129'; tx.beginPath(); tx.ellipse(cx + 12, chao + 8, rx - 18, fundo - 16, 0, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#a14b2f'; tx.beginPath(); tx.ellipse(cx + 22, chao + 18, rx - 44, fundo - 36, 0, 0, Math.PI * 2); tx.fill();
  tx.restore();
  for (let i = 0; i < 7; i++) R(cx - rx + 10 + hashT(i, 61) * rx * 2 - 20, chao + 10 + hashT(i, 62) * 30, 4, 3, '#5a2a18');   // pedras no fundo
  const sx = cx - rx - 40, p = pessoaDoCodigo(cr.codigo, 3), E = 3;
  const anda = clamp(k / 0.28), martela = clamp((k - 0.3) / 0.3), pronto = k > 0.62;
  const alt = 40 + 56 * suave(martela);                         // poste entrando no chão (de cima: fica mais alto à vista)
  const xp = lerp(-30, sx - 34, suave(anda));
  if (martela > 0) {
    R(sx - 1.5, chao - alt, 3, alt, '#d8dbe8');
    R(sx - 46, chao - alt - 26, 92, 26, '#5a3a22'); R(sx - 44, chao - alt - 24, 88, 22, pronto ? '#8a5a34' : '#6b4a2e');
    if (pronto) { R(sx + 1, chao - alt - 46, 2, 20, '#d8dbe8'); R(sx + 3, chao - alt - 46, 14, 8, COR.ouro); }
  }
  const golpe = martela > 0 && martela < 1 ? Math.abs(Math.sin(t * 9)) : 0;
  const r = ator(p.pal, { x: xp, chao, dir: 1, anda: anda < 1 ? t * 10 : null, alegre: pronto, pulo: pronto ? Math.abs(Math.sin(t * 6)) * 6 : 0,
    maoF: martela > 0 && !pronto ? { x: sx - 6, y: chao - alt - 30 + golpe * 18 } : (pronto ? { x: xp + 6, y: chao - 96 } : null),
    maoT: anda < 1 ? { x: xp + 8, y: chao - 50 } : null }, t, E);
  if (anda < 1) seg({ x: xp - 6, y: chao - 52 }, { x: xp + 40, y: chao - 46 }, 3, '#d8dbe8');   // carregando o poste
  if (martela > 0 && !pronto) ferramentaT('chave', r.maoF, r.cotF, t, E);
  if (golpe > 0.95) for (let i = 0; i < 5; i++) R(sx - 6 + (hashT(i, Math.floor(t * 9)) - 0.5) * 20, chao - alt - 28 - hashT(i + 5, Math.floor(t * 9)) * 10, 2, 2, '#ffffff');
  return () => {
    texto('NOME NOVO NO MAPA', W / 2, 220, 40, COR.ouro, { maxW: W - 140 });
    if (pronto) texto(cr.nome.toUpperCase(), sx * TE, (chao - alt - 13) * TE, 20, '#ffffff', { maxW: 84 * TE });
    if (!pronto) texto(p.nome, r.cab.x * TE, (r.cab.y - 10) * TE, 26, '#ffffff', { maxW: 360 });
    else texto(`BATIZADA POR ${p.nome.toUpperCase()}`, W / 2, 280, 26, '#ffffff', { maxW: W - 140 });
  };
}

// ---- RESULTADO DO TELESCÓPIO (votação SIM): o telescópio no teto do Módulo de Pouso — o teto afunda, estala e
// todo mundo pula para trás; corta para a planta azul do Módulo de Comando, logo acima do módulo, com a cúpula
function tomadaTelescopioTeto(t, k) {
  TREMOR = k > 0.35 && k < 0.7 ? 0.35 : 0;
  const g = tx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#0d0a1c'); g.addColorStop(0.7, '#3a2342'); g.addColorStop(1, '#7a3a2a');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 60; i++) R(hashT(i, 71) * TW, hashT(i, 72) * TH * 0.55, 1, 1, i % 7 ? '#ffffff' : '#8fe6ff');
  R(TW * 0.8, TH * 0.16, 3, 3, '#6fb8ff');                                   // a Terra, um pontinho azul
  const chao = TH * 0.66;
  chaoT(chao, '#5a2a1a', '#3d1b12');
  const mx = TW / 2, mw = 150, mh = 80, topo = chao - mh, afunda = 18 * suave(clamp((k - 0.3) / 0.4));
  R(mx - mw / 2, topo, mw, mh, '#c9ced9'); R(mx - mw / 2 + 4, topo + 4, mw - 8, mh - 8, '#e4e6f0');
  R(mx - mw / 2, topo + 30, mw, 6, '#e2603b');
  for (let i = 0; i < 4; i++) R(mx - 56 + i * 32, topo + 46, 16, 12, '#3fd0c9');
  tx.fillStyle = '#d2d5e2'; tx.beginPath(); tx.moveTo(mx - mw / 2, topo);   // teto (cúpula) que afunda no meio
  tx.quadraticCurveTo(mx, topo - 50 + afunda * 2.4, mx + mw / 2, topo); tx.fill();
  const ty = topo - 34 + afunda * 1.8, ang = -0.8 + afunda * 0.02;
  seg({ x: mx - 14, y: ty + 16 }, { x: mx, y: ty }, 3, '#6b6f86'); seg({ x: mx + 14, y: ty + 16 }, { x: mx, y: ty }, 3, '#6b6f86');
  for (let i = 0; i < 38; i++) R(mx + Math.cos(ang) * i - 3, ty + Math.sin(ang) * i - 3, 7, 7, i > 32 ? '#2a2140' : '#9aa0b5');
  if (k > 0.42) {   // rachaduras e pedacinhos caindo
    tx.strokeStyle = '#2a2140'; tx.lineWidth = 2; tx.beginPath();
    tx.moveTo(mx - 20, topo - 14 + afunda); tx.lineTo(mx - 8, topo - 4 + afunda); tx.lineTo(mx - 16, topo + 6); tx.moveTo(mx + 12, topo - 12 + afunda); tx.lineTo(mx + 22, topo); tx.stroke();
    for (let i = 0; i < 6; i++) { const q = ((t * 1.3 + i / 6) % 1); R(mx - 30 + i * 12, topo + q * (mh + 10), 3, 3, '#9aa0b5'); }
  }
  const rs = [];
  for (let i = 0; i < 3; i++) {
    const c = colonoQualquer(i + 9), x0 = [TW * 0.14, TW * 0.86, TW * 0.3][i], fuga = clamp((k - 0.5) / 0.2) * (i === 1 ? 26 : -26);
    rs.push(ator(c.pal, { x: x0 + fuga, chao, dir: i === 1 ? -1 : 1, cabeca: -4, susto: k > 0.48, pulo: k > 0.48 && k < 0.6 ? 10 : 0 }, t, 2.6));
  }
  if (k > 0.45) rs.forEach((r, i) => exclamacao(r.cab.x, r.cab.y - 4, t + i * 0.3, 2.6));
  return () => { if (k > 0.45) texto('O TETO NÃO AGUENTA!', W / 2, 220, 40, COR.alerta, { maxW: W - 140 }); };
}
function tomadaPlantaComando(t, k) {
  TREMOR = 0;
  R(0, 0, TW, TH, '#163a80');
  for (let x = 0; x < TW; x += 15) R(x, 0, 1, TH, '#2a56a8');
  for (let y = 0; y < TH; y += 15) R(0, y, TW, 1, '#2a56a8');
  const linha = '#eaf2ff', prog = (a, b) => clamp((k - a) / (b - a));
  const tr = (x0, y0, x1, y1, q) => { if (q > 0) seg({ x: x0, y: y0 }, { x: lerp(x0, x1, q), y: lerp(y0, y1, q) }, 2, linha); };
  const caixa = (x, y, w, h, q) => { tr(x, y, x + w, y, clamp(q * 4)); tr(x + w, y, x + w, y + h, clamp(q * 4 - 1)); tr(x + w, y + h, x, y + h, clamp(q * 4 - 2)); tr(x, y + h, x, y, clamp(q * 4 - 3)); };
  // Módulo de Pouso (já existe): embaixo, tracejado
  const mx = TW / 2 - 50, my = TH * 0.62;
  caixa(mx, my, 100, 64, 1);
  for (let x = mx + 6; x < mx + 96; x += 12) R(x, my + 30, 6, 2, linha);
  // Módulo de Comando (novo), logo acima, com a cúpula e o telescópio
  const cy = my - 130, q1 = prog(0.12, 0.55), q2 = prog(0.5, 0.78), q3 = prog(0.74, 0.95);
  caixa(mx + 6, cy, 88, 70, q1);
  if (q2 > 0) {
    tx.strokeStyle = linha; tx.lineWidth = 2; tx.beginPath(); tx.arc(mx + 66, cy, 22, Math.PI, Math.PI + Math.PI * q2); tx.stroke();
    for (let i = 0; i < 4; i++) if (q2 > (i + 1) / 5) R(mx + 16 + i * 14, cy + 22, 8, 8, linha);
  }
  if (q3 > 0) tr(mx + 66, cy - 12, mx + 66 + 40, cy - 52, q3);
  for (let y = my - 6; y > cy + 74; y -= 8) if (k > 0.3) R(TW / 2 - 1, y, 2, 4, '#ffc83d');   // ligação entre os dois
  return () => {
    texto('MÓDULO DE COMANDO', W / 2, 200, 42, '#ffffff', { maxW: W - 140 });
    if (k > 0.78) texto('TELESCÓPIO', (mx + 110) * TE, (cy - 62) * TE, 24, COR.ouro);
    texto('MÓDULO DE POUSO', W / 2, (my + 84) * TE, 22, '#bcd2ff');
  };
}

// ---- INAUGURAÇÃO: a Comandante corta a fita na frente da obra pronta; depois a obra "liga" (Extrator: o
// tanque enche com a água tirada do gelo; as outras: as luzes acendem) e a colônia comemora com confete
function tomadaInauguracao(t, k) {
  TREMOR = 0;
  const o = EP.mundo.obras.find((x) => x.slug === EP.missao_obra) || {};
  ceuT(0.25); R(TW * 0.8, 60, 8, 8, '#fff3d6'); dunasLonge(t, 0.46);
  const chao = TH * 0.62, corta = 0.22, liga = clamp((k - 0.3) / 0.5);
  chaoT(chao);
  const [ca, cb] = COR_OBRA[o.tipo] || ['#c9ced9', '#e2603b'];
  if (o.tipo === 'gelo') {
    const tq = { x: TW * 0.2, w: 84, h: 120 };   // tanque
    R(tq.x - 2, chao - tq.h - 2, tq.w + 4, tq.h + 2, '#6b6f86'); R(tq.x, chao - tq.h, tq.w, tq.h, '#c9ced9');
    tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.ellipse(tq.x + tq.w / 2, chao - tq.h, tq.w / 2, 12, 0, Math.PI, 0); tx.fill();
    const nivel = (tq.h - 16) * liga;
    R(tq.x + 30, chao - tq.h + 10, 24, tq.h - 18, '#2a2140');   // visor do nível
    R(tq.x + 31, chao - 9 - nivel, 22, nivel, COR.agua);
    if (liga > 0 && liga < 1) R(tq.x + 31, chao - 9 - nivel, 22, 2, '#bff8ff');
    const torre = TW * 0.68;   // torre da broca treliçada, cano até o tanque
    for (let y = 0; y < 170; y += 6) { const w = lerp(56, 14, y / 170); R(torre - w / 2, chao - y - 3, 3, 6, cb === '#3fd0c9' ? '#9aa0b5' : cb); R(torre + w / 2 - 3, chao - y - 3, 3, 6, '#9aa0b5'); if (y % 18 === 0) R(torre - w / 2, chao - y, w, 2, '#6b6f86'); }
    R(torre - 8, chao - 178, 16, 10, '#e2603b');
    R(tq.x + tq.w, chao - 30, torre - tq.x - tq.w - 10, 8, '#9aa0b5');
    if (liga > 0) for (let i = 0; i < 6; i++) { const q = (t * 1.6 + i / 6) % 1; R(lerp(torre - 12, tq.x + tq.w, q), chao - 28, 6, 4, COR.agua); }
    R(torre - 4, chao, 8, TH - chao, '#6b6f86');   // broca descendo até o gelo
    R(0, TH - 34, TW, 34, '#bfe7f5'); for (let i = 0; i < 10; i++) R(i * 28 + 4, TH - 30, 20, 3, '#ffffff');
  } else {
    const bw = 140, bh = 120, bx = TW / 2 - bw / 2 + 30;
    R(bx, chao - bh, bw, bh, ca); R(bx, chao - bh, bw, 5, '#ffffff55');
    let n = 0;
    for (let y = chao - bh + 18; y < chao - 24; y += 30) for (let x = bx + 12; x < bx + bw - 16; x += 26, n++)
      R(x, y, 14, 12, liga * 9 > n ? '#ffe58a' : cb);
    if (o.tipo === 'comando') { tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(bx + bw - 34, chao - bh, 22, Math.PI, 0); tx.fill(); seg({ x: bx + bw - 34, y: chao - bh - 12 }, { x: bx + bw, y: chao - bh - 46 }, 6, '#9aa0b5'); }
  }
  // fita vermelha na frente (a Comandante corta) e os colonos
  const fy = chao - 40;
  if (k < corta) R(TW * 0.08, fy, TW * 0.84, 4, '#e04f5f');
  else { const q = clamp((k - corta) / 0.12); for (const s of [-1, 1]) seg({ x: TW / 2 + s * 4, y: fy + q * 30 }, { x: TW / 2 + s * TW * 0.42, y: fy }, 3, '#e04f5f'); }
  const xv = TW / 2 - 16;
  const rv = ator(FUNDADOR_PAL.vega, { x: xv, chao, dir: 1, alegre: k > corta, maoF: k < corta + 0.05 ? { x: TW / 2 - 2, y: fy + 1 } : { x: xv + 8, y: chao - 92 } }, t, 3);
  if (k < corta + 0.05) { seg(rv.maoF, { x: rv.maoF.x + 8, y: rv.maoF.y - 4 + (Math.floor(t * 10) % 2) * 6 }, 2, '#c9ced9'); }
  for (let i = 0; i < 4; i++) {
    const c = colonoQualquer(i + 13), x = [TW * 0.1, TW * 0.24, TW * 0.78, TW * 0.92][i], festa = k > 0.55;
    ator(c.pal, { x, chao: chao + 30, dir: x < TW / 2 ? 1 : -1, alegre: festa, pulo: festa ? Math.abs(Math.sin(t * 7 + i)) * 10 : 0,
      maoF: festa ? { x: x + (x < TW / 2 ? 6 : -6), y: chao - 66 } : null }, t, 2.8);
  }
  if (k > corta) for (let i = 0; i < 40; i++) {   // confete
    const q = ((t * 0.35 + hashT(i, 81)) % 1), x = hashT(i, 82) * TW + Math.sin(t * 3 + i) * 8;
    R(x, q * TH * 0.8, 3, 4, ['#ffc83d', '#e04f5f', '#3fd0c9', '#4ed37a', '#eef0f8'][i % 5]);
  }
  return () => {
    const y0 = EP.curto === 'tiktok' ? 280 : 200;   // no TikTok, abaixo do letreiro da câmera
    texto((o.nome || 'OBRA').toUpperCase(), W / 2, y0, 40, COR.ouro, { maxW: W - 140 });
    texto(k < corta + 0.05 ? 'INAUGURAÇÃO' : 'FUNCIONANDO!', W / 2, y0 + 60, 34, '#ffffff', { maxW: W - 140 });
  };
}

// ---- ASSEMBLEIA (votação nova): a colônia reunida na frente do telão com a pergunta; uns levantam a mão (SIM),
// outros cruzam os braços (NÃO), e o telão pisca pedindo o voto de quem está assistindo
function tomadaAssembleia(t, k, cena) {
  TREMOR = 0;
  const chao = sala(t, { janela: false });
  tx.globalAlpha = 0.35; R(0, 0, TW, TH, '#0a0818'); tx.globalAlpha = 1;
  const sx = 26, sy = 44, sw = TW - 52, sh = 120;
  R(sx - 6, sy - 6, sw + 12, sh + 12, '#1b1530'); R(sx, sy, sw, sh, '#22357a');
  for (let y = sy; y < sy + sh; y += 3) { tx.globalAlpha = 0.15; R(sx, y, sw, 1, '#000'); } tx.globalAlpha = 1;
  R(sx + 20, sy + sh - 38, 90, 26, '#2bb673'); R(sx + sw - 110, sy + sh - 38, 90, 26, '#e04f5f');
  if (k > 0.65 && Math.floor(t * 4) % 2) { tx.strokeStyle = COR.ouro; tx.lineWidth = 3; tx.strokeRect(sx - 3, sy - 3, sw + 6, sh + 6); }
  tx.globalCompositeOperation = 'lighter';
  const gl = tx.createLinearGradient(0, sy + sh, 0, chao + 60); gl.addColorStop(0, 'rgba(120,160,255,0.2)'); gl.addColorStop(1, 'rgba(120,160,255,0)');
  tx.fillStyle = gl; tx.fillRect(sx, sy + sh, sw, chao + 60 - sy - sh); tx.globalCompositeOperation = 'source-over';
  const E = 3.2, base = chao + 34;
  for (let i = 0; i < 5; i++) {
    const c = colonoQualquer(i + 17), x = TW * (0.12 + i * 0.19), sim = i % 2 === 0, q = clamp((k - 0.2 - i * 0.07) / 0.1);
    ator(c.pal, { x, chao: base, dir: x < TW / 2 ? 1 : -1, cabeca: -4,
      maoF: sim && q > 0 ? { x: x + (x < TW / 2 ? 4 : -4), y: base - 70 - 30 * q } : (!sim && q > 0 ? { x: x + (x < TW / 2 ? 6 : -6), y: base - 46 } : null),
      maoT: !sim && q > 0 ? { x: x + (x < TW / 2 ? 8 : -8), y: base - 44 } : null }, t, E);
  }
  const v = cena.votacao || {};
  return () => {
    texto(v.tela || 'VOTAÇÃO DA COLÔNIA', W / 2, (sy + 34) * TE, 30, '#ffffff', { maxW: (sw - 20) * TE });
    texto('SIM', (sx + 65) * TE, (sy + sh - 25) * TE, 34, '#ffffff'); texto('NÃO', (sx + sw - 65) * TE, (sy + sh - 25) * TE, 34, '#ffffff');
    if (k > 0.65) texto('COMENTA O SEU VOTO!', W / 2, (sy + sh + 30) * TE, 30, COR.ouro, { maxW: W - 140 });
  };
}

// ================================================================== ventania (problema 'ventania'): a animação do que a fala diz
// lona da obra batendo e rasgando, pedra voando nas casas → o herói amarra a lona com cabo de aço → as persianas
// de metal descem e a pedra bate e volta. Usadas no episódio e nos dois cortes (no TikTok com o filtro de câmera).
function lonaT(x0, y0, w, h, t, solta, presa) {   // lona presa no topo; 'solta' = 0..1 do canto rasgando, 'presa' = cabo esticado
  const amp = (1 - presa) * 14, cor = '#3f8efc', esc = '#2b62b5';
  for (let i = 0; i <= w; i += 3) {
    const q = i / w, onda = Math.sin(t * 9 + q * 6) * amp * q, voa = solta * q * q * 60;
    const fundo = y0 + h + onda - voa * 0.6, xx = x0 + i - voa * 1.4 * q;
    R(xx, y0 + onda * 0.3, 3, fundo - y0, i % 12 < 6 ? cor : esc);
  }
  R(x0 - 2, y0 - 3, w + 4, 3, '#6b6f86');
}
function casinhaT(x, chao, persiana, t) {   // casinha vista de lado com janela; persiana 0..1 (descendo)
  R(x, chao - 54, 70, 54, '#c9ced9'); R(x + 2, chao - 52, 66, 50, '#e4e6f0');
  tx.fillStyle = '#e04f5f'; tx.beginPath(); tx.moveTo(x - 6, chao - 54); tx.lineTo(x + 35, chao - 80); tx.lineTo(x + 76, chao - 54); tx.fill();
  const jx = x + 38, jy = chao - 42, jw = 24, jh = 20;
  R(jx - 2, jy - 2, jw + 4, jh + 4, '#6b6f86'); R(jx, jy, jw, jh, '#ffe58a');
  const fecha = jh * persiana;
  for (let y = 0; y < fecha; y += 3) R(jx, jy + y, jw, 2, '#9aa0b5');
  R(jx - 3, jy - 5, jw + 6, 3, '#4a4466');
  R(x + 10, chao - 30, 14, 30, '#3a2f63');
}
function pedrasT(t, alvoX, alvoY, n, rebate) {
  for (let i = 0; i < n; i++) {
    const q = (t * (0.9 + hashT(i, 91) * 0.6) + hashT(i, 92)) % 1, y0 = alvoY - 30 + hashT(i, 93) * 50;
    let x = lerp(TW + 20, alvoX, q), y = lerp(y0 - 20, y0, q);
    if (rebate && q > 0.8) { const b = (q - 0.8) / 0.2; x = alvoX + b * 30; y = y0 - Math.sin(b * Math.PI) * 14; }
    R(x, y, 4, 3, '#5a2a18');
    if (!rebate && q > 0.96) for (let j = 0; j < 3; j++) R(alvoX - 4 + j * 3, y0 - 3 + j * 2, 2, 2, '#ffffff');
  }
}
function tomadaVentania(t, k) {
  TREMOR = 0.28;
  ceuT(0.15, 0.35); dunasLonge(t, 0.5, ['#c98a5e', '#b8754f']);
  const chao = TH * 0.66;
  chaoT(chao);
  vento(t, 50, 1.6);
  // andaime da obra com a lona azul batendo; o canto rasga em k ~ 0.45
  const ax = TW * 0.52, aw = 104, ay = chao - 150;
  for (const x of [ax, ax + aw]) R(x - 2, ay - 6, 4, chao - ay + 6, '#ffc83d');
  for (let y = ay + 20; y < chao; y += 36) R(ax, y, aw, 2, '#e0a920');
  lonaT(ax + 2, ay, aw - 4, 110, t, suave(clamp((k - 0.45) / 0.4)), 0);
  casinhaT(TW * 0.06, chao, 0, t);
  pedrasT(t, TW * 0.06 + 70, chao - 34, 7, false);
  vento(t, 24, 2.2, '#f0c8a0');
  return () => {
    texto('VENTO LÁ FORA', W / 2, 220, 34, '#ffffff', { maxW: W - 140 });
    texto(`${Math.round(lerp(96, 128, k))} KM/H`, W / 2, 290, 60, COR.alerta);
  };
}
function tomadaAmarraLona(t, k) {
  TREMOR = 0.15;
  ceuT(0.1, 0.25); dunasLonge(t, 0.5, ['#c98a5e', '#b8754f']);
  const chao = TH * 0.66;
  chaoT(chao);
  vento(t, 36, 1.3);
  const ax = TW * 0.46, aw = 110, ay = chao - 150, presa = suave(clamp((k - 0.35) / 0.45));
  for (const x of [ax, ax + aw]) R(x - 2, ay - 6, 4, chao - ay + 6, '#ffc83d');
  lonaT(ax + 2, ay, aw - 4, 110, t, 0, presa);
  const h = heroiDaTomada(), E = 3.2, hx = lerp(-30, ax - 26, suave(clamp(k / 0.3)));
  const anc = { x: ax - 40, y: chao - 2 };   // estaca no chão
  R(anc.x - 3, anc.y - 8, 6, 10, '#6b6f86');
  const canto = { x: ax + 4, y: ay + 108 };
  const puxa = k > 0.3 ? Math.sin(t * 10) * 3 * (1 - presa) : 0;
  const r = ator(h.pal, { x: hx, chao, dir: 1, agacha: k > 0.3 ? 0.5 : 0, anda: k < 0.3 ? t * 12 : null, alegre: presa > 0.95,
    maoF: k > 0.3 ? { x: hx + 22 + puxa, y: chao - 40 } : null, maoT: k > 0.3 ? { x: hx + 14 + puxa, y: chao - 36 } : null }, t, E);
  if (k > 0.3) { seg(canto, r.maoF, 2, '#c9ced9'); seg(r.maoF, anc, 2, presa > 0.9 ? '#c9ced9' : '#9aa0b5'); }
  return () => {
    etiquetaT(h.nome, r.cab, E)();
    if (presa > 0.95) texto('LONA PRESA!', W / 2, 240, 44, COR.ok);
    else texto('CABO DE AÇO', W / 2, 240, 36, '#ffffff');
  };
}
function tomadaPersiana(t, k) {
  TREMOR = 0.12;
  ceuT(0.1, 0.25);
  const chao = TH * 0.7;
  chaoT(chao);
  vento(t, 30, 1.2);
  const desce = suave(clamp((k - 0.1) / 0.45)), x0 = TW * 0.3;
  tx.save(); tx.translate(TW / 2, chao); tx.scale(1.9, 1.9); tx.translate(-TW / 2, -chao);   // casinha de perto
  casinhaT(x0, chao, desce, t);
  pedrasT(t, x0 + 62, chao - 32, 5, desce > 0.95);
  tx.restore();
  const h = heroiDaTomada();
  const r = ator(h.pal, { x: TW * 0.14, chao: chao + 40, dir: 1, alegre: desce > 0.95, maoF: { x: TW * 0.14 + 18, y: chao - 30 } }, t, 3);
  R(TW * 0.14 + 16, chao - 34, 8, 8, '#2a2140'); R(TW * 0.14 + 18, chao - 32, 4, 4, desce > 0.95 ? COR.ok : COR.alerta);   // botão
  return () => {
    etiquetaT(h.nome, r.cab, 3)();
    texto(desce > 0.95 ? 'PERSIANAS FECHADAS' : 'PERSIANAS DE METAL', W / 2, 240, 38, desce > 0.95 ? COR.ok : '#ffffff', { maxW: W - 140 });
  };
}
// versão "câmera de segurança" (TikTok) de qualquer tomada
function comCCTV(fn, cam) { return (t, k, cena) => { const f = fn(t, k, cena); cctvFiltro(t, 0.4); const c = cctvCarimbo(t, cam); return () => { if (f) f(); c(); }; }; }
const ehVentania = () => (EP.problema || {}).id === 'ventania';

// ---- AMOSTRA: a Doutora Lia no laboratório, gelo no microscópio, a tela confere e acende "sem sal tóxico"
function tomadaAmostra(t, k) {
  TREMOR = 0;
  const chao = sala(t, { janela: true });
  R(TW * 0.36, chao - 50, TW * 0.6, 8, '#9aa0b5'); R(TW * 0.38, chao - 42, 6, 42, '#6b6f86'); R(TW * 0.9, chao - 42, 6, 42, '#6b6f86');   // bancada
  objeto('descoberta', TW * 0.62, chao - 50, 3, t, clamp((k - 0.4) / 0.3));
  const tela = { x: TW * 0.72, y: chao - 140, w: 64, h: 50 }, ok = k > 0.48;   // monitor da análise
  R(tela.x - 3, tela.y - 3, tela.w + 6, tela.h + 6, '#1b1530'); R(tela.x, tela.y, tela.w, tela.h, ok ? '#0f2a1f' : '#101a2e');
  for (let i = 0; i < 5; i++) { const w = (tela.w - 12) * clamp((k - 0.1 - i * 0.06) / 0.15); R(tela.x + 6, tela.y + 7 + i * 8, w, 3, ok ? COR.ok : COR.agua); }
  const tubo = { x: TW * 0.5, y: chao - 64 };   // tubinho com o gelo derretendo
  R(tubo.x, tubo.y - 22, 8, 22, '#eef0f8'); R(tubo.x + 1, tubo.y - 12, 6, 10, '#bfe7f5');
  const xl = TW * 0.3;
  const r = ator(FUNDADOR_PAL.lia, { x: xl, chao, dir: 1, cabeca: 3, alegre: ok,
    maoF: k < 0.45 ? { x: tubo.x + 4, y: tubo.y - 14 } : { x: TW * 0.6, y: chao - 78 } }, t, 3.4);
  return () => {
    etiquetaT('Doutora Lia', r.cab, 3.4)();
    texto(ok ? 'GELO LIMPO' : 'ANALISANDO...', W / 2, 230, 44, ok ? COR.ok : '#ffffff');
    if (ok) texto('SEM SAL TÓXICO', W / 2, 290, 30, '#ffffff');
  };
}

// ================================================================== etapas exclusivas das obras (colonia.json missao.etapas)
// Cada trecho do progresso de uma obra tem a SUA animação (pedido do dono: a construção não pode repetir entre
// episódios). A fala da missão diz a etapa e a tomada mostra exatamente aquilo. Módulo de Comando: estrutura (aranha
// de carga com os arcos de aço), casco blindado (placas na ventosa + gel azul nas emendas) e janelas (vista de dentro).
function pctDaEtapa(cena, t) {   // a % corre pela CENA inteira (não recomeça a cada etapa)
  const [p0, p1] = (cena && cena.progresso) || [0, 1], ini = cena.fala_inicio ?? cena.inicio;
  return Math.round(lerp(p0, p1, clamp((t - ini) / Math.max(0.1, cena.fim - 0.3 - ini))) * 100);
}
function placaEtapa(rot, cena, t, y = 250) {
  const p = pctDaEtapa(cena, t);
  return () => { texto(rot, W / 2, y, 40, '#ffffff', { maxW: W - 100 }); texto(p + '%', W / 2, y + 120, 110, COR.ouro); };
}
function arcoT(cx, base, rx, ry, cor, w = 4) {   // arco de aço (meia elipse), em "pixels" quadrados
  for (let a = 0; a <= 40; a++) {
    const q = Math.PI + (a / 40) * Math.PI;
    R(cx + Math.cos(q) * rx - w / 2, base + Math.sin(q) * ry - w / 2, w, w, cor);
  }
}
function aranhaT(x, y, t, anda, carga) {   // robô de seis patas: corpo laranja, olho ciano, patas em passo alternado
  for (let i = 0; i < 6; i++) {
    const lado = i < 3 ? -1 : 1, j = i % 3, fase = anda ? Math.sin(t * 7 + i * Math.PI / 1.5 + (i % 2) * Math.PI) : 0;
    const quadril = { x: x + (j - 1) * 16, y: y + 10 };
    const pe = { x: quadril.x + lado * 4 + (j - 1) * 14 + fase * 6, y: y + 56 - Math.max(0, fase) * 5 };
    const joelho = { x: (quadril.x + pe.x) / 2 + (j - 1) * 6, y: y - 8 };
    const cor = lado < 0 ? '#6b6f86' : '#9aa0b5';
    seg(quadril, joelho, 4, cor); seg(joelho, pe, 3, cor); R(pe.x - 3, pe.y - 2, 6, 3, '#2a2140');
  }
  R(x - 30, y - 4, 60, 20, '#e2603b'); R(x - 30, y - 4, 60, 4, '#ff8a5c'); R(x - 26, y + 12, 52, 4, '#a83d22');
  R(x + 22, y + 2, 6, 6, '#1b1530'); R(x + 23, y + 3, 4, 4, Math.floor(t * 3) % 2 ? COR.agua : '#bff8ff');
  R(x - 3, y - 18, 6, 14, '#4a4466');                                             // mastro do guincho
  if (carga != null && carga > 0) R(x - 1, y - 18 - carga, 2, carga, '#c9ced9');  // cabo até o arco
}
function tomadaCmdAranha(t, k, cena) {
  ceuT(); dunasLonge(t, 0.52); const chao = TH * 0.68; chaoT(chao);
  R(40, chao - 6, 190, 6, '#b9bfcc'); R(40, chao - 6, 190, 2, '#e4e6f0');       // a laje da fundação (ep. 8)
  const prontos = 2 + Math.floor(clamp(k) * 2.2), cx0 = 110;
  for (let i = prontos - 1; i >= 0; i--) arcoT(cx0 + i * 14, chao - 6 - i * 3, 58, 92 - i * 3, i % 2 ? '#9aa0b5' : '#c9ced9');
  // a aranha chega pela direita com o próximo arco pendurado e baixa no encaixe
  const andar = clamp(k / 0.55), baixa = clamp((k - 0.55) / 0.3);
  const ax = lerp(TW + 50, cx0 + prontos * 14 + 26, saida(andar)), ay = chao - 62;
  const alvo = cx0 + prontos * 14, altura = lerp(70, 0, saida(baixa));
  const arcX = lerp(ax, alvo, saida(baixa)), arcB = chao - 6 - prontos * 3 - altura, ry = 92 - prontos * 3;
  arcoT(arcX, arcB, 58, ry, '#ffc83d');
  aranhaT(ax, ay, t, andar < 1, (ay - 18) - (arcB - ry));
  // colono agachado apertando o parafuso do pé do arco: faísca a cada volta da chave
  const c = colonoQualquer(1), px = cx0 - 70, base = chao;
  const r = ator(c.pal, { x: px, chao: base, dir: 1, agacha: 0.7, maoF: { x: px + 14 + Math.sin(t * 9) * 2, y: base - 12 }, maoT: { x: px + 10, y: base - 14 } }, t, 2.6);
  ferramentaT('chave', r.maoF, r.cotF, t, 2.6);
  const f = Math.floor(t * 9);
  if (f % 3 === 0) for (let i = 0; i < 5; i++) R(px + 16 + hashT(i, f) * 10, base - 16 + hashT(i + 4, f) * 6, 2, 2, COR.ouro);
  if (baixa > 0.95 && Math.floor(t * 4) % 2) R(alvo - 4, chao - 10, 8, 4, '#ffffff');   // "clac": encaixou
  TREMOR = andar < 1 ? 0.15 : 0;
  return placaEtapa('ESTRUTURA DE AÇO', cena, t);
}
function tomadaCmdCasco(t, k, cena) {
  // close na parede: placas cinza já presas, uma placa nova descendo na ventosa, gel azul correndo na emenda
  R(0, 0, TW, TH, '#2b2440');
  for (let y = 0; y < TH; y += 40) R(0, y, TW, 3, '#3a3258');                     // arcos vistos de perto (fundo)
  const col = 3, lw = 78, lh = 92, x0 = 18, y0 = 70;
  const total = col * 4, feitas = 5 + Math.floor(clamp(k) * 3);
  for (let i = 0; i < feitas && i < total; i++) {
    const cx = x0 + (i % col) * (lw + 6), cy = y0 + Math.floor(i / col) * (lh + 6);
    R(cx, cy, lw, lh, '#9aa0b5'); R(cx, cy, lw, 4, '#c9ced9'); R(cx + 6, cy + 10, lw - 12, 2, '#6b6f86');
    for (const [a, b] of [[4, 8], [lw - 8, 8], [4, lh - 8], [lw - 8, lh - 8]]) R(cx + a, cy + b, 3, 3, '#4a4466');   // rebites
    R(cx + lw, cy, 6, lh + 6, '#3fd0c9'); R(cx, cy + lh, lw + 6, 6, '#3fd0c9');  // emendas já seladas
  }
  // a placa nova desce da ventosa até o lugar dela
  const i = Math.min(feitas, total - 1), nx = x0 + (i % col) * (lw + 6), ny = y0 + Math.floor(i / col) * (lh + 6);
  const q = saida(clamp(k / 0.5)), py = lerp(-lh - 30, ny, q);
  R(nx + lw / 2 - 2, -10, 4, py + 2, '#c9ced9'); R(nx + lw / 2 - 14, py - 8, 28, 10, '#4a4466');   // cabo + ventosa
  R(nx, py, lw, lh, '#b9bfcc'); R(nx, py, lw, 4, '#eef0f8');
  // gel azul correndo pela emenda da placa nova (depois que ela encosta)
  const gel = clamp((k - 0.5) / 0.4);
  if (gel > 0) { R(nx - 6, ny - 6, (lw + 12) * gel, 6, '#3fd0c9'); R(nx - 6, ny - 6, (lw + 12) * gel, 2, '#bff8ff'); }
  // colono com a pistola de gel seguindo a emenda
  const c = colonoQualquer(2), gx = nx - 6 + (lw + 12) * gel, px = Math.max(30, gx - 26), pc = Math.min(TH - 40, ny + 62);
  R(px - 22, pc, 44, 5, '#ffc83d'); R(px - 22, pc, 44, 2, '#ffe08a');                                   // plataforma elevatória
  for (let y = pc + 5, i = 0; y < TH - 14; y += 16, i++) seg({ x: px - 18, y }, { x: px + 18, y: y + 16 }, 2, '#e0a920'), seg({ x: px + 18, y }, { x: px - 18, y: y + 16 }, 2, '#e0a920');
  R(px - 26, TH - 14, 52, 10, '#4a4466'); R(px - 22, TH - 6, 8, 6, '#1b1530'); R(px + 14, TH - 6, 8, 6, '#1b1530');
  const r = ator(c.pal, { x: px, chao: pc, dir: 1, maoF: { x: gx, y: ny - 4 }, maoT: { x: gx - 6, y: ny + 2 } }, t, 2.8);
  ferramentaT('scanner', r.maoF, r.cotF, t, 2.8);
  return placaEtapa('CASCO BLINDADO', cena, t);
}
function tomadaCmdJanelas(t, k, cena) {
  // de DENTRO do módulo: parede escura, o buraco da janela com a colônia lá fora; o vidro grosso desce e a luz entra
  R(0, 0, TW, TH, '#1e1a30');
  const jx = 45, jy = 120, jw = 180, jh = 140;
  tx.save(); tx.beginPath(); tx.rect(jx, jy, jw, jh); tx.clip();
  const g = tx.createLinearGradient(0, jy, 0, jy + jh); g.addColorStop(0, '#d98a5c'); g.addColorStop(1, '#f2b98a');
  tx.fillStyle = g; tx.fillRect(jx, jy, jw, jh);
  tx.fillStyle = '#c4643c'; tx.beginPath(); tx.moveTo(jx, jy + jh);
  for (let x = jx; x <= jx + jw; x += 5) tx.lineTo(x, jy + jh * 0.62 - Math.sin(x * 0.05) * 6);
  tx.lineTo(jx + jw, jy + jh); tx.fill();
  for (let i = 0; i < 7; i++) { const hx = jx + 14 + i * 24, hy = jy + jh * 0.7 + (i % 2) * 8; R(hx, hy, 12, 9, '#c9ced9'); R(hx + 4, hy + 3, 4, 3, '#ffc83d'); }   // casinhas da colônia
  R(jx + jw * 0.72, jy + 18, 8, 8, '#fff3d6');                                    // o sol lá fora
  tx.restore();
  // o vidro desce no trilho; um brilho atravessa quando assenta
  const q = saida(clamp(k / 0.55)), vy = lerp(jy - jh - 10, jy, q);
  tx.globalAlpha = 0.35; R(jx, vy, jw, jh, '#bff8ff'); tx.globalAlpha = 1;
  R(jx, vy, jw, 3, '#eef0f8');
  if (q >= 1) { const b = ((t * 0.6) % 1.4) - 0.2; tx.globalAlpha = 0.5; for (let i = 0; i < 4; i++) R(jx + b * jw + i * 6, jy, 3, jh, '#ffffff'); tx.globalAlpha = 1; }
  // moldura grossa (por cima) + borracha de vedação correndo
  R(jx - 12, jy - 12, jw + 24, 12, '#4a4466'); R(jx - 12, jy + jh, jw + 24, 12, '#4a4466');
  R(jx - 12, jy, 12, jh, '#4a4466'); R(jx + jw, jy, 12, jh, '#4a4466');
  const veda = clamp((k - 0.55) / 0.3);
  if (veda > 0) R(jx - 2, jy - 2, (jw + 4) * veda, 2, '#1b1530');
  // luz entrando no chão quando a janela fica pronta
  const chao = TH * 0.86, luz = clamp((k - 0.6) / 0.3);
  if (luz > 0) { tx.globalAlpha = 0.25 * luz; tx.fillStyle = '#fff3d6'; tx.beginPath(); tx.moveTo(jx, jy + jh); tx.lineTo(jx + jw, jy + jh); tx.lineTo(jx + jw + 50, chao); tx.lineTo(jx - 20, chao); tx.fill(); tx.globalAlpha = 1; }
  R(0, chao, TW, TH - chao, '#2a2140');
  // dois colonos: um empurra o vidro no trilho, o outro olha a colônia pela janela nova e comemora
  const a = colonoQualquer(3), b2 = colonoQualquer(4), feliz = k > 0.7;
  ator(a.pal, { x: jx - 4, chao, dir: 1, maoF: { x: jx + 6, y: Math.max(jy + 20, vy + jh - 10) }, maoT: { x: jx + 2, y: Math.max(jy + 30, vy + jh) } }, t, 3);
  ator(b2.pal, { x: jx + jw - 20, chao, dir: -1, alegre: feliz, pulo: feliz ? Math.abs(Math.sin(t * 6)) * 6 : 0,
                 maoF: feliz ? { x: jx + jw - 26, y: chao - 70 } : null }, t, 3);
  return placaEtapa('JANELAS BLINDADAS', cena, t);
}
// ================================================================== ep. 10: fim do Módulo de Comando + base do Gerador
// Tudo exclusivo (pedido do dono): mesa de controle acendendo, Lia fechando a cúpula, fila no telescópio vendo a Terra;
// a base do Gerador de Oxigênio é aplainada por um ROLO VIBRATÓRIO e IMPRESSA em concreto de enxofre por um pórtico.
function telaT(x, y, w, h, tipo, t, liga) {   // monitor da mesa: apagado → chiado → conteúdo
  R(x - 2, y - 2, w + 4, h + 4, '#4a4466'); R(x, y, w, h, '#0b0916');
  if (liga <= 0) return;
  if (liga < 0.35) { for (let i = 0; i < 14; i++) R(x + hashT(i, Math.floor(t * 20)) * (w - 2), y + hashT(i + 7, Math.floor(t * 20)) * (h - 2), 2, 1, '#6b6f86'); return; }
  const cor = ['#3fd0c9', '#4ed37a', '#ffc83d', '#8fe6ff'][tipo % 4];
  if (tipo % 4 === 0) {   // gráfico subindo
    for (let i = 0; i < w - 6; i += 3) R(x + 3 + i, y + h - 4 - (Math.sin(i * 0.3 + t * 3) * 0.3 + 0.5) * (h - 10) * (i / w), 2, 2, cor);
  } else if (tipo % 4 === 1) {   // radar girando
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 - 3, a = t * 2.5;
    for (let q = 0; q < 1; q += 0.08) R(cx + Math.cos(a) * r * q - 1, cy + Math.sin(a) * r * q - 1, 2, 2, cor);
    R(cx + Math.cos(1.3) * r * 0.6, cy + Math.sin(1.3) * r * 0.6, 3, 3, '#ffffff');
  } else if (tipo % 4 === 2) {   // mapinha da colônia com pontos
    for (let i = 0; i < 9; i++) R(x + 4 + hashT(i, 31) * (w - 10), y + 4 + hashT(i, 32) * (h - 10), 3, 3, i === 0 && Math.floor(t * 3) % 2 ? '#ffffff' : cor);
  } else {   // texto rolando
    for (let i = 0; i < 4; i++) R(x + 4, y + 4 + i * 6, (w - 10) * (0.4 + 0.6 * hashT(i + Math.floor(t * 2), 33)), 2, cor);
  }
}
function tomadaCmdPainel(t, k, cena) {
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a162b');
  for (let x = 0; x < TW; x += 45) R(x, 0, 3, TH * 0.7, '#231e3a');               // nervuras dos arcos por dentro
  const chao = TH * 0.78;
  R(0, chao, TW, TH - chao, '#2a2140'); for (let x = 0; x < TW; x += 30) R(x, chao, 1, TH - chao, '#352a52');
  // mesa de controle, de lado
  const mx = 50, my = chao - 70, mw = 200;
  R(mx, my + 26, mw, 44, '#4a4466'); R(mx, my + 26, mw, 4, '#6b6f86');
  tx.fillStyle = '#3a3258'; tx.beginPath(); tx.moveTo(mx, my + 26); tx.lineTo(mx + 14, my); tx.lineTo(mx + mw, my); tx.lineTo(mx + mw, my + 26); tx.fill();
  for (let i = 0; i < 12; i++) R(mx + 18 + i * 15, my + 10, 6, 4, k > 0.35 + i * 0.03 ? ['#e04f5f', '#4ed37a', '#ffc83d'][i % 3] : '#2a2140');   // botões
  // cabos chegando do chão pela esquerda até a mesa (o feixe vai sendo puxado)
  const cabo = saida(clamp(k / 0.35));
  for (let c = 0; c < 3; c++) {
    const cor = ['#e2603b', '#3fd0c9', '#ffc83d'][c];
    for (let q = 0; q < cabo; q += 0.01) { const x = lerp(-10, mx + 10 + c * 6, q), y = chao - 4 - c * 3 - Math.sin(q * Math.PI) * 10 * (1 - q); R(x, y, 3, 3, cor); }
  }
  // fileira de telas acima da mesa, acendendo uma por uma
  const tw = 52, th = 38;
  for (let i = 0; i < 6; i++) {
    const x = 20 + (i % 3) * (tw + 22) + (i >= 3 ? 12 : 0), y = 150 + Math.floor(i / 3) * (th + 18);
    telaT(x, y, tw, th, i, t, clamp((k - 0.38 - i * 0.07) / 0.12));
  }
  const luz = clamp((k - 0.45) / 0.4);   // brilho das telas na sala
  if (luz > 0) { tx.globalAlpha = 0.16 * luz; R(0, 140, TW, 130, '#3fd0c9'); tx.globalAlpha = 1; }
  // colono agachado ligando o conector; depois levanta e comemora com o tablet
  const c = colonoQualquer(5), px = mx + 30, liga = k > 0.35;
  const r = ator(c.pal, liga
    ? { x: px, chao, dir: 1, alegre: k > 0.8, pulo: k > 0.8 ? Math.abs(Math.sin(t * 6)) * 6 : 0, maoF: { x: px + 14, y: chao - 60 } }
    : { x: px, chao, dir: -1, agacha: 0.8, maoF: { x: px - 16, y: chao - 8 }, maoT: { x: px - 10, y: chao - 10 } }, t, 3);
  if (liga) ferramentaT('tablet', r.maoF, r.cotF, t, 3);
  else if (Math.floor(t * 8) % 3 === 0) for (let i = 0; i < 4; i++) R(px - 20 + hashT(i, Math.floor(t * 8)) * 8, chao - 12 + hashT(i + 5, Math.floor(t * 8)) * 6, 2, 2, COR.ouro);
  return placaEtapa('MESA DE CONTROLE', cena, t, 160);
}
function tomadaCmdCupula(t, k, cena) {
  // fim de tarde no teto do módulo: as duas metades da cúpula fecham, a fresta abre e o telescópio sobe e mira o céu
  TREMOR = 0;
  ceuT(0.45 + k * 0.35);
  for (let i = 0; i < 40; i++) if (hashT(i, 91) < k) R(hashT(i, 92) * TW, hashT(i, 93) * TH * 0.45, 1, 1, '#ffffff');
  dunasLonge(t, 0.62, ['#7a3a2a', '#5a2a1a']);
  const teto = TH * 0.66, cx = TW * 0.58, raio = 64;
  R(0, teto, TW, TH - teto, '#c9ced9'); R(0, teto, TW, 4, '#eef0f8');
  for (let x = 6; x < TW; x += 40) R(x, teto + 10, 30, 2, '#9aa0b5');
  R(cx - raio - 6, teto - 10, raio * 2 + 12, 10, '#6b6f86');                       // anel da base
  // metades da cúpula: giram de abertas (tombadas para fora) até fechadas
  const fecha = suave(clamp(k / 0.4));
  for (const s of [-1, 1]) {
    tx.save(); tx.translate(cx + s * raio, teto - 10); tx.rotate(s * (1 - fecha) * 1.1);
    tx.fillStyle = s < 0 ? '#d2d5e2' : '#eef0f8'; tx.beginPath();
    tx.moveTo(-s * raio, 0); tx.arc(-s * raio, 0, raio, s < 0 ? Math.PI : -Math.PI / 2, s < 0 ? -Math.PI / 2 : 0); tx.lineTo(-s * raio, 0); tx.fill();
    tx.restore();
  }
  // fresta abrindo + tubo do telescópio subindo e virando para o céu
  const abre = clamp((k - 0.5) / 0.2), sobe = suave(clamp((k - 0.62) / 0.3));
  if (abre > 0) R(cx - 8 * abre, teto - 10 - raio, 16 * abre, raio - 4, '#1b1530');
  if (sobe > 0) {
    const ang = -Math.PI / 2 + 0.5 * sobe, L = 30 + 46 * sobe, b = { x: cx, y: teto - 40 };
    for (let i = 0; i < L; i += 2) R(b.x + Math.cos(ang) * i - 5, b.y + Math.sin(ang) * i - 5, 10, 10, i > L - 8 ? '#2a2140' : '#9aa0b5');
    const ponta = { x: b.x + Math.cos(ang) * L, y: b.y + Math.sin(ang) * L };
    if (k > 0.9) { tx.globalAlpha = 0.5; R(ponta.x - 2, ponta.y - 2, 5, 5, '#bff8ff'); tx.globalAlpha = 1; }
  }
  // Lia no teto, ao lado da cúpula: aperta a trava e depois aponta para o céu
  const xl = cx - raio - 34, aponta = k > 0.55;
  const r = ator(FUNDADOR_PAL.lia, aponta
    ? { x: xl, chao: teto, dir: 1, alegre: k > 0.85, cabeca: -4, maoF: { x: xl + 40, y: teto - 110 } }
    : { x: xl, chao: teto, dir: 1, maoF: { x: cx - raio - 4 + Math.sin(t * 8) * 2, y: teto - 18 }, maoT: { x: cx - raio - 8, y: teto - 14 } }, t, 3);
  if (!aponta) ferramentaT('chave', r.maoF, r.cotF, t, 3);
  return placaEtapa('CÚPULA DO TELESCÓPIO', cena, t);
}
function tomadaCmdTerra(t, k) {
  // noite: fila de colonos na porta do Módulo de Comando → a vista pela ocular: a Terra, um pontinho azul
  TREMOR = 0;
  if (k < 0.5) {
    const g = tx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#0d0a1c'); g.addColorStop(1, '#3a2342');
    tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 70; i++) R(hashT(i, 101) * TW, hashT(i, 102) * TH * 0.5, 1, 1, i % 9 ? '#ffffff' : '#8fe6ff');
    const chao = TH * 0.7;
    chaoT(chao, '#5a2a1a', '#3d1b12');
    // o módulo à direita, janelas acesas, porta aberta e o telescópio no teto
    const bx = TW * 0.6, bw = 120, bh = 100;
    R(bx, chao - bh, bw, bh, '#c9ced9'); R(bx, chao - bh, bw, 5, '#eef0f8');
    for (let i = 0; i < 3; i++) R(bx + 14 + i * 34, chao - bh + 20, 20, 14, '#ffe58a');
    R(bx + 10, chao - 46, 24, 46, '#2a2140'); tx.globalAlpha = 0.3; R(bx - 20, chao - 4, 50, 4, '#ffe58a'); tx.globalAlpha = 1;
    tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(bx + bw - 30, chao - bh, 22, Math.PI, 0); tx.fill();
    seg({ x: bx + bw - 30, y: chao - bh - 10 }, { x: bx + bw - 4, y: chao - bh - 44 }, 6, '#9aa0b5');
    // a fila: todos dão um passinho; um aponta para o céu, o último fica curioso
    const passo = clamp(k / 0.5);
    for (let i = 0; i < 5; i++) {
      const c = colonoQualquer(i + 20), x = bx - 6 - i * 30 + passo * 14, anda = passo < 0.4;
      const r = ator(c.pal, { x, chao, dir: 1, anda: anda ? t * 10 + i : null, cabeca: i === 2 ? -5 : 0, alegre: i % 2 === 0,
        maoF: i === 2 ? { x: x + 20, y: chao - 100 } : null }, t, 2.6);
      if (i === 4) bolha('?', r.cab.x, r.cab.y - 12, passo - 0.2, '#ffffff', 44);
    }
    return () => texto('FILA DO TELESCÓPIO', W / 2, 220, 40, COR.ouro, { maxW: W - 140 });
  }
  // vista pela ocular: círculo com estrelas, a Terra azul (e a Lua) entrando em foco
  const q = clamp((k - 0.5) / 0.5), foco = saida(clamp(q / 0.4));
  R(0, 0, TW, TH, '#000000');
  const cx = TW / 2, cy = TH * 0.48, rr = 110;
  tx.save(); tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.clip();
  R(0, 0, TW, TH, '#05040c');
  for (let i = 0; i < 50; i++) R(cx - rr + hashT(i, 111) * rr * 2, cy - rr + hashT(i, 112) * rr * 2, 1, 1, '#ffffff');
  const ex = cx + 10 + (1 - foco) * 18, ey = cy - 6 - (1 - foco) * 10, er = 3 + foco * 3;
  tx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 3); tx.fillStyle = '#6fb8ff'; tx.beginPath(); tx.arc(ex, ey, er + 6, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  tx.fillStyle = '#3f8efc'; tx.beginPath(); tx.arc(ex, ey, er, 0, Math.PI * 2); tx.fill();
  R(ex - 2, ey - 2, 2, 2, '#4ed37a'); R(ex + 1, ey - er + 1, 2, 1, '#ffffff');
  R(ex + 18, ey + 6, 2, 2, '#c9ced9');                                            // a Lua
  tx.strokeStyle = 'rgba(63,208,201,0.35)'; tx.lineWidth = 1; tx.beginPath(); tx.moveTo(cx - rr, cy); tx.lineTo(cx + rr, cy); tx.moveTo(cx, cy - rr); tx.lineTo(cx, cy + rr); tx.stroke();
  tx.restore();
  tx.strokeStyle = '#2a2140'; tx.lineWidth = 8; tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.stroke();
  return () => {
    texto('A TERRA', W / 2, 220, 48, '#8fe6ff', { maxW: W - 140 });
    if (q > 0.4) texto('NOSSA CASA, LÁ LONGE', W / 2, (cy + rr + 30) * TE, 28, '#ffffff', { maxW: W - 140 });
  };
}
// % da fundação: corre por toda a janela da fundação (rolo + impressora), de 0 a 15
function pctFund(t) { return FUND ? Math.round(lerp(0, ((FUND.c.progresso || [0, 0.15])[1]) * 100, clamp((t - FUND.ini) / (FUND.fim - FUND.ini)))) : 0; }
let CENA_TOMADA = null;   // a cena da tomada que está sendo desenhada (desenharTomada)
function placaFund(rot, t, cor = COR.ouro) {
  // ep. 18: a fundação pode vir DENTRO da missão (obra começando do zero, sem cena "fundacao"): o nome e o %
  // saem da própria cena da missão
  const dentro = !FUND && CENA_TOMADA && CENA_TOMADA.tipo === 'missao';
  const nomeObra = dentro ? ((EP.mundo.obras.find((o) => o.slug === EP.missao_obra) || {}).nome || 'OBRA') : null;
  const obra = (nomeObra || (FUND && FUND.c.obra_nome) || 'PRÓXIMA OBRA').toUpperCase(), pct = dentro ? pctDaEtapa(CENA_TOMADA, t) : pctFund(t);
  return () => { texto(obra, W / 2, 230, 38, COR.agua, { maxW: W - 120 }); texto(rot, W / 2, 296, 30, cor, { maxW: W - 120 }); texto(pct + '%', W / 2, 400, 90, COR.ouro); };
}
function tomadaOxiRolo(t, k) {
  // o rolo vibratório (tambor com garras) atravessa o terreno: à frente pedras e calombos, atrás chão liso e claro
  ceuT(); dunasLonge(t, 0.5);
  const chao = TH * 0.66, rx = lerp(TW + 40, -30, suave(k));
  R(0, chao + 30, TW, TH - chao, '#a24c30');
  for (let x = 0; x < TW; x += 2) {
    const liso = x > rx + 26, h = liso ? 0 : Math.abs(Math.sin(x * 0.11) * 7 + Math.sin(x * 0.037 + 1) * 5);
    R(x, chao - h, 2, 32 + h, liso ? '#c26a45' : '#a24c30');
    if (liso && x % 14 === 0) R(x, chao + 2, 8, 1, '#d98660');                   // marcas do tambor no chão liso
  }
  for (let i = 0; i < 10; i++) { const x = hashT(i, 121) * TW; if (x < rx - 10) R(x, chao - 10 - (i % 3) * 2, 6 + (i % 3) * 2, 6, '#7a3420'); }   // pedras à frente
  // o rolo: tambor que vibra + chassi + cabine robótica (sem motorista: luz giratória)
  TREMOR = 0.25;
  const vib = Math.sin(t * 60) * 1.2, ty = chao - 20 + vib;
  tx.fillStyle = '#ffc83d'; tx.beginPath(); tx.arc(rx, ty, 20, 0, Math.PI * 2); tx.fill();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - t * 4; R(rx + Math.cos(a) * 18 - 2, ty + Math.sin(a) * 18 - 2, 5, 5, '#a8841f'); }
  R(rx - 4, ty - 4, 8, 8, '#4a4466');
  R(rx + 10, chao - 46, 60, 14, '#e0a920'); R(rx + 36, chao - 70, 30, 24, '#4a4466'); R(rx + 40, chao - 66, 22, 12, '#8fe6ff');
  R(rx + 58, chao - 32, 22, 22, '#2a2140'); R(rx + 64, chao - 26, 10, 10, '#9aa0b5');
  R(rx + 48, chao - 76, 6, 6, Math.floor(t * 4) % 2 ? '#ff8a5c' : '#e04f5f');
  for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; tx.globalAlpha = 0.6 * (1 - q); R(rx - 24 - q * 14, ty - 6 + i * 6, 6, 1, '#ffffff'); tx.globalAlpha = 1; }   // ondas da vibração
  for (let i = 0; i < 6; i++) { const q = (t * 1.5 + i / 6) % 1; tx.globalAlpha = 0.5 * (1 - q); R(rx + 70 + q * 30, chao - 8 - q * 20, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }   // poeira
  // dois colonos: um tira as pedras grandes da frente para o carrinho, outro confere com a régua no chão liso
  const c0 = colonoQualquer(7), c1 = colonoQualquer(8);
  const xa = Math.max(50, rx - 90), sobe = Math.sin(t * 3) > 0;
  const ra = ator(c0.pal, { x: xa, chao: chao - 2, dir: -1, agacha: sobe ? 0 : 0.7, maoF: sobe ? { x: xa - 10, y: chao - 72 } : { x: xa - 14, y: chao - 8 } }, t, 2.6);
  R(ra.maoF.x - 4, ra.maoF.y - 4, 8, 7, '#7a3420');
  R(xa - 44, chao - 18, 24, 12, '#6b6f86'); R(xa - 42, chao - 6, 5, 5, '#2a2140'); R(xa - 26, chao - 6, 5, 5, '#2a2140');   // carrinho
  const xb = Math.min(TW - 20, rx + 120);
  const rb = ator(c1.pal, { x: xb, chao, dir: -1, maoF: { x: xb - 12, y: chao - 40 }, maoT: { x: xb - 8, y: chao - 46 } }, t, 2.6);
  seg({ x: rb.maoF.x, y: chao - 64 }, { x: rb.maoF.x, y: chao }, 2, '#eef0f8');
  for (let y = chao - 60; y < chao; y += 10) R(rb.maoF.x - 1, y, 3, 4, '#e04f5f');
  return placaFund('APLAINANDO O TERRENO', t);
}
function tomadaOxiImpressora(t, k) {
  // pórtico sobre trilhos: o bico vai e volta derramando enxofre derretido com areia (laranja quente → ocre frio);
  // as camadas sobem; um colono alimenta o funil com sacos de enxofre; no fim, a base pronta
  TREMOR = 0;
  ceuT(0.15); dunasLonge(t, 0.48);
  const chao = TH * 0.68;
  R(0, chao, TW, TH - chao, '#c26a45'); for (let x = 0; x < TW; x += 14) R(x, chao + 2, 8, 1, '#d98660');
  const b0 = 60, b1 = TW - 46, alt = 7, total = 7;
  const feitas = Math.min(total, k * (total + 0.6));
  const ccam = Math.floor(feitas), frac = feitas - ccam;
  for (let i = 0; i < Math.min(ccam, total); i++) { R(b0, chao - (i + 1) * alt, b1 - b0, alt, i % 2 ? '#c9a24a' : '#b8913f'); R(b0, chao - (i + 1) * alt, b1 - b0, 1, '#dcb85e'); }
  const ida = ccam % 2 === 0, cab = ccam < total ? (ida ? lerp(b0, b1, frac) : lerp(b1, b0, frac)) : (b0 + b1) / 2;
  if (ccam < total) {   // a camada de agora: quente perto do bico
    const ya = chao - (ccam + 1) * alt, x0 = ida ? b0 : cab, x1 = ida ? cab : b1;
    for (let x = x0; x < x1; x += 2) { const quente = clamp(1 - Math.abs(x - cab) / 50); R(x, ya, 2, alt, quente > 0.5 ? '#ff8a3d' : quente > 0.1 ? '#e0a920' : '#b8913f'); }
    tx.globalAlpha = 0.3; for (let i = 0; i < 4; i++) R(cab - 6 + Math.sin(t * 9 + i) * 3, ya - 10 - i * 6 - ((t * 20) % 6), 3, 4, '#fff0c0'); tx.globalAlpha = 1;   // calor
  }
  // trilhos + pórtico
  R(10, chao - 2, TW - 20, 3, '#6b6f86');
  const topo = chao - 150;
  for (const px of [b0 - 20, b1 + 16]) { R(px, topo, 6, chao - topo, '#e2603b'); for (let y = topo + 10; y < chao; y += 20) R(px - 2, y, 10, 2, '#a83d22'); R(px - 6, chao - 8, 18, 8, '#4a4466'); }
  R(b0 - 22, topo, b1 - b0 + 44, 8, '#e2603b'); R(b0 - 22, topo, b1 - b0 + 44, 2, '#ff8a5c');
  const bocalY = chao - (ccam + 1) * alt - 6;
  R(cab - 10, topo + 8, 20, 12, '#4a4466');                                       // carro do bico
  R(cab - 3, topo + 20, 6, bocalY - topo - 20, '#9aa0b5');                        // tubo telescópico
  R(cab - 5, bocalY - 4, 10, 6, '#2a2140');
  if (ccam < total) for (let i = 0; i < 3; i++) R(cab - 1, bocalY + 1 + ((t * 30 + i * 3) % 6), 3, 3, '#ff8a3d');
  // funil + colono despejando o saco amarelo (enxofre) do alto da plataforma
  const fx = 30, fy = topo - 30;
  tx.fillStyle = '#9aa0b5'; tx.beginPath(); tx.moveTo(fx - 18, fy); tx.lineTo(fx + 18, fy); tx.lineTo(fx + 4, fy + 26); tx.lineTo(fx - 4, fy + 26); tx.fill();
  seg({ x: fx, y: fy + 26 }, { x: b0 - 20, y: topo + 4 }, 3, '#6b6f86');
  const c = colonoQualquer(9), xc = fx + 2, chaoC = fy - 4;
  void c;
  const vira = Math.sin(t * 2.4) > 0.2;
  const xp = fx + 40, chP = topo + 40;
  R(xp - 20, chP, 40, 4, '#ffc83d'); for (let y = chP + 4; y < chao - 4; y += 16) { seg({ x: xp - 16, y }, { x: xp + 16, y: y + 16 }, 2, '#e0a920'); seg({ x: xp + 16, y }, { x: xp - 16, y: y + 16 }, 2, '#e0a920'); }
  const r = ator(colonoQualquer(9).pal, { x: xp, chao: chP, dir: -1, maoF: { x: fx + 10, y: fy - (vira ? 4 : 20) }, maoT: { x: fx + 16, y: fy - (vira ? 0 : 16) } }, t, 2.4);
  R(r.maoF.x - 8, r.maoF.y - 10, 14, 12, '#f2d64b'); R(r.maoF.x - 8, r.maoF.y - 10, 14, 2, '#fff09a');
  if (vira) for (let i = 0; i < 5; i++) R(fx - 4 + hashT(i, Math.floor(t * 12)) * 8, fy - 4 + ((t * 40 + i * 4) % 22), 2, 2, '#f2d64b');
  void xc; void chaoC;
  // segundo colono confere a temperatura da camada com o scanner
  const x2 = b1 - 30;
  const r2 = ator(colonoQualquer(10).pal, { x: x2, chao: TH - 20, dir: -1, maoF: { x: x2 - 16, y: TH - 60 } }, t, 2.6);
  ferramentaT('scanner', r2.maoF, r2.cotF, t, 2.6);
  const pronta = ccam >= total;
  return placaFund(pronta ? 'BASE PRONTA!' : 'IMPRIMINDO A BASE · CAMADA ' + Math.min(total, ccam + 1), t, pronta ? COR.ok : COR.ouro);
}
// ================================================================== ep. 11+: Gerador de Oxigênio (etapas exclusivas)
// Nada de guindaste, aranha, solda ou placa na ventosa: cilindros ERGUIDOS por bolsas de ar, pilha de cerâmica
// montada por braço de bancada dentro de uma tenda limpa, tubos testados com espuma e o "nariz" que puxa o ar de Marte.
function cilindroT(x, base, h, cor = '#eef0f8', faixa = '#4ed37a') {   // cilindro de pé: corpo + faixa verde + tampa
  R(x - 9, base - h, 18, h, cor); R(x - 9, base - h, 4, h, '#ffffff'); R(x + 5, base - h, 4, h, '#c9ced9');
  R(x - 9, base - h * 0.55, 18, 5, faixa); R(x - 5, base - h - 6, 10, 6, '#6b6f86'); R(x - 2, base - h - 10, 4, 4, '#4a4466');
}
function tomadaOxiCilindros(t, k, cena) {
  // um cilindro deitado no carrinho; bolsas de ar laranja embaixo dele INFLAM e o põem de pé, ao lado dos já erguidos
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.5);
  const chao = TH * 0.7;
  R(0, chao, TW, TH - chao, '#b9915a'); R(0, chao, TW, 3, '#d6b277');               // a base impressa (ep. 10)
  const prontos = 2 + Math.floor(clamp(k) * 2);
  for (let i = 0; i < prontos; i++) cilindroT(TW - 40 - i * 26, chao, 96);
  // o cilindro novo gira de deitado (ang 0) para de pé (ang 1) sobre a quina, empurrado pelas bolsas
  const sobe = suave(clamp((k - 0.25) / 0.5)), px = TW - 40 - prontos * 26, L = 96;
  const ang = (1 - sobe) * (Math.PI / 2);
  tx.save(); tx.translate(px + 9, chao); tx.rotate(-ang);
  R(-18, -L, 18, L, '#eef0f8'); R(-18, -L, 4, L, '#ffffff'); R(-18, -L * 0.55, 18, 5, '#4ed37a'); R(-14, -L - 6, 10, 6, '#6b6f86');
  tx.restore();
  // as bolsas de ar: enchem (pulsando) debaixo do cilindro deitado, murcham quando ele assenta
  const enche = clamp(k / 0.3) * (1 - clamp((k - 0.8) / 0.15));
  for (let i = 0; i < 3; i++) {
    const bx = px - 70 + i * 26, bh = 4 + enche * (10 + i * 8) + Math.sin(t * 10 + i) * enche;
    R(bx, chao - bh, 22, bh, '#ff8a3d'); R(bx, chao - bh, 22, 2, '#ffc08a'); R(bx + 9, chao - bh - 3, 4, 3, '#4a4466');
  }
  // mangueira até o compressorzinho; colono no gatilho do ar, outro firmando a ponta com a mão
  R(30, chao - 22, 34, 22, '#4a4466'); R(34, chao - 18, 10, 6, Math.floor(t * 5) % 2 ? '#4ed37a' : '#2a2140');
  seg({ x: 64, y: chao - 6 }, { x: px - 70, y: chao - 4 }, 2, '#2a2140');
  const a = colonoQualquer(11), b = colonoQualquer(12);
  ator(a.pal, { x: 82, chao, dir: 1, maoF: { x: 60, y: chao - 18 }, maoT: { x: 56, y: chao - 14 } }, t, 2.6);
  const xb = px - 40;
  ator(b.pal, { x: xb, chao, dir: 1, agacha: 0.4, maoF: { x: px + 4 - Math.sin(ang) * 60, y: chao - Math.cos(ang) * 60 - 8 } }, t, 2.6);
  if (sobe > 0.97 && Math.floor(t * 4) % 2) R(px - 6, chao - 4, 30, 3, '#ffffff');   // "tum": assentou
  return placaEtapa('TANQUES DE OXIGÊNIO', cena, t);
}
function tomadaOxiCeramica(t, k, cena) {
  // dentro de uma tenda limpa (luz azulada): o braço de bancada empilha placas de cerâmica, finas, uma por uma;
  // no fim a caixa fecha e esquenta até brilhar laranja (a reação precisa de 800 graus)
  TREMOR = 0;
  R(0, 0, TW, TH, '#16203a');
  for (let x = 0; x < TW; x += 22) R(x, 0, 2, TH, '#1c2848');                      // a lona da tenda
  const mesa = TH * 0.72;
  R(20, mesa, TW - 40, 10, '#9aa0b5'); R(20, mesa, TW - 40, 2, '#eef0f8'); R(30, mesa + 10, 8, TH - mesa, '#4a4466'); R(TW - 38, mesa + 10, 8, TH - mesa, '#4a4466');
  const total = 12, feitas = Math.min(total, Math.floor(clamp(k / 0.7) * total)), sx = TW * 0.55;
  for (let i = 0; i < feitas; i++) { R(sx - 30, mesa - 6 - i * 6, 60, 4, i % 2 ? '#e8e2d0' : '#d6ccb0'); R(sx - 30, mesa - 2 - i * 6, 60, 2, '#3fd0c9'); }
  // o braço: base na esquerda, pega a placa na pilha de reserva e leva até o topo
  const pegando = (k / 0.7 * total) % 1, carrega = feitas < total;
  const res = { x: 70, y: mesa - 30 }, top = { x: sx, y: mesa - 14 - feitas * 6 };
  const q = pegando < 0.5 ? suave(pegando * 2) : 1 - suave((pegando - 0.5) * 2);
  const mao = carrega ? { x: lerp(res.x, top.x, q), y: lerp(res.y, top.y, q) - Math.sin(q * Math.PI) * 30 } : { x: sx - 60, y: mesa - 120 };
  for (let i = 0; i < 5; i++) R(56, mesa - 8 - i * 5, 30, 4, '#e8e2d0');           // a reserva de placas
  const ombro = { x: 110, y: mesa - 70 };
  R(100, mesa - 70, 20, 70, '#e2603b');
  const j = ik(ombro, mao, 60, 60, 1); seg(ombro, j.meio, 6, '#ffc83d'); seg(j.meio, j.fim, 5, '#ffc83d');
  R(mao.x - 6, mao.y - 2, 12, 4, '#4a4466'); if (carrega && q > 0.05 && q < 0.95) R(mao.x - 30, mao.y + 2, 60, 4, '#e8e2d0');
  // fecha a caixa e esquenta
  const fecha = clamp((k - 0.72) / 0.1), quente = clamp((k - 0.82) / 0.15);
  if (fecha > 0) { const h = 14 + total * 6; R(sx - 36, mesa - h * fecha, 72, h * fecha, '#6b6f86'); R(sx - 36, mesa - h * fecha, 72, 3, '#9aa0b5'); }
  if (quente > 0) { tx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6); R(sx - 46, mesa - 100, 92, 100, '#ff8a3d'); tx.globalAlpha = 1; R(sx - 14, mesa - 50, 28, 6, quente > 0.6 ? '#ffc83d' : '#ff8a3d'); }
  // a cientista de jaleco em cima do traje confere no tablet (é quem programou o braço)
  const c = colonoQualquer(13), xc = TW - 50;
  const r = ator(c.pal, { x: xc, chao: TH - 10, dir: -1, alegre: quente > 0.8, maoF: { x: xc - 18, y: TH - 70 } }, t, 3);
  ferramentaT('tablet', r.maoF, r.cotF, t, 3);
  return () => { placaEtapa(quente > 0 ? 'AQUECENDO A 800 GRAUS' : 'PILHA DE CERÂMICA', cena, t, 210)(); };
}
function tomadaOxiTubos(t, k, cena) {
  // close nas juntas da tubulação: a colona passa espuma com o pincel em cada junta; numa delas bolhas crescem (vazamento!)
  // → aperta a abraçadeira → a espuma para de borbulhar → próxima junta
  TREMOR = 0;
  R(0, 0, TW, TH, '#3a2342'); dunasLonge(t, 0.3, ['#5a2a1a', '#4a2218']);
  const ty = TH * 0.5;
  R(0, ty - 10, TW, 20, '#c98b4a'); R(0, ty - 10, TW, 4, '#f0b878'); R(0, ty + 8, TW, 2, '#8a5a2a');   // tubo de cobre
  const juntas = [60, 140, 220];
  const ativa = Math.min(2, Math.floor(k * 3)), kk = (k * 3) % 1;
  juntas.forEach((jx, i) => {
    R(jx - 6, ty - 14, 12, 28, '#9aa0b5'); R(jx - 6, ty - 14, 12, 3, '#eef0f8');                  // abraçadeira
    if (i < ativa) { tx.globalAlpha = 0.7; R(jx - 10, ty - 16, 20, 4, '#eef0f8'); tx.globalAlpha = 1; R(jx - 3, ty - 26, 6, 6, '#4ed37a'); }   // ok
  });
  const jx = juntas[ativa], vaza = ativa === 1;
  const espuma = clamp(kk / 0.35);
  tx.globalAlpha = 0.8; R(jx - 10, ty - 16, 20 * espuma, 5, '#eef0f8'); tx.globalAlpha = 1;
  const aperto = clamp((kk - 0.6) / 0.2);
  if (vaza && espuma > 0.5) {   // bolhas crescendo e estourando, até o aperto
    const forca = 1 - aperto;
    for (let i = 0; i < 6; i++) { const f = (t * 1.5 + i / 6) % 1, r = (2 + f * 7) * forca; if (r > 1) { tx.strokeStyle = '#eef0f8'; tx.lineWidth = 1; tx.beginPath(); tx.arc(jx - 6 + i * 3, ty - 18 - f * 18, r, 0, Math.PI * 2); tx.stroke(); } }
  }
  const c = colonoQualquer(14), px = jx - 34;
  R(0, ty + 46, TW, TH - ty - 46, '#2a1d30'); R(0, ty + 46, TW, 2, '#4a3450');   // passarela logo abaixo do tubo
  const r = ator(c.pal, { x: px, chao: ty + 46, dir: 1, maoF: { x: jx - 4 + Math.sin(t * 10) * 3 * (1 - aperto), y: ty - 18 }, maoT: { x: jx - 12, y: ty - 10 } }, t, 3);
  ferramentaT(vaza && kk > 0.55 ? 'chave' : 'escova', r.maoF, r.cotF, t, 3);
  if (vaza && espuma > 0.5 && aperto < 0.3) bolha('!', r.cab.x, r.cab.y - 14, espuma - 0.5, '#ff8a5c', 48);
  if (ativa === 2 && kk > 0.7) R(jx - 3, ty - 26, 6, 6, '#4ed37a');
  return placaEtapa(vaza && aperto < 1 ? 'VAZAMENTO NA JUNTA 2' : 'TESTE DE VAZAMENTO', cena, t, 200);
}
function tomadaOxiFiltro(t, k, cena) {
  // o "nariz" do gerador: uma tomada de ar com filtro de malha; a hélice começa a girar, a poeira gruda no filtro
  // e o ar limpo (CO2, em azul) entra pelo tubo; no fim o filtro sacode sozinho e solta a poeira
  ceuT(0, 0.2); dunasLonge(t, 0.52);
  const chao = TH * 0.72;
  chaoT(chao, '#b9915a', '#9a7748');
  const fx = TW * 0.42, fy = chao - 120, fw = 90, fh = 90;
  R(fx - 8, fy - 8, fw + 16, fh + 16, '#4a4466'); R(fx, fy, fw, fh, '#1b1530');
  const gira = suave(clamp(k / 0.3)), ang = t * 14 * gira;
  for (let p = 0; p < 4; p++) { const a = ang + p * Math.PI / 2; seg({ x: fx + fw / 2, y: fy + fh / 2 }, { x: fx + fw / 2 + Math.cos(a) * 36, y: fy + fh / 2 + Math.sin(a) * 36 }, 6, '#9aa0b5'); }
  // a malha do filtro, ficando cor de ferrugem com a poeira presa
  const suja = clamp((k - 0.2) / 0.55) * (1 - clamp((k - 0.82) / 0.1));
  for (let x = fx; x < fx + fw; x += 6) R(x, fy, 1, fh, suja > 0.4 ? '#a24c30' : '#6b6f86');
  for (let y = fy; y < fy + fh; y += 6) R(fx, y, fw, 1, suja > 0.4 ? '#a24c30' : '#6b6f86');
  tx.globalAlpha = 0.5 * suja; R(fx, fy, fw, fh, '#c4643c'); tx.globalAlpha = 1;
  // poeira vindo do deserto até a malha
  if (gira > 0.5) for (let i = 0; i < 14; i++) { const q = (t * 0.9 + i / 14) % 1; R(lerp(-10, fx, q), fy + hashT(i, 141) * fh + Math.sin(q * 6 + i) * 6, 2, 2, '#e8b48c'); }
  // o ar limpo (azul) entra pelo tubo até o gerador à direita
  R(fx + fw + 8, fy + fh / 2 - 6, TW - fx - fw, 12, '#9aa0b5');
  if (gira > 0.5) for (let i = 0; i < 6; i++) { const q = (t * 1.6 + i / 6) % 1; R(lerp(fx + fw + 10, TW, q), fy + fh / 2 - 2, 6, 4, '#8fe6ff'); }
  // sacudida que limpa o filtro (k > 0.82): poeira caindo e TREMOR
  const sacode = k > 0.82 && k < 0.92;
  TREMOR = sacode ? 0.3 : 0.05 * gira;
  if (k > 0.82) for (let i = 0; i < 18; i++) { const q = clamp((k - 0.82) / 0.15); R(fx + hashT(i, 142) * fw, fy + fh + q * (chao - fy - fh) * hashT(i, 143), 3, 3, '#a24c30'); }
  // colono com a lanterna olhando a malha, depois dá joinha
  const c = colonoQualquer(15), xc = fx - 40;
  const r = ator(c.pal, { x: xc, chao, dir: 1, alegre: k > 0.9, maoF: k > 0.9 ? { x: xc + 10, y: chao - 80 } : { x: xc + 22, y: fy + fh - 10 } }, t, 2.8);
  if (k <= 0.9) ferramentaT('lanterna', r.maoF, r.cotF, t, 2.8);
  return placaEtapa(k > 0.82 ? 'FILTRO SE LIMPA SOZINHO' : 'ENTRADA DE AR DE MARTE', cena, t, 200);
}
function tomadaOxiValvula(t, k, cena) {
  // Lia gira o volante vermelho; o ponteiro do medidor de O2 sai do zero e sobe; ela se vira para a câmera
  TREMOR = 0;
  R(0, 0, TW, TH, '#2a2140');
  const chao = TH * 0.82;
  R(0, chao, TW, TH - chao, '#3a3258');
  for (let i = 0; i < 4; i++) cilindroT(TW - 30 - i * 24, chao, 110, '#d2d5e2');
  R(0, TH * 0.42, TW * 0.7, 10, '#c98b4a');                                        // o tubo vem até a válvula
  const vx = TW * 0.42, vy = TH * 0.42 + 5, gira = suave(clamp((k - 0.1) / 0.45));
  R(vx - 6, vy - 26, 12, 26, '#6b6f86');
  for (let p = 0; p < 6; p++) { const a = gira * Math.PI * 3 + p * Math.PI / 3; seg({ x: vx, y: vy - 30 }, { x: vx + Math.cos(a) * 16, y: vy - 30 + Math.sin(a) * 16 }, 3, '#e04f5f'); }
  tx.strokeStyle = '#e04f5f'; tx.lineWidth = 3; tx.beginPath(); tx.arc(vx, vy - 30, 16, 0, Math.PI * 2); tx.stroke();
  // medidor redondo
  const mx = TW * 0.2, my = TH * 0.28, mr = 30, nivel = suave(clamp((k - 0.4) / 0.5));
  tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(mx, my, mr, 0, Math.PI * 2); tx.fill();
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.8 + i / 8 * Math.PI * 1.4; R(mx + Math.cos(a) * (mr - 5) - 1, my + Math.sin(a) * (mr - 5) - 1, 2, 2, i > 5 ? '#4ed37a' : '#2a2140'); }
  const ap = Math.PI * 0.8 + nivel * Math.PI * 1.2 + Math.sin(t * 20) * 0.03 * nivel;
  seg({ x: mx, y: my }, { x: mx + Math.cos(ap) * (mr - 8), y: my + Math.sin(ap) * (mr - 8) }, 2, '#e04f5f');
  R(mx - 3, my - 3, 6, 6, '#2a2140');
  if (nivel > 0.1) for (let i = 0; i < 4; i++) { const q = (t * 1.2 + i / 4) % 1; tx.globalAlpha = 0.6 * (1 - q); R(lerp(vx + 10, TW, q), vy - 2, 4, 4, '#8fe6ff'); tx.globalAlpha = 1; }
  const vira = k > 0.75;
  const r = ator(FUNDADOR_PAL.lia, { x: vx - 30, chao, dir: vira ? -1 : 1, alegre: k > 0.85,
    maoF: vira ? { x: vx - 50, y: chao - 90 } : { x: vx - 8 + Math.cos(gira * 9) * 6, y: vy - 34 + Math.sin(gira * 9) * 6 },
    maoT: vira ? null : { x: vx - 12, y: vy - 22 } }, t, 3.2);
  void r;
  return () => texto(nivel > 0.6 ? 'O2 SUBINDO' : 'A PRIMEIRA VÁLVULA', W / 2, 220, 42, nivel > 0.6 ? COR.ok : '#ffffff', { maxW: W - 120 });
}
function tomadaOxiPrimeiroAr(t, k) {
  // dentro do módulo: o painel troca "AR DA TERRA" por "AR DE MARTE"; um balão de festa enche no bico do gerador
  // e sobe até o teto, a colônia comemora em volta
  TREMOR = 0;
  R(0, 0, TW, TH, '#1e1a30');
  for (let x = 0; x < TW; x += 45) R(x, 0, 3, TH * 0.7, '#262040');
  const chao = TH * 0.8;
  R(0, chao, TW, TH - chao, '#2a2140');
  // painel no alto
  const troca = k > 0.35;
  R(40, 90, TW - 80, 44, '#0b0916'); R(40, 90, TW - 80, 3, '#4a4466');
  // balão: enche no bico e sobe
  const bx = TW * 0.5, enche = suave(clamp(k / 0.45)), sobe = suave(clamp((k - 0.5) / 0.4));
  R(bx - 6, chao - 40, 12, 40, '#9aa0b5'); R(bx - 2, chao - 46, 4, 6, '#4ed37a');
  const by = lerp(chao - 46 - 14 * enche, 160, sobe), br = 4 + 14 * enche;
  tx.fillStyle = '#4ed37a'; tx.beginPath(); tx.arc(bx, by - br, br, 0, Math.PI * 2); tx.fill();
  R(bx - br * 0.5, by - br * 1.6, 3, 3, '#bff8c8');
  if (sobe > 0) seg({ x: bx, y: by }, { x: bx + Math.sin(t * 3) * 4, y: by + 26 }, 1, '#eef0f8');
  // colonos em volta: pulam quando o balão sobe
  for (let i = 0; i < 4; i++) {
    const c = colonoQualquer(30 + i), x = [40, 90, TW - 90, TW - 40][i], feliz = sobe > 0.2;
    ator(c.pal, { x, chao, dir: x < bx ? 1 : -1, alegre: feliz, pulo: feliz ? Math.abs(Math.sin(t * 6 + i)) * 7 : 0, cabeca: -4, maoF: feliz ? { x: x + (x < bx ? 14 : -14), y: chao - 80 } : null }, t, 2.6);
  }
  return () => {
    texto(troca ? 'AR DE MARTE · 100%' : 'AR DA TERRA · RESERVA', W / 2, 112 * TE, 30, troca ? COR.ok : COR.ouro, { maxW: W - 160 });
    if (sobe > 0.5) texto('FEITO AQUI!', W / 2, 330, 56, '#ffffff', { maxW: W - 120 });
  };
}
// ================================================================== fundação da Oficina dos Robôs (ep. 11)
// Exclusiva: sem trator, rolo, impressora ou concreto. Dois robôs de carga puxam uma lâmina de aço como rodo;
// depois estacas de rosca são parafusadas no chão e as placas de grelha do piso encaixam por cima.
function robozinhoT(x, chao, t, dir = 1, cor = '#ffc83d') {   // robô de carga: caixa sobre esteira, olho piscando
  R(x - 14, chao - 8, 28, 8, '#2a2140'); for (let i = 0; i < 4; i++) R(x - 12 + i * 7 + ((t * 20) % 7) * dir * 0.3, chao - 6, 3, 3, '#6b6f86');
  R(x - 12, chao - 26, 24, 18, cor); R(x - 12, chao - 26, 24, 3, '#fff0a0');
  R(x + dir * 4 - 3, chao - 22, 6, 5, '#1b1530'); R(x + dir * 4 - 1, chao - 21, 2, 2, Math.floor(t * 3) % 4 ? '#8fe6ff' : '#1b1530');
  R(x - 1, chao - 32, 2, 6, '#9aa0b5'); R(x - 2, chao - 34, 4, 3, '#e04f5f');
}
function tomadaOficRodo(t, k) {
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.68, lx = lerp(-60, TW + 40, suave(k));
  R(0, chao + 26, TW, TH - chao, '#a24c30');
  for (let x = 0; x < TW; x += 2) {
    const liso = x < lx - 4, h = liso ? 0 : Math.abs(Math.sin(x * 0.09) * 6 + Math.sin(x * 0.031 + 2) * 6);
    R(x, chao - h, 2, 28 + h, liso ? '#c97a50' : '#a24c30');
    if (liso && x % 18 === 0) R(x, chao + 4, 12, 1, '#e09a70');                    // riscos finos da lâmina
  }
  // a lâmina de aço (vertical, raspando) com a poeira empilhada na frente
  R(lx - 4, chao - 22, 6, 26, '#c9ced9'); R(lx - 4, chao - 22, 2, 26, '#eef0f8');
  const monte = 4 + k * 10; tx.fillStyle = '#8f4129'; tx.beginPath(); tx.moveTo(lx + 2, chao + 2); tx.lineTo(lx + 2, chao - monte); tx.lineTo(lx + 2 + monte * 1.6, chao + 2); tx.fill();
  // dois robôs à frente puxando pelos cabos (andam juntos, um pouco descompassados)
  for (let i = 0; i < 2; i++) {
    const rx = lx + 50 + i * 40, ry = chao - 2 + Math.sin(t * 8 + i) * 0.6;
    seg({ x: lx, y: chao - 16 + i * 6 }, { x: rx - 14, y: ry - 14 }, 1, '#6b6f86');
    robozinhoT(rx, ry, t + i * 0.3, 1);
  }
  TREMOR = 0.12;
  for (let i = 0; i < 5; i++) { const q = (t * 1.4 + i / 5) % 1; tx.globalAlpha = 0.5 * (1 - q); R(lx + 4 + q * 20, chao - 6 - q * 16, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }
  // colono atrás conferindo o nível com uma bolha d'água (régua com bolha verde)
  const c = colonoQualquer(16), xc = Math.max(30, lx - 70);
  const r = ator(c.pal, { x: xc, chao, dir: 1, agacha: 0.6, maoF: { x: xc + 20, y: chao - 8 }, maoT: { x: xc + 4, y: chao - 8 } }, t, 2.6);
  R(xc + 2, chao - 6, 30, 4, '#ffc83d'); R(xc + 14 + Math.sin(t * 2) * 1.5, chao - 5, 5, 2, '#4ed37a');
  void r;
  return placaFund('ROBÔS APLAINANDO', t);
}
function tomadaOficEstacas(t, k) {
  // corte lateral do chão: a estaca de rosca gira e desce (terra subindo em espiral); depois as grelhas encaixam
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.55;
  R(0, chao, TW, TH - chao, '#8f4129'); for (let y = chao + 20; y < TH; y += 24) R(0, y, TW, 2, '#7a3420');   // camadas do chão em corte
  R(0, chao, TW, 3, '#c97a50');
  const N = 4, xs = [50, 110, 170, 230], fase = clamp(k / 0.7) * N;
  for (let i = 0; i < N; i++) {
    const q = clamp(fase - i), fundo = 20 + q * 110, x = xs[i];
    for (let y = chao - 14; y < chao + fundo; y += 6) { R(x - 2, y, 4, 6, '#9aa0b5'); if (y > chao) R(x - 7 + ((y / 6 + (q < 1 ? t * 8 : 0)) % 2) * 7, y + 2, 7, 2, '#c9ced9'); }   // haste + rosca
    R(x - 8, chao - 18, 16, 6, '#4a4466');                                         // cabeça da estaca
    if (q > 0 && q < 1) {   // o motor de mão girando em cima + terra subindo
      const c = colonoQualquer(17 + i), r = ator(c.pal, { x: x - 22, chao, dir: 1, maoF: { x: x - 4, y: chao - 30 }, maoT: { x: x + 4, y: chao - 28 } }, t, 2.4);
      void r; R(x - 10, chao - 40, 20, 18, '#e2603b'); R(x - 10, chao - 40, 20, 3, '#ff8a5c');
      for (let j = 0; j < 4; j++) { const a = t * 10 + j * 1.6; R(x + Math.cos(a) * 12 - 2, chao - 4 - ((t * 30 + j * 5) % 10), 3, 3, '#a24c30'); }
      TREMOR = 0.1;
    }
  }
  // as placas de grelha descem e encaixam entre as cabeças das estacas
  const enc = clamp((k - 0.7) / 0.25);
  for (let i = 0; i < N - 1; i++) {
    const q = clamp(enc * (N - 1) - i), y = lerp(chao - 80, chao - 20, saida(q)), x0 = xs[i] + 8, w = xs[i + 1] - xs[i] - 16;
    if (q <= 0) continue;
    R(x0, y, w, 5, '#6b6f86'); for (let x = x0 + 3; x < x0 + w; x += 6) R(x, y + 1, 2, 3, '#2a2140');
    if (q >= 1 && Math.floor(t * 4) % 2 && enc < 1) R(x0, y - 2, w, 1, '#ffffff');
  }
  return placaFund(enc > 0 ? (enc >= 1 ? 'PISO DE AÇO PRONTO!' : 'ENCAIXANDO O PISO DE GRELHA') : 'ESTACAS DE ROSCA · ' + Math.min(N, Math.floor(fase) + 1) + ' DE ' + N, t, enc >= 1 ? COR.ok : COR.ouro);
}
// ================================================================== ep. 12+: Oficina dos Robôs (etapas exclusivas)
// Nada de guindaste, solda, ventosa ou bolsa de ar: paredes que chegam dobradas como sanfona e o robô de carga abre,
// telhado de gomos inflados que endurecem, ponte rolante num trilho do teto e a bancada apertada na chave de torque.
function pisoGrelhaT(chao, x0 = 0, x1 = TW) {   // o piso de aço da fundação (ep. 11), visto de lado
  R(x0, chao, x1 - x0, 6, '#6b6f86'); R(x0, chao, x1 - x0, 2, '#9aa0b5');
  for (let x = x0 + 3; x < x1; x += 8) R(x, chao + 2, 3, 3, '#2a2140');
}
function tomadaOficParedes(t, k, cena) {
  // o painel dobrado em sanfona fica preso no canto; o robô puxa o cabo e cada gomo da sanfona abre até a parede ficar
  // lisa; no fim a trava desce no piso ("clac") e o colono confere no tablet
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.7;
  R(0, chao + 6, TW, TH - chao, '#a24c30');
  pisoGrelhaT(chao, 10, TW - 10);
  // as paredes de ontem/antes, já abertas, ao fundo (mais escuras)
  R(14, chao - 128, 44, 128, '#7d8396'); R(14, chao - 128, 44, 4, '#9aa0b5');
  const x0 = 64, N = 7, H = 118, u = saida(clamp(k / 0.78));
  const larg = lerp(5, 25, u);
  for (let i = 0; i < N; i++) {   // cada gomo: claro/escuro alternado enquanto dobrado; vira uma cor só aberto
    const x = x0 + i * larg, claro = i % 2 === 0;
    const cor = u > 0.97 ? '#c9ced9' : (claro ? '#e4e6f0' : '#7d8396');
    R(x, chao - H, larg + 0.5, H, cor);
    if (u > 0.97) R(x, chao - H, 1, H, '#9aa0b5');                                 // emenda fininha
    if (i % 2 && u < 0.97) R(x, chao - H, 1, H, '#4a4466');                         // vinco da dobra
  }
  R(x0, chao - H, N * larg, 4, '#eef0f8');
  const ponta = x0 + N * larg;
  // o robô de carga puxando o cabo preso na ponta da sanfona
  const rx = ponta + 34 + Math.sin(t * 9) * 0.6 * (u < 1 ? 1 : 0);
  seg({ x: ponta, y: chao - 60 }, { x: rx - 14, y: chao - 18 }, 1, '#6b6f86');
  robozinhoT(rx, chao, t, 1, '#ffc83d');
  // a trava desce e prende no piso
  const trava = clamp((k - 0.8) / 0.1);
  R(ponta - 6, chao - 14 + trava * 10, 6, 8, '#e2603b');
  if (trava >= 1 && Math.floor(t * 5) % 2 && k < 0.97) R(ponta - 12, chao - 2, 18, 2, '#ffffff');
  const c = colonoQualquer(21), xc = 40;
  const r = ator(c.pal, { x: xc, chao, dir: 1, alegre: trava >= 1, maoF: { x: xc + 18, y: chao - 70 } }, t, 2.6);
  ferramentaT('tablet', r.maoF, r.cotF, t, 2.6);
  return placaEtapa(trava >= 1 ? 'PAREDE TRAVADA!' : 'PAREDES DE SANFONA', cena, t, 200);
}
function tomadaOficTelhado(t, k, cena) {
  // a garagem vista de lado: em cima, uma lona com 5 gomos murchos; o compressor enche um gomo de cada vez e ele
  // muda de cor quando endurece (de bege mole para cinza-azulado brilhante)
  TREMOR = 0.04;
  ceuT(0.08, 0.1); dunasLonge(t, 0.48, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.74, topo = chao - 120, x0 = 34, x1 = TW - 34;
  R(0, chao + 6, TW, TH - chao, '#a24c30');
  pisoGrelhaT(chao, 20, TW - 20);
  R(x0, topo, 12, chao - topo, '#c9ced9'); R(x1 - 12, topo, 12, chao - topo, '#c9ced9');   // as paredes de sanfona
  R(x0 + 12, chao - 70, x1 - x0 - 24, 70, '#2a2140');                                     // dentro, no escuro
  const N = 5, w = (x1 - x0) / N;
  for (let i = 0; i < N; i++) {
    const q = clamp(k * 1.15 * N - i * 1.0), cheio = saida(clamp(q / 0.7)), duro = clamp((q - 0.75) / 0.25);
    const cx = x0 + w * i + w / 2, rx = w / 2, ry = lerp(2, 16, cheio);
    const cor = duro > 0.5 ? '#b8c7e0' : '#e8d6b0';
    tx.fillStyle = cor; tx.beginPath(); tx.ellipse(cx, topo, rx, ry, 0, Math.PI, 0); tx.fill();
    if (cheio > 0.3) { tx.fillStyle = duro > 0.5 ? '#eef4ff' : '#f6e8c8'; tx.beginPath(); tx.ellipse(cx - rx * 0.3, topo - ry * 0.55, rx * 0.25, Math.max(1, ry * 0.18), 0, 0, Math.PI * 2); tx.fill(); }
    R(cx - rx, topo - 1, rx * 2, 3, '#8a7a5c');
    if (q > 0 && q < 0.75) for (let j = 0; j < 3; j++) { const f = (t * 3 + j / 3) % 1; tx.globalAlpha = 0.6 * (1 - f); R(cx - 6 + j * 6, topo - ry - 4 - f * 10, 2, 2, '#ffffff'); tx.globalAlpha = 1; }
  }
  // compressor no chão e a mangueira subindo pela parede até o gomo da vez
  const vez = Math.min(N - 1, Math.floor(k * 1.15 * N)), gx = x0 + w * vez + w / 2;
  R(TW - 84, chao - 24, 40, 24, '#4a4466'); R(TW - 80, chao - 20, 12, 6, Math.floor(t * 6) % 2 ? '#4ed37a' : '#2a2140');
  seg({ x: TW - 64, y: chao - 24 }, { x: x1 - 6, y: topo + 6 }, 2, '#2a2140'); seg({ x: x1 - 6, y: topo + 6 }, { x: gx, y: topo - 2 }, 2, '#2a2140');
  const c = colonoQualquer(22), xc = TW - 110;
  const r = ator(c.pal, { x: xc, chao, dir: 1, maoF: { x: TW - 76, y: chao - 22 }, alegre: k > 0.92 }, t, 2.6);
  void r;
  return placaEtapa(k > 0.9 ? 'TELHADO ENDURECEU!' : 'TELHADO DE GOMOS', cena, t, 200);
}
function tomadaOficPonte(t, k, cena) {
  // dentro da garagem: o trilho entra pelo teto, a ponte amarela rola até o meio, o gancho desce, pega o robô
  // quebrado (soltando fumaça) e levanta do chão; o colono comanda pelo controle
  TREMOR = 0;
  R(0, 0, TW, TH, '#1c1830');
  for (let x = 0; x < TW; x += 30) R(x, 0, 2, TH * 0.78, '#231e3a');                 // a parede de sanfona por dentro
  const chao = TH * 0.78, teto = 70;
  R(0, chao, TW, TH - chao, '#2a2140'); pisoGrelhaT(chao);
  const trilho = clamp(k / 0.35);
  R(0, teto, TW * trilho, 8, '#9aa0b5'); R(0, teto, TW * trilho, 2, '#eef0f8');
  for (let x = 20; x < TW * trilho; x += 50) R(x, teto - 10, 4, 10, '#6b6f86');      // suportes do teto
  const anda = suave(clamp((k - 0.35) / 0.3)), px = lerp(-40, TW * 0.55, anda);
  if (k > 0.3) { R(px - 46, teto + 8, 92, 14, '#ffc83d'); R(px - 46, teto + 8, 92, 3, '#fff0a0'); for (let i = -2; i <= 2; i++) R(px + i * 18 - 2, teto + 12, 4, 6, '#c99a20'); }
  // o robô quebrado no chão: fumacinha saindo
  const bx = TW * 0.55, desce = clamp((k - 0.65) / 0.15), sobe = suave(clamp((k - 0.82) / 0.15));
  const ganchoY = lerp(teto + 22, chao - 44, desce) - sobe * 60;
  if (k > 0.62) { seg({ x: px, y: teto + 22 }, { x: px, y: ganchoY }, 2, '#c9ced9'); R(px - 5, ganchoY, 10, 4, '#6b6f86'); R(px + 3, ganchoY + 4, 3, 6, '#6b6f86'); }
  const roboY = chao - sobe * 60;
  robozinhoT(bx, roboY, 0, -1, '#9aa0b5');
  for (let i = 0; i < 4; i++) { const q = (t * 0.8 + i / 4) % 1; tx.globalAlpha = 0.4 * (1 - q); R(bx - 4 + Math.sin(q * 5 + i) * 4, roboY - 30 - q * 30, 6, 6, '#6b6f86'); tx.globalAlpha = 1; }
  const c = colonoQualquer(23), xc = 50;
  const r = ator(c.pal, { x: xc, chao, dir: 1, alegre: sobe > 0.8, maoF: { x: xc + 16, y: chao - 60 } }, t, 3);
  R(r.maoF.x - 4, r.maoF.y - 8, 8, 10, '#e2603b'); R(r.maoF.x - 1, r.maoF.y - 12, 2, 4, '#9aa0b5');   // controle remoto
  return placaEtapa(sobe > 0.5 ? 'LEVANTOU O ROBÔ!' : 'PONTE ROLANTE', cena, t, 200);
}
function tomadaOficTorque(t, k, cena) {
  // close na bancada: 3 parafusos; a chave de torque gira em cada um, o ponteiro sobe até a marca verde e "CLIQUE!"
  TREMOR = 0;
  R(0, 0, TW, TH, '#241d36');
  const mesa = TH * 0.58;
  R(0, mesa, TW, 22, '#7d8396'); R(0, mesa, TW, 3, '#c9ced9'); R(0, mesa + 22, TW, TH - mesa, '#1b1530');
  const xs = [60, 135, 210], N = 3, f = k * N, i = Math.min(N - 1, Math.floor(f)), q = f - i;
  xs.forEach((x, j) => {
    R(x - 9, mesa - 6, 18, 6, '#4a4466'); R(x - 5, mesa - 10, 10, 4, '#9aa0b5');
    if (j < i || (j === i && q > 0.8)) R(x - 3, mesa - 18, 6, 6, '#4ed37a');
  });
  // a chave: cabo comprido girando em volta do parafuso da vez (em perspectiva: vai e volta)
  const x = xs[i], aperta = clamp(q / 0.75), ang = -0.9 + Math.sin(aperta * Math.PI * 3) * 0.45;
  const ponta = { x: x + Math.cos(ang) * 95, y: mesa - 10 + Math.sin(ang) * 30 };
  seg({ x, y: mesa - 10 }, ponta, 7, '#c9ced9'); R(x - 8, mesa - 16, 16, 10, '#6b6f86');
  // o mostrador da chave: ponteiro subindo até a marca verde
  const mx = ponta.x - 10, my = ponta.y - 40;
  tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(mx, my, 20, 0, Math.PI * 2); tx.fill();
  R(mx + 8, my - 16, 6, 6, '#4ed37a');
  const pa = Math.PI * 0.85 + aperta * Math.PI * 0.9;
  seg({ x: mx, y: my }, { x: mx + Math.cos(pa) * 15, y: my + Math.sin(pa) * 15 }, 2, '#e04f5f');
  // a mão grande do colono (luva) no cabo
  const c = colonoQualquer(24);
  seg({ x: TW + 20, y: TH * 0.86 }, { x: ponta.x + 6, y: ponta.y + 14 }, 16, c.pal.roupa);
  R(ponta.x - 6, ponta.y - 6, 20, 16, '#c9ced9'); R(ponta.x - 6, ponta.y - 6, 20, 3, '#eef0f8');
  const clique = q > 0.75 && q < 0.95;
  if (clique) { tx.globalAlpha = 0.5; R(x - 30, mesa - 40, 60, 40, '#ffffff'); tx.globalAlpha = 1; }
  return () => {
    placaEtapa('CHAVE DE TORQUE · ' + (i + 1) + ' DE ' + N, cena, t, 200)();
    if (clique) texto('CLIQUE!', xs[i] * TE, (mesa - 70) * TE, 70, COR.ok);
  };
}
// ---- ep. 12: final da Oficina (exclusivo): Lia programa os robôs no painel da oficina; o portão de enrolar sobe
function tomadaOficPrograma(t, k, cena) {
  // dentro da oficina, noite: a fila de robôs de carga parada; Lia digita no painel, as linhas de código sobem
  // na tela, e um por um o olho de cada robô passa de vermelho para verde, com o horário do turno em cima
  TREMOR = 0;
  R(0, 0, TW, TH, '#16122a');
  for (let x = 0; x < TW; x += 30) R(x, 0, 2, TH * 0.76, '#1f1a36');
  const chao = TH * 0.76;
  R(0, chao, TW, TH - chao, '#2a2140'); pisoGrelhaT(chao);
  R(0, 64, TW, 6, '#9aa0b5');                                                       // o trilho da ponte rolante
  // o painel (tela grande na parede) com o código subindo
  const px = 24, py = 96, pw = 120, ph = 92;
  R(px - 4, py - 4, pw + 8, ph + 8, '#4a4466'); R(px, py, pw, ph, '#0c1a14');
  const rol = t * 18;
  for (let i = 0; i < 12; i++) {
    const y = py + 6 + ((i * 9 - rol) % (ph - 6) + (ph - 6)) % (ph - 6);
    const w = 20 + hashT(i, 41) * 80, ind = (i % 3) * 8;
    R(px + 6 + ind, y, Math.min(w, pw - 12 - ind), 3, i % 4 === 0 ? '#ffc83d' : '#4ed37a');
  }
  // a fila de robôs: o olho acende verde quando o programa chega nele
  const N = 4, prontos = Math.floor(clamp((k - 0.15) / 0.7) * (N + 0.001));
  for (let i = 0; i < N; i++) {
    const rx = 150 + i * 30, ok = i < prontos;
    robozinhoT(rx, chao, ok ? t + i : 0, -1, ok ? '#ffc83d' : '#9aa0b5');
    R(rx - 7, chao - 22, 6, 5, '#1b1530'); R(rx - 5, chao - 21, 2, 2, ok ? '#4ed37a' : '#e04f5f');
    if (ok && i === prontos - 1 && Math.floor(t * 6) % 2) R(rx - 14, chao - 42, 28, 2, '#4ed37a');
  }
  // Lia no painel: as mãos vão e vêm no teclado
  const xl = 92, dig = Math.sin(t * 14) * 2;
  ator(FUNDADOR_PAL.lia, { x: xl, chao, dir: -1, maoF: { x: px + pw - 12, y: py + ph + 8 + dig }, maoT: { x: px + pw - 28, y: py + ph + 8 - dig } }, t, 3);
  R(px + pw - 40, py + ph + 10, 36, 6, '#6b6f86');                                    // teclado
  const fim = prontos >= N;
  return () => {
    texto('TURNO DA NOITE · 22h → 6h', W / 2, 210, 34, COR.agua, { maxW: W - 120 });
    texto(fim ? 'ROBÔS PROGRAMADOS!' : 'PROGRAMANDO · ' + Math.min(N, prontos + 1) + ' DE ' + N, W / 2, 280, 40, fim ? COR.ok : '#ffffff', { maxW: W - 100 });
  };
}
function tomadaOficPortao(t, k) {
  // de fora, ao entardecer: o portão de enrolar sobe em ripas, a luz amarela de dentro se espalha na areia,
  // o primeiro robô sai rolando com o farol aceso e os colonos de cada lado comemoram
  TREMOR = 0;
  ceuT(0.35, 0.05); dunasLonge(t, 0.5, ['#b8603c', '#8f4129']);
  const chao = TH * 0.72;
  R(0, chao, TW, TH - chao, '#8f4129');
  const gx = 70, gw = 130, gt = chao - 120;
  R(gx - 16, gt - 22, gw + 32, chao - gt + 22, '#7d8396'); R(gx - 16, gt - 22, gw + 32, 4, '#c9ced9');   // fachada
  R(gx - 16, gt - 22, gw + 32, 10, '#ffc83d');                                                          // faixa amarela da oficina
  const abre = saida(clamp(k / 0.45)), alto = (chao - gt) * (1 - abre);
  R(gx, gt, gw, chao - gt, '#ffe08a');                                                                  // dentro iluminado
  tx.globalAlpha = 0.35 * abre; tx.fillStyle = '#ffe08a'; tx.beginPath();                              // a luz na areia
  tx.moveTo(gx, chao); tx.lineTo(gx + gw, chao); tx.lineTo(gx + gw + 60, TH); tx.lineTo(gx - 60, TH); tx.fill(); tx.globalAlpha = 1;
  for (let y = gt; y < gt + alto; y += 6) { R(gx, y, gw, 5, '#9aa0b5'); R(gx, y + 5, gw, 1, '#4a4466'); }   // ripas do portão
  R(gx - 4, gt - 6, gw + 8, 8, '#4a4466');                                                              // o rolo em cima
  // o robô sai rolando (com farol) quando o portão passa da metade
  const sai = suave(clamp((k - 0.45) / 0.4)), rx = gx + gw * 0.5, ry = lerp(chao - 8, chao + 40, sai);
  if (k > 0.4) {
    tx.globalAlpha = 0.5; tx.fillStyle = '#fff6c8'; tx.beginPath(); tx.moveTo(rx, ry - 20); tx.lineTo(rx - 34, TH); tx.lineTo(rx + 34, TH); tx.fill(); tx.globalAlpha = 1;
    robozinhoT(rx, ry, t, 1, '#ffc83d');
  }
  const festa = k > 0.7;
  for (let i = 0; i < 4; i++) {
    const c = colonoQualquer(40 + i), x = [22, 46, TW - 46, TW - 22][i];
    ator(c.pal, { x, chao: chao + 30, dir: x < TW / 2 ? 1 : -1, alegre: festa, pulo: festa ? Math.abs(Math.sin(t * 6 + i)) * 6 : 0, maoF: festa ? { x: x + (x < TW / 2 ? 10 : -10), y: chao - 40 } : null }, t, 2.4);
  }
  return () => { if (abre > 0.3) texto('PORTÃO ABERTO!', W / 2, 250, 60, festa ? COR.ok : '#ffffff', { maxW: W - 100 }); };
}
// ================================================================== fundação da Cantina Comunitária (ep. 12)
// Exclusiva: sem rodo, rolo, trator, laser, concreto, enxofre ou estacas. Um aspirador gigante sobre rodas suga as
// pedras soltas e deixa o chão liso; depois sacos compridos são cheios de terra marciana, enrolados em anel e socados.
function tomadaCantAspirador(t, k) {
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.68, ax = lerp(TW - 110, -40, suave(k));   // já entra no quadro: a fala começa por ele
  R(0, chao + 26, TW, TH - chao, '#a24c30');
  for (let x = 0; x < TW; x += 2) {   // à esquerda do bocal ainda tem pedra; à direita (onde já passou) fica liso
    const liso = x > ax + 30;
    R(x, chao, 2, 28, liso ? '#c97a50' : '#a24c30');
    if (!liso && hashT(x, 77) > 0.86) R(x, chao - 3 - hashT(x, 78) * 4, 4, 4 + hashT(x, 78) * 3, '#7a3420');   // pedras soltas
  }
  // a máquina: tanque redondo sobre 2 rodas grandes, mangueira até o bocal raspando o chão
  const by = chao - 2 + Math.sin(t * 10) * 0.5;
  tx.fillStyle = '#e89a55'; tx.beginPath(); tx.arc(ax + 50, by - 44, 30, 0, Math.PI * 2); tx.fill();
  R(ax + 34, by - 66, 14, 6, '#f4b46b');
  for (const wx of [ax + 32, ax + 70]) { tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(wx, by - 10, 12, 0, Math.PI * 2); tx.fill(); R(wx - 2, by - 12, 4, 4, '#9aa0b5'); }
  seg({ x: ax + 26, y: by - 50 }, { x: ax + 6, y: by - 30 }, 6, '#4a4466'); seg({ x: ax + 6, y: by - 30 }, { x: ax + 14, y: by - 6 }, 6, '#4a4466');
  R(ax + 2, by - 6, 30, 6, '#6b6f86');                                                // o bocal largo
  for (let i = 0; i < 6; i++) { const q = (t * 2.2 + i / 6) % 1; R(lerp(ax + 14, ax + 40, q), lerp(by - 6, by - 50, q), 3, 3, '#7a3420'); }
  tx.globalAlpha = 0.35; tx.fillStyle = '#8fe6ff'; tx.beginPath(); tx.arc(ax + 56, by - 48, 10, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  R(ax + 50, by - 42 - k * 4, 12, 4 + k * 6, '#7a3420');                              // o tanque enchendo de pedra
  TREMOR = 0.08;
  // o colono empurrando pela alça, atrás
  const c = colonoQualquer(51), xc = ax + 104;
  R(ax + 76, by - 60, 22, 3, '#9aa0b5');
  ator(c.pal, { x: xc, chao, dir: -1, anda: t * 7, maoF: { x: ax + 80, y: by - 60 }, maoT: { x: ax + 90, y: by - 60 } }, t, 2.6);
  return placaFund('ASPIRANDO AS PEDRAS', t);
}
function tomadaCantSacos(t, k) {
  // de cima, em ângulo: o anel da cantina; a mangueira enche o saco comprido que vai sendo deitado em círculo;
  // cada volta completa é socada com pilão e sobe uma camada (3 camadas)
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.5;
  R(0, chao, TW, TH - chao, '#c97a50');
  const cx = TW / 2, cy = TH * 0.7, rx = 96, ry = 44, N = 3, f = clamp(k / 0.92) * N;
  for (let cam = 0; cam < N; cam++) {
    const q = clamp(f - cam), voltas = Math.floor(q * 40), dy = -cam * 9;
    for (let a = 0; a < voltas; a++) {   // cada gomo do saco (bege), com a costura escura
      const ang = Math.PI * 0.5 + (a / 40) * Math.PI * 2, x = cx + Math.cos(ang) * rx, y = cy + dy + Math.sin(ang) * ry;
      R(x - 6, y - 5, 12, 10, a % 2 ? '#e8d6b0' : '#dcc79c'); R(x - 6, y + 4, 12, 1, '#8a7a5c');
    }
    if (q > 0 && q < 1) {   // a ponta do saco sendo enchida: mangueira descendo do funil
      const ang = Math.PI * 0.5 + (voltas / 40) * Math.PI * 2, x = cx + Math.cos(ang) * rx, y = cy + dy + Math.sin(ang) * ry;
      seg({ x, y: y - 6 }, { x: x + 10, y: 60 }, 3, '#4a4466'); R(x - 2, 52, 26, 14, '#e2603b');
      for (let j = 0; j < 3; j++) R(x + 4 + j * 4, 56 + ((t * 30 + j * 4) % 8), 2, 2, '#a24c30');
      const c = colonoQualquer(60 + cam);
      ator(c.pal, { x: x - 18, chao: y + 6, dir: 1, maoF: { x: x - 2, y: y - 4 }, maoT: { x: x - 6, y: y - 10 } }, t, 2.2);
    }
  }
  // o pilão socando o anel (dois colonos do lado oposto, fora de fase)
  for (let i = 0; i < 2; i++) {
    const x = cx + (i ? 60 : -60), y = cy - 30 - Math.floor(f) * 9, golpe = Math.abs(Math.sin(t * 5 + i * 1.5));
    const c = colonoQualquer(66 + i);
    ator(c.pal, { x, chao: y, dir: i ? -1 : 1, maoF: { x: x + (i ? -6 : 6), y: y - 30 - golpe * 10 }, maoT: { x: x + (i ? -4 : 4), y: y - 22 - golpe * 10 } }, t, 2.2);
    R(x + (i ? -8 : 4), y - 30 - golpe * 10, 4, 26, '#6b6f86'); R(x + (i ? -11 : 1), y - 6 - golpe * 10, 10, 6, '#4a4466');
    if (golpe < 0.15) { tx.globalAlpha = 0.5; R(x - 10, y - 2, 20, 3, '#e8b48c'); tx.globalAlpha = 1; }
  }
  const pronto = k > 0.93;
  return placaFund(pronto ? 'ANEL DE BASE PRONTO!' : 'SACOS DE TERRA · CAMADA ' + Math.min(N, Math.floor(f) + 1) + ' DE ' + N, t, pronto ? COR.ok : COR.ouro);
}
// ================================================================== ep. 12: cenas fixas com animação própria
// O dono pediu (01/12): nada de repetir animação entre episódios. Problema "robô de carga parado", conserto da
// DaPenha, chegada pelo rover-ônibus, plano do módulo azul (resultado SIM) e o sinal do céu (votação).
function roboGrandeT(x, chao, t, s, o = {}) {   // o robô de carga em escala (mesmo modelo da oficina, maior)
  tx.save(); tx.translate(Math.round(x), Math.round(chao)); tx.scale(s, s);
  robozinhoT(0, 0, o.parado ? 0 : t, o.dir || 1, o.cor || '#ffc83d');
  if (o.olho) { R((o.dir || 1) * 4 - 3, -22, 6, 5, '#1b1530'); R((o.dir || 1) * 4 - 1, -21, 2, 2, o.olho); }
  if (o.caixa) { R(-10, -42, 20, 14, '#a0613f'); R(-10, -42, 20, 2, '#c98a5c'); R(-1, -42, 2, 14, '#7a3f22'); }
  tx.restore();
}
function tomadaRoboTrava(t, k) {
  // o robô vem pela trilha com uma caixa; no meio do caminho a roda engasga, solta faísca e ele para de vez
  ceuT(0.05, 0.1); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.7;
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let i = 0; i < 14; i++) R(((i * 41) % TW), chao + 8 + (i % 4) * 14, 6, 2, '#8f4129');
  const anda = clamp(k / 0.45), x = lerp(-30, TW * 0.5, saida(anda)), trava = k > 0.45;
  if (trava) TREMOR = k < 0.62 ? 0.25 : 0;
  const tranco = trava && k < 0.62 ? Math.sin(t * 40) * 1.5 : 0;
  roboGrandeT(x + tranco, chao, trava ? 0 : t, 2.4, { caixa: true, olho: trava ? (Math.floor(t * 4) % 2 ? '#e04f5f' : '#1b1530') : '#8fe6ff' });
  for (let i = 0; i < 6; i++) { const q = (t * 1.5 + i / 6) % 1; tx.globalAlpha = 0.5 * (1 - q); R(x - 30 - q * 30, chao - 4 - q * 10, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }   // poeira da roda
  if (trava && k < 0.7) for (let i = 0; i < 5; i++) {   // faíscas na roda
    const a = hashT(Math.floor(t * 20), i) * Math.PI - Math.PI, d = 6 + hashT(i, Math.floor(t * 20)) * 16;
    R(x - 14 + Math.cos(a) * d, chao - 8 + Math.sin(a) * d, 2, 2, i % 2 ? '#ffc83d' : '#ffffff');
  }
  return () => { if (trava) texto(k > 0.62 ? 'ROBÔ TRAVOU!' : 'ENGASGOU...', W / 2, 260, 60, COR.alerta, { maxW: W - 100 }); };
}
function tomadaRoboJunta(t, k) {
  // close na junta da roda: a engrenagem tenta girar, os grãos de poeira presos entre os dentes, e ela trava
  TREMOR = 0;
  R(0, 0, TW, TH, '#1b1530');
  const cx = TW / 2, cy = TH * 0.5, raio = 70, giro = Math.sin(t * 9) * 0.06;
  tx.globalAlpha = 0.25; tx.fillStyle = '#e8b48c'; tx.beginPath(); tx.arc(cx, cy, raio + 40, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  for (let i = 0; i < 16; i++) {   // dentes
    const a = giro + (i / 16) * Math.PI * 2;
    tx.save(); tx.translate(cx + Math.cos(a) * raio, cy + Math.sin(a) * raio); tx.rotate(a); R(-6, -8, 14, 16, '#9aa0b5'); tx.restore();
  }
  tx.fillStyle = '#6b6f86'; tx.beginPath(); tx.arc(cx, cy, raio - 2, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#4a4466'; tx.beginPath(); tx.arc(cx, cy, 22, 0, Math.PI * 2); tx.fill();
  R(cx - 4, cy - 4, 8, 8, '#c9ced9');
  const enche = clamp(k / 0.6);
  for (let i = 0; i < 70 * enche; i++) {   // os grãos se acumulando nas juntas
    const a = hashT(i, 5) * Math.PI * 2, d = raio - 8 + hashT(i, 6) * 18;
    R(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3, 3, i % 3 ? '#c4643c' : '#e8b48c');
  }
  for (let i = 0; i < 8; i++) { const q = (t * 0.7 + i / 8) % 1; R(cx - 50 + hashT(i, 9) * 100, cy + raio + q * 120, 2, 2, '#c4643c'); }   // grãos caindo
  if (k > 0.6 && Math.floor(t * 3) % 2) { tx.strokeStyle = COR.alerta; tx.lineWidth = 3; tx.beginPath(); tx.arc(cx, cy, raio + 20, 0, Math.PI * 2); tx.stroke(); }
  return () => texto('POEIRA NAS JUNTAS', W / 2, 260, 52, k > 0.6 ? COR.alerta : COR.ouro, { maxW: W - 100 });
}
function tomadaRoboPrograma(t, k) {
  // DaPenha agacha atrás do robô, liga o cabo do tablet na porta das costas; a barra de reinstalação enche
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.7, rx = TW * 0.62;
  R(0, chao, TW, TH - chao, '#a24c30');
  const pr = clamp((k - 0.2) / 0.7), pronto = pr >= 1;
  roboGrandeT(rx, chao, t, 2.4, { parado: true, caixa: true, dir: 1, olho: pronto ? '#4ed37a' : ['#8fe6ff', '#ffc83d', '#e04f5f'][Math.floor(t * 6) % 3] });
  const h = heroiDaTomada(), xh = TW * 0.26;
  const r = ator(h.pal, { x: xh, chao, dir: 1, agacha: 0.5, maoF: { x: xh + 22, y: chao - 52 }, maoT: { x: xh + 12, y: chao - 56 } }, t, 3.2);
  ferramentaT('tablet', r.maoF, r.cotF, t, 3.2);
  if (k > 0.1) {   // o cabo do tablet até a porta do robô
    tx.strokeStyle = '#2a2140'; tx.lineWidth = 2; tx.beginPath(); tx.moveTo(r.maoF.x, r.maoF.y);
    tx.quadraticCurveTo((r.maoF.x + rx) / 2, chao + 6, rx - 30, chao - 40); tx.stroke();
    R(rx - 33, chao - 44, 6, 8, Math.floor(t * 8) % 2 ? '#4ed37a' : '#2a2140');
  }
  return () => {
    etiquetaT(h.nome, r.cab, 3.2)();
    const y = 300;
    ret(W / 2 - 260, y, 520, 26, '#1b1530'); ret(W / 2 - 254, y + 6, 508 * pr, 14, pronto ? COR.ok : COR.agua);
    texto(pronto ? 'PROGRAMA REINSTALADO' : 'REINSTALANDO · ' + Math.round(pr * 100) + '%', W / 2, y - 30, 30, pronto ? COR.ok : COR.agua, { maxW: W - 100 });
  };
}
function tomadaRoboSensor(t, k) {
  // close na cabeça do robô: a tampa abre, a luva tira o sensor queimado (fumacinha) e encaixa o novo; o olho acende
  TREMOR = 0;
  R(0, 0, TW, TH, '#2a2140');
  const cx = TW / 2, cy = TH * 0.52;
  R(cx - 100, cy - 80, 200, 160, '#ffc83d'); R(cx - 100, cy - 80, 200, 8, '#fff0a0'); R(cx - 100, cy + 72, 200, 8, '#c99a20');
  R(cx - 60, cy - 50, 120, 90, '#1b1530');                                            // o buraco do painel
  const tampa = saida(clamp(k / 0.15));
  tx.save(); tx.translate(cx - 60, cy - 50); tx.rotate(-tampa * 1.9); R(0, -4, 120, 6, '#c99a20'); R(0, 0, 120, 90 * (1 - tampa * 0.85), '#e0b030'); tx.restore();
  const h = heroiDaTomada(), tira = clamp((k - 0.18) / 0.3), poe = clamp((k - 0.55) / 0.3), novo = poe > 0;
  const sx = cx, syBase = cy;
  const sy = novo ? lerp(TH + 30, syBase, saida(poe)) : lerp(syBase, -40, suave(tira));
  R(sx - 16, sy - 12, 32, 24, novo ? '#3fd0c9' : '#2a2a2a'); R(sx - 10, sy - 6, 20, 12, novo ? '#bff8ff' : '#4a3a30');
  if (!novo) for (let i = 0; i < 6; i++) { const q = (t * 1.2 + i / 6) % 1; tx.globalAlpha = 0.5 * (1 - q); R(sx - 8 + Math.sin(q * 6 + i) * 6, sy - 16 - q * 50, 6, 6, '#6b6f86'); tx.globalAlpha = 1; }
  if (k > 0.18 && k < 0.88) seg({ x: novo ? sx + 10 : sx + 10, y: sy + (novo ? 18 : -10) }, { x: TW + 30, y: novo ? TH + 30 : -30 }, 18, h.pal.roupa);   // o braço
  if (k > 0.18 && k < 0.88) R(sx + 2, sy + (novo ? 8 : -20), 22, 18, '#c9ced9');      // a luva
  const ok = poe >= 1;
  if (ok) { tx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 8); tx.fillStyle = '#4ed37a'; tx.beginPath(); tx.arc(sx, syBase, 34, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  return () => texto(ok ? 'SENSOR NOVO!' : (novo ? 'ENCAIXANDO O NOVO' : 'SENSOR QUEIMADO'), W / 2, 200, 52, ok ? COR.ok : (novo ? COR.agua : COR.alerta), { maxW: W - 100 });
}
function tomadaRoboVolta(t, k) {
  // o robô pega a caixa de novo e sai rolando para o canteiro; DaPenha acena de joia
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.7;
  R(0, chao, TW, TH - chao, '#a24c30');
  const x = lerp(TW * 0.5, TW + 60, suave(clamp((k - 0.15) / 0.8)));
  roboGrandeT(x, chao, t, 2.4, { caixa: true, olho: '#4ed37a' });
  for (let i = 0; i < 6; i++) { const q = (t * 1.5 + i / 6) % 1; tx.globalAlpha = 0.5 * (1 - q); R(x - 30 - q * 30, chao - 4 - q * 10, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }
  const h = heroiDaTomada(), xh = TW * 0.22;
  const r = ator(h.pal, { x: xh, chao, dir: 1, alegre: true, maoF: { x: xh + 14, y: chao - 96 + Math.sin(t * 8) * 4 } }, t, 3.2);
  return () => { etiquetaT(h.nome, r.cab, 3.2)(); texto('DE VOLTA AO TRABALHO!', W / 2, 260, 48, COR.ok, { maxW: W - 100 }); };
}
function tomadaBoasVindasRover(t, k, cena) {
  // o rover-ônibus chega pelas dunas no fim da tarde, a rampa desce e cada novo colono desce com a mala;
  // o nome e o cargo dele aparecem grandes na hora em que pisa na areia. Vega espera acenando.
  TREMOR = 0;
  ceuT(0.25, 0.05); dunasLonge(t, 0.5, ['#c4643c', '#8f4129']);
  const chao = TH * 0.72;
  R(0, chao, TW, TH - chao, '#a24c30');
  const chega = saida(clamp(k / 0.16)), bx = lerp(-200, 20, chega);
  R(bx, chao - 66, 150, 50, '#eef0f8'); R(bx, chao - 66, 150, 6, '#c9ced9'); R(bx, chao - 30, 150, 6, '#e2603b');
  for (let i = 0; i < 5; i++) R(bx + 10 + i * 24, chao - 56, 16, 14, '#3a5fa0');
  for (const wx of [bx + 22, bx + 60, bx + 128]) { tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(wx, chao - 12, 11, 0, Math.PI * 2); tx.fill(); R(wx - 2, chao - 14, 4, 4, '#9aa0b5'); }
  const rampa = clamp((k - 0.16) / 0.06), px = bx + 150;
  if (rampa > 0) seg({ x: px, y: chao - 30 }, { x: px + 30 * rampa, y: chao - 30 + 28 * rampa }, 3, '#6b6f86');
  const novos = (cena.colonos || []).map((c) => colonoPorCodigo.get(c)).filter(Boolean).slice(0, 4);
  if (!novos.length) novos.push(EP.mundo.colonos[0]);
  const passo = 0.74 / novos.length;
  let atual = null;
  novos.forEach((c, i) => {
    const q = clamp((k - 0.22 - i * passo) / passo);
    if (q <= 0) return;
    const p = pessoaT(c), xf = TW * 0.5 + (novos.length - 1 - i) * 22;
    const x = lerp(px, xf, suave(q));
    ator(p.pal, { x, chao, dir: 1, anda: q < 1 ? t * 11 : null, alegre: q >= 1 }, t, 2.6);
    if (q < 1) { R(x - 12, chao - 22, 9, 10, '#7a3f22'); R(x - 10, chao - 25, 5, 3, '#4a2a18'); }   // a mala
    atual = c;
  });
  const xv = TW - 26;
  ator(FUNDADOR_PAL.vega, { x: xv, chao, dir: -1, alegre: true, maoF: { x: xv - 14, y: chao - 70 + Math.sin(t * 9) * 5 } }, t, 2.6);
  return () => {
    texto('CHEGOU GENTE NOVA!', W / 2, 200, 40, COR.ouro, { maxW: W - 120 });
    if (atual) { texto(atual.nome, W / 2, 290, 52, '#ffffff', { maxW: W - 100 }); if (atual.cargo_nome) texto(atual.cargo_nome.toUpperCase(), W / 2, 350, 26, COR.agua, { maxW: W - 120 }); }
  };
}
function moduloPousoT(x, chao, escala, azul = 0, t = 0) {   // o módulo de pouso: casco cônico, pernas, riscos de poeira
  const s = escala, w = 70 * s, h = 64 * s;
  for (const dx of [-1, 1]) seg({ x: x + dx * w * 0.32, y: chao - h * 0.25 }, { x: x + dx * w * 0.62, y: chao }, 2 * s, '#6b6f86');
  tx.fillStyle = '#c9ced9'; tx.beginPath(); tx.moveTo(x - w / 2, chao - h * 0.25); tx.lineTo(x + w / 2, chao - h * 0.25); tx.lineTo(x + w * 0.3, chao - h); tx.lineTo(x - w * 0.3, chao - h); tx.fill();
  for (let i = 0; i < 9; i++) R(x - w * 0.4 + hashT(i, 61) * w * 0.8, chao - h * 0.3 - hashT(i, 62) * h * 0.6, 3 * s + hashT(i, 63) * 6 * s, 1 * s, '#9a6a50');   // riscos
  if (azul > 0) {   // faixas azuis (no plano: holograma piscando)
    tx.globalAlpha = azul * (0.55 + 0.25 * Math.sin(t * 6));
    for (let j = 0; j < 2; j++) { const y = chao - h * (0.45 + j * 0.25); R(x - w * (0.42 - j * 0.06), y, w * (0.84 - j * 0.12), 6 * s, '#2c6bff'); }
    tx.globalAlpha = 1;
  }
  R(x - 6 * s, chao - h * 0.7, 12 * s, 10 * s, '#22357a');
}
function tomadaModuloPlano(t, k) {
  // resultado SIM do "pintar o módulo": Vega projeta no tablet o módulo com as faixas azuis, Lia testa a cor
  // numa plaquinha com a lata de tinta; a obra só vem depois que a Oficina ficar pronta
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.74;
  R(0, chao, TW, TH - chao, '#a24c30');
  const azul = clamp((k - 0.15) / 0.4);
  moduloPousoT(TW * 0.5, chao, 2.4, azul, t);
  const xv = TW * 0.16, xl = TW * 0.84;
  const rv = ator(FUNDADOR_PAL.vega, { x: xv, chao, dir: 1, maoF: { x: xv + 18, y: chao - 64 } }, t, 2.8);
  ferramentaT('tablet', rv.maoF, rv.cotF, t, 2.8);
  const pinta = clamp((k - 0.5) / 0.35);
  ator(FUNDADOR_PAL.lia, { x: xl, chao, dir: -1, maoF: { x: xl - 18, y: chao - 50 - Math.sin(t * 7) * 4 * (pinta > 0 && pinta < 1 ? 1 : 0) }, maoT: { x: xl - 8, y: chao - 30 } }, t, 2.8);
  R(xl - 14, chao - 36, 10, 12, '#9aa0b5'); R(xl - 14, chao - 36, 10, 3, '#2c6bff');   // a lata de tinta
  R(xl - 40, chao - 70, 18, 24, '#c9ced9'); R(xl - 40, chao - 70, 18 * pinta, 24, '#2c6bff');   // a plaquinha de teste
  return () => {
    texto('PLANO: MÓDULO AZUL', W / 2, 200, 48, '#5b8cff', { maxW: W - 100 });
    texto('DEPOIS DA OFICINA', W / 2, 264, 30, COR.ouro, { maxW: W - 120 });
  };
}
function tomadaSinalCeu(t, k, cena) {
  // em cima: a antena de prato à noite recebendo anéis que descem do céu; embaixo: a operadora de rádio de fone,
  // a onda repetindo a mesma sequência no visor. No fim a pergunta da votação
  TREMOR = 0;
  R(0, 0, TW, TH, '#0b0a1e');
  for (let i = 0; i < 50; i++) { const b = hashT(i, 71) > 0.5 && Math.floor(t * 2 + i) % 7 ? 1 : 0.5; tx.globalAlpha = b; R(hashT(i, 72) * TW, hashT(i, 73) * TH * 0.45, 1 + (i % 3 === 0), 1 + (i % 3 === 0), '#ffffff'); }
  tx.globalAlpha = 1;
  const meio = TH * 0.5;
  R(0, meio - 30, TW, 30, '#3a1a14');
  const dx = TW * 0.62, dy = meio - 70;
  seg({ x: dx, y: meio - 30 }, { x: dx, y: dy + 10 }, 4, '#6b6f86');
  tx.fillStyle = '#c9ced9'; tx.beginPath(); tx.ellipse(dx, dy, 34, 14, -0.5, Math.PI, 0); tx.fill();
  R(dx - 2, dy - 26, 4, 18, '#9aa0b5');
  const fx = TW * 0.2, fy = 30;   // o ponto no céu
  R(fx - 2, fy - 2, 4, 4, Math.floor(t * 3) % 2 ? '#ffffff' : '#8fe6ff');
  for (let i = 0; i < 4; i++) {   // os anéis do sinal descendo até o prato
    const q = (t * 0.5 + i / 4) % 1, x = lerp(fx, dx, q), y = lerp(fy, dy - 20, q);
    tx.globalAlpha = 0.8 * (1 - q); tx.strokeStyle = '#8fe6ff'; tx.lineWidth = 2; tx.beginPath(); tx.arc(x, y, 4 + q * 16, 0, Math.PI * 2); tx.stroke();
  }
  tx.globalAlpha = 1;
  // embaixo: a sala do rádio
  R(0, meio, TW, TH - meio, '#1c1830');
  const chao = TH * 0.86;
  R(0, chao, TW, TH - chao, '#2a2140');
  const vx = 120, vy = meio + 30, vw = 130, vh = 60;
  R(vx - 4, vy - 4, vw + 8, vh + 8, '#4a4466'); R(vx, vy, vw, vh, '#0a1a14');
  const padrao = [1, 1, 0, 3, 0, 1, 1, 0, 3, 0, 0];   // ponto, ponto, traço... e repete
  for (let i = 0; i < vw; i++) {
    const s = padrao[Math.floor((i + t * 30) / 6) % padrao.length];
    const h = s === 1 ? 12 : s === 3 ? 22 : 2;
    R(vx + i, vy + vh / 2 - h / 2, 1, h, '#4ed37a');
  }
  const radio = EP.mundo.colonos.filter((c) => !c.ausente && /r[aá]dio/i.test(c.cargo_nome || ''));
  const op = radio[radio.length - 1];   // a operadora mais nova (quem acabou de chegar ao rádio)
  const p = op ? pessoaT(op) : colonoQualquer(3), xo = vx - 34;
  const r = ator(p.pal, { x: xo, chao, dir: 1, maoF: { x: vx - 6, y: vy + vh + 6 }, maoT: { x: vx + 4, y: vy + vh + 10 }, cabeca: -2 }, t, 3);
  R(r.cab.x - 9, r.cab.y - 8, 18, 3, '#2a2140'); R(r.cab.x - 10, r.cab.y - 6, 4, 8, '#2a2140'); R(r.cab.x + 6, r.cab.y - 6, 4, 8, '#2a2140');   // fone
  const v = cena.votacao || {}, pergunta = k > 0.55;
  return () => {
    etiquetaT(p.nome, r.cab, 3)();
    texto('SINAL REPETINDO', W / 2, (meio + 14) * TE, 26, '#4ed37a', { maxW: W - 120 });
    if (pergunta) { texto(v.tela || 'VOTAÇÃO DA COLÔNIA', W / 2, 260, 44, '#ffffff', { maxW: W - 100 }); texto('COMENTA SIM OU NÃO!', W / 2, 330, 32, COR.ouro, { maxW: W - 120 }); }
  };
}
// ---- ep. 10: resultado SIM da "expedição pro norte": o rover puxa o reboque da equipe pelas dunas seguindo as marcas
// estranhas (zigue-zague, não são do nosso pneu) até o vento apagar a trilha → acampamento com barraca inflável à noite
function tomadaExpTravessia(t, k) {
  ceuT(0.1, 0.12); dunasLonge(t * 3, 0.42, ['#d9895c', '#c4643c']);
  const base = TH * 0.66, pan = k * 160;                                         // a câmera acompanha o comboio
  tx.fillStyle = '#d0784a'; tx.beginPath(); tx.moveTo(0, TH);
  for (let x = 0; x <= TW; x += 3) tx.lineTo(x, chaoDuna(x + pan, base));
  tx.lineTo(TW, TH); tx.fill();
  for (let i = 0; i < 18; i++) { const x = ((hashT(i, 131) * 600 - pan) % 600 + 600) % 600 - 60; R(x, chaoDuna(x + pan, base) + 10 + hashT(i, 132) * 60, 5, 2, '#b8653c'); }
  // as marcas desconhecidas à frente: zigue-zague; quanto mais longe, mais apagadas (o vento cobre com areia)
  const rx = TW * 0.42, fimTrilha = 420;                                         // onde a trilha some (coord. do mundo)
  for (let wx = rx + pan + 30; wx < rx + pan + TW; wx += 6) {
    const apaga = clamp((wx - (fimTrilha - 120)) / 120), vis = 1 - apaga;
    if (vis <= 0.05) continue;
    const x = wx - pan, y = chaoDuna(wx, base) + 3;
    tx.globalAlpha = vis; R(x, y + ((wx / 6) % 2 ? 0 : 3), 4, 2, '#7a3420'); R(x, y + 8 + ((wx / 6) % 2 ? 3 : 0), 4, 2, '#7a3420'); tx.globalAlpha = 1;
  }
  // nossas marcas (retinhas) atrás do comboio
  for (let x = 0; x < rx - 60; x += 5) R(x, chaoDuna(x + pan, base) + 5, 3, 2, '#9a4a2a');
  vento(t, 22, 0.6);
  // reboque com caixas e dois colonos sentados, engatado no rover
  const para = k > 0.82, anda = !para;
  const yr = chaoDuna(rx + pan, base), ang = Math.atan2(chaoDuna(rx + pan + 10, base) - chaoDuna(rx + pan - 10, base), 20);
  const qx = rx - 92, qy = chaoDuna(qx + pan, base);
  seg({ x: qx + 30, y: qy - 14 }, { x: rx - 50, y: yr - 14 }, 2, '#6b6f86');
  R(qx - 30, qy - 26, 60, 14, '#9aa0b5'); R(qx - 30, qy - 26, 60, 2, '#c9ced9');
  for (const wx of [qx - 18, qx + 18]) { tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(wx, qy - 8, 8, 0, Math.PI * 2); tx.fill(); R(wx - 2, qy - 10, 4, 4, '#9aa0b5'); }
  R(qx - 26, qy - 40, 16, 14, '#e2603b'); R(qx - 8, qy - 36, 14, 10, '#ffc83d');
  for (let i = 0; i < 2; i++) ator(colonoQualquer(i + 24).pal, { x: qx + 12 + i * 14, chao: qy - 22, dir: 1, agacha: 0.6, alegre: !para, cabeca: para ? -4 : 0 }, t + i, 2.2);
  roverT(rx, yr, t, { anda, ang, farol: true });
  if (anda) for (let i = 0; i < 5; i++) { const q = (t * 2 + i / 5) % 1; tx.globalAlpha = 0.5 * (1 - q); R(rx - 50 - q * 26, yr - 6 - q * 12, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }
  return () => {
    texto('EXPEDIÇÃO NORTE', W / 2, 220, 42, COR.ouro, { maxW: W - 140 });
    if (para) texto('A TRILHA SUMIU NA AREIA', W / 2, 290, 26, '#ffffff', { maxW: W - 140 });
  };
}
function tomadaExpAcampamento(t, k) {
  // anoitecer nas dunas: a barraca inflável enche, o rover estaciona de farol aceso, um colono finca a antena do rádio
  const g = tx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, lerp(0, 1, k) > 0.5 ? '#120e24' : '#2a1a34'); g.addColorStop(0.7, '#6a3436'); g.addColorStop(1, '#8a4a34');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 50; i++) if (hashT(i, 141) < 0.3 + k) R(hashT(i, 142) * TW, hashT(i, 143) * TH * 0.45, 1, 1, '#ffffff');
  dunasLonge(t, 0.56, ['#5a2a2a', '#4a2222']);
  const chao = TH * 0.68;
  chaoT(chao, '#7a3a28', '#5e2a1c');
  // barraca inflável: meia cúpula que cresce, com faixas e a janelinha acesa
  const enche = saida(clamp(k / 0.45)), bx = TW * 0.34, br = 54 * enche;
  if (br > 2) {
    tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.ellipse(bx, chao, br, br * 0.8, 0, Math.PI, 0); tx.fill();
    for (let i = 1; i < 4; i++) { tx.strokeStyle = '#c9ced9'; tx.lineWidth = 2; tx.beginPath(); tx.ellipse(bx, chao, br * i / 4, br * 0.8, 0, Math.PI, 0); tx.stroke(); }
    if (enche > 0.9) { R(bx - 8, chao - 30, 16, 12, '#ffe58a'); tx.globalAlpha = 0.25; R(bx - 30, chao - 4, 60, 6, '#ffe58a'); tx.globalAlpha = 1; }
  }
  // o rover estacionado à direita, farol aceso iluminando a areia
  const rx = TW * 0.78;
  roverT(rx, chao, t, { farol: true });
  tx.globalAlpha = 0.18; tx.fillStyle = '#fff4c2'; tx.beginPath(); tx.moveTo(rx + 54, chao - 64); tx.lineTo(TW, chao - 90); tx.lineTo(TW, chao); tx.fill(); tx.globalAlpha = 1;
  // antena do rádio fincada pelo colono: sobe e começa a piscar
  const ax = TW * 0.08 + 20, sobe = clamp((k - 0.4) / 0.3), h = 90 * saida(sobe);
  if (h > 2) { R(ax - 1, chao - h, 3, h, '#9aa0b5'); if (sobe >= 1 && Math.floor(t * 2) % 2) R(ax - 3, chao - h - 4, 7, 7, '#ff4d4d'); }
  const c = colonoQualquer(26), xc = ax + 18;
  ator(c.pal, { x: xc, chao, dir: -1, maoF: { x: ax + 2, y: chao - Math.min(60, h * 0.6 + 20) }, maoT: { x: ax + 4, y: chao - Math.min(50, h * 0.5 + 14) }, alegre: sobe >= 1 }, t, 2.6);
  // segundo colono sentado na porta da barraca, olhando o horizonte do norte
  if (enche > 0.9) ator(colonoQualquer(25).pal, { x: bx + br + 10, chao, dir: 1, agacha: 0.7, cabeca: -3 }, t, 2.6);
  if (sobe >= 1) for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3) % 1); tx.globalAlpha = 1 - q; tx.strokeStyle = '#3fd0c9'; tx.lineWidth = 1; tx.beginPath(); tx.arc(ax + 1, chao - h - 1, 6 + q * 26, -2.4, -0.7); tx.stroke(); tx.globalAlpha = 1; }
  return () => texto('ACAMPAMENTO NORTE', W / 2, 220, 40, COR.agua, { maxW: W - 140 });
}
// ================================================================== Expedição Norte: o rover volta SOZINHO (ep. 13)
// 1) portão norte na poeira: o rover chega devagar, sem ninguém no reboque, só caixas de amostras e o mapa enrolado;
//    dois colonos correm até ele e um espia o reboque vazio. 2) dentro do Módulo de Comando: o painel toca a gravação
//    do Batata (onda de áudio, "NÃO VENHAM"), Vega e Lia ouvem; no mapinha, a trilha some na tempestade ("?").
function tomadaVoltaRover(t, k) {
  ceuT(0.2, 0.35); dunasLonge(t, 0.46);
  const chao = TH * 0.66;
  chaoT(chao, '#b8603a', '#94482a');
  vento(t, 30, 0.8);
  // portão norte: dois postes com luz âmbar girando e a placa
  const gx = TW * 0.13;
  for (const px of [gx - 26, gx + 26]) { R(px - 3, chao - 70, 6, 70, '#6b6f86'); R(px - 5, chao - 78, 10, 8, Math.floor(t * 3) % 2 ? '#ffc83d' : '#a8841f'); }
  R(gx - 32, chao - 92, 64, 12, '#2a2140'); R(gx - 30, chao - 90, 60, 8, '#4a4466');
  // o rover vem da direita (do norte) e para no portão; o reboque atrás, vazio
  const q = suave(clamp(k / 0.55)), rx = lerp(TW + 110, TW * 0.74, q), anda = q < 1;
  const qx = rx - 92;
  seg({ x: qx + 30, y: chao - 14 }, { x: rx - 50, y: chao - 14 }, 2, '#6b6f86');
  R(qx - 30, chao - 26, 60, 14, '#9aa0b5'); R(qx - 30, chao - 26, 60, 2, '#c9ced9');
  for (const wx of [qx - 18, qx + 18]) { tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(wx, chao - 8, 8, 0, Math.PI * 2); tx.fill(); R(wx - 2, chao - 10, 4, 4, '#9aa0b5'); }
  R(qx - 24, chao - 38, 14, 12, '#c9a24a'); R(qx - 8, chao - 36, 12, 10, '#c9a24a'); R(qx + 8, chao - 34, 16, 6, '#eef0f8');   // caixas + mapa enrolado
  roverT(rx, chao, t, { anda, farol: true });
  if (anda) for (let i = 0; i < 5; i++) { const p = (t * 2 + i / 5) % 1; tx.globalAlpha = 0.5 * (1 - p); R(rx + 50 + p * 30, chao - 6 - p * 14, 4, 4, '#e8b48c'); tx.globalAlpha = 1; }
  // dois colonos correm do portão; o primeiro olha o reboque vazio ("?") e o outro leva a mão à cabeça
  const corre = clamp((k - 0.5) / 0.3);
  const ca = colonoQualquer(30), cb = colonoQualquer(31);
  const xa = lerp(gx + 6, qx - 42, saida(corre)), xb = lerp(gx - 14, qx - 66, saida(corre));
  const ra = ator(ca.pal, { x: xa, chao, dir: 1, anda: corre > 0 && corre < 1 ? t * 14 : null, cabeca: corre >= 1 ? 4 : 0 }, t, 2.6);
  const rb = ator(cb.pal, { x: xb, chao, dir: 1, anda: corre > 0 && corre < 1 ? t * 14 + 1 : null, susto: corre >= 1,
    maoF: corre >= 1 ? { x: xb + 4, y: chao - 84 } : null }, t, 2.6);
  if (corre >= 1) { bolha('?', ra.cab.x, ra.cab.y - 10, k - 0.8, '#ffffff', 44); exclamacao(rb.cab.x, rb.cab.y - 6, t, 2.6); }
  return () => {
    texto('PORTÃO NORTE', W / 2, 220, 40, COR.ouro, { maxW: W - 140 });
    if (k > 0.55) texto('O ROVER VOLTOU SOZINHO', W / 2, 290, 28, '#ffffff', { maxW: W - 140 });
  };
}
function tomadaVoltaMensagem(t, k) {
  TREMOR = 0;
  R(0, 0, TW, TH, '#16122a');
  for (let x = 0; x < TW; x += 45) R(x, 0, 3, TH * 0.72, '#1f1a36');
  const chao = TH * 0.95;
  R(0, chao, TW, TH - chao, '#2a2140');
  // painel grande: onda da gravação + legenda piscando + mapinha com o buraco
  const px = 22, py = 96, pw = TW - 44, ph = 190;
  R(px - 4, py - 4, pw + 8, ph + 8, '#4a4466'); R(px, py, pw, ph, '#07060f');
  const onda = 26, cy = py + 52;
  for (let x = 0; x < pw - 16; x += 3) {
    const a = (Math.sin(x * 0.21 + t * 9) * 0.6 + Math.sin(x * 0.07 - t * 4) * 0.4) * (0.4 + 0.6 * hashT(Math.floor(x / 9), Math.floor(t * 8))) * onda;
    R(px + 8 + x, cy - Math.abs(a), 2, Math.abs(a) * 2 + 1, x / (pw - 16) < k ? '#3fd0c9' : '#2a4a56');
  }
  R(px + 8, py + 8, 8, 8, Math.floor(t * 2) % 2 ? '#e04f5f' : '#5a1f28');   // REC
  // mapinha: a trilha tracejada sobe para o norte e acaba num círculo escuro (o buraco)
  const mx = px + 14, my = py + 98, mw = pw - 28, mh = 80;
  R(mx, my, mw, mh, '#3a1e16');
  for (let i = 0; i < 9; i++) R(mx + 10 + i * 12, my + mh - 10 - i * 6, 6, 2, '#ffc83d');
  const bx = mx + 10 + 9 * 12 + 6, by = my + mh - 10 - 9 * 6 + 2;
  // onde o sinal caiu: um "?" piscando e a poeira da tempestade cobrindo o resto do mapa
  tx.globalAlpha = 0.55; for (let i = 0; i < 40; i++) R(bx - 10 + hashT(i, 151) * (mx + mw - bx + 6), my + hashT(i, 152) * mh * 0.6, 4, 2, '#c98a5e'); tx.globalAlpha = 1;
  if (Math.floor(t * 3) % 2) { R(bx - 3, by - 10, 6, 2, '#e04f5f'); R(bx + 1, by - 8, 2, 5, '#e04f5f'); R(bx - 1, by - 3, 2, 3, '#e04f5f'); R(bx - 1, by + 2, 2, 2, '#e04f5f'); }
  // Vega e Lia de costas para nós, ouvindo; Lia leva a mão à boca no fim
  const vx = TW * 0.36, lx = TW * 0.64;
  ator(FUNDADOR_PAL.vega, { x: vx, chao, dir: 1, cabeca: -3 }, t, 3);
  ator(FUNDADOR_PAL.lia, { x: lx, chao, dir: -1, cabeca: -3, susto: k > 0.75, maoF: k > 0.75 ? { x: lx - 6, y: chao - 70 } : null }, t, 3);
  return () => {
    texto('GRAVAÇÃO · EXPEDIÇÃO NORTE', W / 2, 240, 28, COR.agua, { maxW: W - 120 });
    if (k > 0.7) texto(Math.floor(t * 2.5) % 2 ? 'NÃO VENHAM' : '', W / 2, (py + ph + 40) * TE, 54, COR.alerta, { maxW: W - 120 });
  };
}
// ================================================================== MODO RITMO (ep. 12, teste dos 4 pontos)
// Estudo de retenção: (1) algo novo na tela ~10x a cada 10 s, (2) rosto em close boa parte do tempo, (3) o 1º quadro
// já é um rosto grande no meio do problema (sem entrar do preto), (4) som cheio — e o último quadro emenda no primeiro.
// Liga com EP.ritmo (fabricar.py --ritmo). Episódios antigos não mudam.
let INSERTOS = [];
const ENQ_MAPA = [{ z: 1, dx: 0, dy: 0 }, { z: 1.34, dx: -40, dy: 26 }, { z: 0.86, dx: 34, dy: -14 }, { z: 1.18, dx: 52, dy: 34 }];
const ENQ_TOMADA = [{ z: 1, dx: 0, dy: 0 }, { z: 1.22, dx: -36, dy: 40 }, { z: 1.08, dx: 30, dy: -24 }, { z: 1.3, dx: 44, dy: 60 }];
const ENQ_ROSTO = [{ z: 1, dx: 0, dy: 0 }, { z: 1.12, dx: 0, dy: 70 }, { z: 1.05, dx: -30, dy: 30 }];
function blocoIdx(t) {   // índice do bloco de legenda que está na tela (ou o último que passou)
  let i = -1;
  for (let j = 0; j < BLOCOS_LEG.length; j++) { if (BLOCOS_LEG[j].ini <= t) i = j; else break; }
  return Math.max(0, i);
}
function enquadre(t, tipo) {
  if (!EP.ritmo) return { z: 1, dx: 0, dy: 0 };
  const L = tipo === 'rosto' ? ENQ_ROSTO : tipo === 'mapa' ? ENQ_MAPA : ENQ_TOMADA;
  // bloco longo (> 1,2 s) ganha mais um corte no meio
  const i = blocoIdx(t), b = BLOCOS_LEG[i], longo = b && b.fim - b.ini > 1.2 && t > (b.ini + b.fim) / 2;
  return L[(i * 2 + (longo ? 1 : 0)) % L.length];
}
window.enquadre = enquadre;

function quemFundador(id) {
  const f = EP.mundo.fundadores.find((x) => x.id === id) || {};
  return { nome: f.curto || f.nome || id, pal: FUNDADOR_PAL[id] || FUNDADOR_PAL.vega, fundador: true };
}
function pessoaDoFoco(alvo) {
  const [tipo, ...resto] = alvo.split(':'), id = resto.join(':');
  if (tipo === 'colono' || tipo === 'compra') { const c = colonoPorCodigo.get(id.split(':')[0]); return c ? { ...pessoaT(c), mostra: true } : null; }
  if (tipo === 'andarilho') { const a = (EP.mundo.andarilhos || []).find((x) => x.handle === id); return a ? { nome: '@' + (a.nome || a.handle), pal: paletaDe(a.seed || 7), mostra: true } : null; }
  if (tipo === 'fundador') return quemFundador(id);
  return null;
}
function heroiRosto() { return { ...heroiDaTomada(), mostra: true }; }

// rosto grande em pixel art: cabeça ~metade da altura da tela, gola do traje, fundo do lugar e a expressão do momento
function blocoArred(x0, y0, x1, y1, r, cor) {   // retângulo com cantos em degraus (cara de pixel art)
  R(x0 + r, y0, x1 - x0 - 2 * r, y1 - y0, cor);
  R(x0 + r * 0.4, y0 + r * 0.4, x1 - x0 - r * 0.8, y1 - y0 - r * 0.8, cor);
  R(x0, y0 + r, x1 - x0, y1 - y0 - 2 * r, cor);
}
function fundoRosto(tipo, t) {
  if (tipo === 'alarme') {
    R(0, 0, TW, TH, '#2a0f1c');
    for (let y = 0; y < TH; y += 48) R(0, y, TW, 3, '#3a1626');
    R(18, 40, 40, 70, '#120a14'); R(22, 44, 32, 40, ((Math.floor(t * 4 + 0.5) % 2) + 2) % 2 ? '#ff4d4d' : '#5a1a1a');   // painel piscando
  } else if (tipo === 'estudio') {
    R(0, 0, TW, TH, '#24193d');
    for (let x = 10; x < TW; x += 60) { tx.globalAlpha = 0.18; tx.fillStyle = '#9b7bff'; tx.beginPath(); tx.moveTo(x, 0); tx.lineTo(x + 20, 0); tx.lineTo(x + 70, TH); tx.lineTo(x - 30, TH); tx.fill(); tx.globalAlpha = 1; }
  } else if (tipo === 'marte') {
    ceuT(0.05); dunasLonge(t, 0.66);
    R(0, TH * 0.8, TW, TH * 0.2, '#a24c30');
  } else if (tipo === 'noite') {
    R(0, 0, TW, TH, '#0e0b1c');
    for (let i = 0; i < 40; i++) R(hashT(i, 501) * TW, hashT(i, 502) * TH * 0.6, 2, 2, i % 5 ? '#6b6f86' : '#eef0f8');
  } else {   // base: dentro do módulo, parede de chapas e janela redonda com Marte lá fora
    R(0, 0, TW, TH, '#1e1a30');
    for (let x = 0; x < TW; x += 45) R(x, 0, 3, TH, '#262040');
    tx.fillStyle = '#3a3258'; tx.beginPath(); tx.arc(TW - 40, 70, 34, 0, Math.PI * 2); tx.fill();
    tx.fillStyle = '#e2905c'; tx.beginPath(); tx.arc(TW - 40, 70, 26, 0, Math.PI * 2); tx.fill();
    R(TW - 66, 78, 52, 18, '#c4643c');
  }
}
function rostoT(pal, o, t) {
  // o: { expr: neutro|feliz|susto|fala|esforco|pensa|determinado, boca: 0..1 (fala), olha: -1..1, seed }
  const cx = TW / 2, top = 84, bot = 312, hw = 90, e = o.expr || 'neutro';
  const oy = Math.round(Math.sin(t * 2.2 + (o.seed || 0)) * 1.5 + (e === 'susto' ? Math.sin(t * 30) * 1.2 : 0));
  tx.save(); tx.translate(0, oy);
  const sombra = escurece(pal.pele, 0.8), escuro = '#1b1530';
  // pescoço e ombros do traje (gola de metal + emblema)
  R(cx - 34, bot - 10, 68, 50, sombra);
  tx.fillStyle = pal.roupa; tx.beginPath(); tx.moveTo(18, TH); tx.lineTo(34, bot + 52); tx.lineTo(TW - 34, bot + 52); tx.lineTo(TW - 18, TH); tx.fill();
  R(TW - 70, bot + 52, 52, TH - bot - 52, escurece(pal.roupa, 0.78));
  R(cx - 62, bot + 30, 124, 18, '#9aa0b5'); R(cx - 62, bot + 30, 124, 4, '#eef0f8');
  R(cx + 30, bot + 76, 18, 12, '#eef0f8'); R(cx + 33, bot + 79, 12, 6, COR.ouro);
  // orelhas, cabeça e queixo
  R(cx - hw - 10, 176, 16, 44, sombra); R(cx + hw - 6, 176, 16, 44, sombra);
  blocoArred(cx - hw, top, cx + hw, bot - 34, 22, pal.pele);
  blocoArred(cx - hw + 16, bot - 60, cx + hw - 16, bot, 18, pal.pele);
  R(cx + hw - 22, top + 24, 22, bot - top - 70, sombra);                          // lado na sombra
  // cabelo ou boné
  if (pal.chapeu) {
    blocoArred(cx - hw - 6, top - 14, cx + hw + 6, top + 34, 12, pal.cabelo);
    R(cx - hw - 6, top + 26, 2 * hw + 50, 10, escurece(pal.cabelo, 0.82));         // aba
    R(cx - 14, top + 2, 28, 16, COR.marte);                                       // emblema da missão no boné
  } else {
    blocoArred(cx - hw - 4, top - 10, cx + hw + 4, top + 38, 14, pal.cabelo);
    R(cx - hw - 4, top + 20, 16, 74, pal.cabelo); R(cx + hw - 12, top + 20, 16, 60, pal.cabelo);
    R(cx - 40, top + 30, 50, 14, pal.cabelo);                                     // franja
  }
  // olhos (piscam), sobrancelhas
  const pisca = !['susto'].includes(e) && ((t + (o.seed || 0) * 0.37) % 3.3) < 0.13;
  const ey = 196, olhar = (o.olha || 0) * 7;
  for (const s of [-1, 1]) {
    const ox = cx + s * 40;
    const w = e === 'susto' ? 40 : 34, h = e === 'susto' ? 36 : (e === 'feliz' ? 16 : e === 'esforco' ? 12 : 24);
    if (pisca) R(ox - w / 2, ey - 2, w, 5, escuro);
    else {
      R(ox - w / 2, ey - h / 2, w, h, '#ffffff');
      const p = e === 'susto' ? 12 : 14;
      R(ox - p / 2 + olhar, ey - p / 2 + (e === 'pensa' ? -5 : 0), p, Math.min(p, h), escuro);
      R(ox - p / 2 + olhar + 3, ey - p / 2 + 2, 4, 4, '#ffffff');
      if (e === 'feliz') R(ox - w / 2, ey + h / 2 - 4, w, 4, pal.pele);               // olho sorrindo
    }
    const sb = e === 'susto' ? -40 : e === 'pensa' ? (s < 0 ? -30 : -22) : -24;
    if (e === 'determinado' || e === 'esforco') { R(ox - 20, ey + sb + (s < 0 ? 0 : 4), 20, 7, escurece(pal.cabelo, 0.85)); R(ox, ey + sb + (s < 0 ? 4 : 0), 20, 7, escurece(pal.cabelo, 0.85)); }
    else R(ox - 22, ey + sb, 44, 7, escurece(pal.cabelo, 0.85));
  }
  // nariz
  R(cx - 6, 222, 12, 26, sombra); R(cx - 10, 244, 20, 6, sombra);
  // bochechas
  if (e === 'feliz' || e === 'fala') { tx.globalAlpha = 0.3; R(cx - 82, 236, 26, 12, '#ff6b6b'); R(cx + 56, 236, 26, 12, '#ff6b6b'); tx.globalAlpha = 1; }
  // boca
  const my = 272;
  if (e === 'susto') { R(cx - 16, my - 10, 32, 38, escuro); R(cx - 11, my + 16, 22, 9, '#a03a3a'); }
  else if (e === 'feliz') { R(cx - 32, my - 6, 8, 8, escuro); R(cx + 24, my - 6, 8, 8, escuro); R(cx - 26, my, 52, 12, escuro); R(cx - 22, my, 44, 5, '#ffffff'); }
  else if (e === 'fala') { const h = 6 + (o.boca || 0) * 24; R(cx - 22, my - 2, 44, h, escuro); R(cx - 18, my - 2, 36, 4, '#ffffff'); if ((o.boca || 0) > 0.5) R(cx - 10, my + h - 10, 20, 7, '#a03a3a'); }
  else if (e === 'esforco') { R(cx - 30, my - 6, 60, 18, escuro); R(cx - 27, my - 3, 54, 12, '#ffffff'); for (let x = cx - 18; x < cx + 27; x += 9) R(x, my - 3, 2, 12, '#9aa0b5'); }
  else if (e === 'pensa') { R(cx - 8, my + 2, 22, 6, escuro); R(cx + 12, my - 2, 10, 6, escuro); }
  else if (e === 'determinado') { R(cx - 26, my, 52, 6, escuro); R(cx - 30, my + 4, 6, 6, escuro); R(cx + 24, my + 4, 6, 6, escuro); }
  else R(cx - 24, my, 48, 6, escuro);
  // suor (susto / esforço)
  if (e === 'susto' || e === 'esforco') { const q = (t * 0.9) % 1; R(cx + hw - 40, 150 + q * 90, 8, 12, '#bff8ff'); R(cx + hw - 38, 146 + q * 90, 4, 4, '#bff8ff'); }
  tx.restore();
}
function tomadaRosto(t, k, cena, tm) {
  const o = tm || {};
  const tl = o.laco ? t - EP.duracao : t;          // o último quadro desenha igual ao primeiro (o vídeo emenda)
  fundoRosto(o.fundo, tl);
  let boca = 0;
  if (o.expr === 'fala') {   // boca abre com a palavra que está sendo dita (é a voz dela/dele)
    const w = (cena.palavras || []).find((x) => t >= x.i && t < x.f);
    if (w) boca = 0.35 + 0.65 * Math.abs(Math.sin((t - w.i) * 16));
  }
  rostoT(o.quem.pal, { expr: o.expr, boca, olha: o.olha || 0, seed: o.seed || 0 }, tl);
  if (o.fundo === 'alarme') {   // luz vermelha girando por cima
    tx.globalCompositeOperation = 'lighter';
    const cxl = TW / 2 + Math.cos(tl * 4) * 160, g = tx.createRadialGradient(cxl, 140, 10, cxl, 140, 260);
    g.addColorStop(0, 'rgba(255,50,50,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
    tx.globalCompositeOperation = 'source-over';
  }
  TREMOR = o.expr === 'susto' ? 0.25 : 0;
  return () => { if (o.quem.mostra || o.quem.fundador) texto(o.quem.nome.toUpperCase(), W / 2, 268, 46, o.quem.fundador ? COR.ouro : '#ffffff', { maxW: W - 140 }); };
}

// quem aparece em close em cada tipo de cena (j = quantos closes a cena já teve)
function closeDaCena(c, j, t) {
  const alt = (a, b) => (j % 2 ? b : a);
  switch (c.tipo) {
    case 'problema': return { quem: heroiRosto(), expr: 'susto', fundo: 'alarme' };
    case 'abertura': return { quem: quemFundador(alt('vega', 'lia')), expr: 'feliz', fundo: 'base' };
    case 'populacao': return { quem: { ...colonoQualquer(40 + j), mostra: true }, expr: 'feliz', fundo: 'marte' };
    case 'resultado': return { quem: j % 3 === 1 ? { ...colonoQualquer(44 + j), mostra: true } : quemFundador(alt('vega', 'lia')), expr: 'feliz', fundo: 'base' };
    case 'correio': {
      const quem = (c.correio || {}).quem || 'vega';
      return c.correio && c.correio.fase === 'resposta' ? { quem: quemFundador(quem), expr: 'fala', fundo: 'estudio' }
        : { quem: quemFundador(quem), expr: 'pensa', fundo: 'estudio', olha: -1 };
    }
    case 'solucao': {
      const fim = c.fala_inicio + (c.fim - c.fala_inicio) * 0.75;
      return { quem: heroiRosto(), expr: t > fim ? 'feliz' : 'determinado', fundo: 'base' };
    }
    case 'missao':
      if (c.acao === 'apresentar') return { quem: quemFundador(alt('vega', 'lia')), expr: 'determinado', fundo: 'marte' };
      if (c.acao === 'ligar') return { quem: j % 2 ? { ...colonoQualquer(60 + j), mostra: true } : quemFundador('lia'), expr: 'feliz', fundo: 'marte' };
      return { quem: j % 3 === 2 ? quemFundador(alt('vega', 'lia')) : { ...colonoQualquer(50 + j), mostra: true }, expr: j % 3 === 2 ? 'determinado' : 'esforco', fundo: 'marte' };
    case 'fundacao': return { quem: { ...colonoQualquer(70 + j), mostra: true }, expr: 'esforco', fundo: 'marte' };
    case 'votacao': return { quem: quemFundador(alt('vega', 'lia')), expr: 'pensa', fundo: 'base', olha: alt(-1, 1) };
    case 'gancho': return { quem: quemFundador(alt('lia', 'vega')), expr: 'feliz', fundo: 'noite' };
    case 'expedicao': return { quem: quemFundador('vega'), expr: 'susto', fundo: 'base' };
    case 'reforma': return { quem: quemFundador(alt('lia', 'vega')), expr: 'feliz', fundo: 'base' };
    case 'decisao': return { quem: quemFundador(alt('vega', 'lia')), expr: 'determinado', fundo: 'base' };
    default: return { quem: { ...colonoQualquer(80 + j), mostra: true }, expr: 'feliz', fundo: 'marte' };
  }
}
function planejarRitmo() {
  INSERTOS = [];
  if (!EP.ritmo || !BLOCOS_LEG.length) return;
  const base = (t) => TOMADAS.find((x) => t >= x.ini && t < x.fim) || null;
  const cenaDe = (t) => EP.cenas.find((c) => t < c.fim) || EP.cenas[EP.cenas.length - 1];
  const POR_NOME = new Set(['boas_vindas', 'andarilhos', 'destaque', 'compras']);
  const conta = new Map(), closes = new Map();
  const blocos = BLOCOS_LEG.slice().sort((a, b) => a.ini - b.ini);
  blocos.forEach((b, i) => {
    const fim = Math.min(blocos[i + 1] ? blocos[i + 1].ini : b.fim, b.ini + 1.6), dur = fim - b.ini;
    if (dur < 0.4) return;
    const c = cenaDe(b.ini), j = conta.get(c) || 0;
    conta.set(c, j + 1);
    const tb = base(b.ini);
    let close = null;
    if (POR_NOME.has(c.tipo)) {   // quem é chamado pelo nome aparece em close na hora em que o nome é dito
      const f = (c.focos || []).find((x) => x.t >= b.ini - 0.25 && x.t < fim);
      const p = f && pessoaDoFoco(f.alvo);
      if (p) close = { quem: p, expr: 'feliz', fundo: 'marte' };
      else if (!tb && j % 2 === 1) close = closeDaCena(c, closes.get(c) || 0, b.ini);
    } else if (!tb) { if (j % 2 === 1) close = closeDaCena(c, closes.get(c) || 0, b.ini); }
    else if (tb.tipo === 'correio') { if (j % 2 === 1) close = closeDaCena(c, closes.get(c) || 0, b.ini); }
    else if (j % 3 === 2 && b.ini - tb.ini > 1.0 && tb.fim - fim > 0.3) close = closeDaCena(c, closes.get(c) || 0, b.ini);
    if (!close) return;
    closes.set(c, (closes.get(c) || 0) + 1);
    INSERTOS.push({ ini: b.ini, fim, tipo: 'rosto', cena: c, ...close, seed: i });
  });
  // 1º quadro: rosto grande do herói no susto, já no alarme (sem entrar do preto)
  const c0 = EP.cenas[0];
  const abre = c0.tipo === 'problema' ? { quem: heroiRosto(), expr: 'susto', fundo: 'alarme' } : closeDaCena(c0, 0, 0);
  const b0 = blocos[0], f0 = Math.max(1.1, b0 ? Math.min(b0.fim, (blocos[1] || b0).ini) : 1.1);
  INSERTOS = INSERTOS.filter((x) => x.ini >= f0);
  INSERTOS.unshift({ ini: 0, fim: f0, tipo: 'rosto', cena: c0, ...abre, seed: 0 });
  // último quadro: o MESMO close do começo, desenhado no tempo t - duração (no último quadro fica idêntico ao 1º)
  const ult = EP.cenas[EP.cenas.length - 1], ws = (ult.palavras || []);
  const ini = Math.max(EP.duracao - 1.4, ws.length ? ws[ws.length - 1].f + 0.15 : EP.duracao - 1.2);
  INSERTOS = INSERTOS.filter((x) => x.fim <= ini);
  INSERTOS.push({ ini, fim: EP.duracao + 1, tipo: 'rosto', cena: ult, ...abre, seed: 0, laco: true });
}
window.cortesDoRitmo = () => {   // para o som: um "whoosh" baixinho em cada corte para close (audio.py)
  if (!EP.ritmo) return [];
  return INSERTOS.filter((x) => x.ini > 0.5).map((x) => +x.ini.toFixed(3));
};
window.estatisticaRitmo = () => {
  const dur = EP.duracao, rosto = INSERTOS.reduce((a, x) => a + Math.min(x.fim, dur) - x.ini, 0);
  return { closes: INSERTOS.length, pct_rosto: +(100 * rosto / dur).toFixed(1), blocos: BLOCOS_LEG.length, dur };
};

// trechos de tempo de cada etapa dentro da fala da missão (frac = fração do texto; a fala é quase linear)
// ================================================================== ep. 13: reforma + pintura azul do módulo de pouso
// Votação do ep. 11 (SIM). Exclusivo: jato de areia dos robôs da Oficina arrancando os riscos, braço de spray subindo
// pela lateral e o módulo azul brilhando no fim da tarde. fabrica/modulo.json → cena 'reforma'.
function moduloLadoT(x, chao, s, o = {}) {   // o módulo de lado; o.riscos (0–1), o.azul (0–1: altura pintada, de baixo p/ cima)
  const w = 70 * s, h = 64 * s, topo = chao - h, base = chao - h * 0.25;
  for (const dx of [-1, 1]) seg({ x: x + dx * w * 0.32, y: base }, { x: x + dx * w * 0.62, y: chao }, 2 * s, '#6b6f86');
  const casco = (cor) => { tx.fillStyle = cor; tx.beginPath(); tx.moveTo(x - w / 2, base); tx.lineTo(x + w / 2, base); tx.lineTo(x + w * 0.3, topo); tx.lineTo(x - w * 0.3, topo); tx.fill(); };
  casco(o.lixado ? '#dde1ea' : '#c9ced9');
  const nR = Math.round(14 * (o.riscos ?? 1));
  for (let i = 0; i < nR; i++) R(x - w * 0.36 + hashT(i, 81) * w * 0.72, topo + 6 + hashT(i, 82) * (base - topo - 10), 3 * s + hashT(i, 83) * 7 * s, Math.max(1, s * 0.8), i % 3 ? '#9a6a50' : '#b8603c');
  const az = o.azul || 0;
  if (az > 0) {
    const yc = base - (base - topo) * az;
    tx.save(); tx.beginPath(); tx.rect(x - w, yc, w * 2, base - yc + 1); tx.clip();
    casco('#3f7bff');
    tx.fillStyle = '#2f63d8'; tx.beginPath(); tx.moveTo(x + w * 0.18, base); tx.lineTo(x + w / 2, base); tx.lineTo(x + w * 0.3, topo); tx.lineTo(x + w * 0.1, topo); tx.fill();   // sombra
    R(x - w / 2, base - 5 * s, w, 3 * s, '#e4e6f0');   // a faixa branca de baixo
    tx.restore();
  }
  R(x - 6 * s, chao - h * 0.7, 12 * s, 10 * s, az > 0.6 ? '#e4e6f0' : '#22357a');   // escotilha
  R(x - 4 * s, chao - h * 0.68, 8 * s, 6 * s, '#1b1530');
  R(x - 1, topo - 10 * s, 2, 10 * s, '#9aa0b5');                                    // antena
  return { topo, base, w };
}
function tomadaModJato(t, k) {
  // dois robôs da Oficina, um de cada lado, com a mangueira de jato: a nuvem de areia bate no casco e cada risco
  // vermelho da viagem some; o metal por baixo aparece claro
  TREMOR = 0.06;
  ceuT(0.08); dunasLonge(t, 0.52, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.6, mx = TW / 2;
  R(0, chao, TW, TH - chao, '#a24c30');
  const chega = saida(clamp(k / 0.18));
  const m = moduloLadoT(mx, chao, 2.4, { riscos: 1 - clamp((k - 0.15) / 0.75), lixado: k > 0.5 });
  for (const lado of [-1, 1]) {
    const rx = mx + lado * lerp(TW * 0.62, TW * 0.36, chega), dir = -lado;
    roboGrandeT(rx, chao, k < 0.18 ? t : 0, 1.5, { dir, olho: '#8fe6ff' });
    // o alvo do jato varre o casco de cima a baixo
    const alvoY = lerp(m.topo + 14, m.base - 6, (Math.sin(t * 2.4 + lado) + 1) / 2), alvoX = mx + lado * 32;
    const bico = { x: rx + dir * 14, y: chao - 34 };
    seg({ x: rx, y: chao - 30 }, bico, 3, '#4a4466');
    if (k > 0.15) for (let i = 0; i < 14; i++) {   // os grãos do jato (claros) indo do bico ao casco
      const q = (t * 3 + i / 14) % 1, sp = (hashT(i, Math.floor(t * 10)) - 0.5) * 10 * q;
      R(lerp(bico.x, alvoX, q), lerp(bico.y, alvoY, q) + sp, 3, 3, i % 3 ? '#f4d6b0' : '#ffffff');
    }
    if (k > 0.15) for (let i = 0; i < 6; i++) {   // a poeira vermelha que sai do casco
      const q = (t * 1.2 + i / 6 + (lado > 0 ? 0.5 : 0)) % 1;
      tx.globalAlpha = 0.5 * (1 - q); R(alvoX - lado * 4 + lado * q * 30, alvoY - q * 30, 6 + q * 10, 5 + q * 8, '#b8603c'); tx.globalAlpha = 1;
    }
  }
  return () => {
    texto('OFICINA EM AÇÃO', W / 2, 200, 40, COR.agua, { maxW: W - 120 });
    texto(k > 0.85 ? 'CASCO LIMPO!' : 'JATO DE AREIA', W / 2, 270, 56, k > 0.85 ? COR.ok : '#ffffff', { maxW: W - 100 });
  };
}
function tomadaModPinta(t, k) {
  // close na lateral do módulo: um trilho vertical com o braço de spray subindo; o leque de tinta azul cobre o metal
  // por faixas e a Lia acompanha de baixo, no tablet
  TREMOR = 0;
  ceuT(0.15); dunasLonge(t, 0.56, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.82, mx = TW * 0.42;
  R(0, chao, TW, TH - chao, '#a24c30');
  const sobe = clamp((k - 0.08) / 0.82);
  const m = moduloLadoT(mx, chao + 70, 4.2, { riscos: 0, lixado: true, azul: sobe });
  const yb = lerp(m.base - 6, m.topo + 6, sobe);                         // altura do braço
  const trilhoX = TW - 52;
  R(trilhoX, 40, 6, chao - 40, '#6b6f86'); for (let y = 44; y < chao; y += 10) R(trilhoX, y, 6, 2, '#4a4466');
  R(trilhoX - 6, yb - 8, 18, 16, '#ffc83d'); R(trilhoX - 6, yb - 8, 18, 3, '#fff0a0');   // o carrinho amarelo da Oficina
  const ponta = { x: trilhoX - 38, y: yb };
  seg({ x: trilhoX - 4, y: yb }, ponta, 4, '#9aa0b5'); R(ponta.x - 6, yb - 3, 6, 6, '#4a4466');
  if (sobe > 0 && sobe < 1) {   // o leque de tinta
    tx.globalAlpha = 0.45; tx.fillStyle = '#5b8cff'; tx.beginPath();
    tx.moveTo(ponta.x - 6, yb); tx.lineTo(ponta.x - 46, yb - 16); tx.lineTo(ponta.x - 46, yb + 16); tx.fill(); tx.globalAlpha = 1;
    for (let i = 0; i < 10; i++) { const q = (t * 4 + i / 10) % 1; R(ponta.x - 6 - q * 40, yb + (hashT(i, Math.floor(t * 8)) - 0.5) * 30 * q, 2, 2, '#8fb0ff'); }
  }
  const xl = TW * 0.2;
  const rl = ator(FUNDADOR_PAL.lia, { x: xl, chao, dir: 1, maoF: { x: xl + 16, y: chao - 60 }, alegre: k > 0.9 }, t, 2.8);
  ferramentaT('tablet', rl.maoF, rl.cotF, t, 2.8);
  return () => {
    texto(k > 0.9 ? 'AZUL!' : 'PINTANDO DE AZUL', W / 2, 220, k > 0.9 ? 90 : 52, '#5b8cff', { maxW: W - 100 });
    texto(Math.round(sobe * 100) + '%', W / 2, 330, 60, COR.ouro);
  };
}
function tomadaModPronto(t, k) {
  // fim da tarde, plano aberto: o módulo azul no meio do vermelho, um brilho de sol escorrendo pelo casco,
  // colonos chegando para ver e a Vega apontando para o céu (o céu da Terra)
  TREMOR = 0;
  ceuT(0.3, 0.05);
  tx.globalAlpha = 0.5; tx.fillStyle = '#ffd9a0'; tx.beginPath(); tx.arc(TW * 0.8, TH * 0.36, 16, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;   // o sol baixo
  dunasLonge(t, 0.5, ['#b8603c', '#8f4129']);
  const chao = TH * 0.72, mx = TW / 2;
  R(0, chao, TW, TH - chao, '#8f4129');
  tx.globalAlpha = 0.35; R(mx - 80, chao + 2, 160, 8, '#1c2f78'); tx.globalAlpha = 1;   // sombra azulada no chão
  const m = moduloLadoT(mx, chao, 2.6, { riscos: 0, lixado: true, azul: 1 });
  const g = (k * 1.4) % 1;   // o brilho do sol descendo em diagonal pelo casco
  tx.save(); tx.beginPath(); tx.moveTo(mx - m.w / 2, m.base); tx.lineTo(mx + m.w / 2, m.base); tx.lineTo(mx + m.w * 0.3, m.topo); tx.lineTo(mx - m.w * 0.3, m.topo); tx.clip();
  tx.globalAlpha = 0.6; tx.fillStyle = '#cfe0ff'; tx.beginPath();
  const gx = lerp(mx - m.w, mx + m.w, g); tx.moveTo(gx, m.topo); tx.lineTo(gx + 14, m.topo); tx.lineTo(gx - 26, m.base); tx.lineTo(gx - 40, m.base); tx.fill();
  tx.restore(); tx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {   // colonos chegando para ver
    const c = colonoQualquer(90 + i), lado = i % 2 ? 1 : -1, xf = mx + lado * (70 + i * 12);
    const anda = clamp((k - i * 0.08) / 0.4), x = lerp(lado > 0 ? TW + 20 : -20, xf, saida(anda)), festa = k > 0.6;
    ator(c.pal, { x, chao: chao + 26 + (i % 3) * 6, dir: -lado, anda: anda < 1 ? t * 7 : null, alegre: festa, pulo: festa && i % 2 ? Math.abs(Math.sin(t * 5 + i)) * 5 : 0 }, t, 2.2);
  }
  const xv = mx - 104;
  ator(FUNDADOR_PAL.vega, { x: xv, chao: chao + 30, dir: 1, alegre: true, maoF: k > 0.45 ? { x: xv + 12, y: chao - 40 } : null }, t, 2.4);
  return () => { if (k > 0.2) texto('MÓDULO AZUL!', W / 2, 230, 70, '#5b8cff', { maxW: W - 100 }); if (k > 0.5) texto('UM PEDAÇO DO CÉU DA TERRA', W / 2, 320, 30, '#ffffff', { maxW: W - 120 }); };
}

// ================================================================== ep. 14: conclusão da Cantina, fundação da Enfermaria
// e a votação "racionar água" (SIM) virando ação: o vazamento no cano do Extrator de Gelo achado e soldado.
// Tudo exclusivo: placa subindo na porta, Lia colhendo na estufa, a mesa posta, o rolo de ímãs, o forno de espelhos,
// a lanterna seguindo o cano no gelo, a solda na rachadura e o medidor do reservatório subindo.
function tomadaCantPlaca(t, k) {
  // de fora, ao entardecer: a fachada de tijolos com a chaminé; dois colonos puxam a corda da roldana e a placa
  // "CANTINA" sobe até o alto da porta; quando ela encaixa, as janelas acendem uma por uma
  TREMOR = 0;
  ceuT(0.3, 0.04); dunasLonge(t, 0.5, ['#b8603c', '#8f4129']);
  const chao = TH * 0.72, fx = TW / 2, fw = 180, topo = chao - 130;
  R(0, chao, TW, TH - chao, '#8f4129');
  R(fx - fw / 2, topo, fw, chao - topo, '#b0664a');                                       // parede de tijolo
  for (let y = topo + 8; y < chao; y += 8) { R(fx - fw / 2, y, fw, 1, '#8a4a34'); for (let x = fx - fw / 2 + ((y / 8) % 2 ? 0 : 7); x < fx + fw / 2; x += 14) R(x, y - 7, 1, 7, '#8a4a34'); }
  tx.fillStyle = '#c9ced9'; tx.beginPath(); tx.ellipse(fx, topo, fw / 2 + 6, 34, 0, Math.PI, 0); tx.fill();   // o domo
  R(fx + 46, topo - 70, 14, 50, '#6b6f86'); for (let i = 0; i < 4; i++) R(fx + 44, topo - 66 + i * 12, 18, 3, '#9aa0b5');   // a chaminé
  for (let i = 0; i < 5; i++) { const q = (t * 0.5 + i / 5) % 1; tx.globalAlpha = 0.45 * (1 - q); R(fx + 48 + Math.sin(q * 5 + i) * 6, topo - 76 - q * 60, 8 + q * 12, 6 + q * 8, '#f4f6fb'); tx.globalAlpha = 1; }
  const porta = { x: fx - 18, y: chao - 56, w: 36, h: 56 };
  R(porta.x, porta.y, porta.w, porta.h, '#2a2140'); R(porta.x + 4, porta.y + 4, porta.w - 8, porta.h - 4, '#3a3050');
  // as janelas acendem depois que a placa encaixa
  const encaixa = clamp((k - 0.1) / 0.55), luz = clamp((k - 0.68) / 0.25);
  for (let i = 0; i < 4; i++) {
    const wx = fx - fw / 2 + 16 + i * 44 + (i > 1 ? 16 : 0), on = luz * 4 > i;
    R(wx, chao - 96, 20, 22, '#4a4466'); R(wx + 2, chao - 94, 16, 18, on ? '#ffe08a' : '#1b1530');
    if (on) { tx.globalAlpha = 0.18; tx.fillStyle = '#ffe08a'; tx.beginPath(); tx.arc(wx + 10, chao - 85, 22, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  }
  // a roldana no alto, a corda e a placa subindo (balança um pouco até encaixar)
  const pyF = porta.y - 26, py = lerp(chao - 10, pyF, saida(encaixa)), bal = encaixa < 1 ? Math.sin(t * 5) * 3 * (1 - encaixa) : 0;
  R(fx - 2, topo - 4, 4, 6, '#4a4466'); seg({ x: fx, y: topo }, { x: fx + bal, y: py }, 1.4, '#e8d6b0');
  seg({ x: fx, y: topo }, { x: fx + 74, y: chao - 40 }, 1.4, '#e8d6b0');
  R(fx - 40 + bal, py, 80, 20, '#ffc83d'); R(fx - 40 + bal, py, 80, 3, '#fff0a0'); R(fx - 38 + bal, py + 17, 76, 3, '#c9902a');
  for (let i = 0; i < 7; i++) R(fx - 32 + i * 10 + bal, py + 7, 6, 6, '#5a3420');            // as letras (pixel)
  for (let i = 0; i < 2; i++) {   // os dois puxando a corda, um atrás do outro
    const c = colonoQualquer(120 + i), x = fx + 80 + i * 18, puxa = encaixa < 1 ? Math.sin(t * 6 + i) * 3 : 0;
    ator(c.pal, { x, chao, dir: -1, alegre: luz > 0.5, maoF: { x: x - 10 + puxa, y: chao - 40 + i * 3 }, maoT: { x: x - 6 + puxa, y: chao - 36 + i * 3 } }, t, 2.4);
  }
  return () => {
    texto('ÚLTIMOS RETOQUES', W / 2, 210, 34, COR.agua, { maxW: W - 120 });
    if (luz > 0.3) texto('LUZES ACESAS!', W / 2, 290, 52, COR.ok, { maxW: W - 100 });
  };
}
function tomadaCantSalada(t, k) {
  // dentro da estufa, luz roxa das lâmpadas de cultivo: a Lia passa pela fileira de alfaces na calha de água,
  // corta as folhas maiores e põe na cesta; a cesta vai enchendo de verde
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a1430');
  for (let x = -20; x < TW + 20; x += 40) { tx.strokeStyle = '#3a3060'; tx.lineWidth = 2; tx.beginPath(); tx.arc(x + 20, TH * 0.9, TW * 0.9, Math.PI * 1.1, Math.PI * 1.9); tx.stroke(); }   // o vidro curvo
  for (let i = 0; i < 4; i++) { const lx = 30 + i * 70; R(lx, 40, 40, 5, '#4a4466'); tx.globalAlpha = 0.22; tx.fillStyle = '#d66bff'; tx.beginPath(); tx.moveTo(lx, 45); tx.lineTo(lx + 40, 45); tx.lineTo(lx + 70, TH * 0.6); tx.lineTo(lx - 30, TH * 0.6); tx.fill(); tx.globalAlpha = 1; R(lx + 2, 45, 36, 3, '#f0a8ff'); }
  const piso = TH * 0.74, calhaY = TH * 0.56;
  R(0, piso, TW, TH - piso, '#2a2140');
  R(0, calhaY, TW, 10, '#9aa0b5'); R(0, calhaY + 2, TW, 4, '#3fd0c9');                   // a calha com água correndo
  for (let i = 0; i < 6; i++) R(((t * 30 + i * 47) % (TW + 20)) - 10, calhaY + 3, 6, 1, '#bff6f2');
  R(0, calhaY + 10, TW, 6, '#6b6f86'); for (const x of [20, TW / 2, TW - 26]) R(x, calhaY + 16, 6, piso - calhaY - 16, '#4a4466');   // tampo e pés da bancada
  const xl = lerp(TW - 40, 50, suave(k)), colhidas = new Set();
  for (let i = 0; i < 9; i++) {   // as alfaces: as que a Lia já passou ficam pequenas (colhidas)
    const ax = 16 + i * 30, colhida = ax > xl + 10;
    if (colhida) colhidas.add(i);
    const r = colhida ? 5 : 12 + hashT(i, 9) * 4, bal = Math.sin(t * 2 + i) * 1;
    tx.fillStyle = colhida ? '#3c8a44' : '#4ed37a'; tx.beginPath(); tx.ellipse(ax + bal, calhaY - r * 0.6, r, r * 0.8, 0, 0, Math.PI * 2); tx.fill();
    if (!colhida) { tx.fillStyle = '#8af0a4'; tx.beginPath(); tx.ellipse(ax - 3 + bal, calhaY - r * 0.9, r * 0.4, r * 0.3, 0, 0, Math.PI * 2); tx.fill(); }
  }
  const corta = Math.abs(Math.sin(t * 5)) ;
  const pisoL = piso + 26;   // a Lia na frente da bancada, alcançando a calha
  const rl = ator(FUNDADOR_PAL.lia, { x: xl, chao: pisoL, dir: -1, anda: t * 4, maoF: { x: xl - 16, y: calhaY - 4 - corta * 6 }, maoT: { x: xl + 12, y: pisoL - 44 } }, t, 3.4);
  // a cesta na outra mão, enchendo
  const cx = xl + 16, cy = pisoL - 42, n = colhidas.size;
  R(cx - 12, cy, 24, 14, '#c9902a'); R(cx - 12, cy, 24, 2, '#e8b45a'); seg({ x: cx - 10, y: cy }, { x: cx, y: cy - 10 }, 1.4, '#c9902a'); seg({ x: cx, y: cy - 10 }, { x: cx + 10, y: cy }, 1.4, '#c9902a');
  for (let j = 0; j < n; j++) { tx.fillStyle = j % 2 ? '#4ed37a' : '#8af0a4'; tx.beginPath(); tx.ellipse(cx - 8 + (j % 4) * 5, cy - 2 - Math.floor(j / 4) * 3, 4, 3, 0, 0, Math.PI * 2); tx.fill(); }
  void rl;
  return () => {
    texto('DA ESTUFA PARA A MESA', W / 2, 210, 34, COR.agua, { maxW: W - 120 });
    texto(n + ' PÉS DE ALFACE', W / 2, 290, 48, COR.ok, { maxW: W - 100 });
  };
}
function tomadaCantMesa(t, k) {
  // a mesa comprida em perspectiva, vista da ponta: os colonos sentam dos dois lados, os pratos chegam fumegando
  // pela mesa (de mão em mão) e no fim todos levantam o copo com canudo, que passa pelo bico do capacete
  TREMOR = 0;
  R(0, 0, TW, TH, '#3a2430');
  for (let y = 60; y < TH * 0.42; y += 20) { R(0, y, TW, 1, '#4a3040'); for (let x = (y / 20) % 2 ? 0 : 10; x < TW; x += 20) R(x, y - 19, 1, 19, '#4a3040'); }
  const fundoY = TH * 0.42;
  R(0, fundoY, TW, TH - fundoY, '#5a3a2a');
  for (let i = 0; i < 3; i++) { const lx = TW * (0.25 + i * 0.25); R(lx, 0, 2, 50, '#2a2140'); R(lx - 7, 50, 16, 5, '#ffe58a'); tx.globalAlpha = 0.13; tx.fillStyle = '#ffd08a'; tx.beginPath(); tx.arc(lx + 1, 56, 50, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  // a mesa em trapézio (estreita lá no fundo, larga perto da câmera)
  const y0 = fundoY + 6, y1 = TH - 30, cx = TW / 2;
  tx.fillStyle = '#7a4a30'; tx.beginPath(); tx.moveTo(cx - 20, y0); tx.lineTo(cx + 20, y0); tx.lineTo(cx + 110, y1); tx.lineTo(cx - 110, y1); tx.fill();
  tx.fillStyle = '#e8e0d0'; tx.beginPath(); tx.moveTo(cx - 6, y0); tx.lineTo(cx + 6, y0); tx.lineTo(cx + 34, y1); tx.lineTo(cx - 34, y1); tx.fill();   // a toalha no meio
  const brinde = k > 0.72, N = 4;
  for (let i = 0; i < N; i++) {   // colonos dos dois lados, do fundo (pequeno) para a frente (grande)
    const q = i / (N - 1), y = lerp(y0 + 10, y1 - 30, q), larg = lerp(28, 104, q), E = lerp(1.2, 2.6, q);
    for (const lado of [-1, 1]) {
      const c = colonoQualquer(130 + i * 2 + (lado > 0 ? 1 : 0)), x = cx + lado * (larg + 10 * E);
      const senta = clamp((k - q * 0.15) / 0.2);
      ator(c.pal, { x, chao: y + 4, dir: -lado, agacha: 0.6 * senta, alegre: brinde, maoF: brinde ? { x: x - lado * 4 * E, y: y - 20 * E } : null }, t, E);
      if (brinde) { R(x - lado * 4 * E - E, y - 22 * E, 2 * E, 4 * E, '#bff6f2'); seg({ x: x - lado * 4 * E, y: y - 22 * E }, { x: x - lado * 2 * E, y: y - 26 * E }, Math.max(1, E * 0.6), '#ff7a9c'); }
      // o prato chega deslizando pela mesa (de mão em mão, de trás para a frente)
      const chega = clamp((k - 0.2 - q * 0.25) / 0.15);
      if (chega > 0) {
        const px = lerp(cx, cx + lado * (larg - 4 * E), saida(chega)), pw = 9 * E;
        tx.fillStyle = '#f4f6fb'; tx.beginPath(); tx.ellipse(px, y, pw, pw * 0.35, 0, 0, Math.PI * 2); tx.fill();
        tx.fillStyle = i % 2 ? '#4ed37a' : '#e89a55'; tx.beginPath(); tx.ellipse(px, y - E, pw * 0.6, pw * 0.22, 0, 0, Math.PI * 2); tx.fill();
        for (let v = 0; v < 2; v++) { const s = (t * 0.8 + v / 2 + i * 0.3) % 1; tx.globalAlpha = 0.4 * (1 - s); R(px - 2 + v * 4, y - 4 * E - s * 14 * E, 2 * E, 3 * E, '#f4f6fb'); tx.globalAlpha = 1; }
      }
    }
  }
  return () => {
    texto(brinde ? 'SAÚDE, MARTE!' : 'MESA POSTA', W / 2, 220, brinde ? 64 : 52, brinde ? COR.ouro : '#ffffff', { maxW: W - 100 });
    if (brinde) texto('CANTINA COMUNITÁRIA ABERTA', W / 2, 310, 30, COR.ok, { maxW: W - 120 });
  };
}
// ---------------------------------------------------------------- fundação da Enfermaria (exclusiva)
// Sem rodo, rolo, aspirador, sacos, estacas, laser, concreto ou micro-ondas: um robô com um rolo de ímãs puxa a
// poeira de ferro do terreno (atrapalha os aparelhos médicos) e um forno de espelhos derrete basalto em placas de piso.
function tomadaEnfIma(t, k) {
  // de lado: o robô empurra um rolo listrado (ímãs); a poeira preta de ferro pula do chão e gruda no rolo, que vai
  // ficando escuro e peludo; atrás dele o chão fica avermelhado limpo. Um colono passa a bússola: a agulha para de girar
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.56, rx = lerp(TW - 70, 40, suave(k));
  R(0, chao, TW, TH - chao, '#b0583a');
  for (let x = 0; x < TW; x += 3) {   // à frente do rolo, o chão salpicado de grãos pretos; atrás, limpo
    if (x < rx - 16 && hashT(x, 91) > 0.55) R(x, chao + hashT(x, 92) * 26, 2, 2, '#2a2430');
  }
  // os grãos voando até o rolo (atraídos)
  for (let i = 0; i < 18; i++) {
    const q = (t * 1.6 + i / 18) % 1, sx = rx - 24 - hashT(i, 93) * 40, sy = chao + 4 + hashT(i, 94) * 20;
    R(lerp(sx, rx, q * q), lerp(sy, chao - 14, q * q), 2, 2, '#2a2430');
  }
  // o rolo: listras vermelha/cinza (polos), girando; a crosta preta cresce com k
  const rr = 16, ang = t * 6;
  tx.fillStyle = '#9aa0b5'; tx.beginPath(); tx.arc(rx, chao - rr + 2, rr, 0, Math.PI * 2); tx.fill();
  for (let j = 0; j < 6; j++) { const a = ang + j * Math.PI / 3; tx.fillStyle = j % 2 ? '#e04f5f' : '#c9ced9'; tx.beginPath(); tx.moveTo(rx, chao - rr + 2); tx.arc(rx, chao - rr + 2, rr, a, a + Math.PI / 3); tx.fill(); }
  for (let j = 0; j < Math.floor(k * 40); j++) { const a = hashT(j, 95) * Math.PI * 2, d = rr + hashT(j, 96) * 3; R(rx + Math.cos(a + ang * 0.2) * d - 1, chao - rr + 2 + Math.sin(a + ang * 0.2) * d - 1, 3, 3, '#2a2430'); }
  // o robô que empurra (atrás, à direita)
  seg({ x: rx, y: chao - rr + 2 }, { x: rx + 40, y: chao - 30 }, 3, '#4a4466');
  roboGrandeT(rx + 54, chao, t, 1.2, { dir: -1, olho: '#8fe6ff' });
  // o colono com a bússola, no trecho já limpo (à direita)
  if (k > 0.35) {
    const c = colonoQualquer(140), xc = Math.min(TW - 30, rx + 120), calma = k > 0.6;
    const r = ator(c.pal, { x: xc, chao: chao + 22, dir: -1, maoF: { x: xc - 14, y: chao - 18 } }, t, 2.4);
    void r;
    const bx = xc - 18, by = chao - 22, ag = calma ? -Math.PI / 2 + Math.sin(t * 2) * 0.1 : t * 9;
    tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(bx, by, 6, 0, Math.PI * 2); tx.fill();
    seg({ x: bx, y: by }, { x: bx + Math.cos(ag) * 5, y: by + Math.sin(ag) * 5 }, 1.2, '#e04f5f');
  }
  return placaFund(k > 0.85 ? 'TERRENO SEM FERRO!' : 'ROLO DE ÍMÃS', t, k > 0.85 ? COR.ok : COR.ouro);
}
function tomadaEnfBasalto(t, k) {
  // à esquerda, o forno de espelhos: um leque de espelhos concentra o sol num cadinho que brilha laranja; o basalto
  // derretido escorre na forma, esfria do laranja ao cinza-escuro, e as placas são encaixadas no piso, uma a uma
  TREMOR = 0;
  ceuT(0.02); dunasLonge(t, 0.48, ['#d18a5c', '#b8603c']);
  tx.globalAlpha = 0.6; tx.fillStyle = '#fff6c8'; tx.beginPath(); tx.arc(TW * 0.85, 46, 12, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;   // o sol
  const chao = TH * 0.5;
  R(0, chao, TW, TH - chao, '#b0583a');
  // o leque de espelhos (arco) apontando para o cadinho
  const fx = 70, fy = chao - 50;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.62 + i * 0.06), mx = fx + 21 + Math.cos(a) * 70, my = fy - 30 - Math.sin(a) * 40;
    seg({ x: mx, y: my + 10 }, { x: mx, y: chao }, 2, '#6b6f86');
    R(mx - 7, my, 14, 10, '#cfe0ff'); R(mx - 7, my, 14, 2, '#ffffff');
    tx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4 + i); tx.strokeStyle = '#fff6c8'; tx.lineWidth = 2; tx.beginPath(); tx.moveTo(mx, my + 5); tx.lineTo(fx + 20, fy); tx.stroke(); tx.globalAlpha = 1;
  }
  // o cadinho brilhando e a forma recebendo o basalto
  const quente = 0.7 + 0.3 * Math.sin(t * 8);
  R(fx + 10, fy - 6, 22, 16, '#4a4466'); tx.globalAlpha = quente; R(fx + 13, fy - 4, 16, 8, '#ffb347'); tx.globalAlpha = 1;
  tx.globalAlpha = 0.3; tx.fillStyle = '#ffb347'; tx.beginPath(); tx.arc(fx + 21, fy, 18, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  const derrama = (t * 0.8) % 1;
  for (let i = 0; i < 5; i++) R(fx + 30 + i * 2, fy + 8 + ((derrama * 30 + i * 6) % 24), 3, 3, '#ff7a3d');
  // o piso: 8 placas encaixadas lado a lado em perspectiva; cada placa nova chega laranja e esfria
  const N = 8, feitas = k * N;
  for (let i = 0; i < N; i++) {
    const q = clamp(feitas - i);
    if (q <= 0) { R(104 + (i % 4) * 36, chao + 12 + Math.floor(i / 4) * 28, 32, 24, '#9a4a30'); continue; }   // o lugar vazio marcado
    const x = 104 + (i % 4) * 36, y = chao + 12 + Math.floor(i / 4) * 28 - (q < 0.4 ? (0.4 - q) * 40 : 0);
    const esfria = clamp((q - 0.3) / 0.7), cor = esfria > 0.9 ? '#3a3442' : esfria > 0.5 ? '#6a3a2e' : '#ff7a3d';
    R(x, y, 32, 24, cor); R(x, y, 32, 2, esfria > 0.9 ? '#5a5466' : '#ffb347');
    if (esfria < 0.6) { tx.globalAlpha = 0.4 * (1 - esfria); R(x + 6, y - 10, 6, 8, '#f4f6fb'); R(x + 20, y - 14, 6, 10, '#f4f6fb'); tx.globalAlpha = 1; }
  }
  // dois colonos com a pinça carregando a placa nova
  const iAtual = Math.min(N - 1, Math.floor(feitas)), xa = 104 + (iAtual % 4) * 36 + 16;
  for (const lado of [-1, 1]) {
    const c = colonoQualquer(150 + (lado > 0 ? 1 : 0)), x = xa + lado * 26;
    ator(c.pal, { x, chao: chao + 70 + Math.floor(iAtual / 4) * 28, dir: -lado, maoF: { x: xa + lado * 14, y: chao + 22 + Math.floor(iAtual / 4) * 28 } }, t, 2.2);
  }
  return placaFund(k > 0.9 ? 'PISO DE BASALTO PRONTO!' : 'FORNO DE ESPELHOS', t, k > 0.9 ? COR.ok : COR.ouro);
}
function tomadaEnfPlacas(t, k, cena) {
  // o robô-aranha traz a placa branca pendurada no guincho e baixa no encaixe; embaixo, o robozinho aparafusa
  // (a chave gira e solta faísca); as placas já postas ficam à esquerda, em fila, com os parafusos brilhando
  TREMOR = 0;
  ceuT(0.12); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.68;
  R(0, chao, TW, TH - chao, '#9a4a30');
  for (let x = 0; x < TW; x += 30) { R(x, chao, 29, 14, '#3a3442'); R(x, chao, 29, 2, '#5a5466'); }   // o piso de basalto
  const N = 5, feitas = k * N, at = Math.min(N - 1, Math.floor(feitas)), q = feitas - at, pw = 30, ph = 120, x0 = 22;
  const placa = (x, y, a = 1) => { tx.globalAlpha = a; R(x, y, pw - 2, ph, '#eef0f8'); R(x, y, pw - 2, 3, '#ffffff'); R(x + pw - 4, y, 2, ph, '#c9ced9'); for (const py of [6, ph / 2, ph - 8]) { R(x + 3, y + py, 3, 3, '#9aa0b5'); R(x + pw - 9, y + py, 3, 3, '#9aa0b5'); } tx.globalAlpha = 1; };
  for (let i = 0; i < at; i++) placa(x0 + i * pw, chao - ph);
  // a placa da vez: desce até o encaixe (0 → 0.5), depois é aparafusada (0.5 → 1)
  const xa = x0 + at * pw, desce = saida(clamp(q / 0.5)), ya = lerp(chao - ph - 90, chao - ph, desce);
  placa(xa, ya);
  const ax = xa + 14 + 40 * (1 - desce), ay = ya - 60;
  aranhaT(ax, ay, t, desce < 1, ya - (ay - 18));
  // o robozinho aparafusando no pé da placa
  const rx = xa + pw + 26;
  roboGrandeT(rx, chao, q > 0.5 ? t : 0, 1.1, { dir: -1, olho: '#8fe6ff' });
  if (q > 0.5) {
    const a = t * 14; seg({ x: rx - 18, y: chao - 16 }, { x: xa + pw - 6 + Math.cos(a) * 2, y: chao - 10 + Math.sin(a) * 2 }, 2, '#c9ced9');
    if (Math.floor(t * 12) % 2) for (let i = 0; i < 4; i++) R(xa + pw - 8 + (hashT(i, Math.floor(t * 12)) - 0.5) * 14, chao - 12 - hashT(i, 9) * 10, 2, 2, i % 2 ? '#ffc83d' : '#ffffff');
  }
  // um colono confere o prumo com o nível (bolha no meio quando a placa assenta)
  const c = colonoQualquer(191), cx = Math.max(xa - 30, 30);
  ator(c.pal, { x: cx, chao, dir: 1, maoF: { x: cx + 14, y: chao - 70 } }, t, 2.3);
  R(cx + 10, chao - 92, 6, 40, '#ffc83d'); R(cx + 11, chao - 74 + (desce < 1 ? Math.sin(t * 6) * 6 : 0), 4, 4, '#4ed37a');
  return placaEtapa(k > 0.92 ? 'PAREDES DE PÉ!' : 'PLACAS DUPLAS', cena, t, 200);
}
function tomadaEnfFiltro(t, k, cena) {
  // de perto, no teto do quarto: o braço do robô encaixa o cartucho do filtro (dobrinhas brancas); a hélice gira
  // atrás e as bolinhas verdes vêm do quarto, batem nas dobrinhas e grudam; por cima sai só ar limpo
  TREMOR = 0;
  R(0, 0, TW, TH, '#e8f6f2');
  for (let y = 0; y < TH; y += 32) R(0, y, TW, 1, '#d4e8e2');
  const cx = TW / 2, fy = TH * 0.36, fw = 180, fh = 90;
  R(cx - fw / 2 - 12, fy - 12, fw + 24, fh + 24, '#4a4466'); R(cx - fw / 2 - 12, fy - 12, fw + 24, 4, '#6b6f86');   // a caixa no teto
  // a hélice atrás (vista pelas frestas)
  const pa = t * 12;
  for (let j = 0; j < 4; j++) seg({ x: cx, y: fy + fh / 2 }, { x: cx + Math.cos(pa + j * Math.PI / 2) * 40, y: fy + fh / 2 + Math.sin(pa + j * Math.PI / 2) * 40 }, 6, '#6b6f86');
  R(cx - 5, fy + fh / 2 - 5, 10, 10, '#2a2140');
  // o cartucho: entra deslizando pela direita (o braço empurra) e fica
  const entra = saida(clamp(k / 0.25)), ox = lerp(fw + 40, 0, entra), sujo = clamp((k - 0.25) / 0.75);
  for (let i = 0; i < 18; i++) {   // as dobrinhas (zigue-zague)
    const x = cx - fw / 2 + i * (fw / 18) + ox;
    R(x, fy, fw / 18 - 1, fh, i % 2 ? '#ffffff' : '#e4e6f0');
    R(x, fy, 1, fh, '#c9ced9');
  }
  for (let i = 0; i < Math.floor(sujo * 70); i++) R(cx - fw / 2 + 4 + hashT(i, 61) * (fw - 8) + ox, fy + 4 + hashT(i, 62) * (fh - 8), 3, 3, '#5fc46a');   // germes presos
  R(cx - fw / 2 + ox, fy + fh, fw, 6, '#9aa0b5');
  // o braço do robô (vem da direita) empurrando o cartucho
  if (k < 0.35) {
    const bx = cx + fw / 2 + ox + 6;
    R(bx, fy + fh / 2 - 6, TW - bx + 10, 12, '#ffc83d'); R(bx, fy + fh / 2 - 6, TW - bx + 10, 3, '#ffe58a');
    R(bx - 4, fy + fh / 2 - 12, 8, 24, '#6b6f86');
  }
  // as bolinhas verdes subindo e grudando; ar limpo saindo por cima
  if (entra >= 1) for (let i = 0; i < 16; i++) {
    const q = (t * 0.6 + i / 16) % 1, sx = cx - 120 + hashT(i, 63) * 240, alvoX = cx - fw / 2 + 6 + hashT(i, 64) * (fw - 12);
    R(lerp(sx, alvoX, q), lerp(TH * 0.9, fy + fh, q), 4, 4, '#5fc46a');
  }
  for (let i = 0; i < 6; i++) { const q = (t * 0.7 + i / 6) % 1; tx.globalAlpha = 0.6 * (1 - q); R(cx - 60 + i * 24, fy - 20 - q * 60, 6, 8, '#ffffff'); tx.globalAlpha = 1; }
  // a lupa mostrando um germe preso de perto
  if (sujo > 0.3) {
    const lx = 70, ly = TH * 0.66;
    tx.fillStyle = '#ffffff'; tx.beginPath(); tx.arc(lx, ly, 34, 0, Math.PI * 2); tx.fill();
    for (let i = 0; i < 6; i++) R(lx - 30 + i * 10, ly - 30, 9, 60, i % 2 ? '#f4f6fb' : '#e4e6f0');
    R(lx - 8, ly - 8, 16, 16, '#5fc46a'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t; R(lx + Math.cos(a) * 12 - 1, ly + Math.sin(a) * 12 - 1, 3, 3, '#3a9a48'); }
    tx.strokeStyle = '#4a4466'; tx.lineWidth = 5; tx.beginPath(); tx.arc(lx, ly, 34, 0, Math.PI * 2); tx.stroke();
    seg({ x: lx + 24, y: ly + 24 }, { x: lx + 48, y: ly + 48 }, 7, '#4a4466');
  }
  return placaEtapa(k > 0.85 ? 'NENHUM GERME ESCAPA!' : 'FILTRO DE DOBRINHAS', cena, t, 200);
}
function tomadaEnfAgua(t, k, cena) {
  // as paredes da Enfermaria são duplas: um robô-tanque bombeia água do Extrator de Gelo para o vão, seção por seção.
  // Os riscos amarelos da radiação do espaço caem do céu: atravessam a seção vazia e param na que já tem água
  TREMOR = 0;
  ceuT(0.2); dunasLonge(t, 0.4, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.66;
  R(0, chao, TW, TH - chao, '#9a4a30'); for (let x = 0; x < TW; x += 18) R(x, chao, 9, 3, '#b0583a');   // o piso de basalto à frente
  const N = 4, x0 = 60, wS = 48, topo = chao - 150, enche = k * N;
  for (let i = 0; i < N; i++) {
    const x = x0 + i * wS, q = clamp(enche - i), nivel = chao - 6 - q * (chao - 6 - topo - 6);
    R(x, topo, wS - 2, chao - topo, 'rgba(220,236,255,0.18)');                     // o vão, vazio
    if (q > 0) {
      const g = tx.createLinearGradient(0, nivel, 0, chao); g.addColorStop(0, '#5ab4ff'); g.addColorStop(1, '#1d5fb0');
      tx.fillStyle = g; tx.fillRect(x + 3, nivel, wS - 8, chao - 6 - nivel);
      if (q < 1) for (let j = 0; j < 5; j++) R(x + 4 + j * 8, nivel - 1 + Math.round(Math.sin(t * 8 + j + i) * 1.2), 6, 2, '#bfe6ff');   // a superfície mexendo
      for (let j = 0; j < 3; j++) { const b = (t * 0.8 + j / 3 + i * 0.2) % 1; if (chao - 10 - b * (chao - nivel) > nivel + 2) R(x + 10 + j * 11, chao - 10 - b * (chao - nivel), 2, 2, '#dff2ff'); }
    }
    R(x, topo, 3, chao - topo, '#eef0f8'); R(x + wS - 5, topo, 3, chao - topo, '#eef0f8');   // as duas placas brancas
    R(x - 1, topo - 4, wS, 5, '#c9ced9');
  }
  // a mangueira do robô-tanque até a seção que está enchendo
  const at = Math.min(N - 1, Math.floor(enche)), hx = x0 + at * wS + wS / 2;
  const rx = 30;
  roboGrandeT(rx, chao + 2, t, 1.0, { dir: 1, olho: '#8fe6ff' });
  R(rx - 18, chao - 58, 36, 26, '#3a7bd5'); R(rx - 18, chao - 58, 36, 4, '#8fd0ff');
  for (let i = 0; i <= 20; i++) { const q = i / 20, px = lerp(rx + 10, hx, q), py = lerp(chao - 56, topo - 10, q) - Math.sin(q * Math.PI) * 26; R(px - 2, py - 2, 4, 4, '#2a2140'); }
  if (k < 0.98) for (let i = 0; i < 4; i++) R(hx - 2 + (i % 2) * 2, topo - 6 + ((t * 60 + i * 9) % 30), 3, 4, '#8fd0ff');   // a água caindo no vão
  // a radiação: riscos que descem na diagonal; param no topo da água ou atravessam a seção vazia
  for (let i = 0; i < 14; i++) {
    const s = Math.floor(hashT(i, 61) * N), x = x0 + s * wS + 6 + hashT(i, 62) * (wS - 14), q = (t * 0.9 + hashT(i, 63)) % 1;
    const cheia = clamp(enche - s) >= 1, para = cheia ? topo + 8 : chao + 40, y = lerp(-20, para, q);
    if (cheia && q > 0.92) { R(x - 3, topo + 4, 7, 3, '#fff4a0'); continue; }   // o risco morre na água
    seg({ x: x - 8, y: y - 16 }, { x, y }, 2, cheia ? '#fff4a0' : '#ffd23f');
  }
  const rb = x0 + N * wS + 18;   // o robozinho conferindo a vedação no pé da parede (luz verde = sem vazamento)
  roboGrandeT(rb, chao + 2, t, 0.9, { dir: -1, olho: '#8fe6ff' });
  R(rb - 22, chao - 26, 8, 8, '#2a2140'); R(rb - 20, chao - 24, 4, 4, Math.floor(t * 2) % 2 ? '#4ed37a' : '#2a6a3a');
  return placaEtapa(k > 0.92 ? 'RADIAÇÃO BARRADA!' : 'PAREDE DE ÁGUA', cena, t, 200);
}
function tomadaEnfIsola(t, k, cena) {
  // corte da Enfermaria por dentro: à direita o quarto de isolamento, no meio a antecâmara com DUAS portas que nunca
  // abrem juntas (luz verde numa, vermelha na outra). Um colono entra passo a passo. No teto do quarto, o exaustor
  // puxa o ar por um filtro: as bolinhas de "germe" grudam no filtro, que vai escurecendo; lá fora só sai ar limpo
  TREMOR = 0;
  R(0, 0, TW, TH, '#1c2a3a');
  const piso = TH * 0.7, teto = TH * 0.28;
  R(0, piso, TW, TH - piso, '#3a3442'); for (let x = 0; x < TW; x += 28) R(x, piso, 1, TH - piso, '#2a2632');   // piso de basalto
  R(0, teto - 8, TW, 8, '#eef0f8');
  R(0, teto, TW, piso - teto, '#d8e4ee');                                             // corredor (esquerda)
  const dA = 104, dB = 160;                                                           // portas A (externa) e B (interna)
  R(dA, teto, dB - dA, piso - teto, '#c4dde8');                                       // a antecâmara
  R(dB, teto, TW - dB, piso - teto, '#e8f6f2');                                       // o quarto
  // a cama do quarto
  R(TW - 74, piso - 26, 62, 8, '#9aa0b5'); R(TW - 74, piso - 34, 62, 8, '#f4f6fb'); R(TW - 74, piso - 38, 16, 6, '#ffffff'); R(TW - 72, piso - 18, 3, 18, '#6b6f86'); R(TW - 18, piso - 18, 3, 18, '#6b6f86');
  // o ciclo: A abre → entra → A fecha → B abre → entra no quarto → B fecha
  const c = (t / 7) % 1;
  const abreA = c > 0.08 && c < 0.36 ? suave(clamp(Math.min((c - 0.08) / 0.07, (0.36 - c) / 0.07))) : 0;
  const abreB = c > 0.5 && c < 0.8 ? suave(clamp(Math.min((c - 0.5) / 0.07, (0.8 - c) / 0.07))) : 0;
  const porta = (x, a) => {
    const h = piso - teto - 10;
    R(x - 4, teto, 8, piso - teto, '#6b6f86');
    R(x - 3, teto + 6 + a * (h - 4), 6, h - a * (h - 4), '#9aa0b5');                  // a porta sobe para dentro do teto
    R(x - 3, teto + 6 + a * (h - 4), 6, 3, '#c9ced9');
  };
  porta(dA, abreA); porta(dB, abreB);
  // as luzes: só uma porta verde por vez
  R(dA - 3, teto - 18, 6, 6, abreA > 0 ? '#4ed37a' : '#e04f5f'); R(dB - 3, teto - 18, 6, 6, abreB > 0 ? '#4ed37a' : '#e04f5f');
  // o colono andando
  const xc = c < 0.1 ? lerp(-10, dA - 18, c / 0.1) : c < 0.3 ? lerp(dA - 18, (dA + dB) / 2, clamp((c - 0.14) / 0.16)) : c < 0.55 ? (dA + dB) / 2
           : c < 0.72 ? lerp((dA + dB) / 2, TW - 92, clamp((c - 0.55) / 0.17)) : TW - 92;
  const anda = (c < 0.3 || (c > 0.55 && c < 0.72)) ? t * 9 : null;
  const p = colonoQualquer(160);
  ator(p.pal, { x: xc, chao: piso, dir: 1, anda }, t, 2.2);
  // o exaustor e o filtro no teto do quarto, saindo pelo telhado
  const fx = TW - 44, sujo = clamp(k * 1.1);
  R(fx - 16, teto - 40, 32, 32, '#4a4466');
  for (let y = 0; y < 26; y += 4) R(fx - 13, teto - 37 + y, 26, 2, `rgb(${Math.round(220 - 150 * sujo)},${Math.round(230 - 160 * sujo)},${Math.round(240 - 150 * sujo)})`);   // o filtro
  const pa = t * 10; for (let j = 0; j < 3; j++) seg({ x: fx, y: teto - 4 }, { x: fx + Math.cos(pa + j * 2.1) * 10, y: teto - 4 + Math.sin(pa + j * 2.1) * 3 }, 2, '#c9ced9');   // a hélice
  for (let i = 0; i < 12; i++) {   // as bolinhas verdes sobem do quarto até o filtro
    const q = (t * 0.5 + i / 12) % 1, sx = dB + 14 + hashT(i, 71) * (TW - dB - 40), sy = piso - 50 - hashT(i, 72) * 40;
    const x = lerp(sx, fx + (hashT(i, 73) - 0.5) * 20, q * q), y = lerp(sy, teto - 10, q * q);
    tx.globalAlpha = 0.8; R(x, y, 3, 3, '#7ee08a'); tx.globalAlpha = 1;
  }
  for (let i = 0; i < 6; i++) { const q = (t * 0.8 + i / 6) % 1; tx.globalAlpha = 0.5 * (1 - q); R(fx - 6 + i * 2, teto - 46 - q * 50, 4, 6, '#eef0f8'); tx.globalAlpha = 1; }   // ar limpo saindo
  // setas de "ar puxado" no chão do quarto
  tx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 4);
  for (let i = 0; i < 3; i++) { const ax = dB + 20 + i * 24, ay = piso - 70 - i * 18; seg({ x: ax, y: ay }, { x: ax + 10, y: ay - 10 }, 2, '#5ab4ff'); R(ax + 8, ay - 12, 4, 4, '#5ab4ff'); }
  tx.globalAlpha = 1;
  const rv = 0.5 - 0.5 * Math.cos(t * 0.8);   // o robozinho trazendo as caixas de material pelo corredor
  roboGrandeT(lerp(14, dA - 24, rv), piso, t, 0.9, { dir: Math.sin(t * 0.8) >= 0 ? 1 : -1, caixa: Math.sin(t * 0.8) >= 0, olho: '#8fe6ff' });
  return placaEtapa(k > 0.88 ? 'NADA ESCAPA DAQUI!' : 'QUARTO DE ISOLAMENTO', cena, t, 200);
}
function tomadaEnfCruz(t, k, cena) {
  // vista de cima do telhado: 1) o drone passa a fita branca no contorno da cruz; 2) pinta a barra de pé; 3) a deitada;
  // um robozinho no telhado recolhe a fita; 4) a câmera sobe e a cruz aparece no meio da colônia
  TREMOR = 0;
  const sobe = suave(clamp((k - 0.85) / 0.15)), esc = lerp(1, 0.45, sobe);
  R(0, 0, TW, TH, '#a24c30');
  for (let i = 0; i < 90; i++) R(hashT(i, 81) * TW, hashT(i, 82) * TH, 2, 2, i % 3 ? '#8f4129' : '#c4643c');
  const cx = TW / 2, cy = TH * 0.5, L = 170 * esc;
  if (sobe > 0) {
    tx.globalAlpha = sobe;
    for (const [dx, dy, w, h, cor] of [[-120, -150, 60, 40, '#c9ced9'], [70, -160, 70, 44, '#3a5fb0'], [-130, 120, 50, 50, '#e0a47a'], [90, 130, 56, 36, '#9aa0b5'], [10, -200, 30, 30, '#2f6ad8']])
      R(cx + dx * esc * 1.6, cy + dy * esc * 1.6, w * esc, h * esc, cor);
    tx.globalAlpha = 1;
  }
  R(cx - L / 2 + 6, cy - L / 2 + 8, L, L, 'rgba(40,20,12,0.5)');
  R(cx - L / 2, cy - L / 2, L, L, '#eef0f8'); R(cx - L / 2, cy - L / 2, L, 4 * esc, '#ffffff');
  for (let x = cx - L / 2; x < cx + L / 2; x += 20 * esc) R(x, cy - L / 2, 1, L, '#dde2ee');
  const bw = L * 0.22, bl = L * 0.76, a = bw / 2, b = bl / 2;
  // o contorno da cruz (12 cantos), percorrido pela fita
  const pts = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a], [-a, -b]].map(([x, y]) => ({ x: cx + x, y: cy + y }));
  const fita = clamp(k / 0.3), v = clamp((k - 0.3) / 0.27), h = clamp((k - 0.57) / 0.25), tira = clamp((k - 0.8) / 0.08);
  R(cx - bw / 2, cy - bl / 2, bw, bl * v, '#e2263a');
  R(cx - bl / 2, cy - bw / 2, bl * h, bw, '#e2263a');
  let ponta = pts[0];
  if (tira < 1) {
    tx.globalAlpha = 1 - tira;
    const tot = pts.length - 1, ate = fita * tot;
    for (let i = 0; i < Math.ceil(ate); i++) {
      const f = Math.min(1, ate - i), p0 = pts[i], p1 = { x: lerp(pts[i].x, pts[i + 1].x, f), y: lerp(pts[i].y, pts[i + 1].y, f) };
      seg(p0, p1, 3, '#fff6c8'); ponta = p1;
    }
    tx.globalAlpha = 1;
  }
  if (tira > 0 && tira < 1) roboGrandeT(cx + bl / 2 + 16, cy + bw / 2 + 10, t, 0.8, { dir: -1, olho: '#8fe6ff', caixa: true });   // recolhe a fita
  if (sobe < 1) {   // o drone: na ponta da fita, depois na ponta da tinta
    const dx = k < 0.3 ? ponta.x : h > 0 ? cx - bl / 2 + bl * h : v > 0 ? cx + Math.sin(t * 9) * bw * 0.3 : ponta.x;
    const dy = k < 0.3 ? ponta.y : h > 0 ? cy + Math.sin(t * 9) * bw * 0.3 : v > 0 ? cy - bl / 2 + bl * v : ponta.y;
    tx.globalAlpha = 1 - sobe;
    tx.fillStyle = 'rgba(0,0,0,0.25)'; tx.beginPath(); tx.ellipse(dx + 22, dy + 30, 20, 9, 0, 0, Math.PI * 2); tx.fill();
    R(dx - 12, dy - 8, 24, 16, '#4a4466'); R(dx - 4, dy - 4, 8, 8, '#8fe6ff');
    for (const [ox, oy] of [[-16, -12], [16, -12], [-16, 12], [16, 12]]) { R(dx + ox - 2, dy + oy - 2, 4, 4, '#2a2140'); const an = t * 30; seg({ x: dx + ox - Math.cos(an) * 8, y: dy + oy - Math.sin(an) * 3 }, { x: dx + ox + Math.cos(an) * 8, y: dy + oy + Math.sin(an) * 3 }, 2, '#c9ced9'); }
    if (k > 0.3 && k < 0.82) for (let i = 0; i < 6; i++) R(dx - 6 + hashT(i, Math.floor(t * 20)) * 12, dy + 8 + hashT(i, 84) * 8, 2, 2, '#ff6a7a');
    if (k < 0.3) R(dx - 3, dy + 6, 6, 6, '#fff6c8');   // o rolo de fita
    tx.globalAlpha = 1;
  }
  return placaEtapa(sobe > 0.6 ? 'DÁ PARA VER DE LONGE!' : k < 0.3 ? 'FITA NO CONTORNO' : 'CRUZ VERMELHA', cena, t, 200);
}
function tomadaEnfScanner(t, k, cena) {
  // dentro da Enfermaria: a Lia liga o scanner; o arco de luz passa devagar sobre um colono deitado na maca, e o
  // monitor desenha o corpo linha por linha, com o coração batendo; no fim, tudo verde
  TREMOR = 0;
  R(0, 0, TW, TH, '#dfeef0');
  for (let y = 40; y < TH * 0.64; y += 30) R(0, y, TW, 1, '#c8dcdf');
  const piso = TH * 0.64;
  R(0, piso, TW, TH - piso, '#3a3442'); for (let x = 0; x < TW; x += 28) R(x, piso, 1, TH - piso, '#2a2632');
  R(TW * 0.5 - 30, 0, 60, 8, '#ffffff'); tx.globalAlpha = 0.15; R(TW * 0.5 - 60, 8, 120, piso - 8, '#ffffff'); tx.globalAlpha = 1;
  // a maca e o paciente deitado (capacete na cabeceira)
  const my = piso - 40, mx0 = 40, mx1 = 200;
  R(mx0, my, mx1 - mx0, 8, '#f4f6fb'); R(mx0, my + 8, mx1 - mx0, 4, '#9aa0b5'); R(mx0 + 6, my + 12, 4, 28, '#6b6f86'); R(mx1 - 10, my + 12, 4, 28, '#6b6f86');
  const pac = colonoQualquer(170).pal;
  R(mx0 + 30, my - 10, 110, 10, pac.roupa); R(mx0 + 100, my - 9, 40, 8, pac.calca);   // corpo deitado
  R(mx0 + 12, my - 12, 16, 12, pac.pele); R(mx0 + 12, my - 14, 16, 4, pac.cabelo);    // a cabeça no travesseiro
  // o arco do scanner indo e voltando sobre o corpo
  const liga = clamp(k / 0.15), pass = (Math.sin(t * 1.3) + 1) / 2, ax = lerp(mx0 + 10, mx1 - 20, pass);
  for (let a = 0; a <= 24; a++) { const q = Math.PI + (a / 24) * Math.PI; R(ax + Math.cos(q) * 6 - 2, my - 6 + Math.sin(q) * 46 - 2, 4, 4, '#9aa0b5'); }
  R(ax - 6, my - 2, 12, 12, '#6b6f86');
  if (liga > 0) { tx.globalAlpha = 0.35 * liga; R(ax - 2, my - 50, 4, 50, '#38e0bd'); tx.globalAlpha = 0.12 * liga; R(ax - 10, my - 50, 20, 50, '#38e0bd'); tx.globalAlpha = 1; }
  // o monitor na parede: o corpo desenhado e o batimento
  const sx = 150, sy = 60, sw = 104, sh = 80;
  R(sx - 4, sy - 4, sw + 8, sh + 8, '#2a2140'); R(sx, sy, sw, sh, '#0a1420');
  const des = clamp((k - 0.1) / 0.6);
  tx.save(); tx.beginPath(); tx.rect(sx, sy, sw * des, sh * 0.55); tx.clip();
  R(sx + 10, sy + 20, 70, 8, '#38e0bd'); R(sx + 4, sy + 18, 10, 12, '#38e0bd'); R(sx + 62, sy + 21, 24, 6, '#2fa890');   // a silhueta deitada
  tx.restore();
  const ok = k > 0.75, cor = ok ? '#4ed37a' : '#38e0bd';
  for (let i = 0; i < sw - 8; i++) {   // a linha do coração
    const f = ((i / (sw - 8)) * 3 + t * 1.2) % 1, pico = f > 0.45 && f < 0.5 ? -14 : f > 0.5 && f < 0.55 ? 8 : 0;
    R(sx + 4 + i, sy + sh * 0.78 + pico, 1, 2, cor);
  }
  if (ok) { R(sx + sw - 22, sy + 6, 14, 10, '#4ed37a'); R(sx + sw - 19, sy + 12, 3, 2, '#0a1420'); R(sx + sw - 16, sy + 9, 6, 2, '#0a1420'); }
  // a Lia ao lado, mão no painel
  ator(FUNDADOR_PAL.lia, { x: 226, chao: piso, dir: -1, alegre: ok, maoF: { x: 206, y: piso - 46 } }, t, 2.8);
  R(198, piso - 52, 14, 22, '#6b6f86'); R(201, piso - 48, 8, 4, liga > 0 ? '#4ed37a' : '#e04f5f');
  return placaEtapa(ok ? 'TUDO NORMAL!' : 'SCANNER MÉDICO', cena, t, 200);
}
// ---------------------------------------------------------------- a decisão em ação: o vazamento de água (votação SIM)
function canoGeloT(x0, x1, y, rach, t) {   // o cano isolado que vem do Extrator de Gelo, com abraçadeiras e gelo
  R(x0, y - 7, x1 - x0, 14, '#c9ced9'); R(x0, y - 7, x1 - x0, 3, '#eef0f8'); R(x0, y + 5, x1 - x0, 2, '#8a8fa3');
  for (let x = x0 + 10; x < x1; x += 46) { R(x, y - 9, 5, 18, '#6b6f86'); R(x, y + 9, 5, 12, '#4a4466'); }
  if (rach != null) {
    R(rach - 1, y - 6, 2, 3, '#2a2140'); R(rach, y - 3, 2, 4, '#2a2140'); R(rach - 1, y + 1, 2, 4, '#2a2140');
    for (let i = 0; i < 9; i++) { tx.fillStyle = '#dff3ff'; tx.beginPath(); tx.moveTo(rach - 8 + i * 2, y + 7); tx.lineTo(rach - 7 + i * 2, y + 14 + hashT(i, 161) * 14); tx.lineTo(rach - 6 + i * 2, y + 7); tx.fill(); }   // estalactites de gelo
  }
}
function tomadaAguaCano(t, k) {
  // à noite, de lado: o cano corre da torre do Extrator de Gelo até o reservatório; dois colonos com lanterna andam
  // ao longo dele; o feixe varre o cano até achar o jato fino de vapor congelando, com gelo pendurado embaixo
  TREMOR = 0;
  ceuT(0.6); dunasLonge(t, 0.52, ['#6a3a2e', '#4a2a22']);
  const chao = TH * 0.72, y = chao - 30;
  R(0, chao, TW, TH - chao, '#5a2e22');
  R(6, y - 120, 22, 120, '#9aa0b5'); for (let i = 0; i < 6; i++) seg({ x: 6, y: y - i * 20 }, { x: 28, y: y - i * 20 - 20 }, 1.4, '#6b6f86');   // a torre do extrator
  tx.fillStyle = '#3fd0c9'; tx.beginPath(); tx.ellipse(TW - 20, y - 10, 30, 40, 0, 0, Math.PI * 2); tx.fill();   // o reservatório (borda)
  R(TW - 50, y - 50, 4, 80, '#2a8f8a');
  const rach = TW * 0.58;
  canoGeloT(20, TW - 46, y, rach, t);
  // o vazamento: um jato de vapor que vira cristal no frio
  for (let i = 0; i < 10; i++) { const q = (t * 2.2 + i / 10) % 1; tx.globalAlpha = 0.7 * (1 - q); R(rach + q * 10 + Math.sin(q * 8 + i) * 2, y - 8 - q * 34, 2 + q * 4, 2 + q * 4, q > 0.5 ? '#dff3ff' : '#ffffff'); tx.globalAlpha = 1; }
  // os dois colonos andando ao longo do cano, a lanterna varrendo
  const anda = clamp(k / 0.65), xc = lerp(40, rach - 46, suave(anda)), achou = k > 0.65;
  const ax = achou ? rach : xc + 40 + Math.sin(t * 3) * 26, ay = y;
  for (let i = 0; i < 2; i++) {
    const c = colonoQualquer(160 + i), x = xc - i * 22;
    const r = ator(c.pal, { x, chao, dir: 1, anda: anda < 1 ? t * 6 : null, maoF: i === 0 ? { x: x + 12, y: chao - 42 } : null }, t, 2.4);
    if (i === 0) {
      tx.globalAlpha = 0.28; tx.fillStyle = '#fff6c8'; tx.beginPath(); tx.moveTo(x + 14, chao - 42); tx.lineTo(ax - 12, ay - 16); tx.lineTo(ax + 12, ay + 16); tx.fill(); tx.globalAlpha = 1;
      void r;
    }
  }
  if (achou) { tx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); tx.strokeStyle = COR.alerta; tx.lineWidth = 2; tx.beginPath(); tx.arc(rach, y, 18, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1; }
  return () => {
    texto('ONDE A ÁGUA SOME?', W / 2, 200, 38, COR.agua, { maxW: W - 120 });
    if (achou) texto('VAZAMENTO!', W / 2, 280, 64, COR.alerta, { maxW: W - 100 });
  };
}
function tomadaAguaSolda(t, k) {
  // close no cano: o colono quebra o gelo com a espátula, o macarico fecha a rachadura num cordão laranja que esfria,
  // e a abraçadeira nova é apertada por cima; o jato de vapor vai diminuindo até sumir
  TREMOR = 0;
  R(0, 0, TW, TH, '#1b1530');
  const y = TH * 0.5, rach = TW * 0.5;
  for (let i = 0; i < 30; i++) R(hashT(i, 171) * TW, hashT(i, 172) * TH * 0.35, 1, 1, '#eef0f8');   // estrelas
  // o cano grande (close)
  R(0, y - 30, TW, 60, '#c9ced9'); R(0, y - 30, TW, 10, '#eef0f8'); R(0, y + 24, TW, 6, '#8a8fa3');
  const quebra = clamp(k / 0.25), solda = clamp((k - 0.25) / 0.5), aperta = clamp((k - 0.78) / 0.2);
  // gelo pendurado: cai em pedaços quando a espátula bate
  for (let i = 0; i < 12; i++) {
    const caiu = quebra > hashT(i, 173), gx = rach - 30 + i * 5, gy = y + 30 + (caiu ? (t * 80 + i * 13) % 120 : 0);
    if (gy < TH) { tx.fillStyle = '#dff3ff'; tx.beginPath(); tx.moveTo(gx, gy); tx.lineTo(gx + 2, gy + 14 + hashT(i, 174) * 20); tx.lineTo(gx + 4, gy); tx.fill(); }
  }
  // a rachadura e o cordão de solda que a cobre de cima para baixo
  const alt = 52, feito = solda * alt;
  for (let j = 0; j < alt; j += 3) { const zx = rach + ((j / 3) % 2 ? 2 : -2); R(zx, y - 26 + j, 2, 3, j < feito ? (j > feito - 8 ? '#ffb347' : '#8a6a5a') : '#2a2140'); }
  const vaza = 1 - solda;
  for (let i = 0; i < 10; i++) { const q = (t * 2.2 + i / 10) % 1; if (hashT(i, 175) < vaza) { tx.globalAlpha = 0.7 * (1 - q); R(rach + 4 + q * 18, y - 26 + feito + (alt - feito) * hashT(i, 176) - q * 30, 3 + q * 4, 3 + q * 4, '#ffffff'); tx.globalAlpha = 1; } }
  // o macarico: ponta azul e faíscas na ponta do cordão
  if (solda > 0 && solda < 1) {
    const px = rach + 4, py = y - 26 + feito;
    seg({ x: px + 50, y: py + 40 }, { x: px + 8, y: py + 4 }, 6, '#4a4466');
    tx.globalCompositeOperation = 'lighter'; tx.fillStyle = '#8fe6ff'; tx.beginPath(); tx.arc(px + 4, py + 1, 5 + Math.sin(t * 40), 0, Math.PI * 2); tx.fill();
    for (let i = 0; i < 8; i++) { const q = (t * 3 + i / 8) % 1, a = hashT(i, Math.floor(t * 12)) * Math.PI * 2; R(px + Math.cos(a) * q * 26, py + Math.sin(a) * q * 26, 2, 2, '#ffe08a'); }
    tx.globalCompositeOperation = 'source-over';
  }
  // a espátula batendo no gelo, no começo
  if (quebra < 1) { const b = Math.abs(Math.sin(t * 9)) * 8; seg({ x: rach - 60, y: y + 70 - b }, { x: rach - 20, y: y + 36 - b }, 4, '#9aa0b5'); R(rach - 24, y + 30 - b, 10, 6, '#eef0f8'); }
  // a abraçadeira nova fecha por cima
  if (aperta > 0) { const w = 26; R(rach - w / 2, y - 34, w, 68 * aperta, '#ffc83d'); R(rach - w / 2, y - 34, w, 3, '#fff0a0'); R(rach - 4, y - 40, 8, 6, '#6b6f86'); }
  return () => {
    texto(aperta > 0.6 ? 'VAZAMENTO FECHADO!' : quebra < 1 ? 'QUEBRANDO O GELO' : 'SOLDA NA RACHADURA', W / 2, 220, 44, aperta > 0.6 ? COR.ok : '#ffffff', { maxW: W - 100 });
  };
}
function tomadaAguaNivel(t, k) {
  // o medidor do reservatório (tubo de vidro com régua) na parede da base: a água sobe da faixa vermelha para a verde;
  // ao lado, o chuveiro com o timer de 2 minutos (o racionamento continua) e a Vega conferindo
  TREMOR = 0;
  R(0, 0, TW, TH, '#202a3a');
  for (let x = 0; x < TW; x += 34) R(x, 0, 2, TH, '#283448');
  const piso = TH * 0.8;
  R(0, piso, TW, TH - piso, '#2a2140');
  const gx = TW * 0.42, gy0 = 70, gh = piso - 120, gw = 46;
  R(gx - 6, gy0 - 6, gw + 12, gh + 12, '#6b6f86'); R(gx, gy0, gw, gh, '#14202c');
  R(gx + gw + 6, gy0 + gh * 0.75, 8, gh * 0.25, '#e04f5f'); R(gx + gw + 6, gy0 + gh * 0.35, 8, gh * 0.4, '#ffc83d'); R(gx + gw + 6, gy0, 8, gh * 0.35, '#4ed37a');   // faixas
  for (let j = 0; j <= 10; j++) R(gx - 10, gy0 + j * gh / 10, 6, 2, '#9aa0b5');
  const nivel = lerp(0.2, 0.72, suave(clamp((k - 0.1) / 0.8))), ny = gy0 + gh * (1 - nivel);
  R(gx, ny, gw, gy0 + gh - ny, '#3fd0c9'); R(gx, ny, gw, 3, '#bff6f2');
  for (let i = 0; i < 6; i++) { const q = (t * 0.8 + i / 6) % 1; R(gx + 6 + i * 7, lerp(gy0 + gh - 4, ny + 4, q), 2, 2, '#bff6f2'); }   // bolhas subindo
  R(gx + gw / 2 - 3, gy0 + gh + 6, 6, piso - gy0 - gh - 6, '#9aa0b5');                         // o cano que chega no medidor
  // o chuveiro com o timer de 2:00 contando
  const sx = TW - 40;
  R(sx - 2, 60, 4, 40, '#9aa0b5'); R(sx - 14, 98, 28, 6, '#c9ced9');
  const seg2 = Math.max(0, 120 - Math.floor(t * 6) % 121), mm = Math.floor(seg2 / 60), ss = String(seg2 % 60).padStart(2, '0');
  R(sx - 22, 120, 44, 18, '#0c1a14');
  for (let i = 0; i < 8; i++) { const q = (t * 3 + i / 8) % 1; R(sx - 10 + (i % 4) * 7, 104 + q * 14, 1, 3, '#8fe6ff'); }
  const xv = TW * 0.16, ok = nivel > 0.6;
  ator(FUNDADOR_PAL.vega, { x: xv, chao: piso, dir: 1, alegre: ok, maoF: ok ? { x: xv + 14, y: piso - 70 } : { x: xv + 16, y: piso - 46 } }, t, 3);
  return () => {
    texto('RESERVATÓRIO', W / 2, 190, 36, COR.agua, { maxW: W - 120 });
    texto(Math.round(nivel * 100) + '%', W / 2, 290, 90, ok ? COR.ok : COR.ouro);
    texto('BANHO: ' + mm + ':' + ss, (sx / TW) * W, (150 / TH) * H + 8, 22, '#4ed37a', { maxW: 220 });
  };
}

// ================================================================== etapas da Cantina Comunitária (ep. 13)
// Exclusivas: prensa de tijolos de terra, teto que nasce como balão e vira casca com o canhão de areia, robô subindo
// a chaminé anel por anel e o primeiro fogo no fogão de indução.
function tomadaCantTijolos(t, k, cena) {
  // à esquerda, a prensa: o pistão desce, esmaga a terra molhada e o tijolo sai pela rampa; à direita a parede sobe
  // fiada por fiada em cima do anel de sacos, com um colono assentando cada tijolo
  TREMOR = 0;
  ceuT(0.06); dunasLonge(t, 0.36, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.6;
  R(0, chao, TW, TH - chao, '#a24c30');
  const px = 52, ciclo = (t * 0.9) % 1, desce = ciclo < 0.35 ? saida(ciclo / 0.35) : ciclo < 0.5 ? 1 : 1 - (ciclo - 0.5) / 0.5;
  R(px - 26, chao - 120, 6, 120, '#6b6f86'); R(px + 20, chao - 120, 6, 120, '#6b6f86'); R(px - 28, chao - 126, 56, 10, '#4a4466');   // pórtico
  R(px - 4, chao - 116, 8, 30 + desce * 40, '#c9ced9');                                    // o pistão
  R(px - 16, chao - 86 + desce * 40, 32, 8, '#9aa0b5');                                    // o carimbo
  R(px - 18, chao - 36, 36, 20, '#4a4466'); R(px - 14, chao - 34 + desce * 6, 28, 14 - desce * 6, '#b86a44');   // a forma com a terra
  if (ciclo > 0.35 && ciclo < 0.45) { TREMOR = 0.15; for (let i = 0; i < 6; i++) R(px - 20 + i * 8, chao - 40 - hashT(i, Math.floor(t * 10)) * 8, 2, 2, '#e8b48c'); }
  seg({ x: px + 18, y: chao - 18 }, { x: px + 54, y: chao - 4 }, 3, '#9aa0b5');            // a rampa
  const sai = clamp((ciclo - 0.5) / 0.5); R(lerp(px + 16, px + 48, sai), lerp(chao - 26, chao - 12, sai), 14, 7, '#c98a5c');
  // a parede: o anel de sacos embaixo e as fiadas de tijolo
  const wx0 = 120, wx1 = TW - 14, fiadas = 9, feitas = clamp(k / 0.9) * fiadas;
  for (let x = wx0; x < wx1; x += 12) R(x, chao - 12, 12, 12, (x / 12) % 2 ? '#e8d6b0' : '#dcc79c');
  for (let f = 0; f < Math.ceil(feitas); f++) {
    const y = chao - 12 - (f + 1) * 9, n = Math.floor((wx1 - wx0) / 16), dx = f % 2 ? 8 : 0;
    const ate = f < Math.floor(feitas) ? n : Math.floor((feitas - f) * n);
    for (let i = 0; i < ate; i++) { R(wx0 + dx + i * 16, y, 15, 8, (i + f) % 3 ? '#c98a5c' : '#b8784c'); R(wx0 + dx + i * 16, y + 8, 15, 1, '#7a4a30'); }
  }
  const fy = chao - 12 - Math.min(fiadas, Math.ceil(feitas)) * 9, c = colonoQualquer(33), xc = wx0 + 20 + ((Math.floor(feitas * 4) * 37) % (wx1 - wx0 - 40));
  ator(c.pal, { x: xc, chao, dir: -1, maoF: { x: xc - 8, y: Math.max(fy, chao - 80) }, maoT: { x: xc - 2, y: Math.max(fy, chao - 80) + 4 } }, t, 2.4);
  return placaEtapa(k > 0.9 ? 'PAREDES DE PÉ!' : 'TIJOLO DE TERRA MARCIANA', cena, t, 200);
}
function tomadaCantBalao(t, k, cena) {
  // o balão branco enche por cima das paredes (o compressor bufando); depois o canhão de areia joga um arco
  // vermelho e a casca vai cobrindo o balão de um lado ao outro, até ficar dura
  TREMOR = 0.03;
  ceuT(0.08, 0.05); dunasLonge(t, 0.36, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.62, cx = TW * 0.46, pw = 180;
  R(0, chao, TW, TH - chao, '#a24c30');
  const enche = saida(clamp(k / 0.45)), ry = lerp(8, 78, enche), topoP = chao - 50;
  R(cx - pw / 2, topoP, pw, 50, '#c98a5c'); for (let y = topoP; y < chao; y += 9) R(cx - pw / 2, y + 8, pw, 1, '#7a4a30');   // as paredes de tijolo
  const balao = (cor) => { tx.fillStyle = cor; tx.beginPath(); tx.ellipse(cx, topoP, pw / 2, ry, 0, Math.PI, 0); tx.fill(); };
  balao('#f4f6fb');
  tx.fillStyle = '#ffffff'; tx.beginPath(); tx.ellipse(cx - pw * 0.18, topoP - ry * 0.6, pw * 0.1, ry * 0.14, -0.3, 0, Math.PI * 2); tx.fill();
  const cobre = clamp((k - 0.45) / 0.5), xc = cx - pw / 2 + pw * cobre;   // a casca de areia avança da esquerda para a direita
  if (cobre > 0) { tx.save(); tx.beginPath(); tx.rect(0, 0, xc, chao); tx.clip(); balao('#b86a44'); for (let i = 0; i < 30; i++) R(cx - pw / 2 + hashT(i, 91) * pw, topoP - hashT(i, 92) * ry * 0.9, 3, 2, '#8f4129'); tx.restore(); }
  R(cx - pw / 2, topoP - 2, pw, 4, '#8a7a5c');
  // compressor (só enchendo) e canhão de areia (depois)
  R(14, chao - 22, 34, 22, '#4a4466'); R(18, chao - 18, 10, 5, enche < 1 ? (Math.floor(t * 6) % 2 ? '#4ed37a' : '#2a2140') : '#2a2140');
  seg({ x: 48, y: chao - 12 }, { x: cx - pw / 2 + 4, y: chao - 8 }, 2, '#2a2140');
  if (k > 0.42) {
    const kx = TW - 34; R(kx - 18, chao - 20, 34, 20, '#e2603b'); seg({ x: kx - 6, y: chao - 18 }, { x: kx - 26, y: chao - 46 }, 6, '#6b6f86');
    if (cobre < 1) for (let i = 0; i < 16; i++) {   // o arco de areia
      const q = (t * 2.5 + i / 16) % 1, ax = lerp(kx - 28, xc, q), ay = lerp(chao - 48, topoP - ry * 0.7, q) - Math.sin(q * Math.PI) * 50;
      R(ax, ay, 3, 3, i % 2 ? '#b8603c' : '#e8b48c');
    }
  }
  return placaEtapa(cobre >= 1 ? 'CASCA DURA!' : k > 0.45 ? 'CANHÃO DE AREIA' : 'TETO DE BALÃO', cena, t, 200);
}
function tomadaCantChamine(t, k, cena) {
  // de lado do domo: um robô de carga sobe por um trilho com o anel da vez nas costas, encaixa em cima do último
  // (clang: faísca) e desce para buscar o próximo; 5 anéis
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.66;
  R(0, chao, TW, TH - chao, '#a24c30');
  tx.fillStyle = '#5a2a1a'; tx.beginPath(); tx.ellipse(TW * 0.3, chao, 104, 84, 0, Math.PI, 0); tx.fill();   // o domo já coberto (contorno)
  tx.fillStyle = '#e0a47a'; tx.beginPath(); tx.ellipse(TW * 0.3, chao, 100, 80, 0, Math.PI, 0); tx.fill();
  tx.fillStyle = '#f0c49c'; tx.beginPath(); tx.ellipse(TW * 0.22, chao - 52, 30, 10, -0.3, 0, Math.PI * 2); tx.fill();
  R(TW * 0.3 - 12, chao - 30, 24, 30, '#4a2a20'); R(TW * 0.3 - 9, chao - 27, 18, 24, '#ffd08a');   // a porta, luz acesa
  const chx = TW * 0.62, anel = 22, N = 5, f = clamp(k / 0.95) * N, prontos = Math.floor(f), q = f - prontos;
  const baseY = chao - 40;
  R(chx - 10, baseY, 20, 40, '#9aa0b5');
  for (let i = 0; i < Math.min(N, prontos); i++) { const y = baseY - (i + 1) * anel; R(chx - 10, y, 20, anel - 2, '#c9ced9'); R(chx - 12, y + anel - 4, 24, 3, '#6b6f86'); }
  R(chx + 18, 60, 4, chao - 60, '#6b6f86');   // o trilho
  if (prontos < N) {
    const alvo = baseY - (prontos + 1) * anel, sobe = q < 0.6 ? suave(q / 0.6) : q < 0.75 ? 1 : 1 - (q - 0.75) / 0.25;
    const ry = lerp(chao, alvo + anel, sobe);
    tx.save(); tx.translate(chx + 34, ry); tx.rotate(-Math.PI / 2); robozinhoT(0, 0, t, 1, '#ffc83d'); tx.restore();
    if (q < 0.75) { R(chx - 10, ry - anel - 4 + (sobe >= 1 ? 0 : 0), 20, anel - 2, '#c9ced9'); }
    if (q > 0.58 && q < 0.68) { TREMOR = 0.2; for (let i = 0; i < 6; i++) R(chx - 12 + hashT(i, Math.floor(t * 20)) * 24, alvo + anel - 4 - hashT(i, 5) * 6, 2, 2, i % 2 ? '#ffc83d' : '#ffffff'); }
  } else {   // pronta: chapéu da chaminé
    const y = baseY - N * anel; R(chx - 16, y - 6, 32, 6, '#6b6f86');
  }
  const c = colonoQualquer(57), xc = TW - 30;
  ator(c.pal, { x: xc, chao, dir: -1, alegre: prontos >= N, maoF: { x: xc - 6, y: chao - 70 } }, t, 2.4);
  return placaEtapa(prontos >= N ? 'CHAMINÉ PRONTA!' : 'ANEL ' + Math.min(N, prontos + 1) + ' DE ' + N, cena, t, 200);
}
function tomadaCantFogao(t, k, cena) {
  // dentro da cantina, luz quente: a Lia aperta o botão do fogão de indução, os anéis acendem do escuro ao laranja,
  // a panela grande começa a borbulhar e o vapor sobe para a coifa; no fundo, colonos na mesa esticam o pescoço
  TREMOR = 0;
  R(0, 0, TW, TH, '#3a2430');
  for (let y = 70; y < TH * 0.62; y += 24) { R(0, y, TW, 1, '#4a3040'); for (let x = (y / 24) % 2 ? 0 : 12; x < TW; x += 24) R(x, y - 23, 1, 23, '#4a3040'); }   // tijolos de dentro
  const piso = TH * 0.62;
  R(0, piso, TW, TH - piso, '#5a3a2a'); for (let x = 0; x < TW; x += 30) R(x, piso, 1, TH - piso, '#4a2e22');
  R(TW * 0.15, 0, 3, 60, '#2a2140'); R(TW * 0.15 - 8, 60, 19, 6, '#ffe58a');   // a lâmpada
  tx.globalAlpha = 0.16; tx.fillStyle = '#ffd08a'; tx.beginPath(); tx.arc(TW * 0.15 + 1, 66, 60, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  // a mesa comprida ao fundo, à esquerda, com três colonos
  const mesaY = TH * 0.5;
  for (let i = 0; i < 3; i++) {
    const c = colonoQualquer(110 + i), x = 22 + i * 26;
    ator(c.pal, { x, chao: mesaY + 10, dir: 1, alegre: k > 0.7, pulo: k > 0.7 ? Math.abs(Math.sin(t * 4 + i)) * 3 : 0 }, t, 1.8);
  }
  R(8, mesaY - 2, 96, 5, '#7a4a30'); R(14, mesaY + 3, 4, 16, '#5a3420'); R(94, mesaY + 3, 4, 16, '#5a3420');
  // o fogão: bancada de inox com dois anéis, a panela grande em cima, a coifa por cima
  const fx = TW * 0.6, bancY = TH * 0.47;
  R(fx - 56, bancY, 112, piso - bancY, '#6b6f86'); R(fx - 56, bancY, 112, 6, '#c9ced9'); R(fx - 50, bancY + 14, 100, 2, '#4a4466');
  const liga = clamp((k - 0.15) / 0.3);
  for (const dx of [-26, 26]) { tx.fillStyle = liga > 0 ? `rgba(255,${Math.round(140 - 60 * liga)},40,${0.3 + 0.7 * liga})` : '#2a2140'; tx.beginPath(); tx.ellipse(fx + dx, bancY + 2, 18, 4, 0, 0, Math.PI * 2); tx.fill(); }
  R(fx + 38, bancY + 20, 10, 8, '#2a2140'); R(fx + 40, bancY + 22, 6, 4, liga > 0 ? '#4ed37a' : '#e04f5f');   // o botão
  const px = fx - 26;
  R(px - 22, bancY - 36, 44, 36, '#9aa0b5'); R(px - 22, bancY - 36, 6, 36, '#c9ced9'); R(px - 25, bancY - 39, 50, 5, '#c9ced9');
  R(px - 29, bancY - 28, 7, 4, '#6b6f86'); R(px + 22, bancY - 28, 7, 4, '#6b6f86');   // as alças
  const ferve = clamp((k - 0.45) / 0.3);
  for (let i = 0; i < 6; i++) if (ferve > hashT(i, 7) * 0.8) { const b = (t * 2 + i / 6) % 1; R(px - 18 + i * 7, bancY - 40 - b * 6, 4, 4, '#e8f0ff'); }
  const coifaY = TH * 0.2;
  R(px - 34, coifaY, 68, 10, '#4a4466'); R(px - 26, coifaY + 10, 52, 4, '#2a2140'); R(px - 8, 0, 16, coifaY, '#4a4466');   // a coifa e o tubo da chaminé
  for (let i = 0; i < 8; i++) {   // vapor subindo para a coifa
    const q = (t * 0.7 + i / 8) % 1, sobe = bancY - 44 - coifaY - 14;
    tx.globalAlpha = 0.5 * ferve * (1 - q); R(px - 14 + Math.sin(q * 6 + i) * 6 + i * 2, bancY - 44 - q * sobe, 8 + q * 10, 6 + q * 6, '#f4f6fb'); tx.globalAlpha = 1;
  }
  ator(FUNDADOR_PAL.lia, { x: fx + 74, chao: piso, dir: -1, alegre: ferve > 0.6, maoF: { x: fx + 44, y: liga > 0 ? bancY + 26 : bancY + 18 } }, t, 3);
  return placaEtapa(ferve > 0.6 ? 'PRIMEIRA PANELA FERVENDO!' : liga > 0 ? 'FOGÃO LIGADO' : 'FOGÃO DE INDUÇÃO', cena, t, 200);
}
function besouroT(x, y, t, i, dir = 1, s = 1) {   // besourinho de ferrugem: casco laranja-escuro, patas mexendo
  const p = Math.floor(t * 14 + i) % 2;
  R(x - 3 * s, y - 2 * s, 6 * s, 4 * s, '#8a3a1c'); R(x - 2 * s, y - 2 * s, 4 * s, 1 * s, '#c8642c');
  R(x + dir * 3 * s, y - 1 * s, 2 * s, 2 * s, '#2a1410');
  R(x - 3 * s, y + (p ? 1 : 2) * s, 1 * s, 1 * s, '#2a1410'); R(x + 2 * s, y + (p ? 2 : 1) * s, 1 * s, 1 * s, '#2a1410');
}
function tomadaBesRadar(t, k) {
  // a tela redonda do radar: a varredura gira e aparecem cada vez mais pontinhos vindo das dunas para o centro
  TREMOR = 0;
  R(0, 0, TW, TH, '#120f22');
  const cx = TW / 2, cy = TH * 0.56, r = 110;
  tx.fillStyle = '#0c2a1c'; tx.beginPath(); tx.arc(cx, cy, r, 0, Math.PI * 2); tx.fill();
  tx.strokeStyle = '#1f6b44'; tx.lineWidth = 1;
  for (const rr of [r * 0.33, r * 0.66, r]) { tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.stroke(); }
  R(cx - r, cy, r * 2, 1, '#1f6b44'); R(cx, cy - r, 1, r * 2, '#1f6b44');
  R(cx - 4, cy - 4, 8, 8, '#c9ced9');   // a colônia no centro
  const ang = t * 3;
  tx.globalAlpha = 0.35; tx.fillStyle = '#4ed37a'; tx.beginPath(); tx.moveTo(cx, cy); tx.arc(cx, cy, r, ang - 0.5, ang); tx.fill(); tx.globalAlpha = 1;
  const n = Math.floor(10 + k * 120);
  for (let i = 0; i < n; i++) {
    const a = -0.6 + hashT(i, 31) * 2.2, d = r * (0.98 - clamp(k * 0.55 + hashT(i, 32) * 0.2) * 0.7);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const desde = ((ang - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    tx.globalAlpha = 0.35 + 0.65 * (1 - desde / (Math.PI * 2)); R(x, y, 2, 2, '#ff7a3d'); tx.globalAlpha = 1;
  }
  if (Math.floor(t * 4) % 2) R(cx - r, cy - r - 24, r * 2, 14, '#e04f5f');
  const pisca = Math.floor(t * 4) % 2;
  return () => { if (pisca) texto('ALERTA: ENXAME!', W / 2, (cy - r - 17) * (W / TW), 40, '#ffffff', { maxW: W - 160 }); texto('RADAR · SETOR LESTE', W / 2, 200, 34, COR.agua, { maxW: W - 120 }); texto(Math.floor(10 + k * 120) * 37 + ' ALVOS', W / 2, 1700, 60, COR.alerta, { maxW: W - 100 }); };
}
function tomadaBesCabo(t, k) {
  // close no chão: o cabo de energia grosso atravessa a tela; os besouros (grandes, de perto) chegam dos dois lados,
  // sobem no cabo e roem: o revestimento descasca, o cobre aparece e faísca
  TREMOR = 0.04;
  R(0, 0, TW, TH, '#a24c30');
  for (let i = 0; i < 30; i++) R(hashT(i, 41) * TW, hashT(i, 42) * TH * 0.62, 4 + (i % 3) * 2, 3, '#8f4129');
  const cy = TH * 0.4;
  R(0, cy - 14, TW, 28, '#2a2140'); R(0, cy - 14, TW, 5, '#4a4466'); R(0, cy + 10, TW, 4, '#1a1428');
  const roido = clamp(k * 1.3);
  for (let i = 0; i < 4; i++) { const x = 26 + i * 64; R(x, cy - 7, 26 * roido, 14, '#e08a3c'); R(x + 2, cy - 5, 22 * roido, 3, '#ffc07a'); }   // o cobre aparecendo
  const n = Math.floor(10 + k * 26);
  for (let i = 0; i < n; i++) {
    const vem = clamp(k * 2.2 - hashT(i, 43) * 1.2), x0 = 14 + hashT(i, 44) * (TW - 28), cima = hashT(i, 45) > 0.5;
    const yAlvo = cy - 12 + hashT(i, 46) * 24, yIni = cima ? -12 : TH * 0.66;
    const x = x0 + Math.sin(t * 3 + i) * 2, y = lerp(yIni, yAlvo, saida(vem));
    besouroT(x, y, t, i, hashT(i, 47) > 0.5 ? 1 : -1, 3);
  }
  if (k > 0.35) for (let i = 0; i < 6; i++) { const x = 30 + ((i * 97 + Math.floor(t * 6) * 31) % (TW - 60)); R(x, cy - 18 - hashT(i, Math.floor(t * 9)) * 14, 3, 3, i % 2 ? '#ffc83d' : '#ffffff'); }
  return () => texto(k > 0.5 ? 'ROENDO OS CABOS!' : 'ALERTA NOS CABOS', W / 2, 220, 56, COR.alerta, { maxW: W - 100 });
}
function tomadaBesCerca(t, k) {
  // o guarda da colônia (capacete e colete) puxa a alavanca da caixa: os postes acendem em fila e um fio azul de
  // faíscas corre de um ao outro, protegendo os cabos
  TREMOR = 0;
  ceuT(0.12); dunasLonge(t, 0.34, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.58;
  R(0, chao, TW, TH - chao, '#a24c30');
  R(0, chao + 10, TW, 7, '#2a2140');   // os cabos da colônia no chão
  const h = heroiDaTomada(), puxa = clamp((k - 0.2) / 0.15), N = 5;
  const bx = 30;
  R(bx - 14, chao - 40, 28, 40, '#6b6f86'); R(bx - 10, chao - 34, 8, 6, puxa >= 1 ? '#4ed37a' : '#e04f5f'); R(bx + 2, chao - 34, 8, 6, '#ffc83d');
  const al = lerp(-0.9, 0.9, puxa), ponta = { x: bx + 8 + Math.sin(al) * 20, y: chao - 24 - Math.cos(al) * 20 };
  seg({ x: bx + 8, y: chao - 24 }, ponta, 4, '#c9ced9'); R(ponta.x - 3, ponta.y - 3, 6, 6, '#e04f5f');
  const gx = bx + 40;
  ator(h.pal, { x: gx, chao, dir: -1, maoF: ponta, alegre: k > 0.8 }, t, 3.2);
  // capacete e colete da guarda por cima do boneco
  R(gx - 8, chao - 74, 16, 6, '#2f63d8'); R(gx - 9, chao - 70, 18, 3, '#1c2f78');
  R(gx - 7, chao - 52, 14, 14, '#ffc83d'); R(gx - 7, chao - 46, 14, 2, '#e4e6f0');
  for (let i = 0; i < N; i++) {
    const x = 96 + i * ((TW - 110) / (N - 1)), aceso = clamp((k - 0.38 - i * 0.07) / 0.05);
    R(x - 2, chao - 52, 5, 60, '#9aa0b5'); R(x - 5, chao - 58, 11, 7, aceso > 0 ? '#8fe6ff' : '#4a4466');
    if (aceso > 0) { tx.globalAlpha = 0.3; tx.fillStyle = '#8fe6ff'; tx.beginPath(); tx.arc(x, chao - 55, 12, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
    if (aceso > 0 && i < N - 1) {
      const x2 = 96 + (i + 1) * ((TW - 110) / (N - 1));
      for (const fy of [chao - 44, chao - 26, chao - 8]) for (let s = 0; s < 8; s++) {
        const q = s / 8, yy = fy + (hashT(s + i * 9, Math.floor(t * 20)) - 0.5) * 4;
        R(lerp(x, x2, q), yy, (x2 - x) / 8, 2, s % 2 ? '#8fe6ff' : '#ffffff');
      }
    }
  }
  return () => {
    texto(puxa >= 1 ? 'CERCA LIGADA!' : 'GUARDA DA COLÔNIA', W / 2, 200, 56, puxa >= 1 ? COR.agua : '#ffffff', { maxW: W - 100 });
    texto(h.nome.toUpperCase(), W / 2, 290, 34, COR.ouro, { maxW: W - 120 });
  };
}
function tomadaBesVolta(t, k) {
  // de lado, rente ao chão: os besouros chegam marchando da direita, encostam no fio da cerca, levam um choquinho
  // (pulam com faísca), viram e fogem de volta para as dunas; atrás da cerca, os cabos ficam a salvo
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.36, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.58;
  R(0, chao, TW, TH - chao, '#a24c30');
  R(0, chao - 6, TW * 0.3, 7, '#2a2140'); R(0, chao - 6, TW * 0.3, 2, '#4a4466');   // os cabos, protegidos à esquerda
  const fx = TW * 0.36;
  R(fx - 2, chao - 62, 5, 64, '#9aa0b5'); R(fx - 5, chao - 68, 11, 7, '#8fe6ff');   // o poste da cerca
  for (const fy of [chao - 50, chao - 30, chao - 10]) for (let s = 0; s < 10; s++)
    R(fx + (hashT(s, Math.floor(t * 20) + fy) - 0.5) * 3, fy - 3 + s * 0.6, 2, 2, s % 2 ? '#8fe6ff' : '#ffffff');
  R(fx - 1, chao - 52, 2, 50, '#8fe6ff');   // a cortina de fios vista de lado
  for (let i = 0; i < 12; i++) {
    const prof = hashT(i, 51), y = chao - 2 + prof * 26, s = 2.6 + prof * 1.4;
    const ph = clamp(k * 1.5 - hashT(i, 52) * 0.5);
    let x, dir;
    if (ph < 0.35) { x = lerp(TW + 14, fx + 10, ph / 0.35); dir = -1; }
    else { x = lerp(fx + 10, TW + 30, suave((ph - 0.35) / 0.65)); dir = 1; }
    const zap = ph >= 0.33 && ph < 0.45, pulo = zap ? 12 * Math.sin((ph - 0.33) / 0.12 * Math.PI) : 0;
    besouroT(x, y - pulo, t, i, dir, s);
    if (zap) { for (let q = 0; q < 4; q++) R(x - 8 + q * 5, y - pulo - 10 - (q % 2) * 4, 2, 2, q % 2 ? '#ffffff' : '#8fe6ff'); R(fx - 4, y - pulo - 6, 8, 2, '#ffffff'); }
  }
  return () => { if (k > 0.3) texto('MEIA-VOLTA!', W / 2, 220, 70, COR.ok, { maxW: W - 100 }); };
}
// ---- problema do dia do ep. 14: poeira nos painéis da Fazenda Solar (exclusivo)
// problema: a fazenda de longe com a nuvem de poeira assentando e a energia caindo → macro na placa: os grãos
// cobrindo as células e o brilho do sol sumindo. Solução: ZueroCruel programa os painéis no tablet → os painéis
// inclinam e sacodem, a poeira escorre → painéis limpos brilhando e a energia de volta a 100%.
function painelFrenteT(cx, base, w, h, sujo, t, brilho = 0) {   // painel solar de frente, num pé, com as células
  R(cx - 2, base - h * 0.5, 4, h * 0.5, '#6b6f86');
  const y = base - h * 0.5 - h;
  R(cx - w / 2 - 2, y - 2, w + 4, h + 4, '#9aa0b5');
  R(cx - w / 2, y, w, h, '#1d2f78');
  for (let i = 1; i < 6; i++) R(cx - w / 2 + (w * i) / 6, y, 1, h, '#4766c8');
  for (let j = 1; j < 3; j++) R(cx - w / 2, y + (h * j) / 3, w, 1, '#4766c8');
  if (brilho > 0) {   // reflexo do sol passando
    const bx = cx - w / 2 + ((t * 0.6 + cx * 0.01) % 1.4 - 0.2) * w;
    tx.globalAlpha = 0.55 * brilho; R(Math.max(cx - w / 2, bx), y, Math.max(0, Math.min(6, cx + w / 2 - bx)), h, '#e9f3ff'); tx.globalAlpha = 1;
  }
  if (sujo > 0) { tx.globalAlpha = Math.min(0.92, sujo); R(cx - w / 2, y, w, h, '#c98a5e'); tx.globalAlpha = 1; }
}
function medidorEnergia(v, y = 230) {   // overlay em resolução cheia: barra de energia da Fazenda Solar
  const cor = v < 75 ? COR.alerta : (v < 99 ? COR.ouro : COR.ok);
  ret(W / 2 - 260, y, 520, 30, '#1b1530'); ret(W / 2 - 254, y + 6, 508 * v / 100, 18, cor);
  texto('ENERGIA · ' + Math.round(v) + '%', W / 2, y - 34, 34, cor, { maxW: W - 100 });
}
function tomadaSolarQueda(t, k) {
  // de longe: duas fileiras de painéis no deserto, a nuvem de poeira chega pela direita e vai assentando;
  // o cabo que vai até a base tem luzinhas que apagam; a energia cai de 100 para 60
  TREMOR = 0;
  const nuvem = suave(clamp(k / 0.7));
  ceuT(0.05, nuvem * 0.35); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  R(TW * 0.76, 40, 16, 16, '#fff4c2'); tx.globalAlpha = 0.35 * (1 - nuvem * 0.7); R(TW * 0.76 - 6, 34, 28, 28, '#fff4c2'); tx.globalAlpha = 1;   // o sol, apagando
  const chao = TH * 0.5;
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let fila = 0; fila < 2; fila++) {
    const base = chao + 40 + fila * 90, s = 1 + fila * 0.45, n = fila ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const cx = TW * (0.5 + (i - (n - 1) / 2) * (fila ? 0.32 : 0.23));
      painelFrenteT(cx, base, 50 * s, 24 * s, clamp(nuvem * 1.1 - hashT(i, fila) * 0.25), t);
    }
  }
  const luzes = Math.round(lerp(6, 2, nuvem));   // o cabo até a base: luzinhas apagando
  R(0, TH - 40, TW, 3, '#2a2140');
  for (let i = 0; i < 6; i++) R(20 + i * 42, TH - 43, 5, 5, i < luzes ? '#ffc83d' : '#3a2f63');
  vento(t, Math.round(10 + 30 * clamp(k * 2)), 1.2);
  for (let i = 0; i < 40; i++) {   // grãos caindo e pousando nos painéis
    const q = (t * 0.4 + hashT(i, 31)) % 1;
    if (hashT(i, 32) > nuvem) continue;
    tx.globalAlpha = 0.7; R(hashT(i, 33) * TW - q * 30, TH * 0.15 + q * TH * 0.7, 2, 2, '#e8b48c');
  }
  tx.globalAlpha = 1;
  return () => { medidorEnergia(lerp(100, 60, nuvem)); if (nuvem > 0.95 && Math.floor(t * 3) % 2) texto('-40%', W / 2, 400, 80, COR.alerta); };
}
function tomadaSolarPoeira(t, k) {
  // macro: a placa ocupa a tela toda, as células azuis com o sol refletido; os grãos caem um a um e vão cobrindo,
  // o reflexo some e a tela da placa marca "0,6 kW"
  TREMOR = 0;
  R(0, 0, TW, TH, '#2a2140');
  const x0 = 18, y0 = 70, w = TW - 36, h = TH - 150;
  R(x0 - 6, y0 - 6, w + 12, h + 12, '#9aa0b5'); R(x0, y0, w, h, '#1d2f78');
  const cw = w / 4, ch = h / 6;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    R(x0 + i * cw + 2, y0 + j * ch + 2, cw - 4, ch - 4, '#22357a');
    R(x0 + i * cw + cw / 2 - 1, y0 + j * ch + 2, 1, ch - 4, '#4766c8');   // os fios de prata da célula
  }
  const cobre = suave(clamp(k / 0.85));
  tx.globalAlpha = 0.6 * (1 - cobre); R(x0 + w * 0.15, y0 + h * 0.1, w * 0.18, h * 0.8, '#e9f3ff'); tx.globalAlpha = 1;   // reflexo do sol
  for (let i = 0; i < 380; i++) {   // a poeira assentando: cada grão tem a sua hora de cair
    const hora = hashT(i, 41);
    if (hora > cobre) continue;
    const gx = x0 + hashT(i, 42) * w, gy = y0 + hashT(i, 43) * h, s = 2 + Math.floor(hashT(i, 44) * 3);
    const cai = clamp((cobre - hora) * 12);
    tx.globalAlpha = 0.9; R(gx, gy - (1 - cai) * 40, s, s, hashT(i, 45) > 0.5 ? '#c98a5e' : '#e8b48c');
  }
  tx.globalAlpha = 1;
  return () => {
    texto('POEIRA NOS PAINÉIS', W / 2, 160, 46, COR.alerta, { maxW: W - 80 });
    if (k > 0.5 && Math.floor(t * 3) % 2) texto('A LUZ DO SOL NÃO PASSA', W / 2, 1650, 34, '#ffffff', { maxW: W - 80 });
  };
}
function tomadaSolarPrograma(t, k) {
  // ZueroCruel com o tablet no pé de um painel; o tablet vira tela cheia com o código sendo digitado linha a linha
  TREMOR = 0;
  ceuT(0.05, 0.25); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.6;   // acima da legenda
  R(0, chao, TW, TH - chao, '#a24c30');
  painelFrenteT(TW * 0.68, chao, 120, 56, 0.6, t);
  R(TW * 0.68 - 12, chao - 40, 24, 12, '#3a2f63'); R(TW * 0.68 + 6, chao - 37, 4, 4, Math.floor(t * 6) % 2 ? '#4ed37a' : '#2a2140');   // caixinha do motor
  const h = heroiDaTomada(), xh = TW * 0.24;
  const r = ator(h.pal, { x: xh, chao, dir: 1, maoF: { x: xh + 20, y: chao - 46 }, maoT: { x: xh + 12, y: chao - 48 } }, t, 3.2);
  ferramentaT('tablet', r.maoF, r.cotF, t, 3.2);
  return () => {
    etiquetaT(h.nome, r.cab, 3.2)();
    const linhas = ['painel.inclinar(70)', 'painel.vibrar(3 s)', 'painel.voltar(20)', 'repetir: todo dia 06:00'];
    const y = 170, n = clamp(k / 0.85) * linhas.length;
    ret(70, y, W - 140, 330, '#0a1a14'); ret(70, y, W - 140, 8, '#4ed37a');
    linhas.forEach((l, i) => {
      if (n <= i) return;
      const parte = l.slice(0, Math.ceil(l.length * clamp(n - i)));
      texto(parte + (n - i < 1 && Math.floor(t * 4) % 2 ? '_' : ''), 100, y + 70 + i * 66, 30, i === 3 ? COR.ouro : '#8fffc0', { alinhar: 'left', contorno: false });
    });
  };
}
function painelLadoT(px, py, L, ang, sujo, t, idx, chao = TH) {   // painel de lado num pivô; a poeira escorre pela borda baixa
  R(px - 3, py, 6, chao - py, '#6b6f86');
  tx.save(); tx.translate(px, py); tx.rotate(-ang);
  R(-L / 2, -4, L, 7, '#1d2f78'); R(-L / 2, -5, L, 2, '#4766c8'); R(-L / 2, 3, L, 2, '#9aa0b5');
  if (sujo > 0) R(-L / 2 + L * (1 - sujo) * 0.5, -5 - 3 * sujo, L * sujo, 3 * sujo + 1, '#c98a5e');   // a camada de poeira encolhendo
  tx.restore();
  R(px - 6, py - 6, 12, 12, '#3a2f63');
  return { bx: px - Math.cos(ang) * L / 2, by: py + Math.sin(ang) * L / 2 };   // a borda de baixo (de onde a poeira cai)
}
function tomadaSolarSacode(t, k) {
  // de lado: três painéis giram de deitados para quase em pé e tremem; a poeira desce escorrendo e cai em cascata
  // pela borda de baixo, fazendo montinhos no chão; no fim eles voltam ao ângulo de sempre, azuis de novo
  const sobe = suave(clamp(k / 0.25)), treme = k > 0.22 && k < 0.78, desce = suave(clamp((k - 0.8) / 0.2));
  TREMOR = treme ? 1.5 : 0;
  ceuT(0.02, 0.1); dunasLonge(t, 0.46, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.62;
  R(0, chao, TW, TH - chao, '#a24c30');
  const sujo = 1 - clamp((k - 0.25) / 0.5);
  [[TW * 0.2, 0.9], [TW * 0.52, 1.1], [TW * 0.84, 0.95]].forEach(([px, s], i) => {
    const ang = lerp(0.35, 1.2, sobe) * (1 - desce) + 0.35 * desce + (treme ? Math.sin(t * 60 + i) * 0.05 : 0);
    const py = chao - 70 * s;
    const b = painelLadoT(px, py, 96 * s, ang, sujo, t, i, chao);
    if (treme && sujo > 0.02) for (let g = 0; g < 14; g++) {   // a cascata de poeira
      const q = (t * 1.8 + hashT(g, i + 60)) % 1;
      tx.globalAlpha = 0.85; R(b.bx - 4 + hashT(g, i + 61) * 8 + q * 4, b.by + q * (chao - b.by), 3, 3, '#e8b48c');
    }
    tx.globalAlpha = 1;
    const monte = clamp((k - 0.25) / 0.5) * 8 * s;   // o montinho no chão
    tx.fillStyle = '#c98a5e'; tx.beginPath(); tx.moveTo(b.bx - 16 * s, chao); tx.lineTo(b.bx + 2, chao - monte); tx.lineTo(b.bx + 20 * s, chao); tx.fill();
  });
  return () => {
    if (k < 0.24) texto('INCLINANDO...', W / 2, 220, 52, COR.agua, { maxW: W - 100 });
    else if (k < 0.8) texto('SACODE!', W / 2 + Math.sin(t * 40) * 8, 220, 80, COR.ouro, { maxW: W - 100 });
    else texto('POEIRA FORA!', W / 2, 220, 64, COR.ok, { maxW: W - 100 });
  };
}
function tomadaSolarCarga(t, k) {
  // painéis limpos ao sol, com o reflexo correndo pelas fileiras; a energia volta a 100% e o relógio mostra
  // que amanhã às 06:00 eles se limpam sozinhos de novo
  TREMOR = 0;
  ceuT(0, 0); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  R(TW * 0.76, 40, 16, 16, '#fff4c2'); tx.globalAlpha = 0.4; R(TW * 0.76 - 8, 32, 32, 32, '#fff4c2'); tx.globalAlpha = 1;
  const chao = TH * 0.5;
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let fila = 0; fila < 2; fila++) {
    const base = chao + 40 + fila * 90, s = 1 + fila * 0.45, n = fila ? 3 : 4;
    for (let i = 0; i < n; i++) painelFrenteT(TW * (0.5 + (i - (n - 1) / 2) * (fila ? 0.32 : 0.23)), base, 50 * s, 24 * s, 0, t + i * 0.3, 1);
  }
  const carga = suave(clamp(k / 0.6));
  R(0, TH - 40, TW, 3, '#2a2140');
  for (let i = 0; i < 6; i++) R(20 + i * 42, TH - 43, 5, 5, i < Math.round(lerp(2, 6, carga)) ? '#ffc83d' : '#3a2f63');
  for (let i = 0; i < 6; i++) {   // brilhinhos
    const q = (t * 1.3 + i / 6) % 1;
    tx.globalAlpha = Math.sin(q * Math.PI); R(hashT(i, 71) * TW, chao + 20 + hashT(i, 72) * 160, 3, 3, '#ffffff');
  }
  tx.globalAlpha = 1;
  return () => {
    medidorEnergia(lerp(60, 100, carga));
    if (k > 0.6) { texto('RESOLVIDO DE VEZ', W / 2, 420, 56, COR.ok, { maxW: W - 100 }); texto('LIMPEZA AUTOMÁTICA · TODO DIA 06:00', W / 2, 500, 28, '#ffffff', { maxW: W - 100 }); }
  };
}
// ---------------------------------------------------------------- vermes de areia (problema do dia, ep. 15): bichinhos
// pequenos, cor de areia, sem nada a ver com o verme gigante da série longa
function vermeT(x, y, t, i, dir = 1, s = 1, encolhe = 0) {   // verminho de lado: 7 gomos com anel e barriga, cerdas e boca de 2 pinças
  const passo = 5 * s * (1 - encolhe * 0.45);
  for (let j = 6; j >= 0; j--) {
    const gx = x - dir * j * passo, gy = y + Math.sin(t * 9 + i + j * 0.9) * 2 * s * (1 - encolhe) - (encolhe ? Math.sin(j / 6 * Math.PI) * 6 * s * encolhe : 0);
    const r = (j === 0 ? 3.6 : 3.2 - j * 0.18) * s;
    R(gx - r, gy - r, r * 2, r * 2, j % 2 ? '#d2a272' : '#c08e5e');
    R(gx - r, gy + r * 0.3, r * 2, r * 0.7, '#9a6a42');                                  // a barriga mais escura
    R(gx - r, gy - r, r * 2, Math.max(1, s * 0.8), '#f0d0a4');                           // brilho em cima
    R(gx + r - s * 0.8, gy - r, Math.max(1, s * 0.8), r * 2, '#8a5a36');                 // o anel entre os gomos
    if (j > 0 && j < 6) { R(gx - s, gy + r, s * 0.8, s * 1.4, '#6a4024'); R(gx + s, gy + r, s * 0.8, s * 1.4, '#6a4024'); }   // cerdinhas
  }
  const ab = (Math.sin(t * 14 + i) + 1) / 2, hy = y + Math.sin(t * 9 + i) * 2 * s * (1 - encolhe), hx = x + dir * 3.6 * s;
  R(hx - (dir < 0 ? 1.5 * s : 0), hy - 1 * s, 1.5 * s, 2 * s, '#e0607a');                // a boquinha rosa
  R(hx, hy - (2.4 + ab) * s, 2.2 * s, 1.6 * s, '#4a2814'); R(hx, hy + (0.8 + ab) * s, 2.2 * s, 1.6 * s, '#4a2814');   // as pinças
}
function soloCorteT(sup, t = 0) {   // superfície em cima, terra em camadas, pedrinhas e raízes de gelo
  R(0, sup, TW, TH - sup, '#8a3e26');
  for (let y = sup + 30; y < TH; y += 46) R(0, y, TW, 3, '#7a3420');
  for (let i = 0; i < 70; i++) R(hashT(i, 51) * TW, sup + 6 + hashT(i, 52) * (TH - sup), 3, 2, i % 2 ? '#9e4a2e' : '#6e2e1a');
  for (let i = 0; i < 10; i++) { const x = hashT(i, 53) * TW, y = sup + 20 + hashT(i, 54) * (TH - sup - 30); R(x, y, 7, 5, '#5a4a52'); R(x, y, 7, 1, '#7a6a72'); }
  for (let i = 0; i < 5; i++) { const x = hashT(i, 55) * TW, y = sup + 60 + hashT(i, 56) * (TH - sup - 80); tx.globalAlpha = 0.7; R(x, y, 5, 3, '#cfe6ff'); R(x + 1, y + 1, 2, 1, '#ffffff'); tx.globalAlpha = 1; }   // pedrinhas de gelo
  R(0, sup, TW, 4, '#b0583a');
}
function tomadaVermeRacha(t, k) {
  // na superfície, entre duas casas que balançam: a rachadura corre em zigue-zague soltando fumacinha de areia;
  // no fim, uma cabecinha sai pela rachadura, abre as pinças e some; o colono pula para trás
  TREMOR = 0.22 + 0.12 * Math.sin(t * 7);
  ceuT(0.05); dunasLonge(t, 0.4, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.6;
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let i = 0; i < 30; i++) R(hashT(i, 40) * TW, chao + 4 + hashT(i, 39) * (TH - chao), 3, 2, '#8f4129');
  const bal = (x) => x + Math.round(Math.sin(t * 22 + x) * 1.5);
  casinhaT(bal(10), chao, 0, t); casinhaT(bal(TW - 80), chao, 0, t);
  const corre = suave(clamp(k / 0.6)), pts = [];
  for (let i = 0; i <= 12; i++) pts.push({ x: lerp(30, TW - 30, i / 12), y: chao + 110 + (i % 2 ? -12 : 10) + hashT(i, 41) * 8 });
  const n = Math.floor(corre * 12);
  const traco = (a, b) => { seg(a, b, 6, '#2a1410'); seg({ x: a.x, y: a.y - 3 }, { x: b.x, y: b.y - 3 }, 1, '#c4643c'); };
  for (let i = 0; i < n; i++) traco(pts[i], pts[i + 1]);
  if (n < 12) { const f = corre * 12 - n; traco(pts[n], { x: lerp(pts[n].x, pts[n + 1].x, f), y: lerp(pts[n].y, pts[n + 1].y, f) }); }
  for (let i = 0; i < 22; i++) {   // areia pulando e fumacinha saindo da rachadura
    const p = pts[Math.min(n, Math.floor(hashT(i, 42) * (n + 1)))], q = (t * 1.4 + hashT(i, 43)) % 1;
    if (i % 2) R(p.x + (hashT(i, 44) - 0.5) * 16, p.y - Math.sin(q * Math.PI) * 20, 2, 2, '#e8b48c');
    else { tx.globalAlpha = 0.35 * (1 - q); R(p.x - 4 + (hashT(i, 44) - 0.5) * 10, p.y - 6 - q * 34, 8 + q * 8, 6 + q * 6, '#d9a07a'); tx.globalAlpha = 1; }
  }
  const sai = k > 0.65 ? Math.sin(clamp((k - 0.65) / 0.3) * Math.PI) : 0;   // a cabecinha espiando
  if (sai > 0) {
    const p = pts[6];
    tx.save(); tx.beginPath(); tx.rect(0, 0, TW, p.y + 2); tx.clip();
    tx.translate(p.x, p.y + 4 - sai * 22); tx.rotate(-Math.PI / 2); vermeT(0, 0, t, 3, 1, 2.6); tx.restore();
  }
  const c = colonoQualquer(180), pulo = Math.abs(Math.sin(t * 6)) * 8, xc = TW / 2 - (sai > 0 ? 40 * sai : 0);
  ator(c.pal, { x: xc, chao: chao + 6, dir: 1, susto: true, pulo }, t, 2.4);
  return () => { texto(sai > 0.3 ? 'TEM ALGO AÍ EMBAIXO!' : 'O CHÃO TREMEU', W / 2, 250, 52, sai > 0.3 ? COR.alerta : '#ffffff', { maxW: W - 100 }); };
}
function tomadaVermeTunel(t, k) {
  // corte do chão: as casas em cima (com as estacas da fundação), e embaixo os túneis; os vermes cavam, a terra
  // esfarela do teto dos túneis e o "barulho grave" sai deles em anéis escuros; os de cima chegam perto das estacas
  TREMOR = 0.08;
  ceuT(0.05);
  const sup = TH * 0.32;
  soloCorteT(sup, t);
  for (const hx of [20, TW - 90]) { casinhaT(hx, sup + 2, 0, t); for (let e = 0; e < 3; e++) R(hx + 8 + e * 26, sup + 4, 4, 34, '#6b6f86'); }
  const N = 5;
  for (let i = 0; i < N; i++) {
    const y = sup + 70 + i * 62 - k * 16 * (i < 2 ? 1 : 0), ph = t * 0.5 + i * 1.7;
    const xh = 40 + (TW - 80) * (0.5 + 0.5 * Math.sin(ph)), dir = Math.cos(ph) >= 0 ? 1 : -1;
    const cy = (x) => y + Math.sin((x + i * 40) * 0.04) * 8;
    tx.globalAlpha = 0.85;
    for (let x = 30; x < TW - 30; x += 5) { R(x - 4, cy(x) - 8, 8, 16, '#4a2014'); R(x - 4, cy(x) + 6, 8, 2, '#3a160c'); }
    tx.globalAlpha = 1;
    for (let j = 0; j < 3; j++) { const q = (t * 1.2 + j / 3 + i * 0.3) % 1, fx = xh - dir * (10 + j * 8); R(fx, cy(fx) - 8 + q * 12, 2, 2, '#9e4a2e'); }   // terra esfarelando
    vermeT(xh, cy(xh), t, i, dir, 2.2);
    const rq = (t * 1.1 + i * 0.37) % 1;   // o barulho grave
    tx.globalAlpha = 0.35 * (1 - rq); tx.strokeStyle = '#2a1410'; tx.lineWidth = 2;
    tx.beginPath(); tx.ellipse(xh, cy(xh), 10 + rq * 28, 6 + rq * 16, 0, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1;
  }
  return () => { texto('VERMES DE AREIA', W / 2, 250, 52, COR.ouro, { maxW: W - 100 }); };
}
function tomadaVermeEmissor(t, k) {
  // o robô-aranha anda pela borda com o rack de emissores e entrega um a um; o guarda crava com a marreta
  // (poeira na batida), o LED do emissor pisca e os anéis amarelos entram no chão
  TREMOR = 0;
  ceuT(0.08); dunasLonge(t, 0.36, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.62, N = 4, h = heroiDaTomada();
  R(0, chao, TW, TH - chao, '#a24c30');
  for (let i = 0; i < 24; i++) R(hashT(i, 48) * TW, chao + 6 + hashT(i, 49) * (TH - chao), 3, 2, '#8f4129');
  const feitos = k * N, at = Math.min(N - 1, Math.floor(feitos)), q = feitos - at;
  for (let i = 0; i < N; i++) {
    const x = 60 + i * 58, qi = clamp(feitos - i);
    if (qi <= 0) continue;
    const afunda = clamp((qi - 0.3) / 0.4), y = chao - 46 + afunda * 26;
    R(x - 2, y, 5, chao - y + 4, '#9aa0b5'); R(x - 9, y - 7, 19, 8, '#4a4466'); R(x - 9, y - 7, 19, 2, '#6b6f86');
    const liga = qi > 0.75;
    R(x - 5, y - 5, 11, 3, liga ? (Math.floor(t * 4 + i) % 2 ? '#ffc83d' : '#fff4a0') : '#2a2140');
    if (liga) for (let r = 0; r < 3; r++) {
      const fase = (t * 1.2 + r / 3) % 1;
      tx.globalAlpha = 0.6 * (1 - fase); tx.strokeStyle = '#ffc83d'; tx.lineWidth = 2;
      tx.beginPath(); tx.ellipse(x, chao + 6, 8 + fase * 34, 3 + fase * 12, 0, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1;
    }
  }
  // o robô-aranha com o rack (os emissores que faltam) andando à frente do guarda
  const ax = Math.min(TW - 34, 60 + at * 58 + 70), ay = chao - 62;
  aranhaT(ax, ay, t, q < 0.3, null);
  for (let i = at + 1; i < N; i++) { R(ax - 20 + (i - at) * 10, ay - 22, 4, 18, '#9aa0b5'); R(ax - 22 + (i - at) * 10, ay - 26, 8, 5, '#4a4466'); }
  // o guarda: marreta sobe e desce; na batida, poeira e o emissor afunda um pouco
  const gx = 60 + at * 58 + 24, ciclo = (t * 1.6) % 1, bate = ciclo < 0.7 ? ciclo / 0.7 : 1 - (ciclo - 0.7) / 0.3, mY = chao - 62 - (1 - bate) * 16;
  ator(h.pal, { x: gx, chao, dir: -1, maoF: { x: gx - 16, y: mY + 6 }, alegre: k > 0.9 }, t, 3);
  R(gx - 8, chao - 74, 16, 6, '#2f63d8'); R(gx - 9, chao - 70, 18, 3, '#1c2f78');
  R(gx - 7, chao - 52, 14, 14, '#ffc83d'); R(gx - 7, chao - 46, 14, 2, '#e4e6f0');
  R(gx - 30, mY - 4, 16, 8, '#6b6f86'); R(gx - 30, mY - 4, 16, 2, '#9aa0b5'); seg({ x: gx - 22, y: mY + 2 }, { x: gx - 14, y: mY + 12 }, 2, '#8a5a3a');
  if (ciclo > 0.66 && ciclo < 0.8) { TREMOR = 0.12; for (let i = 0; i < 8; i++) R(gx - 24 + (hashT(i, 5) - 0.5) * 30, chao - 4 - hashT(i, 6) * 14, 3, 3, '#e8b48c'); }
  return () => { texto('EMISSORES DE VIBRAÇÃO', W / 2, 250, 46, '#ffffff', { maxW: W - 100 }); };
}
function tomadaVermeFoge(t, k) {
  // corte do chão: as ondas amarelas descem; cada verme que encosta nelas se encolhe todo, treme e dá meia-volta,
  // indo embora para longe das casas
  TREMOR = 0;
  ceuT(0.06);
  const sup = TH * 0.32;
  soloCorteT(sup, t);
  for (let i = 0; i < 3; i++) { const x = 50 + i * 85; R(x - 2, sup - 30, 5, 40, '#9aa0b5'); R(x - 9, sup - 37, 19, 8, '#4a4466'); R(x - 5, sup - 35, 11, 3, Math.floor(t * 4 + i) % 2 ? '#ffc83d' : '#fff4a0'); }
  const frente = sup + 10 + clamp(k / 0.35) * (TH - sup - 20);
  for (let r = 0; r < 4; r++) {
    const y = Math.min(frente, sup + 10 + ((t * 0.7 + r / 4) % 1) * (TH - sup - 20));
    tx.globalAlpha = 0.55; for (let x = 0; x < TW; x += 4) R(x, y + Math.sin(x * 0.08 + t * 6) * 4, 3, 2, '#ffc83d'); tx.globalAlpha = 1;
  }
  const N = 5;
  for (let i = 0; i < N; i++) {
    const y = sup + 80 + i * 58, x0 = 80 + hashT(i, 47) * 110, dir0 = i % 2 ? 1 : -1;   // antes: vinham em direção às casas
    const toca = clamp((frente - y) / 30), vai = suave(clamp((k - 0.35 - i * 0.04) / 0.5));
    const encolhe = toca > 0 && vai < 0.3 ? Math.sin(clamp(toca) * Math.PI / 2) * (1 - vai / 0.3) : 0;
    const dir = vai > 0.05 ? -dir0 : dir0, x = x0 + (-dir0) * vai * 240 + (encolhe ? Math.sin(t * 40) * 1.5 : 0);
    vermeT(x, y, t * (encolhe ? 2 : 1.4), i, dir, 2.2, encolhe);
    if (encolhe > 0.4) { R(x - 2, y - 26, 4, 8, '#ffffff'); R(x - 2, y - 16, 4, 3, '#ffffff'); }   // o susto (!)
  }
  return () => { texto(k > 0.75 ? 'FORAM EMBORA!' : 'ODEIAM BARULHO', W / 2, 250, 52, k > 0.75 ? COR.ok : COR.ouro, { maxW: W - 100 }); };
}
// ---------------------------------------------------------------- ep. 16: redemoinho com animação própria
// (alerta: nasce nas dunas e engole o que acha; solução: rota no radar → painéis deitados → o vento passa por cima)
function colunaPoT(cx, base, alt, larg, t, n = 140, cor = ['#c98a5e', '#a86a44', '#e0b088']) {   // a coluna de poeira em espiral (grãos)
  // o corpo do funil: faixas translúcidas que ondulam e giram (largo em cima, fino no pé)
  for (let y = 0; y < alt; y += 4) {
    const f = y / alt, w = lerp(larg * 0.1, larg * 0.5, Math.pow(f, 0.8)), sway = Math.sin(f * 6 + t * 1.5) * larg * 0.08;
    const faixa = (Math.sin(f * 40 - t * 10) + 1) / 2;
    tx.globalAlpha = 0.28 + 0.2 * faixa;
    R(cx + sway - w, base - y - 4, w * 2, 4, faixa > 0.5 ? '#b47a52' : '#9a6242');
  }
  tx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const f = hashT(i, 301), a = t * (5 + f * 2) + hashT(i, 302) * Math.PI * 2;
    const r = lerp(larg * 0.08, larg * 0.5, Math.pow(f, 0.8)) * (0.85 + 0.15 * Math.sin(t * 3 + i));
    const x = cx + Math.cos(a) * r + Math.sin(f * 6 + t * 1.5) * larg * 0.08, y = base - f * alt;
    const frente = Math.sin(a) > 0;
    tx.globalAlpha = frente ? 0.85 : 0.4;
    R(x, y, frente ? 3 : 2, frente ? 3 : 2, cor[i % cor.length]);
  }
  tx.globalAlpha = 0.35; tx.fillStyle = '#c98a5e';
  tx.beginPath(); tx.ellipse(cx, base, larg * 0.45, larg * 0.1, 0, 0, Math.PI * 2); tx.fill();
  tx.globalAlpha = 1;
}
function tomadaRedNasce(t, k) {
  // ao longe, nas dunas: a areia do chão começa a girar em espiral, um fiapo sobe, engrossa e vira uma coluna
  // que suga a areia das dunas; o anemômetro da borda gira cada vez mais rápido
  TREMOR = k * 0.3;
  ceuT(k * 0.2, k * 0.15); dunasLonge(t, 0.5, ['#d18a5c', '#c4643c']);
  const base = TH * 0.6, cx = TW * 0.62 + Math.sin(t * 0.8) * 6, g = suave(clamp(k / 0.85));
  R(0, base + 8, TW, TH - base, '#b0583a');
  for (let i = 0; i < 26; i++) R(hashT(i, 310) * TW, base + 14 + hashT(i, 311) * (TH - base), 3, 2, '#8f4129');
  for (let i = 0; i < 40; i++) {   // a areia do chão correndo em espiral até o pé da coluna
    const q = (t * 0.9 + hashT(i, 312)) % 1, a = hashT(i, 313) * Math.PI * 2 + q * 5, r = (1 - q) * 70;
    tx.globalAlpha = 0.7 * q; R(cx + Math.cos(a) * r, base + Math.sin(a) * r * 0.22, 2, 2, '#e8b48c'); tx.globalAlpha = 1;
  }
  colunaPoT(cx, base, lerp(18, 330, g), lerp(10, 90, g), t, Math.round(lerp(30, 170, g)));
  // o anemômetro na borda, em primeiro plano: as conchas giram cada vez mais rápido
  const ax = 40, ay = TH * 0.74, giro = t * lerp(2, 26, k);
  R(ax - 2, ay, 4, TH - ay, '#6b6f86');
  for (let j = 0; j < 3; j++) { const a = giro + j * 2.09, px = ax + Math.cos(a) * 16, py = ay + Math.sin(a) * 4; seg({ x: ax, y: ay }, { x: px, y: py }, 2, '#9aa0b5'); R(px - 4, py - 3, 8, 6, j ? '#e4e6f0' : '#e04f5f'); }
  return () => {
    texto(k < 0.45 ? 'A AREIA COMEÇOU A GIRAR' : 'NASCEU NAS DUNAS!', W / 2, 250, 46, k < 0.45 ? '#ffffff' : COR.alerta, { maxW: W - 100 });
    texto(`VENTO ${Math.round(lerp(20, 150, k))} KM/H`, W / 2, 330, 32, COR.areia, { contorno: true });
  };
}
function tomadaRedEngole(t, k) {
  // na trilha das dunas: o redemoinho avança da direita; um barril, um caixote, uma lona e as pedras soltas sobem
  // girando para dentro dele; ao fundo, à esquerda, os domos da colônia, bem no caminho
  TREMOR = 0.3 + k;
  ceuT(0.15 + k * 0.25, 0.2 + k * 0.2); dunasLonge(t, 0.52, ['#c98058', '#b0603c']);
  const chao = TH * 0.66, fx = lerp(TW + 50, TW * 0.32, suave(k)), alt = 380, larg = 120;
  chaoT(chao, '#a24c30');
  for (let i = 0; i < 3; i++) {   // a colônia ao fundo, no caminho
    const x = 6 + i * 34;
    tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.arc(x + 14, chao - 2, 14, Math.PI, 0); tx.fill();
    R(x + 10, chao - 8, 8, 6, '#ffe58a');
  }
  colunaPoT(fx, chao, alt, larg, t, 220);
  vento(t, Math.round(20 + k * 40), 1 + k * 1.5);
  const objs = [{ x: TW * 0.82, tipo: 'barril' }, { x: TW * 0.68, tipo: 'caixa' }, { x: TW * 0.56, tipo: 'lona' }, { x: TW * 0.9, tipo: 'pedra' }, { x: TW * 0.74, tipo: 'pedra' }];
  objs.forEach((o, i) => {
    const p = clamp((o.x + 40 - fx) / 140);   // 0 = no chão; 1 = já lá em cima
    let x = o.x, y = chao - 6, rot = 0;
    if (p > 0) { const a = t * 6 + i * 2; x = fx + Math.cos(a) * larg * lerp(0.25, 0.5, p); y = chao - 6 - saida(p) * alt * 0.8; rot = t * 8 + i; }
    tx.save(); tx.translate(x, y); tx.rotate(rot);
    if (o.tipo === 'barril') { R(-7, -10, 14, 20, '#e2603b'); R(-7, -6, 14, 2, '#a83d22'); R(-7, 4, 14, 2, '#a83d22'); }
    else if (o.tipo === 'caixa') { R(-9, -8, 18, 16, '#c99a1f'); R(-9, -8, 18, 3, '#e0b84a'); seg({ x: -9, y: -8 }, { x: 9, y: 8 }, 1, '#8a6a14'); }
    else if (o.tipo === 'lona') { tx.fillStyle = '#3fd0c9'; tx.beginPath(); tx.moveTo(-14, 0); tx.quadraticCurveTo(0, -12 + Math.sin(t * 20) * 6, 14, 0); tx.lineTo(10, 6); tx.lineTo(-12, 6); tx.fill(); }
    else { R(-5, -4, 10, 8, '#6e4a3a'); R(-5, -4, 10, 2, '#8e6a5a'); }
    tx.restore();
  });
  return () => {
    texto('ENGOLINDO TUDO!', W / 2, 250, 52, COR.alerta, { maxW: W - 100 });
    texto(`COLÔNIA A ${lerp(4, 0.8, k).toFixed(1).replace('.', ',')} KM`, W / 2, 330, 36, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff');
  };
}
function tomadaRedRota(t, k) {
  // na sala do rádio: o radar redondo mostra o redemoinho (mancha que gira); o herói arrasta o dedo e a linha
  // pontilhada da rota sai dele e cruza a colônia até cair em cima da grade dos painéis, que pisca em vermelho
  TREMOR = 0;
  R(0, 0, TW, TH, '#1e1838');
  for (let y = 0; y < TH; y += 24) R(0, y, TW, 1, '#262046');
  const cx = TW * 0.5, cy = TH * 0.4, rr = 104;
  R(cx - rr - 10, cy - rr - 10, rr * 2 + 20, rr * 2 + 20, '#2a2140'); R(cx - rr - 6, cy - rr - 6, rr * 2 + 12, rr * 2 + 12, '#4a4466');
  tx.fillStyle = '#0a1a14'; tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.fill();
  tx.save(); tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.clip();
  for (let r = 26; r <= rr; r += 26) { tx.strokeStyle = '#1f5a3c'; tx.lineWidth = 1; tx.beginPath(); tx.arc(cx, cy, r, 0, Math.PI * 2); tx.stroke(); }
  R(cx - rr, cy, rr * 2, 1, '#1f5a3c'); R(cx, cy - rr, 1, rr * 2, '#1f5a3c');
  const va = t * 2.2;   // o feixe que varre
  for (let j = 0; j < 14; j++) { tx.globalAlpha = 0.28 * (1 - j / 14); tx.strokeStyle = '#4ed37a'; tx.lineWidth = 3; tx.beginPath(); tx.moveTo(cx, cy); tx.lineTo(cx + Math.cos(va - j * 0.05) * rr, cy + Math.sin(va - j * 0.05) * rr); tx.stroke(); }
  tx.globalAlpha = 1;
  // a colônia no meio (domos) e a Fazenda Solar (grade) logo abaixo à esquerda
  for (const [dx, dy] of [[0, 0], [14, 6], [-12, 8], [6, -12]]) R(cx + dx - 3, cy + dy - 3, 6, 6, '#8fe6ff');
  const sx = cx - 52, sy = cy + 30, alvo = k > 0.62;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R(sx + i * 9, sy + j * 7, 7, 5, alvo && Math.floor(t * 5) % 2 ? '#ff4d4d' : '#3a7bd5');
  // o redemoinho: mancha marrom que gira, no canto de cima à direita
  const wx = cx + 70, wy = cy - 62;
  for (let i = 0; i < 26; i++) { const a = t * 6 + i, r = 3 + (i % 6) * 2.4; R(wx + Math.cos(a) * r, wy + Math.sin(a) * r, 3, 3, i % 2 ? '#e8b48c' : '#c98a5e'); }
  // a rota pontilhada, desenhada aos poucos do redemoinho até os painéis
  const linha = clamp((k - 0.12) / 0.5), alx = sx + 16, aly = sy + 8;
  for (let q = 0; q < linha; q += 0.04) { const x = lerp(wx, alx, q), y = lerp(wy, aly, q) + Math.sin(q * Math.PI) * 14; R(x - 1.5, y - 1.5, 3, 3, '#ffc83d'); }
  if (alvo) { tx.strokeStyle = '#ff4d4d'; tx.lineWidth = 2; const p = 1 + Math.sin(t * 8) * 0.15; tx.strokeRect(sx - 6 * p, sy - 6 * p, 36 + 12 * p, 22 + 12 * p); }
  tx.restore();
  // o herói, de lado, arrastando o dedo na tela
  const h = heroiDaTomada(), dedo = linha < 1 ? { x: lerp(wx, alx, linha), y: lerp(wy, aly, linha) + Math.sin(linha * Math.PI) * 14 } : { x: alx, y: aly };
  const piso = TH * 0.95;
  ator(h.pal, { x: TW * 0.16, chao: piso, dir: 1, maoF: { x: Math.min(dedo.x, TW * 0.16 + 50), y: Math.max(dedo.y, piso - 120) }, susto: alvo }, t, 4.2);
  return () => {
    texto(alvo ? 'VAI PASSAR NA FAZENDA SOLAR!' : 'A ROTA DO REDEMOINHO', W / 2, 1460, alvo ? 44 : 46, alvo ? COR.alerta : COR.ok, { maxW: W - 100 });
  };
}
function tomadaRedDeita(t, k) {
  // de lado, na Fazenda Solar: os painéis giram até ficarem deitados no chão, um a um; o robô-aranha passa atrás
  // esticando o cabo por cima deles e o colono crava a estaca na ponta; o vento já começa a soprar
  const chao = TH * 0.64, N = 4;
  TREMOR = 0.1 + k * 0.3;
  ceuT(0.1 + k * 0.2, 0.15 + k * 0.2); dunasLonge(t, 0.48, ['#c98058', '#b0603c']);
  colunaPoT(TW * 0.92, TH * 0.48, 200, 60, t, 90);   // o redemoinho chegando lá atrás
  chaoT(chao);
  vento(t, Math.round(10 + k * 30), 0.8 + k);
  for (let i = 0; i < N; i++) {
    const px = 38 + i * 62, dq = suave(clamp((k - i * 0.13) / 0.25));
    const ang = lerp(0.55, 0.02, dq), py = lerp(chao - 34, chao - 8, dq);
    painelLadoT(px, py, 50, ang, 0, t, i, chao);
  }
  // o cabo: estica da esquerda para a direita, por cima dos painéis já deitados
  const cabo = clamp((k - 0.55) / 0.35), cx1 = lerp(14, TW - 20, cabo);
  if (cabo > 0) { seg({ x: 14, y: chao - 14 }, { x: cx1, y: chao - 14 }, 2, '#ffc83d'); R(10, chao - 18, 6, 20, '#6b6f86'); }
  if (cabo > 0 && cabo < 1) aranhaT(cx1, chao - 52, t, true, null);
  const c = colonoQualquer(220), xc = cabo >= 1 ? TW - 26 : 30 + Math.min(3, Math.floor(k * 6)) * 62 + 20;
  const bate = (t * 1.8) % 1 < 0.5;
  ator(c.pal, { x: xc, chao, dir: -1, agacha: 0.5, maoF: { x: xc - 14, y: chao - (bate ? 30 : 14) } }, t, 2.8);
  if (cabo >= 1) R(TW - 24, chao - 18, 5, 18, '#6b6f86');
  return () => {
    texto(cabo > 0.2 ? 'AMARRADOS NO CHÃO' : 'DEITA OS PAINÉIS!', W / 2, 250, 50, COR.ouro, { maxW: W - 100 });
  };
}
function tomadaRedPassa(t, k) {
  // rente ao chão: os painéis deitados em primeiro plano; o redemoinho passa por cima da direita para a esquerda,
  // a poeira corre por cima deles e eles só tremem no cabo; depois o céu limpa, o sol volta e eles levantam
  const chao = TH * 0.7, passa = clamp((k - 0.08) / 0.6), fx = lerp(TW + 90, -100, passa);
  const dentro = Math.max(0, 1 - Math.abs(fx - TW / 2) / 160), sobe = suave(clamp((k - 0.78) / 0.2));
  TREMOR = dentro * 1.4;
  ceuT(dentro * 0.45, dentro * 0.4); dunasLonge(t, 0.5, ['#c98058', '#b0603c']);
  if (k > 0.7) { const s = clamp((k - 0.7) / 0.2); tx.globalAlpha = s; tx.fillStyle = '#fff4c8'; tx.beginPath(); tx.arc(TW * 0.78, TH * 0.18, 16, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  chaoT(chao);
  colunaPoT(fx, chao, 420, 170, t, 240);
  for (let i = 0; i < 5; i++) {
    const px = 28 + i * 54, ang = lerp(0.02, 0.5, sobe) + (dentro > 0.2 ? Math.sin(t * 30 + i) * 0.03 : 0);
    painelLadoT(px, lerp(chao - 8, chao - 30, sobe), 46, ang, 0, t, i, chao);
  }
  if (sobe < 0.5) seg({ x: 4, y: chao - 13 }, { x: TW - 4, y: chao - 13 }, 2, '#ffc83d');
  if (dentro > 0.1) vento(t, Math.round(dentro * 60), 2.4);
  return () => {
    if (k > 0.72) texto('NENHUM PAINEL VOOU!', W / 2, 250, 52, COR.ok, { maxW: W - 100 });
    else texto('PASSOU POR CIMA...', W / 2, 250, 46, '#ffffff', { maxW: W - 100 });
  };
}
// ---------------------------------------------------------------- ep. 16: a torre de vigia (votação torre-vigia = SIM)
function guardaT(x, chao, t, dir, P = {}, E = 2.8) {   // colono da guarda: capacete azul e colete amarelo
  const c = colonoQualquer(P.i || 240), r = ator(c.pal, { x, chao, dir, ...P }, t, E);
  R(r.cab.x - 3.4 * E, r.cab.y - 1.2 * E, 6.8 * E, 2.2 * E, '#2f63d8');
  return r;
}
function torreTrelicaT(bx, base, alt, t, o = {}) {   // torre de treliça afinando para cima; cabine de vidro, radar e câmeras no topo
  const cresce = o.cresce ?? 1, h = alt * cresce, wb = 34, wt = 14;
  for (const s of [-1, 1]) seg({ x: bx + s * wb / 2, y: base }, { x: bx + s * lerp(wb, wt, cresce) / 2, y: base - h }, 3, '#9aa0b5');
  for (let y = 0; y < h - 4; y += 16) {   // os X da treliça
    const f0 = y / alt, f1 = Math.min(h, y + 16) / alt, w0 = lerp(wb, wt, f0) / 2, w1 = lerp(wb, wt, f1) / 2;
    seg({ x: bx - w0, y: base - y }, { x: bx + w1, y: base - Math.min(h, y + 16) }, 1.5, '#6b6f86');
    seg({ x: bx + w0, y: base - y }, { x: bx - w1, y: base - Math.min(h, y + 16) }, 1.5, '#6b6f86');
    R(bx - w0, base - y - 1, w0 * 2, 2, '#c9ced9');
  }
  R(bx - wb / 2 - 4, base - 3, wb + 8, 5, '#4a4466');   // a sapata
  if (o.cabine == null || o.cabine <= 0) return base - h;
  const cy = o.cabineY ?? base - alt;   // a cabine octogonal de vidro (pode estar subindo no cabo)
  R(bx - 22, cy - 22, 44, 22, '#3a2f63'); R(bx - 19, cy - 19, 38, 14, '#8fe6ff');
  for (let i = 0; i < 4; i++) R(bx - 19 + i * 10, cy - 19, 2, 14, '#3a2f63');
  tx.globalAlpha = 0.5; R(bx - 17, cy - 18, 6, 12, '#ffffff'); tx.globalAlpha = 1;
  R(bx - 26, cy - 2, 52, 4, '#4a4466');   // a sacada em volta
  // as câmeras nos 4 cantos (as de trás só aparecem pela metade), girando
  for (const s of [-1, 1]) { const g = Math.sin(t * 1.6 + s) * 3; R(bx + s * 26 - 4 + g, cy - 8, 8, 5, '#2a2140'); R(bx + s * 26 + (s > 0 ? 2 : -4) + g, cy - 7, 2, 3, '#e04f5f'); }
  R(bx - 4, cy - 30, 8, 8, '#e04f5f'); R(bx - 2, cy - 33, 4, 3, Math.floor(t * 3) % 2 ? '#ffffff' : '#ff8a8a');   // a sirene
  if (o.radar !== false) {   // o radar do céu girando por cima
    const a = t * 2.4, rw = Math.abs(Math.cos(a)) * 18 + 3;
    R(bx - 1, cy - 44, 2, 12, '#6b6f86');
    tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.ellipse(bx, cy - 46, rw, 6, 0, Math.PI, 0); tx.fill();
    R(bx - 1, cy - 52, 2, 6, '#9aa0b5');
  }
  return cy;
}
function tomadaTorreSobe(t, k) {
  // na borda da colônia: o robô-aranha sobe pela treliça soltando faíscas a cada lance soldado; com a torre de pé,
  // o guincho puxa a cabine de vidro pelo cabo até o topo, e ela encaixa
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.56, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.82, bx = TW * 0.5, alt = 250;
  chaoT(chao);
  casinhaT(-24, chao - 30, 0, t); casinhaT(TW - 52, chao - 36, 0, t);
  const cresce = suave(clamp(k / 0.55)), cab = suave(clamp((k - 0.55) / 0.38));
  const topo = torreTrelicaT(bx, chao, alt, t, { cresce, cabine: cab > 0 ? 1 : 0, cabineY: lerp(chao - 10, chao - alt, cab), radar: cab >= 1 });
  if (cresce < 1) {   // o robô soldando no lance de cima
    aranhaT(bx + 10, topo + 6, t, false, null);
    for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; R(bx + (hashT(i, 370) - 0.5) * 30 * q, topo + q * 30, 2, 2, i % 2 ? '#fff4a0' : '#ffc83d'); }
  }
  if (cab > 0 && cab < 1) { seg({ x: bx, y: chao - alt - 8 }, { x: bx, y: lerp(chao - 10, chao - alt, cab) - 22 }, 1, '#2a2140'); R(bx - 6, chao - alt - 12, 12, 6, '#ffc83d'); }   // o cabo do guincho
  guardaT(bx - 70, chao, t, 1, { cabeca: -3, alegre: k > 0.95 });
  return () => {
    texto(cab > 0 ? 'A CABINE SOBE' : 'TORRE DE VIGIA', W / 2, 240, 50, COR.ouro, { maxW: W - 100 });
    texto(`${Math.round(lerp(0, 25, cresce))} METROS`, W / 2, 320, 36, '#ffffff');
  };
}
function tomadaTorreBaixo(t, k) {
  // em corte, debaixo da torre: três sondas furam o chão (uma reta e duas inclinadas); das pontas saem ondas de
  // sonar que varrem o subsolo; lá longe, a onda volta de um verminho, e a tela marca o alvo
  TREMOR = 0;
  ceuT(0.05);
  const sup = TH * 0.3, bx = TW * 0.5;
  soloCorteT(sup, t);
  torreTrelicaT(bx, sup + 2, 300, t, { cabine: 0 });
  const fura = saida(clamp(k / 0.35));
  const sondas = [[0, 1], [-0.75, 0.66], [0.75, 0.66]].map(([dx, dy]) => ({ x: bx + dx * 150 * fura, y: sup + dy * 150 * fura }));
  for (const s of sondas) { seg({ x: bx, y: sup + 4 }, s, 3, '#c9ced9'); R(s.x - 3, s.y - 3, 6, 6, '#ffc83d'); }
  if (fura >= 1) for (const [i, s] of sondas.entries()) for (let r = 0; r < 3; r++) {
    const q = (t * 0.9 + r / 3 + i * 0.2) % 1;
    tx.globalAlpha = 0.6 * (1 - q); tx.strokeStyle = '#3fd0c9'; tx.lineWidth = 2;
    tx.beginPath(); tx.arc(s.x, s.y, 6 + q * 90, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1;
  }
  const acha = k > 0.6, vx = TW * 0.84, vy = TH * 0.86;
  if (acha) {
    vermeT(vx, vy, t, 1, -1, 1.6);
    tx.strokeStyle = Math.floor(t * 5) % 2 ? '#ff4d4d' : '#ffffff'; tx.lineWidth = 2; tx.strokeRect(vx - 22, vy - 14, 40, 28);
  }
  guardaT(bx - 60, sup, t, 1, { cabeca: 3 }, 2.4);
  return () => {
    texto('VIGIA LÁ EMBAIXO', W / 2, 240, 50, COR.agua, { maxW: W - 100 });
    if (acha) texto('ALVO A 300 M', W / 2, 1540, 40, COR.alerta, { maxW: W - 100 });
  };
}
function tomadaTorreCima(t, k) {
  // 1) a cabine contra o céu: o radar de cima gira e o feixe acha um meteoro riscando lá no alto;
  // 2) a câmera sobe e olha de cima: a colônia redonda, a torre na borda e os 4 cones das câmeras girando, 360°
  TREMOR = 0;
  if (k < 0.5) {
    const q = k / 0.5;
    ceuT(0.25); for (let i = 0; i < 30; i++) R(hashT(i, 380) * TW, hashT(i, 381) * TH * 0.5, 1, 1, '#fff4c8');
    const bx = TW * 0.5, cy = TH * 0.66;
    torreTrelicaT(bx, TH + 140, TH + 140 - cy, t, { cabine: 1, cabineY: cy });
    const a = -Math.PI / 2 + Math.sin(t * 1.4) * 0.9;   // o feixe do radar varrendo o céu
    tx.globalAlpha = 0.22; tx.fillStyle = '#4ed37a'; tx.beginPath(); tx.moveTo(bx, cy - 46);
    tx.lineTo(bx + Math.cos(a - 0.12) * 400, cy - 46 + Math.sin(a - 0.12) * 400); tx.lineTo(bx + Math.cos(a + 0.12) * 400, cy - 46 + Math.sin(a + 0.12) * 400); tx.fill(); tx.globalAlpha = 1;
    if (q > 0.45) {   // o meteoro riscando, marcado
      const mx = lerp(TW * 0.9, TW * 0.6, (q - 0.45) / 0.55), my = lerp(TH * 0.08, TH * 0.2, (q - 0.45) / 0.55);
      for (let j = 0; j < 12; j++) { tx.globalAlpha = 1 - j / 12; R(mx + j * 4, my - j * 1.6, 3, 3, '#fff4c8'); } tx.globalAlpha = 1;
      tx.strokeStyle = '#ff4d4d'; tx.lineWidth = 2; tx.strokeRect(mx - 12, my - 12, 24, 24);
    }
    return () => { texto('VIGIA O CÉU', W / 2, 240, 54, COR.ok, { maxW: W - 100 }); if (q > 0.45) texto('METEORO DETECTADO', W / 2, 320, 32, COR.alerta, { maxW: W - 100 }); };
  }
  // de cima: a colônia é um disco de casinhas; a torre fica na borda; os 4 cones giram juntos e cobrem tudo
  R(0, 0, TW, TH, '#a24c30');
  for (let i = 0; i < 70; i++) R(hashT(i, 382) * TW, hashT(i, 383) * TH, 2, 2, '#8f4129');
  const cx = TW * 0.5, cy = TH * 0.5;
  for (let i = 0; i < 26; i++) { const a = hashT(i, 384) * Math.PI * 2, d = 20 + hashT(i, 385) * 80; R(cx + Math.cos(a) * d - 4, cy + Math.sin(a) * d - 4, 8, 8, i % 3 ? '#e4e6f0' : '#e04f5f'); }
  tx.fillStyle = '#3f7bff'; tx.beginPath(); tx.arc(cx, cy, 10, 0, Math.PI * 2); tx.fill();   // o módulo azul
  const tx0 = cx - 92, ty0 = cy - 92, gira = t * 1.2;
  for (let j = 0; j < 4; j++) {
    const a = gira + j * Math.PI / 2;
    tx.globalAlpha = 0.22; tx.fillStyle = j % 2 ? '#ffc83d' : '#8fe6ff'; tx.beginPath(); tx.moveTo(tx0, ty0);
    tx.arc(tx0, ty0, 260, a - 0.55, a + 0.55); tx.closePath(); tx.fill(); tx.globalAlpha = 1;
  }
  R(tx0 - 7, ty0 - 7, 14, 14, '#3a2f63'); R(tx0 - 4, ty0 - 4, 8, 8, '#8fe6ff'); R(tx0 - 1, ty0 - 1, 2, 2, '#e04f5f');
  return () => { texto('TODOS OS LADOS', W / 2, 240, 52, COR.ouro, { maxW: W - 100 }); texto('360°', W / 2, 330, 64, '#ffffff'); };
}
function tomadaTorreTeste(t, k) {
  // fim de tarde, plano aberto: a sirene da cabine toca, os fachos vermelhos giram, os anéis do som se espalham,
  // as janelas acendem e os guardas fazem joinha
  const toca = k > 0.15;
  TREMOR = toca ? 0.15 : 0;
  ceuT(0.35); dunasLonge(t, 0.6, ['#8a4a34', '#6a3a2e']);
  const chao = TH * 0.82, bx = TW * 0.5;
  chaoT(chao, '#8a3e26', '#6e2e1a');
  for (let i = 0; i < 4; i++) { const x = i < 2 ? -14 + i * 56 : TW - 126 + (i - 2) * 60; casinhaT(x, chao + 4 - (i % 2) * 6, 0, t); if (toca) { tx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10 + i); R(x + 38, chao - 38 - (i % 2) * 6, 24, 20, '#fff4a0'); tx.globalAlpha = 1; } }
  const cy = torreTrelicaT(bx, chao, 260, t, { cabine: 1 }), sy = cy - 26;
  if (toca) {
    const a = t * 5;
    for (const s of [0, Math.PI]) {
      const d = Math.cos(a + s); tx.globalAlpha = 0.28 * Math.abs(d); tx.fillStyle = '#ff4d4d';
      tx.beginPath(); tx.moveTo(bx, sy); tx.lineTo(bx + d * 260, sy - 30); tx.lineTo(bx + d * 260, sy + 40); tx.fill(); tx.globalAlpha = 1;
    }
    for (let r = 0; r < 3; r++) { const q = (t * 1.4 + r / 3) % 1; tx.globalAlpha = 0.6 * (1 - q); tx.strokeStyle = '#ffc83d'; tx.lineWidth = 2; tx.beginPath(); tx.arc(bx, sy, 16 + q * 120, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1; }
  }
  const ok = k > 0.6;
  guardaT(bx - 66, chao, t, 1, { i: 250, alegre: ok, maoF: ok ? { x: bx - 52, y: chao - 46 } : null }, 2.6);
  guardaT(bx + 66, chao, t, -1, { i: 251, alegre: ok, susto: !ok && toca, maoF: ok ? { x: bx + 52, y: chao - 46 } : null }, 2.6);
  return () => {
    texto(ok ? 'TESTE APROVADO!' : 'PRIMEIRO TESTE', W / 2, 240, 52, ok ? COR.ok : COR.alerta, { maxW: W - 100 });
    if (toca) texto('UÓÓÓÓÓÓ!', W / 2, 330, 40, '#ffffff', { maxW: W - 100 });
  };
}
// ---------------------------------------------------------------- ep. 16: final da Enfermaria (cenas originais 3 e 4)
function tomadaEnfRemedios(t, k, cena) {
  // a farmácia: a Lia tira os vidrinhos da caixa, a etiquetadora cospe a etiqueta, ela cola e põe na prateleira;
  // a prateleira vai enchendo de cores, da esquerda para a direita, de cima para baixo
  TREMOR = 0;
  R(0, 0, TW, TH, '#e6f2f2'); for (let y = 30; y < TH * 0.7; y += 34) R(0, y, TW, 1, '#d0e2e2');
  const piso = TH * 0.74; R(0, piso, TW, TH - piso, '#3a3442');
  const px = 22, py = 70, pw = 170, linhas = 4, por = 7, cores = ['#e04f5f', '#3fd0c9', '#ffc83d', '#4ed37a', '#9b59b6', '#3a7bd5'];
  R(px - 6, py - 10, pw + 12, linhas * 52 + 14, '#c9ced9');
  const cheios = Math.floor(clamp(k / 0.92) * linhas * por);
  for (let l = 0; l < linhas; l++) {
    const y = py + l * 52 + 36; R(px - 6, y, pw + 12, 5, '#9aa0b5');
    for (let j = 0; j < por; j++) {
      const n = l * por + j; if (n >= cheios) continue;
      const vx = px + 6 + j * 23, cor = cores[(n * 7) % cores.length];
      R(vx, y - 22, 14, 22, '#f4f6fb'); R(vx + 1, y - 14, 12, 13, cor); R(vx + 2, y - 26, 10, 5, '#4a4466');
      R(vx + 1, y - 12, 12, 5, '#ffffff'); R(vx + 3, y - 10, 8, 1, '#6b6f86');   // a etiqueta
    }
  }
  // a etiquetadora na bancada e a fita de etiqueta saindo
  const bk = TH * 0.62; R(150, bk, TW - 150, 10, '#9aa0b5'); R(150, bk + 10, 6, piso - bk - 10, '#6b6f86');
  R(214, bk - 20, 36, 20, '#4a4466'); R(218, bk - 16, 10, 4, '#4ed37a');
  const ciclo = (t * 0.8) % 1; R(206 - ciclo * 14, bk - 9, ciclo * 14, 5, '#ffffff');
  R(160, bk - 18, 40, 18, '#c99a1f'); R(160, bk - 18, 40, 3, '#e0b84a');   // a caixa dos remédios
  const mao = ciclo < 0.5 ? { x: 176, y: bk - 22 } : { x: lerp(176, px + 6 + (cheios % por) * 23 + 7, (ciclo - 0.5) * 2), y: lerp(bk - 22, py + Math.floor(cheios / por) * 52 + 20, (ciclo - 0.5) * 2) };
  ator(FUNDADOR_PAL.lia, { x: 206, chao: piso, dir: -1, maoF: mao, alegre: k > 0.9 }, t, 3);
  R(mao.x - 3, mao.y - 6, 7, 10, '#f4f6fb'); R(mao.x - 2, mao.y - 2, 5, 5, cores[cheios % cores.length]);
  return placaEtapa(k > 0.9 ? 'FARMÁCIA PRONTA!' : 'CADA UM NO SEU LUGAR', cena, t, 200);
}
function tomadaEnfAberta(t, k) {
  // de frente: a fachada branca com a cruz vermelha; as duas portas da câmara de ar se abrem (vapor), a luz de
  // dentro acende, a Lia aparece na porta e chama, e a fila de colonos anda e entra, um por um
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.72, fx = TW * 0.5;
  chaoT(chao);
  R(fx - 100, chao - 150, 200, 150, '#eef0f8'); R(fx - 100, chao - 150, 200, 6, '#ffffff'); R(fx - 104, chao - 156, 208, 8, '#c9ced9');
  R(fx - 15, chao - 140, 30, 10, '#e2263a'); R(fx - 5, chao - 150, 10, 30, '#e2263a');   // a cruz
  const abre = suave(clamp(k / 0.25)), dw = 26;
  R(fx - dw, chao - 70, dw * 2, 70, abre > 0 ? '#fff4c8' : '#2a2140');   // o vão aceso
  R(fx - dw - abre * dw, chao - 70, dw, 70, '#c9ced9'); R(fx + abre * dw, chao - 70, dw, 70, '#c9ced9');   // as folhas correndo
  R(fx - dw - abre * dw + dw - 3, chao - 40, 2, 8, '#6b6f86'); R(fx + abre * dw + 1, chao - 40, 2, 8, '#6b6f86');
  if (abre > 0 && abre < 1) for (let i = 0; i < 10; i++) { const q = (t * 1.5 + i / 10) % 1; tx.globalAlpha = 0.5 * (1 - q); R(fx - 10 + (hashT(i, 340) - 0.5) * 50 * q, chao - 20 - q * 40, 8, 6, '#ffffff'); tx.globalAlpha = 1; }
  R(fx - 104, chao - 90, 26, 18, '#8fe6ff'); R(fx + 78, chao - 90, 26, 18, '#8fe6ff');
  if (abre >= 1) ator(FUNDADOR_PAL.lia, { x: fx + 6, chao: chao - 2, dir: -1, alegre: true, maoF: { x: fx - 10, y: chao - 52 + Math.sin(t * 8) * 4 } }, t, 2.6);
  const N = 5, anda = clamp((k - 0.3) / 0.65) * 3.2;
  for (let i = N - 1; i >= 0; i--) {   // a fila, do mais longe (à esquerda) até a porta; quem chega some lá dentro
    const pos = i - anda; if (pos < -0.4) continue;
    const x = fx - 40 - pos * 30, c = colonoQualquer(260 + i);
    ator(c.pal, { x, chao, dir: 1, anda: Math.floor(anda) !== anda && pos < N ? t * 10 : null, alegre: pos < 1 }, t, 2.6);
  }
  return () => {
    texto(k > 0.22 ? 'ENFERMARIA ABERTA!' : 'PORTAS SELADAS', W / 2, 230, 56, k > 0.22 ? COR.ok : '#ffffff', { maxW: W - 100 });
    if (k > 0.45) texto('PRIMEIRA CONSULTA', W / 2, 310, 32, COR.ouro, { maxW: W - 100 });
  };
}
// ---------------------------------------------------------------- ep. 16: fundação do Abrigo Antirradiação (exclusiva)
// Sem rolo, ímã, aspirador, sacos, estacas, laser, concreto, micro-ondas ou basalto: um robô raspador de lâmina
// descasca a poeira até a rocha, e um enxame de robozinhos imprime a laje em favo de mel.
function tomadaAbrRaspa(t, k) {
  // de lado, ao pé da colina: o robô empurra a lâmina; à frente, a camada fofa de poeira; a lâmina descasca e a
  // poeira enrola num rolo que cresce na frente dela; atrás aparece a rocha cinza rachada. No fim, o monte de poeira
  TREMOR = 0.12;
  ceuT(0.04); dunasLonge(t, 0.46, ['#d18a5c', '#b8603c']);
  tx.fillStyle = '#9e4a2e'; tx.beginPath(); tx.moveTo(TW * 0.4, TH * 0.6); tx.quadraticCurveTo(TW * 0.85, TH * 0.22, TW + 40, TH * 0.6); tx.fill();   // a colina atrás
  const chao = TH * 0.62, lx = lerp(TW - 30, 40, suave(k));
  R(0, chao + 12, TW, TH - chao, '#5a4a52');   // a rocha firme por baixo
  for (let x = lx + 10; x < TW; x += 22) { seg({ x, y: chao + 12 }, { x: x + 6, y: chao + 30 + hashT(x, 350) * 10 }, 1, '#3a3038'); }   // rachaduras da rocha
  R(lx + 10, chao + 12, TW, 2, '#7a6a72');
  R(0, chao, lx, 14, '#c98a5e'); for (let x = 0; x < lx; x += 4) R(x, chao - 1 - Math.abs(Math.sin(x * 0.3)) * 3, 4, 3, '#d9a07a');   // a camada fofa ainda à frente
  const rolo = 6 + k * 16;   // a poeira enrolando na frente da lâmina
  tx.fillStyle = '#c98a5e'; tx.beginPath(); tx.arc(lx - rolo * 0.6, chao + 12 - rolo, rolo, 0, Math.PI * 2); tx.fill();
  for (let j = 0; j < 8; j++) { const a = -t * 6 + j; R(lx - rolo * 0.6 + Math.cos(a) * rolo * 0.7, chao + 12 - rolo + Math.sin(a) * rolo * 0.7, 3, 3, '#a86a44'); }
  R(lx - 4, chao - 22, 8, 36, '#ffc83d'); R(lx - 4, chao - 22, 8, 3, '#fff4a0'); for (let y = chao - 18; y < chao + 12; y += 8) R(lx - 4, y, 8, 2, '#2a2140');   // a lâmina listrada
  seg({ x: lx + 4, y: chao - 6 }, { x: lx + 34, y: chao - 4 }, 4, '#4a4466');
  roboGrandeT(lx + 56, chao + 12, t, 1.1, { dir: -1, olho: '#8fe6ff' });
  for (let i = 0; i < 10; i++) { const q = (t * 1.3 + i / 10) % 1; tx.globalAlpha = 0.4 * (1 - q); R(lx - 10 - q * 30, chao - 10 - q * 40, 8 + q * 10, 6 + q * 6, '#e0b088'); tx.globalAlpha = 1; }
  return placaFund(k > 0.85 ? 'ROCHA FIRME À MOSTRA!' : 'RASPANDO A POEIRA', t, k > 0.85 ? COR.ok : COR.ouro);
}
function tomadaAbrFavo(t, k) {
  // vista de cima: na rocha raspada, uma grade de hexágonos vai sendo impressa pelos robozinhos (bicos que
  // pingam regolito); cada camada nova fica mais clara e alta, até a laje inteira virar um favo de mel
  TREMOR = 0;
  R(0, 0, TW, TH, '#5a4a52');
  for (let i = 0; i < 60; i++) R(hashT(i, 360) * TW, hashT(i, 361) * TH, 3, 2, '#4a3a42');
  const r = 15, dx = r * 1.73, dy = r * 1.5, cols = Math.ceil(TW / dx) + 1, rows = Math.ceil((TH * 0.8) / dy);
  const y0 = TH * 0.14, total = cols * rows, camadas = 3, prog = clamp(k / 0.95) * camadas;
  const hexa = (cx, cy, rr, cor) => { tx.fillStyle = cor; tx.beginPath(); for (let a = 0; a < 6; a++) { const q = Math.PI / 6 + a * Math.PI / 3; tx.lineTo(cx + Math.cos(q) * rr, cy + Math.sin(q) * rr); } tx.closePath(); tx.fill(); };
  const robos = [];
  for (let n = 0; n < total; n++) {
    const j = Math.floor(n / cols), i = n % cols, cx = i * dx + (j % 2 ? dx / 2 : 0), cy = y0 + j * dy;
    const ordem = (n * 37) % total / total;   // cada célula tem a sua vez em cada camada (o enxame espalhado)
    const c = Math.min(camadas, Math.max(0, Math.floor(prog) + (prog % 1 > ordem ? 1 : 0)));
    if (c > 0) {
      hexa(cx + 2, cy + 3, r - 1, '#2a2028');
      hexa(cx, cy, r - 1, ['#8a6a5a', '#a8806a', '#c9a07e'][c - 1]);
      hexa(cx, cy, r - 6, '#5a4a52');   // o oco do favo
    }
    if (Math.abs(prog % 1 - ordem) < 0.025 && prog < camadas) robos.push({ x: cx, y: cy });
  }
  for (const [n, b] of robos.slice(0, 8).entries()) {   // os robozinhos: corpo redondo, patinhas e o bico pingando
    for (let p = 0; p < 4; p++) { const a = p * Math.PI / 2 + Math.PI / 4 + Math.sin(t * 12 + n + p) * 0.2; seg({ x: b.x, y: b.y }, { x: b.x + Math.cos(a) * 11, y: b.y + Math.sin(a) * 11 }, 2, '#2a2140'); }
    R(b.x - 6, b.y - 6, 12, 12, '#e2603b'); R(b.x - 2, b.y - 2, 4, 4, '#8fe6ff');
    if (Math.floor(t * 10 + n) % 2) R(b.x - 1, b.y + 7, 2, 3, '#e0b088');
  }
  return placaFund(k > 0.85 ? 'LAJE DE FAVO PRONTA!' : `CAMADA ${Math.min(camadas, Math.floor(prog) + 1)} DE ${camadas}`, t, k > 0.85 ? COR.ok : COR.ouro);
}
// ---------------------------------------------------------------- ep. 17: o R-03 Espanador turbinado (votação robôs-escova = SIM)
// Pedido do dono: nada de robô novo; o MESMO Espanador do mapa (lib/predios.ts, modelo 'espanador') ganha o turbo:
// escova-rolo giratória, soprador nas costas e sirene. Aqui ele aparece grande (o desenho do mapa em escala).
function espanadorT(x, chao, t, s, o = {}) {
  tx.save(); tx.translate(Math.round(x), Math.round(chao)); tx.scale(s, s);
  PREDIOS.desenharRobo(tx, 'espanador', 0, 0, t, o);
  tx.restore(); tx.globalAlpha = 1;
}
function tomadaEscovaTurbo(t, k) {
  // na oficina: o Espanador de sempre na bancada; o braço da ponte rolante desce e troca a escovinha pela
  // escova-rolo, depois encaixa o soprador nas costas (faíscas); a sirene acende e ele dá uma volta de teste
  TREMOR = 0;
  R(0, 0, TW, TH, '#3a3442'); for (let y = 24; y < TH * 0.7; y += 40) R(0, y, TW, 2, '#33303c');
  for (let x = 12; x < TW; x += 60) { R(x, 30, 30, 22, '#2a2140'); R(x + 3, 33, 24, 16, '#4a4466'); }   // as janelinhas altas
  const piso = TH * 0.76; R(0, piso, TW, TH - piso, '#2a2734'); for (let x = 0; x < TW; x += 18) R(x, piso, 9, 3, '#ffc83d');
  R(0, 70, TW, 8, '#6b6f86');   // o trilho da ponte rolante
  const fase = k < 0.38 ? 0 : k < 0.72 ? 1 : 2, turbo = k >= 0.38, bx = TW * 0.5;
  R(bx - 60, piso - 40, 120, 8, '#9aa0b5'); R(bx - 56, piso - 32, 6, 32, '#6b6f86'); R(bx + 50, piso - 32, 6, 32, '#6b6f86');   // a bancada
  const sx = fase === 2 ? lerp(bx, TW - 40, suave((k - 0.72) / 0.28)) : bx, sch = fase === 2 ? piso : piso - 40;
  if (fase === 2) { tx.globalAlpha = 0.4; R(bx - 60, piso - 40, 120, 8, '#9aa0b5'); tx.globalAlpha = 1; }
  espanadorT(sx, sch, t, 5, { dir: 1, turbo, anda: fase === 2, trabalhando: fase === 2 && k > 0.85 });
  // o guincho: desce com a peça da vez e sobe vazio
  const alvoY = fase === 0 ? sch - 60 : sch - 75, desce = fase === 2 ? 0 : Math.sin(clamp(((k - (fase ? 0.38 : 0)) / 0.34)) * Math.PI);
  const gx = fase === 0 ? bx + 42 : bx - 26, gy = lerp(80, alvoY, desce);
  R(gx - 8, 70, 16, 10, '#ffc83d'); R(gx - 1, 80, 2, gy - 80, '#2a2140');
  if (fase < 2 && desce < 0.95) {   // a peça pendurada: escova-rolo (fase 0) ou soprador (fase 1)
    if (fase === 0) { R(gx - 7, gy, 14, 34, '#3fd0c9'); for (let j = 0; j < 4; j++) R(gx - 7, gy + ((j * 9 + Math.floor(t * 8)) % 34), 14, 3, '#ffc83d'); }
    else { R(gx - 8, gy, 16, 36, '#6b6f86'); R(gx - 8, gy, 16, 4, '#9aa0b5'); R(gx - 3, gy + 34, 6, 6, '#2a2140'); }
  }
  if (fase < 2 && desce > 0.8) for (let j = 0; j < 6; j++) {   // faíscas do encaixe
    const a = hashT(j + Math.floor(t * 12) * 7, 400) * Math.PI * 2, d = 6 + hashT(j, 401) * 16;
    R(gx + Math.cos(a) * d, alvoY + 30 + Math.sin(a) * d, 2, 2, j % 2 ? '#ffffff' : '#ffe58a');
  }
  ator(FUNDADOR_PAL.lia, { x: 40, chao: piso, dir: 1, maoF: { x: 58, y: piso - 46 }, alegre: fase === 2 }, t, 3);
  R(54, piso - 54, 12, 9, '#1b1530'); R(56, piso - 52, 8, 5, turbo ? '#4ed37a' : '#8fe6ff');   // o tablet
  return () => {
    texto('R-03 ESPANADOR', W / 2, 220, 48, '#ffffff', { maxW: W - 100 });
    texto(fase === 0 ? '+ ESCOVA-ROLO' : fase === 1 ? '+ SOPRADOR' : 'MODO TURBO!', W / 2, 300, fase === 2 ? 64 : 44, fase === 2 ? COR.ouro : COR.agua, { maxW: W - 100 });
  };
}
function tomadaEscovaLimpa(t, k) {
  // de manhã, na Fazenda Solar: uma fileira comprida de painéis cobertos de poeira; o Espanador turbo corre ao
  // longo dela, a escova-rolo varre a placa e o soprador joga a poeira para trás numa nuvem; atrás dele, as
  // células voltam a brilhar uma por uma e o medidor de energia sobe
  TREMOR = 0;
  ceuT(0, 0); dunasLonge(t, 0.4, ['#d18a5c', '#b8603c']);
  R(TW * 0.15, 46, 16, 16, '#fff4c2'); tx.globalAlpha = 0.35; R(TW * 0.15 - 8, 38, 32, 32, '#fff4c2'); tx.globalAlpha = 1;
  const chao = TH * 0.66; R(0, chao, TW, TH - chao, '#a24c30');
  const n = 6, larg = 52, x0 = 8, topo = chao - 88, ex = lerp(-20, x0 + n * larg + 20, suave(clamp(k / 0.9)));
  for (let i = 0; i < n; i++) {   // os painéis inclinados, de lado: placa azul, poeira por cima até o robô passar
    const px = x0 + i * larg, limpo = clamp((ex - px) / larg);
    R(px + 24, topo + 40, 4, chao - topo - 40, '#6b6f86');
    tx.fillStyle = '#9aa0b5'; tx.beginPath(); tx.moveTo(px - 2, topo + 46); tx.lineTo(px + 50, topo + 12); tx.lineTo(px + 52, topo + 18); tx.lineTo(px, topo + 52); tx.fill();
    tx.fillStyle = '#1d2f78'; tx.beginPath(); tx.moveTo(px, topo + 44); tx.lineTo(px + 48, topo + 13); tx.lineTo(px + 50, topo + 17); tx.lineTo(px + 2, topo + 48); tx.fill();
    for (let c = 1; c < 6; c++) { const q = c / 6; R(px + q * 48, topo + 44 - q * 31, 1, 4, '#4766c8'); }
    const sujo = 1 - limpo;   // a poeira some da esquerda para a direita, junto com a escova
    for (let c = 0; c < 12; c++) { const q = c / 12; if (q < limpo) continue; tx.globalAlpha = 0.85 * sujo + 0.15; R(px + q * 48, topo + 41 - q * 31, 5, 5, '#c98a5e'); }
    tx.globalAlpha = 1;
    if (limpo >= 1) { const q = (t * 1.2 + i * 0.3) % 1; tx.globalAlpha = Math.sin(q * Math.PI) * 0.9; R(px + q * 46, topo + 42 - q * 30, 3, 3, '#ffffff'); tx.globalAlpha = 1; }
  }
  if (ex > -10 && ex < TW + 10) {   // o Espanador turbo na trilha atrás da fileira, com a nuvem para trás
    for (let j = 0; j < 14; j++) {
      const q = (t * 1.6 + j / 14) % 1; tx.globalAlpha = 0.45 * (1 - q);
      R(ex - 20 - q * 60 + hashT(j, 402) * 10, topo + 10 - q * 40 + hashT(j, 403) * 30, 6 + q * 12, 5 + q * 10, '#e0b088');
    }
    tx.globalAlpha = 1;
    espanadorT(ex, chao, t, 4.2, { dir: 1, turbo: true, anda: true, trabalhando: true });
  }
  const carga = clamp(k / 0.9);
  return () => {
    medidorEnergia(lerp(55, 100, carga));
    texto(k > 0.9 ? 'TUDO BRILHANDO!' : 'ESPANADOR TURBO', W / 2, 420, 56, k > 0.9 ? COR.ok : COR.ouro, { maxW: W - 100 });
    texto('TODA MANHÃ · 06:00', W / 2, 500, 30, '#ffffff', { maxW: W - 100 });
  };
}
function tomadaEscovaPromete(t, k) {
  // no canteiro do Abrigo: a laje em favo pronta; o Espanador passa ao fundo indo para os painéis (um ajudante a
  // menos), e o Vega, na frente da obra, bate no peito e faz joinha: hoje termina
  TREMOR = 0;
  ceuT(0.05); dunasLonge(t, 0.46, ['#d18a5c', '#b8603c']);
  tx.fillStyle = '#9e4a2e'; tx.beginPath(); tx.moveTo(TW * 0.3, TH * 0.6); tx.quadraticCurveTo(TW * 0.8, TH * 0.24, TW + 40, TH * 0.6); tx.fill();
  const chao = TH * 0.7; chaoT(chao);
  R(TW * 0.4, chao - 8, 150, 8, '#a8806a'); for (let x = TW * 0.4 + 4; x < TW * 0.4 + 146; x += 14) R(x, chao - 7, 8, 4, '#5a4a52');   // a laje de favo
  espanadorT(lerp(TW + 30, -30, k), chao - 70, t, 1.6, { dir: -1, turbo: true, anda: true });
  for (let i = 0; i < 2; i++) roboGrandeT(TW * 0.55 + i * 60, chao, t, 1, { dir: i ? -1 : 1, olho: '#8fe6ff', caixa: true });
  const joinha = k > 0.45;
  ator(FUNDADOR_PAL.vega, { x: TW * 0.3, chao, dir: 1, alegre: joinha, maoF: joinha ? { x: TW * 0.3 + 14, y: chao - 56 + Math.sin(t * 6) * 2 } : { x: TW * 0.3 + 6, y: chao - 40 } }, t, 3);
  return () => {
    texto('UM AJUDANTE A MENOS', W / 2, 220, 40, '#ffffff', { maxW: W - 100 });
    if (joinha) texto('TERMINA HOJE!', W / 2, 300, 64, COR.ok, { maxW: W - 100 });
  };
}
// ---------------------------------------------------------------- ep. 17: Abrigo Antirradiação, 15 → 100% (exclusivas)
// Etapas: sacos de regolito em fiadas desencontradas (de lado, ensacadeira de funil — diferente do saco comprido
// em círculo da Cantina) → balão-fôrma inflando → regolito por esteira e o balão murchando → entrada em zigue-zague
// (de cima, com os raios batendo) → dosímetro da Lia (fora × dentro) → simulado com a sirene da torre de vigia.
function cupulaAbrT(cx, chao, r, t, o = {}) {   // a cúpula de regolito pronta, de lado, com a entrada baixa em curva
  tx.fillStyle = '#7a3e28'; tx.beginPath(); tx.ellipse(cx + 4, chao, r + 2, r * 0.82, 0, Math.PI, 0); tx.fill();
  tx.fillStyle = '#b8603c'; tx.beginPath(); tx.ellipse(cx, chao, r, r * 0.8, 0, Math.PI, 0); tx.fill();
  for (let i = 0; i < 40; i++) { const a = Math.PI + hashT(i, 410) * Math.PI, d = hashT(i, 411) * 0.92; R(cx + Math.cos(a) * r * d, chao + Math.sin(a) * r * 0.8 * d, 3, 2, '#9e4a2e'); }
  const ex = cx + (o.lado || 1) * r * 0.7;   // o túnel da entrada saindo da cúpula
  R(ex - 18, chao - 26, 36, 26, '#a85a38'); R(ex - 18, chao - 26, 36, 3, '#c97a50');
  R(ex + (o.lado || 1) * 8 - 8, chao - 18, 16, 18, o.aceso ? '#fff4c8' : '#2a2140');
  return { porta: { x: ex + (o.lado || 1) * 8, y: chao } };
}
function tomadaAbrSacos(t, k, cena) {
  // v2 (dono, ep. 17: "muito rápido, mal dá pra entender, quero mais detalhes"): de lado, ao pé da colina.
  // 1) na ensacadeira, um colono segura a boca do saco, o regolito escorre, ele amarra o nó; 2) a aranha leva o
  // saco até a parede e sobe; 3) em cima da parede, outro colono soca cada fiada com o pilão (poeira a cada
  // batida); 4) a parede sobe em fiadas desencontradas, o contador de sacos corre; 5) no fim, a régua: 1 METRO
  TREMOR = 0.04;
  ceuT(0.04); dunasLonge(t, 0.44, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.72; chaoT(chao);
  R(0, chao - 4, TW, 4, '#a8806a');   // a laje de favo por baixo
  for (let i = 0; i < 6; i++) R(i * 46 + 8, chao - 4, 2, 4, '#8a6a58');
  // o monte de regolito peneirado ao lado da ensacadeira
  tx.fillStyle = '#b8603c'; tx.beginPath(); tx.ellipse(8, chao - 2, 26, 20, 0, Math.PI, 0); tx.fill();
  for (let i = 0; i < 10; i++) R(hashT(i, 430) * 40 - 12, chao - 4 - hashT(i, 431) * 14, 3, 2, '#9e4a2e');
  // a ensacadeira: torre, funil amarelo, a boca com a comporta
  const fx = 34; R(fx - 4, chao - 120, 4, 120, '#6b6f86'); R(fx + 24, chao - 120, 4, 120, '#6b6f86');
  for (let y = chao - 110; y < chao - 10; y += 22) { seg({ x: fx - 2, y }, { x: fx + 26, y: y + 18 }, 2, '#565a72'); }
  tx.fillStyle = '#ffc83d'; tx.beginPath(); tx.moveTo(fx - 14, chao - 150); tx.lineTo(fx + 38, chao - 150); tx.lineTo(fx + 18, chao - 112); tx.lineTo(fx + 6, chao - 112); tx.fill();
  R(fx - 14, chao - 154, 52, 5, '#c99a1f'); R(fx + 4, chao - 113, 16, 4, '#4a4466');
  for (let i = 0; i < 8; i++) R(fx - 10 + i * 6, chao - 158 - Math.abs(Math.sin(t * 3 + i)) * 4, 5, 5, '#c97a50');
  // o ciclo de um saco: enche (0–0,35), amarra (0,35–0,5), a aranha leva (0,5–1)
  const ciclo = (t * 0.32) % 1, enche = clamp(ciclo / 0.35), amarra = clamp((ciclo - 0.35) / 0.15);
  if (ciclo < 0.35) for (let j = 0; j < 6; j++) R(fx + 10 + hashT(j + Math.floor(t * 9), 412) * 4, chao - 108 + ((t * 120 + j * 8) % 22), 2, 3, '#c97a50');
  const saco = (x, y, w, h, cor = '#e8dcc0') => { R(x, y, w, h, cor); R(x, y, w, 2, '#fff8e6'); R(x + 2, y + h - 2, w - 4, 2, '#bfb092'); R(x + w / 2 - 1, y, 2, 3, '#9a8a6a'); };
  const sy = chao - 86 + (1 - enche) * 10, sh0 = 8 + enche * 12;
  if (ciclo < 0.5) {
    saco(fx + 2, sy, 22, sh0);
    if (ciclo >= 0.35) { R(fx + 9, sy - 3, 8, 3, '#9a8a6a'); if (amarra > 0.5) R(fx + 11, sy - 6, 4, 3, '#7a6a4a'); }   // o nó
  }
  // o colono da ensacadeira: segura a boca do saco; depois dá o nó (as mãos se cruzam)
  const cA = colonoQualquer(300), mx = fx + 13, my = ciclo < 0.5 ? sy + 1 : chao - 70;
  const torce = ciclo >= 0.35 && ciclo < 0.5 ? Math.sin(t * 22) * 3 : 0;
  ator(cA.pal, { x: fx + 50, chao, dir: -1, agacha: 0.25, maoF: { x: mx + 4 + torce, y: my }, maoT: { x: mx + 10 - torce, y: my + 2 } }, t, 2.4);
  // a parede (à direita): fiadas desencontradas; a espessura (a largura vista de lado) é a de 1 metro
  const px0 = 130, pw = 120, sw = 24, sh = 14, fiadas = 9, POR = 6, feitos = Math.floor(clamp(k / 0.8) * fiadas * POR);
  for (let f = 0; f < fiadas; f++) for (let j = 0; j < POR; j++) {
    if (f * POR + j >= feitos) continue;
    let x = px0 + j * sw - (f % 2 ? sw / 2 : 0), w = sw;
    if (x < px0) { w -= px0 - x; x = px0; }
    if (x + w > px0 + pw) w = px0 + pw - x;
    if (w <= 4) continue;
    saco(x + 1, chao - 4 - (f + 1) * sh, w - 2, sh - 1, f % 2 ? '#e0d2b2' : '#e8dcc0');
  }
  const fiadaAtual = Math.floor(feitos / POR), topoParede = chao - 4 - fiadaAtual * sh;
  // a aranha: do pé da ensacadeira até a parede e parede acima, com o saco nas costas
  const vai = ciclo >= 0.5 ? suave((ciclo - 0.5) / 0.5) : 0;
  const ax = lerp(fx + 14, px0 + ((feitos % POR) + 0.5) * sw, clamp(vai / 0.6)), ay = lerp(chao - 60, topoParede - 56, clamp((vai - 0.6) / 0.4));
  aranhaT(ax, ay, t, ciclo >= 0.5 && vai < 1, null);
  if (ciclo >= 0.5) saco(ax - 11, ay - 18, 22, 14);
  roboGrandeT(px0 - 18, chao - 4, t, 0.9, { dir: 1, olho: '#8fe6ff' });
  // o colono do pilão, em pé em cima da fiada: ergue e desce o socador; cada batida levanta poeira
  if (k < 0.84) {
    const cB = colonoQualquer(301), bx = px0 + pw - 26, fase = (t * 1.6) % 1, sobe = fase < 0.6 ? suave(fase / 0.6) : 1 - suave((fase - 0.6) / 0.15);
    const mao = { x: bx + 12, y: topoParede - 34 - sobe * 16 };
    ator(cB.pal, { x: bx, chao: topoParede, dir: 1, agacha: 0.2, maoF: mao, maoT: { x: mao.x - 3, y: mao.y + 4 } }, t, 2.2);
    seg({ x: mao.x, y: mao.y - 4 }, { x: mao.x, y: mao.y + 26 }, 2, '#6b6f86'); R(mao.x - 5, mao.y + 24, 10, 6, '#4a4466');
    if (fase > 0.72 && fase < 0.95) { const q = (fase - 0.72) / 0.23; tx.globalAlpha = 1 - q; for (let i = 0; i < 6; i++) R(mao.x - 12 + i * 5, topoParede - 3 - q * 10 - (i % 2) * 3, 3, 3, '#d9a07a'); tx.globalAlpha = 1; }
  }
  if (k > 0.84) {   // a régua atravessando a parede, de ponta a ponta: 1 m
    const y = chao - 4 - fiadas * sh - 16, q = suave(clamp((k - 0.84) / 0.08));
    R(px0, y, pw * q, 3, '#ffffff'); R(px0, y - 6, 3, 15, '#ffffff');
    if (q >= 1) { R(px0 + pw - 3, y - 6, 3, 15, '#ffffff'); for (let i = 1; i < 10; i++) R(px0 + (pw * i) / 10, y - 3, 1, 6, '#ffffff'); }
  }
  const sacos = Math.round(lerp(40, 600, clamp(k / 0.8)));
  return k > 0.9 ? () => { texto('1 METRO DE REGOLITO', W / 2, 240, 46, COR.ok, { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 360, 110, COR.ouro); }
    : () => { texto('SACO POR SACO', W / 2, 240, 40, '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 360, 110, COR.ouro); texto(`${sacos} SACOS`, W / 2, 440, 34, '#ffe9c8'); };
}
function tomadaAbrBalao(t, k, cena) {
  // v2: dentro do anel de sacos (agora com as paredes inteiras dos dois lados), o compressor liga, o manômetro
  // sobe; o balão branco cresce balançando e dois colonos seguram as cordas para ele assentar reto; no fim fica
  // liso e firme: a fôrma do teto
  TREMOR = 0;
  ceuT(0.04); dunasLonge(t, 0.46, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.72; chaoT(chao);
  const cx = TW * 0.5, enche = suave(clamp(k / 0.75)), r = lerp(16, 96, enche), bal = Math.sin(t * 4) * (1 - enche) * 7;
  // as paredes de sacos dos dois lados (o anel visto de lado)
  for (const lado of [-1, 1]) for (let f = 0; f < 4; f++) for (let j = 0; j < 2; j++) {
    const x = cx + lado * 104 - 14 + j * 14 - (f % 2 ? 7 : 0);
    R(x, chao - 4 - (f + 1) * 12, 13, 11, f % 2 ? '#e0d2b2' : '#e8dcc0'); R(x, chao - 4 - (f + 1) * 12, 13, 2, '#fff8e6');
  }
  tx.fillStyle = '#c9ced9'; tx.beginPath(); tx.ellipse(cx + 3, chao, r + bal, r * 0.85 - bal, 0, Math.PI, 0); tx.fill();
  tx.fillStyle = '#f4f6fb'; tx.beginPath(); tx.ellipse(cx, chao, r + bal, r * 0.85 - bal, 0, Math.PI, 0); tx.fill();
  for (let i = 1; i < 5; i++) { tx.strokeStyle = '#d8dce8'; tx.lineWidth = 1; tx.beginPath(); tx.ellipse(cx, chao, (r + bal) * i / 5, r * 0.85 - bal, 0, Math.PI, 0); tx.stroke(); }
  if (enche > 0.15) R(cx - r * 0.4, chao - r * 0.7, r * 0.2, 4, '#ffffff');
  if (enche < 0.3) for (let i = 0; i < 6; i++) R(cx - r + i * (r / 3), chao - 3 - (i % 2) * 3, r / 3, 3, '#e4e8f2');   // o pano ainda dobrado no chão
  // as cordas e os dois colonos segurando (puxam quando o balão balança)
  const topo = { x: cx, y: chao - (r * 0.85 - bal) };
  [-1, 1].forEach((lado, i) => {
    const c = colonoQualquer(310 + i), x = cx + lado * 70 - lado * 8 * Math.abs(Math.sin(t * 4)) * (1 - enche);
    const mao = { x: x - lado * 8, y: chao - 34 };
    const presa = { x: cx + lado * r * 0.55, y: chao - r * 0.85 * 0.8 };
    if (enche > 0.1) { seg(presa, mao, 1, '#f0e6c8'); seg(topo, presa, 1, '#f0e6c8'); }
    ator(c.pal, { x, chao, dir: -lado, agacha: 0.35, maoF: mao, maoT: { x: mao.x + lado * 3, y: mao.y + 3 } }, t, 2.2);
  });
  // o compressor e a mangueira até a boca do balão, com o ar correndo
  roboGrandeT(22, chao, t, 0.85, { dir: 1, olho: '#8fe6ff' });
  for (let i = 0; i < 12; i++) { const q = i / 12; R(lerp(36, cx - r * 0.6, q), chao - 6 - Math.sin(q * Math.PI) * 12, 3, 3, '#2a2140'); }
  if (enche < 1) for (let j = 0; j < 4; j++) { const q = (t * 2 + j / 4) % 1; tx.globalAlpha = 1 - q; R(lerp(36, cx - r * 0.6, q), chao - 8 - Math.sin(q * Math.PI) * 12, 3, 3, '#8fe6ff'); tx.globalAlpha = 1; }
  // o manômetro no compressor: o ponteiro sobe até o verde
  const gx = 30, gy = chao - 92, ang = Math.PI * (1.1 + 0.8 * enche);
  tx.fillStyle = '#1b1530'; tx.beginPath(); tx.arc(gx, gy, 13, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#eef0f8'; tx.beginPath(); tx.arc(gx, gy, 11, 0, Math.PI * 2); tx.fill();
  R(gx + 4, gy - 9, 5, 3, '#4ed37a');
  seg({ x: gx, y: gy }, { x: gx + Math.cos(ang) * 9, y: gy + Math.sin(ang) * 9 }, 2, '#e04f5f');
  const pressao = (enche * 0.3).toFixed(2).replace('.', ',');
  return k > 0.78 ? () => { texto('A FÔRMA DO TETO', W / 2, 240, 50, COR.ok, { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 360, 110, COR.ouro); }
    : () => { texto('ENCHENDO O BALÃO', W / 2, 240, 40, '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 360, 110, COR.ouro); texto(`AR: ${pressao} bar`, W / 2, 440, 34, '#8fe6ff'); };
}
function tomadaAbrCupula(t, k, cena) {
  // v2: 1) a esteira leva o regolito até o topo e derrama; dois colonos com rodo espalham a casca de baixo para
  // cima (a régua da espessura cresce); 2) em corte: um colono gira a válvula e o balão murcha lá dentro;
  // 3) a casca fica de pé sozinha e o colono entra e bate na parede, firme
  TREMOR = k < 0.5 ? 0.04 : 0;
  ceuT(0.04); dunasLonge(t, 0.46, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.72; chaoT(chao);
  const cx = TW * 0.5, r = 96, cobre = clamp(k / 0.48), murcha = clamp((k - 0.55) / 0.25);
  if (k < 0.52) {
    tx.fillStyle = '#f4f6fb'; tx.beginPath(); tx.ellipse(cx, chao, r, r * 0.85, 0, Math.PI, 0); tx.fill();
    tx.save(); tx.beginPath(); tx.rect(0, chao - r * 0.85 * cobre - 8, TW, r + 8); tx.clip();
    tx.fillStyle = '#b8603c'; tx.beginPath(); tx.ellipse(cx, chao, r + 6, r * 0.85 + 6, 0, Math.PI, 0); tx.fill();
    for (let i = 0; i < 50; i++) { const a = Math.PI + hashT(i, 413) * Math.PI; R(cx + Math.cos(a) * (r + 2), chao + Math.sin(a) * (r * 0.85 + 2), 4, 3, '#9e4a2e'); }
    tx.restore();
    const borda = chao - r * 0.85 * cobre;   // a linha onde a casca está chegando
    for (let i = 0; i < 8; i++) { const a = Math.PI + (i + 0.5) / 8 * Math.PI, y = chao + Math.sin(a) * (r * 0.85 + 6); if (Math.abs(y - borda) < 8) R(cx + Math.cos(a) * (r + 6) - 2, y - 2, 4, 4, '#d58a5c'); }
    // a esteira: da direita até o topo; os grãos sobem e rolam pela casca
    const ax = TW - 6, ay = chao - 4, bx = cx + 20, by = chao - r * 0.85 - 18;
    seg({ x: ax, y: ay }, { x: bx, y: by }, 6, '#4a4466');
    for (let i = 0; i < 6; i++) seg({ x: lerp(ax, bx, i / 6), y: lerp(ay, by, i / 6) }, { x: lerp(ax, bx, i / 6), y: chao }, 2, '#565a72');
    for (let j = 0; j < 9; j++) { const q = (t * 0.7 + j / 9) % 1; R(lerp(ax, bx, q) - 2, lerp(ay, by, q) - 6, 4, 4, '#c97a50'); }
    for (let j = 0; j < 6; j++) { const q = (t * 1.1 + j / 6) % 1, a = -Math.PI / 2 - (j % 2 ? 1 : -1) * q * 1.3; R(cx + Math.cos(a) * (r + 8), chao + Math.sin(a) * (r * 0.85 + 8), 3, 3, '#c97a50'); }
    roboGrandeT(TW - 30, chao, t, 0.9, { dir: -1, olho: '#8fe6ff', caixa: true });
    // os dois colonos do rodo, na encosta da esquerda, puxando o regolito para cima
    [0, 1].forEach((i) => {
      const c = colonoQualquer(320 + i), x = cx - r - 14 + i * 26, puxa = Math.sin(t * 3 + i * 1.7);
      const mao = { x: x + 14 + puxa * 4, y: chao - 30 - i * 6 };
      ator(c.pal, { x, chao, dir: 1, agacha: 0.3, maoF: mao, maoT: { x: mao.x - 4, y: mao.y + 3 } }, t, 2.2);
      const ponta = { x: mao.x + 16, y: mao.y - 6 }; seg(mao, ponta, 2, '#6b6f86'); R(ponta.x - 1, ponta.y - 5, 3, 10, '#4a4466');
    });
  } else {   // em corte: a casca grossa; o balão murcha lá dentro; o ar sai pela válvula
    tx.fillStyle = '#b8603c'; tx.beginPath(); tx.ellipse(cx, chao, r + 6, r * 0.85 + 6, 0, Math.PI, 0); tx.fill();
    tx.fillStyle = '#2a2140'; tx.beginPath(); tx.ellipse(cx, chao, r - 10, r * 0.85 - 10, 0, Math.PI, 0); tx.fill();
    for (let i = 0; i < 30; i++) { const a = Math.PI + hashT(i, 432) * Math.PI; R(cx + Math.cos(a) * (r - 2), chao + Math.sin(a) * (r * 0.85 - 2), 3, 3, '#9e4a2e'); }
    const rr = (r - 12) * (1 - murcha * 0.85), amassa = murcha * (1 - murcha) * 14 * Math.sin(t * 7);
    tx.fillStyle = '#f4f6fb'; tx.beginPath(); tx.ellipse(cx, chao, rr + amassa, Math.max(4, (r * 0.85 - 12) * (1 - murcha * 0.92)), 0, Math.PI, 0); tx.fill();
    for (let i = 0; i < 3; i++) R(cx - rr * 0.6 + i * rr * 0.5, chao - 6 - (1 - murcha) * 20 + (i % 2) * 4, rr * 0.3, 2, '#d8dce8');   // as dobras
    R(cx + r - 4, chao - 12, 14, 6, '#6b6f86');   // a válvula, do lado de fora
    if (murcha > 0 && murcha < 1) for (let j = 0; j < 6; j++) { const q = (t * 2.2 + j / 6) % 1; tx.globalAlpha = 1 - q; R(cx + r + 12 + q * 34, chao - 12 - q * 10 + (j % 2) * 3, 4, 3, '#ffffff'); tx.globalAlpha = 1; }
    // o colono da válvula: gira o volante; depois entra pela porta e bate na parede de dentro, firme
    const cV = colonoQualquer(322);
    if (murcha < 1) {
      const gira = t * 5, vx = cx + r + 26;
      ator(cV.pal, { x: vx, chao, dir: -1, maoF: { x: vx - 12 + Math.cos(gira) * 4, y: chao - 20 + Math.sin(gira) * 4 }, maoT: { x: vx - 12 - Math.cos(gira) * 4, y: chao - 20 - Math.sin(gira) * 4 } }, t, 2.2);
      tx.strokeStyle = '#ffc83d'; tx.lineWidth = 2; tx.beginPath(); tx.arc(cx + r + 14, chao - 20, 6, 0, Math.PI * 2); tx.stroke();
    } else {
      const q = clamp((k - 0.8) / 0.12), x = lerp(cx + 20, cx - r + 40, suave(q)), bate = q >= 1 && (t * 2.5) % 1 < 0.3;
      ator(cV.pal, { x, chao, dir: -1, anda: q < 1 ? t * 10 : null, alegre: q >= 1, maoF: q >= 1 ? { x: x - 14 + (bate ? -3 : 0), y: chao - 44 } : null }, t, 2.2);
      if (bate) for (let i = 0; i < 3; i++) R(x - 20 - i * 3, chao - 50 + i * 5, 2, 2, '#ffffff');
    }
    for (let i = 0; i < 6; i++) R(cx - 40 + i * 16, chao - r * 0.85 + 2 + Math.abs(i - 2.5) * 6, 2, 4, '#7a3e28');
  }
  const pronta = murcha >= 1;
  return pronta ? () => { texto('DE PÉ, SOZINHA!', W / 2, 240, 56, COR.ok, { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 360, 110, COR.ouro); }
    : placaEtapa(k < 0.52 ? 'COBRINDO DE REGOLITO' : 'O BALÃO MURCHA...', cena, t, 240);
}
function tomadaAbrZigue(t, k, cena) {
  // v2, de cima: 1) as aranhas levantam o corredor em zigue-zague, saco por saco; 2) a COMPARAÇÃO: como seria com
  // uma porta reta — o raio entra direto até o meio, o centro fica vermelho e os colonos se assustam; 3) com o
  // zigue-zague, os raios batem na 1ª curva e param, e lá dentro tudo fica verde e tranquilo
  TREMOR = 0;
  R(0, 0, TW, TH, '#a24c30'); for (let i = 0; i < 60; i++) R(hashT(i, 414) * TW, hashT(i, 415) * TH, 2, 2, '#8f4129');
  const cx = TW * 0.5, cy = TH * 0.36, r = 62;
  tx.fillStyle = '#7a3e28'; tx.beginPath(); tx.arc(cx, cy, r + 8, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#2a2140'; tx.beginPath(); tx.arc(cx, cy, r - 6, 0, Math.PI * 2); tx.fill();
  tx.fillStyle = '#b8603c'; tx.beginPath(); tx.arc(cx, cy, r + 8, 0, Math.PI * 2); tx.arc(cx, cy, r - 6, 0, Math.PI * 2, true); tx.fill();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; R(cx + Math.cos(a) * (r + 1) - 1, cy + Math.sin(a) * (r + 1) - 1, 3, 3, '#9e4a2e'); }
  const fase = k < 0.4 ? 'obra' : k < 0.66 ? 'reta' : 'zigue';
  const corredor = (pts, feito) => {   // cada trecho cresce em sacos atrás da aranha
    for (let s = 0; s < pts.length - 1; s++) {
      const q = clamp(feito - s); if (q <= 0) continue;
      const a = pts[s], b = pts[s + 1], n = 9, ate = Math.floor(q * n);
      for (let i = 0; i <= ate; i++) { const p = { x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n) }; R(p.x - 15, p.y - 15, 30, 30, '#b8603c'); }
      for (let i = 0; i <= ate; i++) { const p = { x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n) }; R(p.x - 6, p.y - 6, 12, 12, '#2a2140'); }
      if (q < 1) { const p = { x: lerp(a.x, b.x, ate / n), y: lerp(a.y, b.y, ate / n) }; aranhaT(p.x + 22, p.y - 24, t, true, null); R(p.x + 12, p.y - 46, 18, 10, '#e8dcc0'); }
    }
  };
  let alerta = false;
  if (fase === 'reta') {   // o corredor reto: o raio vem de baixo e entra direto até o meio
    const pts = [{ x: cx, y: cy + r }, { x: cx, y: cy + r + 140 }];
    corredor(pts, 1);
    alerta = k > 0.44;
    for (let j = 0; j < 4; j++) {
      const q = (t * 1.1 + j / 4) % 1, p = { x: cx, y: lerp(TH + 10, cy, q) };
      for (let m = 0; m < 5; m++) R(p.x - 1, p.y + m * 7, 3, 5, '#ffe14d');
    }
    if (alerta) { tx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 12); tx.fillStyle = '#e04f5f'; tx.beginPath(); tx.arc(cx, cy, r - 8, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  } else {
    const pts = [{ x: cx, y: cy + r }, { x: cx + 44, y: cy + r + 40 }, { x: cx - 44, y: cy + r + 92 }, { x: cx, y: cy + r + 134 }];
    corredor(pts, fase === 'obra' ? clamp(k / 0.38) * 3 : 3);
    if (fase === 'zigue') for (let j = 0; j < 7; j++) {   // os raios retos batem na 1ª curva e param ali
      const q = (t * 0.8 + j / 7) % 1, de = { x: cx + (j - 3) * 14, y: TH + 10 }, ate = { x: cx + (j - 3) * 14 + 28, y: cy + r + 112 + (j % 3) * 8 };
      const p = { x: lerp(de.x, ate.x, q), y: lerp(de.y, ate.y, q) };
      for (let m = 0; m < 4; m++) R(p.x - m * 2, p.y + m * 7, 2, 5, '#ffe14d');
      if (q > 0.88) for (let m = 0; m < 5; m++) R(ate.x + (m - 2) * 3, ate.y - 2 - (m % 2) * 3, 2, 2, '#ffffff');
    }
  }
  const cor = alerta ? '#e04f5f' : '#4ed37a';
  tx.globalAlpha = 0.6 + 0.4 * Math.sin(t * (alerta ? 12 : 2)); tx.fillStyle = cor; tx.beginPath(); tx.arc(cx, cy - 8, 11, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {   // os colonos lá dentro, vistos de cima (pulam de susto no alerta)
    const pula = alerta ? Math.abs(Math.sin(t * 9 + i)) * 4 : 0;
    R(cx - 18 + i * 14, cy + 14 - pula, 7, 7, '#eef0f8'); R(cx - 17 + i * 14, cy + 15 - pula, 5, 5, ['#e0ac7e', '#c48a5e', '#8a5a3c'][i]);
  }
  return fase === 'obra' ? placaEtapa('ENTRADA EM ZIGUE-ZAGUE', cena, t, 200)
    : fase === 'reta' ? () => { texto('SE A PORTA FOSSE RETA...', W / 2, 200, 40, COR.alerta, { maxW: W - 100 }); if (alerta) texto('A RADIAÇÃO ENTRAVA!', W / 2, 280, 44, '#ffffff', { maxW: W - 100 }); }
    : () => { texto('COM ZIGUE-ZAGUE:', W / 2, 200, 40, COR.ok, { maxW: W - 100 }); texto('BATE NA CURVA E PARA', W / 2, 270, 36, '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 370, 90, COR.ouro); };
}
function tomadaAbrDescanso(t, k) {
  // fim do dia, o Abrigo pronto à direita com a porta acesa: dois colonos sentados nos sacos que sobraram, de
  // caneca na mão; um deitado no chão, dormindo (Zzz); as estrelas vão aparecendo.
  // Nada de obra nova hoje: o Laboratório fica para amanhã (dono, ep. 17)
  TREMOR = 0;
  ceuT(lerp(0.35, 0.7, k)); dunasLonge(t, 0.44, ['#7a4434', '#5e3428']);
  for (let i = 0; i < 50; i++) if (hashT(i, 440) < 0.3 + k) { tx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i); R(hashT(i, 441) * TW, 90 + hashT(i, 442) * TH * 0.22, 1, 1, '#ffffff'); tx.globalAlpha = 1; }
  const chao = TH * 0.55; chaoT(chao, '#7e3822', '#66301e');
  cupulaAbrT(TW * 0.76, chao, 66, t, { lado: -1, aceso: true });
  tx.globalAlpha = 0.22; tx.fillStyle = '#fff4c8'; tx.beginPath(); tx.moveTo(TW * 0.76 - 54, chao); tx.lineTo(TW * 0.76 - 100, chao + 60); tx.lineTo(TW * 0.76 - 10, chao + 60); tx.fill(); tx.globalAlpha = 1;
  // o banco de sacos e os dois sentados, de caneca na mão (o vapor sobe)
  for (let i = 0; i < 4; i++) { R(6 + i * 24, chao - 12, 22, 12, '#e0d2b2'); R(6 + i * 24, chao - 12, 22, 2, '#fff8e6'); }
  [0, 1].forEach((i) => {
    const c = colonoQualquer(330 + i), x = 26 + i * 50, sent = chao - 12;   // pés no chão, quadril na altura dos sacos
    const mao = { x: x + (i ? -11 : 11), y: sent - 22 + Math.sin(t * 0.8 + i) * 2 };
    ator(c.pal, { x, chao, dir: i ? -1 : 1, agacha: 0.9, alegre: true, maoF: mao }, t, 2.6);
    R(mao.x - 3, mao.y - 7, 7, 8, '#eef0f8'); R(mao.x - 3, mao.y - 7, 7, 2, '#8a5a3c');
    const q = (t * 0.6 + i * 0.5) % 1; tx.globalAlpha = 0.6 * (1 - q); R(mao.x + Math.sin(t * 3 + i) * 2, mao.y - 12 - q * 16, 2, 3, '#ffffff'); tx.globalAlpha = 1;
  });
  // um deitado na frente, de barriga para cima, dormindo
  const dx = 150, dy = chao + 18, c3 = colonoQualquer(332);
  tx.save(); tx.translate(dx, dy); tx.rotate(-Math.PI / 2); ator(c3.pal, { x: 0, chao: 0, dir: 1 }, t, 2.6); tx.restore();
  return () => {
    for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; texto('Z', (dx - 62 + q * 18 + i * 8) * (W / TW), (dy - 20 - q * 40) * (W / TW), 30 + q * 24, '#ffffff'); }
    texto(k < 0.5 ? 'MISSÃO CUMPRIDA' : 'DESCANSO MERECIDO', W / 2, 220, 52, COR.ok, { maxW: W - 100 });
    if (k > 0.55) texto('AMANHÃ: LABORATÓRIO', W / 2, 310, 38, COR.ouro, { maxW: W - 100 });
  };
}
function tomadaAbrDosimetro(t, k, cena) {
  // primeiro lá fora: a Lia ergue o dosímetro, as barras no vermelho e o BIP BIP BIP rápido; ela entra pela
  // curva; lá dentro, escuro e quietinho, uma barrinha verde e um "bip..." de vez em quando
  TREMOR = 0;
  const dentro = k > 0.5;
  if (!dentro) { ceuT(0.06); dunasLonge(t, 0.5, ['#d18a5c', '#b8603c']); const chao = TH * 0.74; chaoT(chao); cupulaAbrT(TW * 0.72, chao, 90, t, { lado: -1 }); ator(FUNDADOR_PAL.lia, { x: lerp(60, TW * 0.5, clamp((k - 0.3) / 0.2)), chao, dir: 1, anda: k > 0.3 ? t * 10 : null, maoF: { x: 90, y: chao - 70 } }, t, 3); }
  else { R(0, 0, TW, TH, '#2a2140'); tx.fillStyle = '#3a2f52'; tx.beginPath(); tx.ellipse(TW / 2, TH * 0.74, TW * 0.6, TH * 0.6, 0, Math.PI, 0); tx.fill(); const chao = TH * 0.74; R(0, chao, TW, TH - chao, '#4a3a42'); R(TW / 2 - 20, 60, 40, 6, '#fff4c8'); tx.globalAlpha = 0.15; R(TW / 2 - 60, 66, 120, chao - 66, '#fff4c8'); tx.globalAlpha = 1; ator(FUNDADOR_PAL.lia, { x: TW * 0.4, chao, dir: 1, alegre: k > 0.7, maoF: { x: TW * 0.4 + 30, y: chao - 70 } }, t, 3); }
  // o dosímetro grande, no alto
  const nivel = dentro ? 1 : 8, bx = TW / 2 - 60, by = 70;
  R(bx - 6, by - 6, 132, 76, '#1b1530'); R(bx - 4, by - 4, 128, 72, '#3a3a52');
  for (let i = 0; i < 8; i++) R(bx + 4 + i * 15, by + 50 - i * 5, 11, 8 + i * 5, i < nivel ? (i < 3 ? '#4ed37a' : i < 6 ? '#ffc83d' : '#e04f5f') : '#4a4466');
  const bip = dentro ? (t % 2.2) < 0.15 : (t * 6) % 1 < 0.5;
  R(bx + 112, by + 2, 8, 8, bip ? (dentro ? '#4ed37a' : '#e04f5f') : '#4a4466');
  return () => {
    texto(dentro ? 'LÁ DENTRO' : 'LÁ FORA', W / 2, 650, 52, dentro ? COR.ok : COR.alerta, { maxW: W - 100 });
    texto(dentro ? 'bip...' : 'BIP BIP BIP BIP!', W / 2, 730, dentro ? 36 : 44, '#ffffff', { maxW: W - 100 });
  };
}
function tomadaAbrSimulado(t, k) {
  // fim de tarde: a torre de vigia ao longe pisca vermelho e o som se espalha; os colonos largam tudo e correm em
  // fila para a cúpula; o cronômetro corre; o último entra, a porta acende e o placar diz: todos a salvo
  TREMOR = k < 0.8 ? 0.08 : 0;
  ceuT(0.3); dunasLonge(t, 0.56, ['#8a4a34', '#6a3a2e']);
  const chao = TH * 0.76; chaoT(chao, '#8a3e26', '#6e2e1a');
  tx.save(); tx.translate(40, chao - 20); tx.scale(0.45, 0.45); torreTrelicaT(0, 0, 260, t, { cabine: 1 }); tx.restore();
  if (Math.floor(t * 4) % 2) { tx.globalAlpha = 0.5; tx.fillStyle = '#ff4d4d'; tx.beginPath(); tx.arc(40, chao - 140, 14, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1; }
  for (let r = 0; r < 3; r++) { const q = (t * 1.2 + r / 3) % 1; tx.globalAlpha = 0.5 * (1 - q); tx.strokeStyle = '#ffc83d'; tx.lineWidth = 2; tx.beginPath(); tx.arc(40, chao - 140, 10 + q * 160, 0, Math.PI * 2); tx.stroke(); tx.globalAlpha = 1; }
  const N = 8, corre = clamp(k / 0.8), salvo = k > 0.8;
  const { porta } = cupulaAbrT(TW * 0.76, chao, 70, t, { lado: -1, aceso: salvo });
  for (let i = N - 1; i >= 0; i--) {   // a fila correndo da esquerda até a porta; quem chega some lá dentro
    const pos = i * 0.12, q = clamp((corre - pos) / 0.55); if (q >= 1) continue;
    const x = lerp(-20 - i * 8, porta.x, suave(q)), c = colonoQualquer(270 + i);
    ator(c.pal, { x, chao, dir: 1, anda: q > 0 ? t * 16 + i : null, susto: q < 0.2 }, t, 2.4);
  }
  const seg = Math.min(58, Math.floor(corre * 52));
  return () => {
    texto(salvo ? 'TODOS A SALVO!' : 'SIMULADO!', W / 2, 220, 60, salvo ? COR.ok : COR.alerta, { maxW: W - 100 });
    texto(`00:${String(seg).padStart(2, '0')}`, W / 2, 310, 56, '#ffffff');
    if (salvo) texto('ABRIGO PRONTO', W / 2, 390, 40, COR.ouro, { maxW: W - 100 });
  };
}
// ---------------------------------------------------------------- ep. 17: Saudade da Terra (problema do dia, exclusivo)
// alerta: a colônia quieta de manhã (cada um no seu canto, cabeça baixa) → à noite, um colono olha a foto da
// família no tablet e o pontinho azul da Terra no céu. Solução: noite de fotos da Terra num telão na praça →
// a roda de colonos contando histórias de casa, os balões de coração e as risadas.
function tomadaSaudadeQuieta(t, k) {
  TREMOR = 0;
  ceuT(0.1); dunasLonge(t, 0.48, ['#b8785c', '#9a5a44']);
  const chao = TH * 0.72; chaoT(chao, '#9a4a30', '#7e3a24');
  for (let i = 0; i < 3; i++) casinhaT(-10 + i * 100, chao + 2, 0, t);
  const lugares = [40, 110, 170, 232];
  lugares.forEach((x, i) => {   // cada um sozinho, cabisbaixo; um suspiro sobe de vez em quando
    const c = colonoQualquer(280 + i);
    ator(c.pal, { x, chao, dir: i % 2 ? -1 : 1, cabeca: 3, agacha: i === 2 ? 0.8 : 0 }, t, 2.6);
    const q = (t * 0.4 + i * 0.27) % 1;
    if (q < 0.5) { tx.globalAlpha = 0.6 * (1 - q * 2); R(x - 3, chao - 70 - q * 30, 7, 5, '#c9ced9'); tx.globalAlpha = 1; }
  });
  return () => { texto('A COLÔNIA ESTÁ QUIETA', W / 2, 240, 46, '#ffffff', { maxW: W - 100 }); if (k > 0.4) texto('...', W / 2, 320, 60, COR.agua); };
}
function tomadaSaudadeCeu(t, k) {
  TREMOR = 0;
  R(0, 0, TW, TH, '#0c0a1e'); for (let i = 0; i < 70; i++) R(hashT(i, 420) * TW, hashT(i, 421) * TH * 0.6, 1, 1, i % 5 ? '#ffffff' : '#9fb8ff');
  const ex = TW * 0.68, ey = TH * 0.2, pulsa = 1 + Math.sin(t * 2) * 0.3;   // a Terra: um pontinho azul
  tx.globalAlpha = 0.35; tx.fillStyle = '#3f7bff'; tx.beginPath(); tx.arc(ex, ey, 7 * pulsa, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  R(ex - 2, ey - 2, 4, 4, '#8fc0ff'); R(ex - 1, ey - 1, 1, 1, '#ffffff');
  const chao = TH * 0.78; R(0, chao, TW, TH - chao, '#3a2218');
  const c = colonoQualquer(290), x = TW * 0.36;
  ator(c.pal, { x, chao, dir: 1, agacha: 0.9, cabeca: k < 0.5 ? 3 : -2, maoF: { x: x + 20, y: chao - 40 } }, t, 3);
  R(x + 14, chao - 50, 22, 16, '#1b1530'); R(x + 16, chao - 48, 18, 12, '#8fc0ff');   // o tablet com a foto
  R(x + 18, chao - 40, 4, 4, '#e0ac7e'); R(x + 24, chao - 41, 4, 5, '#c48a5e'); R(x + 29, chao - 40, 3, 4, '#e0ac7e'); R(x + 16, chao - 38, 18, 2, '#4ed37a');
  tx.globalAlpha = 0.25; tx.fillStyle = '#8fc0ff'; tx.beginPath(); tx.moveTo(x + 25, chao - 46); tx.lineTo(x - 10, chao - 90); tx.lineTo(x + 50, chao - 100); tx.fill(); tx.globalAlpha = 1;
  return () => { texto('SAUDADE DE CASA', W / 2, 520, 52, '#8fc0ff', { maxW: W - 100 }); texto('A TERRA, LÁ LONGE', W / 2, 600, 32, '#ffffff', { maxW: W - 100 }); };
}
function tomadaSaudadeTelao(t, k) {
  // noite na praça: o mastro com a bandeira, um telão de lona esticado; o projetor joga fotos da Terra que trocam
  // (praia, floresta, céu azul com nuvem, a família); os colonos vão chegando e sentando
  TREMOR = 0;
  R(0, 0, TW, TH, '#120e26'); for (let i = 0; i < 50; i++) R(hashT(i, 422) * TW, hashT(i, 423) * TH * 0.4, 1, 1, '#ffffff');
  const chao = TH * 0.78; R(0, chao, TW, TH - chao, '#3a2218');
  const sx = 30, sy = TH * 0.3, sw = TW - 60, sh = 120;
  R(sx - 4, sy - 4, sw + 8, sh + 8, '#c9ced9'); R(sx - 2, sy + sh + 4, 3, chao - sy - sh - 4, '#6b6f86'); R(sx + sw - 1, sy + sh + 4, 3, chao - sy - sh - 4, '#6b6f86');
  const foto = Math.floor(t / 1.6) % 4;
  if (foto === 0) { R(sx, sy, sw, sh * 0.55, '#6ec6ff'); R(sx, sy + sh * 0.55, sw, sh * 0.2, '#2b7bd6'); R(sx, sy + sh * 0.75, sw, sh * 0.25, '#f2d58a'); R(sx + sw * 0.75, sy + 12, 18, 18, '#ffe14d'); }   // praia
  else if (foto === 1) { R(sx, sy, sw, sh, '#8fd0ff'); for (let i = 0; i < 9; i++) { const x = sx + 10 + i * 24; tx.fillStyle = i % 2 ? '#2e8b3e' : '#3fa34d'; tx.beginPath(); tx.moveTo(x, sy + sh); tx.lineTo(x + 12, sy + 30 + (i % 3) * 10); tx.lineTo(x + 24, sy + sh); tx.fill(); } }   // floresta
  else if (foto === 2) { R(sx, sy, sw, sh, '#4aa8ff'); for (const [x, y] of [[40, 30], [120, 50], [180, 24]]) { R(sx + x, sy + y, 40, 10, '#ffffff'); R(sx + x + 8, sy + y - 6, 22, 8, '#ffffff'); } }   // céu azul
  else { R(sx, sy, sw, sh, '#f4e6c8'); for (let i = 0; i < 4; i++) { const x = sx + 40 + i * 44; R(x, sy + 50 - (i === 1 ? 6 : 0), 16, 16, ['#e0ac7e', '#c48a5e', '#8d5a3a', '#f0c8a0'][i]); R(x - 4, sy + 68, 24, 40, ['#e2603b', '#3fd0c9', '#9b59b6', '#ffc83d'][i]); } }   // a família
  tx.globalAlpha = 0.18; tx.fillStyle = '#fff4c8'; tx.beginPath(); tx.moveTo(TW / 2, chao - 10); tx.lineTo(sx, sy + sh); tx.lineTo(sx + sw, sy + sh); tx.fill(); tx.globalAlpha = 1;
  R(TW / 2 - 8, chao - 16, 16, 10, '#4a4466'); R(TW / 2 - 3, chao - 14, 6, 6, '#fff4c8');   // o projetor
  const chegam = Math.floor(clamp(k / 0.8) * 6);
  for (let i = 0; i < chegam; i++) { const c = colonoQualquer(300 + i), x = 26 + i * 40 + (i >= 3 ? 20 : 0); if (Math.abs(x - TW / 2) < 14) continue; ator(c.pal, { x, chao, dir: 1, agacha: 0.9, cabeca: -2 }, t, 2.2); }
  return () => { texto('NOITE DA TERRA', W / 2, 220, 58, COR.ouro, { maxW: W - 100 }); };
}
function tomadaSaudadeRoda(t, k) {
  // de pertinho: a roda de colonos em volta da lanterna; um de cada vez levanta e conta (balão com um desenho de
  // casa: árvore, bolo, cachorro, onda); os outros riem; corações sobem
  TREMOR = 0;
  R(0, 0, TW, TH, '#120e26');
  const chao = TH * 0.74; R(0, chao, TW, TH - chao, '#3a2218');
  const cx = TW / 2;
  tx.globalAlpha = 0.25 + 0.05 * Math.sin(t * 6); tx.fillStyle = '#ffc83d'; tx.beginPath(); tx.arc(cx, chao - 10, 70, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  R(cx - 6, chao - 18, 12, 14, '#4a4466'); R(cx - 4, chao - 16, 8, 8, '#fff4a0');   // a lanterna
  const N = 5, fala = Math.floor(t / 1.8) % N, sorri = k > 0.25;
  for (let i = 0; i < N; i++) {
    const x = 30 + i * 52, c = colonoQualquer(310 + i), em = i === fala;
    ator(c.pal, { x, chao, dir: x < cx ? 1 : -1, agacha: em ? 0 : 0.9, alegre: sorri, maoF: em ? { x: x + (x < cx ? 14 : -14), y: chao - 62 + Math.sin(t * 8) * 3 } : null }, t, 2.4);
    if (em) {   // o balão com o desenho da história
      const bx = Math.min(TW - 50, Math.max(4, x - 22)), by = chao - 120;
      R(bx, by, 46, 32, '#ffffff'); R(x - 2, by + 32, 5, 6, '#ffffff');
      const des = i % 4;
      if (des === 0) { R(bx + 20, by + 16, 4, 12, '#7a4a2e'); R(bx + 14, by + 6, 16, 12, '#3fa34d'); }   // árvore
      else if (des === 1) { R(bx + 12, by + 14, 22, 12, '#f4b8c8'); R(bx + 21, by + 6, 2, 8, '#ffc83d'); }   // bolo
      else if (des === 2) { R(bx + 12, by + 14, 18, 10, '#c48a5e'); R(bx + 28, by + 10, 8, 8, '#c48a5e'); R(bx + 14, by + 24, 3, 4, '#8d5a3a'); R(bx + 25, by + 24, 3, 4, '#8d5a3a'); }   // cachorro
      else { for (let j = 0; j < 4; j++) R(bx + 6 + j * 9, by + 16 + (j % 2) * 4, 8, 4, '#2b7bd6'); }   // onda do mar
    }
  }
  for (let j = 0; j < 6; j++) {   // corações subindo
    const q = (t * 0.6 + j / 6) % 1; if (!sorri) break;
    tx.globalAlpha = 1 - q; const hx = 20 + hashT(j, 424) * (TW - 40), hy = chao - 80 - q * 160;
    R(hx, hy, 3, 3, '#ff4d6d'); R(hx + 4, hy, 3, 3, '#ff4d6d'); R(hx + 1, hy + 3, 5, 3, '#ff4d6d'); R(hx + 2, hy + 6, 3, 2, '#ff4d6d'); tx.globalAlpha = 1;
  }
  return () => { texto(sorri ? 'A COLÔNIA SORRIU!' : 'HISTÓRIAS DE CASA', W / 2, 220, 52, sorri ? COR.ok : '#ffffff', { maxW: W - 100 }); };
}
// ---------------------------------------------------------------- ep. 17: fundação do Laboratório de Pesquisa (exclusiva)
// Sem rolo, ímã, aspirador, sacos, estacas, laser, concreto, micro-ondas, basalto, raspador ou favo: um robô
// bate no chão com um martelo e escuta o eco até achar rocha firme; depois a laje é apoiada em molas, para
// nenhum tremor de verme balançar os microscópios.
function tomadaLabEco(t, k) {
  // em corte: em cima o robô com o martelo e o microfone no chão; embaixo, as camadas (areia fofa, cascalho, rocha);
  // cada batida solta uma onda que desce e volta; o eco das primeiras é fraco (vermelho), no fim forte (verde)
  TREMOR = 0;
  ceuT(0.04); dunasLonge(t, 0.3, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.38;
  R(0, chao, TW, 70, '#c98a5e'); R(0, chao + 70, TW, 80, '#9a6a4e'); R(0, chao + 150, TW, TH - chao - 150, '#5a4a52');
  for (let i = 0; i < 40; i++) R(hashT(i, 425) * TW, chao + 72 + hashT(i, 426) * 76, 4, 3, '#7a5a42');
  for (let x = 6; x < TW; x += 26) seg({ x, y: chao + 156 }, { x: x + 8, y: chao + 176 }, 1, '#3a3038');
  const passo = Math.floor(clamp(k / 0.9) * 4), rx = 40 + passo * 56, achou = k > 0.75;
  roboGrandeT(rx, chao, t, 1.1, { dir: 1, olho: '#8fe6ff' });
  const bate = (t * 1.5) % 1;
  seg({ x: rx + 12, y: chao - 30 }, { x: rx + 26, y: chao - 8 - (bate < 0.2 ? 0 : 14) }, 3, '#6b6f86'); R(rx + 22, chao - 12 - (bate < 0.2 ? 0 : 14), 10, 8, '#4a4466');
  for (let r = 0; r < 3; r++) {   // a onda descendo e voltando
    const q = (bate + r / 3) % 1; tx.globalAlpha = 0.6 * (1 - q); tx.strokeStyle = achou ? '#4ed37a' : '#ffc83d'; tx.lineWidth = 2;
    tx.beginPath(); tx.arc(rx + 26, chao, 8 + q * 160, 0, Math.PI); tx.stroke(); tx.globalAlpha = 1;
  }
  R(rx + 40, chao - 6, 6, 6, '#2a2140');   // o microfone no chão
  return placaFund(achou ? 'ROCHA FIRME AQUI!' : 'ESCUTANDO O ECO...', t, achou ? COR.ok : COR.ouro);
}
function tomadaLabMolas(t, k) {
  // de lado: na rocha, os robôs encaixam as molas grossas em fila; a laje desce por cima; o chão treme (um verme
  // passando lá longe) e as molas balançam, mas o microscópio em cima da laje fica parado
  const treme = k > 0.6;
  TREMOR = 0;
  ceuT(0.04); dunasLonge(t, 0.42, ['#d18a5c', '#b8603c']);
  const chao = TH * 0.7, sac = treme ? Math.sin(t * 30) * 3 : 0;
  R(0, chao + sac, TW, TH - chao, '#5a4a52'); R(0, chao + sac, TW, 3, '#7a6a72');
  const n = 6, postas = Math.min(n, Math.floor(clamp(k / 0.35) * n) + 1), desce = suave(clamp((k - 0.35) / 0.25));
  for (let i = 0; i < postas; i++) {   // as molas: zigue-zague grosso
    const x = 30 + i * 42, base = chao + sac, alto = 34 - desce * 6 + (treme ? Math.sin(t * 30 + i) * 2 : 0);
    for (let j = 0; j < 6; j++) seg({ x: x + (j % 2 ? 8 : -8), y: base - j * alto / 6 }, { x: x + (j % 2 ? -8 : 8), y: base - (j + 1) * alto / 6 }, 3, '#c9ced9');
  }
  const ly = lerp(TH * 0.2, chao - 34 + desce * 6, desce) - 10;
  if (k > 0.3) { R(14, ly, TW - 28, 12, '#b9bfcc'); R(14, ly, TW - 28, 3, '#e4e6f0'); }
  if (k > 0.6) {   // o microscópio quieto em cima da laje
    const mx = TW / 2; R(mx - 14, ly - 4, 28, 4, '#4a4466'); R(mx - 3, ly - 30, 6, 26, '#9aa0b5'); seg({ x: mx, y: ly - 30 }, { x: mx + 8, y: ly - 44 }, 5, '#e4e6f0'); R(mx + 6, ly - 48, 6, 6, '#3fd0c9');
  }
  if (postas < n || k < 0.35) aranhaT(30 + Math.min(postas, n - 1) * 42, chao - 70, t, true, null);
  return placaFund(treme ? 'O CHÃO TREME... A LAJE, NÃO!' : k > 0.3 ? 'A LAJE DESCE NAS MOLAS' : 'MOLA POR MOLA', t, treme ? COR.ok : COR.ouro);
}
// ---------------------------------------------------------------- ep. 18: etapas do Laboratório de Pesquisa (exclusivas)
// Nada de sacos, balão, favo, tijolo ou chaminé: arcos de aço que se cruzam no alto, vidro escuro contra a radiação,
// bancadas de basalto polido, a caixa de luvas e o telescópio que gira para as dunas.
function labColina(t, chao) {   // o morro alto do Laboratório, com as dunas lá embaixo à direita (onde a fauna aparece)
  ceuT(0.05); dunasLonge(t, 0.62, ['#c98a5c', '#a8603c']);
  tx.fillStyle = '#9a4a30'; tx.beginPath(); tx.moveTo(-10, TH);
  tx.lineTo(-10, chao); tx.lineTo(TW * 0.78, chao); tx.quadraticCurveTo(TW * 0.92, chao + 30, TW + 10, chao + 80); tx.lineTo(TW + 10, TH); tx.fill();
  R(-10, chao, TW * 0.8, 3, '#b8603c');
  for (let i = 0; i < 18; i++) R(hashT(i, 440) * TW * 0.8, chao + 8 + hashT(i, 441) * (TH - chao - 8), 3, 2, '#7e3a24');
}
function labLaje(cx, chao, larg) {   // a laje da fundação nas molas (já pronta)
  for (let i = 0; i < 6; i++) { const x = cx - larg / 2 + 10 + i * (larg - 20) / 5; for (let j = 0; j < 3; j++) seg({ x: x + (j % 2 ? 4 : -4), y: chao - j * 3 }, { x: x + (j % 2 ? -4 : 4), y: chao - (j + 1) * 3 }, 2, '#c9ced9'); }
  R(cx - larg / 2, chao - 15, larg, 7, '#b9bfcc'); R(cx - larg / 2, chao - 15, larg, 2, '#e4e6f0');
  return chao - 15;
}
// as costelas do domo vistas de lado: cada costela é um par de meridianos (x = R·cos q·cos λ), da base até o topo;
// f[i] = quanto da costela i já subiu (0..1)
function labCostelas(cx, base, Rr, n, f, cor, w = 3) {
  for (let i = 0; i < n; i++) {
    const rx = Math.cos((i / n) * Math.PI / 2) * Rr, fi = clamp(f[i] ?? 1);
    for (let a = 0; a <= 30 * fi; a++) {   // sobe dos dois lados ao mesmo tempo e se encontra no topo
      const q = (a / 60) * Math.PI;
      for (const lado of [-1, 1]) R(cx + lado * Math.cos(q) * rx - w / 2, base - Math.sin(q) * Rr * 0.95 - w / 2, w, w, cor);
    }
  }
}
function tomadaLabArcos(t, k, cena) {
  // no alto do morro, em cima da laje de molas: o robô-guindaste ergue cada costela de aço; as duas metades sobem dos
  // lados e se encontram no topo, onde a soldadora (de pé no andaime) faz a solda: faísca e o nó brilha
  TREMOR = 0;
  const chao = TH * 0.74; labColina(t, chao);
  const cx = TW * 0.42, laje = labLaje(cx, chao, 170), Rr = 78, N = 5;
  const feito = clamp(k / 0.85) * N, at = Math.min(N - 1, Math.floor(feito));
  const f = Array.from({ length: N }, (_, i) => clamp(feito - i));
  labCostelas(cx, laje, Rr, N, f, '#9aa0b5', 3);
  labCostelas(cx, laje, Rr, N, f.map((v) => (v >= 1 ? 1 : 0)), '#e4e6f0', 1);
  R(cx - Rr - 4, laje - 3, 2 * Rr + 8, 3, '#6b6f86');   // o anel da base
  const topo = laje - Rr * 0.95;
  for (let y = laje; y > topo + 18; y -= 14) { R(cx + 30, y - 14, 2, 14, '#c99a1f'); R(cx + 52, y - 14, 2, 14, '#c99a1f'); seg({ x: cx + 31, y }, { x: cx + 53, y: y - 14 }, 1, '#a07a18'); }
  R(cx + 24, topo + 16, 34, 3, '#c99a1f');
  const sd = colonoQualquer(320), solda = f[at] > 0.85 && f[at] < 1;
  ator(sd.pal, { x: cx + 40, chao: topo + 16, dir: -1, maoF: { x: cx + 4, y: topo + 4 } }, t, 2.2);
  R(cx + 34, topo - 32, 12, 6, '#4a4466');   // a máscara de solda
  if (solda || Math.floor(t * 5) % 4 === 0) for (let i = 0; i < 7; i++) { const a = hashT(i + Math.floor(t * 20), 442) * Math.PI * 2; R(cx + Math.cos(a) * (3 + i), topo + Math.sin(a) * (3 + i), 2, 2, i % 2 ? '#fff4a0' : '#ffc83d'); }
  // o guindaste-robô à esquerda com a próxima costela pendurada no cabo
  const gx = 22; roboGrandeT(gx, chao, t, 1, { dir: 1, olho: '#8fe6ff' });
  R(gx - 2, chao - 110, 4, 84, '#ffc83d'); seg({ x: gx, y: chao - 110 }, { x: gx + 56, y: chao - 124 }, 3, '#ffc83d');
  const balanca = Math.sin(t * 2) * 3;
  seg({ x: gx + 56, y: chao - 124 }, { x: gx + 56 + balanca, y: chao - 70 }, 1, '#2a2140');
  if (k < 0.85) { tx.strokeStyle = '#9aa0b5'; tx.lineWidth = 3; tx.beginPath(); tx.arc(gx + 56 + balanca, chao - 50, 20, Math.PI * 1.1, Math.PI * 1.9); tx.stroke(); }
  return placaEtapa(k > 0.85 ? 'OS ARCOS SE CRUZAM!' : 'ARCO POR ARCO', cena, t, 230);
}
function tomadaLabVidro(t, k, cena) {
  // o domo de costelas pronto; a aranha sobe pela casca com uma placa de vidro escuro nas costas e encaixa uma por
  // uma, de baixo para cima. Do alto caem os raios da radiação: onde já tem vidro, o raio bate e apaga; onde ainda é
  // buraco, passa direto até a laje
  TREMOR = 0;
  const chao = TH * 0.74; labColina(t, chao);
  const cx = TW * 0.46, laje = labLaje(cx, chao, 170), Rr = 78;
  const LIN = 4, COL = 6, total = LIN * COL, postas = Math.floor(clamp(k / 0.85) * total);
  const celula = (l, c) => {   // um gomo da casca entre dois meridianos e dois paralelos
    const q0 = (l / LIN) * Math.PI / 2, q1 = ((l + 1) / LIN) * Math.PI / 2, a0 = (c / COL) * Math.PI, a1 = ((c + 1) / COL) * Math.PI;
    return [[q0, a0], [q0, a1], [q1, a1], [q1, a0]].map(([q, a]) => ({ x: cx - Math.cos(a) * Math.cos(q) * Rr, y: laje - Math.sin(q) * Rr * 0.95 }));
  };
  for (let i = 0; i < postas; i++) {
    const l = Math.floor(i / COL), c = i % COL, p = celula(l, c);
    tx.fillStyle = (l + c) % 2 ? '#1c3a4a' : '#24485a'; tx.beginPath(); p.forEach((v, j) => (j ? tx.lineTo(v.x, v.y) : tx.moveTo(v.x, v.y))); tx.fill();
    R(Math.min(p[0].x, p[1].x) + 3, p[0].y - 4, 3, 1, '#8fe6ff');   // reflexo
  }
  labCostelas(cx, laje, Rr, 6, [], '#9aa0b5', 2);
  R(cx - Rr - 4, laje - 3, 2 * Rr + 8, 3, '#6b6f86');
  if (postas < total) {   // a aranha subindo com a placa até o próximo gomo
    const l = Math.floor(postas / COL), c = postas % COL, p = celula(l, c), alvo = { x: (p[0].x + p[2].x) / 2, y: (p[0].y + p[2].y) / 2 };
    const fase = (clamp(k / 0.85) * total) % 1, ir = suave(clamp(fase / 0.7));
    const ax = lerp(cx - Rr - 20, alvo.x, ir), ay = lerp(laje - 10, alvo.y - 10, ir);
    aranhaT(ax, ay, t, fase < 0.7, null);
    R(ax - 10, ay - 22, 20, 12, '#24485a'); R(ax - 9, ay - 21, 6, 1, '#8fe6ff');
  }
  // os raios da radiação: ziguezague que desce; se o gomo de baixo já tem vidro, para na casca
  for (let r = 0; r < 6; r++) {
    const q = (t * 0.7 + r / 6) % 1, x = cx - Rr * 0.8 + hashT(r, 443) * Rr * 1.6;
    const ang = Math.acos(clamp((cx - x) / Rr, -1, 1)), c = Math.min(COL - 1, Math.floor(ang / Math.PI * COL));
    const l = Math.min(LIN - 1, Math.floor(hashT(r + Math.floor(t * 0.7 + r / 6), 444) * LIN));
    const casca = laje - Math.sin(((l + 0.5) / LIN) * Math.PI / 2) * Rr * 0.95, para = l * COL + c < postas;
    const y1 = 10 + q * ((para ? casca : laje - 18) - 10), cor = para ? '#ffc83d' : '#ff6b3d';
    for (let y = 10; y < y1; y += 6) R(x + ((y / 6) % 2 ? 2 : -2), y, 2, 5, cor);
    if (para && q > 0.9) { tx.globalAlpha = 0.8; R(x - 5, casca - 3, 10, 3, '#8fe6ff'); tx.globalAlpha = 1; }
  }
  return k > 0.85 ? () => { texto('A RADIAÇÃO PARA NO VIDRO', W / 2, 230, 38, COR.ok, { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 350, 110, COR.ouro); }
    : placaEtapa('VIDRO ESCURO', cena, t, 230);
}
function labInterior(t) {   // dentro do domo: a parede curva de vidro escuro com as costelas, o chão de laje
  R(0, 0, TW, TH, '#10202a');
  for (let i = 0; i < 7; i++) { const x = i * 45 + 2; R(x, 0, 40, TH * 0.66, '#16303e'); R(x + 40, 0, 5, TH * 0.66, '#5a6a7a'); R(x + 4, 20 + i * 7, 2, 60, '#2e5a70'); }
  R(0, 0, TW, 8, '#5a6a7a');
  const chao = TH * 0.66; R(0, chao, TW, TH - chao, '#8a909e'); R(0, chao, TW, 3, '#b9bfcc');
  for (let x = 0; x < TW; x += 30) R(x, chao + 3, 1, TH - chao, '#7a8090');
  return chao;
}
function tomadaLabBancada(t, k, cena) {
  // dentro: dois robôs trazem a placa de basalto (preta, áspera) e assentam nos pés; a politriz gira em cima e a
  // pedra fica lisa e espelhada da esquerda para a direita; na ponta, a pia com a água reciclada pingando
  TREMOR = 0;
  const chao = labInterior(t);
  const bx = 24, bw = TW - 48, by = chao - 54;
  for (const x of [bx + 10, bx + bw / 2 - 4, bx + bw - 18]) R(x, by + 10, 8, chao - by - 10, '#4a4466');
  const assenta = suave(clamp(k / 0.25)), y = lerp(by - 70, by, assenta), polido = clamp((k - 0.3) / 0.55) * bw;
  R(bx, y, bw, 12, '#2a2630');
  for (let i = 0; i < 30; i++) { const px = bx + hashT(i, 445) * bw; if (px > bx + polido) R(px, y + 2 + hashT(i, 446) * 8, 3, 2, '#4a4450'); }   // áspera
  R(bx, y, polido, 12, '#15131c'); R(bx, y, polido, 2, '#6b6f86');
  for (let i = 0; i < 4; i++) if (bx + 20 + i * 50 < bx + polido) R(bx + 20 + i * 50, y + 3, 10, 1, '#c9ced9');   // o brilho espelhado
  if (assenta < 1) { roboGrandeT(bx + 30, chao, t, 0.9, { dir: 1, olho: '#8fe6ff' }); roboGrandeT(bx + bw - 30, chao, t, 0.9, { dir: -1, olho: '#8fe6ff' }); }
  else {   // a politriz: o colono empurra o disco que gira
    const px = bx + Math.min(bw - 20, polido + 6), gira = t * 30;
    R(px - 10, y - 6, 20, 6, '#ffc83d'); R(px - 2, y - 24, 4, 18, '#6b6f86');
    for (let i = 0; i < 4; i++) R(px - 9 + ((gira + i * 5) % 18), y - 2, 2, 2, '#ffffff');
    tx.globalAlpha = 0.5; for (let i = 0; i < 5; i++) R(px + 10 + i * 3, y - 4 - hashT(i + Math.floor(t * 12), 447) * 8, 2, 2, '#c9ced9'); tx.globalAlpha = 1;
    const c = colonoQualquer(330); ator(c.pal, { x: Math.min(TW - 16, px + 34), chao, dir: -1, maoF: { x: px + 2, y: y - 22 }, maoT: { x: px + 4, y: y - 18 } }, t, 2.4);
  }
  if (k > 0.2) {   // a pia na ponta
    R(bx + bw - 40, y - 2, 30, 8, '#9aa0b5'); R(bx + bw - 26, y - 22, 3, 20, '#c9ced9'); R(bx + bw - 30, y - 22, 10, 3, '#c9ced9');
    if (Math.floor(t * 3) % 2) R(bx + bw - 28, y - 16 + ((t * 40) % 12), 2, 3, COR.agua);
  }
  return k > 0.85 ? () => { texto('BASALTO POLIDO', W / 2, 230, 44, '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 350, 110, COR.ouro); }
    : placaEtapa('AS BANCADAS', cena, t, 230);
}
function tomadaLabLuvas(t, k, cena) {
  // de perto: a caixa de luvas (vidro, duas portinholas com as luvas pretas para dentro); pela câmara do lado a
  // bandeja com o frasco de solo entra, a porta de fora fecha e a de dentro abre; as mãos nas luvas pegam o frasco e
  // levam até a lente; ninguém encostou: a luz verde acende
  TREMOR = 0;
  const chao = labInterior(t);
  const x0 = 30, cw = TW - 96, ch = 120;
  R(x0 - 4, chao - 40, cw + 8, 40, '#2a2630'); R(x0 - 4, chao - 40, cw + 8, 3, '#6b6f86');
  const yb = chao - 40 - ch;
  tx.globalAlpha = 0.35; R(x0, yb, cw, ch, '#8fe6ff'); tx.globalAlpha = 1;
  R(x0, yb, cw, 3, '#c9ced9'); R(x0, yb, 3, ch, '#c9ced9'); R(x0 + cw - 3, yb, 3, ch, '#c9ced9');
  const ax = x0 + cw, entra = clamp(k / 0.3), dentro = clamp((k - 0.35) / 0.3), leva = clamp((k - 0.68) / 0.2);
  R(ax, yb + 50, 34, 40, '#4a4466'); R(ax + 2, yb + 52, 30, 36, '#2a2140');   // a câmara de entrada
  R(ax + 32, yb + 50, 3, entra < 1 ? 6 : 40, '#9aa0b5'); R(ax - 2, yb + 50, 3, entra >= 1 && dentro > 0 ? 6 : 40, '#9aa0b5');
  let fx = lerp(ax + 50, ax + 16, suave(entra)), fy = yb + 84;
  if (dentro > 0) { fx = lerp(ax + 16, x0 + cw * 0.55, suave(dentro)); fy = lerp(yb + 84, yb + ch - 30, suave(dentro)); }
  if (leva > 0) { fx = lerp(x0 + cw * 0.55, x0 + cw * 0.3, suave(leva)); fy = lerp(yb + ch - 30, yb + 52, suave(leva)); }
  R(fx - 4, fy - 12, 8, 14, '#c9ced9'); R(fx - 3, fy - 6, 6, 7, '#b8603c'); R(fx - 4, fy - 14, 8, 3, '#4a4466');   // o frasco de solo
  if (dentro <= 0) R(fx - 10, fy + 2, 20, 3, '#6b6f86');   // a bandeja
  R(x0 + cw * 0.3 - 12, yb + 14, 24, 4, '#6b6f86'); tx.strokeStyle = '#c9ced9'; tx.lineWidth = 2; tx.beginPath(); tx.arc(x0 + cw * 0.3, yb + 34, 12, 0, Math.PI * 2); tx.stroke();   // a lente
  [x0 + cw * 0.3, x0 + cw * 0.62].forEach((px, i) => {   // as portinholas com as luvas
    R(px - 10, yb + ch - 4, 20, 6, '#2a2140');
    const alvo = dentro > 0 ? { x: fx + (i ? 6 : -6), y: fy - 4 } : { x: px, y: yb + ch - 26 + Math.sin(t * 2 + i) * 2 };
    seg({ x: px, y: yb + ch }, alvo, 6, '#1b1530'); R(alvo.x - 4, alvo.y - 4, 8, 8, '#2a2140');
  });
  const c = colonoQualquer(331);
  ator(c.pal, { x: x0 + cw * 0.46, chao: TH * 0.99, dir: 1, cabeca: -2 }, t, 3.2);
  const ok = k > 0.88;
  R(x0 + 8, yb + 8, 10, 10, ok ? COR.ok : (Math.floor(t * 4) % 2 ? '#ffc83d' : '#7a5a18'));
  return () => { texto(ok ? 'NINGUÉM ENCOSTOU!' : 'CAIXA DE LUVAS', W / 2, 200, 44, ok ? COR.ok : '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 300, 90, COR.ouro); };
}
function tomadaLabTelescopio(t, k, cena) {
  // fim de tarde no morro: o domo de vidro escuro pronto; no topo a fresta se abre (duas metades deslizam), o tubo
  // do telescópio sobe e gira devagar para a direita, para as dunas; no canto, o círculo da lente mostra as dunas de
  // perto e, no fim, uma trilha de pegadas pequenas na areia: tem alguém morando lá
  TREMOR = 0;
  const chao = TH * 0.74; labColina(t, chao);
  tx.globalAlpha = 0.25; R(0, 0, TW, TH, '#3a1a3a'); tx.globalAlpha = 1;
  const cx = TW * 0.4, laje = labLaje(cx, chao, 170), Rr = 78;
  tx.fillStyle = '#1c3a4a'; tx.beginPath(); tx.ellipse(cx, laje, Rr, Rr * 0.95, 0, Math.PI, 0); tx.fill();
  labCostelas(cx, laje, Rr, 6, [], '#5a6a7a', 2);
  const abre = suave(clamp(k / 0.3)), topo = laje - Rr * 0.95;
  R(cx - 8 - abre * 10, topo - 2, 8, 10, '#5a6a7a'); R(cx + abre * 10, topo - 2, 8, 10, '#5a6a7a');
  if (abre > 0.5) {
    const sobe = suave(clamp((k - 0.25) / 0.2)), gira = suave(clamp((k - 0.45) / 0.35)), ang = lerp(-Math.PI / 2, -0.35, gira);
    const bx = cx, by = topo + 6 - sobe * 12, L = 46;
    seg({ x: bx, y: by }, { x: bx + Math.cos(ang) * L, y: by + Math.sin(ang) * L }, 8, '#e4e6f0');
    seg({ x: bx + Math.cos(ang) * (L - 6), y: by + Math.sin(ang) * (L - 6) }, { x: bx + Math.cos(ang) * (L + 2), y: by + Math.sin(ang) * (L + 2) }, 10, '#9aa0b5');
    R(bx - 6, by - 2, 12, 8, '#6b6f86');
  }
  if (k > 0.6) {   // a lente: o círculo de zoom nas dunas
    const lx = TW * 0.76, ly = TH * 0.3, r = 46, aparece = saida(clamp((k - 0.6) / 0.12));
    tx.save(); tx.beginPath(); tx.arc(lx, ly, Math.max(1, r * aparece), 0, Math.PI * 2); tx.clip();
    R(lx - r, ly - r, 2 * r, 2 * r, '#e8a070');
    tx.fillStyle = '#c4643c'; tx.beginPath(); tx.moveTo(lx - r, ly + r); for (let x = -r; x <= r; x += 4) tx.lineTo(lx + x, ly + 6 - Math.sin(x * 0.08 + 1) * 10); tx.lineTo(lx + r, ly + r); tx.fill();
    const pg = Math.floor(clamp((k - 0.72) / 0.2) * 8);
    for (let i = 0; i < pg; i++) R(lx - 30 + i * 8, ly + 18 + (i % 2 ? 3 : -1), 3, 2, '#6a2a18');   // as pegadas
    tx.restore();
    tx.strokeStyle = '#1b1530'; tx.lineWidth = 5; tx.beginPath(); tx.arc(lx, ly, Math.max(1, r * aparece), 0, Math.PI * 2); tx.stroke();
  }
  const pegadas = k > 0.85;
  return () => { texto(pegadas ? 'PEGADAS NAS DUNAS!' : 'OLHO NAS DUNAS', W / 2, 200, 44, pegadas ? COR.ouro : '#ffffff', { maxW: W - 100 }); texto(pctDaEtapa(cena, t) + '%', W / 2, 1100, 90, COR.ouro); };
}
// ---------------------------------------------------------------- ep. 18: conversor de oxigênio apagou (problema do dia)
// O conversor (tipo MOXIE: aquece o CO2 de Marte a 800 °C e separa o oxigênio numa pilha de placas de cerâmica, os
// eletrodos). Nada de cartucho, monitor genérico ou sala de alarme: dormitório de madrugada, a máquina esfriando, a
// placa queimada, a troca e o ar voltando.
function convMaquina(x, chao, t, liga, o = {}) {   // a máquina de lado: entrada de ar com hélice, a pilha quente, os canos
  R(x, chao - 90, 120, 90, '#6b6f86'); R(x, chao - 90, 120, 4, '#9aa0b5'); R(x + 2, chao - 4, 116, 4, '#4a4466');
  R(x + 6, chao - 76, 30, 30, '#2a2140');
  const ang = t * 12 * liga;
  for (let i = 0; i < 3; i++) { const a = ang + i * 2.1; seg({ x: x + 21, y: chao - 61 }, { x: x + 21 + Math.cos(a) * 12, y: chao - 61 + Math.sin(a) * 12 }, 3, '#9aa0b5'); }
  R(x + 46, chao - 80, 40, 56, '#1b1530');   // a janela da pilha
  for (let i = 0; i < 7; i++) {
    if (o.falta === i) continue;
    const b = liga * (0.6 + 0.4 * Math.sin(t * 3 + i));
    const cor = o.queimada === i ? '#2a1a14' : o.nova === i && liga < 0.3 ? '#ffe6a0'
      : `rgb(${Math.round(110 + 145 * b)},${Math.round(100 - 40 * b + 50 * b * b)},${Math.round(110 - 80 * b)})`;
    R(x + 49, chao - 76 + i * 7.5, 34, 5, cor);
  }
  R(x + 92, chao - 70, 28, 6, '#9aa0b5'); R(x + 92, chao - 40, 28, 6, '#9aa0b5');   // os canos de saída
  R(x + 100, chao - 86, 10, 8, '#1b1530'); R(x + 102, chao - 84, 6, 4, liga > 0.5 ? COR.ok : (Math.floor(t * 4) % 2 ? COR.alerta : '#5a1a1a'));
  if (liga > 0.5) for (let i = 0; i < 5; i++) { const q = (t * 0.8 + i / 5) % 1; tx.globalAlpha = (1 - q) * liga; R(x + 122 + q * 40, chao - 68 + Math.sin(t * 3 + i) * 3, 3, 3, '#8fe6ff'); tx.globalAlpha = 1; }
}
function tomadaConvQueda(t, k) {
  // madrugada no dormitório: luz azul da noite, beliches, todo mundo dormindo; na parede o painel do O2 cai
  // (21 → 18%), a barra fica amarela e depois vermelha, e o bipe acorda um colono, que senta assustado
  TREMOR = 0;
  R(0, 0, TW, TH, '#141a30'); R(0, 0, TW, 6, '#2a3050');
  const chao = TH * 0.74; R(0, chao, TW, TH - chao, '#202640'); R(0, chao, TW, 3, '#2e3658');
  for (let i = 0; i < 2; i++) {   // beliches
    const bx = 20 + i * 130;
    R(bx, chao - 110, 4, 110, '#4a4466'); R(bx + 96, chao - 110, 4, 110, '#4a4466');
    for (const y of [chao - 30, chao - 92]) { R(bx, y, 100, 8, '#5a6a8a'); R(bx + 2, y - 6, 96, 6, '#c9ced9'); R(bx + 4, y - 10, 16, 6, '#eef0f8'); }
  }
  const pct = lerp(21, 18, clamp(k / 0.8)), ruim = pct < 19.5;
  const px = TW / 2 - 40, py = 40; R(px, py, 80, 44, '#0c0a1c'); R(px, py, 80, 3, '#3a3f5c');
  R(px + 6, py + 30, 68, 8, '#2a2140'); R(px + 6, py + 30, 68 * (pct - 15) / 6, 8, ruim ? (Math.floor(t * 4) % 2 ? COR.alerta : '#7a2a2a') : pct < 20.5 ? '#ffc83d' : COR.ok);
  for (const [x, y] of [[170, chao - 92], [60, chao - 92], [180, chao - 30]]) { R(x - 6, y - 14, 12, 9, '#e0ac7e'); R(x - 6, y - 15, 12, 3, '#5a3825'); }   // quem dorme
  const acorda = k > 0.55, c = colonoQualquer(340);
  if (acorda) ator(c.pal, { x: 60, chao: chao - 30, dir: 1, agacha: 0.9, cabeca: -3, susto: true }, t, 2);
  else { R(54, chao - 44, 12, 9, '#e0ac7e'); R(54, chao - 45, 12, 3, '#5a3825'); }
  if (!acorda) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; tx.globalAlpha = 1 - q; texto('Z', (190 + q * 14) * TE, (chao - 110 - q * 30) * TE, 26, '#8fb8ff'); tx.globalAlpha = 1; }
  if (ruim && Math.floor(t * 3) % 2) { tx.globalAlpha = 0.12; R(0, 0, TW, TH, '#ff2a2a'); tx.globalAlpha = 1; }
  return () => { texto('OXIGÊNIO DA BASE', W / 2, 520, 38, '#ffffff', { maxW: W - 100 }); texto(pct.toFixed(1).replace('.', ',') + '%', W / 2, 640, 96, ruim ? COR.alerta : COR.ouro); };
}
function tomadaConvApaga(t, k) {
  // na casa de máquinas, de noite: o conversor funcionando; um estalo (faísca na janela da pilha), a hélice vai
  // parando, o laranja da pilha esfria até o cinza, sai uma fumacinha e a luz de status fica vermelha
  TREMOR = k > 0.25 && k < 0.32 ? 1.2 : 0;
  R(0, 0, TW, TH, '#1a1626'); for (let x = 0; x < TW; x += 54) R(x, 0, 2, TH * 0.72, '#24203a');
  const chao = TH * 0.72; R(0, chao, TW, TH - chao, '#262a3d');
  const liga = 1 - suave(clamp((k - 0.28) / 0.5)), mx = TW / 2 - 70;
  convMaquina(mx, chao, t, liga, { queimada: k > 0.28 ? 3 : -1 });
  if (k > 0.26 && k < 0.36) for (let i = 0; i < 9; i++) { const a = hashT(i + Math.floor(t * 30), 450) * Math.PI * 2; R(mx + 66 + Math.cos(a) * (4 + i * 2), chao - 50 + Math.sin(a) * (4 + i * 2), 2, 2, '#fff4a0'); }
  if (k > 0.35) for (let i = 0; i < 5; i++) { const q = (t * 0.4 + i / 5) % 1; tx.globalAlpha = 0.5 * (1 - q); R(mx + 60 + Math.sin(t + i) * 4, chao - 96 - q * 60, 8 + q * 8, 6, '#6b6f86'); tx.globalAlpha = 1; }
  const desligada = k > 0.7;
  return () => { texto(desligada ? 'O CONVERSOR APAGOU' : 'A MÁQUINA DO AR', W / 2, 260, 44, desligada ? COR.alerta : '#ffffff', { maxW: W - 100 }); if (desligada) texto('3:47 DA MADRUGADA', W / 2, 340, 30, '#8fb8ff'); };
}
function tomadaConvEletrodo(t, k) {
  // o herói passa a lanterna pela pilha de placas; o círculo da lupa mostra a placa do meio preta, rachada, com
  // fumacinha: o eletrodo queimado
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a1626');
  const chao = TH * 0.74; R(0, chao, TW, TH - chao, '#262a3d');
  const mx = 30; convMaquina(mx, chao, t, 0, { queimada: 3 });
  const h = heroiDaTomada(), hx = mx + 176;
  const varre = Math.sin(t * 1.8) * 22, luz = { x: mx + 66, y: chao - 50 + (k > 0.5 ? 0 : varre) };
  const r = ator(h.pal, { x: hx, chao, dir: -1, maoF: { x: hx - 30, y: chao - 70 } }, t, 3);
  R(r.maoF.x - 10, r.maoF.y - 3, 12, 6, '#ffc83d');
  tx.globalAlpha = 0.25; tx.fillStyle = '#fff4c8'; tx.beginPath(); tx.moveTo(r.maoF.x - 10, r.maoF.y); tx.lineTo(luz.x - 14, luz.y - 12); tx.lineTo(luz.x - 14, luz.y + 12); tx.fill(); tx.globalAlpha = 1;
  if (k > 0.45) {   // a lupa na placa queimada
    const lx = TW * 0.5, ly = TH * 0.28, rr = 58, a = saida(clamp((k - 0.45) / 0.12));
    tx.save(); tx.beginPath(); tx.arc(lx, ly, Math.max(1, rr * a), 0, Math.PI * 2); tx.clip();
    R(lx - rr, ly - rr, rr * 2, rr * 2, '#1b1530');
    R(lx - rr, ly - 40, rr * 2, 16, '#8a8a96'); R(lx - rr, ly + 24, rr * 2, 16, '#8a8a96');
    R(lx - rr, ly - 8, rr * 2, 16, '#2a1a14'); seg({ x: lx - 20, y: ly - 6 }, { x: lx + 4, y: ly + 6 }, 2, '#000000'); seg({ x: lx + 4, y: ly + 6 }, { x: lx + 18, y: ly - 4 }, 2, '#000000');
    for (let i = 0; i < 4; i++) { const q = (t * 0.6 + i / 4) % 1; tx.globalAlpha = 0.6 * (1 - q); R(lx - 6 + i * 4, ly - 10 - q * 30, 5, 5, '#6b6f86'); tx.globalAlpha = 1; }
    tx.restore();
    tx.strokeStyle = '#c9ced9'; tx.lineWidth = 5; tx.beginPath(); tx.arc(lx, ly, Math.max(1, rr * a), 0, Math.PI * 2); tx.stroke();
  }
  return () => { texto(k > 0.45 ? 'ELETRODO QUEIMADO!' : 'PROCURANDO O DEFEITO', W / 2, 1500, 40, k > 0.45 ? COR.alerta : '#ffffff', { maxW: W - 100 }); texto(h.nome.toUpperCase(), W / 2, 1580, 30, COR.agua, { maxW: W - 100 }); };
}
function tomadaConvTroca(t, k) {
  // o herói puxa a placa preta pela alça (sai da pilha), pega a nova na maleta de reserva (a placa clara com a
  // etiqueta), desliza no lugar e fecha a trava
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a1626');
  const chao = TH * 0.74; R(0, chao, TW, TH - chao, '#262a3d');
  const mx = 30, sai = clamp(k / 0.3), pega = clamp((k - 0.35) / 0.25), poe = clamp((k - 0.62) / 0.25);
  const lugar = { x: mx + 66, y: chao - 76 + 3 * 7.5 + 2 };
  convMaquina(mx, chao, t, 0, poe >= 1 ? { nova: 3 } : { falta: 3 });
  const mlx = TW - 66; R(mlx, chao - 26, 56, 26, '#3a5a8a'); R(mlx, chao - 26, 56, 4, '#5a7aaa'); R(mlx + 22, chao - 32, 12, 6, '#2a3a5a');   // a maleta
  if (pega < 0.4) R(mlx + 10, chao - 18, 36, 4, '#ffe6a0');
  const h = heroiDaTomada(), hx = mx + 176;
  let mao, placa = null;
  if (sai < 1) { mao = { x: lerp(lugar.x + 18, lugar.x + 70, suave(sai)), y: lugar.y }; placa = { x: mao.x - 34, y: lugar.y, cor: '#2a1a14' }; }
  else if (pega < 1) { mao = { x: lerp(mlx + 28, mlx + 20, suave(pega)), y: lerp(chao - 40, chao - 60, suave(pega)) }; if (pega > 0.4) placa = { x: mao.x - 30, y: mao.y, cor: '#ffe6a0' }; }
  else { mao = { x: lerp(lugar.x + 70, lugar.x + 18, suave(poe)), y: lugar.y }; if (poe < 1) placa = { x: mao.x - 34, y: lugar.y, cor: '#ffe6a0' }; }
  ator(h.pal, { x: hx, chao, dir: -1, maoF: mao, alegre: poe >= 1 }, t, 3);
  if (placa) { R(placa.x, placa.y - 2, 34, 5, placa.cor); if (placa.cor === '#ffe6a0') R(placa.x + 2, placa.y - 2, 6, 5, '#3fd0c9'); }
  if (sai >= 1) R(mx + 128, chao - 4, 34, 4, '#2a1a14');   // a queimada largada no chão
  if (poe >= 1) R(mx + 44, chao - 80, 4, 58, '#ffc83d');   // a trava fechada
  return () => { texto(poe >= 1 ? 'TRAVADO!' : pega > 0 ? 'A PEÇA RESERVA' : 'SAI A QUEIMADA', W / 2, 260, 46, poe >= 1 ? COR.ok : '#ffffff', { maxW: W - 100 }); };
}
function tomadaConvRespira(t, k) {
  // a máquina religa: a hélice volta a girar, a pilha esquenta do cinza ao laranja, as bolinhas de oxigênio saem pelo
  // cano; embaixo, no dormitório, o O2 sobe (18 → 21%) e os colonos respiram fundo e sorriem
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a1626');
  const meio = TH * 0.42; R(0, meio, TW, 6, '#262a3d');
  convMaquina(TW / 2 - 80, meio, t, suave(clamp(k / 0.4)), { nova: 3 });
  R(0, meio + 6, TW, TH - meio, '#141a30');
  const ch2 = TH * 0.94; R(0, ch2, TW, TH - ch2, '#202640');
  const pct = lerp(18, 21, clamp((k - 0.2) / 0.6)), bom = pct > 20.5;
  const px = TW / 2 - 40, py = meio + 24; R(px, py, 80, 44, '#0c0a1c');
  R(px + 6, py + 30, 68, 8, '#2a2140'); R(px + 6, py + 30, 68 * (pct - 15) / 6, 8, bom ? COR.ok : '#ffc83d');
  for (let i = 0; i < 4; i++) {
    const c = colonoQualquer(350 + i), x = 34 + i * 62, inspira = Math.sin(t * 1.6 + i) * 0.5 + 0.5;
    ator(c.pal, { x, chao: ch2, dir: i % 2 ? -1 : 1, alegre: bom, cabeca: bom ? -3 * inspira : 0 }, t, 2.4);
  }
  return () => { texto(bom ? 'TODO MUNDO RESPIRA!' : 'OXIGÊNIO SUBINDO', W / 2, 220, 44, bom ? COR.ok : COR.agua, { maxW: W - 100 }); texto(pct.toFixed(1).replace('.', ',') + '%', W / 2, (meio + 100) * TE, 70, bom ? COR.ok : COR.ouro); };
}
// ---------------------------------------------------------------- ep. 18: marco dos 50 colonos (festa)
function tomadaMarco(t, k, cena) {
  // fim de tarde virando noite: a silhueta da colônia (módulo, estufa, antena, cápsulas) lá atrás; na praça a multidão
  // de colonos pula e acena; os fogos sobem do módulo e estouram em cores; confete cai; o contador vira 49 → 50 → 51
  TREMOR = 0;
  const g = tx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, '#1a1236'); g.addColorStop(0.5, '#5a2a52'); g.addColorStop(1, '#d9774a');
  tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 40; i++) R(hashT(i, 460) * TW, hashT(i, 461) * TH * 0.4, 1, 1, '#ffffff');
  const hor = TH * 0.62;
  tx.fillStyle = '#2a1424';   // a silhueta da colônia
  tx.beginPath(); tx.ellipse(TW * 0.5, hor, 46, 30, 0, Math.PI, 0); tx.fill();
  tx.beginPath(); tx.ellipse(TW * 0.2, hor, 26, 16, 0, Math.PI, 0); tx.fill();
  tx.beginPath(); tx.ellipse(TW * 0.82, hor, 22, 14, 0, Math.PI, 0); tx.fill();
  R(TW * 0.66, hor - 60, 3, 60, '#2a1424'); R(TW * 0.66 - 8, hor - 62, 18, 4, '#2a1424');
  for (let i = 0; i < 9; i++) { const x = 8 + i * 30; tx.beginPath(); tx.ellipse(x, hor, 8, 6, 0, Math.PI, 0); tx.fill(); }
  for (let i = 0; i < 12; i++) if (hashT(i, 462) > 0.4) R(8 + i * 22, hor - 6, 3, 2, '#ffe08a');   // janelas acesas
  R(0, hor, TW, TH - hor, '#7a3424');
  // os fogos: cada um sobe com um rastro e estoura num anel de faíscas que cai
  const CORES = ['#ffc83d', '#3fd0c9', '#ff4d6d', '#4ed37a', '#9b8cff', '#ffffff'];
  for (let f = 0; f < 6; f++) {
    const per = 1.6, q = ((t + f * 0.37) % per) / per, fx = 30 + hashT(f, 463) * (TW - 60), fy = 50 + hashT(f, 464) * 110;
    const cor = CORES[(f + Math.floor((t + f * 0.37) / per)) % CORES.length];
    if (q < 0.35) { const y = lerp(hor, fy, q / 0.35); R(fx, y, 2, 5, '#fff4c8'); tx.globalAlpha = 0.5; R(fx, y + 5, 2, 10, cor); tx.globalAlpha = 1; }
    else {
      const e = (q - 0.35) / 0.65;
      tx.globalAlpha = 1 - e;
      for (let a = 0; a < 14; a++) { const ang = (a / 14) * Math.PI * 2, r = 6 + e * 34; R(fx + Math.cos(ang) * r, fy + Math.sin(ang) * r + e * e * 14, 2, 2, cor); }
      tx.globalAlpha = 1;
    }
  }
  // a multidão: três fileiras de colonos pulando e acenando
  const n = 15;
  for (let i = 0; i < n; i++) {
    const fila = i % 3, x = 14 + ((i * 53) % (TW - 28)), chao = hor + 40 + fila * 34;
    const c = colonoQualquer(370 + i), pula = Math.max(0, Math.sin(t * 6 + i * 1.7)) * 8;
    ator(c.pal, { x, chao, dir: i % 2 ? -1 : 1, pulo: pula, alegre: true, maoF: { x: x + (i % 2 ? -8 : 8), y: chao - 58 - pula + Math.sin(t * 9 + i) * 3 } }, t, 2 + fila * 0.25);
  }
  for (let i = 0; i < 40; i++) {   // confete
    const q = (t * (0.25 + hashT(i, 465) * 0.3) + hashT(i, 466)) % 1;
    R(hashT(i, 467) * TW + Math.sin(t * 3 + i) * 6, q * TH, 2, 3, CORES[i % CORES.length]);
  }
  const marco = (cena && cena.marco) || 50, [de, para] = (cena && cena.contagem) || [marco - 1, marco + 1];
  const num = Math.round(lerp(de, para, clamp((k - 0.04) / 0.22)));
  return () => {
    texto(num >= marco ? 'MARCO HISTÓRICO!' : 'QUASE LÁ...', W / 2, 200, 44, COR.ouro, { maxW: W - 100 });
    texto(String(num), W / 2, 380, 170, num >= marco ? '#ffffff' : '#ffe9c8');
    texto('COLONOS', W / 2, 500, 50, COR.agua);
  };
}
// ---------------------------------------------------------------- ep. 16: tempestade de poeira global (problema do dia)
function tomadaTempMuralha(t, k) {
  // na planície: uma muralha marrom de poeira, alta como montanha, cresce no horizonte e avança; o sol vai
  // sumindo atrás dela e o dia vira noite ao meio-dia; os grãos chegam primeiro, voando na frente
  const avanca = suave(k), sol = 1 - clamp((k - 0.35) / 0.45);
  TREMOR = k * 0.6;
  ceuT(0.05 + k * 0.6, k * 0.3);
  tx.globalAlpha = sol; tx.fillStyle = '#fff4c8'; tx.beginPath(); tx.arc(TW * 0.3, TH * 0.22, 18, 0, Math.PI * 2); tx.fill(); tx.globalAlpha = 1;
  const topo = lerp(TH * 0.5, TH * 0.04, avanca), frente = lerp(TH * 0.52, TH * 0.66, avanca);
  for (let c = 0; c < 4; c++) {   // camadas da muralha, cada uma com a borda de cima fervendo
    tx.fillStyle = ['#7a4a34', '#8e5a3e', '#a86a44', '#b97c52'][c];
    tx.beginPath(); tx.moveTo(0, frente + c * 8);
    for (let x = 0; x <= TW; x += 6) tx.lineTo(x, topo + c * 26 - Math.abs(Math.sin(x * 0.05 + t * (1 + c * 0.3) + c)) * (20 + c * 4) - Math.sin(x * 0.013 + c) * 18);
    tx.lineTo(TW, frente + c * 8); tx.fill();
  }
  const chao = TH * 0.68;
  chaoT(chao, '#9a4a2e', '#7e3a24');
  for (let i = 0; i < 3; i++) { const x = 30 + i * 80; tx.fillStyle = '#e4e6f0'; tx.beginPath(); tx.arc(x + 20, chao + 4, 20, Math.PI, 0); tx.fill(); R(x + 15, chao - 6, 10, 8, k > 0.7 ? '#ffe58a' : '#9aa0b5'); }
  vento(t, Math.round(10 + k * 50), 0.8 + k * 2, '#c98a5e');
  if (k > 0.75) { tx.globalAlpha = (k - 0.75) * 2.4; R(0, 0, TW, TH, '#5a3424'); tx.globalAlpha = 1; }
  return () => {
    texto(k > 0.6 ? 'O DIA VIROU NOITE' : 'TEMPESTADE DE POEIRA!', W / 2, 250, 50, k > 0.6 ? '#ffffff' : COR.alerta, { maxW: W - 100 });
    texto(`SOL: ${Math.round(sol * 100)}%`, W / 2, 330, 36, COR.areia, { contorno: true });
  };
}
function tomadaTempPlaneta(t, k) {
  // da órbita: Marte girando; a mancha marrom nasce num ponto e se espalha por cima das crateras e dos polos até
  // cobrir o planeta quase todo; um pontinho azul marca a colônia, engolida no meio
  TREMOR = 0;
  R(0, 0, TW, TH, '#0a0818');
  for (let i = 0; i < 80; i++) R(hashT(i, 390) * TW, hashT(i, 391) * TH, 1, 1, i % 5 ? '#8a86a8' : '#ffffff');
  const cx = TW / 2, cy = TH * 0.52, rr = 100;
  tx.save(); tx.beginPath(); tx.arc(cx, cy, rr, 0, Math.PI * 2); tx.clip();
  R(cx - rr, cy - rr, rr * 2, rr * 2, '#c4643c');
  for (let i = 0; i < 14; i++) { const x = cx - rr + ((hashT(i, 392) * rr * 2 + t * 6) % (rr * 2)), y = cy - rr + hashT(i, 393) * rr * 2; tx.fillStyle = '#a24c30'; tx.beginPath(); tx.arc(x, y, 4 + hashT(i, 394) * 9, 0, Math.PI * 2); tx.fill(); }
  R(cx - rr, cy - rr, rr * 2, 16, '#f0e6e0'); R(cx - rr, cy + rr - 12, rr * 2, 12, '#f0e6e0');   // os polos
  const col = { x: cx + 20, y: cy + 10 };
  const espalha = saida(clamp(k / 0.85)) * rr * 2.3;
  for (let i = 0; i < 40; i++) {   // a tempestade: muitos borrões que crescem a partir do ponto de origem
    const a = hashT(i, 395) * Math.PI * 2, d = hashT(i, 396) * espalha * 0.75, r = 10 + hashT(i, 397) * 30 * (0.4 + k);
    tx.globalAlpha = 0.75; tx.fillStyle = i % 2 ? '#a8805e' : '#8e6a4e';
    tx.beginPath(); tx.arc(cx - 40 + Math.cos(a + t * 0.2) * d, cy - 30 + Math.sin(a + t * 0.2) * d, r, 0, Math.PI * 2); tx.fill();
  }
  tx.globalAlpha = 1;
  const g = tx.createRadialGradient(cx - 30, cy - 30, 10, cx, cy, rr);   // sombra de esfera
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); tx.fillStyle = g; tx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  tx.restore();
  R(col.x - 2, col.y - 2, 4, 4, Math.floor(t * 4) % 2 ? '#3fd0c9' : '#ffffff');
  if (k > 0.3) { tx.strokeStyle = '#3fd0c9'; tx.lineWidth = 1; tx.strokeRect(col.x - 8, col.y - 8, 16, 16); }
  return () => {
    texto('O PLANETA INTEIRO', W / 2, 250, 50, '#ffffff', { maxW: W - 100 });
    texto(`COBERTO: ${Math.round(clamp(k / 0.85) * 92)}%`, W / 2, 1560, 44, COR.alerta, { maxW: W - 100 });
  };
}
function tomadaTempEconomia(t, k) {
  // na sala de energia, à luz de emergência: o herói desce as alavancas uma a uma; cada uma apaga um prédio no
  // painel da colônia; só ficam verdes os essenciais (oxigênio, estufa, enfermaria, aquecedor)
  TREMOR = 0;
  R(0, 0, TW, TH, '#1a1428');
  tx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 3); R(0, 0, TW, TH, '#e04f5f'); tx.globalAlpha = 1;   // luz de emergência
  const piso = TH * 0.86; R(0, piso, TW, TH - piso, '#2a2236');
  // o painel com os prédios da colônia
  const px = 20, py = 60, itens = [['OXIGÊNIO', 1], ['LUZ DA PRAÇA', 0], ['ESTUFA', 1], ['OFICINA', 0], ['ENFERMARIA', 1], ['CANTINA', 0], ['AQUECEDOR', 1], ['ANTENA', 0]];
  R(px - 6, py - 6, TW - 28, itens.length * 24 + 12, '#3a2f63'); R(px - 3, py - 3, TW - 34, itens.length * 24 + 6, '#0a0a18');
  const desliga = clamp((k - 0.1) / 0.7) * 4;
  let n = 0;
  itens.forEach(([nome, vital], i) => {
    const y = py + i * 24, apagado = !vital && n++ < desliga;
    R(px + 4, y + 4, 12, 12, apagado ? '#3a3448' : vital ? '#4ed37a' : '#ffc83d');
    if (!apagado && vital) { tx.globalAlpha = 0.3; R(px + 1, y + 1, 18, 18, '#4ed37a'); tx.globalAlpha = 1; }
    for (let j = 0; j < nome.length; j++) R(px + 24 + j * 6, y + 8, 4, 4, apagado ? '#3a3448' : '#c9ced9');   // o "texto" do rótulo em blocos
  });
  // as alavancas na bancada e o herói descendo uma por vez
  const by = TH * 0.66; R(10, by, TW - 20, 10, '#6b6f86');
  for (let i = 0; i < 4; i++) { const x = 40 + i * 50, baixa = desliga > i + 0.5; R(x - 3, by - 2, 6, 6, '#2a2140'); seg({ x, y: by }, { x: x + (baixa ? 10 : -10), y: by - 22 }, 3, '#9aa0b5'); R(x + (baixa ? 8 : -12), by - 26, 6, 6, '#e04f5f'); }
  const h = heroiDaTomada(), at = Math.min(3, Math.floor(desliga)), ax = 40 + at * 50;
  ator(h.pal, { x: ax + 30, chao: piso, dir: -1, maoF: { x: ax + 4, y: by - 22 + ((t * 2) % 1) * 10 } }, t, 3.2);
  return () => { texto('MODO ECONOMIA', W / 2, 1130, 54, COR.ouro, { maxW: W - 100 }); texto('SÓ O ESSENCIAL LIGADO', W / 2, 1200, 30, COR.ok, { maxW: W - 100 }); };
}
function tomadaTempReserva(t, k) {
  // a colônia de noite, no meio da tempestade marrom: quase tudo apagado, só as janelas do essencial acesas;
  // em primeiro plano, a fileira de baterias: o nível cai e depois para, firme, e o mostrador fica verde
  TREMOR = 0.3;
  ceuT(0.8, 0.5);
  const chao = TH * 0.55;
  R(0, chao, TW, TH - chao, '#5a3424');
  for (let i = 0; i < 4; i++) { const x = 10 + i * 66; R(x, chao - 34, 50, 34, '#5a5a6a'); R(x + 18, chao - 26, 14, 10, i % 2 ? '#2a2236' : '#7ee8a8'); }
  vento(t, 70, 2.6, '#a8805e');
  const nivel = lerp(1, 0.42, saida(clamp(k / 0.55))), firme = k > 0.6;
  for (let i = 0; i < 5; i++) {   // as baterias em fila
    const bx = 18 + i * 48, by = TH * 0.66, bh = 110;
    R(bx, by, 38, bh, '#3a2f63'); R(bx + 12, by - 6, 14, 6, '#6b6f86');
    const h = (bh - 8) * nivel;
    R(bx + 4, by + 4 + (bh - 8 - h), 30, h, firme ? '#4ed37a' : nivel < 0.6 ? '#ffc83d' : '#3fd0c9');
    for (let j = 1; j < 5; j++) R(bx + 4, by + 4 + j * (bh - 8) / 5, 30, 1, '#1a1428');
  }
  return () => {
    texto(firme ? 'A RESERVA AGUENTA!' : 'RESERVA DE ENERGIA', W / 2, 250, 50, firme ? COR.ok : '#ffffff', { maxW: W - 100 });
    texto(`${Math.round(nivel * 100)}%`, W / 2, 340, 80, firme ? COR.ok : COR.ouro);
  };
}
function trechosDasEtapas(m, inteiro = false) {
  const ws = m.palavras || [], fi = ws.length ? ws[0].i : m.fala_inicio, ff = ws.length ? ws[ws.length - 1].f : m.fim;
  // com "respiros" (silêncio entre um passo e o outro, ep. 17) a fração do texto não é mais a do tempo: a troca
  // cai no começo da palavra que abre o passo seguinte, e o passo anterior fica com o silêncio para terminar
  let quando = (fr) => fi + fr * (ff - fi);
  if (m.respiros && ws.length && m.fala) {
    let pos = 0;
    const ps = ws.map((w) => { const i = m.fala.indexOf(w.p, pos); const q = i < 0 ? pos : i; pos = q + w.p.length; return q; });
    quando = (fr) => { const alvo = fr * m.fala.length, k = ps.findIndex((q) => q >= alvo - 1); return k < 0 ? ff : ws[k].i - 0.1; };
  }
  return (m.tomadas || []).map((e, j, arr) => [
    j === 0 ? (inteiro ? m.inicio : fi - 0.1) : quando(e.frac[0]),
    j === arr.length - 1 && (inteiro || e.frac[1] >= 0.99) ? m.fim - (inteiro ? 0 : 0.2) : quando(e.frac[1]),
    e.tipo]);
}
function prepararTomadas() {
  TOMADAS = [];
  // Instagram e TikTok: só tomadas exclusivas, e cada rede com a sua linguagem (o mesmo episódio, 2 vídeos diferentes)
  if (EP.curto === 'tiktok') { prepararTomadasTikTok(); return; }
  if (EP.curto) { prepararTomadasCurtas(); return; }
  const add = (ini, fim, tipo, cena) => { if (fim - ini > 0.8) TOMADAS.push({ ini, fim, tipo, cena }); };
  const prob = EP.cenas.find((c) => c.tipo === 'problema'), sol = EP.cenas.find((c) => c.tipo === 'solucao');
  const redNovo = EP.problema && EP.problema.id === 'redemoinho' && sol && /deita os pain/i.test(sol.fala);   // ep. 16
  const redemoinho = EP.problema && EP.problema.id === 'redemoinho' && !redNovo;
  const tempGlobal = EP.problema && EP.problema.id === 'tempestade-global' && sol && /economia/i.test(sol.fala);   // ep. 16
  const roboCarga = EP.problema && EP.problema.id === 'robo-carga-parado';
  const besCerca = EP.problema && EP.problema.id === 'besouros-ferrugem' && sol && /cerca/i.test(sol.fala);   // ep. 13
  const solarPo = EP.problema && EP.problema.id === 'paineis-poeira' && sol && /sacud/i.test(sol.fala);   // ep. 14
  const vermes = EP.problema && EP.problema.id === 'vermes-areia' && sol && /emissores/i.test(sol.fala);   // ep. 15
  const saudade = EP.problema && EP.problema.id === 'saudade-terra';   // ep. 17
  const conv = EP.problema && EP.problema.id === 'conversor-oxigenio' && sol && /eletrodo/i.test(sol.fala);   // ep. 18
  const sal = EP.numero >= 19 && EP.problema && EP.problema.id === 'agua-percloratos';   // ep. 19
  const solar = EP.numero >= 20 && EP.problema && EP.problema.id === 'tempestade-solar';   // ep. 20 (arte nova)
  const extr = EP.numero >= 21 && EP.problema && EP.problema.id === 'extrator-gelo-travado';   // ep. 21 (arte nova)
  const lag = EP.numero >= 22 && EP.problema && EP.problema.id === 'rastejante-rubro';   // ep. 22 (fauna de Marte)
  const res23 = EP.problema && EP.problema.id === 'baliza-socorro';   // ep. 23 (resgate + o robô que acorda)
  const mad24 = EP.problema && EP.problema.id === 'robo-madrugada';   // ep. 24 (o robô sai de madrugada)
  const zero25 = EP.problema && EP.problema.id === 'escotilha-chiado';   // ep. 25 (a escotilha abre: o colono zero)
  if (prob && zero25) {   // "A escotilha abriu com um chiado... e saiu AR lá de dentro!" (1º quadro do vídeo)
    add(prob.inicio, prob.fim, 'zeroChiado', prob);
  } else if (prob && mad24) {   // "Três da manhã! O portão leste abriu sozinho. E o robô que acordou ontem saiu andando para o deserto."
    const er = palavraEm(prob, /^rob[ôo]/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.inicio, er - 0.45, 'madPortao', prob); add(er - 0.45, prob.fim, 'madDeserto', prob);
  } else if (prob && res23) {   // "Pedido de socorro! O VinnY e o Batata chamaram do deserto. E, no mesmo dia, um robô da colônia acordou sozinho!"
    const mm = palavraEm(prob, /^mesmo/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.55;
    add(prob.inicio, mm - 0.35, 'socorroRadio', prob); add(mm - 0.35, prob.fim, 'roboOlhos', prob);
  } else if (prob && lag) {   // "Ataque selvagem! Um Rastejante Rubro, caçador de seis patas dos cânions, está rondando a colônia, atraído pelo calor das casas."
    const at = palavraEm(prob, /^atra/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.7;
    add(prob.inicio, at - 0.2, 'rubRonda', prob); add(at - 0.2, prob.fim, 'rubCalor', prob);
  } else if (prob && extr) {   // "Falta de água! O extrator de gelo parou a dois metros de profundidade. A reserva de água começa a baixar."
    const rs = palavraEm(prob, /^reserva/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.inicio, rs - 0.3, 'extTrava', prob); add(rs - 0.3, prob.fim, 'extReserva', prob);
  } else if (prob && solar) {   // "Alerta de clima! O Sol cuspiu uma tempestade de radiação. Marte não tem campo magnético para nos proteger."
    const mt = palavraEm(prob, /^marte$/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.55;
    add(prob.inicio, mt - 0.1, 'solCospe', prob); add(mt - 0.1, prob.fim, 'solSemEscudo', prob);
  } else if (prob && sal) {   // "Alerta: tem veneno na água! O sensor achou percloratos, um sal tóxico do solo de Marte. Ninguém bebe nada!"
    const um = palavraEm(prob, /^um$/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.5;
    add(prob.inicio, um - 0.1, 'aguaSensor', prob); add(um - 0.1, prob.fim, 'aguaSal', prob);
  } else if (prob && conv) {   // "O oxigênio da base está caindo. A máquina que fabrica o nosso ar apagou durante a madrugada."
    const mq = palavraEm(prob, /^m[aá]quina/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.55;
    add(prob.fala_inicio + 0.3, mq - 0.3, 'convQueda', prob); add(mq - 0.3, prob.fim - 0.2, 'convApaga', prob);
  } else if (prob && tempGlobal) {   // "Tempestade de poeira! Pode durar semanas e cobrir o planeta inteiro."
    const co = palavraEm(prob, /^cobrir/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.fala_inicio + 0.3, co - 0.4, 'tempMuralha', prob); add(co - 0.4, prob.fim - 0.2, 'tempPlaneta', prob);
  } else if (prob && saudade) {   // "Nem todo problema é de máquina: muita gente acordou com saudade da Terra, da família e do céu azul."
    const sd = palavraEm(prob, /^saudade/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.5;
    add(prob.fala_inicio + 0.3, sd - 0.05, 'saudadeQuieta', prob); add(sd - 0.05, prob.fim - 0.2, 'saudadeCeu', prob);
  } else if (prob && redNovo) {   // "Um redemoinho de poeira nasceu nas dunas e está engolindo tudo pelo caminho, direto para a colônia."
    const en = palavraEm(prob, /^engolindo/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.55;
    add(prob.fala_inicio + 0.3, en - 0.4, 'redNasce', prob); add(en - 0.4, prob.fim - 0.2, 'redEngole', prob);
  } else if (prob && vermes) {   // "Rachaduras no solo e um barulho grave lá embaixo: vermes de areia rondando a colônia."
    const vm = palavraEm(prob, /^vermes/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.fala_inicio + 0.3, vm - 0.05, 'vermeRacha', prob); add(vm - 0.05, prob.fim - 0.2, 'vermeTunel', prob);
  } else if (prob && solarPo) {   // "A energia da Fazenda Solar caiu quarenta por cento. Uma camada de poeira cobriu os painéis."
    const en = palavraEm(prob, /^energia/i) ?? prob.fala_inicio + 0.8;
    const um = palavraEm(prob, /^uma$/i, en) ?? en + (prob.fim - en) * 0.55;
    add(en - 0.5, um - 0.05, 'solarQueda', prob); add(um - 0.05, prob.fim - 0.2, 'solarPoeira', prob);
  } else if (prob && besCerca) {   // "Os sensores mostram milhares de pontinhos se mexendo: besouros-de-ferrugem, famintos por metal."
    const bs = palavraEm(prob, /^besouros/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.fala_inicio + 0.3, bs - 0.05, 'besRadar', prob); add(bs - 0.05, prob.fim - 0.2, 'besCabo', prob);
  } else if (prob && redemoinho) add(prob.fala_inicio + 0.9, prob.fim - 0.2, 'redemoinho', prob);
  else if (prob && roboCarga) {   // "Um dos robôs de carga travou no meio do caminho. Poeira dentro das juntas das rodas."
    const po = palavraEm(prob, /^poeira/i) ?? prob.fala_inicio + (prob.fim - prob.fala_inicio) * 0.6;
    add(prob.fala_inicio + 0.3, po - 0.05, 'roboTrava', prob); add(po - 0.05, prob.fim - 0.2, 'roboJunta', prob);
  } else if (prob) {
    const a = prob.fala_inicio + 1.4, d = prob.fim - a;
    add(a, a + d * 0.45, 'monitor', prob); add(a + d * 0.45, prob.fim - 0.25, ehVentania() ? 'ventania' : 'alarme', prob);
  }
  if (sol && zero25) {   // "{heroi} desce primeiro pela escada, devagar, do jeito que vocês pediram."
    add(sol.inicio, sol.fim, 'zeroDesce', sol);
  } else if (sol && mad24) {   // "Agora, o problema do dia! {heroi} liga os faróis e segue as pegadas do robô. Oitenta graus abaixo de zero, e ele não diminui o passo."
    const oi = palavraEm(sol, /^oitenta/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.62;
    add(sol.inicio, oi - 0.15, 'madPegadas', sol); add(oi - 0.15, sol.fim, 'madFrio', sol);
  } else if (sol && res23) {   // "{Enzo} sai para o resgate, com o Daniel Silva. Faróis acesos, portão aberto, rumo ao norte: 45 km de deserto. O resgate continua…"
    const fa = palavraEm(sol, /^far[óo]is/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.4;
    const qk = palavraEm(sol, /^quarenta/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.62;
    add(sol.inicio, fa - 0.15, 'resgGaragem', sol); add(fa - 0.15, qk - 0.1, 'resgPortao', sol); add(qk - 0.1, sol.fim, 'resgDeserto', sol);
  } else if (sol && lag && /contra-ataque/i.test(sol.fala)) {   // "{heroi} comanda o contra-ataque: holofotes piscando… e o rover avançando de faróis acesos. Cego de tanta luz, o bicho recua para o cânion."
    const rv = palavraEm(sol, /^rover/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.5;
    const cg = palavraEm(sol, /^cego/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.72;
    add(sol.fala_inicio + 0.6, rv - 0.5, 'rubLuzes', sol); add(rv - 0.5, cg - 0.1, 'rubRover', sol); add(cg - 0.1, sol.fim, 'rubFoge', sol);
  } else if (sol && extr && /diamante/i.test(sol.fala)) {   // "{heroi} troca a ponta da broca por uma de diamante. Rocha marciana nenhuma segura agora."
    const ro = palavraEm(sol, /^rocha/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.62;
    add(sol.fala_inicio + 0.6, ro - 0.2, 'brocaTroca', sol); add(ro - 0.2, sol.fim, 'brocaFura', sol);
  } else if (sol && solar) {   // "{heroi} conta todo mundo dentro do abrigo e fecha a porta. A radiação passa, e a colônia está inteira."
    const ct = palavraEm(sol, /^conta$/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.35;
    const rd = palavraEm(sol, /^radia/i, ct) ?? ct + (sol.fim - ct) * 0.55;
    add(ct - 1.0, rd - 0.3, 'abrigoConta', sol); add(rd - 0.3, sol.fim, 'abrigoPassa', sol);
  } else if (sol && sal) {   // "{heroi} monta um filtro de carvão e resina: o sal fica preso, e a água sai limpa."
    const mo = palavraEm(sol, /^monta/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.4, sl = palavraEm(sol, /^sal$/i, mo) ?? mo + (sol.fim - mo) * 0.5;
    add(mo - 1.2, sl - 0.3, 'filtroMonta', sol); add(sl - 0.3, sol.fim, 'filtroLimpa', sol);
  } else if (sol && conv) {   // "{heroi} descobre um eletrodo queimado, troca pela peça reserva e religa o conversor. Todo mundo respira aliviado."
    const ds = palavraEm(sol, /^descobre/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.35;
    const tr = palavraEm(sol, /^troca/i, ds) ?? ds + (sol.fim - ds) * 0.35;
    const td = palavraEm(sol, /^todo$/i, tr) ?? tr + (sol.fim - tr) * 0.6;
    add(ds - 1.0, tr - 0.1, 'convEletrodo', sol); add(tr - 0.1, td - 0.2, 'convTroca', sol); add(td - 0.2, sol.fim - 0.2, 'convRespira', sol);
  } else if (sol && tempGlobal) {   // "{heroi} coloca a colônia em modo de economia: só o essencial fica ligado. A reserva aguenta."
    const a = palavraEm(sol, /^coloca/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.4;
    const rs = palavraEm(sol, /^reserva/i, a) ?? a + (sol.fim - a) * 0.7;
    add(a - 0.8, rs - 0.5, 'tempEconomia', sol); add(rs - 0.5, sol.fim - 0.2, 'tempReserva', sol);
  } else if (sol && saudade && /fotos/i.test(sol.fala)) {   // "{heroi} organiza uma noite de fotos da Terra na praça. Todo mundo conta uma história de casa..."
    const og = palavraEm(sol, /^organiza/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.25;
    const td = palavraEm(sol, /^todo$/i, og) ?? og + (sol.fim - og) * 0.5;
    add(og - 0.8, td - 0.3, 'saudadeTelao', sol); add(td - 0.3, sol.fim - 0.2, 'saudadeRoda', sol);
  } else if (sol && redNovo) {   // "{heroi} traça a rota do redemoinho no radar: ele vai passar bem em cima da Fazenda Solar. A equipe deita os painéis no chão, e o vento passa por cima sem levar nenhum."
    const tr = palavraEm(sol, /^tra[cç]a/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.3;
    const eq = palavraEm(sol, /^equipe/i, tr) ?? tr + (sol.fim - tr) * 0.5;
    const ve = palavraEm(sol, /^vento/i, eq) ?? eq + (sol.fim - eq) * 0.5;
    add(tr - 0.6, eq - 0.3, 'redRota', sol); add(eq - 0.3, ve - 0.3, 'redDeita', sol); add(ve - 0.3, sol.fim - 0.2, 'redPassa', sol);
  } else if (sol && redemoinho) {   // alerta no telescópio → corrida para dentro → abrigo tremendo → varrer a poeira
    const foco = sol.focos.find((f) => f.alvo.startsWith('colono:'));
    const a = Math.max(sol.fala_inicio + 1.2, foco ? foco.t + 0.9 : 0);
    const todo = palavraEm(sol, /^todo/i, a) ?? a + (sol.fim - a) * 0.4;
    const espera = palavraEm(sol, /^espera/i, todo) ?? todo + (sol.fim - todo) * 0.4;
    const depois = palavraEm(sol, /^depois/i, espera) ?? espera + (sol.fim - espera) * 0.5;
    add(a, todo - 0.1, 'alertaHeroi', sol); add(todo - 0.1, espera, 'corrida', sol);
    add(espera, depois - 0.05, 'abrigo', sol); add(depois - 0.05, sol.fim - 0.2, 'conserto', sol);
  } else if (sol && roboCarga) {   // "...reinstala o programa do robô e troca um sensor queimado. De volta ao trabalho."
    const a = palavraEm(sol, /^reinstala/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.45;
    const tr = palavraEm(sol, /^troca/i, a) ?? a + (sol.fim - a) * 0.4;
    const dv = palavraEm(sol, /^volta/i, tr) ?? tr + (sol.fim - tr) * 0.6;
    add(a - 1.2, tr - 0.05, 'roboPrograma', sol); add(tr - 0.05, dv - 0.4, 'roboSensor', sol); add(dv - 0.4, sol.fim - 0.2, 'roboVolta', sol);
  } else if (sol && vermes) {   // "{heroi} instala emissores de vibração na borda da colônia. Os vermes odeiam o barulho e vão embora."
    const a = palavraEm(sol, /^instala/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.4;
    const od = palavraEm(sol, /^vermes/i, a) ?? a + (sol.fim - a) * 0.55;
    add(a - 1.0, od - 0.3, 'vermeEmissor', sol); add(od - 0.3, sol.fim - 0.2, 'vermeFoge', sol);
  } else if (sol && solarPo) {   // "{heroi}, da equipe de ..., programa os painéis para inclinarem e sacudirem a poeira sozinhos. Problema resolvido de vez."
    const pg = palavraEm(sol, /^programa/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.45;
    const inc = palavraEm(sol, /^inclinar/i, pg) ?? pg + (sol.fim - pg) * 0.3;
    const pr = palavraEm(sol, /^problema/i, inc) ?? inc + (sol.fim - inc) * 0.65;
    add(pg - 1.4, inc - 0.1, 'solarPrograma', sol); add(inc - 0.1, pr - 0.05, 'solarSacode', sol); add(pr - 0.05, sol.fim - 0.2, 'solarCarga', sol);
  } else if (sol && besCerca) {   // "{heroi} liga uma cerca de baixa voltagem em volta dos cabos. Os besouros dão meia-volta."
    const a = palavraEm(sol, /^liga/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.45;
    const os = palavraEm(sol, /^besouros/i, a) ?? a + (sol.fim - a) * 0.6;
    add(a - 1.0, os - 0.3, 'besCerca', sol); add(os - 0.3, sol.fim - 0.2, 'besVolta', sol);
  } else if (sol && ehVentania()) {   // "amarra as lonas com cabo de aço e fecha as persianas de metal"
    const a = palavraEm(sol, /^amarra/i) ?? sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.3;
    const f = palavraEm(sol, /^fecha/i, a) ?? a + (sol.fim - a) * 0.55;
    add(a - 0.2, f - 0.1, 'amarraLona', sol); add(f - 0.1, sol.fim - 0.2, 'persiana', sol);
  } else if (sol) {
    const a = sol.fala_inicio + (sol.fim - sol.fala_inicio) * 0.3, d = sol.fim - a;
    add(a, a + d * 0.68, 'conserto', sol); add(a + d * 0.68, sol.fim - 0.2, 'objeto', sol);
  }
  // resultado do "mapear as dunas" (SIM): rover → marcas de pneu → (mapa atualizado, no mapa) → colonos no telão
  if (DUNAS_MAPA) {
    const r = DUNAS_MAPA.c;
    const rover = palavraEm(r, /^rover/i) ?? r.fala_inicio + 2;
    const mas = palavraEm(r, /^mas\b/i, rover) ?? rover + (DUNAS_MAPA.t0 - rover) * 0.5;
    const ninguem = palavraEm(r, /^ningu/i, DUNAS_MAPA.t0) ?? DUNAS_MAPA.t0 + 2.2;
    add(rover - 0.1, mas - 0.05, 'rover', r); add(mas - 0.05, DUNAS_MAPA.t0 - 0.05, 'marcas', r);
    add(Math.max(ninguem - 0.1, DUNAS_MAPA.t0 + 1.8), r.fim - 0.2, 'curiosos', r);
  }
  // Expedição Norte: o rover volta sozinho (cena 'expedicao', ep. 13): portão → gravação no painel
  const volta = EP.cenas.find((c) => c.tipo === 'expedicao' && (c.tomadas || []).length);
  if (volta) for (const [ini, fim, tipo] of trechosDasEtapas(volta)) add(ini, fim, tipo, volta);
  // reforma do módulo de pouso (votação 'pintar-modulo' = SIM, ep. 13): jato de areia → spray azul → módulo pronto
  const reforma = EP.cenas.find((c) => c.tipo === 'reforma' && (c.tomadas || []).length);
  if (reforma) for (const [ini, fim, tipo] of trechosDasEtapas(reforma)) add(ini, fim, tipo, reforma);
  // a decisão da votação virando ação no mesmo episódio (votacoes.json cena_sim/cena_nao; ep. 14: o vazamento de água)
  const decisao = EP.cenas.find((c) => c.tipo === 'decisao' && (c.tomadas || []).length);
  if (decisao) for (const [ini, fim, tipo] of trechosDasEtapas(decisao)) add(ini, fim, tipo, decisao);
  // resultado SIM da expedição pro norte: travessia seguindo as marcas → acampamento ("Eles montaram acampamento")
  const exp = EP.cenas.find((c) => c.tipo === 'resultado' && c.votacao && c.votacao.id === 'expedicao-norte' && c.votacao.resultado === 'sim');
  if (exp) {
    const rover = palavraEm(exp, /^rover/i) ?? exp.fala_inicio + (exp.fim - exp.fala_inicio) * 0.3;
    const eles = palavraEm(exp, /^eles/i, rover) ?? rover + (exp.fim - rover) * 0.6;
    add(rover - 0.4, eles - 0.05, 'expTravessia', exp); add(eles - 0.05, exp.fim - 0.2, 'expAcampamento', exp);
  }
  if (FUND && (FUND.c.tomadas || []).length) {   // fundação exclusiva da obra: cada etapa no seu trecho da fala
    const f = FUND.c, ws = f.palavras || [], fi = ws.length ? ws[0].i : f.fala_inicio, ff = ws.length ? ws[ws.length - 1].f : f.fim;
    f.tomadas.forEach((e, j, arr) => add(fi + e.frac[0] * (ff - fi) - 0.15,
      j === arr.length - 1 ? fi + e.frac[1] * (ff - fi) + 0.2 : fi + arr[j + 1].frac[0] * (ff - fi) - 0.15, e.tipo, f));
  } else if (FUND) add(FUND.ini, FUND.fim, 'fundacao', FUND.c);
  // refino (ep. 8): chegada de quem entrou, batismo da cratera, resultado do telescópio, inauguração e assembleia
  const pm = EP.cenas.find((c) => c.tipo === 'populacao' && c.marco);   // marco dos 50/100... colonos: festa
  if (pm) add(pm.fala_inicio + 0.1, pm.fim - 0.2, 'marco', pm);
  const bv = EP.cenas.find((c) => c.tipo === 'boas_vindas');
  const BV_DO_EP = { 12: 'boasVindasRover', 19: 'portaCofre' };
  const and = EP.numero >= 19 && EP.cenas.find((c) => c.tipo === 'andarilhos');
  if (and) add(and.inicio, and.fim, 'filaComentarios', and);
  if (bv) add(bv.fala_inicio + 0.2, (palavraEm(bv, /^procur/i, bv.fala_inicio + 1) ?? palavraEm(bv, /^casa/i, bv.fala_inicio + 1) ?? bv.fim) - 0.35, BV_DO_EP[EP.numero] || 'boasVindas', bv);
  const cr = EP.cenas.find((c) => c.tipo === 'cratera');
  if (cr) { const f = (cr.focos || []).find((x) => x.alvo.startsWith('cratera:')); add(cr.fala_inicio + 0.3, (f ? f.t : cr.fim) - 0.1, 'cratera', cr); }
  const res = EP.cenas.find((c) => c.tipo === 'resultado' && c.votacao && c.votacao.id === 'telescopio' && c.votacao.resultado === 'sim');
  if (res) {
    const teto = palavraEm(res, /^teto/i) ?? res.fala_inicio + (res.fim - res.fala_inicio) * 0.4;
    const entao = palavraEm(res, /^ent[aã]o/i, teto) ?? teto + (res.fim - teto) * 0.4;
    add(teto - 0.6, entao - 0.05, 'telescopioTeto', res); add(entao - 0.05, res.fim - 0.2, 'plantaComando', res);
  }
  const mod = EP.cenas.find((c) => c.tipo === 'resultado' && c.votacao && c.votacao.id === 'pintar-modulo' && c.votacao.resultado === 'sim');
  if (mod) add((palavraEm(mod, /^assim/i) ?? mod.fala_inicio + 1.5) - 0.2, mod.fim - 0.2, 'moduloPlano', mod);
  // falas da missão que contam uma ação ganham a animação dela (não só o boneco andando no mapa)
  for (const m of EP.cenas.filter((c) => c.tipo === 'missao' && c.acao !== 'ligar')) {
    if (/amostra/i.test(m.fala) && !(m.tomadas || []).length && !TOMADAS.some((x) => x.cena === m)) add(m.fala_inicio + 0.2, m.fim - 0.2, 'amostra', m);
  }
  const lig = EP.cenas.find((c) => c.tipo === 'missao' && c.acao === 'ligar');
  if (lig && (lig.tomadas || []).length) for (const [ini, fim, tipo] of trechosDasEtapas(lig)) add(ini, fim, tipo, lig);
  else if (lig) add(lig.fala_inicio + 0.1, lig.fim - 0.2, 'inauguracao', lig);
  // fim do dia sem obra nova: a equipe descansa (ep. 17, a fundação da próxima ficou para o episódio seguinte)
  for (const m of EP.cenas.filter((c) => c.tipo === 'missao' && (c.acao === 'descansar' || c.acao === 'estudar') && (c.tomadas || []).length))
    for (const [ini, fim, tipo] of trechosDasEtapas(m, true)) add(ini, fim, tipo, m);
  const vt = EP.cenas.find((c) => c.tipo === 'votacao');
  if (vt && vt.votacao && vt.votacao.id === 'gerador-gelo') add(vt.inicio, vt.fim, 'votaGelo', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'explorar-cratera-noite' && EP.numero >= 20) add(vt.inicio, vt.fim, 'crateraLuz', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'seguir-robo') add(vt.inicio, vt.fim, 'votaLeste', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'abrir-escotilha') add(vt.inicio, vt.fim, 'votaEscotilha', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'abrir-porta-zero') add(vt.inicio, vt.fim, 'votaPortaZero', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'estudar-pedra') add(vt.inicio, vt.fim, 'pedraVota', vt);
  else if (vt && vt.votacao && vt.votacao.id === 'sinal-nave') add(vt.fala_inicio + 0.2, vt.fim - 0.2, 'sinalCeu', vt);
  else if (vt) add(vt.fala_inicio + 0.3, (palavraEm(vt, /^escreve/i, vt.fala_inicio + 2) ?? vt.fim) - 0.2, 'assembleia', vt);
  const ped = EP.cenas.find((c) => c.tipo === 'pedido');   // ep. 21: a missão secreta do noah ganhou cena própria
  if (ped && EP.numero === 21) add(ped.fala_inicio + 0.2, ped.fim - 0.1, 'pedidoNoah', ped);
  // Correio da colônia: uma tomada só do primeiro ao último comentário respondido (o estúdio não corta no meio)
  const correio = EP.cenas.filter((c) => c.tipo === 'correio');
  if (correio.length) add(correio[0].inicio + 0.25, correio[correio.length - 1].fim - 0.15, 'correio', correio[0]);
  const constr = EP.cenas.filter((c) => c.tipo === 'missao' && c.acao === 'construir');
  const comEtapa = constr.filter((c) => (c.tomadas || []).length);
  for (const m of comEtapa) for (const [ini, fim, tipo] of trechosDasEtapas(m)) add(ini, fim, tipo, m);
  const c = constr[Math.min(constr.length - 1, 1)] || constr[0];
  if (!comEtapa.length && c && !EP.cenas.some((x) => x.acao === 'plantar' && x === c)) add(c.inicio + (c.fim - c.inicio) * 0.2, c.fim - (c.fim - c.inicio) * 0.12, 'obra', c);
  // ep. 22+ (gancho primeiro): a tomada do problema ocupa o vídeo desde o 1º quadro (nada de mapa parado no começo)
  const p0 = EP.gancho_primeiro && EP.cenas[0] && EP.cenas[0].tipo === 'problema' ? EP.cenas[0] : null;
  if (p0) {
    const tp = TOMADAS.filter((x) => x.cena === p0).sort((a, b) => a.ini - b.ini)[0];
    if (tp) tp.ini = 0;
    else TOMADAS.push({ ini: 0, fim: p0.fim - 0.2, tipo: ehVentania() ? 'ventania' : 'alarme', cena: p0 });
  }
  planejarRitmo();
}
function tomadaEm(t) {
  const ins = EP.ritmo ? INSERTOS.find((x) => t >= x.ini && t < x.fim) : null;
  return ins || TOMADAS.find((x) => t >= x.ini && t < x.fim) || null;
}

function desenharTomada(tm, t) {
  if (window.CENAS_NOVAS && window.CENAS_NOVAS[tm.tipo]) { window.desenharCenaNova(tm, t); return; }   // arte nova (cenas_novas.js)
  const k = (t - tm.ini) / (tm.fim - tm.ini);
  CENA_TOMADA = tm.cena;
  tx.setTransform(1, 0, 0, 1, 0, 0);
  TREMOR = 0;
  const extraFn = { monitor: tomadaMonitor, alarme: tomadaAlarme, conserto: tomadaConserto, objeto: tomadaObjeto, obra: tomadaObra,
                  redemoinho: tomadaRedemoinho, alertaHeroi: tomadaAlertaHeroi, corrida: tomadaCorrida, abrigo: tomadaAbrigo,
                  rover: tomadaRover, marcas: tomadaMarcas, curiosos: tomadaCuriosos, fundacao: tomadaFundacao,
                  correio: tomadaCorreio, cRosto: curtoRosto, cFaisca: curtoFaisca, cCorredor: curtoCorredor,
                  cBroca: curtoBroca, cChegada: curtoChegada, tCCTV: ttCCTV, tCracha: ttCracha, tTimelapse: ttTimelapse,
                  tSinal: ttSinal, boasVindas: tomadaBoasVindas, cratera: tomadaCratera, telescopioTeto: tomadaTelescopioTeto,
                  plantaComando: tomadaPlantaComando, inauguracao: tomadaInauguracao, assembleia: tomadaAssembleia,
                  amostra: tomadaAmostra, ventania: tomadaVentania, amarraLona: tomadaAmarraLona, persiana: tomadaPersiana,
                  tVentania: comCCTV(tomadaVentania, 'CAM 01 · CANTEIRO'), tAmarra: comCCTV(tomadaAmarraLona, 'CAM 01 · CANTEIRO'),
                  tPersiana: comCCTV(tomadaPersiana, 'CAM 05 · VILAREJO'), tInauguracao: comCCTV(tomadaInauguracao, 'CAM 02 · EXTRATOR'),
                  cmdAranha: tomadaCmdAranha, cmdCasco: tomadaCmdCasco, cmdJanelas: tomadaCmdJanelas,
                  cmdPainel: tomadaCmdPainel, cmdCupula: tomadaCmdCupula, cmdTerra: tomadaCmdTerra,
                  oxiRolo: tomadaOxiRolo, oxiImpressora: tomadaOxiImpressora,
                  oxiCilindros: tomadaOxiCilindros, oxiCeramica: tomadaOxiCeramica, oxiTubos: tomadaOxiTubos,
                  oxiFiltro: tomadaOxiFiltro, oxiValvula: tomadaOxiValvula, oxiPrimeiroAr: tomadaOxiPrimeiroAr,
                  oficRodo: tomadaOficRodo, oficEstacas: tomadaOficEstacas,
                  oficParedes: tomadaOficParedes, oficTelhado: tomadaOficTelhado, oficPonte: tomadaOficPonte, oficTorque: tomadaOficTorque,
                  oficPrograma: tomadaOficPrograma, oficPortao: tomadaOficPortao, cantAspirador: tomadaCantAspirador, cantSacos: tomadaCantSacos,
                  roboTrava: tomadaRoboTrava, solarQueda: tomadaSolarQueda, solarPoeira: tomadaSolarPoeira, solarPrograma: tomadaSolarPrograma, solarSacode: tomadaSolarSacode, solarCarga: tomadaSolarCarga, roboJunta: tomadaRoboJunta, roboPrograma: tomadaRoboPrograma, roboSensor: tomadaRoboSensor, roboVolta: tomadaRoboVolta,
                  boasVindasRover: tomadaBoasVindasRover, moduloPlano: tomadaModuloPlano, sinalCeu: tomadaSinalCeu,
                  rosto: tomadaRosto,
                  expTravessia: tomadaExpTravessia, expAcampamento: tomadaExpAcampamento,
                  voltaRover: tomadaVoltaRover, voltaMensagem: tomadaVoltaMensagem,
                  modJato: tomadaModJato, modPinta: tomadaModPinta, modPronto: tomadaModPronto,
                  besRadar: tomadaBesRadar, besCabo: tomadaBesCabo, besCerca: tomadaBesCerca, besVolta: tomadaBesVolta,
                  cantTijolos: tomadaCantTijolos, cantBalao: tomadaCantBalao, cantChamine: tomadaCantChamine, cantFogao: tomadaCantFogao,
                  cantPlaca: tomadaCantPlaca, cantSalada: tomadaCantSalada, cantMesa: tomadaCantMesa, enfIma: tomadaEnfIma, enfBasalto: tomadaEnfBasalto,
                  vermeRacha: tomadaVermeRacha, vermeTunel: tomadaVermeTunel, vermeEmissor: tomadaVermeEmissor, vermeFoge: tomadaVermeFoge,
                  enfPlacas: tomadaEnfPlacas, enfFiltro: tomadaEnfFiltro, enfAgua: tomadaEnfAgua, enfIsola: tomadaEnfIsola, enfCruz: tomadaEnfCruz, enfScanner: tomadaEnfScanner,
                  aguaCano: tomadaAguaCano, aguaSolda: tomadaAguaSolda, aguaNivel: tomadaAguaNivel,
                  redNasce: tomadaRedNasce, redEngole: tomadaRedEngole, redRota: tomadaRedRota, redDeita: tomadaRedDeita, redPassa: tomadaRedPassa,
                  torreSobe: tomadaTorreSobe, torreBaixo: tomadaTorreBaixo, torreCima: tomadaTorreCima, torreTeste: tomadaTorreTeste,
                  tempMuralha: tomadaTempMuralha, tempPlaneta: tomadaTempPlaneta, tempEconomia: tomadaTempEconomia, tempReserva: tomadaTempReserva,
                  enfRemedios: tomadaEnfRemedios, enfAberta: tomadaEnfAberta, abrRaspa: tomadaAbrRaspa, abrFavo: tomadaAbrFavo,
                  escovaTurbo: tomadaEscovaTurbo, escovaLimpa: tomadaEscovaLimpa, escovaPromete: tomadaEscovaPromete,
                  abrSacos: tomadaAbrSacos, abrBalao: tomadaAbrBalao, abrCupula: tomadaAbrCupula, abrZigue: tomadaAbrZigue,
                  abrDosimetro: tomadaAbrDosimetro, abrSimulado: tomadaAbrSimulado, abrDescanso: tomadaAbrDescanso,
                  saudadeQuieta: tomadaSaudadeQuieta, saudadeCeu: tomadaSaudadeCeu, saudadeTelao: tomadaSaudadeTelao, saudadeRoda: tomadaSaudadeRoda,
                  labEco: tomadaLabEco, labMolas: tomadaLabMolas,
                  labArcos: tomadaLabArcos, labVidro: tomadaLabVidro, labBancada: tomadaLabBancada, labLuvas: tomadaLabLuvas, labTelescopio: tomadaLabTelescopio,
                  convQueda: tomadaConvQueda, convApaga: tomadaConvApaga, convEletrodo: tomadaConvEletrodo, convTroca: tomadaConvTroca, convRespira: tomadaConvRespira, marco: tomadaMarco };
  const fn = tm.tipo.startsWith('cctv:') ? comCCTV(extraFn[tm.tipo.slice(5)], 'CAM 03 · CANTEIRO') : extraFn[tm.tipo];
  const extra = fn(t, k, tm.cena, tm);
  tx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  // leve empurrão de câmera (dolly) durante a tomada; TREMOR sacode (vento, redemoinho, escavadeira)
  // modo ritmo: o enquadramento pula a cada bloco de legenda (corte seco de plano aberto → fechado)
  const enq = tm.laco ? enquadre(0, 'rosto') : enquadre(t, tm.tipo === 'rosto' ? 'rosto' : 'tomada');   // o fim enquadra igual ao 1º quadro
  const kz = tm.laco ? 0 : k, tt = tm.laco ? t - EP.duracao : t;   // no laço, o empurrão e o tremor batem com o 1º quadro
  const z = (1 + kz * 0.06 + (TREMOR ? 0.03 : 0)) * enq.z;
  const sx = (TREMOR ? (hashT(Math.floor(tt * 24 + 1000), 1) - 0.5) * TREMOR * 14 : 0) + enq.dx, sy = (TREMOR ? (hashT(Math.floor(tt * 24 + 1000), 2) - 0.5) * TREMOR * 14 : 0) + enq.dy;
  ctx.drawImage(tcv, 0, 0, TW, TH, W / 2 - (W * z) / 2 + sx, H / 2 - (H * z) / 2 + sy, W * z, H * z);
  // vinheta e linhas finas (cara de filme)
  ctx.drawImage(vinheta, 0, 0);
  if (extra) extra();
  // corte: um flash rápido na entrada
  const corte = tm.tipo === 'rosto' ? 0 : clamp(1 - (t - tm.ini) / 0.12);
  if (corte > 0) { ctx.globalAlpha = corte * 0.6; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

window.tomadaEm = tomadaEm;
window.desenharTomada = desenharTomada;
window.prepararTomadas = prepararTomadas;
