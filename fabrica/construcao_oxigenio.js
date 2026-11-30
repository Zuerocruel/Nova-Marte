// Operação Marte Zero · "Como se constrói um GERADOR DE OXIGÊNIO em Marte?" — cena da obra para o construcao.js.
// Usa só as primitivas do motor de lá (faces, caixas, vigas, colonos, FX) e se registra em OBRAS.oxigenio.
// TUDO aqui é exclusivo deste vídeo: sem trator, guindaste, rover, motoniveladora ou pórtico de micro-ondas.
//
// As etapas seguem a obra contada nos eps. 10 e 11 (colonia.json → gerador-oxigenio):
//   rolo vibratório (vai e volta em cada faixa; a 1ª passada amassa, a 2ª deixa liso)
//   → fundação IMPRESSA (pórtico com bico que deposita enxofre derretido com areia, camada por camada)
//   → tanques (chegam deitados, rolando por uma rampa; bolsas de ar enchem embaixo e põem cada um de pé)
//   → células de cerâmica (tenda inflável sem poeira; braço robótico empilha as placas; caixa dourada fecha)
//   → tubos de cobre (soldados; espuma em cada junta; uma borbulha, leva aperto, para de vazar)
//   → entrada de ar (torre com hélice e filtro de poeira)
//   → ligar (bobina de cabo vem da Fazenda Solar; 800 °C; a válvula abre e o oxigênio enche os tanques).
(function () {
  const Z0 = 0.4, RPL = 3.4;                                     // altura e raio do platô que o rolo deixa
  const BX0 = -2.4, BX1 = 2.4, BY0 = -1.8, BY1 = 1.8;            // base impressa
  const NL = 4, LH = 0.07, SZ = Z0 - 0.02 + NL * LH;             // camadas e topo da base
  const LANES = 4, LW = 1.6, LY0 = -3.2, GX = 4.5;               // faixas do rolo (ao longo de x)
  const RAIL_Y = [BY0 - 0.38, BY1 + 0.38], RX0 = BX0 - 0.7, RX1 = BX1 + 0.7;
  const SILO = [RX0 - 0.55, RAIL_Y[0] - 0.9];                    // monte de enxofre + funil que alimenta o bico
  const TQ = [[2.0, 1.2], [2.0, 0.55], [2.0, -0.1]], TR = 0.26, TH = 1.3;   // tanques (x da base, y)
  const RAMPA = { x0: 1.05, x1: 1.65, y0: BY0 - 0.55, y1: BY0 };
  const TENDA = [-1.0, 0.45], TRD = 0.98;                        // tenda limpa (cúpula inflável)
  const PILHA = [-0.82, 0.45], PL = 0.19, NPL = 10, PE = 0.036;   // pilha de células (centro, meio-lado, placas)
  const BRACO = [-1.5, 0.95], ESTOQUE = [-1.45, -0.05];          // pedestal do braço e a caixa de placas novas
  const CAIXA = { x0: -1.12, x1: -0.52, y0: 0.15, y1: 0.75, h: 0.62 };   // caixa dourada em volta da pilha
  const TORRE = [-1.75, -1.15], TOR = 0.34, TOH = 0.95;          // entrada de ar (hélice + filtro em cima)
  const QUADRO = [-2.1, 1.5];                                     // quadro de energia (chega o cabo)
  const VALV = [0.55, 0.45];                                      // válvula de saída do oxigênio
  const ZP = SZ + 0.16;                                           // altura dos tubos
  const P = (x, y, dz = 0) => [x, y, ZP + dz];
  const TUBOS = [
    [P(TORRE[0] + TOR, TORRE[1]), P(-0.82, TORRE[1]), P(-0.82, CAIXA.y0)],                 // ar de Marte → células
    [P(CAIXA.x1, 0.45), P(1.62, 0.45)],                                                      // oxigênio → coletor
    [P(1.62, -0.1), P(1.62, 1.2)],                                                           // coletor dos tanques
    [P(1.62, 1.2), P(2.0 - TR, 1.2)], [P(1.62, 0.55), P(2.0 - TR, 0.55)], [P(1.62, -0.1), P(2.0 - TR, -0.1)],
  ];
  const JUNTAS = [[-0.82, TORRE[1]], [-0.82, CAIXA.y0], [1.62, 0.45], [1.62, 1.2], [1.62, -0.1]];
  const VAZA = 2;                                                 // a junta que borbulha no teste
  const BOBINA = [[-5.6, 4.6], [-3.3, 2.4], [QUADRO[0] - 0.35, QUADRO[1] + 0.35]];   // caminho da bobina de cabo
  const E = (id) => OB.etapas.find((e) => e.id === id);
  let S = null;

  // ---------------------------------------------------------------- terreno: quanto o rolo já compactou
  function passadas(x, y) {   // 0, 1 ou 2 passadas (fracionário perto do rolo)
    if (!S) return 0;
    if (S.rolo == null) return S.plano * 2;
    const j = Math.floor((y - LY0) / LW);
    if (j < 0 || j >= LANES) return 0;
    const seg = S.rolo * LANES * 2 - j * 2;                       // seg: 0..1 ida, 1..2 volta (de ré)
    if (seg <= 0) return 0;
    if (seg >= 2) return 2;
    if (seg < 1) return suave3((rolarX(seg, true) - x) / 0.5);
    return 1 + suave3((x - rolarX(seg - 1, false)) / 0.5);
  }
  const rolarX = (q, ida) => (ida ? lerp(-GX, GX, q) : lerp(GX, -GX, q));
  const dentroPl = (x, y) => 1 - suave3((Math.hypot(x * 0.92, y) - RPL) / 1.3);
  const hR = (x, y, p) => lerp(alturaBruta(x, y), Z0, dentroPl(x, y) * (p >= 1 ? 0.72 + 0.28 * (p - 1) : 0.72 * p));
  const chao = (x, y) => hR(x, y, passadas(x, y));
  const chaoFinal = (x, y) => hR(x, y, 2);
  const naBase = (x, y) => x > BX0 - 0.02 && x < BX1 + 0.02 && y > BY0 - 0.02 && y < BY1 + 0.02;
  function topoBase(x) {   // altura da base impressa em x (as camadas crescem pela frente do bico)
    if (!S || S.camadas <= 0) return null;
    const n = Math.floor(S.camadas), f = S.camadas - n;
    let z = Z0 - 0.02 + n * LH;
    if (f > 0 && n < NL) { const ida = n % 2 === 0, xf = ida ? lerp(BX0, BX1, f) : lerp(BX1, BX0, f); if (ida ? x < xf : x > xf) z += LH; }
    return n === 0 && !(f > 0) ? null : z;
  }
  const zc = (x, y) => { if (naBase(x, y)) { const z = topoBase(x); if (z != null) return Math.max(z, chao(x, y)); } return chao(x, y); };

  function chaoG() {
    const st = 0.5;
    for (let x = -T; x < T - 1e-6; x += st) for (let y = -T; y < T - 1e-6; y += st) {
      const a = [x, y, chao(x, y)], b = [x + st, y, chao(x + st, y)], c = [x + st, y + st, chao(x + st, y + st)], d = [x, y + st, chao(x, y + st)];
      const cx = x + st / 2, cy = y + st / 2, v = hash(Math.floor(cx), Math.floor(cy), 2), p = passadas(cx, cy) * dentroPl(cx, cy);
      const faixa = Math.floor((cy - LY0) / LW) % 2;
      const cor = p > 1.6 ? (faixa ? '#c98a5e' : '#bf7f55') : p > 0.6 ? '#c06e47'
        : v < 0.33 ? '#c4643c' : v < 0.66 ? '#bb5a35' : '#cc6d43';
      face([a, b, c], cor, { fundo: true }); face([a, c, d], cor, { fundo: true });
    }
    const camadas = [[0, -0.5, '#a24c30'], [-0.5, -1.4, '#7e3a26'], [-1.4, -2.6, '#5e2c1b']];
    const borda = (p, q) => {
      face([[p[0], p[1], camadas[0][1]], [q[0], q[1], camadas[0][1]], [q[0], q[1], chao(q[0], q[1])], [p[0], p[1], chao(p[0], p[1])]], camadas[0][2], { fundo: true });
      for (const [z0, z1, cor] of camadas.slice(1)) face([[p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0]], cor, { fundo: true });
    };
    for (let i = -T; i < T - 1e-6; i += st) {
      borda([i + st, T], [i, T]); borda([i, -T], [i + st, -T]);
      borda([T, i], [T, i + st]); borda([-T, i + st], [-T, i]);
    }
    for (let i = 0; i < 16; i++) {   // pedras (fora do platô)
      const x = -T + 0.6 + hash(i, 1, 9) * (2 * T - 1.2), y = -T + 0.6 + hash(i, 2, 9) * (2 * T - 1.2);
      if (Math.hypot(x * 0.92, y) < 4.9) continue;
      const s = 0.14 + hash(i, 3, 9) * 0.28, z = chao(x, y);
      obox([x, y, z + s * 0.6], [s, s * 0.35, 0], [-s * 0.3, s * 0.8, 0], [0, 0, s * 0.7], '#8f4129', { topo: '#a85a3a' });
    }
  }

  // ---------------------------------------------------------------- etapa 1: rolo vibratório
  function roloEm(q) {   // 4 faixas; em cada uma vai de frente e volta de ré; troca de faixa no começo da ida
    const f = clamp(q) * LANES * 2, seg = Math.min(LANES * 2 - 1, Math.floor(f)), w = f - seg, j = Math.floor(seg / 2), ida = seg % 2 === 0;
    const yc = LY0 + LW * (j + 0.5), yAnt = j > 0 ? LY0 + LW * (j - 0.5) : yc;
    const x = rolarX(w, ida), y = ida && w < 0.18 ? lerp(yAnt, yc, suave3(w / 0.18)) : yc;
    const dir = ida && w < 0.18 && j > 0 ? Math.atan2(yc - yAnt, 2 * GX * 0.18) * Math.sin((w / 0.18) * Math.PI) * 1.6 : 0;
    return { x, y, dir, anda: f * 2 * GX, re: !ida, passada: (seg % 2) + 1, faixa: j };
  }
  function rolo(g, t) {
    const c = Math.cos(g.dir), s = Math.sin(g.dir);
    const z = (chao(g.x + c * 0.7, g.y + s * 0.7) + chao(g.x - c * 0.6, g.y - s * 0.6)) / 2;
    const vib = Math.sin(t * 70) * 0.012;
    const { u, v, at } = local([g.x, g.y, z], g.dir), giro = Math.floor(g.anda * 4) * (g.re ? -1 : 1);
    // tambor liso na frente (vibra), com o garfo amarelo em volta
    cilindro(at(0.72, -0.62, 0.3 + vib), at(0.72, 0.62, 0.3 + vib), 0.3, 12, '#9aa0b5', { tampa: '#6b6f86', lados: (i) => (((i + giro) % 6) ? '#9aa0b5' : '#c9ced9') });
    for (const b of [-0.68, 0.68]) obox(at(0.72, b, 0.42), mul(u, 0.34), mul(v, 0.04), [0, 0, 0.16], '#ffc83d', { topo: '#e0a920' });
    obox(at(0.72, 0, 0.66), mul(u, 0.36), mul(v, 0.7), [0, 0, 0.05], '#ffc83d', { topo: '#ffd86a' });
    obox(at(0.2, 0, 0.5), mul(u, 0.16), mul(v, 0.16), [0, 0, 0.1], '#2a2140');                       // articulação
    // corpo de trás: motor, cabine e os dois pneus grandes
    for (const b of [-0.5, 0.5]) cilindro(at(-0.45, b - 0.12, 0.3), at(-0.45, b + 0.12, 0.3), 0.3, 10, '#2a2140', { tampa: '#6b6f86', lados: (i) => ((i + giro) % 3 ? '#2a2140' : '#4a4466') });
    obox(at(-0.4, 0, 0.62), mul(u, 0.36), mul(v, 0.38), [0, 0, 0.16], '#ffc83d', { topo: '#e0a920' });
    obox(at(-0.32, 0, 0.96), mul(u, 0.2), mul(v, 0.26), [0, 0, 0.18], '#eef0f8', { topo: '#c9ced9' });
    obox(at(-0.11, 0, 0.98), mul(u, 0.01), mul(v, 0.22), [0, 0, 0.1], '#3fd0c9', { emis: true });
    operador(at(-0.34, 0, 0.78), g.dir, '#e2603b');
    obox(at(-0.62, 0.22, 0.86), mul(u, 0.04), mul(v, 0.04), [0, 0, 0.12], '#4a4466');                  // escapamento
    FX.push({ tipo: 'fumaca', p: at(-0.62, 0.22, 1.02), t, semente: 1 });
    if (Math.floor(t * 3) % 2) FX.push({ tipo: 'brilho', p: at(-0.32, 0, 1.18), cor: '#ff8a3d', r: 1.6 });
    FX.push({ tipo: 'impacto', p: at(0.72, 0, 0.02), k: (t * 2.6) % 1 });                              // a vibração no chão
    FX.push({ tipo: 'poeira', p: at(g.re ? 1.1 : -0.9, 0, 0.06), t, semente: 5 });
    return at(0.3, 0, 0.6);
  }

  // ---------------------------------------------------------------- etapa 2: impressora de enxofre
  function trilhos(k) {
    if (k <= 0) return;
    const xs = lerp(RX0, RX1, suave3(k)), st = 0.45;
    for (const yr of RAIL_Y) {
      for (let x = RX0; x < xs - 1e-6; x += st) caixa3(x + 0.15, yr - 0.13, chao(x, yr) - 0.02, x + 0.3, yr + 0.13, chao(x, yr) + 0.05, '#6b6f86', { topo: '#9aa0b5' });
      const zr = chao(RX0, yr) + 0.1;
      viga([RX0, yr, zr], [xs, yr, zr], 0.09, '#ffc83d', { topo: '#ffd86a' });   // perfil amarelo (sem dormente de madeira)
    }
  }
  function camadasBase(cam, bicoX, t) {
    if (cam <= 0) return;
    const N = 12, w = (BX1 - BX0) / N;
    for (let L = 0; L < NL; L++) {
      const kk = clamp(cam - L);
      if (kk <= 0) break;
      const ida = L % 2 === 0, z0 = Z0 - 0.02 + L * LH;
      const frente = ida ? lerp(BX0, BX1, kk) : lerp(BX1, BX0, kk), lo = ida ? BX0 : frente, hi = ida ? frente : BX1;
      for (let i = 0; i < N; i++) {
        const x0 = Math.max(BX0 + i * w, lo), x1 = Math.min(BX0 + (i + 1) * w, hi);
        if (x1 <= x0 + 1e-4) continue;
        const quente = bicoX != null && kk < 1 ? clamp(1 - Math.abs(bicoX - (x0 + x1) / 2) / 1.3) : 0;
        const lado = L % 2 ? '#a8935c' : '#bca76c';
        const [cor, topo, emis] = quente > 0.6 ? ['#e2803b', '#ffb05a', true] : quente > 0.25 ? ['#c99a55', '#e8c070', false] : [lado, '#d2bd7e', false];
        caixa3(x0, BY0, z0, x1, BY1, z0 + LH, cor, { topo, emis });
      }
    }
    if (cam >= NL) for (let x = BX0 + 0.6; x < BX1; x += 0.6) linha3([x, BY0, SZ + 0.002], [x, BY1, SZ + 0.002], '#a8935c', 1, false);   // juntas da impressão
  }
  function portico(gx, by, k, imprime, t) {   // pórtico sobre os trilhos com o carro do bico
    if (k <= 0) return null;
    const Hp = SZ + 1.15 * suave3(k);
    for (const yr of RAIL_Y) {
      const zb = chao(gx, yr) + 0.14;
      caixa3(gx - 0.3, yr - 0.14, zb, gx + 0.3, yr + 0.14, zb + 0.16, '#2a2140', { topo: '#3a2f63' });
      for (const s of [-1, 1]) cilindro([gx + s * 0.2, yr - 0.15, zb + 0.02], [gx + s * 0.2, yr + 0.15, zb + 0.02], 0.08, 6, '#4a4466', { tampa: '#9aa0b5' });
      viga([gx, yr, zb + 0.16], [gx, yr, Hp], 0.12, '#3f8efc', { topo: '#8fe6ff' });
    }
    viga([gx, RAIL_Y[0], Hp + 0.06], [gx, RAIL_Y[1], Hp + 0.06], 0.16, '#3f8efc', { topo: '#8fe6ff' });
    if (k < 1) return null;
    // carro do bico (corre na viga em y) com o funil em cima
    caixa3(gx - 0.2, by - 0.18, Hp - 0.12, gx + 0.2, by + 0.18, Hp + 0.2, '#eef0f8', { topo: '#c9ced9' });
    prisma(gx, by, Hp + 0.2, Hp + 0.42, 0.1, 0.2, 8, '#ffc83d', { topo: '#e8d24a' });
    const zBico = (topoBase(gx) ?? (Z0 - 0.02)) + LH + 0.06;
    cilindro([gx, by, Hp - 0.12], [gx, by, zBico + 0.05], 0.035, 6, '#9aa0b5');
    prisma(gx, by, zBico - 0.02, zBico + 0.08, 0.02, 0.06, 6, '#4a4466');
    if (imprime) {
      cilindro([gx, by, zBico - 0.02], [gx, by, zBico - 0.07], 0.03, 6, '#ff9a3d', { emis: true });
      FX.push({ tipo: 'brilho', p: [gx, by, zBico - 0.05], cor: '#ff9a3d', r: 2.2 + Math.sin(t * 15) * 0.4 });
      if (Math.floor(t * 4) % 3 === 0) FX.push({ tipo: 'fumaca', p: [gx, by, zBico + 0.1], t, semente: 6 });
    }
    return [gx, by, zBico + 0.2];
  }
  function siloEnxofre(cam) {   // monte amarelo de enxofre e o funil com a mangueira até o carro
    const [x, y] = SILO, z = chao(x, y), q = 1 - 0.55 * clamp(cam / NL);
    prisma(x - 0.55, y + 0.1, z, z + 0.42 * q, 0.55 * q + 0.1, 0.06, 9, '#e8d24a', { topo: '#f3e27a' });
    prisma(x + 0.45, y - 0.15, z, z + 0.3 * q, 0.4 * q + 0.08, 0.05, 8, '#c4643c', { topo: '#cc6d43' });   // areia marciana
    caixa3(x - 0.15, y - 0.2, z, x + 0.15, y + 0.2, z + 0.5, '#6b6f86', { topo: '#9aa0b5' });
    prisma(x, y, z + 0.5, z + 0.85, 0.12, 0.3, 8, '#e2603b', { topo: '#e8d24a' });
    return [x, y, z + 0.85];
  }

  // ---------------------------------------------------------------- etapa 3: tanques e bolsas de ar
  function tanque(base, d, rol, o2) {   // base = centro do fundo; d = direção do eixo
    const topo = soma(base, mul(d, TH)), g = Math.floor(rol * 12 / (Math.PI * 2));
    cilindro(base, topo, TR, 12, '#eef0f8', { tampa: '#c9ced9', lados: (i) => ((((i + g) % 12) + 12) % 12 < 2 ? '#3f8efc' : '#eef0f8') });
    const anel = soma(base, mul(d, TH * 0.72));
    cilindro(anel, soma(anel, mul(d, 0.08)), TR + 0.008, 12, o2 > 0 ? '#4ed37a' : '#3f8efc', { emis: o2 > 0 });
    return topo;
  }
  function bolsa(c, alt, cheia) {
    if (alt <= 0.02) return;
    esferaO([c[0], c[1], c[2] + alt / 2], [0.32, 0, 0], [0, 0.24, 0], [0, 0, alt / 2], '#ffc83d', 8, 5,
      { cor: (i, j) => (j === 2 ? '#e2603b' : cheia ? '#ffc83d' : '#e0a920') });
  }
  function rampa() {
    const { x0, x1, y0, y1 } = RAMPA;
    for (const x of [x0, x1 - 0.18]) {
      const a = [x, y0, chaoFinal(x, y0) + 0.01], b = [x + 0.18, y0, chaoFinal(x + 0.18, y0) + 0.01], c = [x + 0.18, y1, SZ + 0.01], d = [x, y1, SZ + 0.01];
      face([a, b, c, d], '#8f6a45', { n: norma(cruz(sub3(b, a), sub3(d, a))), duplo: true });
    }
  }
  // tanque i deitado no chão, na frente da base (eixo para -x), esperando a vez
  const espera = (i) => [TQ[i][0], BY0 - 0.95 - i * 0.62];
  function estadoTanque(i, kt) {   // kt: 0..1 da vida do tanque nesta etapa
    const [x, yf] = TQ[i], [, ye] = espera(i);
    if (kt <= 0) return { base: [x, ye, chaoFinal(x - 0.6, ye) + TR], th: 0, rol: 0, bolsa: 0 };
    const kr = clamp(kt / 0.38), q = suave3(kr), y = lerp(ye, yf, q);
    const zChao = y < BY0 ? lerp(chaoFinal(x - 0.6, ye), SZ, clamp((y - (BY0 - 0.55)) / 0.55)) : SZ;
    if (kt < 0.38) return { base: [x, y, zChao + TR], th: 0, rol: (y - ye) / TR, bolsa: 0, rola: true };
    const ks = clamp((kt - 0.42) / 0.46), th = (Math.PI / 2) * suave3(ks);
    const bolsaK = kt < 0.42 ? 0 : kt < 0.72 ? 1 : 1 - clamp((kt - 0.72) / 0.2);   // murcha quando o tanque já se sustenta
    return { base: [x, yf, SZ + TR * (1 - Math.sin(th))], th, rol: (yf - ye) / TR, bolsa: bolsaK, sobe: ks > 0 && ks < 1 };
  }
  const dirTanque = (th) => [-Math.cos(th), 0, Math.sin(th)];

  // ---------------------------------------------------------------- etapa 4: tenda limpa, braço e pilha de cerâmica
  function tenda(k) {   // cúpula inflável: enche de baixo para cima; murcha no fim
    if (k <= 0) return;
    const [cx, cy] = TENDA, n = 12, m = 5, R0 = TRD;
    const alto = suave3(k);
    const pt = (i, j) => {
      const a = (i / n) * Math.PI * 2, b = (j / m) * (Math.PI / 2);
      return [cx + Math.cos(a) * Math.cos(b) * R0, cy + Math.sin(a) * Math.cos(b) * R0, SZ + Math.sin(b) * R0 * 0.85 * alto];
    };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const am = ((i + 0.5) / n) * Math.PI * 2, bm = ((j + 0.5) / m) * (Math.PI / 2);
      const nrm = norma([Math.cos(am) * Math.cos(bm), Math.sin(am) * Math.cos(bm), Math.sin(bm)]);
      MARCA = { r: nrm };
      const pts = j === m - 1 ? [pt(i, j), pt(i + 1, j), pt(i, j + 1)] : [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      face(pts, (i + j) % 2 ? '#d8f0ff' : '#bfe8ff', { n: nrm, alfa: 0.38, duplo: true });
    }
    // costuras (arcos) e a porta-eclusa
    for (let i = 0; i < n; i += 3) for (let j = 0; j < m; j++) { MARCA = { r: norma([Math.cos((i / n) * 6.28), Math.sin((i / n) * 6.28), 0.5]) }; linha3(pt(i, j), pt(i, j + 1), '#eef0f8', 1, false); }
    MARCA = { r: [-1, 0, 0] };
    caixa3(cx - R0 - 0.08, cy - 0.2, SZ, cx - R0 + 0.12, cy + 0.2, SZ + 0.45 * alto, '#eef0f8', { topo: '#c9ced9' });
    caixa3(cx - R0 - 0.09, cy - 0.1, SZ + 0.04, cx - R0 - 0.07, cy + 0.1, SZ + 0.38 * alto, '#3fd0c9', { emis: true });
    MARCA = null;
  }
  function placa(c, i, quente) {   // célula: cerâmica clara com a grade de metal por cima
    caixa3(c[0] - PL, c[1] - PL, c[2], c[0] + PL, c[1] + PL, c[2] + PE * 0.55, quente ? '#ffb05a' : '#f3eefe', { topo: quente ? '#ffd080' : '#ffffff', emis: quente });
    caixa3(c[0] - PL + 0.02, c[1] - PL + 0.02, c[2] + PE * 0.55, c[0] + PL - 0.02, c[1] + PL - 0.02, c[2] + PE, i % 2 ? '#9aa0b5' : '#a3a8bd', { topo: '#c9ced9' });
  }
  function pilhaCelulas(n, quente) {
    const [x, y] = PILHA;
    caixa3(x - PL - 0.05, y - PL - 0.05, SZ, x + PL + 0.05, y + PL + 0.05, SZ + 0.06, '#4a4466', { topo: '#6b6f86' });
    for (let i = 0; i < n; i++) placa([x, y, SZ + 0.06 + i * PE], i, quente);
    return [x, y, SZ + 0.06 + n * PE];
  }
  function estoque(n) {   // caixa branca com as placas novas (vai esvaziando)
    const [x, y] = ESTOQUE;
    caixa3(x - 0.22, y - 0.22, SZ, x + 0.22, y + 0.22, SZ + 0.08, '#6b6f86', { topo: '#9aa0b5' });
    for (let i = 0; i < n; i++) caixa3(x - PL, y - PL, SZ + 0.08 + i * 0.03, x + PL, y + PL, SZ + 0.08 + i * 0.03 + 0.025, '#f3eefe', { topo: '#ffffff' });
    return [x, y, SZ + 0.08 + n * 0.03];
  }
  function bracoRobo(alvoP, carrega) {   // pedestal + 2 segmentos (IK) + garra; devolve a ponta
    const [x, y] = BRACO, z = SZ;
    prisma(x, y, z, z + 0.12, 0.16, 0.14, 8, '#4a4466', { topo: '#6b6f86' });
    const ombro = [x, y, z + 0.32];
    cilindro([x, y, z + 0.12], ombro, 0.07, 8, '#eef0f8', { tampa: '#c9ced9' });
    const [cot, ponta] = ik2(ombro, soma(alvoP, [0, 0, 0.12]), 0.5, 0.48, [0, 0, 1]);
    viga(ombro, cot, 0.08, '#ff8a3d', { topo: '#ffb07a' });
    viga(cot, ponta, 0.065, '#ff8a3d', { topo: '#ffb07a' });
    esfera(cot, 0.06, '#eef0f8');
    esfera(ombro, 0.07, '#eef0f8');
    viga(ponta, soma(ponta, [0, 0, -0.1]), 0.05, '#4a4466');
    for (const s of [-1, 1]) viga(soma(ponta, [s * 0.06, 0, -0.08]), soma(ponta, [s * 0.05, 0, -0.14]), 0.02, '#c9ced9');
    if (carrega) placa(soma(ponta, [0, 0, -0.17]), 0, false);
    FX.push({ tipo: 'brilho', p: soma(ombro, [0, 0, 0.08]), cor: '#3fd0c9', r: 1.4 });
    return ponta;
  }
  function caixaDourada(k, quente, t) {   // isolamento térmico dourado em volta da pilha
    if (k <= 0) return;
    const { x0, x1, y0, y1, h } = CAIXA, hh = h * suave3(k);
    caixa3(x0, y0, SZ, x1, y1, SZ + hh, '#ffc83d', { topo: '#ffd86a', lado: '#e0a920' });
    if (k < 1) return;
    for (const yy of [y0 + 0.15, y1 - 0.15]) caixa3(x1 - 0.005, yy - 0.06, SZ + 0.15, x1 + 0.012, yy + 0.06, SZ + 0.48, quente > 0 ? mistCor('#2a2140', '#ff8a3d', quente) : '#2a2140', { emis: quente > 0.3 });
    if (quente > 0.3) FX.push({ tipo: 'brilho', p: [x1 + 0.03, (y0 + y1) / 2, SZ + 0.32], cor: '#ff8a3d', r: 1.5 + quente * 1.6 + Math.sin(t * 7) * 0.3 });
    cilindro([-0.62, 0.68, SZ + h], [-0.62, 0.68, SZ + h + 0.42], 0.06, 8, '#6b6f86', { tampa: '#2a2140' });   // respiro do monóxido
  }

  // ---------------------------------------------------------------- etapa 5: tubos de cobre e espuma
  function tubos(k, fluxoT) {
    const tot = TUBOS.length;
    TUBOS.forEach((rota, n) => {
      const kk = clamp(k * tot - n);
      if (kk <= 0) return;
      const segs = rota.length - 1;
      for (let i = 0; i < segs; i++) {
        const q = clamp(kk * segs - i);
        if (q <= 0) break;
        const a = rota[i], b = rota[i + 1];
        viga(a, [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)], 0.07, '#c87a3e', { topo: '#f0a868' });
      }
      for (let i = 0; i < segs; i += 1) { const a = rota[i]; if (kk > i / segs) caixa3(a[0] - 0.03, a[1] - 0.03, SZ, a[0] + 0.03, a[1] + 0.03, ZP - 0.03, '#6b6f86'); }   // suportes
    });
    if (fluxoT != null && k >= 1) for (const n of [1, 2]) {
      const rota = TUBOS[n], tot2 = rota.length - 1;
      for (let p = 0; p < 3; p++) {
        const q = ((fluxoT * 0.7 + p / 3) % 1) * tot2, i = Math.floor(q), f = q - i, a = rota[i], b = rota[i + 1];
        FX.push({ tipo: 'brilho', p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f) + 0.06], cor: '#8fe6ff', r: 2 });
      }
    }
  }
  function espuma(j, k, borbulha, t) {
    if (k <= 0) return;
    const [x, y] = JUNTAS[j], n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + j, rr = 0.05 * suave3(k);
      esfera([x + Math.cos(a) * 0.045, y + Math.sin(a) * 0.045, ZP + Math.sin(a * 2) * 0.03], rr, '#ffffff', 5, 3);
    }
    if (borbulha) for (let i = 0; i < 4; i++) {   // bolhas que crescem e estouram
      const q = (t * 1.6 + i / 4) % 1, a = i * 1.7;
      esfera([x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06, ZP + 0.05 + q * 0.06], 0.02 + q * 0.07, '#e8f6ff', 6, 4);
    }
  }
  function valvula(aberta, giro) {
    const [x, y] = VALV;
    caixa3(x - 0.08, y - 0.08, ZP - 0.08, x + 0.08, y + 0.08, ZP + 0.08, '#c87a3e', { topo: '#f0a868' });
    cilindro([x, y, ZP + 0.08], [x, y, ZP + 0.22], 0.025, 6, '#9aa0b5');
    const c = [x, y, ZP + 0.24];
    for (let i = 0; i < 4; i++) { const a = giro + (i / 4) * Math.PI * 2; viga(c, soma(c, [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0]), 0.025, aberta ? '#4ed37a' : '#e2603b'); }
    prisma(x, y, ZP + 0.22, ZP + 0.26, 0.13, 0.13, 10, aberta ? '#4ed37a' : '#e2603b');
    return c;
  }

  // ---------------------------------------------------------------- etapa 6: entrada de ar (torre, hélice, filtro)
  function torreAr(k, helice, filtroK, sujo, gira, t) {
    if (k <= 0) return null;
    const [x, y] = TORRE, h = TOH * suave3(k);
    for (let g = 0; g < 3; g++) {
      const z0 = SZ + (g / 3) * h, z1 = SZ + ((g + 1) / 3) * h;
      prisma(x, y, z0, z1, TOR, TOR, 12, g % 2 ? '#c9ced9' : '#eef0f8', { topo: '#9aa0b5' });
    }
    if (k < 1) return [x, y, SZ + h];
    const zt = SZ + TOH;
    prisma(x, y, zt, zt + 0.06, TOR + 0.04, TOR + 0.04, 12, '#3f8efc', { topo: '#2a2140' });   // boca escura
    if (helice > 0) {
      const a0 = gira ? t * 14 : 0.3;
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * Math.PI * 2, b = a + 0.5, rr = (TOR - 0.04) * suave3(helice);
        face([[x, y, zt + 0.07], [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zt + 0.08], [x + Math.cos(b) * rr, y + Math.sin(b) * rr, zt + 0.07]], '#ff8a3d', { n: [0, 0, 1], duplo: true });
      }
      prisma(x, y, zt + 0.06, zt + 0.12, 0.06, 0.04, 8, '#4a4466');
    }
    if (filtroK > 0) {   // grade do filtro por cima (escurece com a poeira presa)
      const zf = zt + 0.16, rr = TOR + 0.03;
      const pts = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zf]; });
      face(pts, mistCor('#eef0f8', '#a2643c', sujo), { n: [0, 0, 1], alfa: 0.35 + 0.45 * sujo * suave3(filtroK), duplo: true });
      const q = suave3(filtroK);
      for (let g = -2; g <= 2; g++) {
        const d = g * 0.12 * q, l = Math.sqrt(Math.max(0, rr * rr - d * d));
        linha3([x + d, y - l, zf + 0.002], [x + d, y + l, zf + 0.002], '#6b6f86', 1, false);
        linha3([x - l, y + d, zf + 0.002], [x + l, y + d, zf + 0.002], '#6b6f86', 1, false);
      }
      prisma(x, y, zf - 0.02, zf + 0.02, rr + 0.02, rr + 0.02, 12, '#6b6f86', { topo: '#9aa0b5' });
    }
    return [x, y, zt + 0.2];
  }
  function poeiraEntrando(t, n) {   // grãos de poeira girando e sendo puxados para a torre
    const [x, y] = TORRE, zt = SZ + TOH + 0.2;
    for (let i = 0; i < n; i++) {
      const q = (t * 0.45 + i / n) % 1, a = i * 2.4 + q * 5, rr = lerp(1.6, 0.05, q * q);
      const p = [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zt + lerp(0.9 + hash(i, 3, 2) * 0.6, 0, q)];
      caixa3(p[0] - 0.025, p[1] - 0.025, p[2] - 0.025, p[0] + 0.025, p[1] + 0.025, p[2] + 0.025, '#e8b48c', { emis: true });
    }
  }

  // ---------------------------------------------------------------- etapa 7: energia, calor e oxigênio
  function bobinaEm(q) {   // a bobina vem rolando da borda (lado da Fazenda Solar) até o quadro
    const [a, b, c] = BOBINA, d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const d = clamp(q) * (d1 + d2);
    const [p0, p1, f] = d < d1 ? [a, b, d / d1] : [b, c, (d - d1) / d2];
    return { x: lerp(p0[0], p1[0], f), y: lerp(p0[1], p1[1], f), dir: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), dist: d, d1 };
  }
  function bobina(B) {
    const z = zc(B.x, B.y), { at } = local([B.x, B.y, z], B.dir), g = Math.floor(B.dist / 0.4 * 6);
    for (const s of [-0.22, 0.22]) cilindro(at(0, s - 0.03, 0.36), at(0, s + 0.03, 0.36), 0.36, 10, '#8f6a45', { tampa: '#a07a50', lados: (i) => ((i + g) % 3 ? '#8f6a45' : '#6b4a35') });
    cilindro(at(0, -0.19, 0.36), at(0, 0.19, 0.36), 0.24, 10, '#2a2140', { tampa: '#2a2140', lados: (i) => ((i + g) % 2 ? '#2a2140' : '#3a2f63') });
    return at(0, 0, 0.5);
  }
  function caboChao(q) {   // o cabo que a bobina deixa no chão
    const [a, b] = BOBINA, B = bobinaEm(q), pts = [a];
    if (B.dist > B.d1) pts.push(b);
    pts.push([B.x, B.y]);
    if (q >= 1) pts.push([QUADRO[0], QUADRO[1]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.35));
      for (let j = 0; j < n; j++) {
        const xa = lerp(p0[0], p1[0], j / n), ya = lerp(p0[1], p1[1], j / n), xb = lerp(p0[0], p1[0], (j + 1) / n), yb = lerp(p0[1], p1[1], (j + 1) / n);
        viga([xa, ya, zc(xa, ya) + 0.03], [xb, yb, zc(xb, yb) + 0.03], 0.045, '#2a2140');
      }
    }
  }
  function quadroEnergia(k, ligado, t) {
    if (k <= 0) return null;
    const [x, y] = QUADRO;
    caixa3(x - 0.2, y - 0.14, SZ, x + 0.2, y + 0.14, SZ + 0.62 * suave3(k), '#6b6f86', { topo: '#9aa0b5' });
    if (k < 1) return null;
    caixa3(x + 0.2, y - 0.08, SZ + 0.36, x + 0.215, y + 0.08, SZ + 0.5, ligado ? '#4ed37a' : '#ff4d4d', { emis: true });
    if (ligado && Math.floor(t * 2) % 2) FX.push({ tipo: 'brilho', p: [x + 0.23, y, SZ + 0.43], cor: '#4ed37a', r: 1.6 });
    viga([x + 0.2, y, SZ + 0.2], [CAIXA.x0, CAIXA.y1 - 0.1, SZ + 0.2], 0.04, '#2a2140');   // cabo do quadro até a caixa dourada
    return [x, y, SZ + 0.5];
  }
  function postes(acesos) {
    for (const [x, y] of [[BX0 + 0.1, BY0 + 0.1], [BX1 - 0.1, BY0 + 0.1], [BX1 - 0.1, BY1 - 0.1], [BX0 + 0.1, BY1 - 0.1]]) {
      viga([x, y, SZ], [x, y, SZ + 0.9], 0.04, '#6b6f86');
      caixa3(x - 0.07, y - 0.07, SZ + 0.9, x + 0.07, y + 0.07, SZ + 0.98, acesos ? '#ffe58a' : '#9aa0b5', { emis: acesos });
      if (acesos) FX.push({ tipo: 'brilho', p: [x, y, SZ + 0.94], cor: '#ffe58a', r: 2.4 });
    }
  }

  // ---------------------------------------------------------------- estado da obra no tempo tc
  function estado(tc) {
    const s = { plano: 0, rolo: null, roloG: null, trilhos: 0, porticoK: 0, gx: RX0, by: 0, imprime: false, camadas: 0,
                tanques: [0, 0, 0], rampa: false, tenda: 0, braco: false, placas: 0, alvoBraco: null, carrega: false, estoque: 0,
                caixa: 0, tubos: 0, espuma: [0, 0, 0, 0, 0], borbulha: false, apertando: false, limpo: false,
                torre: 0, helice: 0, filtroK: 0, sujo: 0, gira: false, poeira: 0,
                bobina: -1, quadro: 0, ligado: false, quente: 0, valvula: false, giroValv: 0, o2: 0, noite: 0, feixe: 0 };
    const Ee = Object.fromEntries(OB.etapas.map((e) => [e.id, e]));
    const k = (id) => (Ee[id] ? clamp((tc - Ee[id].ini) / (Ee[id].fim - Ee[id].ini)) : 0);
    const depois = (id) => Ee[id] && tc >= Ee[id].fim;
    const durante = (id) => Ee[id] && tc >= Ee[id].ini && tc < Ee[id].fim;
    // 1. rolo: 0.04–0.96 as 4 faixas (ida + volta de ré)
    const kr = k('rolo');
    if (depois('rolo')) s.plano = 1;
    else if (durante('rolo')) { s.rolo = clamp((kr - 0.04) / 0.92); s.roloG = roloEm(s.rolo); }
    // 2. impressora: trilhos 0–0.12 · pórtico 0.12–0.18 · 4 camadas 0.18–0.92
    const ki = k('impressora');
    if (depois('impressora')) s.camadas = NL;
    else if (ki > 0) {
      s.trilhos = clamp(ki / 0.12); s.porticoK = clamp((ki - 0.12) / 0.06);
      const q = clamp((ki - 0.18) / 0.74) * NL;
      s.camadas = q;
      s.imprime = ki > 0.18 && ki < 0.92;
      const L = Math.min(NL - 1, Math.floor(q)), f = q - L, ida = L % 2 === 0;
      s.gx = ki < 0.18 ? RX0 + 0.3 : ki >= 0.92 ? lerp(BX1, RX1 - 0.3, clamp((ki - 0.92) / 0.06)) : (ida ? lerp(BX0, BX1, f) : lerp(BX1, BX0, f));
      s.by = s.imprime ? Math.sin(tc * 5.5) * (BY1 - 0.1) : 0;
    }
    // 3. tanques: cada um 0.36 da etapa, um depois do outro (o 1º é o de trás)
    const kt = k('cilindros');
    s.rampa = durante('cilindros');
    s.tanques = [0, 1, 2].map((i) => (depois('cilindros') ? 1 : clamp((kt - 0.02 - i * 0.31) / 0.36)));
    s.tanquesVisiveis = depois('impressora') || ki > 0.95;
    // 4. cerâmica: tenda 0–0.1 · braço 0.08 · 10 placas 0.16–0.8 · caixa dourada 0.82–0.92 · tenda murcha 0.92–1
    const kc = k('ceramica');
    if (depois('ceramica')) { s.placas = NPL; s.caixa = 1; }
    else if (kc > 0) {
      s.tenda = kc < 0.92 ? clamp(kc / 0.1) : 1 - clamp((kc - 0.92) / 0.08);
      s.braco = kc > 0.06 && kc < 0.92;
      const q = clamp((kc - 0.16) / 0.64) * NPL, n = Math.min(NPL, Math.floor(q)), f = q - n;
      s.placas = n; s.estoque = NPL - n - (n < NPL && f > 0.3 ? 1 : 0);
      s.caixa = clamp((kc - 0.82) / 0.1);
      const topoPilha = [PILHA[0], PILHA[1], SZ + 0.06 + n * PE + 0.04], topoEst = [ESTOQUE[0], ESTOQUE[1], SZ + 0.08 + Math.max(0, s.estoque) * 0.03 + 0.04];
      const descanso = [-1.2, 0.6, SZ + 0.5];
      if (n >= NPL) s.alvoBraco = lerp3(topoPilha, descanso, suave3((kc - 0.8) / 0.04));
      else if (kc < 0.16) s.alvoBraco = lerp3(descanso, topoEst, suave3((kc - 0.06) / 0.1));
      else if (f < 0.3) s.alvoBraco = n === 0 ? topoEst : arco(topoPilha, topoEst, suave3(f / 0.26));   // volta vazio e pega a próxima
      else { s.carrega = true; s.alvoBraco = arco(topoEst, topoPilha, suave3((f - 0.3) / 0.62)); }
    }
    // 5. tubos: soldados 0–0.42 · espuma 0.44–0.6 · vazamento 0.6–0.8 (aperto 0.7–0.8) · limpo 0.86
    const kb = k('tubos');
    s.tubos = depois('tubos') ? 1 : clamp(kb / 0.42);
    if (durante('tubos')) {
      s.espuma = JUNTAS.map((_, j) => clamp((kb - 0.44 - j * 0.03) / 0.04) * (1 - clamp((kb - 0.88) / 0.08)));
      s.borbulha = kb > 0.6 && kb < 0.78;
      s.apertando = kb > 0.68 && kb < 0.8;
    }
    // 6. entrada de ar: torre 0–0.28 · hélice 0.3–0.46 · filtro 0.5–0.62 · teste 0.64–1
    const kf = k('filtro');
    s.torre = depois('filtro') ? 1 : clamp(kf / 0.28);
    s.helice = depois('filtro') ? 1 : clamp((kf - 0.3) / 0.16);
    s.filtroK = depois('filtro') ? 1 : clamp((kf - 0.5) / 0.12);
    s.gira = durante('filtro') ? kf > 0.64 : depois('filtro') && k('ligar') > 0.3;
    s.sujo = depois('filtro') ? 0.7 : clamp((kf - 0.66) / 0.3) * 0.7;
    s.poeira = durante('filtro') && kf > 0.64 ? 16 : s.gira ? 8 : 0;
    // 7. ligar: bobina 0–0.24 · quadro 0.24–0.3 · aquece 0.3–0.6 · válvula 0.6–0.7 · oxigênio 0.68–1
    const kl = k('ligar');
    s.quadro = depois('ligar') ? 1 : clamp((kl - 0.02) / 0.1);
    s.bobina = depois('ligar') ? 1 : durante('ligar') ? clamp(kl / 0.24) : -1;
    s.ligado = depois('ligar') || kl > 0.27;
    s.quente = depois('ligar') ? 1 : clamp((kl - 0.3) / 0.3);
    s.temp = Math.round(s.quente * 800);
    s.valvula = depois('ligar') || kl > 0.66;
    s.giroValv = depois('ligar') ? 2.4 : clamp((kl - 0.6) / 0.08) * 2.4;
    s.o2 = depois('ligar') ? 1 : clamp((kl - 0.68) / 0.3);
    if (Ee.voo && tc >= Ee.voo.ini) s.noite = clamp((tc - Ee.voo.ini) / 3) * 0.7;
    return s;
  }
  const lerp3 = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
  const arco = (a, b, q) => { const p = lerp3(a, b, q); p[2] += Math.sin(q * Math.PI) * 0.28; return p; };

  // ---------------------------------------------------------------- cena
  function montar(t, tc, s) {
    FACES = []; TAGS = []; FX = []; FOCO = { pessoas: [], trator: null };
    S = s;
    chaoG();
    if (s.roloG) FOCO.trator = rolo(s.roloG, t);
    // fundação impressa
    trilhos(s.trilhos);
    camadasBase(s.camadas, s.imprime ? s.gx : null, t);
    if (s.porticoK > 0) {
      const bico = portico(s.gx, s.by, s.porticoK, s.imprime, t), funil = siloEnxofre(s.camadas);
      if (bico) {
        FOCO.trator = bico;
        const topoCarro = [s.gx, s.by, SZ + 1.4];   // mangueira do funil até o carro (em 3 pedaços, caindo)
        const meio = [lerp(funil[0], topoCarro[0], 0.5), lerp(funil[1], topoCarro[1], 0.5), Math.max(funil[2], topoCarro[2]) + 0.2];
        linha3(funil, meio, '#2a2140', 2, false); linha3(meio, topoCarro, '#2a2140', 2, false);
      }
    }
    // tanques
    if (s.rampa) rampa();
    if (s.tanquesVisiveis) for (let i = 0; i < 3; i++) {
      const T3 = estadoTanque(i, s.tanques[i]), d = dirTanque(T3.th);
      tanque(T3.base, d, T3.rol, s.o2 * (i === 2 ? 1 : i === 1 ? clamp(s.o2 * 1.4) : clamp(s.o2 * 2)));
      if (T3.bolsa > 0) {   // a bolsa fica embaixo do tanque, perto da ponta, e acompanha a subida
        const sp = TH * 0.62, ponto = soma(T3.base, mul(d, sp)), baixo = ponto[2] - TR * Math.cos(T3.th) - SZ;
        bolsa([Math.min(ponto[0] - 0.04, 2.0 - TR - 0.36), T3.base[1], SZ], Math.min(0.8, Math.max(0.12, baixo)) * T3.bolsa, T3.sobe);
        if (T3.sobe) FOCO.trator = ponto;
      }
      if (T3.rola) FOCO.trator = T3.base;
      if (s.tanques[i] > 0 && s.tanques[i] < 1) s.tqFoco = soma(T3.base, mul(d, TH * 0.4));   // a câmera acompanha o tanque da vez
      if (s.tanques[i] >= 1) cilindro([2.0, TQ[i][1], SZ + TH], [2.0, TQ[i][1], SZ + TH + 0.1], 0.04, 6, '#9aa0b5');   // registro em cima
    }
    // tenda, braço, pilha
    if (s.tenda > 0) { BLOCO = [TENDA[0], TENDA[1], SZ + 0.4]; MARCA = 'dentro'; }
    const topo = s.placas > 0 || s.braco ? pilhaCelulas(s.placas, s.quente > 0.5) : null;
    if (s.braco) {
      estoque(Math.max(0, s.estoque));
      const ponta = bracoRobo(s.alvoBraco || [-1.2, 0.6, SZ + 0.5], s.carrega);
      FOCO.trator = s.carrega ? ponta : topo || ponta;
    }
    MARCA = null;
    tenda(s.tenda);
    if (s.tenda <= 0) BLOCO = null;
    if (s.tenda > 0) MARCA = 'dentro';
    caixaDourada(s.caixa, s.quente, t);
    MARCA = null;
    if (s.caixa > 0 && s.caixa < 1) FOCO.trator = [PILHA[0], PILHA[1], SZ + 0.4];
    // tubos e espuma
    tubos(s.tubos, s.o2 > 0 ? t : null);
    if (s.tubos > 0 && s.tubos < 1) {
      const n = Math.min(TUBOS.length - 1, Math.floor(s.tubos * TUBOS.length)), rota = TUBOS[n], kk = s.tubos * TUBOS.length - n, segs = rota.length - 1;
      const i = Math.min(segs - 1, Math.floor(kk * segs)), q = kk * segs - i, a = rota[i], b = rota[i + 1];
      const p = lerp3(a, b, q);
      FX.push({ tipo: 'faisca', p, t, semente: 3 }); FX.push({ tipo: 'brilho', p, cor: '#e8f6ff', r: 2.4 });
      FOCO.trator = p;
    }
    JUNTAS.forEach((_, j) => espuma(j, s.espuma[j], s.borbulha && j === VAZA, t));
    if (s.espuma[VAZA] > 0) FOCO.trator = [JUNTAS[VAZA][0], JUNTAS[VAZA][1], ZP];
    if (s.tubos >= 1) { const c = valvula(s.valvula, s.giroValv); if (s.giroValv > 0 && s.giroValv < 2.4) FOCO.trator = c; }
    // entrada de ar
    const boca = torreAr(s.torre, s.helice, s.filtroK, s.sujo, s.gira, t);
    if (boca && s.torre < 1) FOCO.trator = boca;
    if (boca && s.poeira > 0) { poeiraEntrando(t, s.poeira); if (s.poeira > 8) FOCO.trator = boca; }
    // energia, calor, oxigênio
    const qd = quadroEnergia(s.quadro, s.ligado, t);
    if (s.bobina >= 0) {
      caboChao(s.bobina);
      if (s.bobina < 1) { const B = bobinaEm(s.bobina); FOCO.trator = bobina(B); s.bobinaP = B; }
      else if (qd && !s.valvula) FOCO.trator = qd;
    }
    if (s.o2 > 0 && Math.floor(t * 1.5) % 3 === 0) FX.push({ tipo: 'fumaca', p: [-0.62, 0.68, SZ + CAIXA.h + 0.5], t, semente: 8 });   // monóxido saindo
    if (s.camadas >= NL) postes(s.noite > 0.2);
    pessoas(t, s);
    return {};
  }

  // ---------------------------------------------------------------- colonos (nomes de verdade) em cada etapa
  const lerpAng = (a, b, k) => { const d = ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI; return a + d * clamp(k); };
  const velDe = (q) => clamp((6 * q * (1 - q)) / 1.5 * 1.3, 0, 1);
  const FASES = { impressora: [0.14], cilindros: [0.33, 0.64], ceramica: [0.12, 0.86], tubos: [0.43, 0.6, 0.82], filtro: [0.3, 0.64], ligar: [0.25, 0.58, 0.84] };
  const segDe = (id, k) => (FASES[id] || []).filter((b) => k >= b).length;

  function alvo(id, k, i, t, s) {
    const e = E(id) || { ini: 0, fim: 1 }, dur = e.fim - e.ini, kEm = (tx) => clamp((tx - e.ini) / dur);
    const rr = { x: 0, y: 0, a: 'parar', o: 0, mov: null };
    const no = (xx, yy, a, o) => { rr.x = xx; rr.y = yy; rr.a = a; rr.o = o == null ? Math.atan2(-yy, -xx) : o; rr.mov = null; return rr; };
    const olharP = (x, y, p) => Math.atan2(p[1] - y, p[0] - x);
    if (id === 'abertura') {
      no(-1.6 + i * 0.8, -3.3 + (i % 2) * 0.35, ['tablet', 'parar', 'sinalizar', 'parar', 'tablet'][i % 5], Math.PI / 2);
    } else if (id === 'rolo') {   // fora das faixas: um sinaliza para o rolo, os outros conferem
      const g = s.roloG || { x: 0, y: 0 };
      const lug = [[-2.5, -3.95, 'sinalizar'], [1.5, -3.95, 'tablet'], [-0.6, 3.95, 'parar'], [2.6, 3.9, 'tablet'], [-3.6, 3.8, 'parar']][i];
      no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [g.x, g.y]));
    } else if (id === 'impressora') {
      if (k < 0.14) {   // parafusam os trilhos nas sapatas
        if (i < 4) { const yr = RAIL_Y[i % 2], x = i < 2 ? -1.0 : 1.3; no(x, yr + (yr < 0 ? -0.42 : 0.42), 'chave', yr < 0 ? Math.PI / 2 : -Math.PI / 2); }
        else no(RX0 - 0.5, 0.3, 'tablet', 0);
      } else {   // dois enchem o funil de enxofre; um acompanha o bico; dois conferem as camadas
        if (i < 2) no(SILO[0] - 0.55 + i * 0.95, SILO[1] - 0.55, 'pa', Math.PI / 2 + (i ? 0.5 : -0.3));
        else if (i === 2) { const ida = Math.floor(s.camadas) % 2 === 0; no(s.gx, RAIL_Y[0] - 0.7, s.imprime ? 'andar' : 'tablet', s.imprime ? (ida ? 0 : Math.PI) : Math.PI / 2); if (s.imprime) rr.mov = { passo: ida ? s.gx : -s.gx, v: 0.6 }; }
        else if (i === 3) no(RX1 + 0.55, 0.4, 'parar', Math.PI);
        else no(-0.4, RAIL_Y[1] + 0.75, 'agachar', -Math.PI / 2);
      }
    } else if (id === 'cilindros') {
      const n = Math.min(2, Math.max(0, Math.floor((k - 0.02) / 0.31))), T3 = estadoTanque(n, s.tanques[n]);
      if (i < 2) {   // dois empurram cada tanque rolando; entre um e outro esperam ao pé da rampa
        const xp = i ? TQ[n][0] - TH - 0.22 : TQ[n][0] + 0.26;   // nas pontas do tanque (fora do caminho dos que esperam)
        if (T3.rola) { no(xp, T3.base[1] - 0.12, 'andar', Math.PI / 2); rr.mov = { passo: T3.base[1], v: 0.7 }; }
        else no(xp, BY0 - 0.55, 'parar', Math.PI / 2);
      } else if (i === 2) no(0.3, TQ[n][1] + 0.3, 'chave', -0.4);   // na bomba da bolsa, perto da ponta do tanque
      else no(TQ[n][0] - 0.55 - (i - 3) * 0.5, TQ[n][1] + 0.48, i === 3 ? 'chave' : 'sinalizar', -Math.PI / 2);   // seguram a cinta, do lado de trás
    } else if (id === 'ceramica') {   // ninguém entra na tenda: a pilha é do braço robótico
      if (k < 0.12) {
        const lug = [[TENDA[0] - TRD - 0.35, TENDA[1] - 0.5, 'chave'], [TENDA[0] + 0.2, TENDA[1] - TRD - 0.35, 'chave'], [TENDA[0] + TRD + 0.3, TENDA[1] + 0.3, 'martelar'], [0.4, -0.9, 'tablet'], [-2.1, -0.9, 'parar']][i];
        no(lug[0], lug[1], lug[2]);
        rr.o = olharP(rr.x, rr.y, TENDA);
      } else {
        const lug = [[0.35, 1.3, 'tablet'], [0.1, 1.6, 'parar'], [0.55, 0.9, 'tablet'], [-0.4, 1.62, 'parar'], [-2.2, 1.35, 'agachar']][i];   // do lado de trás da tenda (a câmera olha pela frente)
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], PILHA));
      }
    } else if (id === 'tubos') {
      if (k < 0.43) {   // dois soldam, três trazem os canos de cobre
        if (i < 2) {
          const n = Math.min(TUBOS.length - 1, Math.floor(s.tubos * TUBOS.length)), rota = TUBOS[n], kk = s.tubos * TUBOS.length - n, segs = rota.length - 1;
          const j = Math.min(segs - 1, Math.floor(kk * segs)), q = kk * segs - j, p = lerp3(rota[j], rota[j + 1], q);
          const ox = rota[j + 1][1] !== rota[j][1] ? 0.4 : 0, oy = ox ? 0 : 0.4;
          const x = p[0] + (i ? -ox : ox), y = p[1] + (i ? -oy : oy);
          no(x, y, i ? 'tablet' : 'soldar', olharP(x, y, p));
        } else {
          const ida = ((t * 0.18 + i * 0.3) % 2 + 2) % 2, q = ida < 1 ? ida : 2 - ida, A = [3.2, -2.6], B = [0.6 + (i - 2) * 0.3, -1.2];
          no(lerp(A[0], B[0], suave3(q)), lerp(A[1], B[1], suave3(q)), 'carregar', Math.atan2(B[1] - A[1], B[0] - A[0]) + (ida < 1 ? 0 : Math.PI));
          rr.mov = { passo: t * 0.5, v: 0.7 };
        }
      } else if (k < 0.6) {   // passam a espuma nas juntas
        const [x, y] = JUNTAS[i], [ox, oy] = [[0.3, -0.35], [0.35, -0.3], [-0.1, -0.4], [-0.35, 0.3], [-0.35, -0.35]][i];
        no(x + ox, y + oy, 'agachar', olharP(x + ox, y + oy, JUNTAS[i]));
      } else if (k < 0.82) {   // a junta borbulhou: um aperta, os outros olham
        const [x, y] = JUNTAS[VAZA];
        if (i === 0) no(x - 0.35, y - 0.3, s.apertando ? 'chave' : 'agachar', olharP(x - 0.35, y - 0.3, JUNTAS[VAZA]));
        else { const lug = [[x - 0.6, y + 0.5], [x - 0.2, y - 0.75], [x - 0.9, y - 0.4], [x - 0.3, y + 0.95]][i - 1]; no(lug[0], lug[1], i === 2 ? 'tablet' : 'parar', olharP(lug[0], lug[1], JUNTAS[VAZA])); }
      } else no(0.2 + (i % 3) * 0.45, -0.9 - Math.floor(i / 3) * 0.45, i === 1 ? 'tablet' : 'festa', Math.PI / 2);
    } else if (id === 'filtro') {
      const [x, y] = TORRE;
      if (k < 0.3) { const a = 0.6 + i * 1.25; no(x + Math.cos(a) * 0.65, y + Math.sin(a) * 0.65, i === 4 ? 'tablet' : 'soldar', a + Math.PI); }
      else if (k < 0.64) { const a = 0.9 + i * 1.1; no(x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62, i < 3 ? 'chave' : 'tablet', a + Math.PI); }
      else { const lug = [[x + 1.1, y + 0.2, 'tablet'], [x + 0.9, y - 0.5, 'parar'], [x + 1.5, y + 0.8, 'parar'], [x - 0.3, y + 1.0, 'agachar'], [x + 1.6, y - 0.1, 'tablet']][i]; no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], TORRE)); }
    } else if (id === 'ligar') {
      const B = s.bobinaP || bobinaEm(1);
      if (k < 0.25 && i < 2) {   // dois empurram a bobina rolando
        const ux = Math.cos(B.dir), uy = Math.sin(B.dir), lado = i ? 0.3 : -0.3;
        no(B.x - ux * 0.6 - uy * lado, B.y - uy * 0.6 + ux * lado, 'andar', B.dir); rr.mov = { passo: B.dist, v: 0.8 };
      } else if (i === 2) no(QUADRO[0] + 0.5, QUADRO[1] - 0.2, k > 0.2 && k < 0.3 ? 'chave' : 'tablet', Math.PI);
      else if (i === 3) no(VALV[0] - 0.05, VALV[1] - 0.42, k > 0.58 && k < 0.72 ? 'chave' : 'tablet', Math.PI / 2);
      else if (k >= 0.84) no(-0.1 + (i % 2) * 0.6, -0.9 - (i % 3) * 0.3, 'festa', Math.PI / 2);
      else if (i === 4) no(0.4, -0.6, 'tablet', Math.PI * 0.7);
      else no(-2.0 + i * 0.4, 0.5, 'parar', 0);
    } else {   // voo e convite: em cima da base, comemorando
      no(-0.3 + (i % 3) * 0.55, -0.75 - Math.floor(i / 3) * 0.5, 'festa', Math.PI / 2);
    }
    return rr;
  }

  function pessoas(t, s) {
    const { e, k } = etapaEm(t), idx = OB.etapas.indexOf(e);
    OB.colonos.forEach((c, i) => {
      const sem = i * 1.7, cor = TRAJES[i % TRAJES.length];
      let a = alvo(e.id, k, i, t, s);
      const seg = segDe(e.id, k), bordas = FASES[e.id] || [];
      const kIni = seg ? bordas[seg - 1] : 0, tIni = e.ini + kIni * (e.fim - e.ini);
      let antes = null;
      if (seg) antes = alvo(e.id, kIni - 1e-4, i, tIni, s);
      else if (idx > 0) antes = alvo(OB.etapas[idx - 1].id, 0.9999, i, tIni, s);
      if (antes) {
        const d = Math.hypot(a.x - antes.x, a.y - antes.y), dur = clamp(d / 0.8, 0.8, 3.4), q = (t - tIni) / dur;
        if (d > 0.12 && q < 1) {
          const e2 = suave3(q), dir = Math.atan2(a.y - antes.y, a.x - antes.x);
          const olhar = q < 0.15 ? lerpAng(antes.o, dir, q / 0.15) : q > 0.85 ? lerpAng(dir, a.o, (q - 0.85) / 0.15) : dir;
          a = { ...a, x: lerp(antes.x, a.x, e2), y: lerp(antes.y, a.y, e2), a: a.a === 'carregar' ? 'carregar' : 'andar', o: olhar, mov: { passo: d * e2, v: velDe(q) } };
        }
      }
      if (a.a === 'soldar' && !(a.mov && a.mov.v > 0.05) && Math.floor(t * 4 + i) % 5) {
        const hx = a.x + Math.cos(a.o) * 0.42, hy = a.y + Math.sin(a.o) * 0.42;
        FX.push({ tipo: 'faisca', p: [hx, hy, zc(hx, hy) + 0.5], t, semente: i + 11 });
      }
      ULTIMA_CAIXA = null;
      const cabeca = pessoa(a.x, a.y, zc(a.x, a.y), cor, a.o, a.a, t, sem, a.mov);
      if (a.a === 'carregar' && ULTIMA_CAIXA && e.id === 'tubos') viga(soma(ULTIMA_CAIXA, [-0.32, 0, 0.05]), soma(ULTIMA_CAIXA, [0.32, 0, 0.05]), 0.05, '#c87a3e', { topo: '#f0a868' });
      TAGS.push({ p: cabeca, nome: c.nome, cor });
      FOCO.pessoas[i] = soma(cabeca, [0, 0, -0.6]);
    });
  }

  // ---------------------------------------------------------------- câmera
  const PLANOS_O = {
    abertura: { tz: SZ + 0.9, zoom: 30, pitch: 0.42 },
    rolo: { tz: 0.8, zoom: 27, pitch: 0.55 },
    impressora: { tz: SZ + 0.3, zoom: 34, pitch: 0.5 },
    cilindros: { tx: 1.4, ty: -0.2, tz: SZ + 0.45, zoom: 38, pitch: 0.4 },
    ceramica: { tx: TENDA[0], ty: TENDA[1], tz: SZ + 0.35, zoom: 54, pitch: 0.42 },
    tubos: { tx: 0.3, ty: 0.1, tz: SZ + 0.2, zoom: 40, pitch: 0.55 },
    filtro: { tx: TORRE[0] + 0.3, ty: TORRE[1] + 0.2, tz: SZ + 0.7, zoom: 50, pitch: 0.5 },
    ligar: { tx: -0.2, ty: 0.4, tz: SZ + 0.3, zoom: 34, pitch: 0.46 },
    voo: { tz: SZ + 0.8, zoom: 28, pitch: 0.38 },
    convite: { tz: SZ + 0.8, zoom: 28, pitch: 0.42 },
  };
  const CLOSES_O = {
    rolo: { alvo: 'trator', zoom: 56, de: 0.3, ate: 0.5, pitch: 0.3 },
    impressora: { alvo: 'trator', zoom: 62, de: 0.4, ate: 0.6, pitch: 0.3 },
    cilindros: { alvo: 'trator', zoom: 52, de: 0.47, ate: 0.62, pitch: 0.28 },
    ceramica: { alvo: 'trator', zoom: 78, de: 0.24, ate: 0.44, pitch: 0.36 },
    tubos: { alvo: 'trator', zoom: 80, de: 0.62, ate: 0.8, pitch: 0.36 },
    filtro: { alvo: 'trator', zoom: 58, de: 0.68, ate: 0.86, pitch: 0.55 },
    ligar: { alvo: 'trator', zoom: 66, de: 0.58, ate: 0.72, pitch: 0.3 },
  };
  function planoDeO(id, s, k) {
    const p = { tx: 0, ty: 0, ...(PLANOS_O[id] || PLANOS_O.voo) };
    if (id === 'rolo' && s.roloG) { p.tx = s.roloG.x * 0.45; p.ty = s.roloG.y * 0.45; }
    if (id === 'impressora' && s.porticoK > 0) p.tx = s.gx * 0.4;
    if (id === 'cilindros' && s.tqFoco) { p.tx = lerp(1.0, s.tqFoco[0], 0.6); p.ty = s.tqFoco[1] * 0.75; }
    if (id === 'ligar' && s.bobina >= 0 && s.bobina < 1 && s.bobinaP) { p.tx = lerp(p.tx, s.bobinaP.x, 0.5); p.ty = lerp(p.ty, s.bobinaP.y, 0.5); p.zoom = 28; }
    return p;
  }

  // ---------------------------------------------------------------- painel: o que acontece dentro da cerâmica
  const PX0 = W - 420, PY0 = 430, PW = 370, PH = 470;
  function molecula(x, y, tipo, al) {   // CO2 = O C O; CO = C O; O2 = O O
    ctx.globalAlpha = al;
    const bola = (bx, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(bx - 11), Math.round(y - 11), 22, 22); ctx.fillStyle = '#ffffff55'; ctx.fillRect(Math.round(bx - 7), Math.round(y - 8), 7, 6); };
    if (tipo === 'co2') { bola(x - 24, '#ff4d4d'); bola(x, '#4a4466'); bola(x + 24, '#ff4d4d'); }
    else if (tipo === 'co') { bola(x - 12, '#4a4466'); bola(x + 12, '#ff4d4d'); }
    else { bola(x - 12, '#8fe6ff'); bola(x + 12, '#8fe6ff'); }
    ctx.globalAlpha = 1;
  }
  function painelCeramica(t, alfa) {
    if (alfa <= 0) return;
    ctx.save(); ctx.globalAlpha = alfa;
    caixa(PX0 - 12, PY0 - 70, PW + 24, PH + 90, 0.92, COR.ouro);
    texto('DENTRO DA CERÂMICA', PX0 + PW / 2, PY0 - 36, 20, '#ffffff', { contorno: false });
    const xm = PX0 + PW / 2;
    ctx.fillStyle = '#ffb05a'; ctx.fillRect(xm - 16, PY0 + 10, 32, PH - 40);   // a placa quente, de pé
    ctx.fillStyle = '#ffd080'; for (let y = PY0 + 20; y < PY0 + PH - 40; y += 28) ctx.fillRect(xm - 10, y, 6, 12);
    texto('800 °C', xm, PY0 + PH - 6, 20, '#ffd080', { contorno: true });
    texto('AR DE MARTE', PX0 + 80, PY0 + 24, 14, '#ffffff', { contorno: true });
    texto('OXIGÊNIO', PX0 + PW - 76, PY0 + 24, 14, '#8fe6ff', { contorno: true });
    const a0 = ctx.globalAlpha;
    for (let n = 0; n < 3; n++) {   // cada CO2 chega, larga um O na placa e sai como CO; do outro lado, O + O = O2
      const q = (t * 0.32 + n / 3) % 1, y = PY0 + 90 + n * 120;
      if (q < 0.45) molecula(lerp(PX0 + 40, xm - 52, q / 0.45), y, 'co2', a0);
      else {
        const w = (q - 0.45) / 0.55;
        molecula(lerp(xm - 52, PX0 + 50, w), y + w * 30, 'co', a0 * (1 - w * 0.6));
        ctx.globalAlpha = a0; ctx.fillStyle = '#ff4d4d'; ctx.fillRect(Math.round(lerp(xm - 28, xm + 30, clamp(w * 2))) - 9, y - 9, 18, 18);
        if (w > 0.5) molecula(lerp(xm + 52, PX0 + PW - 50, (w - 0.5) * 2), y - 20, 'o2', a0);
      }
    }
    ctx.globalAlpha = a0;
    texto('CO2', PX0 + 60, PY0 + PH - 6, 18, '#ff8a8a', { contorno: true });
    texto('O2', PX0 + PW - 50, PY0 + PH - 6, 18, '#8fe6ff', { contorno: true });
    ctx.restore();
  }
  function sobreCena(t) {
    const { e, k } = etapaEm(t), entra = (a, b) => clamp((k - a) / 0.05) * (1 - clamp((k - b) / 0.05));
    if (e.id === 'ceramica') painelCeramica(t, entra(0.5, 0.95));
  }

  function hudExtra(t, e, k) {
    const s = estado(t), y = 400;
    if (e.id === 'rolo' && k > 0.08) {
      const g = s.roloG, pct = Math.round(clamp(s.rolo == null ? 1 : s.rolo) * 100);
      caixa(240, y, W - 480, 120, 0.9, pct >= 100 ? COR.ok : COR.ouro);
      texto(g ? `FAIXA ${g.faixa + 1}/4 · PASSADA ${g.passada}/2` : 'CHÃO FIRME', W / 2, y + 40, 24, '#ffffff', { contorno: false });
      ret(300, y + 78, W - 600, 20, COR.borda);
      ret(300, y + 78, (W - 600) * pct / 100, 20, COR.ok);
    }
    if (e.id === 'impressora' && k > 0.18 && k < 0.98) {
      const n = Math.min(NL, Math.floor(s.camadas) + 1), ok = k >= 0.92;
      caixa(240, y, W - 480, 120, 0.9, ok ? COR.ok : '#e8d24a');
      texto(ok ? 'BASE PRONTA' : `CAMADA ${n}/${NL}`, W / 2, y + 38, 30, '#ffffff', { contorno: false });
      texto(ok ? 'DURA COMO PEDRA' : 'ENXOFRE A 140 °C', W / 2, y + 84, 24, ok ? '#e8fff0' : '#ffe0a0', { contorno: false });
    }
    if (e.id === 'cilindros' && k > 0.04) {
      const prontos = s.tanques.filter((q) => q >= 0.9).length;
      caixa(240, y, W - 480, 110, 0.9, prontos >= 3 ? COR.ok : COR.agua);
      texto(`TANQUES DE PÉ ${prontos}/3`, W / 2, y + 55, 30, '#ffffff', { contorno: false });
    }
    if (e.id === 'tubos' && k > 0.44) {
      caixa(170, y, W - 340, 120, 0.9, s.borbulha ? COR.alerta : COR.agua);
      texto('TESTE DA ESPUMA', W / 2, y + 38, 28, '#ffffff', { contorno: false });
      const msg = k < 0.6 ? 'PROCURANDO BOLHAS...' : s.borbulha ? (s.apertando ? 'APERTANDO A JUNTA' : 'BORBULHOU: VAZAMENTO!') : 'NENHUMA BOLHA: OK';
      texto(msg, W / 2, y + 84, 22, s.borbulha ? '#ffe0e0' : k >= 0.8 ? '#e8fff0' : COR.areia, { contorno: false });
    }
    if (e.id === 'filtro' && k > 0.64) {
      const pct = Math.round(lerp(0, 99, clamp((k - 0.66) / 0.25)));
      caixa(240, y, W - 480, 120, 0.9, COR.agua);
      texto('POEIRA BARRADA', W / 2, y + 38, 28, '#ffffff', { contorno: false });
      texto(`${pct}%`, W / 2, y + 84, 32, pct >= 99 ? COR.ok : COR.ouro, { contorno: false });
    }
    if (e.id === 'ligar' && k > 0.28) {
      caixa(140, y, W - 280, 200, 0.9, s.o2 > 0 ? COR.ok : '#e2603b');
      texto(`CERÂMICA ${s.temp} °C`, W / 2, y + 45, 30, '#ffffff', { contorno: false });
      texto('OXIGÊNIO', 200, y + 110, 24, '#ffffff', { alinhar: 'left', contorno: false });
      texto(`${Math.round(s.o2 * 100)}%`, W - 200, y + 110, 24, s.o2 >= 1 ? COR.ok : COR.areia, { alinhar: 'right', contorno: false });
      ret(200, y + 140, W - 400, 22, COR.borda);
      ret(200, y + 140, (W - 400) * s.o2, 22, '#8fe6ff');
    }
    if (e.id === 'ligar' && k > 0.84 && Math.floor(t * 3) % 4 !== 0) texto('AR PARA RESPIRAR!', W / 2, y + 270, 46, '#8fe6ff');
    if (e.id === 'cilindros' && s.tanques.some((q) => q > 0.42 && q < 0.88) && Math.floor(t * 3) % 4 !== 0) texto('BOLSA DE AR ENCHENDO', W / 2, y + 160, 30, COR.ouro);
  }

  OBRAS.oxigenio = {
    estado, montar, planoDe: planoDeO, closes: CLOSES_O,
    pesos: { rolo: 0.1, impressora: 0.17, cilindros: 0.14, ceramica: 0.19, tubos: 0.12, filtro: 0.1, ligar: 0.18 },
    abertura: [['UM GERADOR', 70], ['DE OXIGÊNIO', 70], ['EM MARTE?', 70]],
    hudExtra, sobreCena,
  };
})();
