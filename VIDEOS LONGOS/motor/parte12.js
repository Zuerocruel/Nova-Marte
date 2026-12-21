// Parte 12 ("Ninguém no volante") · peças próprias. Só age quando LT.parte === 12.
// Parte par: você = VinnY (VERDE, 'voce' no colono), parceiro = Batata (LARANJA, 'vinny' no colono). Nos closes: rV = VinnY, rB = Batata.
// Geografia: norte em cima, LESTE à direita, OESTE à esquerda, Enzo e a colônia ao SUL (embaixo).
const P12 = (function () {
  const { rotulo, VB, VV, VG, VE, VERDE, VERM, GIZ, LUVA, setC, noite, anel, luva, rB, rV, pal, desde } = P11;
  const { roverTopo, domo, doAlto } = P11C;
  const CASCO = '#7b7690', ESC = '#2a2738', TELA = '#5ef2d0';
  const vin = (x, t, o = {}) => colono(x, o.y || 226, t, { quem: 'voce', esc: 3.6, ...o });               // você, verde
  const bat = (x, t, o = {}) => colono(x, o.y || 226, t, { quem: 'vinny', esc: 3.6, fase: 1.4, ...o });   // Batata, laranja
  const des = (t, c, perto = 0.3) => noite(t, c, { semColonia: true, perto });
  const rr = (x, y, w, h, r, cor) => { g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const grad = (x0, y0, x1, y1, ...cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
  const treme = (t, n, f) => { const k = Math.floor(t * 24); g.save(); g.translate((hash(k, 5) - 0.5) * n, (hash(k, 6) - 0.5) * n); f(); g.restore(); };
  const curva = (t, t0 = 0, cada = 3) => { const u = (t - t0) / cada, i = Math.floor(u), f = u - i, a = i % 2 ? -1 : 1; return lerp(-a, a, suave(clamp(f * 2.6))); };   // -1..1, vira e segura

  // o volante, sempre com uma marca vermelha no alto para o giro aparecer
  function volante(x, y, r, ang, o = {}) {
    g.save(); g.translate(x, y); g.scale(1, o.chato ?? 0.9); g.rotate(ang);
    g.lineCap = 'round'; g.strokeStyle = '#0c0a14'; g.lineWidth = r * 0.27; g.beginPath(); g.arc(0, r * 0.05, r, 0, 7); g.stroke();
    for (const a of [Math.PI / 2, Math.PI * 1.12, -Math.PI * 0.12]) seg({ x: 0, y: 0 }, { x: Math.cos(a) * r, y: Math.sin(a) * r }, r * 0.17, '#4d4a62');
    g.strokeStyle = '#35324a'; g.lineWidth = r * 0.2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.strokeStyle = '#6e6a88'; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 1.04, 0, 7); g.stroke();
    g.strokeStyle = VERM; g.lineWidth = r * 0.2; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2 - 0.16, -Math.PI / 2 + 0.16); g.stroke();
    circ(0, 0, r * 0.27, '#22202f'); circ(0, 0, r * 0.18, '#5d5976'); g.restore();
  }
  const aro = (x, y, r, a, chato = 0.9) => ({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * chato });
  // braço que vem de fora da tela até a luva
  const braco = (a, b, ang, e = 1.2, cor = VV, dedos = 4) => { const w = 26 * e; seg(a, b, w + 3, '#8f94a8'); seg(a, b, w, '#d8dbe6'); const m = { x: lerp(a.x, b.x, 0.62), y: lerp(a.y, b.y, 0.62) }, n = { x: lerp(a.x, b.x, 0.7), y: lerp(a.y, b.y, 0.7) }; g.lineCap = 'butt'; g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(n.x, n.y); g.stroke(); g.lineCap = 'round'; luva(b.x, b.y, ang, e, dedos); };

  // ---------------------------------------------------------------- o rover desconhecido, de lado (d = 1: anda para a direita)
  // porta 0..1 (corre para trás), ang = giro do volante, luz = cabine acesa
  function roverLado(x, ch, e, t, o = {}) {
    const d = o.d || 1, an = o.anda || 0, b = an ? Math.sin(t * 17) * 0.6 : 0, po = clamp(o.porta || 0);
    g.save(); g.translate(x, ch); g.fillStyle = 'rgba(5,3,8,0.55)'; g.beginPath(); g.ellipse(0, 1, 62 * e, 5 * e, 0, 0, 7); g.fill(); g.scale(d * e, e);
    for (const wx of [-38, 0, 38]) { circ(wx, -11, 11.5, '#0c0a12'); circ(wx, -11, 9.5, '#2c2838'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * an * 6; seg({ x: wx + Math.cos(a) * 3, y: -11 + Math.sin(a) * 3 }, { x: wx + Math.cos(a) * 9, y: -11 + Math.sin(a) * 9 }, 1.4, '#575169'); } circ(wx, -11, 3, '#8a859f'); }
    g.translate(0, b);
    rr(-54, -32, 108, 15, 4, grad(0, -32, 0, -17, '#8d88a4', '#3d394e')); R(-54, -21, 108, 2, '#1c1926');
    rr(-54, -50, 26, 20, 3, '#5a566c'); R(-52, -47, 22, 2, '#7d7893'); for (let i = 0; i < 3; i++) R(-50, -42 + i * 3.4, 18, 1.4, '#332f42');   // caixa de carga
    rr(-30, -76, 84, 46, 9, grad(0, -76, 0, -30, '#918ca8', CASCO, '#4c475e'));
    // vão da porta e o que se vê lá dentro
    const dentro = o.luz === 0 ? '#0a0912' : grad(0, -70, 0, -32, '#6b5a3c', '#3a3040');
    rr(-26, -71, 27, 41, 3, '#0d0b14'); if (po > 0) { g.save(); g.beginPath(); g.rect(-25, -70, 25, 39); g.clip(); g.fillStyle = dentro; g.fillRect(-25, -70, 25, 39); rr(-21, -55, 6, 20, 2, '#2b2838'); rr(-21, -41, 16, 6, 2, '#353145'); g.restore(); }
    // a janela: banco vazio e o volante
    rr(5, -72, 45, 27, 6, '#17141f'); g.save(); g.beginPath(); g.roundRect(7, -70, 41, 23, 5); g.clip(); g.fillStyle = dentro; g.fillRect(7, -70, 41, 23);
    rr(11, -63, 7, 19, 3, '#1f1c2a'); rr(12, -67, 6, 6, 2, '#1f1c2a'); R(11, -61, 2, 17, '#4b465c');
    g.save(); g.translate(36, -54); g.rotate(-0.35); g.scale(0.5, 1); g.strokeStyle = '#120f1a'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); const va = o.ang || 0; for (let i = 0; i < 3; i++) seg({ x: 0, y: 0 }, { x: Math.cos(va + i * 2.09) * 8, y: Math.sin(va + i * 2.09) * 8 }, 1.8, '#120f1a'); circ(Math.cos(va - 1.57) * 8, Math.sin(va - 1.57) * 8, 1.9, VERM); g.restore(); if (o.gente) for (const [hx, cor] of [[16, VV], [26, VB]]) { circ(hx, -58, 4.6, '#eef0f8'); R(hx - 3.5, -54.5, 7, 2, cor); } seg({ x: 38, y: -53 }, { x: 45, y: -47 }, 2, '#120f1a');
    A(0.13, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(26, -70); g.lineTo(32, -70); g.lineTo(20, -47); g.lineTo(14, -47); g.fill(); }); g.restore();
    // a porta
    if (o.semPorta !== true) { const px0 = -26 - po * 27; rr(px0, -71, 27, 41, 3, '#6b667f'); rr(px0 + 1, -70, 25, 39, 2, '#837e99'); rr(px0 + 5, -66, 17, 14, 3, '#1b1826'); if (po < 0.1 && o.luz !== 0) rr(px0 + 6, -65, 15, 12, 2, '#5e5138'); R(px0 + 20, -46, 3, 7, '#2b2738'); }
    // sujeira, antena, faróis
    for (let i = 0; i < 26; i++) A(0.35, () => R(-52 + hash(i, 121) * 104, -34 + hash(i, 122) * 14, 2 + hash(i, 123) * 6, 1, '#a0714c')); for (let i = 0; i < 9; i++) A(0.4, () => R(-28 + hash(i, 124) * 76, -76 + hash(i, 125) * 4, 5, 1, '#c79a70'));
    seg({ x: -22, y: -76 }, { x: -25, y: -98 }, 1.3, '#9aa0b5'); circ(-25, -98, 1.8, Math.floor(t * 1.6) % 2 ? VERM : '#4a1a22'); R(6, -79, 34, 3, '#4a465c');
    rr(50, -30, 6, 9, 2, '#fff8dc'); g.restore();
    if (o.luz !== 0) { brilho(x + d * 27 * e, ch - 58 * e, 34 * e, '#ffcf7a', 0.45); if (po) brilho(x - d * 12 * e, ch - 50 * e, 34 * e * po, '#ffcf7a', 0.5); }
    if (o.farol !== 0) { feixe(x + d * 54 * e, ch - 25 * e, d > 0 ? 0.05 : Math.PI - 0.05, 190 * e, 0.17, 0.5); brilho(x + d * 54 * e, ch - 25 * e, 22 * e, '#fff4c2', 1); }
    if (an) for (let i = 0; i < 14; i++) { const q = (t * 1.3 + hash(i, 126)) % 1; A(0.45 * (1 - q), () => circ(x - d * (40 + q * 60) * e, ch - (3 + q * 16 * hash(i, 127)) * e, (2 + q * 6) * e, '#7a5236')); }
  }
  // o rover visto por trás, indo embora
  function roverTras(x, y, e, t, o = {}) {
    const b = Math.sin(t * 16) * 0.5 * e; for (const l of [-1, 1]) rr(x + l * 21 * e - 6 * e, y - 18 * e, 12 * e, 19 * e, 3 * e, '#0f0c16');
    rr(x - 20 * e, y - 27 * e + b, 40 * e, 18 * e, 3 * e, '#4a465c'); rr(x - 17 * e, y - 48 * e + b, 34 * e, 23 * e, 5 * e, '#625d76'); rr(x - 13 * e, y - 44 * e + b, 26 * e, 13 * e, 3 * e, '#8a7038'); brilho(x, y - 38 * e, 26 * e, '#ffcf7a', 0.5);
    for (const [l, cor] of [[-5, VV], [6, VB]]) { circ(x + l * e, y - 35 * e + b, 4.2 * e, '#eef0f8'); R(x + l * e - 3 * e, y - 32.4 * e + b, 6 * e, 1.6 * e, cor); }
    if (o.vidro) o.vidro(x, y - 38 * e + b); for (const l of [-1, 1]) { R(x + l * 15 * e - 2 * e, y - 22 * e + b, 4 * e, 3 * e, VERM); brilho(x + l * 15 * e, y - 20 * e, 10 * e, VERM, 0.8); }
  }

  // ---------------------------------------------------------------- por dentro
  // o deserto visto por um vidro: rumo desloca tudo para os lados, v = velocidade. fora = o que mais aparece lá
  function paisagem(x, y, w, h, t, o = {}) {
    g.save(); g.beginPath(); if (o.forma) o.forma(); else g.roundRect(x, y, w, h, o.r ?? 12); g.clip();
    const ru = (o.rumo || 0), hz = y + h * (o.hz ?? 0.62); g.fillStyle = grad(0, y, 0, hz + 10, '#05040f', '#1b1330', '#43253a'); g.fillRect(x, y, w, h);
    for (let i = 0; i < 90; i++) { const sx = ((hash(i, 131) * 700 - ru * 0.6) % 700 + 700) % 700 + x - 100, sy = y + hash(i, 132) * h * 0.55; A(0.35 + 0.5 * hash(i, 133), () => R(sx, sy, hash(i, 134) > 0.9 ? 2 : 1, 1, '#c9d0f0')); }
    if (o.atras) o.atras(hz);
    P9.dunas(hz, h * 0.09, 150, 40 + ru * 0.8 + (o.lado || 0) * t * 20, '#33202e', '#1d1220'); P9.dunas(hz + h * 0.12, h * 0.11, 230, 120 + ru * 1.3 + (o.lado || 0) * t * 70, '#4a2c22', '#2a1812');
    if (o.fora) o.fora(hz); g.restore();
  }
  // a cabine olhando para a frente. o: ang volante, rumo, fora(hz), tela(x,y,w,h), bancos, v poeira, semVolante
  function frente(t, c, o = {}) {
    const forma = () => { g.moveTo(76, 30); g.lineTo(404, 30); g.lineTo(446, 156); g.lineTo(34, 156); g.closePath(); }, v = o.v ?? 1, pulo = v ? Math.sin(t * 7) * 0.8 : 0;
    g.fillStyle = grad(0, 0, 0, PH, '#2b283d', '#14121c'); g.fillRect(0, 0, PW, PH);
    paisagem(34, 30, 412, 126, t, { forma, rumo: o.rumo, atras: o.atras, hz: 0.62, fora(hz) {
      feixe(150, 196, -Math.PI / 2 - 0.02, 120, 0.42, 0.34); feixe(330, 196, -Math.PI / 2 + 0.02, 120, 0.42, 0.34);
      if (v) for (let i = 0; i < 26; i++) { const q = (t * 0.7 * v + hash(i, 141)) % 1, dx = (hash(i, 142) - 0.5) * 460; A(0.6 * q, () => R(240 + dx * q * q - (o.vira || 0) * q * 60, hz + 6 + q * q * 52, 1 + q * 4, 1 + q * 1.4, '#c08a5a')); }
      if (o.fora) o.fora(hz); } });
    for (const [a, b] of [[{ x: 76, y: 28 }, { x: 404, y: 28 }], [{ x: 76, y: 28 }, { x: 32, y: 158 }], [{ x: 404, y: 28 }, { x: 448, y: 158 }]]) { seg(a, b, 11, '#15131f'); seg(a, b, 7, '#4b475e'); }
    A(0.07, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(300, 32); g.lineTo(344, 32); g.lineTo(268, 154); g.lineTo(210, 154); g.fill(); });
    g.save(); g.translate(0, pulo); rr(-10, 154, 500, 130, 10, grad(0, 154, 0, PH, '#4a465c', '#2b2839', '#171520')); R(0, 157, PW, 2, '#77728c');
    for (let i = 0; i < 60; i++) A(0.35, () => R(hash(i, 143) * PW, 158 + hash(i, 144) * 14, 3 + hash(i, 145) * 9, 1, '#b08660'));   // pó no painel: ninguém limpa isso há tempo
    rr(196, 168, 88, 50, 5, '#0b0a12'); rr(199, 171, 82, 44, 4, '#07211b'); brilho(240, 193, 56, TELA, 0.35); if (o.tela) o.tela(199, 171, 82, 44); else for (let i = 0; i < 3; i++) R(206, 180 + i * 11, 40 + hash(i, 146) * 26, 3, '#2f9c86');
    for (let i = 0; i < 8; i++) circ(306 + (i % 4) * 13, 178 + Math.floor(i / 4) * 13, 3, Math.floor(t * 1.5 + i * 1.7) % 4 ? '#37b36a' : COR.ouro);
    if (!o.semVolante) { R(120, 204, 16, 50, '#1b1826'); volante(128, 200, 40, o.ang || 0, { chato: 0.8 }); }
    g.restore();
    if (o.bancos) for (const x of [128, 356]) { rr(x - 40, 214, 80, 80, 16, '#100e18'); rr(x - 37, 217, 74, 80, 14, grad(x - 37, 0, x + 37, 0, '#4d4860', '#2c293a')); rr(x - 21, 192, 42, 28, 10, '#100e18'); rr(x - 19, 194, 38, 25, 9, '#474259'); for (let i = 0; i < 3; i++) R(x - 26, 230 + i * 11, 52, 1.5, '#211e2d'); }
  }
  // parede de dentro, para os closes: janela com o deserto correndo, corrimão, luzes. jx = onde fica a janela
  function dentro(t, c, o = {}) {
    const jx = o.jx ?? 150, jw = o.jw ?? 190, jy = o.jy ?? 52, jh = o.jh ?? 104;
    g.fillStyle = grad(0, 0, PW, PH, '#38344b', '#242133', '#151320'); g.fillRect(-6, -6, PW + 12, PH + 12);
    for (let x = 30; x < PW; x += 86) { R(x, 0, 2, PH, '#1a1826'); R(x + 2, 0, 1, PH, '#4b475f'); for (let y = 16; y < PH; y += 40) circ(x + 9, y, 1.6, '#5e5974'); }
    if (jw) { rr(jx - 7, jy - 7, jw + 14, jh + 14, 18, '#100e18'); rr(jx - 5, jy - 5, jw + 10, jh + 10, 16, '#565169'); paisagem(jx, jy, jw, jh, t, { lado: o.v ?? 1, rumo: o.rumo, fora: o.fora, atras: o.atras }); A(0.08, () => { g.save(); g.beginPath(); g.roundRect(jx, jy, jw, jh, 12); g.clip(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(jx + jw * 0.6, jy); g.lineTo(jx + jw * 0.76, jy); g.lineTo(jx + jw * 0.4, jy + jh); g.lineTo(jx + jw * 0.2, jy + jh); g.fill(); g.restore(); }); }
    seg({ x: 0, y: 34 }, { x: PW, y: 34 }, 5, '#15131f'); seg({ x: 0, y: 33 }, { x: PW, y: 33 }, 2, '#6b6680'); brilho(o.lx ?? 240, 14, 170, '#ffcf7a', o.lampada ?? 0.4);
  }
  // a voz passando de capacete a capacete, pelo vidro
  const vidro = (x, y, t, c, e = 1) => { if (t > c.fim_voz) return; for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; A(1 - q, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(x, y, (6 + q * 18) * e, s - 0.8, s + 0.8); g.stroke(); } }); } };
  // balão do que a pessoa está imaginando
  function pensa(x, y, w, h, u, de, f) {
    if (u <= 0.02) return; const s = 0.7 + 0.3 * saida(u); A(u, () => { for (let i = 0; i < 3; i++) circ(lerp(de.x, x, 0.2 + i * 0.17), lerp(de.y, y + h * 0.3, 0.2 + i * 0.17), 3 + i * 2, '#e8e4f4'); });
    g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); A(u, () => { rr(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 20, '#e8e4f4'); g.save(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 17); g.clip(); f(); g.restore(); }); g.restore();
  }
  // ---------------------------------------------------------------- a mão que mede: braço esticado, n dedos em pé
  function regua(x, y, e, n, t) {
    const L = 21 * e, w = n * L, bx = Math.sin(t * 2.1) * 0.8, by = Math.sin(t * 1.6) * 0.8; g.save(); g.translate(bx, by);
    rr(x - 27 * e, y + 104 * e, 54 * e, 170 * e, 8, '#a4a9bc'); rr(x - 25 * e, y + 104 * e, 48 * e, 170 * e, 8, '#e0e3ee'); R(x - 27 * e, y + 134 * e, 54 * e, 9 * e, VV); rr(x - 30 * e, y + 98 * e, 60 * e, 12 * e, 4, '#6b6f86');
    const lar = Math.max(w, 60 * e); for (let i = 0; i < n; i++) { const fx = x - w / 2 + i * L, dy = n === 1 ? 0 : [6, 0, 2, 9][i] * e; rr(fx, y + dy, L - 1, 84 * e, L * 0.48, '#6d7288'); rr(fx + 1, y + 1 + dy, L - 4, 80 * e, L * 0.44, grad(fx, 0, fx + L, 0, '#c2c7d8', LUVA, '#7b8098')); R(fx + 4, y + 32 * e + dy, L - 9, 1.5, '#5f647a'); }
    rr(x - lar / 2 - 2, y + 58 * e, lar + 4, 46 * e, 13 * e, '#6d7288'); rr(x - lar / 2, y + 58 * e, lar, 43 * e, 12 * e, grad(0, y + 58 * e, 0, y + 100 * e, '#b0b5c8', '#868ba2'));
    for (let i = 0; i < 4 - Math.min(n, 3); i++) rr(x - lar / 2 + 4 + i * lar * 0.24, y + 62 * e, lar * 0.22, 26 * e, 6 * e, '#a4a9be');
    g.restore();
  }
  const farois2 = (x, y, sep, r, t, a = 1) => { for (const l of [-1, 1]) { A(a, () => circ(x + l * sep, y, r, '#fff8dc')); brilho(x + l * sep, y, r * 9, '#fff4c2', 0.95 * a); } brilho(x, y, sep * 5 + r * 10, '#ffe9a0', 0.4 * a); };

  // ---------------------------------------------------------------- mapa e tela
  const mapa = () => { R(0, 0, PW, PH, '#0a1420'); for (let x = 0; x < PW; x += 24) A(0.35, () => R(x, 0, 1, PH, '#1e3a4e')); for (let y = 0; y < PH; y += 24) A(0.35, () => R(0, y, PW, 1, '#1e3a4e')); seg({ x: 452, y: 96 }, { x: 452, y: 66 }, 2, '#c9ced9'); seg({ x: 452, y: 66 }, { x: 446, y: 74 }, 2, '#c9ced9'); seg({ x: 452, y: 66 }, { x: 458, y: 74 }, 2, '#c9ced9'); rotulo('N', 452, 54, '#c9ced9', 24); };
  const seta = (a, b, cor, w = 5) => { const an = Math.atan2(b.y - a.y, b.x - a.x); seg(a, b, w, cor); for (const s of [-1, 1]) seg(b, { x: b.x - Math.cos(an + s * 0.6) * w * 3.2, y: b.y - Math.sin(an + s * 0.6) * w * 3.2 }, w, cor); };
  // o monitor do rover de perto; f desenha dentro (x,y,w,h úteis). giz = espaço para a letra embaixo
  function monitor(t, f, o = {}) {
    const y = o.y ?? 66, h = o.h ?? 144; g.fillStyle = grad(0, 0, 0, PH, '#514c64', '#353147', '#1a1824'); g.fillRect(-6, -6, PW + 12, PH + 12); for (let i = 0; i < 130; i++) A(0.4, () => R(hash(i, 151) * PW, hash(i, 152) * PH, 2 + hash(i, 153) * 10, 1, i % 3 ? '#a67f5a' : '#1b1824'));
    for (const [px0, py] of [[30, 60], [450, 60], [30, 214], [450, 214]]) { circ(px0, py, 6, '#1b1824'); circ(px0, py, 4.6, '#6b6680'); R(px0 - 3, py - 0.7, 6, 1.4, '#1b1824'); }
    rr(64, y - 10, 352, h + 20, 12, '#0d0b14'); rr(70, y - 4, 340, h + 8, 8, '#2a2738'); rr(76, y, 328, h, 5, '#061a15'); brilho(240, y + h / 2, 230, TELA, 0.25);
    g.save(); g.beginPath(); g.rect(76, y, 328, h); g.clip(); f(76, y, 328, h); for (let i = 0; i < h; i += 3) A(0.22, () => R(76, y + i, 328, 1, '#000')); A(0.1, () => R(76, y + ((t * 40) % h), 328, 5, TELA)); g.restore();
  }
  return { vin, bat, des, rr, grad, treme, curva, volante, aro, braco, roverLado, roverTras, paisagem, frente, dentro, vidro, pensa, regua, farois2, mapa, seta, monitor, TELA };
})();
