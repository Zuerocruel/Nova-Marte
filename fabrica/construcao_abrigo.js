// Operação Marte Zero · "Como se constrói um ABRIGO ANTIRRADIAÇÃO em Marte?" — cena da obra para o construcao.js.
// Usa só as primitivas do motor de lá (faces, caixas, vigas, colonos, FX) e se registra em OBRAS.abrigo.
// Animações todas próprias deste vídeo (as máquinas podem repetir em outros vídeos; as cenas não).
//
// Etapas (obra contada nos eps. 16 e 17, colonia.json → abrigo):
//   1 demarcação (Vega e Lia fincam 8 estacas e esticam a fita) e o robô raspador em ESPIRAL, que arranca a poeira
//     fofa até a rocha escura; a caçamba enche e é basculada num monte (o regolito das paredes sai daí)
//   2 laje em FAVO DE MEL: três robôs-aranha imprimem hexágono por hexágono (mangueiras até o misturador);
//     depois enchem cada célula com regolito e passam a camada de acabamento
//   3 paredes de SACOS: lança giratória no centro enche e solta um saco a cada passo (fiadas desencontradas);
//     colonos socam, um passa o arame farpado na frente da lança; no fim a lança põe o portal e se recolhe
//   4 CÚPULA: soprador enche o balão-fôrma; a esteira dá a volta e cobre o balão de regolito, faixa por faixa;
//     a casca endurece; em raio-x o balão murcha e sai pela porta
//   5 entrada em ZIGUE-ZAGUE: corrente humana passa os sacos grandes de mão em mão; raios em linha reta batem nas
//     paredes; a Vega entra fazendo as curvas
//   6 DOSÍMETRO: lá fora apita; a Dra. Lia faz as curvas e lá dentro é silêncio
//   7 SIMULADO: sirene, céu vermelho, cronômetro, todo mundo corre pelo zigue-zague e entra em menos de um minuto
//
// Regras herdadas (pedido do dono): nada aparece ou some do nada (máquinas e pilhas já estão no canteiro desde o
// primeiro quadro e voltam para a vaga), colonos andam com passo de verdade e contornam o abrigo.
(function () {
  const TAU = Math.PI * 2;
  // ---------------------------------------------------------------- medidas
  const Z0 = 0.34;                                                // rocha firme (fundo do corte)
  const RS0 = 2.75, WS = 0.85, NT = 3, THM = NT * TAU, RSMIN = RS0 - WS * NT;   // espiral do raspador
  const RCORTE = RS0 + WS / 2;                                    // borda do corte
  const RD = 3.45;                                                // raio das estacas
  const HW = 0.14, ZS = Z0 + HW, ZF = ZS + 0.025;                 // paredes do favo e piso acabado
  const HX = 0.24, RL = 1.8;                                      // hexágono (raio) e raio da laje
  const COR_R = [-0.56, -3.28, 1.36, -1.45];                      // a laje já prevê a entrada (retângulo)
  const RI = 1.22, RO = 1.68, RM = (RI + RO) / 2;                 // parede de sacos: 1 "metro"
  const HS = 0.16, NF = 7, ZW = ZF + NF * HS;                     // fiadas
  const PHD = -Math.PI / 2, GAP = 0.3;                            // porta (virada para -y)
  const NSF = 19, PASSO = (TAU - 2 * GAP) / NSF;                  // sacos por fiada
  const HB = 1.0, HO = HB + 0.46;                                 // altura do balão e da casca
  const ZBR = ZF + 2.05;                                          // altura da lança giratória
  const MONTE = [3.95, 1.55], BOMBA = [3.65, 0.3];
  const MIX = [-4.55, 1.3];
  const BOT_PARK = [[-3.7, 0.45], [-3.7, 1.3], [-3.7, 2.15]];
  const LANCA_PARK = [-4.3, -2.35];
  const CARRO_PARK = [-1.25, -4.85], RCAR = 2.95;
  const SOPRO_PARK = [-2.65, -4.65], SOPRO_POS = [0.05, -2.2];
  const PILHA = [3.45, -4.6];                                    // sacos grandes da entrada (no palete)
  const CAIXOTE = [-2.2, -3.95];                                 // onde o balão é guardado
  const RASP_PARK = [4.6, -2.35], RASP_FIM = [4.8, -0.85];
  const COLINA = [0.35, 4.65];
  const CORR = [[0, -1.45], [0, -2.3], [0.8, -2.3], [0.8, -3.2]];   // eixo do zigue-zague (porta → saída)
  const SAIDA = [0.8, -3.75];
  const PAREDES = [   // retângulos [x0, y0, x1, y1] + lado livre (onde fica quem assenta)
    { r: [-0.49, -2.55, -0.25, -1.68], lado: [-1, 0], eixo: 'y' },
    { r: [0.25, -2.05, 1.29, -1.68], lado: [0, -1], eixo: 'x' },
    { r: [-0.49, -2.79, 0.55, -2.55], lado: [0, -1], eixo: 'x' },
    { r: [0.31, -3.2, 0.55, -2.79], lado: [-1, 0], eixo: 'y' },
    { r: [1.05, -3.2, 1.29, -2.05], lado: [1, 0], eixo: 'y' },
  ];
  const HZ = 0.32, NCZ = 4, ZTETO = ZF + HZ * NCZ;                // sacos grandes e teto da entrada
  const TETOS = [[-0.49, -2.79, 0.55, -1.68], [0.55, -2.79, 1.29, -1.68], [0.31, -3.2, 1.29, -2.79]];
  const E = (id) => OB.etapas.find((e) => e.id === id);
  const lerp3 = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
  const dist2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const angN = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const angLerp = (a, b, k) => a + angN(b - a) * clamp(k);
  const bump = (k, a, b, w = 0.06) => suave3((k - a) / w) * (1 - suave3((k - b) / w));
  let S = null;

  // ---------------------------------------------------------------- caminhos (posição + direção por distância)
  function trilha(pts) {
    const seg = [];
    let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = dist2(pts[i], pts[i + 1]); if (l < 1e-6) continue; seg.push({ a: pts[i], b: pts[i + 1], l, d0: tot }); tot += l; }
    if (!seg.length) seg.push({ a: pts[0], b: pts[0], l: 0, d0: 0 });
    const ang = (s) => Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    return {
      L: tot,
      em(d) {
        d = clamp(d, 0, tot);
        let i = seg.findIndex((s) => d <= s.d0 + s.l);
        if (i < 0) i = seg.length - 1;
        const s = seg[i], f = s.l ? (d - s.d0) / s.l : 0, R = 0.3;
        let dir = ang(s);
        if (i > 0 && d - s.d0 < R) dir = angLerp(ang(seg[i - 1]), dir, 0.5 + 0.5 * (d - s.d0) / R);
        if (i < seg.length - 1 && s.d0 + s.l - d < R) dir = angLerp(dir, ang(seg[i + 1]), 0.5 - 0.5 * (s.d0 + s.l - d) / R);
        return { x: lerp(s.a[0], s.b[0], f), y: lerp(s.a[1], s.b[1], f), dir };
      },
    };
  }
  // rota de um ponto a outro contornando o abrigo (círculo) e entrando/saindo pelo zigue-zague
  const dentroAbr = (p) => Math.hypot(p[0], p[1]) < RI + 0.05;
  // obstáculo convexo para as rotas: círculo um pouco maior que a parede (+ a caixa do corredor)
  function cascoConvexo(pts) {
    const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...P].reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));   // anti-horário
  }
  const circ = (R) => Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * R, Math.sin((i / 16) * TAU) * R]);
  const CASCO = cascoConvexo(circ(RO + 0.28));
  const CASCO_C = cascoConvexo([...circ(RO + 0.28), [-0.78, -3.48], [1.58, -3.48], [-0.78, -1.5], [1.58, -1.5]]);
  function cruzaSeg(p, q, a, b) {
    const d = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    const d1 = d(p, q, a), d2 = d(p, q, b), d3 = d(a, b, p), d4 = d(a, b, q);
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }
  function dentroCasco(H, p) {
    for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-9) return false; }
    return true;
  }
  function contorno(H, a, b) {   // vértices do casco para ir de a até b sem atravessar (vazio se o caminho é livre)
    const n = H.length, hits = [];
    for (let i = 0; i < n; i++) if (cruzaSeg(a, b, H[i], H[(i + 1) % n])) hits.push(i);
    if (hits.length < 2 || dentroCasco(H, a) || dentroCasco(H, b)) return [];
    // vértice visível mais perto de a (entrada) e de b (saída); depois o lado mais curto do casco
    const vis = (p) => H.map((v, i) => i).filter((i) => !H.some((_, j) => j !== i && (j + 1) % n !== i && cruzaSeg(p, H[i], H[j], H[(j + 1) % n])));
    const mais = (p, l) => l.reduce((m, i) => (dist2(p, H[i]) < dist2(p, H[m]) ? i : m), l[0]);
    const va = vis(a), vb = vis(b);
    if (!va.length || !vb.length) return [];
    let melhor = null;
    for (const ia of va) for (const ib of vb) for (const dir of [1, -1]) {
      const l = [ia]; let i = ia, guard = 0;
      while (i !== ib && guard++ < n) { i = (i + dir + n) % n; l.push(i); }
      const pts = l.map((j) => H[j]), L = dist2(a, pts[0]) + comprimentoPts(pts) + dist2(pts[pts.length - 1], b);
      if (!melhor || L < melhor.L) melhor = { L, pts };
    }
    return melhor ? melhor.pts : [];
  }
  const comprimentoPts = (pts) => pts.reduce((a, p, i) => (i ? a + dist2(pts[i - 1], p) : 0), 0);
  function rota(a, b, s) {
    const pts = [a];
    const temParede = s && (s.paredeAlta || s.sacosU > 0 || s.sacosFim);
    const temCorr = s && s.corredor;
    if (!temParede) { pts.push(b); return pts; }
    const porta = temCorr ? [[0, -1.3], ...CORR.slice(1), SAIDA] : [[0, -1.3], [0, -2.3]];
    let atual = a;
    if (dentroAbr(a)) { for (const p of porta) pts.push(p); atual = pts[pts.length - 1]; }
    const fim = dentroAbr(b) ? porta[porta.length - 1] : b;
    // contorna o abrigo (e o corredor da entrada, se já existe) pelo lado mais curto
    const H = temCorr ? CASCO_C : CASCO;
    for (const p of contorno(H, atual, fim)) pts.push(p);
    pts.push(fim);
    if (dentroAbr(b)) { for (const p of [...porta].reverse().slice(1)) pts.push(p); pts.push(b); }
    return pts;
  }
  const comprimento = (pts) => pts.reduce((a, p, i) => (i ? a + dist2(pts[i - 1], p) : 0), 0);

  // ---------------------------------------------------------------- 1. raspador em espiral e o terreno
  const colina = (x, y) => 1.55 * Math.exp(-(((x - COLINA[0]) ** 2) / (2 * 1.5 * 1.5) + ((y - COLINA[1]) ** 2) / (2 * 1.05 * 1.05)));
  const hPo = (x, y) => 0.7 + 0.1 * Math.sin(x * 1.3 + y * 0.7) + 0.08 * Math.cos(y * 1.1 - x * 0.45) + 0.04 * (hash(Math.round(x * 3), Math.round(y * 3), 5) - 0.5) - 0.01 * (x * x + y * y) + colina(x, y);
  const hRocha = (x, y) => Z0 + 0.012 * (hash(Math.round(x * 4), Math.round(y * 4), 8) - 0.5);
  const borda = (r) => 1 - suave3((r - (RCORTE - 0.08)) / 0.32);
  function raspadoEm(x, y, th, fim) {   // 0..1: quanto a lâmina já tirou deste ponto
    const r = Math.hypot(x, y);
    if (r > RCORTE + 0.3) return 0;
    if (fim) return borda(r);
    if (th <= 0) return 0;
    const phi = ((Math.atan2(y, x) % TAU) + TAU) % TAU;
    let m = Math.round((RS0 - r) / WS - phi / TAU);
    if (m < 0) m = 0;
    let thp = TAU * m + phi;
    if (r < RSMIN + WS * 0.5) thp = Math.min(thp, THM - 0.3);   // o miolo sai na última volta
    if (thp > THM) thp = THM - 0.3;
    return suave3((th - thp) / 0.45) * borda(r);
  }
  const raspado = (x, y) => (S ? raspadoEm(x, y, S.th, S.raspFim) : 0);
  const chao = (x, y) => lerp(hPo(x, y), hRocha(x, y), raspado(x, y));
  const naLaje = (x, y) => Math.hypot(x, y) < RL || (x > COR_R[0] && x < COR_R[2] && y > COR_R[1] && y < COR_R[3]);
  function zc(x, y) {   // onde o pé pisa
    const z = chao(x, y);
    if (S && S.pisoK >= 1 && naLaje(x, y)) return ZF;
    if (S && S.favoAlgum && naLaje(x, y)) return Math.max(z, ZS);
    return z;
  }

  function chaoG(t) {
    const st = 12 / 34;
    for (let x = -T; x < T - 1e-6; x += st) for (let y = -T; y < T - 1e-6; y += st) {
      const a = [x, y, chao(x, y)], b = [x + st, y, chao(x + st, y)], c = [x + st, y + st, chao(x + st, y + st)], d = [x, y + st, chao(x, y + st)];
      const cx = x + st / 2, cy = y + st / 2, v = hash(Math.floor(cx * 2), Math.floor(cy * 2), 2), rk = raspado(cx, cy);
      const zm = (a[2] + b[2] + c[2] + d[2]) / 4, inclin = Math.max(Math.abs(a[2] - c[2]), Math.abs(b[2] - d[2]));
      let cor;
      if (rk > 0.85) cor = v < 0.33 ? '#6e5a55' : v < 0.66 ? '#645048' : '#77625a';   // rocha escura (basalto)
      else if (rk > 0.12) cor = inclin > 0.12 ? '#8f4a2d' : '#a5583a';                 // o barranco do corte
      else if (zm > 1.25) cor = v < 0.5 ? '#c97448' : '#d27c50';                         // a colina
      else cor = v < 0.33 ? '#c4643c' : v < 0.66 ? '#bb5a35' : '#cc6d43';               // poeira fofa
      face([a, b, c], cor, { fundo: true }); face([a, c, d], cor, { fundo: true });
    }
    // rachaduras na rocha exposta (desenhadas rente ao chão)
    SOBRE = true;
    for (let i = 0; i < 26; i++) {
      const ang = hash(i, 1, 13) * TAU, rr = 0.4 + hash(i, 2, 13) * 2.4, x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
      if (raspado(x, y) < 0.95 || (S && S.pisoK > 0 && naLaje(x, y))) continue;
      const g = hash(i, 3, 13) * TAU, l = 0.18 + hash(i, 4, 13) * 0.3;
      const p1 = [x + Math.cos(g) * l, y + Math.sin(g) * l], p2 = [p1[0] + Math.cos(g + 0.7) * l * 0.6, p1[1] + Math.sin(g + 0.7) * l * 0.6];
      linha3([x, y, chao(x, y) + 0.004], [p1[0], p1[1], chao(p1[0], p1[1]) + 0.004], '#4a3a35', 1, false);
      linha3([p1[0], p1[1], chao(p1[0], p1[1]) + 0.004], [p2[0], p2[1], chao(p2[0], p2[1]) + 0.004], '#4a3a35', 1, false);
    }
    SOBRE = false;
    // paredes do diorama: camadas de rocha
    const camadas = [[0, -0.5, '#a24c30'], [-0.5, -1.4, '#7e3a26'], [-1.4, -2.6, '#5e2c1b']];
    const ladoD = (p, q) => {
      face([[p[0], p[1], camadas[0][1]], [q[0], q[1], camadas[0][1]], [q[0], q[1], chao(q[0], q[1])], [p[0], p[1], chao(p[0], p[1])]], camadas[0][2], { fundo: true });
      for (const [z0, z1, cor] of camadas.slice(1)) face([[p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0]], cor, { fundo: true });
    };
    for (let i = -T; i < T - 1e-6; i += st) {
      ladoD([i + st, T], [i, T]); ladoD([i, -T], [i + st, -T]);
      ladoD([T, i], [T, i + st]); ladoD([-T, i + st], [-T, i]);
    }
    for (let i = 0; i < 18; i++) {   // pedras soltas (fora do corte e do canteiro)
      const x = -T + 0.6 + hash(i, 1, 9) * (2 * T - 1.2), y = -T + 0.6 + hash(i, 2, 9) * (2 * T - 1.2);
      if (Math.hypot(x, y) < 4.2 || dist2([x, y], MONTE) < 1.3 || dist2([x, y], PILHA) < 1 || dist2([x, y], MIX) < 1.6 || dist2([x, y], LANCA_PARK) < 1) continue;
      const s = 0.12 + hash(i, 3, 9) * 0.24, z = chao(x, y);
      obox([x, y, z + s * 0.55], [s, s * 0.35, 0], [-s * 0.3, s * 0.8, 0], [0, 0, s * 0.65], '#8f4129', { topo: '#a85a3a' });
    }
    // farolzinho no alto da colina (a colônia fica do outro lado)
    const [hx, hy] = [COLINA[0] - 0.2, COLINA[1] - 0.1], hz = chao(hx, hy);
    viga([hx, hy, hz], [hx, hy, hz + 0.75], 0.05, '#6b6f86');
    caixa3(hx - 0.06, hy - 0.06, hz + 0.75, hx + 0.06, hy + 0.06, hz + 0.85, '#3fd0c9', { emis: true });
    if (Math.floor(t * 1.2) % 2) FX.push({ tipo: 'brilho', p: [hx, hy, hz + 0.8], cor: '#3fd0c9', r: 1.8 });
  }

  // estacas com bandeirinha e a fita zebrada
  const ESTACAS = Array.from({ length: 8 }, (_, j) => { const a = PHD + (j * TAU) / 8; return [Math.cos(a) * RD, Math.sin(a) * RD]; });
  function estacas(alt, fita) {
    ESTACAS.forEach(([x, y], j) => {
      const h = alt[j];
      if (h <= 0) return;
      const z = chao(x, y), zt = z + 0.42 * h;
      viga([x, y, z - 0.05], [x, y, zt], 0.035, '#eef0f8');
      if (h > 0.6) face([[x, y, zt], [x, y, zt - 0.1], [x + 0.16, y + 0.03, zt - 0.05]], j % 2 ? '#ff8a3d' : '#ffc83d', { duplo: true, n: [0, -1, 0] });
    });
    for (let j = 0; j < 8; j++) {
      const k2 = (j + 1) % 8, f = Math.min(fita[j], alt[j], alt[k2]);
      if (f <= 0) continue;
      const [x0, y0] = ESTACAS[j], [x1, y1] = ESTACAS[k2], n = 6;
      for (let i = 0; i < n; i++) {
        const q0 = i / n, q1 = Math.min(f, (i + 1) / n);
        if (q1 <= q0) break;
        const pa = [lerp(x0, x1, q0), lerp(y0, y1, q0)], pb = [lerp(x0, x1, q1), lerp(y0, y1, q1)];
        const za = chao(x0, y0) * (1 - q0) + chao(x1, y1) * q0 + 0.3 - Math.sin(q0 * Math.PI) * 0.06;
        const zb = chao(x0, y0) * (1 - q1) + chao(x1, y1) * q1 + 0.3 - Math.sin(q1 * Math.PI) * 0.06;
        linha3([pa[0], pa[1], za], [pb[0], pb[1], zb], i % 2 ? '#ffffff' : '#ff8a3d', 2, false);
      }
    }
  }

  // trajeto do raspador: chega da vaga, espiral de 3 voltas, vai até o monte, gira, bascula e volta para a vaga
  const RASP_IDA = trilha([RASP_PARK, [RS0 + 0.35, -1.25], [RS0, 0]]);
  const RASP_MONTE = trilha([[RSMIN, 0], [1.2, 0.35], [2.35, 0.85]]);
  const RASP_VOLTA = trilha([[2.35, 0.85], [2.9, -0.9], RASP_FIM]);
  function raspPose(th) {   // na espiral
    const r = RS0 - (WS * th) / TAU;
    return { x: Math.cos(th) * r, y: Math.sin(th) * r, dir: th + Math.PI / 2 + Math.atan2(WS / TAU, r) };
  }
  function raspador(g, t, carga, tomba, trabalha) {
    const z = Math.min(chao(g.x, g.y), hPo(g.x, g.y));
    const { u, v, at } = local([g.x, g.y, z], g.dir), anda = g.anda || 0;
    // duas esteiras largas
    for (const b of [-0.38, 0.38]) esteira({ u, v, at }, -0.05, b, 0.95, 0.2, anda, '#2a2140');
    // chassi e lâmina inclinada com dentes na frente
    obox(at(-0.05, 0, 0.3), mul(u, 0.5), mul(v, 0.3), [0, 0, 0.09], '#eef0f8', { topo: '#c9ced9' });
    for (const b of [-0.29, 0.29]) obox(at(0.02, b, 0.31), mul(u, 0.46), mul(v, 0.012), [0, 0, 0.05], '#00b8a9', { emis: false });
    const L0 = at(0.6, -0.52, 0.02), L1 = at(0.6, 0.52, 0.02), L2 = at(0.42, 0.52, 0.28), L3 = at(0.42, -0.52, 0.28);
    face([L0, L1, L2, L3], '#ffc83d', { n: norma(soma(u, [0, 0, 0.6])), duplo: true, cor2: '#e0a920' });
    for (let i = 0; i < 7; i++) { const b = -0.45 + i * 0.15; obox(at(0.64, b, 0.03), mul(u, 0.04), mul(v, 0.025), [0, 0, 0.025], '#9aa0b5'); }
    // elevador de corrente: leva a poeira da lâmina até a caçamba (caixinhas subindo)
    const E0 = at(0.45, 0, 0.12), E1 = at(-0.08, 0, 0.78);
    viga(E0, E1, 0.2, '#6b6f86', { topo: '#9aa0b5' });
    if (trabalha) for (let i = 0; i < 5; i++) {
      const q = (t * 1.8 + i / 5) % 1, p = lerp3(E0, E1, q);
      caixa3(p[0] - 0.035, p[1] - 0.035, p[2] + 0.1, p[0] + 0.035, p[1] + 0.035, p[2] + 0.16, '#c4643c');
    }
    // caçamba atrás (bascula para trás no monte): dobradiça na borda de trás
    const H = at(-0.55, 0, 0.42), ang = tomba * 1.0;
    const cu = soma(mul(u, Math.cos(ang)), [0, 0, Math.sin(ang)]), cz = soma(mul(u, -Math.sin(ang)), [0, 0, Math.cos(ang)]);
    const C = (a, b, c) => soma(soma(soma(H, mul(cu, a)), mul(v, b)), mul(cz, c));
    const cx0 = 0.04, cx1 = 0.82, ch = 0.36, cw = 0.34;
    face([C(cx0, -cw, 0), C(cx1, -cw, 0), C(cx1, -cw, ch), C(cx0, -cw, ch)], '#ff8a3d', { n: mul(v, -1) });
    face([C(cx1, cw, 0), C(cx0, cw, 0), C(cx0, cw, ch), C(cx1, cw, ch)], '#ff8a3d', { n: v });
    face([C(cx1, -cw, 0), C(cx1, cw, 0), C(cx1, cw, ch), C(cx1, -cw, ch)], '#e2603b', { n: cu });
    face([C(cx0, cw, 0), C(cx0, -cw, 0), C(cx0, -cw, ch * 0.7), C(cx0, cw, ch * 0.7)], '#e2603b', { n: mul(cu, -1), duplo: true });
    face([C(cx0, -cw, 0), C(cx0, cw, 0), C(cx1, cw, 0), C(cx1, -cw, 0)], '#c95a30', { n: mul(cz, -1), duplo: true });
    if (carga > 0.02) {   // poeira dentro da caçamba (sobe com a carga; escorre quando bascula)
      const hc = ch * 0.92 * carga;
      face([C(cx0 + 0.02, -cw + 0.02, hc), C(cx1 - 0.02, -cw + 0.02, hc), C(cx1 - 0.02, cw - 0.02, hc + 0.04), C(cx0 + 0.02, cw - 0.02, hc)], '#c4643c', { n: cz, duplo: true });
    }
    // mastro com lidar girando e as luzes
    const M = at(0.2, 0.2, 0.39);
    viga(M, soma(M, [0, 0, 0.42]), 0.04, '#4a4466');
    prisma(M[0], M[1], M[2] + 0.42, M[2] + 0.5, 0.07, 0.07, 8, '#2a2140', { topo: '#3fd0c9' });
    const la = t * 7;
    FX.push({ tipo: 'brilho', p: soma(M, [Math.cos(la) * 0.08, Math.sin(la) * 0.08, 0.47]), cor: '#3fd0c9', r: 1.4 });
    giroflex(at(-0.1, -0.2, 0.39), t, '#ff8a3d');
    for (const b of [-0.22, 0.22]) obox(at(0.47, b, 0.33), mul(u, 0.01), mul(v, 0.04), [0, 0, 0.03], '#ffe58a', { emis: true });
    if (trabalha) { FX.push({ tipo: 'poeira', p: at(0.7, 0, 0.06), t, semente: 3 }); FX.push({ tipo: 'poeira', p: at(-0.6, 0.4, 0.04), t, semente: 7 }); }
    return { lamina: at(0.6, 0, 0.1), boca: C(cx1, 0, ch * 0.5) };
  }
  function monte(q) {   // monte de regolito (cresce quando a caçamba bascula; encolhe quando as paredes consomem)
    if (q <= 0.01) return;
    const [x, y] = MONTE, z = chao(x, y) - 0.02;
    prisma(x, y, z, z + 0.85 * q, 0.95 * Math.sqrt(q) + 0.1, 0.08, 11, '#c4643c', { topo: '#cc6d43', lados: (i) => (i % 3 ? '#c4643c' : '#b85c36') });
    prisma(x + 0.5 * q, y - 0.35 * q, z, z + 0.45 * q, 0.55 * Math.sqrt(q) + 0.05, 0.05, 9, '#bb5a35', { topo: '#c9683e' });
  }

  // ---------------------------------------------------------------- 2. laje em favo de mel
  const S3 = Math.sqrt(3);
  const CELULAS = [];
  for (let q = -12; q <= 12; q++) for (let rr = -12; rr <= 12; rr++) {
    const cx = HX * S3 * (q + rr / 2), cy = HX * 1.5 * rr;
    const noCirc = Math.hypot(cx, cy) <= RL - HX * 0.85;
    const noCorr = cx > COR_R[0] + 0.12 && cx < COR_R[2] - 0.12 && cy > COR_R[1] + 0.12 && cy < COR_R[3];
    if (noCirc || noCorr) CELULAS.push({ x: cx, y: cy, vs: Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 180) * (60 * k - 30); return [cx + Math.cos(a) * HX, cy + Math.sin(a) * HX]; }) });
  }
  // arestas de borda (não compartilhadas): ficam à mostra depois do acabamento
  {
    const chave = (a, b) => [Math.round((a[0] + b[0]) * 500), Math.round((a[1] + b[1]) * 500)].join(',');
    const cont = new Map();
    for (const c of CELULAS) for (let k = 0; k < 6; k++) { const kk = chave(c.vs[k], c.vs[(k + 1) % 6]); cont.set(kk, (cont.get(kk) || 0) + 1); }
    for (const c of CELULAS) c.borda = c.vs.map((_, k) => cont.get(chave(c.vs[k], c.vs[(k + 1) % 6])) === 1);
  }
  // três robôs, cada um com um setor; serpenteando de dentro para fora
  const SETOR = (c) => Math.floor((((Math.atan2(c.y, c.x) - PHD + Math.PI / 3) % TAU) + TAU) % TAU / (TAU / 3));
  const FILA = [[], [], []];
  for (const c of CELULAS) FILA[SETOR(c)].push(c);
  for (const f of FILA) {
    f.forEach((c) => { c.anel = Math.round(Math.hypot(c.x, c.y) / (HX * 1.5)); c.ang = angN(Math.atan2(c.y, c.x) - PHD); });
    f.sort((a, b) => a.anel - b.anel || (a.anel % 2 ? b.ang - a.ang : a.ang - b.ang));
  }
  FILA.forEach((f, ri) => f.forEach((c, i) => { c.robo = ri; c.ordem = i / f.length; c.idx = i; }));
  const DISTC = (c) => Math.hypot(c.x, c.y);
  const RMAXC = Math.max(...CELULAS.map(DISTC));

  function impressaoDe(ri, p) {   // posição do bico do robô ri com o avanço p (0..n células)
    const f = FILA[ri], n = f.length;
    if (p <= 0) return { x: f[0].vs[0][0], y: f[0].vs[0][1], cel: 0, perim: 0, imprime: false };
    if (p >= n) { const v = f[n - 1].vs[0]; return { x: v[0], y: v[1], cel: n, perim: 6, imprime: false }; }
    const i = Math.floor(p), fr = p - i, c = f[i];
    if (fr < 0.15) {   // muda de célula (sem imprimir)
      const de = i ? f[i - 1].vs[0] : c.vs[0], q = suave3(fr / 0.15);
      return { x: lerp(de[0], c.vs[0][0], q), y: lerp(de[1], c.vs[0][1], q), cel: i, perim: 0, imprime: false };
    }
    const per = ((fr - 0.15) / 0.85) * 6, k = Math.min(5, Math.floor(per)), w = per - k, a = c.vs[k], b = c.vs[(k + 1) % 6];
    return { x: lerp(a[0], b[0], w), y: lerp(a[1], b[1], w), cel: i, perim: per, imprime: true };
  }
  function paredesFavo(s, t) {
    if (!s.favoAlgum) return;
    const so = s.pisoK >= 1;   // depois do acabamento só a borda aparece
    for (const c of CELULAS) {
      const f = FILA[c.robo], idx = c.idx, p = s.favoP[c.robo];
      let per = idx < Math.floor(p) ? 6 : idx === Math.floor(p) ? impressaoDe(c.robo, p).perim : 0;
      if (s.favoP[c.robo] >= f.length) per = 6;
      if (per <= 0) continue;
      for (let k = 0; k < 6; k++) {
        if (so && !c.borda[k]) continue;
        const q = clamp(per - k);
        if (q <= 0) break;
        const a = c.vs[k], b = c.vs[(k + 1) % 6], bb = [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
        const quente = idx === Math.floor(p) && p < f.length && k === Math.floor(per);
        const zb = Z0 - 0.02, zt = so ? ZF : ZS;
        const ux = bb[0] - a[0], uy = bb[1] - a[1], L = Math.hypot(ux, uy) || 1e-6, nx = -uy / L * 0.018, ny = ux / L * 0.018;
        obox([(a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2, (zb + zt) / 2], [ux / 2, uy / 2, 0], [nx, ny, 0], [0, 0, (zt - zb) / 2],
          quente ? '#e2803b' : '#b08a6a', { topo: quente ? '#ffb05a' : '#c9a582', emis: quente });
      }
    }
    // enchimento e acabamento
    for (const c of CELULAS) {
      const ench = s.enche[c.robo] > c.ordem ? clamp((s.enche[c.robo] - c.ordem) * 25) : 0;
      if (so) continue;
      if (ench > 0) face(c.vs.map(([x, y]) => [x, y, Z0 + (HW - 0.012) * ench]), (Math.round(c.x * 7 + c.y * 3) % 2) ? '#9c6a4b' : '#93644a', { n: [0, 0, 1] });
    }
    const comParede = s.sacosU > 0 || s.sacosFim;
    if (comParede) SOBRE = true;
    if (s.piso > 0) for (const c of CELULAS) {
      if (DISTC(c) > s.piso * (RMAXC + 0.4)) continue;
      const v = hash(Math.round(c.x * 9), Math.round(c.y * 9), 4);
      face(c.vs.map(([x, y]) => [x, y, ZF]), v < 0.5 ? '#cdb08c' : '#c7aa86', { n: [0, 0, 1] });
      if (s.pisoK >= 1) for (let k = 0; k < 3; k++) {   // o desenho do favo ainda aparece, bem de leve, no piso
        const a = c.vs[k], b = c.vs[k + 1];
        linha3([a[0], a[1], ZF + 0.003], [b[0], b[1], ZF + 0.003], '#bb9d79', 1, false);
      }
    }
    SOBRE = false;
  }
  function roboAranha(x, y, dir, t, imprime, ri, despeja) {   // corpo redondo sobre 4 pernas finas; bico no meio
    const zc0 = Z0, zt = ZS + 0.3, P = [x, y, zt];
    prisma(x, y, zt, zt + 0.1, 0.17, 0.13, 10, '#eef0f8', { topo: '#c9ced9', lados: (i) => (i % 5 === ri ? '#3fd0c9' : '#eef0f8') });
    prisma(x, y, zt + 0.1, zt + 0.16, 0.08, 0.05, 8, '#3fd0c9', { topo: '#8fe6ff', emis: true });
    for (let k = 0; k < 4; k++) {
      const a = dir + Math.PI / 4 + (k * Math.PI) / 2, fase = t * 9 + k * Math.PI / 2 + ri;
      const lev = Math.max(0, Math.sin(fase)) * 0.05, arr = Math.cos(fase) * 0.035;
      const joelho = [x + Math.cos(a) * 0.24, y + Math.sin(a) * 0.24, zt + 0.12];
      const pe = [x + Math.cos(a) * (0.34 + arr), y + Math.sin(a) * (0.34 + arr), zc0 + 0.02 + lev];
      viga(soma(P, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05]), joelho, 0.03, '#4a4466');
      viga(joelho, pe, 0.025, '#6b6f86');
    }
    cilindro([x, y, zt], [x, y, ZS + 0.03], 0.025, 6, '#9aa0b5');
    if (imprime) {
      FX.push({ tipo: 'brilho', p: [x, y, ZS + 0.02], cor: '#ff9a3d', r: 2 + Math.sin(t * 17 + ri) * 0.4 });
      if (Math.floor(t * 5 + ri) % 4 === 0) FX.push({ tipo: 'fumaca', p: [x, y, ZS + 0.08], t, semente: ri + 2 });
    }
    if (despeja) for (let i = 0; i < 4; i++) {   // regolito granulado caindo na célula
      const q = (t * 3 + i / 4 + ri * 0.3) % 1;
      caixa3(x - 0.02 + (i % 2) * 0.03, y - 0.02, zt - q * (zt - Z0 - 0.05) - 0.02, x + 0.01 + (i % 2) * 0.03, y + 0.01, zt - q * (zt - Z0 - 0.05) + 0.01, '#9c6a4b');
    }
    return [x, y, zt + 0.16];
  }
  function misturador(t, gira) {   // betoneirinha de regolito + aglutinante, onde nascem as mangueiras
    const [x, y] = MIX, z = chao(x, y);
    caixa3(x - 0.45, y - 0.32, z, x + 0.45, y + 0.32, z + 0.18, '#4a4466', { topo: '#6b6f86' });
    const g = gira ? Math.floor(t * 6) : 0;
    cilindro([x - 0.3, y, z + 0.52], [x + 0.32, y, z + 0.62], 0.27, 10, '#ffc83d', { tampa: '#e0a920', lados: (i) => ((i + g) % 5 === 0 ? '#e2603b' : '#ffc83d') });
    caixa3(x - 0.42, y - 0.08, z + 0.18, x - 0.32, y + 0.08, z + 0.5, '#6b6f86');
    prisma(x + 0.38, y, z + 0.72, z + 0.95, 0.06, 0.16, 8, '#9aa0b5', { topo: '#2a2140' });
    return [x + 0.35, y, z + 0.3];
  }
  function mangueira(a, b, cor = '#2a2140', larg = 2) {   // mangueira caída no chão entre a e b
    const n = 7;
    let ant = a;
    for (let i = 1; i <= n; i++) {
      const q = i / n, x = lerp(a[0], b[0], q), y = lerp(a[1], b[1], q);
      const zl = lerp(a[2], b[2], q), zg = zc(x, y) + 0.04, z = i === n ? b[2] : Math.max(zg, zl - Math.sin(q * Math.PI) * 0.9);
      const p = [x, y, z];
      linha3(ant, p, cor, larg, false);
      ant = p;
    }
  }

  // ---------------------------------------------------------------- 3. paredes de sacos (lança giratória)
  const SACOS = [];
  {
    let u = 0;
    for (let c = 0; c < NF; c++) {
      u += c === 0 ? 0.4 : 0.9;   // a lança atravessa a porta para começar a fiada
      const base = PHD + GAP + c * TAU;
      const cortes = [0];
      if (c % 2) { cortes.push(0.5); for (let i = 1; i < NSF; i++) cortes.push(i + 0.5); cortes.push(NSF); }
      else for (let i = 1; i <= NSF; i++) cortes.push(i);
      for (let i = 0; i < cortes.length - 1; i++) {
        const a0 = base + cortes[i] * PASSO, a1 = base + cortes[i + 1] * PASSO, du = cortes[i + 1] - cortes[i];
        SACOS.push({ c, a0, a1, z0: ZF + c * HS, u0: u, du });
        u += du;
      }
    }
    SACOS.U = u;
  }
  function sacoArco(a0, a1, z0, k, cair, op) {   // saco curvo: k = quanto já encheu (comprimento); cair = altura extra
    if (k <= 0.02) return;
    const aa = a0, ab = lerp(a0, a1, k), n = Math.max(2, Math.ceil((ab - aa) / 0.16)), z = z0 + cair, h = HS * (0.92 + 0.08 * k);
    const P = (a, r, zz) => [Math.cos(a) * r, Math.sin(a) * r, zz];
    const cor = '#d9c49c', top = '#e6d4ae', ladoC = '#c9b48c', ponta = '#b39a72';
    const al = op ? { alfa: op, duplo: true } : {};
    const r0 = RI + 0.015, r1 = RO - 0.015, rm = (r0 + r1) / 2;
    const bojo = 0.035, ins = 0.012;
    for (let i = 0; i < n; i++) {
      const g0 = lerp(aa, ab, i / n), g1 = lerp(aa, ab, (i + 1) / n), gm = (g0 + g1) / 2;
      MARCA = { r: [Math.cos(gm), Math.sin(gm), 0] };
      face([P(g0, r1, z + ins), P(g1, r1, z + ins), P(g1, r1 + 0.012, z + h * 0.55), P(g0, r1 + 0.012, z + h * 0.55)], ladoC, { n: [Math.cos(gm), Math.sin(gm), -0.2], ...al });
      face([P(g0, r1 + 0.012, z + h * 0.55), P(g1, r1 + 0.012, z + h * 0.55), P(g1, r1 - 0.02, z + h - ins), P(g0, r1 - 0.02, z + h - ins)], cor, { n: norma([Math.cos(gm), Math.sin(gm), 0.6]), ...al });
      if (!op) face([P(g1, r0, z + ins), P(g0, r0, z + ins), P(g0, r0 - 0.012, z + h * 0.55), P(g1, r0 - 0.012, z + h * 0.55)], ladoC, { n: [-Math.cos(gm), -Math.sin(gm), -0.2], ...al });
      if (!op) face([P(g1, r0 - 0.012, z + h * 0.55), P(g0, r0 - 0.012, z + h * 0.55), P(g0, r0 + 0.02, z + h - ins), P(g1, r0 + 0.02, z + h - ins)], cor, { n: norma([-Math.cos(gm), -Math.sin(gm), 0.6]), ...al });
      face([P(g0, r0 + 0.02, z + h - ins), P(g1, r0 + 0.02, z + h - ins), P(g1, rm, z + h + bojo * 0.4), P(g0, rm, z + h + bojo * 0.4)], top, { n: norma([-Math.cos(gm) * 0.3, -Math.sin(gm) * 0.3, 1]), ...al });
      face([P(g0, rm, z + h + bojo * 0.4), P(g1, rm, z + h + bojo * 0.4), P(g1, r1 - 0.02, z + h - ins), P(g0, r1 - 0.02, z + h - ins)], top, { n: norma([Math.cos(gm) * 0.3, Math.sin(gm) * 0.3, 1]), ...al });
    }
    for (const [g, sn] of op ? [] : [[aa, -1], [ab, 1]]) {   // as pontas amarradas
      MARCA = { r: [Math.cos(g), Math.sin(g), 0] };
      const t2 = [-Math.sin(g) * sn, Math.cos(g) * sn, 0];
      face([P(g, r0, z + ins), P(g, r1, z + ins), P(g, r1 - 0.02, z + h - ins), P(g, rm, z + h + 0.01), P(g, r0 + 0.02, z + h - ins)], ponta, { n: t2, duplo: true, ...al });
    }
    MARCA = null;
  }
  function lancaEm(uu) {   // ângulo da lança, saco da vez e quanto ele já encheu
    let i = SACOS.findIndex((sc) => uu < sc.u0 + sc.du);
    if (i < 0) { const ul = SACOS[SACOS.length - 1]; return { ang: ul.a1, i: SACOS.length, f: 1, z: ul.z0 + HS, transita: false }; }
    const sc = SACOS[i];
    if (uu < sc.u0) {   // atravessando a porta até o começo da fiada
      const ant = SACOS[i - 1], de = ant ? ant.a1 : sc.a0 - 0.6, u0 = ant ? ant.u0 + ant.du : 0, q = suave3((uu - u0) / (sc.u0 - u0));
      return { ang: lerp(de, sc.a0, q), i, f: 0, z: sc.z0, transita: true };
    }
    const f = (uu - sc.u0) / sc.du;
    return { ang: lerp(sc.a0, sc.a1, Math.min(1, f / 0.72)), i, f, z: sc.z0, transita: false };
  }
  function paredeSacos(s) {
    if (s.sacosU <= 0 && !s.sacosFim) return;
    const L = s.sacosFim ? null : lancaEm(s.sacosU);
    const op = s.corte > 0 ? lerp(1, 0.5, s.corte) : 0;
    SACOS.forEach((sc, i) => {
      if (s.sacosFim || i < L.i) { sacoArco(sc.a0, sc.a1, sc.z0, 1, 0, op); return; }
      if (i > L.i) return;
      const enche = Math.min(1, L.f / 0.72), cai = L.f < 0.72 ? 0.06 : 0.06 * (1 - quique((L.f - 0.72) / 0.28));
      sacoArco(sc.a0, sc.a1, sc.z0, enche, cai, op);
      if (L.f > 0.72 && L.f < 0.82) FX.push({ tipo: 'impacto', p: [Math.cos(sc.a1) * RM, Math.sin(sc.a1) * RM, sc.z0], k: (L.f - 0.72) / 0.1 });
    });
    // arame farpado em cima de cada fiada (a que já recebeu; a próxima fiada vai por cima)
    for (let c = 0; c < NF - 1; c++) {
      const base = PHD + GAP + c * TAU, ext = s.sacosFim ? TAU - 2 * GAP : clamp(s.arame - (base + TAU), 0, TAU - 2 * GAP);
      if (ext <= 0) continue;
      const z = ZF + (c + 1) * HS + 0.012, n = Math.max(1, Math.ceil(ext / 0.12));
      for (const rr of [RM - 0.1, RM + 0.1]) for (let j = 0; j < n; j++) {
        const g0 = base + (ext * j) / n, g1 = base + (ext * (j + 1)) / n;
        MARCA = { r: [Math.cos((g0 + g1) / 2), Math.sin((g0 + g1) / 2), 0] };
        linha3([Math.cos(g0) * rr, Math.sin(g0) * rr, z], [Math.cos(g1) * rr, Math.sin(g1) * rr, z], '#c9ced9', 1, false);
        if (j % 2 === 0) { const g = (g0 + g1) / 2, p = [Math.cos(g) * rr, Math.sin(g) * rr, z]; linha3(soma(p, [-0.02, -0.02, 0.015]), soma(p, [0.02, 0.02, -0.005]), '#eef0f8', 1, false); }
      }
    }
    MARCA = null;
  }
  function lanca(s, t) {   // carrinho estreito (passa no portal) com mastro telescópico, lança e o carro ensacador
    const P = s.lancaP;
    if (!P) return null;
    const z0 = zc(P.x, P.y), { at, u, v } = local([P.x, P.y, z0], P.dir);
    for (const b of [-0.2, 0.2]) for (const a of [-0.3, 0.3]) cilindro(at(a, b - 0.05, 0.11), at(a, b + 0.05, 0.11), 0.11, 8, '#2a2140', { tampa: '#6b6f86', lados: (i) => ((i + Math.floor((P.anda || 0) * 5)) % 3 ? '#2a2140' : '#4a4466') });
    obox(at(0, 0, 0.26), mul(u, 0.44), mul(v, 0.2), [0, 0, 0.09], '#3f8efc', { topo: '#8fe6ff' });
    obox(at(0.45, 0, 0.27), mul(u, 0.01), mul(v, 0.12), [0, 0, 0.03], '#ffe58a', { emis: true });
    if (s.mastro > 0.5) for (const b of [-1, 1]) for (const a of [-0.36, 0.36]) viga(at(a, b * 0.18, 0.3), at(a * 1.25, b * 0.46, 0.02), 0.035, '#ffc83d');   // patolas abertas
    const base = at(0, 0, 0.35), alto = lerp(0.3, ZBR - base[2], s.mastro);
    for (let g = 0; g < 3; g++) {   // tubo telescópico em 3 gomos
      const za = (g / 3) * alto, zb = ((g + 1) / 3) * alto, rr = 0.1 - g * 0.022;
      cilindro(soma(base, [0, 0, za]), soma(base, [0, 0, zb]), rr, 8, g % 2 ? '#c9ced9' : '#eef0f8', { tampa: '#9aa0b5' });
    }
    const topo = soma(base, [0, 0, alto]);
    prisma(topo[0], topo[1], topo[2], topo[2] + 0.1, 0.13, 0.13, 10, '#2a2140', { topo: '#4a4466' });   // giro
    if (s.portalNoCarro) portalEm(at(-0.34, 0, 0.35), P.dir + Math.PI);   // o portal vai de carona, em pé
    if (s.mastro < 0.98) {   // lança recolhida, deitada em cima do carrinho
      viga(soma(topo, [0, 0, 0.13]), soma(topo, soma(mul(u, -0.85), [0, 0, 0.13])), 0.09, '#3f8efc', { topo: '#8fe6ff' });
      return { topo };
    }
    const g = s.lancaAng, d = [Math.cos(g), Math.sin(g), 0], zb = topo[2] + 0.16, Lb = 1.95;
    const pb = (r) => [topo[0] + d[0] * r, topo[1] + d[1] * r, zb];
    const lat = [-d[1] * 0.07, d[0] * 0.07, 0];
    viga(soma(pb(-0.55), lat), soma(pb(Lb), lat), 0.04, '#3f8efc');
    viga(soma(pb(-0.55), mul(lat, -1)), soma(pb(Lb), mul(lat, -1)), 0.04, '#3f8efc');
    for (let i = 0; i < 7; i++) { const r0 = -0.55 + i * 0.357, r1 = r0 + 0.357; viga(soma(pb(r0), [0, 0, -0.04]), soma(pb(r1), [0, 0, 0.05]), 0.022, '#8fe6ff'); }
    const cw = pb(-0.7);
    caixa3(cw[0] - 0.15, cw[1] - 0.15, zb - 0.12, cw[0] + 0.15, cw[1] + 0.15, zb + 0.13, '#6b6f86', { topo: '#9aa0b5' });   // contrapeso
    viga(soma(topo, [0, 0, 0.12]), soma(topo, [0, 0, 0.62]), 0.05, '#4a4466');
    linha3(soma(topo, [0, 0, 0.62]), pb(Lb), '#c9ced9', 1, false); linha3(soma(topo, [0, 0, 0.62]), pb(-0.7), '#c9ced9', 1, false);
    // carro na lança: funil + tubo ensacador (enche o saco por dentro) ou o gancho do portal
    const C = pb(s.carroR);
    caixa3(C[0] - 0.12, C[1] - 0.12, zb - 0.15, C[0] + 0.12, C[1] + 0.12, zb + 0.02, '#ffc83d', { topo: '#ffd86a' });
    prisma(C[0], C[1], zb + 0.02, zb + 0.24, 0.07, 0.16, 8, '#e2603b', { topo: '#c4643c' });
    let ponta = null;
    if (s.gancho != null) {
      const zg = s.gancho;
      linha3([C[0] - 0.03, C[1], zb - 0.15], [C[0] - 0.03, C[1], zg + 0.05], '#c9ced9', 1, false);
      linha3([C[0] + 0.03, C[1], zb - 0.15], [C[0] + 0.03, C[1], zg + 0.05], '#c9ced9', 1, false);
      caixa3(C[0] - 0.05, C[1] - 0.05, zg, C[0] + 0.05, C[1] + 0.05, zg + 0.06, '#ffc83d');
      ponta = [C[0], C[1], zg];
    } else if (s.sacosU > 0 && !s.sacosFim) {
      const zt = s.bocal;
      cilindro([C[0], C[1], zb - 0.15], [C[0], C[1], zt + 0.03], 0.045, 6, '#9aa0b5');
      cilindro([C[0], C[1], zt + 0.03], [C[0], C[1], zt - 0.02], 0.06, 6, '#4a4466');
      if (s.enchendo) for (let i = 0; i < 3; i++) { const q = (t * 2.4 + i / 3) % 1, zq = lerp(zb - 0.1, zt, q); caixa3(C[0] - 0.02, C[1] - 0.02, zq - 0.02, C[0] + 0.02, C[1] + 0.02, zq + 0.02, '#c4643c'); }
      ponta = [C[0], C[1], zt];
    }
    return { topo, ponta, carro: C };
  }
  function mangueiraAerea(a, b, flecha, cor = '#2a2140') {   // mangueira pendurada no ar (passa por cima da parede)
    let ant = a;
    for (let i = 1; i <= 10; i++) { const q = i / 10, p = [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q) - Math.sin(q * Math.PI) * flecha]; linha3(ant, p, cor, 2, false); ant = p; }
  }
  function bomba(t, ligada) {   // bomba de regolito ao pé do monte (a mangueira sobe até o giro da lança)
    const [x, y] = BOMBA, z = chao(x, y);
    caixa3(x - 0.3, y - 0.22, z, x + 0.3, y + 0.22, z + 0.32, '#ffc83d', { topo: '#e0a920' });
    prisma(x + 0.05, y + 0.05, z + 0.32, z + 0.62, 0.12, 0.28, 8, '#6b6f86', { topo: '#c4643c' });
    caixa3(x - 0.28, y - 0.23, z + 0.12, x - 0.12, y - 0.225, z + 0.22, ligada ? '#4ed37a' : '#ff4d4d', { emis: true });
    if (ligada && Math.floor(t * 4) % 2) FX.push({ tipo: 'fumaca', p: [x - 0.2, y + 0.1, z + 0.4], t, semente: 4 });
    viga([x - 0.3, y, z + 0.25], [x - 0.3, y, z + 1.4], 0.04, '#6b6f86');   // poste que segura a mangueira no alto
    return [x - 0.3, y, z + 1.4];
  }
  function portalEm(c, ang) {   // batente de aço da porta: dois montantes e a verga
    const { at, u, v } = local(c, ang);
    const ht = ZW - ZF + 0.08, larg = 0.5, prof = 0.24;
    for (const b of [-1, 1]) obox(at(0, b * (larg / 2 + 0.06), ht / 2), mul(u, prof), mul(v, 0.06), [0, 0, ht / 2], '#6b6f86', { topo: '#9aa0b5' });
    obox(at(0, 0, ht - 0.05), mul(u, prof), mul(v, larg / 2 + 0.12), [0, 0, 0.06], '#6b6f86', { topo: '#9aa0b5' });
    for (let i = 0; i < 4; i++) obox(at(prof + 0.005, -0.18 + i * 0.12, ht - 0.05), mul(u, 0.004), mul(v, 0.03), [0, 0, 0.05], i % 2 ? '#2a2140' : '#ffc83d');
  }
  function portal(s) { if (s.portalP) portalEm([s.portalP.x, s.portalP.y, s.portalP.z], s.portalP.ang); }

  // ---------------------------------------------------------------- 4. cúpula: balão, esteira e casca
  const NA = 20, NB = 6;   // gomos (ângulo) e faixas (latitude) da casca
  const PSI0 = PHD - 0.6;
  const ptE = (a, b, rh, rv) => [Math.cos(b) * Math.cos(a) * rh, Math.cos(b) * Math.sin(a) * rh, ZW + Math.sin(b) * rv];
  function balao(k, murcha, t) {   // fôrma inflável: sobe de baixo para cima; mole tem rugas; murchando, afunda e enruga
    const altura = Math.max(0.04, suave3(k) * (1 - murcha * 0.93)), n = 16, m = 5;
    const rug = (1 - k) * 0.1 + murcha * 0.14;
    const P = (i, j) => {
      const a = (i / n) * TAU, b = (j / m) * (Math.PI / 2);
      const w = 1 + rug * Math.sin(a * 5 + j * 2.1 + t * (murcha > 0 ? 3 : 2)) * Math.cos(b);
      const enc = 1 - murcha * 0.3 * (1 - Math.sin(b));
      return [Math.cos(b) * Math.cos(a) * (RI - 0.03) * w * enc, Math.cos(b) * Math.sin(a) * (RI - 0.03) * w * enc, ZW + Math.sin(b) * HB * altura];
    };
    MARCA = 'dentro';
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const am = ((i + 0.5) / n) * TAU, bm = ((j + 0.5) / m) * (Math.PI / 2);
      const nrm = norma([Math.cos(am) * Math.cos(bm), Math.sin(am) * Math.cos(bm), Math.sin(bm) / Math.max(0.3, altura)]);
      const pts = j === m - 1 ? [P(i, j), P(i + 1, j), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      face(pts, i % 4 === 0 ? '#ff8a3d' : (i + j) % 2 ? '#e9edf6' : '#dfe4f0', { n: nrm, duplo: true, cor2: '#b9bfd0' });
    }
    MARCA = null;
    if (murcha > 0 && murcha < 1) {   // a lona saindo pela porta, arrastada para o caixote
      const q = murcha, p0 = [0, -RI + 0.2, ZF + 0.1], p1 = [0, -RO - 0.35, ZF + 0.08], p2 = [CAIXOTE[0] + 0.3, CAIXOTE[1] + 0.35, chao(CAIXOTE[0], CAIXOTE[1]) + 0.3];
      const fim = q < 0.5 ? lerp3(p1, p2, q * 2) : p2;
      viga(p0, p1, 0.2, '#e9edf6', { topo: '#ffffff' });
      viga(p1, fim, 0.16, '#dfe4f0', { topo: '#ffffff' });
    }
  }
  const gomoOrdem = (i, j) => i + (i % 2 ? NB - 1 - j : j) / NB;   // a esteira sobe num gomo e desce no seguinte
  function casca(s) {
    if (s.cobre <= 0) return;
    const al = s.corte > 0 ? { alfa: lerp(1, 0.4, s.corte), duplo: true } : {};
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
      const o = gomoOrdem(i, j);
      if (!s.cascaFim && s.cobre < o + 1 / NB) continue;
      const a0 = PSI0 + (i / NA) * TAU, a1 = PSI0 + ((i + 1) / NA) * TAU, b0 = (j / NB) * (Math.PI / 2), b1 = ((j + 1) / NB) * (Math.PI / 2);
      const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
      const nrm = norma([Math.cos(bm) * Math.cos(am) / RO, Math.cos(bm) * Math.sin(am) / RO, Math.sin(bm) / HO]);
      MARCA = { r: nrm };
      const v = hash(i, j, 21), molhado = 1 - s.duro;
      const cor = mistCor(v < 0.5 ? '#9e5536' : '#a45a39', v < 0.5 ? '#c06a42' : '#b8653e', molhado);
      const corH = '#' + cor.match(/\d+/g).map((x) => (+x).toString(16).padStart(2, '0')).join('');
      const pts = j === NB - 1 ? [ptE(a0, b0, RO, HO), ptE(a1, b0, RO, HO), ptE(am, b1, RO, HO)] : [ptE(a0, b0, RO, HO), ptE(a1, b0, RO, HO), ptE(a1, b1, RO, HO), ptE(a0, b1, RO, HO)];
      face(pts, corH, { n: nrm, ...al });
    }
    MARCA = null;
    // brilho do aglutinante endurecendo (pontinhos que correm pela casca)
    if (s.duro > 0 && s.duro < 1) for (let i = 0; i < 10; i++) {
      const a = hash(i, 1, 31) * TAU + s.duro * 3, b = hash(i, 2, 31) * 1.4;
      FX.push({ tipo: 'brilho', p: ptE(a, b, RO + 0.02, HO + 0.02), cor: '#ffe58a', r: 1.2 });
    }
  }
  function esteiraCupula(s, t) {   // esteira transportadora sobre esteiras de trator, dando a volta na cúpula
    const C = s.carroP;
    if (!C) return null;
    const z = chao(C.x, C.y), { at, u, v } = local([C.x, C.y, z], C.dir);
    for (const b of [-0.32, 0.32]) esteira({ u, v, at }, 0, b, 0.85, 0.18, C.anda || 0, '#2a2140');
    obox(at(0, 0, 0.27), mul(u, 0.45), mul(v, 0.32), [0, 0, 0.09], '#ffc83d', { topo: '#ffd86a' });
    const tr = at(-0.2, 0, 0);
    prisma(tr[0], tr[1], z + 0.36, z + 0.75, 0.2, 0.34, 8, '#6b6f86', { topo: '#c4643c' });   // tremonha cheia de regolito
    operador(at(0.22, -0.18, 0.36), C.dir, '#4ed37a');
    const piv = at(0.05, 0.12, 0.5);
    let alvo = s.descarga;
    if (!alvo) alvo = soma(at(-0.4, 0.9, 0.6), [0, 0, 0]);   // recolhida, apontando para o lado
    const dd = sub3(alvo, piv), L = Math.hypot(...dd), dn = mul(dd, 1 / L);
    const lado = norma(cruz(dn, [0, 0, 1])), w = mul(lado, 0.09);
    // treliça amarela com a lona correndo em cima
    viga(soma(piv, w), soma(alvo, w), 0.035, '#ffc83d');
    viga(soma(piv, mul(w, -1)), soma(alvo, mul(w, -1)), 0.035, '#ffc83d');
    const nn = Math.max(3, Math.round(L / 0.3));
    for (let i = 0; i < nn; i++) { const p0 = lerp3(piv, alvo, i / nn), p1 = lerp3(piv, alvo, (i + 1) / nn); viga(soma(p0, [0, 0, -0.06]), soma(p1, [0, 0, 0.02]), 0.02, '#e0a920'); }
    face([soma(piv, mul(w, 0.8)), soma(alvo, mul(w, 0.8)), soma(alvo, mul(w, -0.8)), soma(piv, mul(w, -0.8))], '#2a2140', { n: norma(cruz(lado, dn)), duplo: true });
    viga(at(-0.2, 0, 0.3), lerp3(piv, alvo, 0.45), 0.05, '#4a4466');   // pistão que levanta a lança
    if (s.jogando) for (let i = 0; i < 8; i++) {   // regolito correndo na lona e caindo na casca
      const q = (t * 1.6 + i / 8) % 1, p = lerp3(piv, alvo, q);
      caixa3(p[0] - 0.03, p[1] - 0.03, p[2] + 0.02, p[0] + 0.03, p[1] + 0.03, p[2] + 0.07, '#c4643c');
    }
    if (s.jogando && s.alvoCasca) {
      for (let i = 0; i < 6; i++) { const q = (t * 2.5 + i / 6) % 1, p = lerp3(alvo, s.alvoCasca, q * q); caixa3(p[0] - 0.025, p[1] - 0.025, p[2] - 0.025, p[0] + 0.025, p[1] + 0.025, p[2] + 0.025, '#b8653e'); }
      FX.push({ tipo: 'poeira', p: s.alvoCasca, t, semente: 9 });
    }
    return alvo;
  }
  function soprador(s, t) {   // ventoinha grande que enche (e depois esvazia) o balão pela porta
    const P = s.soproP;
    if (!P) return;
    const z = zc(P.x, P.y), { at, u, v } = local([P.x, P.y, z], P.dir);
    for (const b of [-0.22, 0.22]) cilindro(at(-0.15, b - 0.04, 0.1), at(-0.15, b + 0.04, 0.1), 0.1, 8, '#2a2140', { tampa: '#6b6f86' });
    obox(at(0, 0, 0.24), mul(u, 0.3), mul(v, 0.24), [0, 0, 0.06], '#eef0f8', { topo: '#c9ced9' });
    cilindro(at(-0.05, 0, 0.5), at(0.2, 0, 0.5), 0.24, 12, '#3f8efc', { tampa: '#2a2140' });
    const g = s.soprando ? t * 20 : 0;
    for (let i = 0; i < 4; i++) { const a = g + (i * Math.PI) / 2; viga(at(0.21, 0, 0.5), soma(at(0.21, 0, 0.5), soma(mul(v, Math.cos(a) * 0.2), [0, 0, Math.sin(a) * 0.2])), 0.04, '#ff8a3d'); }
    if (s.soproMang) {   // manga de lona até a porta
      const a = at(0.25, 0, 0.5), b = [0, -RI + 0.1, ZF + 0.3];
      cilindro(a, b, 0.14, 8, '#e9edf6', { tampa: '#c9ced9' });
      if (s.soprando) FX.push({ tipo: 'jato', de: a, para: b, cor: '#ffffff', larg: 2 });
    }
  }
  function lonaDobrada(q) {   // o balão que sai pela porta e é guardado no caixote
    const [x, y] = CAIXOTE, z = chao(x, y);
    caixa3(x - 0.38, y - 0.28, z, x + 0.38, y + 0.28, z + 0.34, '#8f6a45', { topo: '#a07a50' });
    for (const b of [-0.2, 0.2]) caixa3(x - 0.385, y + b - 0.02, z + 0.02, x + 0.385, y + b + 0.02, z + 0.32, '#6b4a35');
    if (q > 0.01) esferaO([x, y, z + 0.34], [0.34 * Math.min(1, q * 1.4), 0, 0], [0, 0.25 * Math.min(1, q * 1.4), 0], [0, 0, 0.18 * q], '#e9edf6', 8, 4, { cor: (i) => (i % 4 === 0 ? '#ff8a3d' : '#e9edf6') });
  }

  // ---------------------------------------------------------------- 5. entrada em zigue-zague (sacos grandes)
  const ITENS_Z = [];
  PAREDES.forEach((pw, w) => {
    const [x0, y0, x1, y1] = pw.r, L = pw.eixo === 'x' ? x1 - x0 : y1 - y0, n = Math.max(1, Math.round(L / 0.5));
    for (let c = 0; c < NCZ; c++) {
      const cortes = c % 2 && n > 1 ? [0, 0.5 / n, ...Array.from({ length: n - 1 }, (_, i) => (i + 1.5) / n), 1] : Array.from({ length: n + 1 }, (_, i) => i / n);
      for (let i = 0; i < cortes.length - 1; i++) {
        const q0 = cortes[i], q1 = cortes[i + 1];
        const r = pw.eixo === 'x' ? [lerp(x0, x1, q0), y0, lerp(x0, x1, q1), y1] : [x0, lerp(y0, y1, q0), x1, lerp(y0, y1, q1)];
        ITENS_Z.push({ tipo: 'saco', w, r, z0: ZF + c * HZ, h: HZ });
      }
    }
  });
  TETOS.forEach((r, i) => ITENS_Z.push({ tipo: 'teto', w: i === 2 ? 4 : i, r, z0: ZTETO, h: 0.1 }));
  const NZ = ITENS_Z.length, HOP = 0.2, NHOP = 7;
  const centroItem = (it) => [(it.r[0] + it.r[2]) / 2, (it.r[1] + it.r[3]) / 2, it.z0 + it.h];
  function sacoReto(r, z0, h, op, cor = '#d9c49c') {
    const [x0, y0, x1, y1] = r, ins = 0.012, al = op ? { alfa: op, duplo: true } : {};
    const ladoX = x1 - x0 > y1 - y0;   // o saco deita no comprimento maior
    caixa3(x0 + ins, y0 + ins, z0, x1 - ins, y1 - ins, z0 + h * 0.82, '#c9b48c', { topo: cor, ...al });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, zt = z0 + h * 0.82, zr = z0 + h;
    if (ladoX) {
      face([[x0 + ins, y0 + ins * 2, zt], [x1 - ins, y0 + ins * 2, zt], [x1 - ins, cy, zr], [x0 + ins, cy, zr]], '#e6d4ae', { n: norma([0, -0.5, 1]), ...al });
      face([[x0 + ins, cy, zr], [x1 - ins, cy, zr], [x1 - ins, y1 - ins * 2, zt], [x0 + ins, y1 - ins * 2, zt]], '#e6d4ae', { n: norma([0, 0.5, 1]), ...al });
    } else {
      face([[x0 + ins * 2, y0 + ins, zt], [cx, y0 + ins, zr], [cx, y1 - ins, zr], [x0 + ins * 2, y1 - ins, zt]], '#e6d4ae', { n: norma([-0.5, 0, 1]), ...al });
      face([[cx, y0 + ins, zr], [x1 - ins * 2, y0 + ins, zt], [x1 - ins * 2, y1 - ins, zt], [cx, y1 - ins, zr]], '#e6d4ae', { n: norma([0.5, 0, 1]), ...al });
    }
  }
  function placaTeto(r, z0, op) {
    const [x0, y0, x1, y1] = r, al = op ? { alfa: op, duplo: true } : {};
    caixa3(x0 - 0.02, y0 - 0.02, z0, x1 + 0.02, y1 + 0.02, z0 + 0.1, '#8f8a9e', { topo: '#a7a2b5', ...al });
    for (let x = x0 + 0.2; x < x1 - 0.05; x += 0.26) linha3([x, y0 - 0.02, z0 + 0.101], [x, y1 + 0.02, z0 + 0.101], '#6b6f86', 1, false);
  }
  function pilhaSacos(resta) {   // palete de sacos grandes + as placas do teto encostadas
    const [x, y] = PILHA, z = chao(x, y);
    caixa3(x - 0.65, y - 0.45, z, x + 0.65, y + 0.45, z + 0.08, '#8f6a45', { topo: '#a07a50' });
    const sacos = Math.max(0, resta - 3), placas = Math.min(3, resta);
    for (let i = 0; i < sacos; i++) {
      const cam = Math.floor(i / 9), j = i % 9, cx = x - 0.4 + (j % 3) * 0.4, cy = y - 0.27 + Math.floor(j / 3) * 0.27;
      sacoReto([cx - 0.19, cy - 0.12, cx + 0.19, cy + 0.12], z + 0.08 + cam * 0.2, 0.2, 0);
    }
    for (let i = 0; i < placas; i++) {
      const px = x + 0.85 + i * 0.12;
      obox([px, y, z + 0.4], [0.05, 0, -0.03], [0, 0.42, 0], [0.02, 0, 0.38], '#8f8a9e', { topo: '#a7a2b5' });
    }
    return [x, y, z + 0.08 + Math.ceil(Math.max(0, sacos) / 9) * 0.2];
  }
  function itemZ(it, op) {
    if (it.tipo === 'saco') sacoReto(it.r, it.z0, it.h, op);
    else placaTeto(it.r, it.z0, op);
  }
  // os raios (só andam reto) batendo nas paredes do zigue-zague
  const RAIOS = [
    { de: [0.8, -6.3, ZF + 0.55], ate: [0.8, -2.06, ZF + 0.55] },
    { de: [-1.7, -5.9, ZF + 0.8], ate: [-0.45, -2.79, ZF + 0.8] },
    { de: [2.7, -5.9, ZF + 0.4], ate: [1.27, -3.2, ZF + 0.4] },
    { de: [0.05, -4.7, ZF + 3.6], ate: [0.05, -2.48, ZTETO + 0.1] },
    { de: [-2.3, -4.9, ZF + 0.9], ate: [-0.49, -2.2, ZF + 0.9] },
  ];
  function raios(t, forca) {
    if (forca <= 0) return;
    RAIOS.forEach((R, i) => {
      const q = ((t * 0.75 + i * 0.37) % 1.4);
      if (q > 1) { const fl = 1 - (q - 1) / 0.4; FX.push({ tipo: 'brilho', p: R.ate, cor: '#ff5ad2', r: 3.5 * fl * forca }); FX.push({ tipo: 'impacto', p: R.ate, k: q - 1 }); return; }
      const cab = lerp3(R.de, R.ate, q), cau = lerp3(R.de, R.ate, Math.max(0, q - 0.28));
      linha3(cau, cab, '#ff5ad2', 3, true);
      linha3(lerp3(R.de, R.ate, Math.max(0, q - 0.12)), cab, '#ffffff', 1, true);
    });
  }

  // ---------------------------------------------------------------- interior (aparece no raio-x)
  function interior(s, t) {
    if (!s.mobilia) return;
    MARCA = 'dentro';
    for (const [a, comp] of [[PHD + Math.PI * 0.62, 0.7], [PHD + Math.PI, 0.7], [PHD - Math.PI * 0.62, 0.7]]) {   // beliches encostados na parede
      const c = [Math.cos(a) * 0.88, Math.sin(a) * 0.88], { at, u, v } = local([c[0], c[1], ZF], a + Math.PI / 2);
      for (const zz of [0.18, 0.52]) {
        obox(at(0, 0, zz), mul(u, comp / 2), mul(v, 0.16), [0, 0, 0.03], '#6b6f86', { topo: '#9aa0b5' });
        obox(at(0, 0, zz + 0.05), mul(u, comp / 2 - 0.03), mul(v, 0.14), [0, 0, 0.025], '#3f8efc', { topo: '#8fe6ff' });
      }
      for (const a2 of [-comp / 2, comp / 2]) for (const b2 of [-0.15, 0.15]) viga(at(a2, b2, 0), at(a2, b2, 0.62), 0.03, '#4a4466');
    }
    caixa3(0.5, -0.82, ZF, 0.78, -0.54, ZF + 0.42, '#3f8efc', { topo: '#8fe6ff' });   // caixa d'água
    caixa3(-0.8, -0.72, ZF, -0.54, -0.46, ZF + 0.22, '#eef0f8', { topo: '#ffffff' });   // kit de primeiros socorros
    caixa3(-0.695, -0.635, ZF + 0.221, -0.645, -0.545, ZF + 0.223, '#e04f5f', { emis: true });
    caixa3(-0.715, -0.615, ZF + 0.221, -0.625, -0.565, ZF + 0.223, '#e04f5f', { emis: true });
    const luz = [0, 0, ZW + HB * 0.75];   // lâmpada pendurada no alto
    linha3([0, 0, ZW + HO - 0.05], luz, '#4a4466', 1, false);
    caixa3(-0.05, -0.05, luz[2] - 0.05, 0.05, 0.05, luz[2] + 0.02, '#ffe58a', { emis: true });
    FX.push({ tipo: 'brilho', p: luz, cor: '#ffe58a', r: 3 + Math.sin(t * 3) * 0.2 });
    MARCA = null;
  }
  function sirene(s, t) {
    if (s.alarme <= 0 && !s.cascaFim) return;
    const p = [0.34, -RO - 0.05, ZW + 0.02];
    caixa3(p[0] - 0.05, p[1] - 0.05, p[2] - 0.02, p[0] + 0.05, p[1] + 0.05, p[2] + 0.1, '#4a4466');
    if (s.alarme > 0) {
      giroflex([p[0], p[1], p[2] + 0.1], t * 1.6, '#ff4d4d');
      if (Math.floor(t * 4) % 2) FX.push({ tipo: 'brilho', p: [p[0], p[1], p[2] + 0.16], cor: '#ff4d4d', r: 5 });
    } else caixa3(p[0] - 0.07, p[1] - 0.07, p[2] + 0.1, p[0] + 0.07, p[1] + 0.07, p[2] + 0.2, '#8f2b2b');
  }

  // ---------------------------------------------------------------- estado da obra no tempo tc
  function estado(tc) {
    const s = { th: 0, raspFim: false, raspG: null, carga: 0, tomba: 0, trabalha: false, monte: 0, estacas: Array(8).fill(0), fita: Array(8).fill(0),
                favoAlgum: false, favoP: [0, 0, 0], enche: [0, 0, 0], piso: 0, pisoK: 0, bots: null, mixGira: false,
                sacosU: 0, sacosFim: false, lancaP: null, mastro: 0, lancaAng: PHD, carroR: RM, gancho: null, bocal: ZF, enchendo: false, arame: -1e9,
                portalP: null, portalNoCarro: true, bombaLig: false,
                balao: 0, murcha: 0, cobre: 0, cascaFim: false, duro: 0, corte: 0, carroP: null, descarga: null, alvoCasca: null, jogando: false,
                soproP: null, soprando: false, soproMang: false, lona: 0,
                zItens: 0, zTau: [], resta: NZ, corredor: false, raios: 0, raiox: 0,
                dose: 0, alarme: 0, mobilia: false, noite: 0, feixe: 0, paredeAlta: false, t: tc };
    const Ee = Object.fromEntries(OB.etapas.map((e) => [e.id, e]));
    const k = (id) => (Ee[id] ? clamp((tc - Ee[id].ini) / (Ee[id].fim - Ee[id].ini)) : 0);
    const depois = (id) => Ee[id] && tc >= Ee[id].fim;
    const durante = (id) => Ee[id] && tc >= Ee[id].ini && tc < Ee[id].fim;

    // 1. raspar: estacas 0–0.2 · chegada 0.17–0.22 · espiral 0.22–0.78 · até o monte 0.78–0.86 · bascula 0.86–0.94 · vaga 0.94–1
    const kr = k('raspar');
    for (let j = 0; j < 8; j++) {
      const kj = j % 2 === 0 ? 0.03 : 0.17;   // cada demarcador: a 1ª estaca onde está, a 2ª depois de andar
      s.estacas[j] = depois('raspar') || kr > kj + 0.02 ? 1 : clamp((kr - kj) / 0.02);
      s.fita[j] = depois('raspar') ? 1 : clamp((kr - kj - 0.02) / 0.035);
    }
    const kf0 = k('favo');
    if (kf0 > 0) for (let j = 0; j < 8; j++) s.estacas[j] = 1 - clamp((kf0 - 0.01 - j * 0.006) / 0.05);   // arrancadas no começo do favo
    if (kf0 > 0.02) s.fita = s.fita.map(() => 0);
    s.raspFim = depois('raspar') || kr >= 0.78;
    if (!s.raspFim) s.th = clamp((kr - 0.22) / 0.56) * THM;
    s.carga = depois('raspar') ? 0 : kr < 0.22 ? 0 : kr < 0.86 ? clamp((kr - 0.22) / 0.56) : 1 - clamp((kr - 0.875) / 0.05);
    s.monte = depois('raspar') ? 1 : clamp((kr - 0.875) / 0.05);
    if (durante('raspar') || !Ee.raspar || tc < Ee.raspar.ini) {
      if (kr < 0.17) s.raspG = { x: RASP_PARK[0], y: RASP_PARK[1], dir: Math.atan2(-RASP_PARK[1], -RASP_PARK[0]) + 0.6, anda: 0 };
      else if (kr < 0.22) { const q = suave3((kr - 0.17) / 0.05), p = RASP_IDA.em(q * RASP_IDA.L); s.raspG = { ...p, anda: q * RASP_IDA.L }; }
      else if (kr < 0.78) { const p = raspPose(s.th); s.raspG = { ...p, anda: RASP_IDA.L + s.th * 1.6 }; s.trabalha = true; }
      else if (kr < 0.86) { const q = suave3((kr - 0.78) / 0.08), p = RASP_MONTE.em(q * RASP_MONTE.L); s.raspG = { ...p, anda: 40 + q * RASP_MONTE.L }; }
      else if (kr < 0.94) {
        const d0 = RASP_MONTE.em(RASP_MONTE.L).dir, dF = Math.atan2(0.85 - MONTE[1], 2.35 - MONTE[0]);
        s.raspG = { x: 2.35, y: 0.85, dir: angLerp(d0, dF, suave3((kr - 0.86) / 0.015)), anda: 45 };
        s.tomba = bump(kr, 0.872, 0.93, 0.012);
      } else { const q = suave3((kr - 0.94) / 0.06), p = RASP_VOLTA.em(q * RASP_VOLTA.L); s.raspG = { ...p, anda: 50 + q * RASP_VOLTA.L }; }
    } else s.raspG = { ...RASP_VOLTA.em(RASP_VOLTA.L), anda: 0 };
    // o monte vai sendo consumido pelas paredes e pela cúpula
    s.monte *= 1 - 0.3 * k('sacos') - 0.25 * k('cupula');

    // 2. favo: robôs chegam 0–0.06 · imprimem 0.06–0.7 · enchem 0.7–0.86 · acabamento 0.86–0.96 · voltam 0.9–1
    const kf = kf0;
    s.favoAlgum = depois('favo') || kf > 0.06;
    for (let r = 0; r < 3; r++) {
      s.favoP[r] = depois('favo') ? FILA[r].length : clamp((kf - 0.06) / 0.64) * FILA[r].length;
      s.enche[r] = depois('favo') ? 1.1 : clamp((kf - 0.7) / 0.16) * 1.04;
    }
    s.piso = depois('favo') ? 1 : clamp((kf - 0.86) / 0.1);
    s.pisoK = s.piso >= 1 ? 1 : 0;
    s.mixGira = durante('favo') && kf > 0.04 && kf < 0.88;
    s.bots = [0, 1, 2].map((r) => {
      const park = BOT_PARK[r];
      const f = FILA[r], primeira = f[0].vs[0], ultima = f[f.length - 1];
      if (!durante('favo')) return { x: park[0], y: park[1], dir: 0, imprime: false };
      if (kf < 0.06) { const q = suave3(kf / 0.06); return { x: lerp(park[0], primeira[0], q), y: lerp(park[1], primeira[1], q), dir: 0, imprime: false }; }
      if (kf < 0.7) { const p = impressaoDe(r, s.favoP[r]); return { x: p.x, y: p.y, dir: 0, imprime: p.imprime }; }
      if (kf < 0.86) {   // passa de célula em célula despejando regolito
        const q = clamp((kf - 0.7) / 0.16) * f.length, i = Math.min(f.length - 1, Math.floor(q)), fr = q - i, a = f[Math.max(0, i - 1)], b = f[i];
        const w = suave3(Math.min(1, fr / 0.4));
        return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), dir: 0, despeja: fr > 0.3 };
      }
      const q = suave3((kf - 0.86) / 0.14), mid = [ultima.x * 1.15, ultima.y * 1.15];
      return q < 0.5 ? { x: lerp(ultima.x, mid[0], q * 2), y: lerp(ultima.y, mid[1], q * 2), dir: 0, borrifa: true } : { x: lerp(mid[0], park[0], q * 2 - 1), y: lerp(mid[1], park[1], q * 2 - 1), dir: 0 };
    });

    // 3. sacos: carrinho entra 0–0.06 · mastro sobe 0.06–0.1 · sacos 0.1–0.8 · portal 0.8–0.9 · recolhe 0.9–0.95 · sai 0.95–1
    const ks = k('sacos');
    s.paredeAlta = depois('sacos') || ks > 0.3;
    s.sacosFim = depois('sacos') || ks >= 0.8;
    s.sacosU = s.sacosFim ? SACOS.U : clamp((ks - 0.1) / 0.7) * SACOS.U;
    s.bombaLig = durante('sacos') && ks > 0.08 && ks < 0.8;
    const ENTRA = trilha([LANCA_PARK, [-1.2, -2.6], [0, -2.25], [0, 0]]);
    if (durante('sacos')) {
      if (ks < 0.06) { const q = suave3(ks / 0.06), p = ENTRA.em(q * ENTRA.L); s.lancaP = { ...p }; }
      else if (ks < 0.95) s.lancaP = { x: 0, y: 0, dir: Math.PI / 2 };
      else { const q = suave3((ks - 0.95) / 0.05), p = ENTRA.em((1 - q) * ENTRA.L); s.lancaP = { ...p, dir: p.dir + Math.PI }; }
      s.mastro = ks < 0.06 ? 0 : ks < 0.1 ? suave3((ks - 0.06) / 0.04) : ks < 0.9 ? 1 : 1 - suave3((ks - 0.9) / 0.05);
      if (ks < 0.8) {
        const L = lancaEm(s.sacosU);
        s.lancaAng = ks < 0.1 ? lerp(PHD - 0.6, L.ang, suave3((ks - 0.06) / 0.04)) : L.ang;
        s.carroR = RM; s.bocal = L.z + HS + 0.04; s.enchendo = !L.transita && L.f < 0.72 && ks > 0.1;
        s.arame = L.ang + 1.1;
      } else {   // o portal: a lança pega no carrinho, ergue, leva até a porta e desce no vão
        const fimAng = SACOS[SACOS.length - 1].a1, voltas = Math.floor((fimAng - PHD) / TAU) + 1;
        const angPega = PHD + TAU * voltas, rPega = 0.34, rPorta = RM, HT = ZW - ZF + 0.1;
        const kp = clamp((ks - 0.8) / 0.1), zDeck = ZF + 0.35, zAlto = ZW + 0.15;
        let ang = angPega, rr, zb, levando = false;   // zb = onde fica a base do portal pendurado
        if (kp < 0.22) { const q = suave3(kp / 0.22); ang = lerp(fimAng, angPega, q); rr = lerp(RM, rPega, q); zb = lerp(ZW + 0.35, zDeck, q); }
        else if (kp < 0.4) { const q = suave3((kp - 0.22) / 0.18); rr = rPega; zb = lerp(zDeck, zAlto, q); levando = q > 0.08; }
        else if (kp < 0.7) { const q = suave3((kp - 0.4) / 0.3); rr = lerp(rPega, rPorta, q); zb = zAlto; levando = true; }
        else { const q = suave3((kp - 0.7) / 0.3); rr = rPorta; zb = lerp(zAlto, ZF, q); levando = true; }
        s.lancaAng = ang; s.carroR = rr; s.gancho = zb + HT; s.arame = 1e9;
        if (levando) { s.portalNoCarro = false; s.portalP = { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zb, ang: ang }; }
        if (kp >= 1) s.gancho = null;
      }
    } else if (tc < (Ee.sacos ? Ee.sacos.ini : 0)) s.lancaP = { x: LANCA_PARK[0], y: LANCA_PARK[1], dir: 0.3 };
    else s.lancaP = { x: LANCA_PARK[0], y: LANCA_PARK[1], dir: 0.3 + Math.PI };
    if (depois('sacos') || ks >= 0.9) { s.portalP = { x: 0, y: -RM, z: ZF, ang: PHD }; s.portalNoCarro = false; s.arame = 1e9; }
    if (s.sacosFim && !durante('sacos')) s.mastro = 0;

    // 4. cúpula: soprador chega 0–0.05 · balão 0.05–0.18 · esteira chega 0.16–0.22 · cobre 0.22–0.74 · sai 0.74–0.8
    //            endurece 0.74–0.84 · raio-x 0.8 · murcha 0.84–0.95 · lona no caixote 0.86–0.97 · soprador volta 0.95–1
    const kc = k('cupula');
    s.balao = depois('cupula') ? 0 : clamp((kc - 0.05) / 0.13);
    s.murcha = depois('cupula') ? 1 : clamp((kc - 0.83) / 0.09);
    if (depois('cupula')) s.balao = 0;
    s.cascaFim = depois('cupula') || kc >= 0.74;
    s.cobre = s.cascaFim ? NA : clamp((kc - 0.22) / 0.52) * NA;
    s.duro = depois('cupula') ? 1 : clamp((kc - 0.74) / 0.1);
    s.corte = durante('cupula') ? bump(kc, 0.8, 0.925, 0.025) : 0;
    s.lona = depois('cupula') ? 1 : clamp((kc - 0.85) / 0.09);
    const SOPRO = trilha([SOPRO_PARK, [-1.2, -3.4], SOPRO_POS]);
    if (durante('cupula')) {
      if (kc < 0.05) { const q = suave3(kc / 0.05), p = SOPRO.em(q * SOPRO.L); s.soproP = { ...p }; }
      else if (kc < 0.95) s.soproP = { x: SOPRO_POS[0], y: SOPRO_POS[1], dir: Math.PI / 2 };
      else { const q = suave3((kc - 0.95) / 0.05), p = SOPRO.em((1 - q) * SOPRO.L); s.soproP = { ...p, dir: p.dir + Math.PI }; }
      s.soproMang = kc > 0.04 && kc < 0.96;
      s.soprando = (kc > 0.05 && kc < 0.18) || (kc > 0.83 && kc < 0.92);
      const IDA = trilha([CARRO_PARK, [-1.0, -3.6], [Math.cos(PSI0) * RCAR, Math.sin(PSI0) * RCAR]]);
      if (kc < 0.16) s.carroP = { x: CARRO_PARK[0], y: CARRO_PARK[1], dir: 1.2, anda: 0 };
      else if (kc < 0.22) { const q = suave3((kc - 0.16) / 0.06), p = IDA.em(q * IDA.L); s.carroP = { ...p, anda: q * IDA.L }; }
      else if (kc < 0.74) {
        const g = PSI0 + (s.cobre / NA) * TAU;
        s.carroP = { x: Math.cos(g) * RCAR, y: Math.sin(g) * RCAR, dir: g + Math.PI / 2, anda: 5 + g * RCAR };
        const i = Math.min(NA - 1, Math.floor(s.cobre)), f = s.cobre - i, lat = (i % 2 ? 1 - f : f) * (Math.PI / 2) * 0.96;
        const am = PSI0 + ((i + 0.5) / NA) * TAU;
        s.alvoCasca = ptE(am, lat, RO + 0.02, HO + 0.02);
        s.descarga = ptE(am, Math.min(1.45, lat + 0.18), RO + 0.45, HO + 0.5);
        s.jogando = true;
      } else if (kc < 0.8) { const q = suave3((kc - 0.74) / 0.06), p = IDA.em((1 - q) * IDA.L); s.carroP = { ...p, dir: p.dir + Math.PI, anda: 80 - q * IDA.L }; }
      else s.carroP = { x: CARRO_PARK[0], y: CARRO_PARK[1], dir: 1.2 + Math.PI, anda: 0 };
    } else {
      s.soproP = { x: SOPRO_PARK[0], y: SOPRO_PARK[1], dir: depois('cupula') ? Math.PI * 1.4 : 0.4 };
      s.carroP = { x: CARRO_PARK[0], y: CARRO_PARK[1], dir: depois('cupula') ? 1.2 + Math.PI : 1.2, anda: 0 };
    }

    // 5. zigue-zague: sacos 0.04–0.62 · teto 0.62–0.72 · raios 0.74–1 · Vega entra 0.8–1 (raio-x)
    const kz = k('zigue'), dz = Ee.zigue ? Ee.zigue.fim - Ee.zigue.ini : 1;
    s.zTau = ITENS_Z.map((_, i) => (Ee.zigue ? Ee.zigue.ini + dz * (i < NZ - 3 ? lerp(0.04, 0.62, (i + 1) / (NZ - 3)) : lerp(0.62, 0.72, (i - (NZ - 3) + 1) / 3)) : 0));
    s.zItens = depois('zigue') ? NZ : s.zTau.filter((tt) => tc >= tt).length;
    s.resta = depois('zigue') ? 0 : NZ - s.zTau.filter((tt) => tc >= tt - HOP * NHOP).length;
    s.corredor = depois('zigue') || kz > 0.3;
    s.raios = durante('zigue') ? clamp((kz - 0.74) / 0.04) : 0;
    s.raiox = durante('zigue') ? clamp((kz - 0.8) / 0.04) : 0;
    s.mobilia = depois('zigue') || kz > 0.75;

    // 6. dosímetro: lá fora 0–0.3 · entra 0.3–0.72 · dentro 0.72–1 (raio-x a partir de 0.5)
    const kd = k('dosimetro');
    if (durante('dosimetro')) {
      s.raiox = clamp((kd - 0.45) / 0.06);
      const pl = LIA_TRILHA.em(clamp((kd - 0.3) / 0.42) * LIA_TRILHA.L), d = clamp((kd - 0.3) / 0.42) * LIA_TRILHA.L;
      s.liaP = pl;
      s.dose = d < LIA_CURVA1 ? 1 : d < LIA_CURVA2 ? lerp(1, 0.28, clamp((d - LIA_CURVA1) / 0.4)) : d < LIA_DENTRO ? lerp(0.28, 0.07, clamp((d - LIA_CURVA2) / 0.5)) : 0.03;
    }
    // 7. simulado: sirene 0.02 · correria 0.06–0.6 · todos dentro · raio-x 0.2–1
    const km = k('simulado');
    if (durante('simulado')) { s.alarme = km < 0.9 ? 1 : 0; s.raiox = clamp((km - 0.18) / 0.06); }
    s.corte = Math.max(s.corte, s.raiox);
    if (Ee.voo && tc >= Ee.voo.ini) s.noite = clamp((tc - Ee.voo.ini) / 3) * 0.7;
    return s;
  }
  // trajeto da Dra. Lia com o dosímetro: de fora, pelas curvas, até o meio do abrigo
  const LIA_PTS = [[1.85, -4.15], [0.8, -3.75], CORR[3], CORR[2], CORR[1], [0, -1.3], [0.15, -0.25]];
  const LIA_TRILHA = trilha(LIA_PTS);
  const LIA_CURVA1 = comprimento(LIA_PTS.slice(0, 4)), LIA_CURVA2 = comprimento(LIA_PTS.slice(0, 5)), LIA_DENTRO = comprimento(LIA_PTS.slice(0, 6));

  // ---------------------------------------------------------------- cena
  function montar(t, tc, s) {
    FACES = []; TAGS = []; FX = []; FOCO = { pessoas: [], trator: null };
    S = s;
    chaoG(t);
    estacas(s.estacas, s.fita);
    // 1. raspador e o monte
    const rp = raspador(s.raspG, t, s.carga, s.tomba, s.trabalha);
    if (s.trabalha) FOCO.trator = rp.lamina;
    if (s.tomba > 0.3) {
      FX.push({ tipo: 'jato', de: rp.boca, para: [MONTE[0] - 0.25, MONTE[1] - 0.2, chao(MONTE[0], MONTE[1]) + 0.55 * s.monte], cor: '#c4643c', larg: 4 });
      FX.push({ tipo: 'poeira', p: [MONTE[0] - 0.4, MONTE[1] - 0.3, chao(MONTE[0], MONTE[1]) + 0.2], t, semente: 11 });
      FOCO.trator = rp.boca;
    }
    monte(s.monte);
    // 2. favo: misturador, paredes impressas e os robôs-aranha
    const saidaMix = misturador(t, s.mixGira);
    paredesFavo(s, t);
    s.bots.forEach((b, r) => {
      const topo = roboAranha(b.x, b.y, b.dir + r, t, b.imprime, r, b.despeja);
      mangueira(topo, saidaMix, '#2a2140', 1);
      if (b.borrifa) FX.push({ tipo: 'poeira', p: [b.x, b.y, ZF + 0.05], t, semente: r });
      if ((b.imprime || b.despeja) && r === 0) FOCO.trator = [b.x, b.y, ZS + 0.1];
    });
    // 3. paredes, portal, bomba e a lança
    const temBloco = s.sacosU > 0 || s.sacosFim || s.balao > 0 || s.mobilia || s.corte > 0;
    if (temBloco) BLOCO = [0, 0, ZF + 0.5];
    paredeSacos(s);
    MARCA = { r: [0, -1, 0] }; portal(s); MARCA = null;
    const bm = bomba(t, s.bombaLig);
    if (temBloco && s.lancaP && Math.hypot(s.lancaP.x, s.lancaP.y) < RI) MARCA = 'dentro';
    const L = lanca(s, t);
    MARCA = null;
    if (L && s.mastro > 0.98 && s.bombaLig) mangueiraAerea(bm, soma(L.topo, [0, 0, 0.1]), 0.35);
    if (L && L.ponta && !s.sacosFim) FOCO.trator = L.ponta;
    if (L && s.gancho != null && L.carro) FOCO.trator = L.carro;
    // 4. cúpula (bloco: casca por fora, balão e móveis por dentro)
    interior(s, t);
    if (s.balao > 0 && s.murcha < 1) balao(s.balao, s.murcha, t);
    casca(s);
    soprador(s, t);
    esteiraCupula(s, t);
    if (s.jogando && s.alvoCasca) FOCO.trator = s.alvoCasca;
    if (s.soprando && s.balao > 0 && s.balao < 1) FOCO.trator = [0, 0, ZW + HB * s.balao * 0.6];
    lonaDobrada(s.lona);
    // 5. entrada em zigue-zague
    const opZ = s.raiox > 0 ? lerp(1, 0.38, s.raiox) : 0;
    for (let i = 0; i < s.zItens; i++) itemZ(ITENS_Z[i], opZ);
    pilhaSacos(s.resta);
    raios(t, s.raios);
    sirene(s, t);
    pessoas(t, s);
    return {};
  }

  // ---------------------------------------------------------------- colonos (nomes de verdade), a Vega e a Dra. Lia
  const CORES = ['#e2603b', '#3f8efc', '#4ed37a', '#9b59b6', '#e04f5f'];
  const VEGA = 5, LIA = 6;
  function atores() {
    const cs = OB.colonos.slice(0, 5).map((c, i) => ({ nome: c.nome, cor: CORES[i % CORES.length] }));
    while (cs.length < 5) cs.push({ nome: ['Rex', 'Bia', 'Teo', 'Nina', 'Caio'][cs.length], cor: CORES[cs.length] });
    return [...cs, { nome: 'Cmdt. Vega', cor: '#ffc83d' }, { nome: 'Dra. Lia', cor: '#00b8a9' }];
  }
  const lerpAng = (a, b, k) => a + angN(b - a) * clamp(k);
  const velDe = (q) => clamp((6 * q * (1 - q)) / 1.5 * 1.3, 0, 1);
  const FASES = { raspar: [0.2, 0.8], favo: [0.08, 0.7], sacos: [0.08, 0.8, 0.94], cupula: [0.04, 0.2, 0.78, 0.97], zigue: [0.03, 0.72], dosimetro: [0.02, 0.74], simulado: [], voo: [] };
  const segDe = (id, k) => (FASES[id] || []).filter((b) => k >= b).length;
  const olharP = (x, y, p) => Math.atan2(p[1] - y, p[0] - x);
  const noArco = (ang, rr) => [Math.cos(ang) * rr, Math.sin(ang) * rr];

  // simulado: cada um sai do lugar onde estava trabalhando e corre pelo zigue-zague até o seu cantinho lá dentro
  const LUGAR_SIM = [[3.4, 0.9, 'pa'], [-3.2, 1.0, 'chave'], [2.2, 2.6, 'tablet'], [-2.6, -1.4, 'martelar'], [1.6, -4.6, 'agachar'], [-0.6, -4.3, 'tablet'], [0.2, -0.3, 'tablet']];
  const DENTRO_SIM = [[-0.55, 0.45], [0.45, 0.6], [-0.45, -0.15], [0.62, -0.05], [0.05, 0.5], [0.3, 0.2], [0.15, -0.25]];
  const ORDEM_SIM = [4, 5, 3, 0, 2, 1];   // quem está mais perto da porta sai na frente
  function corridaSim(i, s0) {
    const de = LUGAR_SIM[i], para = DENTRO_SIM[i];
    const pts = rota([de[0], de[1]], para, { paredeAlta: true, corredor: true });
    return trilha(pts);
  }
  let CORRIDAS = null;
  const V_CORRE = 1.35;   // unidades por segundo (correndo)
  function prepCorridas() {
    if (CORRIDAS) return CORRIDAS;
    const e = E('simulado');
    if (!e) return (CORRIDAS = []);
    CORRIDAS = [];
    ORDEM_SIM.forEach((i, n) => {
      const tr = corridaSim(i), t0 = e.ini + 1.2 + n * 0.85;
      CORRIDAS[i] = { tr, t0, t1: t0 + tr.L / V_CORRE };
    });
    return CORRIDAS;
  }

  const DEMARC = { 5: 0, 1: 2, 6: 4, 3: 6 };   // quem demarca → primeira estaca (Vega, colono 1, Lia, colono 3)
  const estacaP = (j) => { const g = PHD + (j * TAU) / 8; return [...noArco(g, RD - 0.3), g]; };
  function alvo(id, k, i, t, s) {
    const e = E(id) || { ini: 0, fim: 1 }, dur = e.fim - e.ini;
    const rr = { x: 0, y: 0, a: 'parar', o: 0, mov: null, livre: false, item: null };
    const no = (xx, yy, a, o) => { rr.x = xx; rr.y = yy; rr.a = a; rr.o = o == null ? Math.atan2(-yy, -xx) : o; rr.mov = null; return rr; };
    if (id === 'abertura') {
      const lug = [[-1.6, -3.95, 'tablet'], [-0.7, -4.2, 'parar'], [0.3, -4.25, 'acenar'], [1.3, -4.05, 'parar'], [2.2, -3.85, 'tablet']][i];
      if (DEMARC[i] != null) { const p = estacaP(DEMARC[i]); no(p[0], p[1], 'tablet', p[2] + Math.PI); }
      else no(lug[0], lug[1], lug[2], Math.PI / 2);
    } else if (id === 'raspar') {
      if (DEMARC[i] != null && k < 0.2) {   // demarcação: finca uma estaca, anda pelo arco e finca a outra
        const jA = DEMARC[i], A = estacaP(jA), B = estacaP(jA + 1);
        if (k < 0.065) no(A[0], A[1], 'martelar', A[2]);
        else if (k < 0.165) {
          const q = suave3((k - 0.065) / 0.1), g = lerp(A[2], B[2], q), p = noArco(g, RD - 0.3);
          no(p[0], p[1], 'andar', g + Math.PI / 2); rr.mov = { passo: (g - A[2]) * (RD - 0.3), v: velDe((k - 0.065) / 0.1) };
        } else no(B[0], B[1], 'martelar', B[2]);
        rr.livre = true;
      } else if (i === VEGA || i === LIA) {
        const lug = i === VEGA ? [3.7, -3.35, 'tablet'] : [-3.75, -3.1, 'parar'];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [s.raspG.x, s.raspG.y]));
      } else {   // fora da fita, acompanhando o raspador
        const lug = [[-2.6, -4.05, 'parar'], [-0.6, -4.2, 'tablet'], [1.4, -4.1, 'sinalizar'], [-4.2, -0.6, 'parar'], [-4.7, 2.9, 'tablet']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [s.raspG.x, s.raspG.y]));
      }
    } else if (id === 'favo') {
      if (k < 0.08) {   // arrancam as estacas
        const j = [1, 2, 3, 5, 6, 7, 0][i], p = noArco(PHD + (j * TAU) / 8, RD + 0.3);
        no(p[0], p[1], 'agachar', PHD + (j * TAU) / 8 + Math.PI);
      } else if (i === 0 || i === 1) {   // operam o misturador e jogam regolito na boca dele
        no(MIX[0] + 0.3 + i * 0.5, MIX[1] - 0.75 - i * 0.1, i ? 'tablet' : 'pa', i ? Math.PI / 2 : 2.2);
      } else {
        const lug = [null, null, [2.35, -1.1, 'tablet'], [1.5, 2.1, 'parar'], [-2.1, -1.9, 'agachar'], [2.3, 0.6, 'parar'], [-0.5, 2.4, 'tablet']][i];
        no(lug[0], lug[1], k > 0.7 && i === 4 ? 'pa' : lug[2]);
      }
    } else if (id === 'sacos') {
      const L = lancaEm(s.sacosU);
      if (k < 0.8 && i <= 2) {   // cada um no seu trecho da parede: trabalha quando a lança passa por ali
        const angC = PHD + [1.75, 3.55, 5.0][i], rS = RO + [0.34, 0.36, 0.34][i], p = noArco(angC, rS);
        let topo = null, perto = false;   // o saco mais alto já pronto embaixo dele
        for (let j = 0; j < Math.min(L.i, SACOS.length); j++) {
          const sc = SACOS[j], da = angN(angC - (sc.a0 + sc.a1) / 2), meia = (sc.a1 - sc.a0) / 2 + 0.05;
          if (Math.abs(da) < meia) { topo = sc.z0 + HS; perto = j >= L.i - 2; }
        }
        const lancaPerto = Math.abs(angN(L.ang - angC)) < 0.9 && s.sacosU > 0;
        if (i < 2) {
          no(p[0], p[1], perto || lancaPerto ? 'martelar' : 'sinalizar', angC + Math.PI);
          rr.socaZ = topo || ZF + 0.02;
          if (!(perto || lancaPerto)) rr.a = 'parar';
        } else {
          no(p[0], p[1], lancaPerto ? 'agachar' : 'parar', angC + Math.PI);
          rr.rolo = true;
        }
      } else if (k < 0.8 && (i === 3 || i === 4)) {   // abastecem a bomba com a pá
        const lug = [[3.15, 0.95], [3.9, 0.75]][i - 3];
        no(lug[0], lug[1], 'pa', olharP(lug[0], lug[1], BOMBA));
      } else if (k >= 0.8) {   // o portal: dois guiam com as mãos, o resto olha
        const lug = [[-0.62, -2.05, 'sinalizar'], [0.62, -2.1, 'chave'], [1.6, -2.6, 'parar'], [2.7, -1.6, 'parar'], [3.1, -0.6, 'tablet'], [0.05, -2.75, 'tablet'], [-1.6, -2.4, 'parar']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, -1.6]));
      } else {
        const lug = i === VEGA ? [0.1, -2.6, 'tablet'] : [-2.3, -1.2, 'parar'];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, 0]));
      }
    } else if (id === 'cupula') {
      if (k < 0.04) {
        const lug = [[-0.6, -2.6, 'sinalizar'], [0.7, -2.6, 'parar'], [2.4, -1.6, 'parar'], [2.6, -0.6, 'tablet'], [2.4, 1.0, 'parar'], [-0.9, -3.0, 'tablet'], [-2.5, -1.1, 'parar']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, 0]));
      } else if (k < 0.2) {   // prendem a manga do soprador e olham o balão subir
        const lug = [[-0.42, -2.0, 'chave'], [0.52, -2.05, 'chave'], [-2.35, 0.2, 'parar'], [2.4, -1.4, 'parar'], [2.2, 1.4, 'acenar'], [-1.3, -2.75, 'tablet'], [-2.2, -1.3, 'parar']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, 0]));
      } else if (k < 0.78) {   // dois acompanham a esteira alisando a casca com a pá; os outros fora do caminho
        if (i === 0 || i === 1) {
          const g = PSI0 + (s.cobre / NA) * TAU - (i ? 0.75 : 0.45), p = noArco(g, RO + 0.42);
          no(p[0], p[1], 'pa', g + Math.PI);
          if (Math.floor(t * 3 + i) % 3 === 0) { rr.a = 'andar'; rr.o = g + Math.PI / 2; rr.mov = { passo: g * (RO + 0.42), v: 0.4 }; }
        } else {
          const lug = [null, null, [-3.6, 1.8, 'parar'], [3.9, -1.6, 'tablet'], [3.6, 2.9, 'parar'], [-0.2, -4.0, 'tablet'], [-3.9, -0.5, 'parar']][i];
          no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, 0]));
        }
      } else {   // o balão sai pela porta: dois puxam a lona, os outros olham
        const lug = [[-0.35, -2.15, 'carregar'], [-0.95, -2.75, 'carregar'], [0.9, -2.7, 'parar'], [1.6, -2.4, 'tablet'], [-1.5, -2.3, 'parar'], [0.2, -3.2, 'tablet'], [-2.3, -1.3, 'parar']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0, -1.7]));
      }
    } else if (id === 'zigue') {
      if (k < 0.03) {
        no(...[[2.3, -3.9], [2.0, -3.6], [1.6, -3.4], [1.1, -3.5], [0.4, -3.4], [-1.0, -3.6], [2.75, -3.75]][i], 'parar');
      } else if (k < 0.72) corrente(i, t, s, rr);
      else if (i === VEGA) {   // Vega entra fazendo as curvas
        const pts = [[-0.6, -4.1], [0.8, -3.75], CORR[3], CORR[2], CORR[1], [0, -1.3], [-0.2, -0.4]];
        const tr = trilha(pts), q = clamp((k - 0.8) / 0.19), d = q * tr.L;
        if (k < 0.8) no(-0.6, -4.1, 'tablet', Math.PI / 2);
        else if (q < 1) { const p = tr.em(d); no(p.x, p.y, 'andar', p.dir); rr.mov = { passo: d, v: velDe(q) * 0.9 + 0.1 }; }
        else no(-0.2, -0.4, 'parar', Math.PI / 2);
        rr.livre = k >= 0.8;
      } else {
        const lug = [[-1.4, -4.1, 'parar'], [-0.9, -4.6, 'tablet'], [1.9, -4.3, 'parar'], [2.4, -3.7, 'parar'], [-1.9, -3.6, 'tablet'], null, [2.95, -3.9, 'parar']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0.4, -2.6]));
      }
    } else if (id === 'dosimetro') {
      if (i === LIA) {
        rr.livre = k >= 0.3;
        if (k < 0.3) no(LIA_PTS[0][0], LIA_PTS[0][1], 'tablet', olharP(...LIA_PTS[0], [0.8, -2.8]));
        else {
          const q = clamp((k - 0.3) / 0.42), d = q * LIA_TRILHA.L, p = LIA_TRILHA.em(d);
          if (q < 1) { no(p.x, p.y, 'andar', p.dir); rr.mov = { passo: d, v: velDe(q) * 0.85 + 0.15 }; }
          else no(p.x, p.y, 'tablet', Math.PI / 2);
        }
        rr.dosimetro = true;
      } else if (k < 0.74) {
        const lug = [[2.5, -3.9, 'parar'], [2.4, -4.55, 'tablet'], [-0.4, -4.2, 'parar'], [-1.1, -3.9, 'parar'], [1.35, -4.75, 'agachar'], [-0.1, -4.75, 'tablet']][i];
        no(lug[0], lug[1], lug[2], olharP(lug[0], lug[1], [0.8, -3.2]));
      } else { const lug = LUGAR_SIM[i]; no(lug[0], lug[1], lug[2]); }
    } else if (id === 'simulado') {
      prepCorridas();
      if (i === LIA) { no(DENTRO_SIM[LIA][0], DENTRO_SIM[LIA][1], 'tablet', Math.PI / 2); rr.livre = true; }
      else {
        const C = CORRIDAS[i], tt = t;
        rr.livre = true;
        if (!C || tt < C.t0) { const lug = LUGAR_SIM[i]; no(lug[0], lug[1], lug[2]); if (C && tt > C.t0 - 0.6) { rr.a = 'parar'; rr.o = olharP(lug[0], lug[1], [0, -1.6]); } }
        else if (tt < C.t1) { const d = (tt - C.t0) * V_CORRE, p = C.tr.em(d); no(p.x, p.y, 'andar', p.dir); rr.mov = { passo: d, v: 1 }; }
        else { const p = DENTRO_SIM[i]; no(p[0], p[1], 'agachar', olharP(p[0], p[1], [0, 0]) + Math.PI); }
      }
    } else {   // voo e convite: na frente do abrigo, comemorando
      no(-1.0 + (i % 4) * 0.62, -3.75 - Math.floor(i / 4) * 0.5, i === LIA ? 'acenar' : 'festa', Math.PI / 2);
    }
    return rr;
  }
  // corrente humana: Lia no palete, quatro colonos no meio e o último assentando
  const BZ = { x0: -0.86, x1: 1.66, y0: -3.56, Lb: 2.52, Lr: 1.62 };   // borda de fora do corredor (embaixo e à direita)
  const naBorda = (u) => (u <= BZ.Lb ? [BZ.x0 + u, BZ.y0] : [BZ.x1, BZ.y0 + (u - BZ.Lb)]);
  function uDe(it2) {   // ponto da borda de fora mais perto do item
    const c = centroItem(it2), ub = clamp(c[0] - BZ.x0, 0, BZ.Lb), ur = BZ.Lb + clamp(c[1] - BZ.y0, 0, BZ.Lr);
    const db = Math.hypot(c[0] - (BZ.x0 + ub), c[1] - BZ.y0), dr = Math.hypot(c[0] - BZ.x1, c[1] - (BZ.y0 + ur - BZ.Lb));
    return db <= dr ? ub : ur;
  }
  function uBruto(s, tt) {
    let i = s.zTau.findIndex((x) => x > tt);
    if (i < 0) i = NZ - 1;
    const ant = ITENS_Z[Math.max(0, i - 1)], t0 = i ? s.zTau[i - 1] : s.zTau[0] - 1, q = suave3(clamp((tt - t0) / Math.max(0.05, s.zTau[i] - t0)));
    return lerp(uDe(ant), uDe(ITENS_Z[i]), q);
  }
  function correnteEm(s, tt) {
    // quem assenta fica do lado de fora do corredor (de frente para a pilha) e desliza pela borda; a posição é a média
    // dos próximos/últimos itens, para não ficar indo e voltando a cada saco (o último pulo do saco vai pelo ar)
    let u = 0, n = 0;
    for (let d = -1.2; d <= 1.21; d += 0.2) { u += uBruto(s, tt + d); n++; }
    const P = naBorda(u / n), Lp = [PILHA[0] - 0.55, PILHA[1] + 0.55];
    return { P, Lp, elo: (j) => [lerp(Lp[0], P[0], j / 5), lerp(Lp[1], P[1], j / 5)] };
  }
  function corrente(i, t, s, rr) {
    const C = correnteEm(s, s.t);
    const j = i === LIA ? 0 : i === VEGA ? -1 : i + 1;
    if (j < 0) { rr.x = -0.75; rr.y = -3.85; rr.a = 'tablet'; rr.o = olharP(-0.75, -3.85, C.P); return; }
    const p = C.elo(j), prox = C.elo(Math.min(5, j + 1)), antp = C.elo(Math.max(0, j - 1));
    rr.x = p[0]; rr.y = p[1];
    // vira para quem passa e para quem recebe (balança o tronco)
    const vai = Math.sin(t * 9 + j * 1.3) > 0;
    rr.o = j === 5 ? olharP(p[0], p[1], centroItem(ITENS_Z[Math.min(NZ - 1, s.zItens)])) : olharP(p[0], p[1], vai ? prox : antp);
    rr.a = 'carregar';
  }
  function itensVoando(s, t, maos) {   // os sacos indo de mão em mão até o lugar
    const tt = s.t;
    ITENS_Z.forEach((it, i) => {
      const tf = s.zTau[i], t0 = tf - HOP * NHOP;
      if (tt < t0 || tt >= tf) return;
      const h = Math.min(NHOP - 1, Math.floor((tt - t0) / HOP)), q = (tt - t0) / HOP - h;
      const C = correnteEm(s, tt), topoPilha = [PILHA[0], PILHA[1], chao(PILHA[0], PILHA[1]) + 0.5];
      const mao = (j) => { const p = C.elo(j); return [p[0], p[1], zc(p[0], p[1]) + 0.98]; };
      const pts = [topoPilha, mao(0), mao(1), mao(2), mao(3), mao(4), mao(5), [...centroItem(it).slice(0, 2), it.z0 + it.h / 2]];
      const a = pts[h], b = pts[h + 1], p = lerp3(a, b, suave3(q));
      p[2] += Math.sin(q * Math.PI) * (h === NHOP - 1 ? 0.12 : 0.22);
      if (it.tipo === 'saco') sacoReto([p[0] - 0.2, p[1] - 0.12, p[0] + 0.2, p[1] + 0.12], p[2] - 0.1, 0.22, 0);
      else caixa3(p[0] - 0.3, p[1] - 0.2, p[2] - 0.04, p[0] + 0.3, p[1] + 0.2, p[2] + 0.04, '#8f8a9e', { topo: '#a7a2b5' });
      if (h === NHOP - 1 && q > 0.85) FX.push({ tipo: 'impacto', p: [...centroItem(it).slice(0, 2), it.z0], k: (q - 0.85) / 0.15 });
    });
  }

  // ---- posição de cada colono, sem teleporte:
  // posBruta: o alvo do roteiro; quando muda de fase, anda (pela rota) a partir de onde ele REALMENTE estava
  // (mesmo que a caminhada anterior não tivesse terminado). posFinal: um filtro que persegue a posição bruta
  // com velocidade máxima, para que nenhum salto pequeno que sobrar vire teleporte.
  const V_MAX = 2.1, JANELA = 0.6, PASSO_F = 1 / 30;
  function posBruta(i, t, s, prof) {
    const { e, k } = etapaEm(t), idx = OB.etapas.indexOf(e);
    let a = alvo(e.id, k, i, t, s);
    if (e.id === 'abertura' || prof > 8) return a;
    const seg = segDe(e.id, k), bordas = FASES[e.id] || [];
    const kIni = seg ? bordas[seg - 1] : 0, tIni = e.ini + kIni * (e.fim - e.ini);
    if (t - tIni > 7.2) return a;   // a caminhada de entrada já acabou
    if (!seg && idx === 0) return a;
    const tAnt = tIni - 1e-3, antes = posBruta(i, tAnt, estadoAnt(tAnt), (prof || 0) + 1);
    const dd = Math.hypot(a.x - antes.x, a.y - antes.y);
    if (dd < 0.02) return a;
    if (!a.livre) {
      const pts = rota([antes.x, antes.y], [a.x, a.y], s), Ld = comprimento(pts), dur = clamp(Ld / 1.05, 0.8, 7), q = (t - tIni) / dur;
      if (q < 1) {
        const tr = trilha(pts), e2 = suave3(q), p = tr.em(e2 * Ld);
        const olhar = q < 0.12 ? lerpAng(antes.o, p.dir, q / 0.12) : q > 0.88 ? lerpAng(p.dir, a.o, (q - 0.88) / 0.12) : p.dir;
        a = { ...a, x: p.x, y: p.y, a: a.a === 'carregar' ? 'carregar' : 'andar', o: olhar, mov: { passo: Ld * e2, v: velDe(q) } };
      }
    } else {   // alvo que se mexe sozinho: chega nele andando em linha (são trechos curtos)
      const dur = clamp(dd / 0.85, 0.4, 2.6), q = (t - tIni) / dur;
      if (q < 1) {
        const e2 = suave3(q), x = lerp(antes.x, a.x, e2), y = lerp(antes.y, a.y, e2);
        a = { ...a, x, y, a: 'andar', o: Math.atan2(a.y - antes.y, a.x - antes.x), mov: { passo: dd * e2, v: velDe(q) } };
      }
    }
    return a;
  }
  function suavePassos(t) {   // estados dos instantes da janela do filtro (um só para os 7 colonos)
    const n = Math.round(JANELA / PASSO_F), l = [];
    for (let j = n; j >= 1; j--) { const tt = t - j * PASSO_F; if (etapaEm(tt).e.id !== 'abertura') l.push([tt, estadoAnt(tt)]); }
    return l;
  }
  function posFinal(i, t, s, passos) {
    const a = posBruta(i, t, s, 0);
    if (etapaEm(t).e.id === 'abertura' || !passos.length) return a;
    let p = null, andou = 0;
    for (const [tt, ss] of passos) {
      const b = posBruta(i, tt, ss, 0);
      if (!p) { p = [b.x, b.y]; continue; }
      const dx = b.x - p[0], dy = b.y - p[1], d = Math.hypot(dx, dy), m = Math.min(d, V_MAX * PASSO_F);
      if (d > 1e-6) { p[0] += (dx / d) * m; p[1] += (dy / d) * m; andou += m; }
    }
    const dx = a.x - p[0], dy = a.y - p[1], d = Math.hypot(dx, dy), m = Math.min(d, V_MAX * PASSO_F);
    if (d > 1e-6) { p[0] += (dx / d) * m; p[1] += (dy / d) * m; }
    const atraso = Math.hypot(a.x - p[0], a.y - p[1]);
    if (atraso < 0.01) return a;
    const r = { ...a, x: p[0], y: p[1] };
    if (atraso > 0.06) { r.a = a.a === 'carregar' ? 'carregar' : 'andar'; r.o = Math.atan2(dy, dx); r.mov = { passo: t * 1.6, v: 1 }; }
    return r;
  }
  function pessoas(t, s) {
    const { e, k } = etapaEm(t), idx = OB.etapas.indexOf(e), lista = atores();
    if (e.id === 'zigue' && k >= 0.03 && k < 0.72) itensVoando(s, t);
    const passos = suavePassos(t);
    lista.forEach((c, i) => {
      const sem = i * 1.7;
      let a = posFinal(i, t, s, passos);
      const dentro = Math.hypot(a.x, a.y) < RI && (s.paredeAlta || s.sacosU > 0 || s.sacosFim);
      if (dentro) MARCA = 'dentro';
      ULTIMA_CAIXA = null;
      const z = zc(a.x, a.y), cabeca = pessoa(a.x, a.y, z, c.cor, a.o, a.a, t, sem, a.mov);
      if (a.rolo) { const m = soma([a.x, a.y, z], [Math.cos(a.o) * 0.28, Math.sin(a.o) * 0.28, 0.62]); cilindro(soma(m, [0, 0, -0.06]), soma(m, [0, 0, 0.06]), 0.09, 8, '#9aa0b5', { tampa: '#c9ced9' }); }
      if (a.dosimetro) dosimetroNaMao(a, z, t, s);
      if (a.a === 'martelar' && e.id === 'sacos') {   // o socador: cabo comprido e a base pesada no saco
        const bate = Math.abs(Math.sin(t * 6 + sem)), dx = Math.cos(a.o), dy = Math.sin(a.o);
        const zs = a.socaZ || ZF + HS, topo = [a.x + dx * 0.3, a.y + dy * 0.3, Math.max(z + 0.95, zs + 0.5) + bate * 0.15], baixo = [a.x + dx * 0.52, a.y + dy * 0.52, zs + 0.03 + bate * 0.15];
        viga(topo, baixo, 0.025, '#8f6a45');
        caixa3(baixo[0] - 0.06, baixo[1] - 0.06, baixo[2] - 0.04, baixo[0] + 0.06, baixo[1] + 0.06, baixo[2] + 0.02, '#4a4466');
      }
      MARCA = null;
      TAGS.push({ p: cabeca, nome: c.nome, cor: c.cor });
      FOCO.pessoas[i] = soma(cabeca, [0, 0, -0.6]);
      (FOCO.pes || (FOCO.pes = []))[i] = [a.x, a.y];
    });
  }
  function estadoAnt(tc) { return estado(tc); }
  function dosimetroNaMao(a, z, t, s) {
    const dx = Math.cos(a.o), dy = Math.sin(a.o), m = [a.x + dx * 0.3, a.y + dy * 0.3, z + 0.82];
    caixa3(m[0] - 0.06, m[1] - 0.06, m[2] - 0.04, m[0] + 0.06, m[1] + 0.06, m[2] + 0.05, '#ffc83d', { topo: '#e0a920' });
    viga(soma(m, [0.04, 0, 0.05]), soma(m, [0.04, 0, 0.2]), 0.012, '#2a2140');
    const alto = s.dose > 0.5;
    if (alto ? Math.floor(t * 7) % 2 : true) FX.push({ tipo: 'brilho', p: soma(m, [0, 0, 0.07]), cor: alto ? '#ff4d4d' : '#4ed37a', r: alto ? 2.6 : 1.4 });
    S.liaMao = m;
  }

  // ---------------------------------------------------------------- câmera
  const PLANOS_A = {
    abertura: { tx: 0.2, ty: -0.6, tz: ZF + 0.8, zoom: 27, pitch: 0.42 },
    raspar: { tz: 0.7, zoom: 25, pitch: 0.55 },
    favo: { tx: 0.2, ty: -0.5, tz: ZS, zoom: 36, pitch: 0.62 },
    sacos: { tz: ZF + 0.6, zoom: 33, pitch: 0.5 },
    cupula: { tz: ZW + 0.2, zoom: 29, pitch: 0.42 },
    zigue: { tx: 0.45, ty: -2.6, tz: ZF + 0.5, zoom: 40, pitch: 0.55, frente: true },
    dosimetro: { tx: 0.6, ty: -2.6, tz: ZF + 0.5, zoom: 44, pitch: 0.5, frente: true },
    simulado: { tx: 0.2, ty: -1.6, tz: ZF + 0.6, zoom: 30, pitch: 0.55, frente: true },
    voo: { tx: 0.1, ty: -1.2, tz: ZF + 0.9, zoom: 25, pitch: 0.36 },
    convite: { tx: 0.1, ty: -1.2, tz: ZF + 0.9, zoom: 26, pitch: 0.42 },
  };
  const CLOSES_A = {
    raspar: { alvo: 'trator', zoom: 58, de: 0.42, ate: 0.58, pitch: 0.32 },
    favo: { alvo: 'trator', zoom: 62, de: 0.3, ate: 0.46, pitch: 0.58 },
    sacos: { alvo: 'trator', zoom: 66, de: 0.33, ate: 0.5, pitch: 0.3 },
    cupula: { alvo: 'trator', zoom: 52, de: 0.42, ate: 0.58, pitch: 0.3 },
  };
  const YAW_FRENTE = Math.PI + 0.35;   // olhando de -y (a entrada de frente), um pouco de lado
  function planoDeA(id, s, k) {
    const p = { tx: 0, ty: 0, yaw: 0, ...(PLANOS_A[id] || PLANOS_A.voo) };
    if (id === 'raspar' && s.raspG) { p.tx = s.raspG.x * 0.4; p.ty = s.raspG.y * 0.4; }
    if (id === 'sacos' && k > 0.8) { p.tx = 0.3; p.ty = -1.4; p.zoom = 40; }
    if (id === 'cupula' && s.carroP && s.jogando) { p.tx = s.carroP.x * 0.25; p.ty = s.carroP.y * 0.25; }
    if (id === 'cupula' && k > 0.78) { p.zoom = 36; p.ty = -0.4; }
    if (id === 'dosimetro' && s && s.liaP) { p.tx = lerp(0.6, s.liaP.x, 0.6); p.ty = lerp(-2.6, s.liaP.y, 0.6); if (k > 0.6) p.zoom = 38; }
    if (p.frente) {   // gira a câmera para ver a entrada de frente, compensando o giro lento do motor
      const e = E(id), tt = e ? e.ini + (e.fim - e.ini) * k : 0;
      p.yaw = angN(YAW_FRENTE + k * 0.25 - (0.75 + tt * 0.045));
    }
    return p;
  }

  // ---------------------------------------------------------------- painéis por cima da cena
  const PX0 = W - 430, PY0 = 660, PW = 380, PH = 430;
  function painelParede(al, t) {   // corte da parede: 1 metro de regolito segurando a radiação
    if (al <= 0) return;
    ctx.save(); ctx.globalAlpha = al;
    caixa(PX0 - 12, PY0 - 70, PW + 24, PH + 80, 0.92, COR.ouro);
    texto('CORTE DA PAREDE', PX0 + PW / 2, PY0 - 36, 20, '#ffffff', { contorno: false });
    const x0 = PX0 + 150, w = 120, y0 = PY0 + 40;
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#d9c49c' : '#cdb68c'; ctx.fillRect(x0, y0 + i * 48, w, 44); ctx.fillStyle = '#c9ced9'; ctx.fillRect(x0 + 6, y0 + i * 48 - 3, w - 12, 3); }
    texto('1 METRO', x0 + w / 2, y0 + 360, 22, COR.ouro, { contorno: true });
    ctx.fillStyle = COR.ouro; ctx.fillRect(x0, y0 + 336, w, 4);
    texto('LÁ FORA', PX0 + 64, y0 + 10, 14, '#ff8a8a', { contorno: true });
    texto('LÁ DENTRO', PX0 + PW - 60, y0 + 10, 14, '#8fe6ff', { contorno: true });
    for (let n = 0; n < 4; n++) {   // partículas entrando e parando dentro da parede
      const q = (t * 0.6 + n / 4) % 1, y = y0 + 50 + n * 72;
      const x = lerp(PX0 + 20, x0 + w * (0.35 + 0.15 * (n % 3)), Math.min(1, q * 1.4));
      ctx.fillStyle = '#ff5ad2'; ctx.fillRect(Math.round(x) - 10, y - 4, 20, 8);
      ctx.fillRect(Math.round(x) - 22, y - 2, 12, 4);
      if (q > 0.72) { ctx.globalAlpha = al * (1 - (q - 0.72) / 0.28); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) + 6, y - 9, 6, 18); ctx.globalAlpha = al; }
    }
    texto('BARRADA!', x0 + w / 2, y0 + 400, 18, '#4ed37a', { contorno: true });
    ctx.restore();
  }
  function painelZigue(al, t) {   // vista de cima: raio reto bate, gente faz a curva
    if (al <= 0) return;
    ctx.save(); ctx.globalAlpha = al;
    caixa(PX0 - 12, PY0 - 70, PW + 24, PH + 80, 0.92, COR.agua);
    texto('VISTA DE CIMA', PX0 + PW / 2, PY0 - 36, 20, '#ffffff', { contorno: false });
    const sx = (x) => PX0 + 120 + x * 150, sy = (y) => PY0 + 40 + (-1.45 - y) * 190;
    ctx.fillStyle = '#d9c49c';
    for (const pw of PAREDES) { const [x0, y0, x1, y1] = pw.r; ctx.fillRect(sx(x0), sy(y1), (x1 - x0) * 150, (y1 - y0) * 190); }
    ctx.fillStyle = '#a45a39'; ctx.fillRect(sx(-0.9), sy(-1.45), 1.8 * 150, 18);   // a parede do abrigo
    texto('ABRIGO', sx(0) + 30, sy(-1.45) - 14, 14, '#ffffff', { contorno: true });
    texto('SAÍDA', sx(0.8), sy(-3.2) + 40, 14, '#ffffff', { contorno: true });
    // o raio: reto, bate e para
    const q = (t * 0.7) % 1.3, ya = sy(-3.6), yb = sy(-2.06);
    ctx.fillStyle = '#ff5ad2';
    const yr = lerp(ya, yb, Math.min(1, q));
    ctx.fillRect(sx(0.8) - 3, Math.min(ya, yr), 6, Math.abs(ya - yr));
    if (q > 1) { ctx.fillStyle = '#ffffff'; ctx.fillRect(sx(0.8) - 14, yb - 4, 28, 8); texto('X', sx(0.8), yb - 22, 22, '#ff5ad2', { contorno: true }); }
    // a pessoa: pontinhos verdes fazendo a curva
    const trilhaP = [[0.8, -3.6], [0.8, -2.3], [0, -2.3], [0, -1.5]];
    ctx.fillStyle = '#4ed37a';
    for (let i = 0; i < trilhaP.length - 1; i++) {
      const [a, b] = [trilhaP[i], trilhaP[i + 1]];
      for (let w = 0; w <= 1; w += 0.12) ctx.fillRect(Math.round(sx(lerp(a[0], b[0], w))) - 3, Math.round(sy(lerp(a[1], b[1], w))) - 3, 6, 6);
    }
    texto('RAIO: SÓ RETO', PX0 + PW / 2, PY0 + PH - 26, 16, '#ff8ae0', { contorno: true });
    texto('GENTE: FAZ A CURVA', PX0 + PW / 2, PY0 + PH + 2, 16, '#8af0a8', { contorno: true });
    ctx.restore();
  }
  function painelDosimetro(al, t, s) {   // o aparelho grande: ponteiro, barras e o som
    if (al <= 0) return;
    ctx.save(); ctx.globalAlpha = al;
    const alto = s.dose > 0.5, cor = s.dose > 0.5 ? COR.alerta : s.dose > 0.15 ? COR.ouro : COR.ok;
    caixa(PX0 - 12, PY0 - 70, PW + 24, PH + 40, 0.94, cor);
    texto('DOSÍMETRO', PX0 + PW / 2, PY0 - 36, 22, '#ffffff', { contorno: false });
    ctx.fillStyle = '#e0a920'; ctx.fillRect(PX0 + 40, PY0, PW - 80, PH - 70);
    ctx.fillStyle = '#1a1430'; ctx.fillRect(PX0 + 64, PY0 + 24, PW - 128, 150);
    const n = 10, on = Math.round(s.dose * n + (alto ? Math.sin(t * 20) * 0.6 : 0));
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < on ? (i > 6 ? '#ff4d4d' : i > 3 ? '#ffc83d' : '#4ed37a') : '#2e2850';
      ctx.fillRect(PX0 + 80 + i * 22, PY0 + 140 - i * 10, 16, 20 + i * 10);
    }
    texto(alto ? 'NÍVEL ALTO' : s.dose > 0.15 ? 'CAINDO...' : 'NÍVEL BAIXO', PX0 + PW / 2, PY0 + 210, 22, '#2a2140', { contorno: false });
    texto(alto ? 'LÁ FORA' : s.dose > 0.15 ? 'NA CURVA' : 'LÁ DENTRO', PX0 + PW / 2, PY0 + 250, 18, '#4a4466', { contorno: false });
    if (alto && Math.floor(t * 7) % 2) texto('BIP! BIP! BIP!', PX0 + PW / 2, PY0 + PH - 10, 34, '#ff4d4d');
    if (!alto && s.dose <= 0.15) texto('... SILÊNCIO', PX0 + PW / 2, PY0 + PH - 10, 30, '#8af0a8');
    ctx.restore();
  }
  function sobreCena(t, s) {
    const { e, k } = etapaEm(t), entra = (a, b) => clamp((k - a) / 0.04) * (1 - clamp((k - b) / 0.04));
    if (e.id === 'sacos') painelParede(entra(0.55, 0.78), t);
    if (e.id === 'zigue') painelZigue(entra(0.74, 0.97), t);
    if (e.id === 'dosimetro') painelDosimetro(entra(0.04, 0.97), t, s);
    if (e.id === 'simulado' && s.alarme > 0) {   // céu vermelho de tempestade solar
      ctx.globalAlpha = 0.12 + 0.08 * Math.sin(t * 6);
      ctx.fillStyle = '#ff2a4d'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if ((s.raiox > 0.5 || s.corte > 0.5) && e.id !== 'abertura') {
      ctx.globalAlpha = 0.85;
      texto('VISTA EM RAIO-X', W / 2, 1250, 26, '#8fe6ff');
      ctx.globalAlpha = 1;
    }
  }

  function hudExtra(t, e, k) {
    const s = estado(t), y = 400;
    if (e.id === 'raspar' && k < 0.2) {
      const n = s.estacas.filter((h) => h >= 1).length;
      caixa(240, y, W - 480, 110, 0.9, COR.ouro);
      texto(`DEMARCANDO ${n}/8`, W / 2, y + 55, 30, '#ffffff', { contorno: false });
    } else if (e.id === 'raspar' && k < 0.8) {
      let tot = 0, ok = 0;
      for (let i = 0; i < 60; i++) { const a = hash(i, 1, 41) * TAU, rr = Math.sqrt(hash(i, 2, 41)) * (RCORTE - 0.1); tot++; if (raspadoEm(Math.cos(a) * rr, Math.sin(a) * rr, s.th, s.raspFim) > 0.9) ok++; }
      const pct = Math.round((ok / tot) * 100);
      caixa(240, y, W - 480, 130, 0.9, pct >= 100 ? COR.ok : COR.ouro);
      texto(`ROCHA EXPOSTA ${pct}%`, W / 2, y + 42, 28, '#ffffff', { contorno: false });
      ret(300, y + 82, W - 600, 20, COR.borda); ret(300, y + 82, (W - 600) * pct / 100, 20, '#9a8a85');
    } else if (e.id === 'raspar') {
      caixa(240, y, W - 480, 110, 0.9, COR.ok);
      texto('ROCHA FIRME!', W / 2, y + 55, 32, '#ffffff', { contorno: false });
    }
    if (e.id === 'favo' && k > 0.06) {
      const n = FILA.reduce((a, f, r) => a + Math.min(f.length, Math.floor(s.favoP[r])), 0), cheias = CELULAS.filter((c) => s.enche[c.robo] > c.ordem + 0.04).length;
      caixa(200, y, W - 400, 130, 0.9, k > 0.86 ? COR.ok : COR.ouro);
      if (k < 0.7) { texto(`HEXÁGONOS ${n}/${CELULAS.length}`, W / 2, y + 42, 28, '#ffffff', { contorno: false }); texto('FORTE E LEVE, IGUAL AO DAS ABELHAS', W / 2, y + 92, 18, '#ffe0a0', { contorno: false }); }
      else if (k < 0.86) { texto(`ENCHENDO ${cheias}/${CELULAS.length}`, W / 2, y + 42, 28, '#ffffff', { contorno: false }); texto('REGOLITO EM CADA BURAQUINHO', W / 2, y + 92, 18, '#ffe0a0', { contorno: false }); }
      else { texto('LAJE PRONTA', W / 2, y + 42, 30, '#ffffff', { contorno: false }); texto('CAMADA DE ACABAMENTO', W / 2, y + 92, 18, '#e8fff0', { contorno: false }); }
    }
    if (e.id === 'sacos' && k > 0.1 && k < 0.8) {
      const L = lancaEm(s.sacosU), fiada = Math.min(NF, (SACOS[Math.min(SACOS.length - 1, L.i)] || { c: NF - 1 }).c + 1);
      const naFiada = SACOS.filter((sc, i) => sc.c === fiada - 1 && i < L.i).length, totF = SACOS.filter((sc) => sc.c === fiada - 1).length;
      caixa(200, y, W - 400, 130, 0.9, COR.ouro);
      texto(`FIADA ${fiada}/${NF} · SACO ${naFiada + 1}/${totF}`, W / 2, y + 42, 26, '#ffffff', { contorno: false });
      texto('ESPESSURA: 1 METRO', W / 2, y + 92, 20, '#ffe0a0', { contorno: false });
    }
    if (e.id === 'sacos' && k >= 0.8) {
      caixa(240, y, W - 480, 110, 0.9, COR.agua);
      texto(k < 0.9 ? 'PORTAL DE AÇO' : 'PAREDES PRONTAS', W / 2, y + 55, 30, '#ffffff', { contorno: false });
    }
    if (e.id === 'cupula' && k > 0.05) {
      const pct = Math.round(clamp(s.cobre / NA) * 100);
      caixa(200, y, W - 400, 130, 0.9, k > 0.93 ? COR.ok : k > 0.83 ? COR.agua : COR.ouro);
      const msg = k < 0.2 ? ['BALÃO ENCHENDO', 'A FÔRMA DO TETO'] : k < 0.74 ? [`CASCA ${pct}%`, 'REGOLITO POR CIMA DO BALÃO'] : k < 0.83 ? ['CASCA ENDURECENDO', 'COLA DE REGOLITO'] : k < 0.93 ? ['BALÃO MURCHANDO', 'E A CÚPULA FICA DE PÉ!'] : ['CÚPULA DE PÉ', 'SOZINHA!'];
      texto(msg[0], W / 2, y + 42, 28, '#ffffff', { contorno: false });
      texto(msg[1], W / 2, y + 92, 18, '#ffe0a0', { contorno: false });
    }
    if (e.id === 'zigue' && k > 0.04 && k < 0.74) {
      caixa(240, y, W - 480, 110, 0.9, COR.ouro);
      texto(`SACOS ${Math.min(NZ - 3, s.zItens)}/${NZ - 3}${s.zItens > NZ - 3 ? ' · TETO' : ''}`, W / 2, y + 55, 28, '#ffffff', { contorno: false });
    }
    if (e.id === 'zigue' && k >= 0.74 && Math.floor(t * 3) % 4 !== 0) {
      caixa(170, y, W - 340, 110, 0.9, COR.alerta);
      texto('RADIAÇÃO BARRADA NA CURVA', W / 2, y + 55, 24, '#ffffff', { contorno: false });
    }
    if (e.id === 'simulado') {
      prepCorridas();
      const fim = Math.max(...CORRIDAS.filter(Boolean).map((c) => c.t1)), ini = e.ini + 0.4;
      const seg = Math.round(clamp((t - ini) / (fim - ini)) * 52), dentro = 1 + CORRIDAS.filter((c) => c && t >= c.t1).length;
      caixa(140, y, W - 280, 150, 0.92, dentro >= 7 ? COR.ok : COR.alerta);
      texto(dentro >= 7 ? 'TODOS DENTRO!' : 'ALERTA: TEMPESTADE SOLAR', W / 2, y + 42, 26, '#ffffff', { contorno: false });
      texto(`TEMPO 0:${String(seg).padStart(2, '0')}`, 220, y + 108, 26, '#ffffff', { alinhar: 'left', contorno: false });
      texto(`DENTRO ${dentro}/7`, W - 220, y + 108, 26, dentro >= 7 ? '#e8fff0' : COR.ouro, { alinhar: 'right', contorno: false });
      if (dentro >= 7 && Math.floor(t * 3) % 4 !== 0) texto('MENOS DE 1 MINUTO!', W / 2, y + 230, 44, COR.ok);
    }
  }

  OBRAS.abrigo = {
    estado, montar, planoDe: planoDeA, closes: CLOSES_A,
    pesos: { raspar: 0.1, favo: 0.14, sacos: 0.26, cupula: 0.26, zigue: 0.14, dosimetro: 0.05, simulado: 0.05 },
    abertura: [['UM ABRIGO', 70], ['ANTIRRADIAÇÃO', 62], ['EM MARTE?', 70]],
    hudExtra, sobreCena,
  };
})();
