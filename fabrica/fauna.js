// GERADO por fabrica/sincronizar_predios.py a partir de lib/fauna.ts: NÃO edite aqui.
const FAUNA = (() => {
/**
 * FAUNA DE MARTE (dono, 17/12/2026): os desenhos das espécies de lib/fauna.json, no mesmo estilo da arte nova
 * (realista estilizada, 2D com visão em 3/4, luz de cima à esquerda e sombra para baixo à direita).
 *
 * Uma função por espécie: desenhar<Especie>(c, x, y, s, dir, t, o)
 *   c   = contexto 2D do canvas
 *   x,y = o ponto do chão embaixo do meio do bicho (onde ele pisa)
 *   s   = pixels por metro (no vídeo, de perto, uns 200; no mapa, 1 casa = 16 px ≈ 4 px por metro)
 *   dir = 1 olhando para a direita, -1 para a esquerda
 *   t   = tempo em segundos (respiração, passos)
 *   o   = estado: { anda 0..1 (velocidade do passo), corre, cava, enrola, calor (fossetas acesas), recua, pasta }
 * Com s pequeno (mapa), cada função desenha uma versão simplificada (LOD): poucas formas e nada de detalhe por quadro.
 *
 * O site importa daqui. Os episódios usam fabrica/fauna.js, que é GERADO deste arquivo (fabrica/sincronizar_predios.py).
 */

const _el = (c, x, y, rx, ry, cor, rot = 0) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); c.fill(); };
const _pol = (c, pts, cor) => { c.fillStyle = cor; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
const _ln = (c, x1, y1, x2, y2, l, cor) => { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const _linha = (c, pts, l, cor) => { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
const _sombra = (c, x, y, w, a = 0.3) => { c.save(); c.globalAlpha = a; _el(c, x + w * 0.08, y, w, w * 0.14, '#28100a'); c.restore(); };
const _h = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Pata articulada (quadril → joelho → pé), com o joelho para cima/fora. Devolve o pé. */
function _pata(c, qx, qy, px, py, alto, larg, cor, corEsc) {
  const jx = (qx + px) / 2, jy = Math.min(qy, py) - alto;
  _linha(c, [[qx, qy], [jx, jy], [px, py]], larg + 2, corEsc);
  _linha(c, [[qx, qy], [jx, jy], [px, py]], larg, cor);
  return { x: px, y: py };
}

// ------------------------------------------------------------------ ESCAVADOR MARCIANO (pequeno, 35 cm)
const FAUNA_ESCAVADOR = { corpo: '#a8552e', placa: '#c46a3a', placaLuz: '#e08c56', placaEsc: '#6e3018', garra: '#f2efe6', barriga: '#d9a074', olho: '#1b1530' };
function desenharEscavador(c, x, y, s, dir = 1, t = 0, o = {}) {
  const P = FAUNA_ESCAVADOR, L = 0.35 * s, Hh = 0.15 * s;
  if (s < 12) { _sombra(c, x, y, L * 0.5); _el(c, x, y - Hh * 0.5, L * 0.5, Hh * 0.55, P.placa); return; }   // LOD do mapa
  const enrola = o.enrola || 0, cava = o.cava || 0, anda = o.anda || 0;
  _sombra(c, x, y + 1, L * 0.6);
  c.save(); c.translate(x, y); c.scale(dir, 1);
  if (enrola > 0.5) {   // bola de placas
    const r = Hh * 0.9;
    _el(c, 0, -r, r, r, P.corpo);
    for (let i = 0; i < 5; i++) { c.strokeStyle = P.placaEsc; c.lineWidth = Math.max(1, s * 0.006); c.beginPath(); c.arc(0, -r, r * (0.35 + i * 0.15), -2.6, -0.2); c.stroke(); }
    _el(c, -r * 0.35, -r * 1.45, r * 0.35, r * 0.2, P.placaLuz);
    c.restore(); return;
  }
  const passo = t * (6 + anda * 8), bob = Math.sin(passo * 2) * Hh * 0.04 * (anda > 0 ? 1 : 0.3);
  // patas de trás e o corpo em faixas
  for (const [px, f] of [[-L * 0.28, 0], [L * 0.05, Math.PI]]) {
    const a = anda ? Math.sin(passo + f) * L * 0.06 : 0;
    _pata(c, px, -Hh * 0.35, px + a, 0, Hh * 0.05, Math.max(1.5, s * 0.022), P.placaEsc, '#3a1a0c');
  }
  c.save(); c.translate(0, -Hh * 0.55 + bob);
  _el(c, 0, Hh * 0.12, L * 0.47, Hh * 0.42, P.barriga);
  _el(c, 0, 0, L * 0.48, Hh * 0.5, P.corpo);
  for (let i = 0; i < 6; i++) {   // placas em faixa (telhas), cada uma com o lado iluminado em cima à esquerda
    const fx = -L * 0.36 + i * L * 0.13, fr = Hh * (0.5 - Math.abs(i - 2.5) * 0.04);
    c.fillStyle = P.placa; c.beginPath(); c.ellipse(fx, -fr * 0.05, L * 0.09, fr, 0, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(fx + L * 0.09, fr * 0.2); c.lineTo(fx - L * 0.09, fr * 0.2); c.fill();
    c.strokeStyle = P.placaEsc; c.lineWidth = Math.max(1, s * 0.004); c.beginPath(); c.ellipse(fx, -fr * 0.05, L * 0.09, fr, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    _el(c, fx - L * 0.03, -fr * 0.72, L * 0.03, fr * 0.12, P.placaLuz);
  }
  // cabeça: focinho pontudo, olho miúdo com película, bigodes sensores
  const fare = o.fareja ? Math.sin(t * 14) * Hh * 0.03 : 0;
  _pol(c, [[L * 0.36, -Hh * 0.3], [L * 0.62, -Hh * 0.02 + fare], [L * 0.6, Hh * 0.12 + fare], [L * 0.34, Hh * 0.3]], P.placa);
  _pol(c, [[L * 0.36, Hh * 0.05], [L * 0.6, Hh * 0.06 + fare], [L * 0.6, Hh * 0.12 + fare], [L * 0.34, Hh * 0.3]], P.placaEsc);
  _el(c, L * 0.62, Hh * 0.04 + fare, L * 0.022, Hh * 0.06, '#4a1e10');
  _el(c, L * 0.45, -Hh * 0.08, L * 0.022, L * 0.018, P.olho); _el(c, L * 0.445, -Hh * 0.095, L * 0.008, L * 0.006, 'rgba(255,255,255,0.7)');
  for (const k of [-1, 1]) _ln(c, L * 0.58, Hh * 0.04, L * 0.72, Hh * (0.04 + k * 0.12), Math.max(0.6, s * 0.002), 'rgba(255,230,200,0.7)');
  c.restore();
  // garras da frente (de quartzo): cavando alternado, ou paradas no chão
  for (const [j, f] of [[0, 0], [1, Math.PI]]) {
    const ca = cava ? Math.sin(t * 22 + f) : (anda ? Math.sin(passo + f) * 0.4 : 0);
    const qx = L * 0.25 + j * L * 0.04, qy = -Hh * 0.35, px = L * 0.42 + ca * L * 0.1, py = -Math.max(0, ca) * Hh * 0.25;
    _pata(c, qx, qy, px, py, Hh * 0.08, Math.max(1.5, s * 0.024), j ? P.placa : P.placaEsc, '#3a1a0c');
    for (let g = 0; g < 3; g++) _pol(c, [[px - L * 0.01, py], [px + L * 0.07, py + Hh * (0.02 + g * 0.05)], [px + L * 0.01, py + Hh * 0.06]], P.garra);
  }
  c.restore();
  if (cava) for (let i = 0; i < 10; i++) {   // areia voando para trás
    const q = (t * 2.4 + _h(i, 3)) % 1;
    c.globalAlpha = 1 - q; _el(c, x - dir * (L * 0.2 + q * L * 1.4), y - Hh * 0.3 - Math.sin(q * Math.PI) * Hh * 1.6, s * 0.012, s * 0.009, '#c98a5a');
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ RASTEJANTE RUBRO (predador, 6 m)
// (dono 17/12: "tem que parecer grande e muito mais perigoso") corpo baixo e musculoso, ombros altos, couraça com
// espinhos de osso, cicatrizes, rabo comprido com um ferrão em clava, seis patas grossas de garras pretas e curvas,
// cabeça larga em cunha: mandíbula que abre mostrando fileiras de dentes de quartzo, baba, dois olhos em fenda que
// brilham vermelho, fossetas de calor laranja e chifres para trás. Bafo de vapor no frio.
const FAUNA_RASTEJANTE = { corpo: '#8e2a1a', corpoLuz: '#bf4428', corpoEsc: '#5a160c', placa: '#3e100a', placaLuz: '#7a2416', osso: '#efe3c8', ossoEsc: '#b8a888', barriga: '#d89a72', garra: '#1a0a08', boca: '#3a0606', gengiva: '#a8384a', fosseta: '#ff9a3a', olho: '#ff3a2a' };
function desenharRastejante(c, x, y, s, dir = 1, t = 0, o = {}) {
  const P = FAUNA_RASTEJANTE, L = 6 * s, Hh = 1.6 * s, lw = (k) => Math.max(1, s * k);
  if (s < 12) { _sombra(c, x, y, L * 0.45); _el(c, x, y - Hh * 0.35, L * 0.4, Hh * 0.3, P.corpo); _el(c, x + dir * L * 0.4, y - Hh * 0.35, L * 0.07, Hh * 0.2, P.corpoLuz); return; }
  const anda = o.corre ? 1 : (o.anda || 0), passo = t * (o.corre ? 11 : 2.6 + anda * 3), recua = o.recua || 0, calor = o.calor ?? 0.5;
  const ameaca = o.ameaca ? 1 : 0, rug = ameaca ? 0.55 + 0.45 * Math.abs(Math.sin(t * 3)) : 0.12 + 0.06 * Math.sin(t * 1.3);
  _sombra(c, x, y + 2, L * 0.55, 0.38);
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(-recua * 0.18);
  const resp = Math.sin(t * 1.4) * Hh * 0.02;
  const cy = -Hh * 0.62 - recua * Hh * 0.15;   // linha do meio do corpo
  // --- patas: tripé alternado; coxa grossa, joelho com esporão, canela, pé com 3 garras curvas
  const pata = (qx, f, frente) => {
    const ph = passo + f + (frente ? Math.PI : 0), a = anda ? Math.sin(ph) : 0, lev = anda ? Math.max(0, Math.cos(ph)) * Hh * 0.16 : 0;
    const q = { x: qx, y: cy + Hh * 0.12 }, pe = { x: qx + (frente ? 1 : -1) * L * 0.05 + a * L * 0.06, y: -lev };
    const j = { x: (q.x + pe.x) / 2 + (frente ? L * 0.03 : -L * 0.03), y: cy - Hh * 0.08 };
    const cor = frente ? P.corpo : P.corpoEsc, larg = frente ? 0.34 : 0.3;
    _linha(c, [[q.x, q.y], [j.x, j.y]], lw(larg * 1.25) + 3, P.placa); _linha(c, [[q.x, q.y], [j.x, j.y]], lw(larg * 1.25), cor);
    _linha(c, [[j.x, j.y], [pe.x, pe.y]], lw(larg * 0.85) + 3, P.placa); _linha(c, [[j.x, j.y], [pe.x, pe.y]], lw(larg * 0.85), cor);
    if (frente) _ln(c, q.x - L * 0.01, q.y - Hh * 0.04, j.x - L * 0.01, j.y + Hh * 0.02, lw(0.03), P.corpoLuz);   // músculo iluminado
    _pol(c, [[j.x - L * 0.012, j.y], [j.x + L * 0.01, j.y - Hh * 0.18], [j.x + L * 0.016, j.y + Hh * 0.02]], P.osso);   // esporão do joelho
    _el(c, pe.x, pe.y - Hh * 0.04, L * 0.03, Hh * 0.06, cor);   // pé largo
    for (let g = 0; g < 3; g++) {   // garras pretas, curvas, para a frente
      const gx = pe.x + (g - 1) * L * 0.018;
      c.fillStyle = P.garra; c.beginPath(); c.moveTo(gx - L * 0.006, pe.y - Hh * 0.04); c.quadraticCurveTo(gx + L * 0.03, pe.y - Hh * 0.05, gx + L * 0.034, pe.y + Hh * 0.01); c.lineTo(gx + L * 0.004, pe.y); c.closePath(); c.fill();
    }
  };
  const pares = [[-L * 0.22, 0], [-L * 0.02, Math.PI], [L * 0.2, 0]];
  pares.forEach(([qx, f]) => pata(qx + L * 0.025, f, false));
  // --- rabo: comprido, em segmentos, termina num ferrão em clava com espinhos
  const rb = (q) => ({ x: -L * 0.3 - q * L * 0.34, y: cy - Hh * 0.02 + Math.sin(t * 1.8 + q * 2.6) * Hh * 0.1 * q - q * q * Hh * 0.25 });
  for (let i = 0; i < 16; i++) {
    const q = i / 16, a = rb(q), b = rb(q + 1 / 16), w = Hh * (0.36 * (1 - q) + 0.06);
    _linha(c, [[a.x, a.y], [b.x, b.y]], w + 3, P.placa); _linha(c, [[a.x, a.y], [b.x, b.y]], w, i % 2 ? P.corpo : P.corpoEsc);
    if (i % 2 === 0) _pol(c, [[a.x - L * 0.008, a.y - w * 0.4], [a.x - L * 0.004, a.y - w * 0.4 - Hh * 0.1 * (1 - q)], [a.x + L * 0.01, a.y - w * 0.4]], P.osso);
  }
  const fim = rb(1);
  _el(c, fim.x, fim.y, L * 0.025, Hh * 0.09, P.placa);
  for (const ang of [-2.4, -1.6, -0.8, 2.6, 3.3]) _pol(c, [[fim.x + Math.cos(ang) * L * 0.015, fim.y + Math.sin(ang) * Hh * 0.06], [fim.x + Math.cos(ang) * L * 0.05, fim.y + Math.sin(ang) * Hh * 0.18], [fim.x + Math.cos(ang + 0.35) * L * 0.015, fim.y + Math.sin(ang + 0.35) * Hh * 0.06]], P.osso);
  // --- corpo: barriga clara com dobras, dorso vermelho, ombros altos (corcunda de músculo) atrás da cabeça
  _el(c, 0, cy + Hh * 0.22, L * 0.34, Hh * 0.2, P.barriga);
  for (let i = 0; i < 7; i++) _ln(c, -L * 0.24 + i * L * 0.07, cy + Hh * 0.3, -L * 0.22 + i * L * 0.07, cy + Hh * 0.38, lw(0.025), 'rgba(120,50,30,0.5)');
  _el(c, 0, cy - resp, L * 0.36, Hh * 0.33, P.corpo);
  _el(c, L * 0.2, cy - Hh * 0.12 - resp, L * 0.14, Hh * 0.36, P.corpo);   // ombros
  _el(c, -L * 0.04, cy - Hh * 0.16 - resp, L * 0.3, Hh * 0.14, P.corpoLuz);
  _el(c, L * 0.19, cy - Hh * 0.3 - resp, L * 0.1, Hh * 0.12, P.corpoLuz);
  // couraça: placas escuras com borda iluminada e um espinho de osso em cada uma (maiores nos ombros)
  for (let i = 0; i < 9; i++) {
    const px = -L * 0.3 + i * L * 0.07, alto = Math.sin(((i + 0.5) / 9) * Math.PI) * 0.6 + (i >= 6 ? 0.35 : 0);
    const py = cy - Hh * (0.24 + alto * 0.14) - resp;
    _pol(c, [[px - L * 0.035, py + Hh * 0.08], [px - L * 0.02, py - Hh * 0.05], [px + L * 0.035, py - Hh * 0.04], [px + L * 0.04, py + Hh * 0.09]], P.placa);
    _ln(c, px - L * 0.02, py - Hh * 0.05, px + L * 0.035, py - Hh * 0.04, lw(0.025), P.placaLuz);
    const ea = Hh * (0.16 + alto * 0.26);
    _pol(c, [[px - L * 0.016, py - Hh * 0.03], [px - L * 0.03, py - Hh * 0.03 - ea], [px + L * 0.02, py - Hh * 0.03]], P.osso);
    _pol(c, [[px - L * 0.005, py - Hh * 0.03], [px - L * 0.03, py - Hh * 0.03 - ea], [px + L * 0.02, py - Hh * 0.03]], P.ossoEsc);
  }
  // manchas e cicatrizes (três riscos claros de garra no flanco)
  for (let i = 0; i < 22; i++) _el(c, -L * 0.3 + _h(i, 1) * L * 0.58, cy + Hh * (_h(i, 2) * 0.24 - 0.06), lw(0.035), lw(0.024), 'rgba(50,8,4,0.4)');
  for (let i = 0; i < 3; i++) _ln(c, -L * 0.1 + i * L * 0.025, cy - Hh * 0.08, -L * 0.06 + i * L * 0.025, cy + Hh * 0.12, lw(0.018), 'rgba(240,200,170,0.55)');
  pares.forEach(([qx, f]) => pata(qx, f, true));
  // --- cabeça: larga, em cunha, baixa e projetada para a frente
  const hx = L * 0.34, hy = cy - Hh * 0.06, bal = Math.sin(t * (o.fareja ? 4 : 1.1)) * Hh * 0.04;
  c.save(); c.translate(hx, hy + bal); c.rotate(-recua * 0.35 - rug * 0.12);
  const ab = rug * Hh * 0.32;   // abertura da boca
  // mandíbula de baixo (gira para baixo), com dentes
  c.save(); c.translate(-L * 0.02, Hh * 0.06); c.rotate(rug * 0.32);
  _pol(c, [[0, 0], [L * 0.15, -Hh * 0.02], [L * 0.16, Hh * 0.06], [L * 0.02, Hh * 0.16]], P.corpoEsc);
  _pol(c, [[L * 0.01, 0], [L * 0.15, -Hh * 0.02], [L * 0.15, Hh * 0.01], [L * 0.01, Hh * 0.04]], P.gengiva);
  for (let d = 0; d < 7; d++) _pol(c, [[L * (0.03 + d * 0.018), -Hh * 0.003], [L * (0.04 + d * 0.018), -Hh * (0.06 + (d % 2) * 0.03)], [L * (0.048 + d * 0.018), -Hh * 0.005]], P.osso);
  c.restore();
  // interior da boca
  if (rug > 0.2) _pol(c, [[-L * 0.01, Hh * 0.02], [L * 0.14, Hh * 0.0], [L * 0.13, Hh * 0.04 + ab * 0.7], [-L * 0.01, Hh * 0.1 + ab * 0.2]], P.boca);
  // crânio de cima
  _pol(c, [[-L * 0.05, -Hh * 0.26], [L * 0.08, -Hh * 0.2], [L * 0.17, -Hh * 0.06], [L * 0.17, Hh * 0.04], [-L * 0.04, Hh * 0.08]], P.corpo);
  _pol(c, [[-L * 0.05, -Hh * 0.26], [L * 0.08, -Hh * 0.2], [L * 0.12, -Hh * 0.12], [-L * 0.03, -Hh * 0.14]], P.corpoLuz);
  _pol(c, [[-L * 0.04, Hh * 0.0], [L * 0.17, -Hh * 0.0], [L * 0.17, Hh * 0.04], [-L * 0.04, Hh * 0.08]], P.corpoEsc);
  for (let d = 0; d < 8; d++) _pol(c, [[L * (0.02 + d * 0.019), Hh * 0.035], [L * (0.03 + d * 0.019), Hh * (0.1 + (d % 2) * 0.04)], [L * (0.038 + d * 0.019), Hh * 0.035]], P.osso);   // dentes de cima
  // presas grandes na ponta
  _pol(c, [[L * 0.15, Hh * 0.03], [L * 0.165, Hh * 0.2], [L * 0.172, Hh * 0.03]], P.osso);
  // baba escorrendo
  if (rug > 0.3) for (let i = 0; i < 2; i++) { const bx = L * (0.08 + i * 0.05), comp = Hh * (0.1 + 0.08 * Math.abs(Math.sin(t * 2 + i))); _ln(c, bx, Hh * 0.06, bx + L * 0.004, Hh * 0.06 + comp, lw(0.01), 'rgba(230,240,255,0.6)'); _el(c, bx + L * 0.004, Hh * 0.06 + comp, lw(0.014), lw(0.018), 'rgba(230,240,255,0.6)'); }
  // chifres para trás
  for (const [ox, oy, cmp] of [[-L * 0.03, -Hh * 0.22, 0.32], [L * 0.01, -Hh * 0.2, 0.24]]) {
    c.fillStyle = P.ossoEsc; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(ox - L * 0.06, oy - Hh * cmp * 0.4, ox - L * 0.1, oy - Hh * cmp); c.lineTo(ox + L * 0.02, oy + Hh * 0.02); c.closePath(); c.fill();
  }
  // placas da testa e cicatriz no focinho
  _pol(c, [[L * 0.02, -Hh * 0.2], [L * 0.07, -Hh * 0.19], [L * 0.09, -Hh * 0.13], [L * 0.03, -Hh * 0.14]], P.placa);
  _ln(c, L * 0.1, -Hh * 0.15, L * 0.13, -Hh * 0.05, lw(0.016), 'rgba(240,200,170,0.6)');
  // fossetas de calor (duas, na ponta do focinho)
  for (const [fx, fy] of [[L * 0.145, -Hh * 0.06], [L * 0.125, -Hh * 0.1]]) {
    const brilho = calor * (0.7 + 0.3 * Math.sin(t * 5));
    _el(c, fx, fy, L * 0.008, Hh * 0.022, '#2a0804');
    if (brilho > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = brilho; _el(c, fx, fy, L * 0.012, Hh * 0.035, P.fosseta); c.globalAlpha = brilho * 0.35; _el(c, fx, fy, L * 0.035, Hh * 0.09, P.fosseta); c.restore(); }
  }
  // olhos em fenda, vermelhos e acesos; fecham com a luz forte
  const abre = Math.max(0.1, 1 - recua * 0.9);
  for (const [ex, ey] of [[L * 0.045, -Hh * 0.15], [L * 0.075, -Hh * 0.14]]) {
    _el(c, ex, ey, L * 0.016, Hh * 0.03, '#1a0402');
    _el(c, ex, ey, L * 0.013, Hh * 0.026 * abre, P.olho);
    _ln(c, ex, ey - Hh * 0.02 * abre, ex, ey + Hh * 0.02 * abre, lw(0.008), '#1a0402');
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * abre; _el(c, ex, ey, L * 0.03, Hh * 0.06, P.olho); c.restore();
  }
  // sobrancelha óssea por cima dos olhos (cara de mau)
  _pol(c, [[L * 0.025, -Hh * 0.2], [L * 0.095, -Hh * 0.17], [L * 0.09, -Hh * 0.155], [L * 0.03, -Hh * 0.18]], P.placa);
  // bafo de vapor das narinas (frio de Marte)
  for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; c.save(); c.globalAlpha = (1 - q) * 0.35; _el(c, L * (0.18 + q * 0.1), -Hh * (0.04 + q * 0.12), L * (0.012 + q * 0.03), Hh * (0.03 + q * 0.06), '#f0e4e0'); c.restore(); }
  c.restore();
  c.restore();
}

// ------------------------------------------------------------------ TITÃ DE MARTE (lendário, 16 m)
const FAUNA_TITA = { pele: '#6b4a3e', peleLuz: '#8c6553', peleEsc: '#3e2822', placa: '#3a3236', placaLuz: '#5d5258', liquen: '#1e2a1e', barriga: '#a98068' };
function desenharTita(c, x, y, s, dir = 1, t = 0, o = {}) {
  const P = FAUNA_TITA, L = 16 * s, Hh = 7 * s;
  if (s < 3) { _sombra(c, x, y, L * 0.45); _el(c, x, y - Hh * 0.6, L * 0.35, Hh * 0.3, P.placa); _el(c, x + dir * L * 0.42, y - Hh * 0.35, L * 0.06, Hh * 0.1, P.pele); return; }
  const anda = o.anda || 0, passo = t * 0.9, pasta = o.pasta || 0;
  _sombra(c, x, y + s * 0.2, L * 0.55, 0.35);
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const corpoY = -Hh * 0.62 + Math.sin(passo * 2) * Hh * 0.008 * anda;
  // seis patas-coluna (de trás primeiro)
  const colunas = [[-L * 0.28, 0], [-L * 0.04, Math.PI], [L * 0.2, 0]];
  const coluna = (qx, f, frente) => {
    const a = anda ? Math.sin(passo + f + (frente ? Math.PI : 0)) : 0, lev = anda ? Math.max(0, Math.cos(passo + f + (frente ? Math.PI : 0))) * Hh * 0.05 : 0;
    const px = qx + a * L * 0.035, w = L * (frente ? 0.075 : 0.068);
    c.fillStyle = frente ? P.pele : P.peleEsc; c.beginPath(); c.moveTo(qx - w * 0.6, corpoY + Hh * 0.1); c.lineTo(qx + w * 0.6, corpoY + Hh * 0.1); c.lineTo(px + w * 0.55, -lev); c.lineTo(px - w * 0.55, -lev); c.closePath(); c.fill();
    c.strokeStyle = P.peleEsc; c.lineWidth = Math.max(1, s * 0.12); c.stroke();
    if (frente) { c.fillStyle = P.peleLuz; c.beginPath(); c.moveTo(qx - w * 0.5, corpoY + Hh * 0.15); c.lineTo(qx - w * 0.2, corpoY + Hh * 0.15); c.lineTo(px - w * 0.2, -lev - Hh * 0.04); c.lineTo(px - w * 0.47, -lev - Hh * 0.04); c.fill(); }
    _el(c, px, -lev, w * 0.7, Hh * 0.035, P.peleEsc);
    for (let g = 0; g < 4; g++) _el(c, px - w * 0.45 + g * w * 0.3, -lev, w * 0.12, Hh * 0.02, '#d8c8b0');
  };
  colunas.forEach(([qx, f]) => coluna(qx + L * 0.03, f, false));
  // rabo grosso e curto
  _pol(c, [[-L * 0.38, corpoY - Hh * 0.05], [-L * 0.55, corpoY + Hh * 0.3 + Math.sin(t * 0.8) * Hh * 0.03], [-L * 0.36, corpoY + Hh * 0.3]], P.pele);
  // corpo: barriga, couro, e a carapaça de placas de basalto com líquen
  _el(c, 0, corpoY + Hh * 0.18, L * 0.38, Hh * 0.2, P.barriga);
  _el(c, 0, corpoY, L * 0.4, Hh * 0.3, P.pele);
  c.fillStyle = P.placa; c.beginPath(); c.ellipse(-L * 0.02, corpoY - Hh * 0.06, L * 0.39, Hh * 0.32, 0, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(L * 0.36, corpoY + Hh * 0.02); c.lineTo(-L * 0.4, corpoY + Hh * 0.02); c.fill();
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    const px = -L * 0.33 + i * L * 0.08 + j * L * 0.04, ar = Math.sin(((px / L) + 0.4) * Math.PI);
    const py = corpoY - Hh * (0.08 + j * 0.13) * (0.6 + ar * 0.8);
    _pol(c, [[px - L * 0.035, py + Hh * 0.05], [px - L * 0.02, py - Hh * 0.06], [px + L * 0.035, py - Hh * 0.05], [px + L * 0.04, py + Hh * 0.06]], j ? P.placaLuz : P.placa);
    _ln(c, px - L * 0.02, py - Hh * 0.06, px + L * 0.035, py - Hh * 0.05, Math.max(1, s * 0.05), P.placaLuz);
    if (_h(i, j + 5) > 0.55) _el(c, px + L * 0.01, py, L * 0.018, Hh * 0.025, P.liquen);
  }
  colunas.forEach(([qx, f]) => coluna(qx, f, true));
  // pescoço comprido e baixo; cabeça blindada que raspa o chão quando pasta
  const bx = L * 0.36, by = corpoY - Hh * 0.02, hx = L * 0.56, hy = lerpN(-Hh * 0.45, -Hh * 0.06, pasta) + Math.sin(t * 0.7) * Hh * 0.02;
  c.strokeStyle = P.pele; c.lineWidth = Hh * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(L * 0.48, by - Hh * 0.12, hx, hy); c.stroke();
  c.strokeStyle = P.peleLuz; c.lineWidth = Hh * 0.04; c.beginPath(); c.moveTo(bx, by - Hh * 0.06); c.quadraticCurveTo(L * 0.48, by - Hh * 0.18, hx, hy - Hh * 0.06); c.stroke();
  c.save(); c.translate(hx, hy); c.rotate(pasta * 0.5);
  _pol(c, [[-L * 0.03, -Hh * 0.1], [L * 0.06, -Hh * 0.08], [L * 0.09, Hh * 0.02], [L * 0.06, Hh * 0.08], [-L * 0.03, Hh * 0.08]], P.placa);
  _pol(c, [[-L * 0.03, -Hh * 0.1], [L * 0.06, -Hh * 0.08], [L * 0.05, -Hh * 0.03], [-L * 0.02, -Hh * 0.04]], P.placaLuz);
  _ln(c, L * 0.02, Hh * 0.06, L * 0.085, Hh * 0.04, Math.max(1, s * 0.06), '#1a1012');
  _el(c, L * 0.03, -Hh * 0.025, L * 0.006, Hh * 0.012, '#e8d8a0');
  c.restore();
  c.restore();
}
const lerpN = (a, b, k) => a + (b - a) * k;

/** Desenha qualquer espécie que já tem arte (lib/fauna.json "desenho": true). */
function desenharEspecie(id, c, x, y, s, dir, t, o) {
  if (id === 'escavador') return desenharEscavador(c, x, y, s, dir, t, o);
  if (id === 'rastejante') return desenharRastejante(c, x, y, s, dir, t, o);
  if (id === 'tita') return desenharTita(c, x, y, s, dir, t, o);
}

return { FAUNA_ESCAVADOR, desenharEscavador, FAUNA_RASTEJANTE, desenharRastejante, FAUNA_TITA, desenharTita, desenharEspecie };
})();
