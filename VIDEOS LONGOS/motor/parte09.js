// Parte 9 ("Duas Vegas no rádio") · peças e ações: uma ação própria para cada fala de personagem.
// Carregado depois do longo.js; as cenas novas ficam em parte09_cenas.js. Só age quando LT.parte === 9.
// Em parte ímpar, quem 'voce' = Batata (laranja) e 'vinny' = VinnY (verde).
const P9 = (function () {
  const VB = '#ff8a3d', VV = '#4ed37a', VG = '#8fe6ff', VERDE = '#38e0bd', LUVA = '#9aa0b5', CH = 226;
  const depois = (c, id) => (c.id || '') >= id;

  function anel(x, y, t, cor, o = {}) {
    const n = o.n || 3;
    for (let r = 0; r < n; r++) {
      const q = ((t * (o.v || 1) + r / n) % 1), raio = (o.r0 || 6) + q * (o.r || 80);
      A((o.a || 0.7) * (1 - q), () => { g.strokeStyle = cor; g.lineWidth = o.w || 2; g.beginPath(); g.ellipse(x, y, raio, raio * (o.ach || 1), 0, o.de || 0, o.ate || Math.PI * 2); g.stroke(); });
    }
  }
  function falou(c, x, y, t, cor, d = 1) {
    if (c.voz && c.voz !== 'narrador' && t < c.fim) anel(x, y, t, cor, { r: 22, v: 1.4, w: 1.5, de: d > 0 ? -0.6 : Math.PI - 0.6, ate: d > 0 ? 0.6 : Math.PI + 0.6 });
  }
  // o deserto de noite: dunas com crista e lado de sombra, a colônia no horizonte e a torre (que apaga no fim do capítulo 3)
  function dunas(y0, amp, larg, fase, luz, sombra, ate = PH) {
    const h = (x) => { const f = ((((x + fase) / larg) % 1) + 1) % 1, u = f < 0.7 ? Math.sin(f / 0.7 * Math.PI / 2) : Math.cos((f - 0.7) / 0.3 * Math.PI / 2); return y0 - amp * u * u * (0.75 + 0.25 * Math.sin((x + fase) / larg * 2.3)); };
    g.fillStyle = luz; g.beginPath(); g.moveTo(-4, ate); for (let x = -4; x <= PW + 4; x += 4) g.lineTo(x, h(x)); g.lineTo(PW + 4, ate); g.fill();
    for (let k = -1; k <= Math.ceil(PW / larg) + 1; k++) {   // o lado de sombra de cada duna, da crista para baixo
      const xc = k * larg - fase + 0.7 * larg, xf = xc + 0.3 * larg; if (xf < -4 || xc > PW + 4) continue;
      g.fillStyle = sombra; g.beginPath(); g.moveTo(xc, h(xc)); for (let x = xc; x <= xf; x += 3) g.lineTo(x, h(x)); g.lineTo(xf, h(xf) + amp * 0.15); g.quadraticCurveTo(xc + 0.12 * larg, h(xc) + amp * 0.75, xc - 0.04 * larg, h(xc - 0.04 * larg)); g.fill();
    }
    return h;
  }
  function noite(t, c, o = {}) {
    const gr = g.createLinearGradient(0, 0, 0, 170); gr.addColorStop(0, '#060512'); gr.addColorStop(0.7, '#1d1430'); gr.addColorStop(1, '#3a2030');
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 150; i++) A(0.6 + 0.4 * Math.sin(t * (0.6 + hash(i, 4)) + i), () => R(hash(i, 1201) * PW, hash(i, 1202) * 130, 1, 1, i % 8 ? '#8f8fb0' : '#ffffff'));
    brilho(70, 34, 26, '#c9b8a0', 0.25); g.fillStyle = '#b8a890'; g.beginPath(); g.ellipse(70, 34, 8, 6, 0.4, 0, Math.PI * 2); g.fill(); circ(67, 32, 1.6, '#8a7a66');
    const longe = dunas(150, 16, 140, 30, '#2c1824', '#1b0e18');
    if (!o.semColonia) {
      const cx = 400, cy = longe(400);
      for (let i = -3; i <= 3; i++) { g.fillStyle = '#aab0c4'; g.beginPath(); g.ellipse(cx + i * 9, cy, 5, 4, 0, Math.PI, 0); g.fill(); R(cx + i * 9 - 1, cy - 2, 2, 1, '#ffd98a'); }
      brilho(cx, cy - 2, 34, '#ffb060', 0.22);
      const on = !depois(c, '02-08') && Math.floor(t * 1.3) % 2;
      seg({ x: 442, y: cy }, { x: 442, y: cy - 18 }, 1, '#6b6f86'); circ(442, cy - 19, 1.6, on ? '#ff6a6a' : '#3a2028'); if (on) brilho(442, cy - 19, 14, '#e04f5f', 0.8);
    }
    dunas(170, 22, 260, 90, '#3a2219', '#26140f');
    const ch = g.createLinearGradient(0, 178, 0, PH); ch.addColorStop(0, 'rgba(58,34,25,0)'); ch.addColorStop(1, '#22130e'); g.fillStyle = ch; g.fillRect(0, 170, PW, PH);
    for (let j = 0; j < 16; j++) {   // marcas do vento na areia (ondinhas), mais abertas perto da câmera
      const y0 = 184 + j * j * 0.42, amp = 1 + j * 0.25, fr = 0.05 - j * 0.0018;
      A(0.4, () => { g.strokeStyle = j % 2 ? '#4e3022' : '#1c0f0a'; g.lineWidth = 1 + j * 0.06; g.beginPath(); for (let x = 0; x <= PW; x += 6) g.lineTo(x, y0 + amp * Math.sin(x * fr + j * 1.7)); g.stroke(); });
    }
    if (o.perto) A(o.perto, () => R(0, 0, PW, PH, '#06040c'));
  }
  // a mangueira de um metro, com o ar correndo dentro
  function mangueira(a, b, t, o = {}) {
    const my = Math.max(a.y, b.y) + (o.barriga ?? 26);
    const P = (u) => ({ x: (1 - u) ** 2 * a.x + 2 * u * (1 - u) * (a.x + b.x) / 2 + u * u * b.x, y: (1 - u) ** 2 * a.y + 2 * u * (1 - u) * my + u * u * b.y });
    let ant = P(0);
    for (let i = 1; i <= 20; i++) { const q = P(i / 20); seg(ant, q, 3.4, '#14101f'); seg(ant, q, 1.6, '#4a4462'); ant = q; }
    for (let i = 0; i < 4; i++) { const q = P((t * 0.5 + i / 4) % 1); R(q.x - 1, q.y - 1, 2, 2, VG); }
  }
  const eu = (x, t, o = {}) => colono(x, o.y || CH, t, { quem: 'voce', esc: 3.6, ...o });
  const ele = (x, t, o = {}) => colono(x, o.y || CH, t, { quem: 'vinny', esc: 3.6, fase: 1.4, ...o });
  function costas(x, ch, e, cor, t) {
    const b = Math.sin(t * 1.7) * 0.4, q = (dx, dy, w, h, c) => R(x + dx * e, ch - dy * e, w * e, h * e, c);
    for (const l of [-1, 1]) { q(l * 2.6 - 1.7, 10, 3.4, 8, '#d8dbe6'); q(l * 2.6 - 2, 2.4, 4, 2.4, '#6b6f86'); q(l * 6.4 - 1.3, 22 + b, 2.8, 9, '#d8dbe6'); q(l * 6.4 - 1.5, 13.4 + b, 3.1, 2.8, LUVA); }
    q(-5.4, 23 + b, 10.8, 13.4, '#eef0f8'); q(-5.4, 14 + b, 10.8, 1.8, cor); q(-4.4, 22.4 + b, 8.8, 9.6, '#b8bccb'); q(-3.4, 21.2 + b, 6.8, 4, '#8a8fa4'); q(2, 15.6 + b, 1.6, 1.6, '#38a05a'); q(-5.4, 12 + b, 10.8, 1.6, cor);
    circ(x, ch - (27.5 + b) * e, 5.6 * e, '#e4e6f0'); circ(x - e * 0.6, ch - (28 + b) * e, 4.7 * e, '#f4f6fc'); seg({ x: x + 3.4 * e, y: ch - (32 + b) * e }, { x: x + 4.6 * e, y: ch - (36.5 + b) * e }, Math.max(1, 0.6 * e), LUVA);
  }
  const tubo = (t, xa, xb, o) => mangueira({ x: xa, y: CH - 62 }, { x: xb, y: CH - 62 }, t, o);
  function luva(x, y, ang = 0, e = 1, dedos = 4) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(e, e);
    R(-58, -13, 34, 26, '#d8dbe6'); R(-30, -14, 7, 28, '#6b6f86');
    g.fillStyle = LUVA; g.beginPath(); g.roundRect(-26, -16, 42, 32, 9); g.fill();
    for (let i = 0; i < dedos; i++) { g.fillStyle = LUVA; g.beginPath(); g.roundRect(10, -16 + i * 8.2, 26 - Math.abs(i - 1.5) * 3, 7, 3.5); g.fill(); g.fillStyle = '#6b6f86'; g.fillRect(20, -16 + i * 8.2, 1.5, 7); }
    g.fillStyle = '#b8bccb'; g.beginPath(); g.roundRect(-14, 12, 24, 9, 4); g.fill(); g.restore();
  }
  // o rádio do traje, destacado: antena, tela, botão vermelho, faixa da cor do dono
  function aparelho(x, y, e, on, t, o = {}) {
    g.save(); g.translate(x, y); g.rotate(o.ang || 0); g.scale(e, e);
    const vib = on ? Math.sin(t * 40) * 0.8 : 0;
    seg({ x: 9, y: -22 }, { x: 11 + vib, y: -54 }, 2, '#9aa0b5'); circ(11 + vib, -55, 2.6, on ? '#ff5a5a' : '#4a4e64');
    R(-16, -23, 32, 46, '#1b1728'); R(-14, -21, 28, 42, '#4a4e64'); R(-14, -21, 28, 3, '#7a7f96'); R(-14, 8, 28, 3, o.cor || VB);
    R(-10, -15, 20, 11, '#07060f');
    for (let i = 0; i < 8; i++) { const h = on ? 1 + Math.abs(Math.sin(t * 13 + i * 1.7)) * 8 : 1; g.fillStyle = on ? '#5ef2d0' : '#3a3352'; g.fillRect(-9 + i * 2.4, -9.5 - h / 2, 1.6, h); }
    circ(-5, 2, 3.4, on ? '#ff3b4a' : '#5a2030'); g.fillStyle = '#2a2438';
    for (let i = 0; i < 3; i++) { g.fillRect(3, i * 2.4, 7, 1); g.fillRect(-9, 13 + i * 2.4, 18, 1); }
    g.restore(); if (on) brilho(x - 5 * e, y + 2 * e, 16 * e, '#ff3b4a', 0.45);
  }
  // a fala em curso (para a boca seguir o volume da voz de verdade)
  let FALA = null; const setC = (c) => { FALA = c; };
  function volume(t) {
    const c = FALA; if (!c || !c.vol || !c.vol.length) return null; const i = Math.floor((t - c.inicio) * 30);
    if (i < 0 || i >= c.vol.length) return 0; return Math.max(c.vol[i], 0.7 * (c.vol[i - 1] || 0), 0.4 * (c.vol[i - 2] || 0));
  }
  const visor = (x, y, e, d) => ({ x: x + d * e * 2.5, y: y + e * 1.5, rx: e * 13, ry: e * 14.5 });
  // o colono de perto: capacete do tamanho certo para a cabeça, ombros do traje, o rosto inteiro atrás do visor
  function rosto(x, y, e, quem, d, t, o = {}) {
    const s = (v) => v * e, ab = o.olho ?? 1, V = visor(x, y, e, d), faixa = o.faixa || (quem === 'vinny' ? VV : quem === 'vega' ? VG : VB);
    g.fillStyle = '#c4c8d6'; g.beginPath(); g.roundRect(x - s(27), y + s(13), s(54), s(48), s(13)); g.fill();                       // ombros
    g.fillStyle = '#e4e6f0'; g.beginPath(); g.roundRect(x - s(26), y + s(13), s(52), s(44), s(12)); g.fill();
    A(0.5, () => { g.fillStyle = '#b8bccb'; g.beginPath(); g.roundRect(x + d * s(4) - s(9), y + s(26), s(18), s(14), s(3)); g.fill(); });   // caixa do peito
    R(x - s(26), y + s(30), s(52), s(3.4), faixa); circ(x - d * s(14), y + s(22), s(2.2), '#6b6f86');
    g.fillStyle = '#7a7f96'; g.beginPath(); g.ellipse(x, y + s(15), s(15), s(4.2), 0, 0, Math.PI * 2); g.fill();                  // anel do pescoço
    g.fillStyle = '#a4a9bc'; g.beginPath(); g.ellipse(x, y + s(14), s(14), s(3.4), 0, 0, Math.PI * 2); g.fill();
    seg({ x: x - d * s(10), y: y - s(13) }, { x: x - d * s(13), y: y - s(24) }, Math.max(1, s(0.7)), '#9aa0b5'); circ(x - d * s(13), y - s(24.5), s(1.1), '#6b6f86');   // antena
    circ(x, y, s(18), '#c9cdd9'); circ(x - d * s(0.8), y - s(0.8), s(17.2), '#eef0f8'); A(0.6, () => circ(x - d * s(5), y - s(8), s(6), '#ffffff'));
    R(x + d * s(5) - s(3), y - s(18.2), s(6), s(3), '#fff4c2');                                                                    // lanterna
    g.fillStyle = '#9aa0b5'; g.beginPath(); g.ellipse(V.x, V.y, V.rx + s(1.4), V.ry + s(1.4), 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1e2440'; g.beginPath(); g.ellipse(V.x, V.y, V.rx, V.ry, 0, 0, Math.PI * 2); g.fill();
    const pele = o.pele ? o.pele : quem === 'vega' ? '#c99a76' : quem === 'vinny' ? '#e2b48e' : '#d3a07a', cab = o.cab ? o.cab : quem === 'vega' ? '#2a1a1e' : quem === 'vinny' ? '#5a3a22' : '#2e2018';
    const vx = V.x + d * s(0.6), vy = V.y + s(0.8);
    const el = (ex, ey, rx, ry, cor, i0 = 0, f0 = Math.PI * 2) => { g.fillStyle = cor; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, i0, f0); g.fill(); };
    g.save(); g.beginPath(); g.ellipse(V.x, V.y, V.rx, V.ry, 0, 0, Math.PI * 2); g.clip();
    A(0.5, () => R(V.x - V.rx, V.y - V.ry, V.rx * 2, V.ry * 2, '#2a3050'));
    if (quem === 'vega') el(vx, vy + s(2), s(12), s(15), cab);
    el(vx, vy + s(16), s(10), s(5.5), '#8a8fa4');                                  // gola interna
    el(vx, vy + s(1.5), s(9.4), s(11.8), pele); A(0.28, () => el(vx - d * s(4.5), vy + s(3), s(5), s(9.5), '#6a3a2a'));
    el(vx, vy - s(6.4), s(9.8), s(6), cab, Math.PI, 0); R(vx - s(9.6), vy - s(6.6), s(19.2), s(1.8), cab);   // cabelo e franja
    for (const l of [-1, 1]) {
      const ex = vx + d * s(1.2) + l * s(3.9), ey = vy + s(0.4), h = Math.max(0.12, Math.min(1.25, ab)) * s(1.7);
      if (ab < 0.16) R(ex - s(2), ey, s(4), Math.max(1, s(0.5)), '#4a2a20');       // olho fechado
      else { el(ex, ey, s(2.1), h, '#f6f2ea'); g.save(); g.beginPath(); g.ellipse(ex, ey, s(2.1), h, 0, 0, Math.PI * 2); g.clip(); circ(ex + s((o.pupX || 0) * 0.75), ey + s((o.pupY || 0) * 0.5), s(1.15), '#2a1c18'); g.restore(); if (ab < 0.8) R(ex - s(2.2), ey - h - s(0.5), s(4.4), Math.max(1, s(0.6)), '#8a5a44'); }
      g.save(); g.translate(ex, ey - s(3.4)); g.rotate(-l * (o.sobr || 0) * 0.22); g.fillStyle = cab; g.fillRect(-s(2.3), -s(0.4), s(4.6), s(0.9)); g.restore();
    }
    R(vx + d * s(1.4), vy + s(2.4), s(1.1), s(2.2), '#a8704e');                     // nariz
    let abre = 0;                                                                    // a boca abre com o volume da voz
    if (o.boca && t < (o.fim ?? 1e9)) { const v = volume(t); abre = v === null ? Math.abs(Math.sin(t * 11)) : clamp((v - 0.1) * 1.5); }
    el(vx + d * s(1), vy + s(7.2), s(2.6 - abre * 0.6), s(0.45 + abre * 1.6), '#6a2a28'); if (abre > 0.4) R(vx + d * s(1) - s(1.4), vy + s(7.2) - s(abre * 1.2), s(2.8), s(0.6), '#f2ece2');
    if (o.vapor) for (let i = 0; i < 40; i++) { const q = hash(i, 1302); A(0.16 * Math.min(1, o.vapor), () => circ(vx + (hash(i, 1301) - 0.5) * s(26), vy + s(15) - q * s(26) * o.vapor, s(3 + hash(i, 1303) * 3), '#e6eef4')); }
    for (let i = 0; i < (o.gotas || 0); i++) { const q = ((t * 0.35 + hash(i, 1304)) % 1), gx = vx + (hash(i, 1305) - 0.5) * s(20), gy = vy - s(12) + q * s(25); A(0.9, () => { R(gx - 0.5, gy - s(3), Math.max(1, s(0.5)), s(3), '#cfe6f6'); circ(gx, gy, s(0.9), '#eaf8ff'); }); }
    A(0.14, () => { g.fillStyle = VG; g.beginPath(); g.ellipse(V.x - d * s(5), V.y - s(7), s(3), s(7), d * 0.5, 0, Math.PI * 2); g.fill(); });
    g.restore();
    return V;
  }
  // a boca de três placas, de frente
  function boca(x, y, r, ab, t) {
    if (r < 2) return;
    brilho(x, y, r * 2.1, VERDE, 0.5 * ab); circ(x, y, r * 1.02, '#2a2238'); circ(x, y, r * 0.86, '#2a0f1c'); circ(x, y, r * 0.62, '#12060c'); circ(x, y, r * 0.3, '#061612'); brilho(x, y, r * 0.55, VERDE, 0.9);
    for (let an = 0; an < 3; an++) { const n = 18 - an * 4, rr = r * (0.84 - an * 0.19); for (let i = 0; i < n; i++) { const b = i / n * Math.PI * 2 + an * 0.4 + t * 0.15 * (an % 2 ? 1 : -1); seg({ x: x + Math.cos(b) * rr, y: y + Math.sin(b) * rr }, { x: x + Math.cos(b) * rr * 0.78, y: y + Math.sin(b) * rr * 0.78 }, Math.max(1, r * 0.05), an ? '#b8d8d0' : '#f2fffb'); } }
    for (let j = 0; j < 3; j++) {
      const b = -Math.PI / 2 + j * Math.PI * 2 / 3, L = r * (1.15 + 0.6 * ab), P = (an, d) => ({ x: x + Math.cos(b + an) * d, y: y + Math.sin(b + an) * d });
      const p1 = P(-0.72, r * 0.98), p2 = P(0.72, r * 0.98), c1 = P(-0.62, L * 1.02), c2 = P(0.62, L * 1.02), tip = P(0, L * 1.12), dentro = P(0, r * 0.86);
      const gp = g.createLinearGradient(p1.x, p1.y, p2.x, p2.y); gp.addColorStop(0, '#8a7e9e'); gp.addColorStop(0.5, '#574b6a'); gp.addColorStop(1, '#2e2640');
      g.fillStyle = gp; g.beginPath(); g.moveTo(p1.x, p1.y); g.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y); g.quadraticCurveTo(c2.x, c2.y, p2.x, p2.y); g.quadraticCurveTo(dentro.x, dentro.y, p1.x, p1.y); g.fill();
      for (const k of [-0.36, 0, 0.36]) A(0.55, () => seg(P(k, r * 1.02), P(k * 0.35, L * 1.02), Math.max(1, r * 0.03), '#2a2238')); g.strokeStyle = '#b0a6c8'; g.lineWidth = Math.max(1, r * 0.04); g.beginPath(); g.moveTo(p1.x, p1.y); g.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y); g.stroke();
      for (let k = 0; k < 4; k++) circ(P(-0.45 + k * 0.3, r * 1.0).x, P(-0.45 + k * 0.3, r * 1.0).y, Math.max(1, r * 0.045), '#f2fffb');
    }
  }
  // um monte de areia visto de lado, com a luz do pulso por baixo e o rastro atrás
  function monte(x, y, e, t, o = {}) {
    const d = o.dir || -1, w = 30 * e, h = 13 * e, ux = o.anda ? Math.sin(t * 9) * e : 0;
    if (o.anda) for (let i = 1; i < 9; i++) A(0.5 * (1 - i / 9), () => { g.fillStyle = '#5e3a28'; g.beginPath(); g.ellipse(x - d * i * 11 * e, y, 10 * e, (5 - i * 0.4) * e, 0, Math.PI, 0); g.fill(); });
    g.fillStyle = '#1a0e0a'; g.beginPath(); g.ellipse(x, y + 1.5 * e, w * 1.12, 4 * e, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, '#a06a48'); gr.addColorStop(1, '#4a2c1e');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + ux, y, w, h, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.15 + i * 0.17); A(0.6, () => seg({ x: x + Math.cos(a) * w * 0.4, y: y + Math.sin(a) * h * 0.4 }, { x: x + Math.cos(a) * w * 0.9, y: y + Math.sin(a) * h * 0.9 }, 1, '#2a1710')); }
    brilho(x, y - h * 0.3, w, VERDE, 0.1 + 0.4 * onda7(t, o.t7 || 0));
    if (o.anda) for (let i = 0; i < 12; i++) { const q = (t * 1.9 + hash(i, 1310)) % 1; A(1 - q, () => R(x + d * w * 0.7 + (hash(i, 1311) - 0.5) * w, y - h * 0.5 - Math.sin(q * Math.PI) * 14 * e, Math.max(1, 1.6 * e), Math.max(1, 1.6 * e), '#c08a5a')); }
  }
  function medir(x, y, r, v, t) {
    circ(x, y, r + 5, '#3a3352'); circ(x, y, r, '#f0ead8');
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.75 + i / 14 * 1.5); seg({ x: x + Math.cos(a) * r * 0.82, y: y + Math.sin(a) * r * 0.82 }, { x: x + Math.cos(a) * r * 0.94, y: y + Math.sin(a) * r * 0.94 }, 1.4, i < 5 ? COR.alerta : '#3a3352'); }
    const a = Math.PI * (0.75 + clamp(v) * 1.5) + Math.sin(t * 11) * 0.012; seg({ x, y }, { x: x + Math.cos(a) * r * 0.75, y: y + Math.sin(a) * r * 0.75 }, 2.6, '#c22f3e'); circ(x, y, 4, '#1b1530');
  }
  const bota = (x, y, cor) => { R(x - 16, -10, 32, y - 18, '#d8dbe6'); R(x - 16, y - 48, 32, 6, '#8a8fa4'); R(x - 17, y - 36, 34, 8, cor); g.fillStyle = '#6b6f86'; g.beginPath(); g.roundRect(x - 20, y - 28, 58, 28, 8); g.fill(); R(x - 20, y - 5, 58, 5, '#3a3d50'); };

  // ---------------------------------------------------------------- uma ação por fala
  const AC = {
    antenaAcesa(t, kf, c) {   // a antena do traje do VinnY acesa; os anéis do sinal varrem a planície e os montes
      noite(t, c); for (let i = 0; i < 4; i++) monte(40 + i * 125, 180 + (i % 2) * 5, 0.45, t, { anda: true, dir: i < 2 ? 1 : -1 });
      R(150, 150, 190, 120, '#e4e6f0'); R(150, 150, 190, 5, '#ffffff'); R(150, 190, 190, 12, VV);
      const v = Math.sin(t * 34) * 3; seg({ x: 285, y: 150 }, { x: 285 + v, y: 62 }, 4, '#9aa0b5'); circ(285 + v, 60, 6, '#ff5a5a'); brilho(285 + v, 60, 40, '#ff3b4a', 0.8);
      anel(285, 60, t, COR.alerta, { r: 330, n: 5, v: 0.7, w: 2.5 }); rotulo('TRANSMITINDO', 130, 70, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff', 34);
    },
    quatroDedos(t, kf, c) {   // o Batata conta nos dedos: quatro pulsos
      noite(t, c, { perto: 0.25 }); rosto(130, 124, 2.5, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 1.2, sobr: 0.6 });
      const n = Math.min(4, 1 + Math.floor(kf * 4.6)), x = 340, y = 166;
      R(x - 22, y + 14, 44, 100, '#d8dbe6'); R(x - 24, y + 10, 48, 10, '#6b6f86'); g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - 27, y - 28, 54, 44, 12); g.fill();
      for (let i = 0; i < 4; i++) { const h = i < n ? 50 : 8; g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - 26 + i * 13.5, y - 26 - h, 11.5, h + 10, 5); g.fill(); g.fillStyle = '#6b6f86'; if (i < n) g.fillRect(x - 26 + i * 13.5, y - 48, 11.5, 1.5); }
      rotulo(n + (n > 1 ? ' PULSOS' : ' PULSO'), 340, 62, COR.ouro, 38);
    },
    falaRadio(t, kf, c) {   // o VinnY no rádio, tonto, o visor embaçado
      noite(t, c, { perto: 0.2 }); const z = Math.sin(t * 1.6) * 5;
      rosto(190 + z, 128, 3, 'vinny', 1, t, { boca: 1, fim: c.fim, olho: 0.62, pupX: Math.sin(t * 2) * 0.8, vapor: 0.8, gotas: 6, sobr: 0.4 });
      luva(372, 182, Math.PI - 0.3, 1.2); aparelho(340, 142, 1.35, true, t, { cor: VV, ang: -0.15 }); anel(350, 70, t, COR.alerta, { r: 130 });
    },
    seguraOmbro(t, kf, c) {   // o Batata chega e segura o ombro do VinnY
      noite(t, c); const x = lerp(110, 196, suave(clamp(kf * 2.4)));
      tubo(t, x, 290); ele(292, t, { dir: -1, esc: 4.2 }); const B = eu(x, t, { esc: 4.2, dir: 1, pose: 'estende', mao: { x: Math.min(x + 66, 272), y: CH - 92 } }); falou(c, B.lamp.x + 10, B.lamp.y + 18, t, VB);
    },
    balancaTonto(t, kf, c) {   // a cabeça do VinnY balança, os olhos rodam
      noite(t, c, { perto: 0.3 }); girado(240, 230, Math.sin(t * 1.9) * 0.14, () => rosto(230, 132, 3.3, 'vinny', 1, t, { boca: 1, fim: c.fim, olho: 0.5, pupX: Math.sin(t * 3) * 1.1, pupY: Math.cos(t * 3) * 0.7, vapor: 0.9, gotas: 6, sobr: 0.9 }));
      for (let i = 0; i < 3; i++) { const q = t * 1.5 + i * 2.1; circ(240 + Math.cos(q) * 104, 50 + Math.sin(q) * 8, 3, COR.ouro); }
    },
    tomaRadio(t, kf, c) {   // duas mãos no mesmo rádio: a do Batata puxa e leva
      noite(t, c, { perto: 0.35 }); const u = suave(clamp(kf * 1.9 - 0.25));
      luva(lerp(370, 440, u), 152, Math.PI - 0.1, 1.5); aparelho(lerp(290, 176, u), lerp(142, 122, u), 2, true, t, { cor: VV, ang: lerp(0.1, -0.3, u) }); luva(lerp(30, 118, clamp(kf * 6)) , 160, -0.1, 1.5); R(0, 166, 44, 9, VB);
      if (u > 0.05 && u < 0.95) for (let i = 0; i < 7; i++) A(0.5, () => R(200 + i * 12, 100 + i * 14, 40, 1.5, '#ffffff'));
    },
    gritaRadio(t, kf, c, p) {   // o Batata grita no rádio: corpo inteiro na 1ª vez, o rosto na 2ª
      noite(t, c, { perto: 0.15 }); const s = Math.sin(t * 21) * 2;
      if (p.perto) { rosto(180 + s, 136, 3.8, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9, gotas: 2 }); luva(404, 206, Math.PI + 0.35, 1.3); aparelho(374, 158, 1.7, true, t, { cor: VV, ang: -0.2 }); }
      else { ele(64, t, { esc: 3.6, dir: 1 }); eu(180, t, { esc: 4.6, dir: 1, pose: 'estende', mao: { x: 232, y: 124 } }); aparelho(238, 116, 0.8, true, t, { cor: VV, ang: 0.2 }); }
      anel(p.perto ? 392 : 246, p.perto ? 66 : 74, t, COR.alerta, { r: 260, n: 5, v: 1.1 });
    },
    areiaSobe(t, kf, c) {   // o chão sobe debaixo das botas e racha, com luz verde por baixo
      noite(t, c, { semColonia: true, perto: 0.1 }); const u = saida(clamp(kf * 1.3)), tr = (hash(Math.floor(t * 24), 8) - 0.5) * 3 * u;
      g.save(); g.translate(tr, 0); const yy = (x) => 212 - 34 * u * Math.exp(-((x - 240) ** 2) / 9000);
      g.fillStyle = '#6a4230'; g.beginPath(); g.moveTo(-10, PH + 4); for (let x = -10; x <= PW + 10; x += 5) g.lineTo(x, yy(x)); g.lineTo(PW + 10, PH + 4); g.fill(); brilho(240, 214, 130, VERDE, 0.5 * u);
      for (let i = 0; i < 7; i++) { const x0 = 150 + i * 30; A(u, () => seg({ x: x0, y: yy(x0) + 3 }, { x: x0 + (hash(i, 9) - 0.5) * 30, y: yy(x0) + 40 }, 2, '#1a0c08')); }
      bota(180, yy(188), VB); bota(290, yy(298), VB);
      for (let i = 0; i < 40; i++) { const q = (t * 1.4 + hash(i, 1320)) % 1, x = hash(i, 1321) * PW; A((1 - q) * u, () => R(x, yy(x) - Math.sin(q * Math.PI) * 46, 3, 3, '#b07a54')); } g.restore();
    },
    radioNaBoca(t, kf, c, p) {   // desconfiado, o rádio colado no visor
      noite(t, c, { perto: 0.4 });
      if (p.lado) { rosto(330, 130, 3.1, 'voce', -1, t, { boca: 1, fim: c.fim, olho: 0.75, sobr: -0.7 }); luva(120, 196, -0.3, 1.2); aparelho(160, 142, 1.6, true, t, { ang: 0.2 }); rotulo('A SENHA', 100, 62, COR.ouro, 38); }
      else { rosto(170, 128, 3.3, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 0.8, sobr: -0.8 }); luva(384, 190, Math.PI + 0.25, 1.25); aparelho(350, 142, 1.7, true, t, { cor: VV, ang: -0.15 }); }
    },
    abracoCurto(t, kf, c) {   // o VinnY pula e agarra o Batata
      noite(t, c); const u = suave(clamp(kf * 2)), pulo = Math.abs(Math.sin(t * 8)) * 4;
      tubo(t, 214, lerp(310, 262, u)); eu(200, t, { esc: 4.2, dir: 1 }); ele(lerp(320, 250, u), t, { esc: 4.2, y: CH - pulo, dir: -1, pose: 'estende', mao: { x: lerp(286, 202, u), y: CH - 92 - pulo } });
      for (let i = 0; i < 12; i++) { const q = (t * 0.7 + i / 12) % 1; A(1 - q, () => R(226 + Math.cos(i * 2.4) * (20 + q * 90), 90 + Math.sin(i * 2.4) * (12 + q * 40), 2, 2, COR.ouro)); }
    },
    sentaAlivio(t, kf, c) {   // o VinnY cai de joelhos; no horizonte, a torre apagada
      noite(t, c); eu(80, t, { dir: 1, esc: 4.2 }); const V = ele(180, t, { esc: 4.4, pose: 'agacha', dir: 1 });
      for (let i = 0; i < 14; i++) { const q = (t * 0.4 + i / 14) % 1; A(0.25 * (1 - q), () => circ(216 + q * 34, 152 - q * 20 + Math.sin(i) * 6, 3 + q * 8, '#dfe8f0')); }
      falou(c, V.lamp.x + 10, V.lamp.y + 18, t, VV); g.strokeStyle = VG; g.lineWidth = 1.5; g.beginPath(); g.arc(442, 127, 14, 0, Math.PI * 2); g.stroke(); rotulo('TORRE APAGADA', 396, 98, VG, 26);
    },
    puxaMangueira(t, kf, c) {   // o Batata puxa o VinnY pela mangueira
      noite(t, c, { semColonia: true }); for (let i = 0; i < 4; i++) monte(40 + i * 130, 182, 0.35, t, { anda: true, dir: 1 });
      const u = kf * 30; ele(120 + u, t, { esc: 4.2, dir: 1, pose: kf > 0.5 ? 'anda' : 'parado' }); const B = eu(300 + u, t, { esc: 4.2, pose: 'estende', dir: -1, mao: { x: 262 + u, y: CH - 62 } });
      mangueira({ x: 262 + u, y: CH - 62 }, { x: 140 + u, y: CH - 58 }, t, { barriga: -2 + Math.sin(t * 6) * 5 }); falou(c, B.lamp.x - 10, B.lamp.y + 18, t, VB, -1);
    },
    montesDosLados(t, kf, c) {   // um monte passa atrás, outro na frente; vocês parados no meio
      noite(t, c, { semColonia: true }); monte(lerp(-40, 200, kf), 186, 1.5, t, { anda: true, dir: 1 });
      eu(225, t, { esc: 3, y: 216 }); ele(276, t, { esc: 3, y: 216, dir: -1 }); monte(lerp(560, 300, kf), 246, 2.4, t, { anda: true, dir: -1 });
    },
    olharPerdido(t, kf, c) {   // o VinnY olha para uma barraca que não está ali
      noite(t, c, { perto: 0.3, semColonia: true }); A(0.3 + 0.12 * Math.sin(t * 2), () => { barracaFora(78, 176, t); barracaFora(82, 176, t); }); rotulo('?', 78, 112, '#c9ced9', 56);
      rosto(290, 130, 3.6, 'vinny', -1, t, { boca: 1, fim: c.fim, olho: 0.6, pupX: -1 + Math.sin(t * 0.9) * 0.9, vapor: 0.9, gotas: 7, sobr: 0.7 });
    },
    pegadasAtras(t, kf, c) {   // de cima: as pegadas de vocês vão para o outro lado, longe da barraca
      R(0, 0, PW, PH, '#2a1912'); for (let i = 0; i < 160; i++) A(0.5, () => R(hash(i, 1330) * PW, hash(i, 1331) * PH, 4, 1, i % 2 ? '#3e261b' : '#180d08'));
      const pos = (u) => ({ x: lerp(110, 400, u), y: 180 - u * 60 + Math.sin(u * 5) * 16 }), n = Math.floor(clamp(kf * 1.4) * 20);
      A(0.7, () => barracaFora(58, 176, t)); for (let i = 0; i < n; i++) { const q = pos(i / 20); marcaBota(q.x, q.y + (i % 2 ? 9 : -9), -0.2, 1.4, { plano: true }); }
      const q = pos(n / 20); circ(q.x + 8, q.y - 11, 9, '#eef0f8'); circ(q.x + 8, q.y - 11, 5, VB); circ(q.x + 4, q.y + 11, 9, '#eef0f8'); circ(q.x + 4, q.y + 11, 5, VV); seg({ x: 34, y: 140 }, { x: 84, y: 186 }, 3, COR.alerta); rotulo('COLÔNIA ›', 400, 60, COR.ouro, 32);
    },
    quartoPasso(t, kf, c) {   // três pegadas numeradas; a bota do VinnY desce na quarta
      noite(t, c, { semColonia: true, perto: 0.15 }); const q = clamp((kf - 0.4) * 3.2), bate = kf > 0.7, tr = bate ? (hash(Math.floor(t * 26), 5) - 0.5) * 6 : 0;
      g.save(); g.translate(tr, 0); R(-10, 200, PW + 20, 80, '#4a2c1e'); for (let i = 0; i < 3; i++) { marcaBota(60 + i * 74, 212, 0, 2.4); rotulo(String(i + 1), 60 + i * 74, 186, '#5ef2d0', 34); }
      bota(lerp(212, 312, q), 210 - Math.sin(q * Math.PI) * 42, VV); if (bate) { anel(322, 212, t, COR.alerta, { r: 220, ach: 0.2, w: 3, v: 1.4, n: 4 }); rotulo('4', 390, 150, COR.alerta, 80); } g.restore();
    },
    derruba(t, kf, c) {   // o Batata se joga e derruba o VinnY
      noite(t, c, { semColonia: true }); const u = saida(clamp(kf * 1.8)), xv = lerp(270, 280, u), xb = lerp(110, 195, u);
      girado(xv, CH, u * 1.3, () => ele(xv, t, { esc: 4, pose: 'cai', dir: 1 })); girado(xb, CH, u * 0.95, () => eu(xb, t, { esc: 4, pose: 'estende', dir: 1, mao: { x: xb + 50, y: CH - 82 } }));
      for (let i = 0; i < 9; i++) A(0.4 * (1 - kf), () => R(60 + i * 14, 120 + i * 11, 60, 1.5, '#ffffff')); for (let i = 0; i < 26; i++) { const q = (t * 1.5 + hash(i, 1340)) % 1; A((1 - q) * u, () => R(260 + (hash(i, 1341) - 0.5) * 190, CH - q * 40, 3, 3, '#a8784e')); }
    },
    naoLevanta(t, kf, c) {   // o VinnY caído de costas; a lanterna do Batata nele
      noite(t, c, { semColonia: true }); girado(200, 216, -Math.PI / 2, () => ele(200, t * 0.15, { esc: 4.2, y: 270, dir: 1 }));
      const B = eu(370, t, { esc: 4.2, pose: 'agacha', dir: -1, mao: { x: 326, y: CH - 30 } }); mangueira({ x: 352, y: CH - 46 }, { x: 200, y: CH - 20 }, t, { barriga: 8 }); feixe(B.lamp.x, B.lamp.y, Math.PI - 0.35, 260, 0.14, 0.4);
    },
    olhoFechando(t, kf, c) {   // as pálpebras caem e o quadro fecha junto
      noite(t, c, { perto: 0.55 }); girado(240, 140, -0.3 - kf * 0.12, () => rosto(226, 140, 4, 'vinny', 1, t, { boca: 1, fim: c.fim, olho: Math.max(0.02, 0.65 * (1 - kf * 1.1)), vapor: 0.9, gotas: 8, sobr: 0.2 }));
      const f = clamp(kf * 1.1 - 0.35); R(0, 0, PW, 70 * f, '#020104'); R(0, PH - 70 * f, PW, 70 * f, '#020104');
    },
    sacodeVisor(t, kf, c) {   // o Batata, de frente para o VinnY, segura o capacete dele com as duas mãos e sacode; a cabeça vai e volta atrasada
      noite(t, c, { perto: 0.3 }); const forca = 0.35 + 0.65 * clamp(kf * 3), th = Math.sin(t * 9) * 0.2 * forca, atraso = Math.sin(t * 9 - 1.2) * 0.12 * forca;
      const B = { x: 132, y: 150 }, Vc = { x: 330, y: 142 }, e = 3.2, gira = (q) => { const dx = q.x - Vc.x, dy = q.y - (Vc.y + 16 * e); return { x: Vc.x + dx * Math.cos(th) - dy * Math.sin(th), y: Vc.y + 16 * e + dx * Math.sin(th) + dy * Math.cos(th) }; };
      const braco = (ombro, mao, cot) => { seg(ombro, cot, 17, '#b8bccb'); seg(ombro, cot, 14, '#e4e6f0'); seg(cot, mao, 15, '#b8bccb'); seg(cot, mao, 12, '#e4e6f0'); circ(cot.x, cot.y, 8, '#d8dbe6'); };
      const mD = gira({ x: Vc.x + 17.6 * e, y: Vc.y + 1 * e }), mE = gira({ x: Vc.x - 17.6 * e, y: Vc.y + 1 * e });
      braco({ x: B.x + 50, y: B.y + 56 }, mD, { x: lerp(B.x + 50, mD.x, 0.5), y: Math.max(B.y + 56, mD.y) + 44 });   // o braço do fundo passa por trás do capacete dele
      girado(B.x, B.y + 60, th * 0.25, () => rosto(B.x, B.y, 2.8, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 1 }));
      girado(Vc.x, Vc.y + 16 * e, th, () => rosto(Vc.x, Vc.y, e, 'vinny', -1, t, { olho: 0.15 + 0.25 * Math.max(0, Math.sin(t * 9 - 2)), pupX: atraso * 6, vapor: 0.9, gotas: 7, sobr: 0.3 }));
      braco({ x: B.x + 62, y: B.y + 38 }, mE, { x: lerp(B.x + 62, mE.x, 0.55), y: Math.max(B.y + 38, mE.y) + 30 });
      for (const [m, l] of [[mD, 1], [mE, -1]]) { g.save(); g.translate(m.x, m.y); g.rotate(th); g.fillStyle = '#9aa0b5'; g.beginPath(); g.roundRect(-9, -16, 18, 32, 7); g.fill(); for (let i = 0; i < 3; i++) R(-l * 7 - 2, -12 + i * 8, 4, 6, '#b4b9cc'); g.restore(); }
      for (let i = 0; i < 6; i++) A(0.35 * forca, () => { const q = (t * 3 + i / 6) % 1; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.arc(Vc.x, Vc.y, 72 + q * 16, Math.PI * (1.25 + i * 0.1), Math.PI * (1.32 + i * 0.1)); g.stroke(); });
    },
    maoValvula(t, kf, c) {   // os dedos na válvula vermelha do capacete; a semente ainda apagada, até acender
      noite(t, c, { perto: 0.5 }); circ(310, 136, 112, '#d8dbe6'); circ(310, 136, 104, '#eef0f8'); g.fillStyle = '#161b36'; g.beginPath(); g.ellipse(358, 140, 54, 74, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 30; i++) A(0.2, () => circ(358 + (hash(i, 1) - 0.5) * 80, 146 + (hash(i, 2) - 0.2) * 70, 11, '#dfe8f0'));
      circ(236, 140, 24, '#4a4e64'); circ(236, 140, 18, '#ff5a3d'); R(222, 137, 28, 6, '#ffd0c0'); rotulo('PURGA', 240, 100, '#c22f3e', 28); luva(lerp(70, 176, suave(clamp(kf * 1.8))), 146, 0, 1.35);
      const on = kf > 0.93 ? 1 : 0.06; R(52, 94, 34, 26, '#8a4a2a'); seg({ x: 69, y: 94 }, { x: 71, y: 74 }, 2, VV); R(64, 72, 8, 4, '#6be08a'); R(71, 70, 8, 4, '#6be08a'); brilho(70, 78, 44, VERDE, on);
    },
    jato(t, kf, c, p) {   // a purga: o jato branco (1) e o visor limpando de cima para baixo (2)
      const ab = kf > 0.12 && kf < (p.n === 1 ? 0.78 : 0.6); noite(t, c, { perto: 0.25, semColonia: p.n === 2 });
      if (p.n === 1) {
        ele(310, t, { esc: 4.4, pose: 'agacha', dir: 1 }); eu(196, t, { esc: 4.4, pose: 'estende', dir: 1, mao: { x: 268, y: CH - 96 } });
        if (ab) { for (let i = 0; i < 70; i++) { const q = (t * 2.2 + hash(i, 1350)) % 1; A((1 - q) * 0.8, () => circ(284 + q * 60 + (hash(i, 1351) - 0.5) * 70 * q, CH - 108 - q * 90 + (hash(i, 1352) - 0.5) * 30 * q, 1.5 + q * 8, '#f2f8ff')); } brilho(284, CH - 106, 60, '#cfe6ff', 0.6); } rotulo('ABRE NO PULSO', 110, 66, '#5ef2d0', 32); return;
      }
      const lim = clamp(kf * 1.3), V = rosto(240, 120, 4.2, 'vinny', 1, t, { olho: 0.12 + 0.3 * lim }), vx = V.x, vy = V.y;
      g.save(); g.beginPath(); g.ellipse(vx, vy, V.rx, V.ry, 0, 0, Math.PI * 2); g.clip(); for (let i = 0; i < 90; i++) { const y = vy - V.ry + lim * V.ry * 2 + hash(i, 1354) * V.ry * 2; A(0.3, () => circ(vx + (hash(i, 1353) - 0.5) * V.rx * 2, y, 11, '#e6eef4')); } g.restore();
      if (ab) for (let i = 0; i < 40; i++) { const q = (t * 2 + hash(i, 1355)) % 1; A((1 - q) * 0.8, () => circ(126 - q * 110, 110 - q * 50 + (hash(i, 1356) - 0.5) * 50 * q, 2 + q * 9, '#f2f8ff')); }
    },
    piscaAcorda(t, kf, c) {   // o VinnY pisca e volta a focar
      noite(t, c, { perto: 0.35 }); rosto(210, 136, 3.8, 'vinny', 1, t, { boca: 1, fim: c.fim, olho: lerp(0.35, 1, clamp(kf * 1.6)) * (Math.abs(Math.sin(t * 3)) > 0.18 ? 1 : 0.1), gotas: 1, pupX: 0.6 }); brilho(400, 80, 90, '#fff4c2', 0.4);
    },
    testaComTesta(t, kf, c) {   // os dois capacetes se encostam
      noite(t, c, { perto: 0.4 }); const u = 14 * saida(clamp(kf * 2.5)); brilho(240, 130, 120, '#ffc27a', 0.3); rosto(152 + u, 134, 2.9, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 0.85 }); rosto(328 - u, 138, 2.9, 'vinny', -1, t, { olho: 0.7, gotas: 1 });
    },
    olhaPonteiro(t, kf, c) {   // o VinnY olha o ponteiro do cilindro
      noite(t, c, { perto: 0.5 }); rosto(120, 130, 2.7, 'vinny', 1, t, { boca: 1, fim: c.fim, olho: 0.8, pupX: 0.9, pupY: 0.4 }); medir(340, 142, 70, 18 / 45, t); rotulo('18 MIN', 340, 182, '#c22f3e', 34); rotulo('O CILINDRO DOS DOIS', 340, 52, '#c9ced9', 24);
    },
    seisDedos(t, kf, c) {   // cinco dedos mais um: seis minutos
      noite(t, c, { perto: 0.5 });
      for (const [x, n] of [[150, 4], [330, 1]]) { R(x - 22, 186, 44, 90, '#d8dbe6'); R(x - 24, 182, 48, 10, '#6b6f86'); g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - 27, 142, 54, 44, 12); g.fill(); for (let i = 0; i < 4; i++) { const h = i < n ? 46 : 8; g.beginPath(); g.roundRect(x - 26 + i * 13.5, 146 - h, 11.5, h + 8, 5); g.fill(); } if (n === 4) { g.save(); g.translate(x + 22, 164); g.rotate(-0.7); g.beginPath(); g.roundRect(0, -6, 36, 12, 6); g.fill(); g.restore(); } }
      rotulo('CUSTOU 6 MIN', 240, 64, Math.floor(t * 4) % 2 ? COR.alerta : '#ffffff', 58);
    },
    levantaApoiado(t, kf, c) {   // o VinnY levanta apoiado no Batata
      noite(t, c); const u = suave(clamp(kf * 1.5)); eu(180, t, { esc: 4.2, pose: 'estende', dir: 1, mao: { x: 226, y: CH - 50 - u * 22 } }); const V = ele(270, t, { esc: 4.2, pose: u < 0.5 ? 'agacha' : 'estende', dir: -1, mao: { x: 228, y: CH - 50 - u * 22 } }); falou(c, V.lamp.x - 10, V.lamp.y + 18, t, VV, -1);
    },
    soltaRadio(t, kf, c) {   // o rádio sai do encaixe no peito do traje
      noite(t, c, { perto: 0.35 }); R(90, 50, 250, 230, '#e4e6f0'); R(90, 50, 250, 6, '#ffffff'); R(90, 186, 250, 18, VV); const u = suave(clamp(kf * 1.5 - 0.2));
      R(168, 80, 72, 88, '#1b1728'); R(174, 86, 60, 76, '#0a0812'); luva(254 + u * 130, 166, Math.PI + 0.15, 1.25); aparelho(204 + u * 130, 126 - u * 6, 1.4, false, t, { cor: VV, ang: u * 0.3 }); if (u > 0.05 && u < 0.4) brilho(204, 120, 50, '#ffffff', 0.6);
    },
    doisRadios(t, kf, c) {   // dois rádios lado a lado; um vai embora
      noite(t, c, { perto: 0.5 }); const ap = clamp(kf * 2 - 0.7); A(1 - ap * 0.7, () => aparelho(140, 150, 2, false, t, { cor: VV })); luva(344, 220, -1.5, 1.2); aparelho(340, 150, 2, false, t, { cor: VB });
      if (ap > 0.1) A(ap, () => seg({ x: 96, y: 80 }, { x: 186, y: 200 }, 5, COR.alerta)); if (ap > 0.5) rotulo('SOBRA UM', 240, 52, COR.ouro, 38);
    },
    cravaRadio(t, kf, c) {   // o rádio entra na areia e o dedo aperta o botão
      noite(t, c, { semColonia: true, perto: 0.1 }); R(0, 200, PW, 80, '#4a2c1e'); const d = suave(clamp(kf * 2.2)), on = kf > 0.95; const ap = clamp(kf * 3.2 - 2);
      aparelho(240, lerp(90, 172, d), 1.8, on, t, { cor: VV }); g.fillStyle = '#7a4c34'; g.beginPath(); g.ellipse(240, 212, 54, 10, 0, 0, Math.PI * 2); g.fill(); R(180, 212, 120, 20, '#4a2c1e'); if (d < 0.98) luva(294, lerp(90, 172, d), Math.PI, 1.2); else luva(lerp(340, 275, ap), lerp(150, 161, ap), Math.PI, 1.2, 1);
    },
    afastam(t, kf, c) {   // três passos, parados; o rádio cravado fica no lugar e vai ficando para trás
      noite(t, c); const dt = t - c.inicio, anda = (dt % 3.4) < 1.7, passos = Math.floor(dt / 3.4) * 1.7 + Math.min(dt % 3.4, 1.7), x = 150 + passos * 18;
      g.fillStyle = '#6a4230'; g.beginPath(); g.ellipse(92, 230, 22, 5, 0, 0, Math.PI * 2); g.fill(); aparelho(92, 214, 0.75, false, t, { cor: VV });
      for (let i = 0; i < Math.floor(passos * 2); i++) marcaBota(126 + i * 9, 236 + (i % 2) * 6, 0, 0.8);
      ele(x, t, { esc: 3.6, pose: anda ? 'anda' : 'parado' }); const B = eu(x + 74, t, { esc: 3.6, pose: anda ? 'anda' : 'parado' }); tubo(t, x + 11, x + 62); feixe(B.lamp.x, B.lamp.y, 0.1, 190, 0.12, 0.3);
      rotulo(anda ? '3 PASSOS' : 'PARADOS', 300, 56, anda ? '#5ef2d0' : '#9aa0b5', 36); rotulo(`${Math.round(passos * 2)} M`, 92, 180, '#c9ced9', 24);
    },
    iscaChama(t, kf, c) {   // o rádio sozinho na areia, chamando; vocês pequenos, longe, de costas
      noite(t, c, { semColonia: true, perto: 0.1 }); const on = Math.floor((t - c.plano_ini) * 1.1) % 2 === 0; costas(392, 186, 1.05, VV, t); costas(410, 186, 1.05, VB, t + 1);
      g.setLineDash([4, 6]); g.strokeStyle = '#c9ced9'; g.lineWidth = 1; g.beginPath(); g.moveTo(190, 214); g.lineTo(390, 190); g.stroke(); g.setLineDash([]); rotulo('60 M', 300, 186, '#c9ced9', 22);
      aparelho(140, 186, 1.8, on, t, { cor: VV, ang: -0.06 }); g.fillStyle = '#6a4230'; g.beginPath(); g.ellipse(140, 228, 56, 10, 0, 0, Math.PI * 2); g.fill(); if (on) anel(154, 88, t, COR.alerta, { r: 300, n: 5, v: 0.8 });
    },
    soltaOmbros(t, kf, c) {   // o VinnY se curva, as mãos nos joelhos
      noite(t, c); eu(140, t, { esc: 4.2, dir: 1 }); const V = ele(270, t, { esc: 4.6, dir: 1, pose: 'estende', y: CH + 4 * saida(clamp(kf * 2)), mao: { x: 296, y: CH - 46 } }); falou(c, V.lamp.x + 10, V.lamp.y + 18, t, VV);
    },
    observaLongo(t, kf, c) {   // de costas, lá longe o rádio piscando e os doze montes fechando a roda em volta dele, todos no mesmo passo
      noite(t, c, { semColonia: true }); const dt = t - c.inicio, anda = (dt % 2.4) < 1.2, prog = Math.min(1, (Math.floor(dt / 2.4) * 1.2 + Math.min(dt % 2.4, 1.2)) * 0.05), R0 = { x: 250, y: 176 };
      circ(R0.x, R0.y, 2.5, anda ? '#ff5a5a' : '#5a2030'); if (anda) { brilho(R0.x, R0.y, 18, '#ff3b4a', 0.8); anel(R0.x, R0.y, t, COR.alerta, { r: 60, ach: 0.35, n: 3 }); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = lerp(150, 46, prog); monte(R0.x + Math.cos(a) * r, R0.y + Math.sin(a) * r * 0.22, 0.24 + 0.05 * Math.sin(a), t, { anda, dir: Math.cos(a) > 0 ? -1 : 1, t7: c.plano_ini }); }
      costas(150, 268, 4.2, VB, t); costas(340, 268, 4.2, VV, t + 1); rotulo('RÁDIO · 60 M', 250, 150, '#c9ced9', 20);
    },
    apontaMontes(t, kf, c) {   // o Batata aponta para a roda de montes lá longe: qual virou primeiro?
      noite(t, c, { semColonia: true }); const R0 = { x: 350, y: 176 }; circ(R0.x, R0.y, 2.5, '#ff5a5a'); brilho(R0.x, R0.y, 14, '#ff3b4a', 0.5);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; monte(R0.x + Math.cos(a) * 60, R0.y + Math.sin(a) * 13, 0.22, t, { dir: -1 }); }
      ele(50, t, { esc: 4.2 }); const B = eu(150, t, { esc: 4.6, pose: 'aponta', dir: 1 }); falou(c, B.lamp.x + 10, B.lamp.y + 18, t, VB); if (kf > 0.35) rotulo('QUAL VIROU PRIMEIRO?', 350, 110, COR.ouro, 28);
    },
    maoPeixe(t, kf, c) {   // um cardume no mar da Terra, virando
      R(0, 0, PW, PH, '#071626'); for (let i = 0; i < 7; i++) A(0.12, () => { g.fillStyle = '#5ab0e0'; g.beginPath(); g.moveTo(40 + i * 66, 0); g.lineTo(80 + i * 66, 0); g.lineTo(30 + i * 60, PH); g.lineTo(-20 + i * 60, PH); g.fill(); });
      for (let i = 0; i < 60; i++) { const fase = (t - c.plano_ini) * 2.2 - hash(i, 1362) * 0.9, s = Math.sin(fase) > 0 ? 1 : -1, x = 240 + (hash(i, 1360) - 0.5) * 270 - Math.cos(fase) * 34, y = 128 + (hash(i, 1361) - 0.5) * 150; g.fillStyle = i % 5 ? '#9fc4dc' : '#e2f2fa'; g.beginPath(); g.ellipse(x, y, 9, 3.4, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x - s * 7, y); g.lineTo(x - s * 14, y - 5); g.lineTo(x - s * 14, y + 5); g.fill(); R(x + s * 5 - 1, y - 1, 2, 2, '#07101a'); }
    },
    riscaAreia(t, kf, c) {   // o Batata desenha na areia: peixes um a um × aqui todos juntos
      R(0, 0, PW, PH, '#3a2218'); for (let i = 0; i < 170; i++) A(0.5, () => R(hash(i, 1370) * PW, hash(i, 1371) * PH, 4, 1, i % 2 ? '#54342a' : '#20110b')); const risco = (p, q, w) => { seg({ x: p.x + 2, y: p.y + 1 }, { x: q.x + 2, y: q.y + 1 }, w + 2, '#8a5a40'); seg(p, q, w, '#120805'); }, a = clamp(kf * 2.2), b = clamp(kf * 2.4 - 1.2);
      for (let i = 0; i < 5; i++) { const u = clamp(a * 5 - i), x = 60 + i * 30; if (u > 0) { risco({ x, y: 160 }, { x, y: 160 - 60 * u }, 4, '#150a06'); if (u >= 1) { risco({ x, y: 100 }, { x: x - 6, y: 110 }, 3, '#150a06'); risco({ x, y: 100 }, { x: x + 6, y: 110 }, 3, '#150a06'); } } }
      rotulo('PEIXES: 1 POR 1', 120, 74, VG, 32); if (b > 0) { for (let i = 0; i < 5; i++) { const x = 300 + i * 30; risco({ x, y: 160 }, { x, y: 160 - 60 * b }, 4, '#150a06'); } rotulo('AQUI: JUNTOS', 360, 74, COR.alerta, 32); } luva(b > 0 ? lerp(290, 400, b) : lerp(70, 200, a), 214, -1.1, 1.1, 1);
    },
    olhaChao(t, kf, c) {   // os olhos do Batata descem para o chão, a luz verde sobe no rosto
      noite(t, c, { semColonia: true, perto: 0.35 }); brilho(240, 270, 240, VERDE, 0.25 + 0.5 * onda7(t, c.plano_ini)); rosto(214, 130, 3.8, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 1.3, pupY: lerp(0, 1.2, suave(clamp(kf * 1.4))), sobr: 0.3 });
    },
    viraDevagar(t, kf, c) {   // o VinnY se vira para a boca da chaminé, lá atrás
      noite(t, c); const d = kf < 0.45 ? 1 : -1; g.fillStyle = '#030208'; g.beginPath(); g.ellipse(50, 204, 44, 10, 0, 0, Math.PI * 2); g.fill(); brilho(50, 200, 70, VERDE, 0.25 + 0.6 * onda7(t, c.plano_ini)); eu(370, t, { esc: 4.4, dir: -1 }); const V = ele(250, t, { esc: 4.6, dir: d }); feixe(V.lamp.x, V.lamp.y, d > 0 ? 0.1 : Math.PI - 0.2, 220, 0.12, 0.3); falou(c, V.lamp.x + d * 10, V.lamp.y + 18, t, VV, d);
    },
    jaVai(t, kf, c) {   // o VinnY já está indo para o leste; a mangueira estica e segura
      noite(t, c, { semColonia: true }); const u = suave(clamp(kf * 1.6)); eu(150, t, { esc: 4.2, dir: 1 }); const V = ele(246 + u * 46, t, { esc: 4.2, pose: 'anda', dir: 1 }); tubo(t, 162, 234 + u * 46, { barriga: 24 - 26 * u }); feixe(V.lamp.x, V.lamp.y, 0, 180, 0.12, 0.35); rotulo('LESTE ›', 400, 66, COR.ouro, 36);
    },
    maoTremeRadio(t, kf, c) {   // a luva do Batata tremendo com o rádio aberto
      noite(t, c, { perto: 0.6 }); const s = Math.sin(t * 27) * 2.5; luva(250 + s, 214, -1.5, 1.6); aparelho(250 + s, 150, 1.9, true, t, { ang: s * 0.01 }); anel(270, 48, t, COR.alerta, { r: 190, v: 0.9 });
    },
    puxaBraco(t, kf, c) {   // o VinnY puxa o braço do Batata
      noite(t, c); const s = Math.sin(t * 8) * 4; eu(300, t, { esc: 4.4, dir: 1, pose: 'estende', mao: { x: 342, y: CH - 88 } }); aparelho(350, CH - 98, 0.75, true, t); const V = ele(190 + s, t, { esc: 4.4, dir: 1, pose: 'estende', mao: { x: 262 + s, y: CH - 74 } }); falou(c, V.lamp.x + 10, V.lamp.y + 18, t, VV);
    },
    baixaRadio(t, kf, c) {   // o Batata abaixa o rádio: as duas estão escutando, uma de cada lado
      noite(t, c, { perto: 0.2 }); const y = lerp(110, 156, suave(clamp(kf * 1.5))); rosto(130, 128, 2.8, 'voce', 1, t, { boca: 1, fim: c.fim, olho: 0.7, pupX: 0.6, pupY: 0.6 }); luva(388, y + 48, Math.PI + 0.3, 1.2); aparelho(350, y, 1.6, true, t);
      for (const [x, d] of [[288, -1], [412, 1]]) for (let r = 0; r < 3; r++) { g.strokeStyle = VG; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 10, 8 + r * 8, d > 0 ? -0.8 : Math.PI - 0.8, d > 0 ? 0.8 : Math.PI + 0.8); g.stroke(); }
    },
    iscaEngolida(t, kf, c) {   // perto do rádio, longe de vocês: a areia estufa, a cabeça sobe fechada, abre as três placas, leva o rádio e afunda
      noite(t, c, { semColonia: true, perto: 0.1 }); const ch = 214, X = 250;
      costas(420, 176, 0.8, VV, t); costas(434, 176, 0.8, VB, t + 1); rotulo('VOCÊS · 60 M', 427, 150, '#9aa0b5', 18);
      const inc = clamp((kf - 0.22) / 0.18), sobe = clamp((kf - 0.4) / 0.2), abre = clamp((kf - 0.5) / 0.12), fecha = clamp((kf - 0.68) / 0.1), desce = clamp((kf - 0.8) / 0.2);
      const topo = ch + 30 - 95 * suave(sobe) + 110 * desce * desce, boca = abre * (1 - fecha), tr = (hash(Math.floor(t * 24), 8) - 0.5) * 4 * inc * (1 - desce);
      g.save(); g.translate(tr, 0);
      if (sobe > 0 && desce < 1) { const pts = []; for (let i = 0; i < 20; i++) pts.push({ x: X + Math.sin(i * 0.5 + t * 2) * 3 * i * 0.2, y: topo + i * 9 }); verme(pts, 24, t, { chao: ch + 4, t7: c.plano_ini, boca: boca * 0.95 }); }
      g.fillStyle = '#4a2c1e'; g.beginPath(); g.moveTo(0, PH); g.lineTo(0, ch); for (let x = 0; x <= PW; x += 5) g.lineTo(x, ch - 16 * inc * (1 - sobe) * Math.exp(-((x - X) ** 2) / 1800)); g.lineTo(PW, PH); g.fill();
      if (inc > 0 && sobe < 1) { brilho(X, ch, 70, VERDE, 0.5 * inc); for (let i = 0; i < 6; i++) A(inc, () => seg({ x: X - 30 + i * 12, y: ch - 10 * inc }, { x: X - 34 + i * 13 + (hash(i, 9) - 0.5) * 16, y: ch + 10 }, 2, '#1a0c08')); }
      if (sobe > 0) jorro(X, ch, 1.6 * (1 - desce), t, 3, 1.3);
      const no = sobe <= 0 ? { x: X, y: ch - 16 - 16 * inc, a: (hash(Math.floor(t * 20), 4) - 0.5) * 0.3 * inc } : kf < 0.6 ? { x: X, y: topo - 22 + 14 * boca, a: 0.2 } : null;
      const dentro = clamp((kf - 0.6) / 0.08);
      if (no) aparelho(no.x, no.y, 1.1, kf < 0.6, t, { cor: VV, ang: no.a }); else if (kf >= 0.6 && dentro < 1) A(1 - dentro, () => aparelho(X, topo - 10 + dentro * 20, 1.1 * (1 - dentro * 0.5), false, t, { cor: VV, ang: 0.4 }));
      if (kf < 0.55 && Math.floor((t - c.inicio) * 2.2) % 2 === 0) anel(X + 8, ch - 70, t, COR.alerta, { r: 160 });
      g.restore();
    },
    medeLeste(t, kf, c) {   // o VinnY aponta para o leste: 600 m
      noite(t, c, { semColonia: true }); g.setLineDash([6, 6]); g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.moveTo(160, 192); g.lineTo(160 + 262 * clamp(kf * 1.6), 178); g.stroke(); g.setLineDash([]); R(424, 168, 14, 10, '#b8913f'); R(430, 168, 2, 10, '#ff5a3d');
      const V = ele(90, t, { esc: 4.4, pose: 'aponta', dir: 1 }); rotulo('600 M', 300, 160, COR.ouro, 36); if (kf > 0.5) rotulo('NO PULSO: ~30 MIN', 310, 70, COR.alerta, 34); falou(c, V.lamp.x + 10, V.lamp.y + 18, t, VV);
    },
    mostraPonteiro(t, kf, c) {   // dezesseis minutos contra trinta
      noite(t, c, { perto: 0.55 }); rosto(366, 130, 2.6, 'voce', -1, t, { boca: 1, fim: c.fim, olho: 1.1, sobr: 0.5 }); medir(140, 138, 74, 16 / 45, t); rotulo('16 MIN', 140, 182, '#c22f3e', 34); rotulo('16 DE AR × 30 DE CAMINHO', 240, 50, Math.floor(t * 3) % 2 ? COR.alerta : '#ffffff', 28);
    },
    doisLados(t, kf, c) {   // as lanternas varrem os dois lados: nada
      R(0, 0, PW, PH, '#050409'); for (let i = 0; i < 60; i++) R(hash(i, 1390) * PW, hash(i, 1391) * 100, 1, 1, '#4a4a66'); R(0, 176, PW, PH, '#1a0f0c'); const d = kf < 0.5 ? 1 : -1;
      const V = colono(276, CH, t, { quem: 'vinny', esc: 4, dir: d, fase: 1 }), B = colono(206, CH, t, { quem: 'voce', esc: 4, dir: d }); for (const q of [V, B]) feixe(q.lamp.x, q.lamp.y, d > 0 ? -0.02 : Math.PI + 0.02, 230, 0.1, 0.45); A(d > 0 ? 1 : 0.25, () => rotulo('LESTE ›', 400, 66, COR.ouro, 36)); A(d < 0 ? 1 : 0.25, () => rotulo('‹ SUL', 80, 66, VG, 36));
    },
  };
  return { VB, VV, VG, VERDE, LUVA, CH, setC, volume, visor, dunas, anel, falou, noite, mangueira, eu, ele, tubo, luva, aparelho, rosto, boca, monte, medir, bota, costas, AC };
})();
