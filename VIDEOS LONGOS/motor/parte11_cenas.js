// Parte 11 · as cenas: uma encenação própria para cada fala. Só age quando LT.parte === 11 (peças em parte11.js).
(function () {
  const { rotulo, VB, VV, VG, VE, VD, VERDE, VERM, GIZ, LUVA, setC, noite, anel, luva, aparelho, monte, bota, costas, ele, rB, rV, rE, rD, pal, desde, escreve, escreveMeio, giz, maoGiz, GIRO, ceuNorte, mira, chaoNoite, areia, recado, roverFrente, cabine, ondaVoz } = P11;
  const verm = (x0, y0, dx, n, R0, t, c, o = {}) => { const pts = []; for (let i = 0; i < n; i++) pts.push({ x: x0 + i * dx, y: y0 + Math.sin(i * 0.4 + t) * (o.amp || 9) }); verme(pts, R0, t, { t7: c.plano_ini, boca: 0, ...o }); };
  const subsolo = (y, x = 0, w = PW) => {
    g.save(); g.beginPath(); g.rect(x, y, w, PH); g.clip();
    const gs = g.createLinearGradient(0, y, 0, PH); gs.addColorStop(0, '#6a4230'); gs.addColorStop(0.15, '#3e241a'); gs.addColorStop(1, '#0a0608'); g.fillStyle = gs; g.fillRect(0, y, PW, PH);
    for (let i = 0; i < 90; i++) A(0.4, () => R(hash(i, 81) * PW, y + 8 + hash(i, 82) * (PH - y), 3, 2, i % 2 ? '#5e3a28' : '#1c0f0a'));
    g.restore();
  };
  // na Parte 11 vale a cena nova; nas outras, a antiga
  const nova = (nome, f) => { const antiga = CENAS[nome]; CENAS[nome] = function (t, k, p, kf, c) { if (LT.parte !== 11 && antiga) return antiga.call(CENAS, t, k, p, kf, c); setC(c); f(t, p, kf, c); }; };

  // ================================================================ TRÊS BATATAS
  // um rosto feito do chiado do rádio: o mesmo rosto do Batata, tingido e rasgado pela interferência
  function eco(x0, w, dir, t, o = {}) {
    g.save(); g.beginPath(); g.rect(x0, 0, w, PH); g.clip(); R(x0, 0, w, PH, '#04110f');
    rB(x0 + w / 2 - dir * 4, 124, 2.9, dir, t, { boca: o.fala ? 1 : 0, fim: o.fim, olho: o.fala ? 1.15 : 0.9, sobr: o.fala ? 0.5 : 0, pupX: 1 });
    g.globalCompositeOperation = 'color'; R(x0, 0, w, PH, '#1f9c86'); g.globalCompositeOperation = 'multiply'; R(x0, 0, w, PH, o.fala ? '#8ff0dc' : '#4a8f84'); g.globalCompositeOperation = 'source-over';
    const f = Math.floor(t * 16);
    for (let y = 0; y < PH; y += 3) A(0.26, () => R(x0, y, w, 1, '#000'));
    for (let i = 0; i < (o.fala ? 60 : 130); i++) A(0.5, () => R(x0 + hash(i, f) * w, hash(i + 50, f) * PH, 2 + hash(i, 5) * 12, 1, '#5ef2d0'));
    for (let i = 0; i < 3; i++) { const yy = Math.floor(hash(i, f) * (PH - 14)), hh = 4 + Math.floor(hash(i, f + 1) * 9), dx = Math.round((hash(i, f + 2) - 0.5) * 14); g.drawImage(px, x0, yy, w, hh, x0 + dx, yy, w, hh); }
    g.restore();
  }
  function flash(t, n, c, o = {}) {
    noite(t, c, { semColonia: true, perto: 0.35 }); rB(240, 128, 3.1, n === 1 ? -1 : 1, t, { boca: 0, olho: 1.35, sobr: 1, pupX: 1.1 });
    eco(0, 150, 1, t, { fala: n === 1, fim: c.fim }); eco(330, 150, -1, t, { fala: n === 2, fim: c.fim });
    for (const x of [150, 327]) R(x, 0, 3, PH, '#0b0914');
    if (t < c.fim_voz && !o.capa) anel(n === 1 ? 75 : 405, 128, t, '#5ef2d0', { r: 95, n: 4, v: 1.2 });
  }
  const CALADO = {
    '00-02'(t, kf, c) {   // de perto: a boca fechada; o rádio fala sozinho embaixo
      noite(t, c, { semColonia: true, perto: 0.5 }); rB(230, 112, lerp(4, 4.9, suave(kf)), 1, t, { boca: 0, olho: 1.3, sobr: 1, pupY: 1 });
      aparelho(410, 190, 1.6, true, t, {}); anel(428, 104, t, '#5ef2d0', { r: 80 }); A(desde(t, pal(c, /boca/)), () => rotulo('BOCA FECHADA', 96, 76, COR.ouro, 32));
    },
    '03-04'(t, kf, c) {   // o dedo longe do botão: o rádio transmite sem você
      noite(t, c, { semColonia: true, perto: 0.5 }); aparelho(190, 150, 2.5, true, t, {}); luva(lerp(300, 400, suave(clamp(kf * 2))), 176, Math.PI, 1.4, 4); anel(218, 44, t, '#5ef2d0', { r: 200, n: 4 }); rotulo('NÃO FOI VOCÊ', 350, 80, COR.alerta, 36);
    },
    '03-06'(t, kf, c) {   // as três vozes, uma em cima da outra: a mesma linha
      R(0, 0, PW, PH, '#061210'); for (let x = 0; x < PW; x += 24) A(0.3, () => R(x, 0, 1, PH, '#1c4a40')); const j = suave(clamp(kf * 1.8));
      [[-56, VB], [0, '#5ef2d0'], [56, '#b98cff']].forEach(([dy, cor]) => ondaVoz(60, 130 + dy * (1 - j), 360, 34, 3 + t * 0.4, cor)); A(j, () => rotulo('IGUAIS', 240, 206, '#ffffff', 44));
    },
    '04-06'(t, kf, c) {   // duas respostas: certas... e erradas
      R(0, 0, PW, PH, '#0d0b18'); const e = desde(t, pal(c, /erradas|nenhuma/)), ok = desde(t, pal(c, /certas/)) * (1 - e);
      for (const [x, s] of [[130, '“NA COLÔNIA”'], [350, '“NO COMANDO”']]) {
        painel(x - 90, 74, 180, 100, '#0a1c19'); rotulo(s, x, 98, '#5ef2d0', 26);
        A(ok, () => { seg({ x: x - 22, y: 140 }, { x: x - 6, y: 156 }, 6, COR.ok); seg({ x: x - 6, y: 156 }, { x: x + 26, y: 120 }, 6, COR.ok); });
        A(e, () => { seg({ x: x - 20, y: 120 }, { x: x + 20, y: 158 }, 7, COR.alerta); seg({ x: x + 20, y: 120 }, { x: x - 20, y: 158 }, 7, COR.alerta); });
      }
    },
    '05-06'(t, kf, c) {   // a estrela que salvou vocês se apaga: o truque foi gasto
      const P = ceuNorte(t, { cx: 280, cy: 164 }); chaoNoite(214, t); const ap = desde(t, pal(c, /truque/), 2.2); brilho(P.vega.x, P.vega.y, 46 * (1 - ap), '#8fc0ff', 1); A(ap * 0.95, () => circ(P.vega.x, P.vega.y, 9, '#0a0918'));
      rB(360, 160, 3.1, -1, t, { boca: 0, olho: 1.1, sobr: 0.8, pupY: -1, pupX: -0.6 }); A(desde(t, pal(c, /aprender/)), () => rotulo('ELA APRENDEU', 150, 190, COR.alerta, 36));
    },
  };
  nova('tresBatatas', (t, p, kf, c) => {
    const n = p.n;
    if (p.fase === 'flash') { flash(t, n, c); rotulo('BATATA?', 75, 214, '#5ef2d0', 34); rotulo('BATATA?', 405, 214, '#5ef2d0', 34); rotulo('VOCÊ', 240, 214, VB, 34); return; }
    if (p.fase === 'calado') return (CALADO[c.id] || CALADO['00-02'])(t, kf, c);
    if (p.fase === 'responde') {   // a falsa responde debaixo da areia; em cima, aquilo que ela só conhece de ouvido
      R(0, 0, PW, 132, '#04110f'); subsolo(118); const esq = n === 1; verm(esq ? 92 : 388, 196, esq ? 15 : -15, 24, 30, t, c, { amp: 7 });
      const bx = esq ? 96 : 384; for (let i = 0; i < 4; i++) { const q = (t * 0.6 + i / 4) % 1; A(1 - q, () => { g.strokeStyle = '#5ef2d0'; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, 176 - q * 90, 12 + q * 40, 5 + q * 12, 0, Math.PI, 0); g.stroke(); }); }
      if (esq) { for (let i = -3; i <= 3; i++) { g.fillStyle = '#aab0c4'; g.beginPath(); g.ellipse(300 + i * 24, 118, 13, 13, 0, Math.PI, 0); g.fill(); R(297 + i * 24, 109, 5, 4, '#ffd98a'); } brilho(300, 108, 90, '#ffb060', 0.35); rotulo('A COLÔNIA', 300, 72, '#ffd98a', 30); }
      else { g.save(); g.beginPath(); g.rect(130, 34, 170, 84); g.clip(); R(130, 34, 170, 84, '#1d2230'); P9.rosto(215, 78, 1.7, 'vega', 1, t, { olho: 1 }); g.restore(); rotulo('COMANDO', 215, 112, VG, 24); }
      return;
    }
    // aprende: no escuro, a cabeça sai fechada da areia, vira para cima... e repete a frase
    noite(t, c, { semColonia: true, perto: 0.45 }); const u = suave(clamp(kf * 1.8)), pts = []; for (let i = 0; i < 20; i++) pts.push({ x: 240 - i * 3 + Math.sin(i * 0.3 + t) * 5, y: 250 - 130 * u + i * 13 });
    g.fillStyle = '#4a2c1e'; g.beginPath(); g.ellipse(226, 234, 120, 30 * u, 0, Math.PI, 0); g.fill(); verme(pts, 46, t, { t7: c.plano_ini, boca: 0.04 * (P9.volume(t) || 0), chao: 232 }); cortinaAreia(pts, 46, t, 232); jorro(226, 230, 1.4, t, 2, 2);
    if (t < c.fim_voz) anel(240, 250 - 130 * u, t, '#5ef2d0', { r: 190, n: 4 }); rotulo('A SUA FRASE', 110, 80, COR.alerta, 34);
  });

  // ================================================================ O TESTE DO GIZ: a palavra na luva
  function costaLuva(x, y, e, t) {   // a mão esquerda aberta, as costas para a câmera, manga e punho
    const s = (v) => v * e, b = Math.sin(t * 1.8) * 1.2; g.save(); g.translate(0, b);
    R(x - s(34), y + s(52), s(68), s(90), '#d8dbe6'); R(x - s(34), y + s(52), s(8), s(90), '#b4b9cc'); R(x - s(38), y + s(46), s(76), s(13), '#6b6f86'); R(x - s(34), y + s(70), s(68), s(7), VB);
    for (const [dx, dy, w, h] of [[-36, -50, 17, 48], [-17, -62, 17, 60], [2, -60, 17, 58], [21, -48, 16, 46]]) {
      g.fillStyle = '#7d8298'; g.beginPath(); g.roundRect(x + s(dx), y + s(dy), s(w), s(h + 20), s(8)); g.fill(); g.fillStyle = LUVA; g.beginPath(); g.roundRect(x + s(dx), y + s(dy), s(w - 2), s(h + 20), s(8)); g.fill(); R(x + s(dx + 2), y + s(dy + h * 0.5), s(w - 6), s(1.4), '#6b6f86');
    }
    g.save(); g.translate(x - s(34), y + s(18)); g.rotate(0.75); g.fillStyle = LUVA; g.beginPath(); g.roundRect(-s(34), -s(9), s(46), s(17), s(8)); g.fill(); g.restore();
    g.fillStyle = LUVA; g.beginPath(); g.roundRect(x - s(38), y - s(12), s(76), s(64), s(13)); g.fill(); A(0.5, () => R(x - s(34), y - s(8), s(68), s(2), '#b8bccb')); g.restore(); return b;
  }
  nova('testeGiz', (t, p, kf, c) => {
    const f = p.fase, PAL = { w: 5, larg: 0.5, esp: 8 }; noite(t, c, { semColonia: true, perto: 0.35 });
    if (f === 'escreve') {
      const oeste = p.palavra === 'OESTE', x = oeste ? 250 : 210, b = costaLuva(x, 128, 1.75, t), u = desde(t, pal(c, /escreve/, 0.3), oeste ? 1.6 : 2.2), ap = oeste ? desde(t, c.inicio, 1.2) : 1;
      if (oeste) { A(0.16, () => { for (let i = 0; i < 12; i++) circ(x - 54 + i * 10, 142 + hash(i, 3) * 10, 9, GIZ); }); if (ap < 1) { A(1 - ap, () => escreveMeio('LESTE', x, 122 + b, 40, 1, GIZ, PAL)); luva(lerp(x + 10, x + 130, ap), 160, Math.PI + 0.3, 1.2, 2); } }
      if (u > 0) { const q = escreveMeio(p.palavra, x, 122 + b, 40, u, GIZ, PAL); if (u < 1) maoGiz(q, 1.1); }
      if (!oeste) A(desde(t, pal(c, /palavra/) - 0.4), () => rotulo('CALADO', 400, 80, COR.ouro, 38));
      else A(desde(t, pal(c, /intercom/)), () => { circ(412, 76, 9, VV); brilho(412, 76, 40, VV, 0.9); anel(412, 76, t, VV, { r: 46 }); rotulo('INTERCOM LIGADO', 400, 116, VV, 22); });
      return;
    }
    if (f === 'nada') {   // os montes parados no escuro; em primeiro plano a luva levantada com LESTE
      const t2 = pal(c, /dois/), n = t > t2 ? 2 : 1; for (let i = 0; i < 5; i++) monte(180 + i * 70, 190 + (i % 2) * 8, 0.65, t, { t7: n === 2 ? t2 : c.inicio }); brilho(320, 230, 240, VERDE, 0.35 * Math.exp(-Math.max(0, t - (n === 2 ? t2 : c.inicio)) * 1.6));
      costaLuva(82, 168, 1.15, t); escreveMeio('LESTE', 82, 164, 26, 1, GIZ, { w: 3.4, larg: 0.5, esp: 5 }); for (let i = 0; i < 2; i++) { circ(290 + i * 60, 80, 18, i < n ? '#1e6a54' : '#1b1b24'); rotulo(String(i + 1), 290 + i * 60, 82, i < n ? '#ffffff' : '#4a4a5a', 34); }
      A(desde(t, pal(c, /nenhum/)), () => rotulo('NADA', 320, 136, '#ffffff', 44)); return;
    }
    if (f === 'fala') {   // a boca grita uma coisa, a luva mostra outra
      rB(335 + Math.sin(t * 24) * 1.5, 130, 3.5, -1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9 }); if (t < c.fim_voz) anel(318, 160, t, VV, { r: 150, n: 4, v: 1.3 }); rotulo('“LESTE!”', 335, 48, VV, 40);
      costaLuva(112, 146, 1.4, t); escreveMeio('OESTE', 112, 142, 32, 1, GIZ, { w: 4, larg: 0.5, esp: 6 }); return;
    }
    // mostra: giz de um lado, boca do outro, e os montes indo atrás da boca
    R(0, 0, 238, PH, '#15121f'); R(242, 0, 238, PH, '#0c1a17'); costaLuva(120, 126, 1.35, t); escreveMeio('OESTE', 120, 122, 31, 1, GIZ, { w: 4, larg: 0.5, esp: 6 });
    A(desde(t, pal(c, /boca/)), () => { g.save(); g.beginPath(); g.rect(242, 0, 238, PH); g.clip(); rB(360, 112, 2.3, -1, t, { boca: 0, olho: 0.9 }); anel(348, 130, t, VV, { r: 80 }); R(242, 200, 238, 70, '#2c1a12'); g.restore(); });
    const q = desde(t, pal(c, /acreditou/), 1.2); if (q > 0) { A(0.6 * q, () => R(0, 0, 238, PH, '#0b0914')); g.save(); g.beginPath(); g.rect(242, 0, 238, PH); g.clip(); for (let i = 0; i < 4; i++) monte(262 + i * 62 + q * 30, 222, 0.95 * q, t, { anda: true, dir: 1 }); g.restore(); }
    R(238, 0, 4, PH, '#3a3352'); A(desde(t, pal(c, /outra/)), () => rotulo('“LESTE”', 395, 50, VV, 30));
  });

  // ================================================================ O DESERTO VISTO DO ALTO: os doze e o 13º
  function doAlto() { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#1a0f0c'); gr.addColorStop(1, '#3a2218'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); for (let i = 0; i < 12; i++) { const y0 = -6 + i * 26; g.strokeStyle = i % 2 ? '#4e3022' : '#22130d'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= PW; x += 6) g.lineTo(x, y0 + Math.sin(x * 0.014 + i * 1.7) * 11); g.stroke(); } }
  function domo(x, y, r, t, on, ang, anda) {
    if (anda) for (let i = 1; i < 10; i++) A(0.5 * (1 - i / 10), () => circ(x - Math.cos(ang) * i * r * 0.8, y - Math.sin(ang) * i * r * 0.8, r * (0.8 - i * 0.05), '#5a3626'));
    circ(x + 1, y + 3, r * 1.1, '#120906'); const gr = g.createRadialGradient(x - r * 0.4, y - r * 0.5, 1, x, y, r); gr.addColorStop(0, '#c08a62'); gr.addColorStop(1, '#5a3626'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + x * 0.1; A(0.6, () => seg({ x: x + Math.cos(a) * r * 0.2, y: y + Math.sin(a) * r * 0.2 }, { x: x + Math.cos(a) * r * 0.8, y: y + Math.sin(a) * r * 0.8 }, 1, '#2a1710')); }
    brilho(x, y, r * 2, VERDE, 0.12 + 0.45 * on);
  }
  const voces = (x, y, nome = true) => { brilho(x, y, 30, '#fff4c2', 0.35); circ(x - 8, y, 7, '#eef0f8'); circ(x - 8, y, 4, VB); circ(x + 8, y + 2, 7, '#eef0f8'); circ(x + 8, y + 2, 4, VV); if (nome) rotulo('VOCÊS', x, y + 22, '#ffffff', 22); };
  nova('mapaVermes', (t, p, kf, c) => {
    doAlto(); const on = onda7(t, c.plano_ini);
    if (p.vira) {   // os doze freiam, viram juntos e disparam para a direita: LESTE
      const tv = pal(c, /viram/), q = desde(t, tv, 0.8), u = Math.max(0, t - tv - 0.5);
      for (let i = 0; i < 12; i++) { const lin = Math.floor(i / 4), x0 = 130 + (i % 4) * 62 + lin * 18, y0 = 72 + lin * 42 + (hash(i, 6) - 0.5) * 14; domo(x0 + Math.min(60, u * 14), y0, 12, t, on, lerp(Math.PI * 0.8, Math.PI * 2, q), true); }
      voces(48, 200); A(desde(t, pal(c, /leste/)), () => { seg({ x: 250, y: 216 }, { x: 390, y: 216 }, 6, COR.alerta); seg({ x: 390, y: 216 }, { x: 374, y: 204 }, 6, COR.alerta); seg({ x: 390, y: 216 }, { x: 374, y: 228 }, 6, COR.alerta); rotulo('LESTE', 434, 217, COR.alerta, 36); }); return;
    }
    const V = { x: 240, y: 196 }, u = clamp(kf * 0.8); for (let i = 0; i < 12; i++) { const a = Math.PI * (1.08 + i / 11 * 0.84), d = lerp(230, 130, u) + (i % 2) * 24; domo(V.x + Math.cos(a) * d, V.y + Math.sin(a) * d * 0.66, 11, t, on, a + Math.PI, true); }
    voces(V.x, V.y); A(desde(t, pal(c, /maior/), 0.9), () => { domo(240, 34, 36, t, 0.5 + on, 0, false); rotulo('13', 352, 72, COR.alerta, 56); }); rotulo('12', 44, 130, '#ffffff', 50);
  });

  // ================================================================ O MAPA (norte em cima, colônia ao sul)
  const base = () => { R(0, 0, PW, PH, '#0a1420'); for (let x = 0; x < PW; x += 24) A(0.35, () => R(x, 0, 1, PH, '#1e3a4e')); for (let y = 0; y < PH; y += 24) A(0.35, () => R(0, y, PW, 1, '#1e3a4e')); seg({ x: 452, y: 92 }, { x: 452, y: 62 }, 2, '#c9ced9'); seg({ x: 452, y: 62 }, { x: 446, y: 70 }, 2, '#c9ced9'); seg({ x: 452, y: 62 }, { x: 458, y: 70 }, 2, '#c9ced9'); rotulo('N', 452, 50, '#c9ced9', 24); };
  const col = (x, y) => { for (let i = -2; i <= 2; i++) { g.fillStyle = '#c9ced9'; g.beginPath(); g.ellipse(x + i * 13, y, 7, 6, 0, Math.PI, 0); g.fill(); } brilho(x, y, 40, '#ffb060', 0.4); };
  const roverTopo = (x, y, ang, t, cor = '#e4e6f0') => { g.save(); g.translate(x, y); g.rotate(ang); for (const [a, b] of [[-9, -8], [0, -8], [9, -8], [-9, 8], [0, 8], [9, 8]]) R(a - 3, b - 2, 6, 4, '#14101f'); g.fillStyle = cor; g.beginPath(); g.roundRect(-13, -7, 26, 14, 3); g.fill(); R(-9, -5, 12, 10, '#2c4fb8'); R(6, -4, 5, 8, COR.ciano); g.restore(); };
  const traco = (a, b, cor, w = 2) => { g.save(); g.setLineDash([6, 6]); g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.restore(); };
  nova('mapa', (t, p, kf, c) => {
    if (p.conta) {   // duas barras na mesma régua: o tempo do encontro e o ar
      R(0, 0, PW, PH, '#0d0b18'); const esc = 360 / 337, u = suave(desde(t, pal(c, /cinco/), 1.1)); for (let i = 0; i <= 5; i++) { R(60 + i * 60 * esc, 78, 1, 124, '#2f2a48'); if (i) rotulo(i + ' H', 60 + i * 60 * esc, 212, '#7a7f96', 18); }
      R(60, 92, 360 * u, 38, '#3f9fc4'); R(60, 154, 105 * esc * clamp(kf * 5), 38, COR.alerta); rotulo('ATÉ O ENCONTRO', 60, 82, '#c9ced9', 22, 'left'); rotulo('AR', 60, 144, '#c9ced9', 22, 'left'); A(desde(t, pal(c, /trinta/)), () => rotulo('5 H 37', 330, 112, '#ffffff', 44)); rotulo('1 H 45', 250, 174, COR.alerta, 40); return;
    }
    if (p.encontro) {   // os dois pontos andando um para o outro, cada um com a sua velocidade
      base(); const V = { x: 240, y: 62 }, C = { x: 240, y: 216 }; col(C.x, C.y + 6); traco({ x: 240, y: 76 }, { x: 240, y: 204 }, VG); circ(V.x - 8, V.y + (p.passo === 2 ? 8 : kf * 8), 7, VB); circ(V.x + 8, V.y + (p.passo === 2 ? 8 : kf * 8), 7, VV); roverTopo(C.x, C.y - 18 - (p.passo === 2 ? 14 : kf * 14), -Math.PI / 2, t);
      const s = p.passo === 2; A(s ? 1 : desde(t, pal(c, /cinco/)), () => rotulo('5 KM/H', 340, 192, COR.ouro, 38)); A(s ? 1 : desde(t, pal(c, /tr[eê]s/)), () => rotulo('3 KM/H', 340, 78, VB, 38)); A(s ? desde(t, pal(c, /quarenta/)) : 0, () => rotulo('45 KM', 130, 138, '#ffffff', 48)); return;
    }
    if (p.balizaAnda) {   // na tela do rover: o ponto vermelho se mexe, para o sul
      R(0, 0, PW, PH, '#17151f'); painel(56, 34, 368, 200, '#07150f'); for (let i = 0; i < 9; i++) A(0.35, () => { R(60 + i * 45, 36, 1, 196, '#1e5a44'); R(58, 40 + i * 24, 364, 1, '#1e5a44'); });
      const y = lerp(62, 150, clamp((t - pal(c, /andar/)) / 4.5)), pis = Math.floor(t * 2.4) % 2 === 0; for (let i = 0; i < 12; i++) { const yy = 62 + i * 8; if (yy < y - 4) circ(240, yy, 1.6, '#8a2a34'); } circ(240, y, 8, pis ? VERM : '#5a1a20'); if (pis) brilho(240, y, 50, VERM, 0.9); anel(240, y, t, VERM, { r: 60, n: 2, v: 0.8 });
      rotulo('BALIZA', 158, y, VERM, 28); roverTopo(240, 214, -Math.PI / 2, t, '#ffe08a'); rotulo('ENZO', 300, 214, VE, 28); A(desde(t, pal(c, /sul/)), () => { const q = (t * 1.2) % 1; for (let i = 0; i < 3; i++) A(1 - Math.abs(q - i / 3), () => { seg({ x: 350, y: 96 + i * 24 }, { x: 362, y: 108 + i * 24 }, 4, COR.alerta); seg({ x: 374, y: 96 + i * 24 }, { x: 362, y: 108 + i * 24 }, 4, COR.alerta); }); rotulo('SUL', 362, 78, COR.alerta, 32); }); return;
    }
    // enzoLonge: 50 minutos = um tracinho de 4 km; o resto é caminho. Os faróis estão em outro lugar, a leste
    base(); const X = 200, C = 216, V = 60, y4 = lerp(C, V, 4.2 / 45), q = desde(t, pal(c, /quatro/)), f = desde(t, pal(c, /faltam/)); col(X, C + 6); voces(X, V, false); rotulo('VOCÊS', 130, 62, '#ffffff', 24); seg({ x: X, y: C }, { x: X, y: lerp(C, y4, q) }, 4, VE); roverTopo(X, y4 - 8, -Math.PI / 2, t, '#ffe08a'); rotulo('50 MIN', 110, 200, VE, 30); A(q, () => rotulo('4 KM', 270, 200, VE, 34));
    A(f, () => { traco({ x: X, y: y4 - 22 }, { x: X, y: lerp(y4 - 22, 76, f) }, COR.alerta, 3); rotulo('FALTAM 40', 310, 134, COR.alerta, 40); }); circ(464, 58, 0.1, '#fff'); circ(440, 108, 3, '#fff4c2'); circ(448, 108, 3, '#fff4c2'); brilho(444, 108, 36, '#fff4c2', 0.8);
  });

  // ================================================================ O RÁDIO NA MÃO
  nova('radio', (t, p, kf, c) => {
    if (c.id === '04-02') {   // de baixo para cima: o Batata fala no rádio com o céu inteiro atrás
      ceuNorte(t, { cx: 330, cy: 130 }); rB(150, 138, 3.5, 1, t, { boca: 1, fim: c.fim, olho: 1, sobr: -0.5, pupY: -0.8 }); aparelho(300, 206, 1.6, true, t, {}); luva(346, 222, Math.PI + 0.1, 1.2); if (t < c.fim_voz) anel(318, 118, t, VG, { r: 150, n: 4 }); A(desde(t, pal(c, /pergunta/)), () => rotulo('A PERGUNTA', 380, 70, COR.ouro, 34)); return;
    }
    noite(t, c, { semColonia: true, perto: 0.25 }); rB(340 + Math.sin(t * 22) * 1.2, 134, 3.7, -1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9 }); luva(98, 190, 0.2, 1.3); aparelho(150, 160, 2, true, t, {}); if (t < c.fim_voz) anel(172, 54, t, COR.alerta, { r: 210, n: 5 });
    A(desde(t, pal(c, /^n[aã]o/)), () => rotulo('NÃO SEGUE A BALIZA', 140, 216, COR.alerta, 28));
  });

  // ================================================================ O RESGATE: a cabine do Enzo
  function foto(x, y, a, txt, al, f) {
    A(al, () => girado(x, y, a, () => { R(x - 88, y - 66, 176, 146, '#0a0708'); R(x - 92, y - 70, 176, 146, '#efe9da'); g.save(); g.beginPath(); g.rect(x - 84, y - 62, 160, 106); g.clip(); R(x - 84, y - 62, 160, 60, '#d89a6a'); R(x - 84, y - 4, 160, 60, '#9a5636'); f(x - 4, y + 38); g.restore(); }));
    if (al > 0.6) rotulo(txt, x - 4, y + 60, '#ffffff', 20);
  }
  const CABINE = {
    '03-02'(t, kf, c) { cabine(t, c); rE(180, 152, 3.1, 1, t, { boca: 1, fim: c.fim, olho: 1.35, sobr: 1 }); rD(352, 158, 2.7, -1, t, { olho: 1.35, sobr: 1 }); aparelho(40, 206, 1.3, true, t, { cor: VE }); rotulo('ENZO', 180, 62, VE, 28); rotulo('DANIEL', 352, 74, VD, 24); },
    '03-07'(t, kf, c) {   // três linhas de voz na tela, com o mesmo nome
      R(0, 0, PW, PH, '#17151f'); painel(160, 40, 296, 190, '#07150f'); [0, 1, 2].forEach((i) => { const on = t > lerp(c.inicio, c.fim_voz, i * 0.14); rotulo('BATATA ' + (i + 1), 172, 56 + i * 60, on ? '#ffffff' : '#2a4a40', 22, 'left'); ondaVoz(170, 80 + i * 60, 276, on ? 18 : 0, t * 0.6, ['#ff8a3d', '#5ef2d0', '#b98cff'][i]); }); rE(76, 150, 2.6, 1, t, { boca: 1, fim: c.fim, olho: 1.2, sobr: 0.8, pupX: 1.2 });
    },
    '04-03'(t, kf, c) { cabine(t, c); rE(270, 142, 3.6, -1, t, { boca: 1, fim: c.fim, olho: 1, sobr: -0.5, pupX: -1 }); aparelho(92, 178, 2, true, t, { cor: VE }); luva(44, 222, -0.5, 1.2); if (t < c.fim_voz) anel(112, 76, t, VE, { r: 90 }); },
    '05-02'(t, kf, c) {   // ele promete e desliga o microfone
      cabine(t, c, { ceu: { cx: 255, cy: 124 } }); const u = suave(desde(t, c.fim_voz - 0.5, 0.6)); rE(150, 146, 3.4, 1, t, { boca: 1, fim: c.fim, olho: 1, sobr: -0.7 }); aparelho(340, 170, 2, u < 0.6, t, { cor: VE }); luva(lerp(450, 388, u), 176, Math.PI + 0.1, 1.2, 1); A(u, () => rotulo('MICROFONE DESLIGADO', 330, 226, COR.alerta, 24));
    },
  };
  const resgate11 = (t, p, kf, c) => {
    if (p.corte) {   // em cima o rover correndo; embaixo da areia, ela, falando com a sua voz
      noite(t, c, { semColonia: true }); subsolo(150); const rx = lerp(90, 190, kf); feixe(rx + 40, 128, 0.05, 190, 0.16, 0.45); g.save(); g.translate(rx, 154); g.scale(1.9, 1.9); rover(0, 0, t, { dir: 1, anda: true }); g.restore(); rotulo('RESGATE', rx, 62, VE, 28);
      A(desde(t, pal(c, /coisa/), 0.7), () => { verm(400, 208, 15, 12, 30, t, c, { amp: 5 }); for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; A(1 - q, () => { g.strokeStyle = VB; g.lineWidth = 2; g.beginPath(); g.arc(380, 200, 14 + q * 80, Math.PI * 0.8, Math.PI * 1.4); g.stroke(); }); } }); A(desde(t, pal(c, /sua/)), () => rotulo('“SOU EU, O BATATA!”', 220, 200, VB, 28)); return;
    }
    if (p.fotos) {   // duas fotos: vocês partindo; depois, o Enzo chegando à colônia
      R(0, 0, PW, PH, '#241a1c'); for (let i = 0; i < 60; i++) A(0.3, () => R(hash(i, 91) * PW, hash(i, 92) * PH, 20, 1, '#3a2a2c')); const b = suave(desde(t, pal(c, /chegou/) - 0.2, 0.7));
      foto(140, 124, -0.06, 'A PARTIDA', clamp(kf * 5), (x, y) => { col(x + 40, y - 38); costas(x - 34, y, 1.7, VB, 0); costas(x - 4, y, 1.7, VV, 1); }); foto(lerp(560, 344, b), 122, 0.05, 'DEPOIS: O ENZO', b, (x, y) => { col(x - 34, y - 38); colono(x + 24, y, 0, { quem: 'enzo', esc: 2.1, dir: -1 }); }); return;
    }
    if (p.paraBrisa && p.daniel) {   // de fora, pelo vidro: o Enzo espantado e o Daniel com o capacete colado no para-brisa
      R(0, 0, PW, PH, '#0c0a14'); rE(160, 142, 3.1, 1, t, { boca: 1, fim: c.fim, olho: 1.2, sobr: 0.7, pupY: -1.1 }); rD(330, 132 + Math.sin(t * 2) * 1.5, 3.4, -1, t, { olho: 1.35, sobr: 0.9, pupY: -1.2 }); A(0.13, () => { g.fillStyle = '#dfe8f0'; g.beginPath(); g.ellipse(318, 168, 44 + Math.sin(t * 2) * 4, 30, 0, 0, Math.PI * 2); g.fill(); });
      for (const [x, y] of [[176, 104], [314, 92]]) { circ(x, y, 1.8, '#cfe2ff'); brilho(x, y, 20, '#8fc0ff', 0.9); } for (let i = 0; i < 40; i++) A(0.35, () => R(hash(i, 95) * PW, 30 + hash(i, 96) * 120, 1, 1, '#cfd8ff')); A(0.07, () => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(80, 0); g.lineTo(170, 0); g.lineTo(80, PH); g.lineTo(-10, PH); g.fill(); });
      seg({ x: 0, y: 30 }, { x: PW, y: 30 }, 10, '#3f3c50'); R(0, 234, PW, 40, '#26243a'); rotulo('DANIEL', 428, 66, VD, 26); rotulo('ENZO', 66, 66, VE, 26); return;
    }
    if (p.paraBrisa) {   // silêncio: o Enzo se inclina e procura no alto do para-brisa
      const P = cabine(t, c, { ceu: { cx: 255, cy: 134 } }); const u = suave(clamp(kf * 1.4)); costas(lerp(96, 122, u), 300, 3.9, VE, t); costas(392, 304, 3.8, VD, t + 1); mira(P.deneb, 12, '#ffffff', desde(t, c.inicio + 0.9)); mira(P.vega, 14, '#8fc0ff', desde(t, lerp(c.inicio, c.fim, 0.72))); return;
    }
    if (p.desvia) {   // do alto: o rover sai da linha pontilhada; a baliza, dentro do verme, segue sozinha
      doAlto(); const q = clamp((t - pal(c, /vira/)) / 4.5), pos = (z) => ({ x: 160 + 24 * z - 110 * suave(z), y: 214 - 130 * z }), r0 = pos(q), r1 = pos(Math.min(1, q + 0.02)), d = desde(t, pal(c, /continua/), 4), ang = q >= 0.98 ? -Math.PI / 2 : Math.atan2(r1.y - r0.y, r1.x - r0.x), bx = lerp(392, 264, d), by = lerp(68, 148, d);
      traco({ x: 160, y: 214 }, { x: 392, y: 68 }, '#c9ced9'); domo(bx, by, 24, t, 0.5 + onda7(t, c.plano_ini), Math.atan2(146, -232), true); const pis = Math.floor(t * 2.4) % 2 === 0; circ(bx, by, 5, pis ? VERM : '#5a1a20'); if (pis) brilho(bx, by, 40, VERM, 0.9); rotulo('BALIZA', bx + 60, by - 24, VERM, 24);
      for (let i = 0; i < 40; i++) { const z = i / 40; if (z < q) { const a = pos(z); circ(a.x - 4, a.y, 1.3, '#170c08'); circ(a.x + 4, a.y, 1.3, '#170c08'); } } g.save(); g.translate(r0.x, r0.y); g.rotate(ang); feixe(14, 0, 0, 90, 0.3, 0.5); g.restore(); roverTopo(r0.x, r0.y, ang, t, '#ffe08a'); rotulo('ENZO', r0.x + 44, r0.y + 10, VE, 26); A(desde(t, pal(c, /vazio/)), () => rotulo('NINGUÉM', 106, 222, '#ffffff', 28)); return;
    }
    (CABINE[c.id] || CABINE['03-02'])(t, kf, c);
  };
  nova('resgate', resgate11);

  // ================================================================ O CÉU DAS DUAS VEGAS
  nova('ceuEstrelas', (t, p, kf, c) => {
    const f = p.fase;
    if (f === 'abre') {   // a câmera sobe da areia para o céu; vocês dois pequenos embaixo
      const u = suave(clamp(kf * 1.5)), y = lerp(120, 214, u); ceuNorte(t, { cx: 330, cy: lerp(20, 126, u) }); chaoNoite(y, t); R(0, y + 34, PW, PH, '#2a1812'); costas(226, y + 30, 1.5, VB, t); costas(252, y + 30, 1.5, VV, t + 1); A(desde(t, pal(c, /mora|debaixo/), 0.8), () => brilho(240, 262, 210, VERDE, 0.55)); return;
    }
    if (f === 'aponta') {   // o braço do Batata recortado contra as estrelas
      ceuNorte(t, { cx: 396, cy: 150 }); chaoNoite(206, t); const u = suave(clamp(kf * 2)); ele(70, t, { y: 250, esc: 4.4, dir: 1, olha: 'cima' }); colono(155, 254, t, { quem: 'voce', esc: 5.2, dir: 1, pose: 'estende', mao: { x: lerp(176, 218, u), y: lerp(212, 104, u) }, olha: 'cima' }); return;
    }
    if (f === 'liga') {   // Deneb, depois a vizinha mais brilhante: a linha nasce com a fala
      const P = ceuNorte(t, { cx: 270, cy: 168, esc: 6.4, ligas: desde(t, c.inicio, 2) }), a = desde(t, pal(c, /deneb/)), b = desde(t, pal(c, /brilhante/), 1.2), v = desde(t, pal(c, /vega/)); mira(P.deneb, 15, '#ffffff', a); A(a, () => rotulo('DENEB', P.deneb.x, P.deneb.y - 26, '#ffffff', 30));
      if (b > 0) { traco(P.deneb, { x: lerp(P.deneb.x, P.vega.x, b), y: lerp(P.deneb.y, P.vega.y, b) }, COR.ouro); mira(P.vega, 18, '#8fc0ff', b, 2); } if (v > 0) { brilho(P.vega.x, P.vega.y, 70 * v, '#8fc0ff', 0.9); A(v, () => rotulo('VEGA', P.vega.x, P.vega.y + 32, '#a9ccff', 46)); } return;
    }
    if (f === 'sob') {   // em cima a estrela, embaixo da areia ela, cega
      const P = ceuNorte(t, { cx: 383, cy: 128, ate: 150, esc: 4.4 }), vx = P.vega.x; subsolo(138); circ(vx, P.vega.y, 4, '#cfe2ff'); brilho(vx, P.vega.y, 46, '#8fc0ff', 1); rotulo('VEGA', vx, P.vega.y + 32, '#a9ccff', 32); verm(266, 210, 15, 18, 32, t, c, { amp: 5 });
      A(desde(t, pal(c, /nunca/)), () => { for (let i = 0; i < 4; i++) R(vx - 1, 112 + i * 7, 2, 4, '#8fc0ff'); seg({ x: vx - 30, y: 144 }, { x: vx + 30, y: 144 }, 6, COR.alerta); rotulo('NUNCA VIU', 120, 190, COR.alerta, 34); }); return;
    }
    if (f === 'polo') {   // a noite gira: as estrelas riscam círculos em volta de um ponto vazio, perto de Deneb
      const P = ceuNorte(t, { cx: 240, cy: 140, esc: 5.8, giro: GIRO - (t - c.inicio) * 0.05, rastro: Math.min(40, (t - c.inicio) * 8) }), n = desde(t, pal(c, /norte/)); mira(P.polo, 10, COR.ouro, n); A(n, () => { seg({ x: 234, y: 140 }, { x: 246, y: 140 }, 1, COR.ouro); seg({ x: 240, y: 134 }, { x: 240, y: 146 }, 1, COR.ouro); rotulo('NORTE DO CÉU', 240, 172, COR.ouro, 28); }); rotulo('DENEB', P.deneb.x, P.deneb.y - 18, '#ffffff', 28); return;
    }
    // rota: o para-brisa com Deneb indo para o meio; as mãos do Enzo no volante
    const u = suave(desde(t, pal(c, /deneb/), 2)), P = cabine(t, c, { ceu: { cx: lerp(130, 255, u), cy: 132, esc: 4.6 } }), gi = (1 - u) * 0.5; mira(P.deneb, 14, u > 0.95 ? COR.ok : '#ffffff', 1); rotulo('DENEB', P.deneb.x + 44, P.deneb.y, '#ffffff', 24); A(0.6, () => { R(239, 30, 2, 24, COR.ok); R(239, 134, 2, 30, COR.ok); });
    for (const [cor, w] of [['#14101f', 12], ['#6b6f86', 7]]) { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.ellipse(240, 262, 74, 52, 0, Math.PI, 0); g.stroke(); } luva(166 + gi * 20, 236, -0.9, 1.1); luva(314 - gi * 20, 236 + gi * 16, Math.PI + 0.9, 1.1); A(desde(t, pal(c, /^n[aã]o/)), () => rotulo('SILÊNCIO', 402, 196, COR.alerta, 28));
  });
  nova('cenario', (t, p, kf) => {   // as estrelas rodam para trás: dezoito minutos antes
    ceuNorte(t, { cx: 240, cy: 128, esc: 5.6, giro: GIRO + (1 - suave(kf)) * 0.9, rastro: 34 * (1 - Math.abs(2 * kf - 1)) + 1 }); chaoNoite(214, t); rotulo('03:' + String(34 - Math.round(18 * suave(clamp(kf * 1.4)))).padStart(2, '0'), 240, 118, '#ffffff', 84); rotulo('◀◀ 18 MINUTOS ANTES', 240, 170, COR.ouro, 30);
  });

  // ================================================================ O RECADO NA AREIA
  // a mão de alguém: só o recorte escuro de uma luva, sem cor de dono
  const luvaSombra = (x, y) => { g.save(); g.translate(x, y); g.rotate(Math.PI + 0.7); g.fillStyle = '#0c0810'; for (const [a, b, w, h, r] of [[-90, -15, 70, 30, 6], [-30, -17, 46, 34, 10], [8, -12, 30, 8, 4], [6, -2, 24, 8, 4]]) { g.beginPath(); g.roundRect(a, b, w, h, r); g.fill(); } g.restore(); };
  nova('recado', (t, p, kf, c) => {
    const f = p.fase;
    if (f === 'acha') {   // a luz da lanterna corre pela areia e as letras surgem; grãos ainda caindo das bordas
      areia(t); recado(240, 92, 1.35, {}); const u = suave(clamp(kf * 1.3)), lx = lerp(60, 330, u), ly = lerp(190, 120, u), gr = g.createRadialGradient(lx, ly, 30, lx, ly, 150); gr.addColorStop(0, 'rgba(5,3,8,0)'); gr.addColorStop(1, 'rgba(5,3,8,0.94)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); brilho(lx, ly, 130, '#ffe9b0', 0.22);
      for (let i = 0; i < 24; i++) { const q = (t * 0.8 + hash(i, 101)) % 1; A(1 - q, () => R(130 + hash(i, 102) * 220, 92 + hash(i, 103) * 50 + q * 9, 1.5, 1.5, '#e0a878')); } return;
    }
    if (f === 'le') { areia(t); recado(240, 70, 1.5, { us: desde(t, pal(c, /seta/), 0.9) }); brilho(240, 130, 220, '#ffe9b0', 0.2); A(desde(t, pal(c, /oeste/)), () => rotulo('OESTE', 100, 178, COR.ouro, 38)); return; }
    if (f === 'compara') {   // à esquerda a areia, à direita o seu caderno: o mesmo A, com o mesmo lacinho
      areia(t); R(240, 0, 240, PH, '#1c1826'); girado(360, 130, 0.04, () => { R(276, 34, 172, 206, '#0c0a12'); R(272, 30, 172, 206, '#ece4cf'); for (let i = 0; i < 9; i++) R(278, 56 + i * 20, 160, 1, '#b9c4d8'); R(290, 30, 2, 206, '#d88a8a'); });
      escreve('A', 62, 76, 100, 1, '', { sulco: true, w: 12 }); escreve('A', 316, 78, 96, 1, '#2c3f8a', { w: 8, liso: true }); const l = desde(t, pal(c, /lacinho/)) * (0.7 + 0.3 * Math.sin(t * 6)); A(l, () => { for (const [x, y] of [[138, 176], [388, 174]]) { g.strokeStyle = COR.alerta; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.stroke(); } }); R(238, 0, 4, PH, '#3a3352');
      rotulo('NA AREIA', 110, 224, '#ffffff', 26); rotulo('NO SEU CADERNO', 366, 224, '#ffffff', 22); const q = suave(desde(t, pal(c, /giz/), 0.6)); if (q > 0) { const dy = (1 - q) * 130; luva(240, 250 + dy, -Math.PI / 2, 1.5); giz(228, 196 + dy, -1.2, 1.4); } return;
    }
    if (f === 'dois') {   // a voz de um lado, a letra do outro: dois donos
      const a = desde(t, pal(c, /letra/), 0.9), b = desde(t, pal(c, /dois/)); R(0, 0, 240, PH, '#04110f'); subsolo(150, 0, 240); g.save(); g.beginPath(); g.rect(0, 0, 238, PH); g.clip(); verm(150, 204, -14, 16, 28, t, c, { amp: 5 }); ondaVoz(30, 100, 180, 26, t, '#5ef2d0'); g.restore(); rotulo('A VOZ', 120, 62, '#5ef2d0', 36);
      g.save(); g.beginPath(); g.rect(242, 0, 238, PH); g.clip(); areia(t); A(clamp(a * 3), () => { const q = escreveMeio('AR', 350, 100, 64, 0.2 + 0.8 * a, '', { sulco: true, w: 8 }); luvaSombra(q.x + 34, q.y + 30); }); g.restore(); A(a, () => rotulo('A LETRA', 360, 62, GIZ, 36)); R(238, 0, 4, PH, '#0b0914'); A(b, () => { circ(240, 196, 34, '#0b0914'); rotulo('2', 240, 198, COR.alerta, 76); }); return;
    }
    if (f === 'memoria') {   // três lembranças que se juntam: os riscos, o caderno, o cilindro
      R(0, 0, PW, PH, '#0d0b14'); [pal(c, /riscos/), pal(c, /recado/), pal(c, /cilindro/)].forEach((t0, i) => {
        const a = desde(t, t0 - 0.2, 0.5), x = 16 + i * 152, y = 44 + (1 - saida(a)) * 40; if (!a) return;
        A(a, () => {
          R(x - 3, y - 3, 150, 160, '#3a3352');
          if (i === 0) { R(x, y, 144, 154, '#2c2538'); for (let j = 0; j < 3; j++) { for (let q = 0; q < 7; q++) seg({ x: x + 18 + q * 14, y: y + 14 + j * 46 }, { x: x + 15 + q * 14, y: y + 44 + j * 46 }, 2.5, '#d8c8b0'); g.strokeStyle = COR.ouro; g.lineWidth = 2; g.beginPath(); g.arc(x + 104, y + 46 + j * 46, 5, 0, 7); g.stroke(); } }
          else if (i === 1) { R(x, y, 144, 154, '#241c2e'); R(x + 18, y + 10, 108, 134, '#ece4cf'); for (let q = 0; q < 8; q++) R(x + 24, y + 26 + q * 14, 96, 1, '#b9c4d8'); escreve('NÃO', x + 42, y + 42, 22, 1, '#2c3f8a', { w: 2.5, liso: true }); escreve('ABRE', x + 34, y + 86, 20, 1, '#2c3f8a', { w: 2.5, liso: true }); }
          else { R(x, y, 144, 154, '#1a1626'); g.save(); g.beginPath(); g.rect(x, y, 144, 154); g.clip(); for (let q = 0; q < 20; q++) circ(x + hash(q, 1) * 144, y + hash(q, 2) * 154, 8, '#2a2438'); R(x + 54, y + 30, 36, 108, '#e4e6f0'); R(x + 54, y + 44, 36, 88, COR.ciano); R(x + 62, y + 18, 20, 14, '#6b6f86'); brilho(x + 72, y + 90, 70, COR.ciano, 0.5); g.restore(); }
        });
        if (a > 0.7) rotulo(['RISCOS', 'CADERNO', 'CILINDRO'][i], x + 72, 220, '#ffffff', 24);
      }); return;
    }
    if (f === 'segunda') {   // a luz dos faróis entra rasante pela direita e acende a segunda linha
      areia(t, { a: '#2a1a12', b: '#3c261a' }); recado(240, 42, 1.2, { us: 1, u2: 1 }); A(0.5, () => R(0, 0, PW, 154, '#05030a')); const u = suave(clamp(kf * 1.25)), xb = PW * (1 - u) - 60;
      g.save(); g.beginPath(); g.rect(0, 154, PW, 116); g.clip(); const gr = g.createLinearGradient(xb, 0, xb + 120, 0); gr.addColorStop(0, 'rgba(5,3,8,0.95)'); gr.addColorStop(1, 'rgba(5,3,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); luz(() => { const l = g.createLinearGradient(PW, 0, xb, 0); l.addColorStop(0, 'rgba(255,236,170,0.45)'); l.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = l; g.fillRect(xb, 0, PW - xb, PH); }); g.restore(); return;
    }
    // le2: a frase inteira, de perto; a luz treme; o chão treme com o ronco
    areia(t, { a: '#3a2418', b: '#5a3a28' }); const tr = (hash(Math.floor(t * 20), 3) - 0.5) * 2 * clamp(kf * 2), z = lerp(1, 1.05, kf); g.save(); g.translate(240 + tr, 135); g.scale(z, z); g.translate(-240, -135); escreveMeio('NÃO É', 240, 70, 54, 1, '', { sulco: true, w: 8 }); escreveMeio('RESGATE', 240, 150, 54, 1, '', { sulco: true, w: 8, esp: 13 }); g.restore();
    luz(() => { const l = g.createLinearGradient(PW, 0, 0, 0), q = 0.36 + 0.1 * Math.sin(t * 11); l.addColorStop(0, `rgba(255,236,170,${q})`); l.addColorStop(1, 'rgba(255,236,170,0.03)'); g.fillStyle = l; g.fillRect(0, 0, PW, PH); });
  });
  nova('pegadas', (t, p, kf, c) => {   // pegadas que somem na frente; lá longe, um vulto com uma luzinha e o vapor de quem respira
    noite(t, c, { semColonia: true, perto: 0.1 }); for (let i = 0; i < 15; i++) { const u = i / 15, e = lerp(2.4, 0.35, Math.pow(u, 0.6)), y = lerp(240, 172, Math.pow(u, 0.5)), x = 240 + Math.sin(u * 3) * 30 + (i % 2 ? 8 : -8) * e; marcaBota(x, y, -Math.PI / 2, e, {}); }
    const vx = 246 + Math.sin(t * 0.5) * 2, h = 1.3, pe = 170, a = Math.sin(t * 4) * 3, E = '#08060e'; brilho(vx, 146, 60, '#fff4c2', 0.4); circ(vx, pe - 27 * h, 6 * h, E); g.fillStyle = E; g.beginPath(); g.roundRect(vx - 6.5 * h, pe - 23 * h, 13 * h, 15 * h, 3); g.fill(); seg({ x: vx - 3, y: pe - 9 * h }, { x: vx - 4 + a, y: pe }, 4, E); seg({ x: vx + 3, y: pe - 9 * h }, { x: vx + 4 - a, y: pe }, 4, E);
    A(desde(t, pal(c, /respira/), 0.4), () => { for (let i = 0; i < 8; i++) { const q = (t * 0.5 + i / 8) % 1; A(0.5 * (1 - q), () => circ(vx + 10 + q * 26, 132 - q * 16 + Math.sin(i) * 4, 2 + q * 8, '#dfe8f0')); } rotulo('RESPIRA', 350, 110, COR.ciano, 36); });
  });

  // ================================================================ OS FARÓIS
  nova('farois', (t, p, kf, c) => {
    const f = p.fase;
    if (f === 'longe') {   // dois pontos de luz que somem e voltam atrás das dunas
      noite(t, c, { semColonia: true }); const x = lerp(404, 376, kf), y = 160 + Math.sin(t * 1.3) * 9; for (const l of [-4, 4]) { circ(x + l, y, 1.8, '#fff8dc'); brilho(x + l, y, 24, '#fff4c2', 0.9); } brilho(x, y, 80, '#ffe9a0', 0.35); P9.dunas(184, 18, 210, 10, '#3a2219', '#22120d'); costas(120, 254, 2.8, VB, t); costas(178, 254, 2.8, VV, t + 1); rotulo('LESTE', 384, 100, COR.ouro, 34); return;
    }
    if (f === 'voz') { noite(t, c, { semColonia: true, perto: 0.1 }); roverFrente(366, 184, 0.75, t, { a: 0.5, luz: 0.8 }); P9.dunas(204, 12, 230, 60, '#3a2219', '#22120d'); luva(60, 206, -0.4, 1.2); aparelho(112, 162, 2, true, t, {}); if (t < c.fim_voz) anel(134, 54, t, '#5ef2d0', { r: 150, n: 4 }); A(desde(t, pal(c, /vem/)), () => rotulo('“VEM PRA LUZ”', 350, 90, '#5ef2d0', 32)); return; }
    if (f === 'zigue') {   // de cima: a trilha quebra para um lado e para o outro
      doAlto(); const z = (j) => ({ x: 450 - j * 58, y: j % 2 ? 190 : 84 }), pt = (u) => { const n = u * 6, i = Math.floor(n), q = n - i, a = z(i), b = z(i + 1); return { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), ang: Math.atan2(b.y - a.y, b.x - a.x) }; }, u = clamp(0.18 + kf * 0.7, 0, 0.999);
      for (let i = 0; i < u * 260; i++) { const q = pt(i / 260); for (const l of [-5, 5]) circ(q.x - Math.sin(q.ang) * l, q.y + Math.cos(q.ang) * l, 1.5, '#0c0604'); } const q = pt(u); g.save(); g.translate(q.x, q.y); g.rotate(q.ang); feixe(14, -4, 0, 120, 0.2, 0.6); feixe(14, 4, 0, 120, 0.2, 0.6); g.restore(); roverTopo(q.x, q.y, q.ang, t, '#6a667e'); voces(36, 140, false); return;
    }
    noite(t, c, { semColonia: true, perto: 0.15 });
    if (c.id.startsWith('09')) { roverFrente(250, 226, lerp(2.5, 2.9, kf), t, { vulto: true, luz: 0.7 }); A(desde(t, pal(c, /^ar[.,]?$/)), () => rotulo('CABINE · AR', 84, 90, COR.ciano, 28)); A(desde(t, pal(c, /quem/)), () => rotulo('QUEM DIRIGE?', 396, 90, COR.alerta, 28)); return; }
    roverFrente(330, 190, lerp(1.5, 2, kf), t, { luz: 1 }); g.save(); g.translate(0, 226); g.scale(1, 0.22); brilho(300, 0, 300, '#ffecaa', 0.6); g.restore();   // a sua bota, e a areia pulando com o motor
    const cl = pal(c, /clareia/), tr = t > pal(c, /motor/) ? (hash(Math.floor(t * 24), 4) - 0.5) * 3 : 0; g.save(); g.translate(tr, tr * 0.5); bota(50, 238, VB); bota(118, 246, VB); g.restore(); if (tr) for (let i = 0; i < 14; i++) { const q = (t * 2 + hash(i, 7)) % 1; A(1 - q, () => R(50 + hash(i, 8) * 100, 238 - Math.sin(q * Math.PI) * 18, 2, 2, '#d8a070')); }
    A(desde(t, pal(c, /falsa/)) * (1 - desde(t, cl)), () => rotulo('VOZ: FALSA', 250, 90, '#5ef2d0', 32)); A(desde(t, cl), () => rotulo('LUZ: DE VERDADE', 250, 90, COR.ouro, 32));
  });

  window.P11C = { flash, verm, subsolo, doAlto, domo, voces, costaLuva, luvaSombra, roverTopo, col, nova, traco };
})();
