// Parte 11 ("Ela nunca viu o céu") · peças próprias e cenas novas. Só age quando LT.parte === 11.
// Parte ímpar: você = Batata (laranja, 'voce'); parceiro = VinnY (verde, 'vinny'). Enzo = amarelo; Daniel = azul.
// Geografia fixa em todas as cenas: norte em cima, LESTE à direita, OESTE à esquerda, colônia ao sul.
const P11 = (function () {
  const { VB, VV, VG, VERDE, LUVA, CH, setC, noite, anel, luva, aparelho, monte, medir, bota, costas, rosto, eu, ele } = P9;
  // rótulo que respeita a transparência de quem chamou: A(0, ...) não mostra nada, e o texto nasce junto com a palavra
  const rotuloBase = window.rotulo;
  const rotulo = (...a) => { const al = g.globalAlpha; if (al < 0.02) return; const i = POS.length; rotuloBase(...a); for (let k = i; k < POS.length; k++) { const f = POS[k]; POS[k] = () => { ctx.globalAlpha = al; f(); ctx.globalAlpha = 1; }; } };
  PESSOA.enzo = { faixa: '#ffd24a' }; PESSOA.daniel = { faixa: '#7aa6ff' };
  const VE = '#ffd24a', VD = '#7aa6ff', GIZ = '#f4f1e6', VERM = '#ff3b4a';
  const rB = (x, y, e, d, t, o) => rosto(x, y, e, 'voce', d, t, o), rV = (x, y, e, d, t, o) => rosto(x, y, e, 'vinny', d, t, o);
  const rE = (x, y, e, d, t, o = {}) => rosto(x, y, e, 'enzo', d, t, { faixa: VE, pele: '#b98560', cab: '#15100f', ...o });
  const rD = (x, y, e, d, t, o = {}) => rosto(x, y, e, 'daniel', d, t, { faixa: VD, pele: '#e8bd98', cab: '#8a5a2a', ...o });
  // quando a palavra é dita (para o desenho nascer junto com a fala)
  const pal = (c, re, padrao = 0.5) => { const w = (c.palavras || []).find((q) => re.test(q.p.toLowerCase())); return w ? w.i : c.inicio + (c.fim - c.inicio) * padrao; };
  const desde = (t, t0, d = 0.5) => clamp((t - t0) / d);

  // ---------------------------------------------------------------- letra à mão (giz, areia, caderno): traço a traço
  // cada letra numa caixa 0..1 x 0..1; o A do Batata tem um lacinho na ponta direita
  const ABC = {
    A: [[[0, 1], [0.45, 0], [0.86, 0.98], [1.12, 1.2], [1.34, 1.02], [1.16, 0.8], [0.88, 0.98]], [[0.2, 0.62], [0.72, 0.6]]], B: [[[0, 1], [0, 0], [0.6, 0.1], [0.6, 0.4], [0, 0.48], [0.75, 0.6], [0.7, 0.95], [0, 1]]],
    E: [[[0.75, 0], [0, 0.02], [0.04, 1], [0.8, 0.97]], [[0.02, 0.5], [0.6, 0.48]]], G: [[[0.85, 0.15], [0.4, 0], [0, 0.45], [0.3, 1], [0.85, 0.85], [0.85, 0.55], [0.5, 0.55]]],
    I: [[[0.3, 0], [0.32, 1]]], L: [[[0.05, 0], [0, 1], [0.75, 0.96]]], M: [[[0, 1], [0.1, 0], [0.48, 0.6], [0.85, 0], [0.96, 1]]], N: [[[0, 1], [0.04, 0], [0.8, 1], [0.82, 0]]],
    O: [[[0.45, 0], [0.05, 0.3], [0.1, 0.8], [0.5, 1], [0.88, 0.65], [0.8, 0.15], [0.42, 0]]], R: [[[0, 1], [0.02, 0], [0.7, 0.12], [0.6, 0.48], [0.04, 0.52]], [[0.3, 0.52], [0.82, 1]]],
    S: [[[0.8, 0.12], [0.35, 0], [0.06, 0.25], [0.7, 0.6], [0.7, 0.9], [0.3, 1], [0, 0.85]]], T: [[[0, 0.04], [0.85, 0]], [[0.42, 0.02], [0.44, 1]]], V: [[[0, 0], [0.42, 1], [0.85, 0]]],
    C: [[[0.82, 0.16], [0.42, 0], [0.04, 0.4], [0.12, 0.84], [0.48, 1], [0.86, 0.84]]], P: [[[0, 1], [0.02, 0], [0.72, 0.12], [0.64, 0.5], [0.04, 0.54]]],   // letras da Parte 12
    Ã: 'A~', É: 'E´' };
  const tracosDe = (ch) => { const d = ABC[ch]; if (typeof d !== 'string') return d || []; const b = ABC[d[0]].slice(); b.push(d[1] === '~' ? [[0.1, -0.16], [0.3, -0.28], [0.55, -0.14], [0.78, -0.26]] : [[0.3, -0.12], [0.55, -0.32]]); return b; };
  // o = { w espessura, sulco: true (riscado na areia), tam largura da letra }. u = 0..1 quanto já foi escrito. Devolve a ponta do giz.
  function escreve(str, x, y, h, u, cor, o = {}) {
    const lw = h * (o.larg || 0.62), esp = o.esp || h * 0.3, segs = [];
    let cx = x; for (const ch of str) { if (ch === ' ') { cx += lw * 0.7; continue; } for (const tr of tracosDe(ch)) for (let i = 1; i < tr.length; i++) segs.push([tr[i - 1], tr[i], cx]); cx += lw + esp; }
    const n = segs.length, ate = clamp(u) * n; let ponta = { x, y };
    if (o.sulco) {   // riscado na areia: três passadas (borda clara, parede, fundo) para os traços se juntarem limpos
      const w = o.w || Math.max(2, h * 0.13), ps = []; for (let i = 0; i < Math.ceil(ate); i++) { const [a, b, bx] = segs[i], f = Math.min(1, ate - i); ps.push([{ x: bx + a[0] * lw, y: y + a[1] * h }, { x: bx + lerp(a[0], b[0], f) * lw, y: y + lerp(a[1], b[1], f) * h }]); }
      for (const [dx, dy, m, co] of [[-1, -1.5, 3, '#b5794f'], [1, 1, 1.5, '#7a4a30'], [0, 0, 0, '#160a06']]) for (const [A0, B0] of ps) { seg({ x: A0.x + dx, y: A0.y + dy }, { x: B0.x + dx, y: B0.y + dy }, w + m, co); ponta = B0; }
      return { ...ponta, fim: cx - esp };
    }
    for (let i = 0; i < Math.ceil(ate); i++) {
      const [a, b, bx] = segs[i], f = Math.min(1, ate - i), A0 = { x: bx + a[0] * lw, y: y + a[1] * h }, B0 = { x: bx + lerp(a[0], b[0], f) * lw, y: y + lerp(a[1], b[1], f) * h }, w = o.w || Math.max(2, h * 0.13);
      { seg(A0, B0, w, cor); if (!o.liso) for (let k = 0; k < 4; k++) A(0.5, () => R(lerp(A0.x, B0.x, hash(i, k)) + (hash(i, k + 9) - 0.5) * w * 1.8, lerp(A0.y, B0.y, hash(i, k)) + (hash(i, k + 19) - 0.5) * w * 1.8, 1, 1, cor)); }
      ponta = B0;
    }
    return { ...ponta, fim: cx - esp };
  }
  const largura = (str, h, o = {}) => { const lw = h * (o.larg || 0.62), esp = o.esp || h * 0.3; return [...str].reduce((s, ch) => s + (ch === ' ' ? lw * 0.7 : lw + esp), 0) - esp; };
  const escreveMeio = (str, x, y, h, u, cor, o) => escreve(str, x - largura(str, h, o) / 2, y, h, u, cor, o);
  // um toco de giz
  function giz(x, y, ang, e = 1) { g.save(); g.translate(x, y); g.rotate(ang); g.scale(e, e); g.fillStyle = '#c9c4b4'; g.beginPath(); g.roundRect(0, -4, 30, 8, 2); g.fill(); g.fillStyle = GIZ; g.beginPath(); g.roundRect(0, -4, 30, 5, 2); g.fill(); g.fillStyle = '#fffdf4'; g.fillRect(0, -4, 4, 7); g.restore(); }
  const maoGiz = (p, e = 1) => { giz(p.x, p.y, 0.6, e); luva(p.x + 46 * e, p.y + 36 * e, Math.PI + 0.65, e * 0.95); };

  // ---------------------------------------------------------------- o céu do norte de Marte, com posições reais (RA, Dec, magnitude)
  const EST = { deneb: [310.36, 45.28, 1.25], vega: [279.23, 38.78, 0.03], sadr: [305.56, 40.26, 2.2], gienah: [311.55, 33.97, 2.5], dcyg: [296.24, 45.13, 2.9], albireo: [292.68, 27.96, 3.1], sheliak: [282.52, 33.36, 3.5], sulafat: [284.74, 32.69, 3.2], dlyr: [283.63, 36.9, 4.2],
    altair: [297.7, 8.87, 0.8], alderamin: [319.64, 62.58, 2.5], errai: [354.84, 77.63, 3.2], alfirk: [322.16, 70.56, 3.2], iotacep: [342.42, 66.2, 3.5], zetacep: [332.71, 58.2, 3.4], caph: [2.29, 59.15, 2.3], schedar: [10.13, 56.54, 2.2], gcas: [14.18, 60.72, 2.4], ruchbah: [21.45, 60.24, 2.7], segin: [28.6, 63.67, 3.4],
    eltanin: [269.15, 51.49, 2.2], rastaban: [262.61, 52.3, 2.8], grumium: [268.38, 56.87, 3.7], etadra: [245.99, 61.51, 2.7], polaris: [37.95, 89.26, 2], kochab: [222.68, 74.16, 2.1], pherkad: [230.18, 71.83, 3], scheat: [345.94, 28.08, 2.4], alpheratz: [2.1, 29.09, 2.1], mirach: [17.43, 35.62, 2.1], matar: [340.75, 30.22, 2.9] };
  const POLO = [317.68, 52.89], LIG = [['deneb', 'sadr'], ['sadr', 'albireo'], ['sadr', 'gienah'], ['sadr', 'dcyg'], ['vega', 'dlyr'], ['dlyr', 'sulafat'], ['sulafat', 'sheliak'], ['sheliak', 'vega'], ['caph', 'schedar'], ['schedar', 'gcas'], ['gcas', 'ruchbah'], ['ruchbah', 'segin']];
  const rad = Math.PI / 180;
  // projeção centrada no polo do céu de Marte; giro = hora da noite. Leste celeste para a esquerda, como no céu de verdade
  function proj(ra, dec, cx, cy, esc, giro) {
    const a0 = POLO[0] * rad, d0 = POLO[1] * rad, a = ra * rad, d = dec * rad, cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
    if (cosc < 0.15) return null; const k = 2 / (1 + cosc), X = k * Math.cos(d) * Math.sin(a - a0), Y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0));
    const e = esc / rad, x = -X * e, y = -Y * e, s = Math.sin(giro), co = Math.cos(giro); return { x: cx + x * co - y * s, y: cy + x * s + y * co };
  }
  const GIRO = 3.4;   // às 03:34: Deneb alto, acima do polo; Vega ao lado dela, no mesmo alto
  function estrela(x, y, mag, t, i, cor = '#ffffff') {
    const r = Math.max(0.6, 2.5 - mag * 0.55), c2 = 0.88 + 0.12 * Math.sin(t * 2 + i);
    A(c2, () => { if (r > 1.2) brilho(x, y, r * 7, cor, 0.35); circ(x, y, r, cor); if (mag < 1.5) { R(x - r * 3, y - 0.5, r * 6, 1, cor); R(x - 0.5, y - r * 3, 1, r * 6, cor); } });
  }
  // devolve a posição de cada estrela na tela. o: {cx, cy, esc px/grau, giro, chao: y até onde pinta, ligas 0..1, rastro graus}
  function ceuNorte(t, o = {}) {
    const cx = o.cx ?? 250, cy = o.cy ?? 150, esc = o.esc || 5.4, giro = o.giro ?? GIRO, ate = o.ate ?? PH, P = {};
    const gr = g.createLinearGradient(0, 0, 0, ate); gr.addColorStop(0, '#04040e'); gr.addColorStop(0.65, '#12102a'); gr.addColorStop(1, '#33202e'); g.fillStyle = gr; g.fillRect(0, 0, PW, ate);
    // a Via Láctea passa pelo Cisne: névoa ao longo de Deneb-Albireo
    const d1 = proj(330, 56, cx, cy, esc, giro), d2 = proj(292, 24, cx, cy, esc, giro);
    if (d1 && d2) for (let i = 0; i < 46; i++) { const u = i / 45 * 1.7 - 0.35, x = lerp(d1.x, d2.x, u) + (hash(i, 31) - 0.5) * 46, y = lerp(d1.y, d2.y, u) + (hash(i, 32) - 0.5) * 46; if (y < ate) brilho(x, y, 24 + hash(i, 33) * 22, i % 3 ? '#3a3f78' : '#5a4668', 0.16); }
    for (let i = 0; i < 260; i++) { const a = hash(i, 41) * Math.PI * 2 + giro, r = Math.sqrt(hash(i, 42)) * 420, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (x < 0 || x > PW || y < 0 || y > ate) continue;
      if (o.rastro) A(0.5, () => { g.strokeStyle = i % 5 ? '#6a6f9a' : '#b8c4ff'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, a, a + o.rastro * rad); g.stroke(); }); else A(0.35 + 0.5 * hash(i, 43), () => R(x, y, 1, 1, i % 7 ? '#8f93b8' : '#dfe6ff')); }
    Object.entries(EST).forEach(([n, [ra, de, m]], i) => { const q = proj(ra, de, cx, cy, esc, giro); if (!q) return; P[n] = q; if (q.y > ate) return; const cor = n === 'vega' ? '#a9ccff' : n === 'deneb' ? '#f2f5ff' : '#e6e9f8';
      if (o.rastro) { const r = Math.hypot(q.x - cx, q.y - cy), a = Math.atan2(q.y - cy, q.x - cx); A(0.8, () => { g.strokeStyle = cor; g.lineWidth = m < 1.5 ? 2 : 1; g.beginPath(); g.arc(cx, cy, r, a, a + o.rastro * rad); g.stroke(); }); }
      estrela(q.x, q.y, m, t, i, cor); });
    if (o.ligas) A(0.45 * o.ligas, () => LIG.forEach(([a, b]) => { if (P[a] && P[b] && P[a].y < ate && P[b].y < ate) { g.strokeStyle = '#7fa0d8'; g.lineWidth = 1; g.beginPath(); g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); g.stroke(); } }));
    P.polo = { x: cx, y: cy }; return P;
  }
  const mira = (p, r, cor, u = 1, w = 2) => A(clamp(u), () => { const q = r * (2 - clamp(u)); g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, q, 0, Math.PI * 2); g.stroke(); });
  // dunas em silhueta por baixo do céu
  const chaoNoite = (y, t) => { P9.dunas(y, 16, 170, 40, '#2a1822', '#180d16'); P9.dunas(y + 24, 20, 260, 150, '#3a2219', '#22120d'); };

  // ---------------------------------------------------------------- a areia vista de perto, de cima
  function areia(t, o = {}) {
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, o.a || '#2c1a12'); gr.addColorStop(1, o.b || '#4a2e20'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let j = 0; j < 12; j++) A(0.28, () => { g.strokeStyle = j % 2 ? '#6e4832' : '#1c0f0a'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= PW; x += 8) g.lineTo(x, 12 + j * 24 + Math.sin(x * 0.02 + j * 1.3) * 5); g.stroke(); });
    for (let i = 0; i < 220; i++) A(0.5, () => R(hash(i, 51) * PW, hash(i, 52) * PH, 2, 1, i % 2 ? '#7a5038' : '#180c07'));
  }
  // o recado: duas linhas e a seta para oeste. u1/u2/us = quanto de cada coisa aparece
  function recado(x, y, e, o = {}) {
    if (o.u1 !== 0) escreveMeio('TEM AR', x, y, 46 * e, o.u1 ?? 1, '', { sulco: true, w: 6 * e });
    if (o.us) { const X = x, Y = y + 72 * e, L = 92 * e * clamp(o.us); for (const [a, b] of [[{ x: X + 46 * e, y: Y }, { x: X + 46 * e - L, y: Y }], ...(o.us > 0.9 ? [[{ x: X - 46 * e, y: Y }, { x: X - 22 * e, y: Y - 15 * e }], [{ x: X - 46 * e, y: Y }, { x: X - 22 * e, y: Y + 15 * e }]] : [])]) { seg(a, b, 9 * e, '#b5794f'); seg({ x: a.x, y: a.y + 1 }, { x: b.x, y: b.y + 1 }, 6 * e, '#160a06'); } }
    if (o.u2) escreveMeio('NÃO É RESGATE', x, y + 110 * e, 29 * e, o.u2, '', { sulco: true, w: 3.8 * e, esp: 8 * e });
  }

  // ---------------------------------------------------------------- o rover de perto e a cabine
  // rover grande de frente, só os faróis e o vulto: quem dirige não aparece
  function roverFrente(x, y, e, t, o = {}) {
    const s = (v) => v * e, b = Math.sin(t * 9) * s(0.5);
    A(o.a ?? 1, () => {
      for (const l of [-1, 1]) { g.fillStyle = '#0c0912'; g.beginPath(); g.roundRect(x + l * s(21) - s(6), y - s(17), s(12), s(19), s(3)); g.fill(); for (let i = 0; i < 4; i++) R(x + l * s(21) - s(6), y - s(15) + i * s(4.4) + ((t * 20) % 4.4) * e * 0.2, s(12), s(1), '#2a2436'); }
      g.fillStyle = '#39364a'; g.beginPath(); g.roundRect(x - s(19), y - s(26) + b, s(38), s(17), s(3)); g.fill(); g.fillStyle = '#4d4a60'; g.beginPath(); g.roundRect(x - s(15), y - s(42) + b, s(30), s(18), s(4)); g.fill();
      g.fillStyle = '#06050c'; g.beginPath(); g.roundRect(x - s(12.5), y - s(39.5) + b, s(25), s(12), s(2)); g.fill();
      if (o.vulto) { circ(x, y - s(31) + b, s(4.4), '#15131f'); g.fillStyle = '#15131f'; g.beginPath(); g.ellipse(x, y - s(26) + b, s(7), s(3), 0, Math.PI, 0); g.fill(); A(0.5, () => { g.strokeStyle = '#3a3750'; g.lineWidth = 1; g.beginPath(); g.arc(x, y - s(31) + b, s(4.4), -2.6, -0.6); g.stroke(); }); }
      R(x - s(16), y - s(13) + b, s(32), s(2), '#24222f');
    });
    for (const l of [-1, 1]) { const lx = x + l * s(13), ly = y - s(19) + b; circ(lx, ly, s(3.6), '#fff8dc'); brilho(lx, ly, s(16), '#fff4c2', 1); brilho(lx, ly, s(52), '#ffe9a0', 0.55 * (o.luz ?? 1)); luz(() => A(0.5 * (o.luz ?? 1), () => R(lx - s(44), ly - 0.5, s(88), 1, '#fff4c2'))); }
  }
  // dentro da cabine do Enzo: para-brisa com a noite, volante, painel com o rádio. Devolve onde fica o para-brisa
  function cabine(t, c, o = {}) {
    const bal = Math.sin(t * 5) * 1.2;
    g.save(); g.translate(0, bal * 0.5);
    g.save(); g.beginPath(); g.moveTo(70, 26); g.lineTo(410, 26); g.lineTo(448, 168); g.lineTo(32, 168); g.closePath(); g.clip();
    const P = o.ceu ? ceuNorte(t, { cx: 240, cy: 128, esc: 4.2, ...o.ceu, ate: 168 }) : (noite(t, c, { semColonia: true }), {});
    if (o.ceu) chaoNoite(158, t);
    feixe(170, 190, -Math.PI / 2 - 0.1, 110, 0.3, 0.3); feixe(310, 190, -Math.PI / 2 + 0.1, 110, 0.3, 0.3);
    for (let i = 0; i < 22; i++) { const q = (t * 0.7 + hash(i, 61)) % 1; A(0.5 * q, () => R(240 + (hash(i, 62) - 0.5) * 420 * q, 130 + q * 44, 2 + q * 3, 1 + q, '#c08a5a')); }
    g.restore();
    for (const [a, b] of [[{ x: 70, y: 24 }, { x: 410, y: 24 }], [{ x: 70, y: 24 }, { x: 28, y: 172 }], [{ x: 410, y: 24 }, { x: 452, y: 172 }]]) seg(a, b, 9, '#3f3c50');
    g.fillStyle = '#26243a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(PW, 0); g.lineTo(PW, 22); g.lineTo(0, 22); g.fill();
    g.fillStyle = '#26243a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(62, 20); g.lineTo(20, 172); g.lineTo(0, 180); g.fill(); g.beginPath(); g.moveTo(PW, 0); g.lineTo(418, 20); g.lineTo(460, 172); g.lineTo(PW, 180); g.fill();
    const gp = g.createLinearGradient(0, 168, 0, PH); gp.addColorStop(0, '#3a374c'); gp.addColorStop(1, '#17151f'); g.fillStyle = gp; g.fillRect(0, 168, PW, 110); R(0, 168, PW, 3, '#5a566e');
    for (let i = 0; i < 7; i++) circ(30 + i * 13, 186, 2.6, Math.floor(t * 2 + i * 1.7) % 4 ? COR.ok : COR.ouro);
    g.restore(); return P;
  }
  // três linhas de som iguais no rádio do Enzo
  const ondaVoz = (x, y, w, h, t, cor, on = 1) => { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= w; i += 2) { const u = i / w; g.lineTo(x + i, y + Math.sin(i * 0.5 + t * 14) * Math.sin(i * 0.13 + t * 3) * h * on * Math.sin(u * Math.PI)); } g.stroke(); };

  // ---------------------------------------------------------------- o cilindro com as sete fatias de giz (o contador da parte)
  // círculo de giz com 7 fatias; n = quantas ainda valem; apaga = 0..1 a fatia n está sumindo; des = 0..1 o círculo se desenhando
  function pizza(x, y, r, n, o = {}) {
    const a0 = -Math.PI / 2, F = Math.PI * 2 / 7, des = o.des ?? 1;
    g.strokeStyle = GIZ; g.lineWidth = Math.max(2, r * 0.05); g.lineCap = 'round';
    A(0.95, () => { g.beginPath(); g.arc(x, y, r, a0, a0 + Math.PI * 2 * clamp(des * 2)); g.stroke(); });
    for (let i = 0; i < 7; i++) { const u = clamp(des * 2 * 7 - 7 - i); if (u <= 0) continue; const a = a0 + i * F; seg({ x, y }, { x: x + Math.cos(a) * r * u, y: y + Math.sin(a) * r * u }, Math.max(1.5, r * 0.04), GIZ); }
    const fatia = (i, al) => { if (al <= 0) return; const a = a0 + i * F; A(al, () => { g.fillStyle = 'rgba(244,241,230,0.32)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.94, a + 0.03, a + F - 0.03); g.fill(); for (let k = 0; k < 9; k++) { const rr = r * (0.22 + k * 0.08), q = 0.12 + hash(i, k) * 0.1; g.strokeStyle = GIZ; g.lineWidth = Math.max(1, r * 0.022); g.beginPath(); g.arc(x, y, rr, a + q, a + F - q); g.stroke(); } }); };
    if (des >= 1) for (let i = 0; i < n + (o.apaga !== undefined ? 1 : 0); i++) fatia(i, i === n ? 1 - clamp(o.apaga) : clamp((o.acende ?? 99) - i));
    if (des >= 1) for (let i = n; i < 7; i++) { const a = a0 + (i + 0.5) * F, al = i === n && o.apaga !== undefined ? o.apaga : 1; A(0.2 * al, () => { for (let k = 0; k < 5; k++) circ(x + Math.cos(a + (hash(i, k) - 0.5) * 0.5) * r * (0.4 + k * 0.1), y + Math.sin(a + (hash(i, k) - 0.5) * 0.5) * r * (0.4 + k * 0.1), r * 0.09, GIZ); }); }
    const meio = a0 + (n + 0.5) * F; return { x: x + Math.cos(meio) * r * 0.6, y: y + Math.sin(meio) * r * 0.6, ang: meio };
  }
  // o casco do cilindro de perto, deitado ou em pé
  function casco(t, o = {}) {
    noite(t, {}, { semColonia: true, perto: 0.45 });
    const x = o.x ?? 240, w = o.w ?? 250, y0 = o.y0 ?? 24;
    R(x - 34, y0 - 26, 68, 30, '#6b6f86'); R(x - 34, y0 - 26, 68, 5, '#9aa0b5');
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, '#5a5e74'); gr.addColorStop(0.22, '#a9aec2'); gr.addColorStop(0.5, '#7d829a'); gr.addColorStop(0.85, '#4b4f64'); gr.addColorStop(1, '#2a2c3c');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - w / 2, y0, w, 280, 42); g.fill();
    for (let i = 0; i < 40; i++) A(0.25, () => R(x - w / 2 + 8 + hash(i, 71) * (w - 16), y0 + 14 + hash(i, 72) * 230, 2 + hash(i, 73) * 9, 1, i % 2 ? '#d8dcea' : '#2c2e3e'));
    return x;
  }
  return { rotulo, VB, VV, VG, VE, VD, VERDE, VERM, GIZ, LUVA, CH, setC, noite, anel, luva, aparelho, monte, medir, bota, costas, eu, ele, rB, rV, rE, rD, pal, desde, escreve, escreveMeio, largura, giz, maoGiz, EST, proj, GIRO, estrela, ceuNorte, mira, chaoNoite, areia, recado, roverFrente, cabine, ondaVoz, pizza, casco };
})();
