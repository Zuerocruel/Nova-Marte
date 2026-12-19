// Parte 11 · as ações (cena 'acao'), a pergunta final e a capa. Cada fala tem o seu desenho, pela chave c.id.
(function () {
  const { rotulo, VB, VV, VG, VE, VERDE, VERM, GIZ, LUVA, CH, setC, noite, anel, luva, aparelho, monte, costas, eu, ele, rB, rV, pal, desde, escreve, escreveMeio, giz, ceuNorte, mira, chaoNoite, areia, recado, roverFrente, pizza, casco } = P11;
  const { flash, verm, subsolo, col, nova } = P11C;
  const deserto = (t, c, perto = 0.3) => noite(t, c, { semColonia: true, perto });
  // a voz passando pelo vidro, de capacete a capacete
  const vidro = (x, y, t, c, e = 1) => { if (!c.voz || c.voz === 'narrador' || t > c.fim_voz) return; for (let i = 0; i < 4; i++) { const q = (t * 1.6 + i / 4) % 1; A(1 - q, () => { g.strokeStyle = COR.ouro; g.lineWidth = 2; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(x, y, (6 + q * 20) * e, s - 0.8, s + 0.8); g.stroke(); } }); } };
  // os dois de capacete encostado: B à esquerda, V à direita; fb/fv = opções do rosto de cada um
  const par = (t, c, x, y, e, fb = {}, fv = {}) => { const d = 18.2 * e; rB(x - d, y, e, 1, t, { fim: c.fim, olho: 1, ...fb }); rV(x + d, y, e, -1, t, { fim: c.fim, olho: 1, ...fv }); vidro(x, y - 8 * e, t, c, e / 2.6); };
  const fala = { boca: 1 };
  // luz de farol varrendo da direita
  const varre = (a) => luz(() => { const l = g.createLinearGradient(PW, 0, 0, 0); l.addColorStop(0, `rgba(255,236,170,${a})`); l.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = l; g.fillRect(0, 0, PW, PH); });

  const AC = {
    '00-03'(t, kf, c) {   // os dois minúsculos, a trilha de pegadas, Fobos cruzando o céu
      deserto(t, c, 0); const fx = lerp(90, 380, kf), z = lerp(1.2, 1, kf); brilho(fx, 66 - Math.sin(kf * 3) * 12, 22, '#d8c8b0', 0.5); circ(fx, 66 - Math.sin(kf * 3) * 12, 4, '#cdbda6'); for (let i = 0; i < 16; i++) { const u = i / 16; marcaBota(lerp(470, 262, u), lerp(250, 222, u) + (i % 2 ? 4 : -4), Math.PI, 1.1 * z, { plano: true }); }
      eu(218, t, { esc: 1.9, y: 222, pose: 'anda', dir: -1 }); ele(268, t, { esc: 1.9, y: 224, pose: 'anda', dir: -1 }); A(desde(t, pal(c, /você/)), () => rotulo('VOCÊ', 212, 146, VB, 22)); A(desde(t, pal(c, /vinny/)), () => rotulo('VINNY', 276, 146, VV, 22)); A(desde(t, pal(c, /marte/)), () => rotulo('MARTE', 240, 100, '#ffffff', 56));
    },
    '00-05'(t, kf, c) {   // o cilindro nas costas do Batata, seis fatias marcadas
      deserto(t, c, 0.2); costas(120, 290, 5.2, VB, t); R(88, 96, 64, 128, '#8a8fa4'); R(92, 100, 56, 120, '#c9cdda'); R(104, 86, 32, 14, '#6b6f86'); pizza(120, 154, 24, 6, {}); const q = suave(clamp(kf * 2)); A(q, () => { circ(340, 130, 76, '#14101f'); circ(340, 130, 72, '#6b6f86'); pizza(340, 130, 58, 6, {}); }); traco2({ x: 146, y: 150 }, { x: 266, y: 134 }, q); rotulo('1 H 28', 340, 222, COR.ciano, 40);
    },
    '01-01'(t, kf, c) {   // de corpo inteiro: agacham, se inclinam e encostam: toc. Nos rádios, nada
      deserto(t, c, 0.05); const u = suave(clamp(kf * 1.8)); girado(lerp(160, 191, u), 238, 0.12 * u, () => eu(lerp(160, 191, u), t, { esc: 5, y: 238, dir: 1 })); girado(lerp(320, 289, u), 238, -0.12 * u, () => ele(lerp(320, 289, u), t, { esc: 5, y: 238, dir: -1 }));
      if (u > 0.96) { A(1 - desde(t, c.inicio + (c.fim - c.inicio) * 0.62, 0.8), () => rotulo('TOC', 240, 42, '#ffffff', 38)); vidro(240, 76, t, { voz: 'x', fim_voz: 1e9 }); } A(desde(t, pal(c, /sem/)), () => { rotulo('RÁDIO: 0', 80, 120, '#9aa0b5', 24); rotulo('INTERCOM: 0', 400, 120, '#9aa0b5', 24); });
    },
    '01-02'(t, kf, c) { deserto(t, c, 0.5); par(t, c, 240, 128, 2.7, fala, { pupY: 0.4 }); },
    '01-03'(t, kf, c) {   // o giz desenha o círculo e as divisões no casco
      casco(t); const u = desde(t, pal(c, /giz/), Math.max(1.6, c.fim - pal(c, /giz/) - 0.5)); pizza(240, 140, 84, 0, { des: u }); if (u > 0 && u < 1) { const a = -Math.PI / 2 + (u < 0.5 ? u * 4 * Math.PI : 0), q = u * 14 - 7, i = Math.floor(q), f = q - i, ai = -Math.PI / 2 + i * Math.PI * 2 / 7, p = u < 0.5 ? { x: 240 + Math.cos(a) * 84, y: 140 + Math.sin(a) * 84 } : { x: 240 + Math.cos(ai) * 84 * f, y: 140 + Math.sin(ai) * 84 * f }; P11.maoGiz(p, 1.2); }
    },
    '01-04'(t, kf, c) {   // as sete fatias acendem uma a uma
      casco(t); const ac = (t - c.inicio) / Math.max(0.6, (c.fim_voz - c.inicio) * 0.55) * 7; pizza(240, 140, 84, 7, { acende: ac }); const n = Math.min(7, Math.ceil(clamp(ac, 0, 7))); rotulo(n + ' × 15', 70, 120, '#ffffff', 40); A(desde(t, pal(c, /quinze/)), () => rotulo('1 H 45', 414, 120, COR.ciano, 40));
    },
    '01-08'(t, kf, c) {   // o VinnY aponta o próprio cilindro; o ponteiro no meio da escala
      deserto(t, c, 0.35); rV(356, 128, 3.5, -1, t, { boca: 1, fim: c.fim, olho: 1.15, sobr: 0.9, pupX: 0.7 }); P11.medir(120, 130, 56, 0.44 + Math.sin(t * 3) * 0.004, t); rotulo('AR', 120, 150, '#3a3352', 24); luva(212, 212, Math.PI + 0.45, 1.2, 1); rotulo('1 H 45', 120, 218, COR.alerta, 40);
    },
    '01-09'(t, kf, c) {   // a mão do Batata no ombro dele: calma
      deserto(t, c, 0.4); rV(330, 138, 3, -1, t, { olho: 0.95, sobr: 0.6, pupX: 1 }); const u = suave(clamp(kf * 3)); rB(130, 126, 3.2, 1, t, { boca: 1, fim: c.fim, olho: 0.95, sobr: -0.3 }); seg({ x: 196, y: 246 }, { x: lerp(216, 262, u), y: 216 }, 26, '#d8dbe6'); luva(lerp(230, 272, u), 212, -0.1, 1.2); if (/vinho/i.test(c.texto || '')) A(desde(t, pal(c, /vinho/)) * (1 - desde(t, pal(c, /primeiro/))), () => rotulo('“VINHO”', 330, 60, VV, 34)); A(desde(t, pal(c, /boca/)), () => rotulo('A BOCA DELA', 360, 60, COR.alerta, 30));
    },
    '02-00'(t, kf, c) {   // o dedo para em cima do botão; debaixo da areia, ela escuta
      deserto(t, c, 0.25); subsolo(170); aparelho(150, 92, 1.6, false, t, {}); luva(lerp(260, 206, suave(clamp(kf * 2))), 98, Math.PI, 1.2, 1); A(desde(t, pal(c, /escuta/), 0.7), () => { verm(90, 226, 15, 24, 26, t, c, { amp: 5 }); for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; A(q, () => { g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.ellipse(120, 196, (1 - q) * 90, (1 - q) * 30, 0, Math.PI, 0); g.stroke(); }); } rotulo('ELA ESCUTA TUDO', 350, 100, COR.alerta, 30); });
    },
    '02-01'(t, kf, c) {   // a mão aberta, o toco de giz, e um silêncio em volta
      deserto(t, c, 0.5); luva(210, 174, -0.12, 2.6); giz(196, 152, -0.2, 2.2); brilho(226, 148, 90, GIZ, 0.22 + 0.4 * desde(t, pal(c, /escrito/))); A(desde(t, pal(c, /escrito/)), () => rotulo('SERÁ QUE ELA LÊ?', 270, 80, COR.ouro, 32));
    },
    '02-08'(t, kf, c) {   // o VinnY entende: os olhos crescem; atrás, o rosto do Batata assentindo
      deserto(t, c, 0.5); rB(96, 148, 2.4, 1, t, { olho: 1, sobr: -0.3, pupX: 1 }); const u = suave(clamp(kf * 2)); rV(300, 130, 3.9, -1, t, { boca: 1, fim: c.fim, olho: 0.9 + 0.4 * u, sobr: 0.9 * u, pupX: 0.8 }); vidro(176, 110, t, c, 1.1);
    },
    '02-09'(t, kf, c) {   // o giz encostado no rádio: não entra
      deserto(t, c, 0.5); aparelho(300, 150, 2.4, false, t, {}); const b = Math.abs(Math.sin(t * 2.2)) * 10; giz(196 - b, 140, 0, 1.8); luva(184 - b, 150, 0, 1.4, 3); A(desde(t, pal(c, /ninguém/)), () => { seg({ x: 240, y: 112 }, { x: 264, y: 136 }, 6, COR.alerta); seg({ x: 264, y: 112 }, { x: 240, y: 136 }, 6, COR.alerta); });
      A(1 - desde(t, pal(c, /mas/)), () => { for (let i = 0; i < 4; i++) monte(380 + i * 26 + kf * 60, 184, 0.3, t, { anda: true, dir: 1 }); rotulo('LONGE', 420, 150, COR.ok, 26); });
    },
    '03-00'(t, kf, c) {   // o polegar esfrega a primeira fatia; sobra pó
      casco(t, { x: 200 }); const u = desde(t, pal(c, /apaga/), 1.3), q = pizza(200, 140, 84, 6, { apaga: u }); luva(q.x + 50 + Math.sin(t * 16) * 9 * (u > 0 && u < 1 ? 1 : 0), q.y + 30, Math.PI + 0.5, 1.3, 1); for (let i = 0; i < 16; i++) { const z = (t * 0.7 + i / 16) % 1; A(u * (1 - z), () => R(q.x + (hash(i, 3) - 0.5) * 40, q.y + z * 70, 2, 2, GIZ)); } A(desde(t, pal(c, /aperta/)), () => { aparelho(410, 150, 1.6, true, t, {}); anel(428, 64, t, COR.alerta, { r: 90 }); });
    },
    '04-00'(t, kf, c) {   // as senhas já ditas, riscadas uma a uma
      deserto(t, c, 0.5); rV(350, 132, 3.4, -1, t, { boca: 1, fim: c.fim, olho: 1, sobr: 0.8, pupX: 0.8 }); ['4 · 1 · 7', 'BATATA NÃO É FRUTA', 'A SEMENTE'].forEach((s, i) => { const y = 98 + i * 46, l = 44 + s.length * 2.8; painel(30, y - 17, 216, 34, '#14101f'); rotulo(s, 138, y, '#c9ced9', 22); const u = desde(t, lerp(c.inicio + 0.5, c.fim_voz, i / 2.6), 0.4); if (u > 0) seg({ x: 138 - l, y: y + 4 }, { x: lerp(138 - l, 138 + l, u), y: y - 4 }, 4, COR.alerta); });
    },
    '05-04'(t, kf, c) {   // o rover salvo lá longe; na mão, o chiado volta
      deserto(t, c, 0.3); const q = desde(t, pal(c, /mas/)); A(1 - q * 0.7, () => { roverFrente(130, 150, 0.6, t, { luz: 0.4 }); rotulo('ENZO: VIVO', 130, 82, COR.ok, 30); }); luva(430, 206, Math.PI + 0.35, 1.3); aparelho(360, 160, 2.1, q > 0, t, {}); if (q > 0) { const f = Math.floor(t * 18); for (let i = 0; i < 120 * q; i++) R(250 + hash(i, f) * 220, 40 + hash(i, f + 1) * 190, 4, 1, '#5a6a78'); anel(382, 46, t, '#5ef2d0', { r: 130, n: 4 }); }
    },
    '06-00'(t, kf, c) {   // de costas, debaixo do céu: três passos na luz do pulso, e para
      ceuNorte(t, { cx: 300, cy: 120, esc: 4.6 }); chaoNoite(176, t); R(0, 218, PW, 60, '#2a1812'); const w = (re) => { const x = pal(c, re); return x; }, ps = (c.palavras || []).filter((x) => /passos/i.test(x.p)).map((x) => x.i), anda = ps.some((x) => t > x - 0.4 && t < x + 0.9), z = anda ? Math.sin(t * 9) * 3 : 0; brilho(240, 244, 200, VERDE, anda ? 0.55 : 0.08);
      costas(200 + z, 252 - Math.abs(z) * 0.6, 3.4, VB, t); costas(276 + z, 254 - Math.abs(z) * 0.6, 3.4, VV, t + 1); rotulo(anda ? 'ANDA' : w(/para/) && t > w(/para/) ? 'PARA' : 'NO PULSO', 400, 190, anda ? COR.ok : COR.alerta, 34);
    },
    '06-01'(t, kf, c) {   // andando: o cilindro balança, a fatia vira pó e voa
      deserto(t, c, 0.1); const bal = Math.sin(t * 3) * 0.04; girado(240, 0, bal, () => { R(150, 34, 180, 230, '#4b4f64'); g.fillStyle = '#8a8fa6'; g.beginPath(); g.roundRect(154, 30, 172, 240, 34); g.fill(); R(170, 40, 8, 220, '#b9bed0'); const u = desde(t, pal(c, /some/), 1.2), q = pizza(240, 136, 66, 5, { apaga: u }); luva(q.x + 44, q.y + 34, Math.PI + 0.6, 1.1, 1); for (let i = 0; i < 26; i++) { const z = (t * 0.8 + i / 26) % 1; A(u * (1 - z), () => R(q.x - z * 170, q.y - z * 30 + Math.sin(i + t * 3) * 12, 2, 2, GIZ)); } }); A(desde(t, pal(c, /cinco/)), () => rotulo('5', 410, 130, '#ffffff', 110));
    },
    '06-02'(t, kf, c) {   // os dois olhando para cima, a Vega acima das cabeças
      ceuNorte(t, { cx: 200, cy: 30, esc: 5 }); circ(330, 62, 4, '#cfe2ff'); brilho(330, 62, 44, '#8fc0ff', 1); rotulo('VEGA', 330, 92, '#a9ccff', 26); par(t, c, 180, 172, 2.2, { boca: 1, pupY: -1, olho: 1.05, sobr: -0.3 }, { pupY: -1, olho: 1.05, sobr: -0.3 }); A(desde(t, pal(c, /catorze|quatorze/)), () => rotulo('14 MIL ANOS ATRÁS', 360, 190, '#ffffff', 24));
    },
    '06-03'(t, kf, c) {   // o VinnY com pena de uma estrela
      ceuNorte(t, { cx: 120, cy: 20, esc: 5 }); circ(110, 70, 4, '#cfe2ff'); const tr = desde(t, pal(c, /coitada/)); brilho(110, 70, 44 - tr * 18, '#8fc0ff', 1); rV(310, 146, 3.5, -1, t, { boca: 1, fim: c.fim, olho: 0.9, sobr: 0.9, pupY: -1, pupX: 0.5 }); A(tr, () => { R(96, 92, 28, 20, '#8a5a3a'); R(96, 92, 28, 3, '#b8835a'); R(104, 87, 12, 5, '#5e3a28'); rotulo('DEMITIDA', 110, 132, COR.ouro, 24); });
    },
    '06-04'(t, kf, c) {   // a lanterna do VinnY varre o chão e trava
      deserto(t, c, 0.35); const a = t < pal(c, /lanterna/) ? Math.sin(t * 1.6) * 0.25 : lerp(Math.sin(pal(c, /lanterna/) * 1.6) * 0.25, 0, suave(desde(t, pal(c, /lanterna/), 0.8))), V = ele(120, t, { esc: 4.6, y: 236, dir: 1 }); feixe(V.lamp.x, V.lamp.y, 0.36 + a, 330, 0.13, 0.55); eu(48, t, { esc: 4.4, y: 240, dir: 1 }); const p = desde(t, pal(c, /para/)); A(p, () => { g.save(); g.translate(330, 212); g.scale(1, 0.36); escreveMeio('TEM AR', 0, -20, 40, 1, '', { sulco: true, w: 5 }); g.restore(); }); if (p > 0) rotulo('?', 330, 160, COR.ouro, 60);
    },
    '06-07'(t, kf, c) {   // o VinnY de joelhos, o dedo tremendo em cima da letra
      deserto(t, c, 0.2); g.save(); g.translate(345, 206); g.scale(1.25, 0.42); escreveMeio('TEM AR', 0, -30, 40, 1, '', { sulco: true, w: 5 }); g.restore(); const tr = Math.sin(t * 26) * 1.2; ele(170, t, { esc: 5, y: 240, dir: 1, pose: 'agacha', mao: { x: 250 + tr, y: 194 + tr } }); brilho(320, 216, 110, '#ffe9b0', 0.35); rB(64, 120, 2.2, 1, t, { olho: 1.3, sobr: 1, pupX: 1, pupY: 0.8 }); A(desde(t, pal(c, /letra/)), () => rotulo('A TUA LETRA', 340, 110, COR.alerta, 34));
    },
    '07-00'(t, kf, c) { deserto(t, c, 0.55); const s = Math.sin(t * 18) * 0.8; girado(240, 150, -0.1, () => par(t, c, 250 + s, 146, 2.8, { olho: 1.05, pupY: 0.6 }, { boca: 1, olho: 1.35, sobr: 1, pupY: 1 })); },
    '07-01'(t, kf, c) {   // o Batata mostra a luva: OESTE borrado
      deserto(t, c, 0.5); rB(330, 128, 3.2, -1, t, { boca: 1, fim: c.fim, olho: 0.95, sobr: -0.5 }); const y = lerp(240, 158, suave(clamp(kf * 2.4))); P11C.costaLuva(120, y, 1.4, t); A(0.75, () => escreveMeio('OESTE', 120, y - 4, 32, 1, GIZ, { w: 4, larg: 0.5, esp: 6 })); A(0.3, () => { for (let i = 0; i < 8; i++) circ(80 + i * 11, y + 12 + hash(i, 2) * 12, 8, GIZ); }); rotulo('ELA NÃO LEU', 120, 58, COR.ouro, 28);
    },
    '07-03'(t, kf, c) {   // a cabeça faz conta: riscos de giz dançam em volta do capacete
      deserto(t, c, 0.55); rB(240, 138, 3.8, 1, t, { olho: 0.8, sobr: -0.7, pupX: Math.sin(t * 2.4), pupY: -0.5 }); ['1', '2', '3', '+', '=', '?'].forEach((s, i) => { const a = t * 0.5 + i * Math.PI / 3, x = 240 + Math.cos(a) * 170, y = 130 + Math.sin(a) * 62; A(0.5 + 0.5 * Math.sin(a + 1), () => rotulo(s, x, y, GIZ, 48)); });
    },
    '07-06'(t, kf, c) {   // a ideia: um cilindro cheio, e atrás dele outros
      deserto(t, c, 0.45); rB(140, 130, 3.4, 1, t, { boca: 1, fim: c.fim, olho: 1.25, sobr: -0.2, pupX: 1 }); const m = desde(t, pal(c, /mais/), 1); for (let i = 4; i >= 0; i--) { const x = 312 + i * 30, e = 1 - i * 0.12; A(i ? m * (0.8 - i * 0.13) : 1, () => { R(x - 13 * e, 150 - 46 * e, 26 * e, 100 * e, '#e4e6f0'); R(x - 13 * e, 150 - 34 * e, 26 * e, 84 * e, COR.ciano); R(x - 7 * e, 150 - 56 * e, 14 * e, 11 * e, '#6b6f86'); brilho(x, 150, 46 * e, COR.ciano, 0.35); }); } A(m, () => rotulo('MAIS AR', 370, 72, COR.ciano, 34));
    },
    '07-07'(t, kf, c) {   // a fatia some e, ao lado, um rosto que é só um buraco escuro no visor
      casco(t, { x: 130, w: 200 }); const u = desde(t, c.inicio + 0.3, 1.2); pizza(130, 140, 66, 4, { apaga: u }); const r = desde(t, pal(c, /rosto/) - 0.6, 0.7); A(r, () => { R(250, 0, 230, PH, '#0a0812'); circ(365, 130, 66, '#1c1928'); circ(365, 130, 60, '#262236'); g.fillStyle = '#040308'; g.beginPath(); g.ellipse(372, 134, 44, 50, 0, 0, Math.PI * 2); g.fill(); A(0.25, () => { g.strokeStyle = '#8f93b8'; g.lineWidth = 3; g.beginPath(); g.arc(365, 130, 62, -2.6, -1.4); g.stroke(); }); rotulo('?', 372, 136, '#6a667e', 80); });
    },
    '08-00'(t, kf, c) {   // o VinnY de pé, o braço esticado para o leste; um clarão atrás das dunas
      deserto(t, c, 0.05); const x = 430; brilho(x, 164, 120, '#ffe9a0', 0.35 + 0.2 * Math.sin(t * 5)); P9.dunas(184, 18, 210, 10, '#3a2219', '#22120d'); ele(200, t, { esc: 4.4, y: 240, dir: 1, pose: 'aponta' }); eu(96, t, { esc: 4.2, y: 242, dir: 1 }); if (t < c.fim_voz) anel(204, 112, t, VV, { r: 34, n: 2 }); rotulo('“LUZ!”', 370, 110, VV, 46);
    },
    '08-03'(t, kf, c) {   // a promessa do Enzo ao lado da voz que fala agora
      deserto(t, c, 0.45); aparelho(120, 150, 2.4, t < pal(c, /enzo/) + 0.9, t, {}); const q = desde(t, pal(c, /prometeu/) - 0.4); A(q, () => { painel(220, 70, 236, 120, '#14101f'); rotulo('O ENZO DISSE:', 338, 92, VE, 22); rotulo('“NÃO FALO', 338, 124, '#ffffff', 28); rotulo('MAIS NADA”', 338, 154, '#ffffff', 28); }); A(desde(t, pal(c, /mais/)), () => rotulo('ENTÃO QUEM FALOU?', 338, 216, COR.alerta, 26));
    },
    '08-05'(t, kf, c) {   // o VinnY risca na areia: colônia embaixo, a luz do lado
      areia(t); const a = desde(t, pal(c, /sul/) - 0.3, 0.7), b = desde(t, pal(c, /leste/) - 0.5, 0.7); circ(200, 100, 10, '#160a06'); circ(200, 100, 5, VB); g.save(); for (const [p, q, u] of [[{ x: 200, y: 116 }, { x: 200, y: 196 }, a], [{ x: 218, y: 100 }, { x: 400, y: 100 }, b]]) if (u > 0) { const e = { x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u) }; seg(p, e, 8, '#b5794f'); seg({ x: p.x, y: p.y + 1 }, { x: e.x, y: e.y + 1 }, 5, '#160a06'); } g.restore(); A(a, () => { col(200, 212); rotulo('SUL: COLÔNIA', 306, 206, '#ffd98a', 24); }); A(b, () => { circ(414, 96, 5, '#fff8dc'); circ(414, 108, 5, '#fff8dc'); brilho(414, 102, 60, '#fff4c2', 0.9); rotulo('LESTE: A LUZ', 390, 66, COR.alerta, 24); }); const z = b > 0 ? { x: lerp(218, 400, b), y: 100 } : { x: 200, y: lerp(116, 196, a) }; luva(z.x + 36, z.y + 30, Math.PI + 0.7, 1.2, 1); varre(0.16);
      rV(66, 100, 2.1, 1, t, { boca: 1, fim: c.fim, olho: 1.1, sobr: 0.7, pupX: 1 });
    },
    '08-08'(t, kf, c) {   // o farol passa pelo rosto do Batata, que lembra das marcas
      deserto(t, c, 0.5); rB(170, 128, 3.9, 1, t, { boca: 1, fim: c.fim, olho: 1.3, sobr: 0.9, pupX: 1 }); varre(0.28 + 0.22 * Math.sin(t * 2.2)); const u = desde(t, pal(c, /marcas/), 0.8); for (let i = 0; i < 6 * u; i++) { const x = 300 + i * 28; for (const d of [0, 10]) seg({ x, y: (i % 2 ? 200 : 160) + d }, { x: x + 28, y: (i % 2 ? 160 : 200) + d }, 4, '#120906'); } A(u, () => rotulo('NÃO SÃO NOSSAS', 376, 130, COR.alerta, 26));
    },
    '09-03'(t, kf, c) {   // de costas: à esquerda o escuro e a letra; à direita a claridade
      deserto(t, c, 0.35); const e = desde(t, pal(c, /alguém/)); varre(0.2); A(0.85, () => { const l = g.createLinearGradient(0, 0, 260, 0); l.addColorStop(0, '#030208'); l.addColorStop(1, 'rgba(3,2,8,0)'); g.fillStyle = l; g.fillRect(0, 0, 260, PH); }); A(e, () => { P11C.luvaSombra(150, 160); const q = escreve('A', 66, 112, 40, e, '#6a5a4a', { w: 4 }); if (q) brilho(84, 130, 50, '#8f93b8', 0.25); }); costas(270, 262, 4, VB, t); costas(360, 264, 4, VV, t + 1); rotulo('OESTE', 74, 70, '#8f93b8', 34);
    },
    '09-04'(t, kf, c) {   // a areia treme, a luz cresce, o VinnY espera a resposta
      const s = (hash(Math.floor(t * 22), 2) - 0.5) * 2.4; g.save(); g.translate(s, 0); deserto(t, c, 0.35); for (let i = 0; i < 4; i++) monte(30 + i * 44, 186, 0.45, t, { anda: true, dir: 1 }); rB(128, 150, 2.6, 1, t, { olho: 1.2, sobr: 0.9, pupX: 1 }); rV(330, 128, 3.6, -1, t, { boca: 1, fim: c.fim, olho: 1.2, sobr: 1, pupX: 0.8 }); g.restore(); varre(0.25 + 0.3 * kf);
    },
    '09-05'(t, kf, c) {   // quatro fatias; o polegar pousa na próxima e treme
      casco(t, { x: 240, w: 290 }); const q = pizza(240, 138, 96, 3, {}), F = Math.PI * 2 / 7, a = -Math.PI / 2 + 3 * F; A(0.55 + 0.45 * Math.sin(t * 6), () => { g.fillStyle = 'rgba(224,79,95,0.6)'; g.beginPath(); g.moveTo(240, 138); g.arc(240, 138, 90, a + 0.03, a + F - 0.03); g.fill(); }); const u = suave(desde(t, pal(c, /dedo/), 0.8)), tr = Math.sin(t * 24) * 0.8 * u; luva(lerp(q.x + 150, q.x + 46, u) + tr, lerp(q.y + 70, q.y + 34, u) + tr, Math.PI + 0.6, 1.5, 1); rotulo('4', 56, 124, '#ffffff', 96); varre(0.14);
    },
  };
  const traco2 = (a, b, u) => { if (u <= 0) return; g.save(); g.setLineDash([4, 4]); g.strokeStyle = GIZ; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(lerp(a.x, b.x, u), lerp(a.y, b.y, u)); g.stroke(); g.restore(); };
  nova('acao', (t, p, kf, c) => { const f = AC[c.id]; if (!f) throw new Error('Parte 11: falta a ação ' + c.id + ' (' + p.a + ')'); f(t, kf, c); vento(t, 10, 0.3, '#6a4a44'); });

  // ================================================================ a pergunta: LETRA a oeste (esquerda), FARÓIS a leste (direita)
  nova('pergunta', (t, p, kf, c) => {
    noite(t, c, { perto: 0.3, semColonia: true }); const ou = (c.palavras || []).find((w) => /^ou$/i.test(w.p.replace(/[^\wà-ú]/gi, ''))), mA = clamp((t - c.inicio - 0.3) / 0.5), mB = ou ? clamp((t - ou.i) / 0.5) : clamp((t - c.fim_voz + 0.3) / 0.6);
    A(mA, () => { roverFrente(424, 214, 0.9, t, { luz: 0.7 }); varre(0.18); }); A(mB, () => { g.save(); g.translate(88, 222); g.scale(1, 0.5); escreveMeio('TEM AR', 0, -24, 24, 1, '', { sulco: true, w: 4 }); g.restore(); brilho(66, 214, 60, '#8f93b8', 0.35); });
    costas(216, 244, 3, VB, t); costas(268, 244, 3, VV, t + 1);
    POS.push(() => {
      for (const [x, cor, txt, al] of [[W * 0.75, COR.ouro, p.a, mA], [W * 0.25, COR.ciano, p.b, mB]]) { const [g1, g2] = txt.split(' · '); ctx.globalAlpha = al; ctx.fillStyle = '#14101f'; ctx.fillRect(x - 330, 250, 660, 260); ctx.fillStyle = cor; ctx.fillRect(x - 330, 250, 660, 8); ctx.fillRect(x - 330, 502, 660, 8); T(g1, x, 345, 92, cor, { maxW: 600 }); T(g2, x, 445, 34, '#ffffff', { maxW: 600 }); }
      ctx.globalAlpha = mB; T('OU', W / 2, 380, 52, '#ffffff'); ctx.globalAlpha = 1;
    });
  });

  // capa: os três Batatas do flash, o do meio de boca fechada, e "QUAL É O REAL?"
  THUMBS[11] = function (frase) {
    POS = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; setC({}); CAM = { vx: 0, vy: 0, vw: PW, vh: PH };
    flash(0.5, 1, { plano_ini: 0, fim_voz: 1, fim: 1, id: '' }, { capa: true }); POS = [];
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(px, 0, 0, PW, PH, 0, 0, W, H);
    const gr = ctx.createLinearGradient(0, H - 420, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.9)'); ctx.fillStyle = gr; ctx.fillRect(0, H - 420, W, 420);
    for (const [x, n] of [[300, '1'], [960, '2'], [1620, '3']]) T(n, x, 790, 110, '#ffffff');
    T((frase || 'QUAL É O REAL?').replace('|', ' '), W / 2, H - 125, 170, COR.ouro, { maxW: W * 0.92 });
    ctx.fillStyle = COR.ouro; ctx.fillRect(40, 40, 400, 104); ctx.fillStyle = '#05040a'; ctx.fillRect(50, 50, 380, 84); T('PARTE 11', 240, 94, 40, COR.ouro, { borda: false });
    return tela.toDataURL('image/png');
  };

  // as cenas já vêm enquadradas: plano geral, sem o zoom automático em focos das versões antigas
  const carregarAntes = window.carregar;
  window.carregar = (lt) => {
    if (lt.parte === 11) { const nomes = new Set(lt.cenas.map((c) => c.cena)); for (const n of Object.keys(FOCOS)) if (nomes.has(n.split('_')[0])) delete FOCOS[n]; for (const n of nomes) FOCOS[n] = { geral: [240, 135, 1] }; }
    return carregarAntes(lt);
  };
})();
